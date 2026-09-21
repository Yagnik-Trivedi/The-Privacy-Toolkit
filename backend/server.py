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
from PIL import Image # <--- NEW IMPORT

# --- LOCAL IMPORTS ---
from utils import (
    stega_encode,
    stega_decode,
    meta_view,
    meta_remove
)
from assistant import predict_intent
# === 1. Import db_setup and run it ===
from db_setup import init_db 

# --- CONFIGURATION ---
app = Flask(__name__)

# === 2. Run the database setup function ===
init_db()

CORS(app, resources={r"/api/*": {"origins": [
    "http://localhost:5173", 
    "https://the-privacy-toolkit.onrender.com",
    "https://theprivacytoolkit.netlify.app"
]}})

DB_NAME = 'notes.db'
MAX_NOTE_CHARS = 5000
app.config['MAX_CONTENT_LENGTH'] = 20 * 1024 * 1024  # 20MB request body cap (prevents OOM DoS via huge uploads)

@app.errorhandler(413)
def request_entity_too_large(e):
    return jsonify({"error": "File too large. Maximum upload size is 20MB."}), 413

# --- FIREBASE ADMIN SDK INITIALIZATION ---
try:
    admin_key_json = os.environ.get('FIREBASE_ADMIN_KEY')
    if admin_key_json:
        admin_key_dict = json.loads(admin_key_json)
        admin_key_dict['private_key'] = admin_key_dict['private_key'].replace('\\n', '\n')
        cred = credentials.Certificate(admin_key_dict)
        firebase_admin.initialize_app(cred)
        print("Firebase Admin SDK initialized from environment variable.")
    else:
        print("Warning: FIREBASE_ADMIN_KEY not found. Using local file.")
        cred = credentials.Certificate('firebase-admin-sdk.json')
        firebase_admin.initialize_app(cred)
except Exception as e:
    print(f"FATAL ERROR: Failed to initialize Firebase Admin SDK. {e}")
    raise

# --- DATABASE HELPERS ---
def get_db():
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
            decoded_token = auth.verify_id_token(id_token)
            g.user_id = decoded_token['uid']
        except Exception:
            return jsonify({"error": "Invalid token"}), 401
        return f(*args, **kwargs)
    return decorated_function

# === NEW HELPER FUNCTION FOR PIXEL CHECK ===
def check_image_resolution(file_stream):
    """
    Safely checks image dimensions using Pillow without loading 
    the full image into memory, preventing the NumPy OOM crash.
    """
    try:
        # Use Pillow to 'peek' at the image header (low memory)
        img = Image.open(file_stream)
        img.load() # Load header, not full image data
        width, height = img.size
        total_pixels = width * height
        
        # Rewind the stream so the main function can read it
        file_stream.seek(0)
        
        # 10 Million pixels (e.g., ~3872x2592) is a safe limit for 512MB RAM
        MAX_PIXELS = 10_000_000 
        
        if total_pixels > MAX_PIXELS:
            return False, "Image resolution is too high (Max 10MP). Please upload a smaller image."
        return True, "OK"
    except Exception as e:
        file_stream.seek(0)
        return False, f"Could not read image file: {e}"

# --- HEALTH CHECK (Task 3a) ---
@app.route("/api/health", methods=['GET'])
def health_check():
    return jsonify({"status": "ok"}), 200

# --- GUIDE ASSISTANT (trained intent classifier, no LLM / no external calls) ---
@app.route("/api/assistant", methods=['POST'])
def handle_assistant():
    data = request.json
    message = (data or {}).get('message', '').strip()
    if not message:
        return jsonify({"error": "No message provided"}), 400
    if len(message) > 500:
        return jsonify({"error": "Message too long."}), 400

    intent, confidence, response = predict_intent(message)
    return jsonify({
        "intent": intent,
        "confidence": round(confidence, 3),
        "response": response,
    }), 200

# --- EPHEMERAL SHARE ROUTES (Tool 1) ---
@app.route("/api/create-note", methods=['POST'])
def create_note():
    data = request.json
    if not data or 'content' not in data or not data['content']:
        return jsonify({"error": "No content provided"}), 400
    if len(data['content']) > MAX_NOTE_CHARS:
        return jsonify({"error": f"Note content exceeds {MAX_NOTE_CHARS} character limit."}), 400
    note_id = shortuuid.uuid()
    try:
        db = get_db()
        db.execute("INSERT INTO notes (id, content) VALUES (?, ?)", (note_id, data['content']))
        db.commit()
        return jsonify({"note_id": note_id}), 201
    except sqlite3.Error as e:
        return jsonify({"error": f"Database error: {e}"}), 500

@app.route("/api/get-note/<note_id>", methods=['GET'])
def get_note(note_id):
    try:
        db = get_db()
        cur = db.execute("SELECT content FROM notes WHERE id = ?", (note_id,))
        note = cur.fetchone()
        if note:
            content = note[0]
            db.execute("DELETE FROM notes WHERE id = ?", (note_id,))
            db.commit()
            return jsonify({"content": content}), 200
        else:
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

    # === NEW: PIXEL LIMIT CHECK ===
    is_safe, error_msg = check_image_resolution(file.stream)
    if not is_safe:
        return jsonify({"error": error_msg, "status": 413}), 413
    
    # Message length limit
    MAX_MESSAGE_CHARS = 60 * 7
    if len(message) > MAX_MESSAGE_CHARS:
        return jsonify({ "error": "Message too long. Maximum allowed is 60 words.", "status": 400 }), 400
    
    # Use fast NumPy encode function
    img, status_msg = stega_encode(file.stream, message, password)
    
    if img is None:
        return jsonify({"error": status_msg}), 400
    
    out_memory_file = io.BytesIO()
    img.save(out_memory_file, format='PNG') 
    out_memory_file.seek(0)
    original_filename = os.path.splitext(file.filename)[0]
    
    return send_file(
        out_memory_file,
        mimetype='image/png',
        as_attachment=True,
        download_name=f"encoded_{original_filename}.png"
    )

# --- STEGANOGRAPHY DECODER (Tool 3) ---
@app.route("/api/stega-decode", methods=['POST'])
@check_auth
def handle_stega_decode():
    if 'file' not in request.files or 'password' not in request.form:
        return jsonify({"error": "Missing file or password"}), 400
        
    file = request.files['file']
    password = request.form['password']
    
    # === NEW: PIXEL LIMIT CHECK ===
    is_safe, error_msg = check_image_resolution(file.stream)
    if not is_safe:
        return jsonify({"error": error_msg, "status": 413}), 413
    
    # Use fast NumPy decode function
    message, status_msg = stega_decode(file.stream, password)
    
    if message is None:
        return jsonify({"error": status_msg}), 400
    
    return jsonify({"message": message}), 200

# --- METADATA VIEWER (Tool 4) ---
@app.route("/api/view-metadata", methods=['POST'])
@check_auth
def handle_view_metadata():
    # No limit here, this tool is safe
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['file']
    metadata, status_msg = meta_view(file.stream)
    if metadata is None:
        return jsonify({"error": status_msg}), 400
    return jsonify(metadata), 200

# --- METADATA REMOVER (Tool 5) ---
@app.route("/api/remove-metadata", methods=['POST'])
@check_auth
def handle_remove_metadata():
    # No limit here, this tool is safe
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['file']
    img, status_msg = meta_remove(file.stream)
    if img is None:
        return jsonify({"message": status_msg}), 200
    out_memory_file = io.BytesIO()
    img_format = file.content_type.split('/')[-1].upper()
    if img_format not in ['PNG', 'JPEG', 'JPG', 'WEBP', 'GIF']:
        img_format = 'PNG' 
    if img.mode == 'P' and img_format == 'PNG':
        img.save(out_memory_file, format='PNG', transparency=img.info.get('transparency'))
    else:
        img.save(out_memory_file, format=img_format)
    out_memory_file.seek(0)
    return send_file(out_memory_file, mimetype=file.content_type, as_attachment=True, download_name=f"scrubbed_{file.filename}")

# --- MAIN RUNNER ---
if __name__ == '__main__':
    app.run(debug=True, port=5000)