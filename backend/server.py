import os
import sqlite3
import firebase_admin
import io
import shortuuid
import json
from firebase_admin import credentials, auth
from flask import Flask, jsonify, request, send_file, g
from flask_cors import CORS
from functools import wraps
from werkzeug.exceptions import RequestEntityTooLarge # Needed for 413 error handling

# --- LOCAL IMPORTS ---
from utils import (
    stega_encode, 
    stega_decode, 
    meta_view, 
    meta_remove
)

# --- CONFIGURATION ---
app = Flask(__name__)
# Allow frontend access from Netlify and local development port
CORS(app, resources={r"/api/*": {"origins": [
    "http://localhost:5173", 
    "https://the-privacy-toolkit.onrender.com",
    "https://resplendent-treacle-bf0e0c.netlify.app"
]}})

# Define the database name
DB_NAME = 'notes.db'

# === NEW: FILE SIZE LIMIT FIX (2 MB) ===
# Set the total allowed payload to 2 MB (2 * 1024 * 1024 bytes)
# This prevents the NumPy memory crash on Render Free Tier.
app.config['MAX_CONTENT_LENGTH'] = 2 * 1024 * 1024

# --- FIREBASE ADMIN SDK INITIALIZATION (Render-Ready) ---
try:
    # 1. Read the JSON string from the environment variable (Render)
    admin_key_json = os.environ.get('FIREBASE_ADMIN_KEY')
    
    if admin_key_json:
        # 2. Parse the JSON string into a Python dictionary
        admin_key_dict = json.loads(admin_key_json)
        
        # 3. CRITICAL FIX: Ensure the multiline private key is correctly formatted
        admin_key_dict['private_key'] = admin_key_dict['private_key'].replace('\\n', '\n')
        
        # 4. Use the dictionary to initialize the credentials
        cred = credentials.Certificate(admin_key_dict)
        firebase_admin.initialize_app(cred)
        print("Firebase Admin SDK initialized from environment variable.")
    else:
        # Fallback for local testing (using the local file)
        print("Warning: FIREBASE_ADMIN_KEY environment variable not found. Using local file.")
        cred = credentials.Certificate('firebase-admin-sdk.json')
        firebase_admin.initialize_app(cred)

except Exception as e:
    print(f"FATAL ERROR: Failed to initialize Firebase Admin SDK. {e}")
    raise

# --- DATABASE HELPERS ---
def get_db():
    # Use Flask's 'g' context to ensure one connection per request thread
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DB_NAME)
    return db

@app.teardown_appcontext
def close_connection(exception):
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

# --- AUTH MIDDLEWARE ---
def check_auth(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Unauthorized"}), 401
        id_token = auth_header.split('Bearer ').pop()
        try:
            # Verify the Firebase ID Token
            decoded_token = auth.verify_id_token(id_token)
            g.user_id = decoded_token['uid'] # Set user ID in global context
        except Exception:
            return jsonify({"error": "Invalid token"}), 401
        return f(*args, **kwargs)
    return decorated_function

# --- NEW: REQUEST ENTITY TOO LARGE ERROR HANDLER (Catches 2MB limit overflow) ---

@app.errorhandler(413)
def request_entity_too_large(error):
    """Handles the 413 error when MAX_CONTENT_LENGTH (2 MB) is exceeded."""
    return jsonify({
        "error": "File Too Large. Please upload an image under 2 MB.",
        "status": 413
    }), 413


# --- EPHEMERAL SHARE ROUTES (Tool 1) ---

@app.route("/api/create-note", methods=['POST'])
# NOTE: This route is NOT protected; it receives public traffic to create a public link
def create_note():
    data = request.json
    # Basic check for valid content
    if not data or 'content' not in data or not data['content']:
        return jsonify({"error": "No content provided"}), 400
        
    note_id = shortuuid.uuid()
    try:
        db = get_db()
        # Insert the new note into the 'notes' table
        db.execute("INSERT INTO notes (id, content) VALUES (?, ?)", (note_id, data['content']))
        db.commit()
        return jsonify({"note_id": note_id}), 201
    except sqlite3.Error as e:
        return jsonify({"error": f"Database error: {e}"}), 500

@app.route("/api/get-note/<note_id>", methods=['GET'])
# NOTE: This route is NOT protected; it must be publicly accessible to view the note
def get_note(note_id):
    try:
        db = get_db()
        
        # 1. Select the content of the note
        cur = db.execute("SELECT content FROM notes WHERE id = ?", (note_id,))
        note = cur.fetchone()
        
        if note:
            content = note[0]
            
            # 2. Ephemeral Logic: Delete the note immediately after the first read
            db.execute("DELETE FROM notes WHERE id = ?", (note_id,))
            db.commit()
            
            # 3. Return the content
            return jsonify({"content": content}), 200
        else:
            # 4. Note not found (or was already read and deleted)
            return jsonify({"error": "Note not found or has expired"}), 404
            
    except sqlite3.Error as e:
        return jsonify({"error": f"Database error: {e}"}), 500

# --- STEGANOGRAPHY ENCODER (Tool 2) ---
@app.route("/api/stega-encode", methods=['POST'])
@check_auth
def handle_stega_encode():
    if 'file' not in request.files or 'message' not in request.form or 'password' not in request.form:
        return jsonify({"error": "Missing file, message, or password"}), 400

    file = request.files['file']
    message = request.form['message']
    password = request.form['password']
    
    # === NEW: MESSAGE LENGTH LIMIT FIX (60 words max) ===
    # Using 7 characters per word for a safe approximation of 60 words (420 chars)
    MAX_MESSAGE_CHARS = 60 * 7
    
    if len(message) > MAX_MESSAGE_CHARS:
        return jsonify({
            "error": "Message too long. Maximum allowed is 60 words.",
            "status": 400
        }), 400
    # =======================================================
    
    # stega_encode returns a PIL Image object (using fast NumPy code)
    img, status_msg = stega_encode(file.stream, message, password)
    
    if img is None:
        return jsonify({"error": status_msg}), 400
    
    # Save the PIL object to a memory buffer and force PNG (lossless) format
    out_memory_file = io.BytesIO()
    img.save(out_memory_file, format='PNG') 
    out_memory_file.seek(0)
    
    original_filename = os.path.splitext(file.filename)[0]
    
    return send_file(
        out_memory_file,
        mimetype='image/png', # Force PNG mimetype
        as_attachment=True,
        download_name=f"encoded_{original_filename}.png" # Force .png extension
    )

# --- STEGANOGRAPHY DECODER (Tool 3) ---
@app.route("/api/stega-decode", methods=['POST'])
@check_auth
def handle_stega_decode():
    if 'file' not in request.files or 'password' not in request.form:
        return jsonify({"error": "Missing file or password"}), 400
        
    file = request.files['file']
    password = request.form['password']
    
    message, status_msg = stega_decode(file.stream, password)
    
    if message is None:
        return jsonify({"error": status_msg}), 400
    
    return jsonify({"message": message}), 200

# --- METADATA VIEWER (Tool 4) ---
@app.route("/api/view-metadata", methods=['POST'])
@check_auth
def handle_view_metadata():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
        
    file = request.files['file']
    # meta_view returns filtered metadata dictionary
    metadata, status_msg = meta_view(file.stream)
    
    if metadata is None:
        return jsonify({"error": status_msg}), 400
    
    return jsonify(metadata), 200

# --- METADATA REMOVER (Tool 5) ---
@app.route("/api/remove-metadata", methods=['POST'])
@check_auth
def handle_remove_metadata():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
        
    file = request.files['file']
    img, status_msg = meta_remove(file.stream)
    
    if img is None:
        # Returns success message if no metadata was found
        return jsonify({"message": status_msg}), 200
    
    out_memory_file = io.BytesIO()
    
    # Determine original file format to maintain consistency
    img_format = file.content_type.split('/')[-1].upper()
    
    # CRITICAL FIX: Use a default format if content_type is missing or odd.
    if img_format not in ['PNG', 'JPEG', 'JPG', 'WEBP', 'GIF']:
        img_format = 'PNG' # Default to PNG as it is the safest lossless option

    # PIL specific logic to handle indexed transparency for PNGs
    if img.mode == 'P' and img_format == 'PNG':
        img.save(out_memory_file, format='PNG', transparency=img.info.get('transparency'))
    else:
        # Save in the determined format
        img.save(out_memory_file, format=img_format)
        
    out_memory_file.seek(0)
    
    return send_file(out_memory_file, mimetype=file.content_type, as_attachment=True, download_name=f"scrubbed_{file.filename}")

# --- MAIN RUNNER ---
# NOTE: Render will use the Gunicorn Start Command, not this runner
if __name__ == '__main__':
    app.run(debug=True, port=5000)