import struct
from PIL import Image
import numpy as np # MUST use NumPy
import hashlib
from Crypto.Cipher import AES
from Crypto.Random import get_random_bytes

# --- 1. CRYPTOGRAPHY HELPERS ---
def encrypt_bytes(data_bytes, password):
    try:
        salt = get_random_bytes(16)
        key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100000, dklen=32)
        cipher = AES.new(key, AES.MODE_GCM)
        nonce = cipher.nonce
        ciphertext, tag = cipher.encrypt_and_digest(data_bytes)
        return salt + nonce + tag + ciphertext
    except Exception as e:
        print(f"Encryption error: {e}")
        return None
def decrypt_bytes(packed_data, password):
    try:
        salt = packed_data[0:16]
        nonce = packed_data[16:32]
        tag = packed_data[32:48]
        ciphertext = packed_data[48:]
        key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100000, dklen=32)
        cipher = AES.new(key, AES.MODE_GCM, nonce=nonce)
        decrypted_data = cipher.decrypt_and_verify(ciphertext, tag)
        return decrypted_data
    except (ValueError, KeyError, IndexError):
        print("Decryption failed. Incorrect password or corrupted data.")
        return None

# --- 2/3. STEGANOGRAPHY (LSB, VECTORISED) ---
# Layout: 32-bit big-endian length header, then salt|nonce|tag|ciphertext,
# one bit per RGB channel value in row-major order.
# Our messages are at most 420 chars (UTF-8 worst case 4 bytes each) plus 48
# bytes of crypto overhead, so anything declaring more is not one of ours.
MAX_PAYLOAD_BYTES = 420 * 4 + 48

def stega_capacity_bytes(width, height):
    return (width * height * 3) // 8 - 4

def stega_encode(image_file, message_str, password):
    try:
        encrypted_bytes = encrypt_bytes(message_str.encode('utf-8'), password)
        if encrypted_bytes is None:
            raise ValueError("Encryption failed.")
        img = Image.open(image_file)
        payload = struct.pack('>I', len(encrypted_bytes)) + encrypted_bytes
        img_array = np.array(img.convert('RGB'))
        flat = img_array.reshape(-1)
        bits = np.unpackbits(np.frombuffer(payload, dtype=np.uint8))
        if bits.size > flat.size:
            raise ValueError("Message is too large for this image.")
        flat[:bits.size] = (flat[:bits.size] & 0xFE) | bits
        return Image.fromarray(flat.reshape(img_array.shape), 'RGB'), "Image encoded successfully."
    except Exception as e:
        print(f"Stega Encode Error: {e}")
        return None, str(e)

def stega_decode(image_file, password):
    try:
        img = Image.open(image_file)
        flat = np.array(img.convert('RGB')).reshape(-1)
        if flat.size < 32:
            raise ValueError("Image too small.")
        length = struct.unpack('>I', np.packbits(flat[:32] & 1).tobytes())[0]
        # Clamp to our own maximum, not the image capacity: an ordinary photo's
        # low bits are noise and would otherwise declare a huge random length.
        if length < 48 or length > MAX_PAYLOAD_BYTES:
            raise ValueError("No message found.")
        end = 32 + length * 8
        if end > flat.size:
            raise ValueError("No message found: data incomplete.")
        encrypted_bytes = np.packbits(flat[32:end] & 1).tobytes()
        decrypted_bytes = decrypt_bytes(encrypted_bytes, password)
        if decrypted_bytes is None:
            return None, "Incorrect password. Please try again."
        return decrypted_bytes.decode('utf-8'), "Message decoded successfully."
    except (ValueError, struct.error) as e:
        print(f"Stega Decode ValueError: {e}")
        return None, "No secret message was found in this image."
    except Exception as e:
        print(f"Stega Decode Error: {e}")
        return None, "Decoding failed. The file may be corrupt."
