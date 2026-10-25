import os
import struct
from PIL import Image, ExifTags
import numpy as np # MUST use NumPy
import hashlib
from Crypto.Cipher import AES
from Crypto.Random import get_random_bytes
import io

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

# --- 4. METADATA VIEWER (No changes) ---
def _convert_gps_to_decimal(dms, ref):
    try:
        degrees = float(dms[0]); minutes = float(dms[1]); seconds = float(dms[2])
        decimal = degrees + (minutes / 60.0) + (seconds / 3600.0)
        if ref in ['S', 'W']:
            decimal = -decimal
        return decimal
    except Exception:
        return None
def meta_view(image_file):
    try:
        img = Image.open(image_file)
        human_readable_data = {}
        if hasattr(img, '_getexif'):
            exif_data = img._getexif()
            if exif_data:
                exif_tags = ExifTags.TAGS
                gps_tags = ExifTags.GPSTAGS
                for tag_id, value in exif_data.items():
                    tag = exif_tags.get(tag_id, tag_id)
                    if tag == "GPSInfo" and value:
                        try:
                            gps_data = {}
                            for t in value:
                                sub_tag = gps_tags.get(t, t)
                                gps_data[sub_tag] = value[t]
                            lat = _convert_gps_to_decimal(gps_data['GPSLatitude'], gps_data['GPSLatitudeRef'])
                            lon = _convert_gps_to_decimal(gps_data['GPSLongitude'], gps_data['GPSLongitudeRef'])
                            if lat is not None and lon is not None:
                                human_readable_data["Latitude"] = f"{lat:.6f}"
                                human_readable_data["Longitude"] = f"{lon:.6f}"
                        except Exception as e:
                            print(f"GPS Parsing Error: {e}")
                            human_readable_data["GPS Info"] = "Incomplete or corrupt"
                    val_str = str(value).strip()
                    if val_str:
                        if tag == "DateTimeOriginal": human_readable_data["Date Taken"] = val_str
                        elif tag == "Make": human_readable_data["Camera Make"] = val_str
                        elif tag == "Model": human_readable_data["Camera Model"] = val_str
                        elif tag == "Software": human_readable_data["Software"] = val_str
        if not human_readable_data:
            return {}, "No sensitive metadata found."
        return human_readable_data, "Metadata read successfully."
    except Exception as e:
        print(f"Metadata read error: {e}")
        return None, "Could not read metadata. File may be unsupported."

# --- 5. METADATA REMOVER (No changes) ---
def meta_remove(image_file):
    try:
        img = Image.open(image_file)
        if not hasattr(img, '_getexif') or not img._getexif():
            return None, "Image already clean. No metadata found."
        pixel_data = img.tobytes()
        if img.mode == 'P': 
            palette = img.getpalette()
            clean_img = Image.frombytes(img.mode, img.size, pixel_data)
            clean_img.putpalette(palette)
        else:
            clean_img = Image.frombytes(img.mode, img.size, pixel_data)
        return clean_img, "Metadata scrubbed successfully."
    except Exception as e:
        print(f"Scrubbing error: {e}")
        return None, str(e)