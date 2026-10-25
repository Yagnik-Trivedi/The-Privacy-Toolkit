import os
import sqlite3
import firebase_admin
import io
import shortuuid
import json
import time
from firebase_admin import credentials, auth
from flask import Flask, jsonify, request, send_file, g
from flask_cors import CORS
from functools import wraps
from PIL import Image
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

# --- LOCAL IMPORTS ---
from utils import (
    stega_encode,
    stega_decode,
    meta_view,
    meta_remove
)
from assistant import predict_intent, suggest_alternatives
# === 1. Import db_setup and run it ===
from db_setup import init_db 

# --- CONFIGURATION ---
app = Flask(__name__)

# === 2. Run the database setup function ===
init_db(os.environ.get('NOTES_DB', 'notes.db'))

CORS(app, resources={r"/api/*": {"origins": [
    "http://localhost:5173", 
    "https://the-privacy-toolkit.onrender.com",
    "https://theprivacytoolkit.netlify.app",
    "http://localhost:4173",
]}})

DB_NAME = os.environ.get('NOTES_DB', 'notes.db')
# Notes arrive encrypted in the browser (AES-GCM, base64), so the stored
# payload is larger than the 5,000-character plaintext limit the UI enforces.
MAX_NOTE_CHARS = 5000
MAX_NOTE_PAYLOAD = 12000
NOTE_TTLS = {3600, 86400, 604800}   # 1h, 24h (default), 7d
DEFAULT_NOTE_TTL = 86400

# Render sits behind a proxy; trust its X-Forwarded-For for the client IP.
from werkzeug.middleware.proxy_fix import ProxyFix
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1)

limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=["300 per hour"],
    storage_uri="memory://",
)

@app.errorhandler(429)
def rate_limited(e):
    return jsonify({"error": "Too many requests. Please wait a minute and try again."}), 429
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
        db = g._database = sqlite3.connect(DB_NAME, isolation_level=None)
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
        return False, "Could not read this file. Please upload a JPG, PNG or WEBP image."

# --- HEALTH CHECK (Task 3a) ---
@app.route("/api/health", methods=['GET'])
@limiter.exempt
def health_check():
    return jsonify({"status": "ok"}), 200

# --- GUIDE ASSISTANT (trained intent classifier, no LLM / no external calls) ---
@app.route("/api/assistant", methods=['POST'])
@limiter.limit("30 per minute")
def handle_assistant():
    data = request.json
    message = (data or {}).get('message', '').strip()
    if not message:
        return jsonify({"error": "No message provided"}), 400
    if len(message) > 500:
        return jsonify({"error": "Message too long."}), 400

    intent, confidence, response = predict_intent(message)
    payload = {
        "intent": intent,
        "confidence": round(confidence, 3),
        "response": response,
    }
    if intent == "unclear":
        payload["alternatives"] = suggest_alternatives(message)
    return jsonify(payload), 200

# --- EPHEMERAL SHARE ROUTES (Tool 1) ---
@app.route("/api/create-note", methods=['POST'])
@limiter.limit("20 per minute; 200 per day")
def create_note():
    data = request.get_json(silent=True) or {}
    content = data.get('content')
    if not content or not isinstance(content, str):
        return jsonify({"error": "No content provided"}), 400
    if len(content) > MAX_NOTE_PAYLOAD:
        return jsonify({"error": f"Note exceeds the {MAX_NOTE_CHARS} character limit."}), 400
    try:
        ttl = int(data.get('expires_in', DEFAULT_NOTE_TTL))
    except (TypeError, ValueError):
        ttl = DEFAULT_NOTE_TTL
    if ttl not in NOTE_TTLS:
        ttl = DEFAULT_NOTE_TTL
    now = int(time.time())
    expires_at = now + ttl
    note_id = shortuuid.uuid()
    try:
        db = get_db()
        # Sweep expired notes on every write: no cron or worker needed.
        db.execute("DELETE FROM notes WHERE expires_at IS NOT NULL AND expires_at < ?", (now,))
        db.execute(
            "INSERT INTO notes (id, content, created_at, expires_at) VALUES (?, ?, ?, ?)",
            (note_id, content, now, expires_at),
        )
        db.commit()
        return jsonify({"note_id": note_id, "expires_at": expires_at}), 201
    except sqlite3.Error as e:
        print(f"create_note DB error: {e}")
        return jsonify({"error": "Could not save the note. Please try again."}), 500

@app.route("/api/get-note/<note_id>", methods=['GET'])
@limiter.limit("30 per minute")
def get_note(note_id):
    if len(note_id) > 64:
        return jsonify({"error": "Note not found or has expired"}), 404
    try:
        db = get_db()
        now = int(time.time())
        # Read and delete in one transaction so two simultaneous opens can't both succeed.
        db.execute("BEGIN IMMEDIATE")
        cur = db.execute("SELECT content, expires_at FROM notes WHERE id = ?", (note_id,))
        note = cur.fetchone()
        if note:
            db.execute("DELETE FROM notes WHERE id = ?", (note_id,))
        db.execute("COMMIT")
        if note and (note[1] is None or note[1] >= now):
            return jsonify({"content": note[0]}), 200
        return jsonify({"error": "Note not found or has expired"}), 404
    except sqlite3.Error as e:
        print(f"get_note DB error: {e}")
        return jsonify({"error": "Could not load the note. Please try again."}), 500

# --- STEGANOGRAPHY ENCODER (Tool 2) ---
@app.route("/api/stega-encode", methods=['POST'])
@check_auth
@limiter.limit("20 per minute")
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
@limiter.limit("20 per minute")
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
@limiter.limit("20 per minute")
def handle_view_metadata():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['file']
    is_safe, error_msg = check_image_resolution(file.stream)
    if not is_safe:
        return jsonify({"error": error_msg}), 413
    metadata, status_msg = meta_view(file.stream)
    if metadata is None:
        return jsonify({"error": status_msg}), 400
    return jsonify(metadata), 200

# --- METADATA REMOVER (Tool 5) ---
@app.route("/api/remove-metadata", methods=['POST'])
@check_auth
@limiter.limit("20 per minute")
def handle_remove_metadata():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['file']
    is_safe, error_msg = check_image_resolution(file.stream)
    if not is_safe:
        return jsonify({"error": error_msg}), 413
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
    return send_file(out_memory_file, mimetype=file.content_type, as_attachment=True, download_name=f"scrubbed_{os.path.basename(file.filename or 'image')}")

# --- MAIN RUNNER ---
if __name__ == '__main__':
    app.run(debug=os.environ.get('FLASK_DEBUG') == '1', port=5000)