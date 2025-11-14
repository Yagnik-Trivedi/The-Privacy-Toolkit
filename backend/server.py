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

# --- LOCAL IMPORTS ---
from utils import (
    stega_encode, 
    stega_decode, 
    meta_view, 
    meta_remove
)

# --- APP INITIALIZATION ---
app = Flask(__name__)

# --- CONFIGURATION ---
CORS(app, resources={r"/api/*": {"origins": "http://localhost:5173"}})
cred = credentials.Certificate('firebase-admin-sdk.json')
firebase_admin.initialize_app(cred)
DB_NAME = 'notes.db'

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

# --- EPHEMERAL SHARE ROUTES (Tool 1) ---
@app.route("/api/create-note", methods=['POST'])
def create_note():
    data = request.json
    if 'content' not in data or not data['content']:
        return jsonify({"error": "No content provided"}), 400
    note_id = shortuuid.uuid()
    try:
        db = get_db()
        # Use execute and commit
        db.execute("INSERT INTO notes (id, content) VALUES (?, ?)", (note_id, data['content']))
        db.commit()
        return jsonify({"note_id": note_id}), 201
    except sqlite3.Error as e:
        return jsonify({"error": f"Database error: {e}"}), 500


@app.route("/api/get-note/<note_id>", methods=['GET'])
def get_note(note_id):
    try:
        db = get_db()
        
        # 1. Find the note
        cur = db.execute("SELECT content FROM notes WHERE id = ?", (note_id,))
        note = cur.fetchone()
        
        if note:
            content = note[0]
            
            # 2. This is the 1-read logic: Delete it *immediately*
            db.execute("DELETE FROM notes WHERE id = ?", (note_id,))
            db.commit()
            
            # 3. Return the content
            return jsonify({"content": content}), 200
        
        else:
            # The note was not found (or was already read)
            return jsonify({"error": "Note not found or has expired"}), 404

    except sqlite3.Error as e:
        return jsonify({"error": f"Database error: {e}"}), 500
    
# --- STEGANOGRAPHY ENCODER (Tool 2) ---
@app.route("/api/stega-encode", methods=['POST'])
@check_auth
def handle_stega_encode():
    # --- THIS IS THE MISSING CODE ---
    if 'file' not in request.files or 'message' not in request.form or 'password' not in request.form:
        return jsonify({"error": "Missing file, message, or password"}), 400

    file = request.files['file']
    message = request.form['message']
    password = request.form['password']
    # -----------------------------------
    
    img, status_msg = stega_encode(file.stream, message, password)
    
    if img is None:
        return jsonify({"error": status_msg}), 400
    
    # --- THIS IS THE PNG FIX ---
    out_memory_file = io.BytesIO()
    img.save(out_memory_file, format='PNG') # Force PNG format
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
    # --- THIS IS THE MISSING CODE (for this function) ---
    if 'file' not in request.files or 'password' not in request.form:
        return jsonify({"error": "Missing file or password"}), 400
        
    file = request.files['file']
    password = request.form['password']
    # -----------------------------------
    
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
        return jsonify({"message": status_msg}), 200
    
    out_memory_file = io.BytesIO()
    img_format = file.content_type.split('/')[-1].upper()
    if img.mode == 'P' and img_format == 'PNG':
        img.save(out_memory_file, format='PNG', transparency=img.info.get('transparency'))
    else:
        img.save(out_memory_file, format=img_format)
    out_memory_file.seek(0)
    
    return send_file(out_memory_file, mimetype=file.content_type, as_attachment=True, download_name=f"scrubbed_{file.filename}")

# --- MAIN RUNNER ---
if __name__ == '__main__':
    app.run(debug=True, port=5000)