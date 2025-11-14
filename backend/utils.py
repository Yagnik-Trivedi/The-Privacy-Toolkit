import os
import struct
from PIL import Image, ExifTags
import numpy as np
import hashlib
from Crypto.Cipher import AES
from Crypto.Random import get_random_bytes
import io

# --- 1. CRYPTOGRAPHY HELPERS (No changes) ---

def encrypt_bytes(data_bytes, password):
    """
    Encrypts raw bytes using AES-GCM with a password.
    Returns a single 'bytes' object containing:
    [16-byte salt] + [16-byte nonce] + [16-byte tag] + [ciphertext]
    """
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
    """
    Decrypts the packed 'bytes' object using AES-GCM and the password.
    Returns the original 'bytes' if successful, otherwise None.
    """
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

# --- 2. STEGANOGRAPHY (ENCODER) (No changes) ---

def stega_encode(image_file, message_str, password):
    try:
        # 1. Encrypt the secret message string
        encrypted_bytes = encrypt_bytes(message_str.encode('utf-8'), password)
        if encrypted_bytes is None:
            raise ValueError("Encryption failed.")
            
        # 2. Embed the encrypted bytes into the image
        img = Image.open(image_file)
        message_length = len(encrypted_bytes)
        length_bytes = struct.pack('>I', message_length) # 4-byte prefix
        data_to_embed = length_bytes + encrypted_bytes
        data_len_bits = len(data_to_embed) * 8

        img_array = np.array(img.convert('RGB'))
        height, width, channels = img_array.shape
        total_capacity_bits = height * width * channels
        
        if data_len_bits > total_capacity_bits:
            raise ValueError(f"Message is too large for this image.")

        data_index = 0
        binary_data = ''.join(format(byte, '08b') for byte in data_to_embed)
        
        for r in range(height):
            for c in range(width):
                for ch in range(channels):
                    if data_index < data_len_bits:
                        pixel = img_array[r, c, ch]
                        img_array[r, c, ch] = (pixel & 0xFE) | int(binary_data[data_index])
                        data_index += 1
                    else:
                        break
                if data_index >= data_len_bits:
                    break
            if data_index >= data_len_bits:
                break
        
        return Image.fromarray(img_array, 'RGB'), "Image encoded successfully."
        
    except Exception as e:
        print(f"Stega Encode Error: {e}")
        return None, str(e)


# --- 3. STEGANOGRAPHY (DECODER) (Bug fix included) ---

def stega_decode(image_file, password):
    try:
        img = Image.open(image_file)
        img_array = np.array(img.convert('RGB'))
        height, width, channels = img_array.shape
        total_capacity_bits = height * width * channels
        
        binary_data = ""
        bits_to_read = 32 # First, read the 32-bit (4-byte) length prefix
        message_length_bytes = None
        data_index = 0
        
        # --- 1. Extract the raw bytes ---
        for r in range(height):
            for c in range(width):
                for ch in range(channels):
                    if data_index < bits_to_read:
                        binary_data += str(img_array[r, c, ch] & 1)
                        data_index += 1
                        
                        if data_index == 32:
                            length_bytes_list = [int(binary_data[i:i+8], 2) for i in range(0, 32, 8)]
                            length_bytes = bytes(length_bytes_list)
                            message_length_bytes = struct.unpack('>I', length_bytes)[0]
                            
                            bits_to_read = 32 + (message_length_bytes * 8)
                            
                            if bits_to_read > total_capacity_bits:
                                raise ValueError("Corrupt header: Message length is larger than image capacity.")
                    
                    elif data_index < bits_to_read:
                        binary_data += str(img_array[r, c, ch] & 1)
                        data_index += 1
                    else:
                        break
                
                # --- THIS WAS THE FIX for data_len_bits ---
                if data_index >= bits_to_read:
                    break
            # --- THIS WAS THE FIX for data_len_bits ---
            if data_index >= bits_to_read:
                break
        
        if message_length_bytes is None:
            raise ValueError("No message found: Header incomplete.")
        
        if data_index < bits_to_read:
             raise ValueError("No message found: Message data incomplete.")

        # --- 2. Decrypt the raw bytes ---
        message_binary = binary_data[32:]
        byte_list = [int(message_binary[i:i+8], 2) for i in range(0, len(message_binary), 8)]
        encrypted_bytes = bytes(byte_list)
        
        decrypted_bytes = decrypt_bytes(encrypted_bytes, password)
        
        if decrypted_bytes is None:
            return None, "Incorrect password. Please try again."
            
        # 3. Decode from bytes to string
        return decrypted_bytes.decode('utf-8'), "Message decoded successfully."

    except (ValueError, struct.error) as e:
        print(f"Stega Decode ValueError: {e}")
        return None, "No secret message was found in this image."
    except Exception as e:
        print(f"Stega Decode Error: {e}")
        return None, "Decoding failed. The file may be corrupt."


# --- 4. METADATA VIEWER (Bug fix included) ---

def _convert_gps_to_decimal(dms, ref):
    """Converts (Degrees, Minutes, Seconds) to decimal degrees"""
    try:
        degrees = float(dms[0])
        minutes = float(dms[1])
        seconds = float(dms[2])
        decimal = degrees + (minutes / 60.0) + (seconds / 3600.0)
        if ref in ['S', 'W']:
            decimal = -decimal
        return decimal
    except Exception:
        return None

def meta_view(image_file):
    """
    Extracts, filters, and formats sensitive EXIF data from an image.
    Returns a clean dictionary for the frontend.
    """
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
                    
                    # --- THIS IS THE FIX ---
                    # We must only add non-empty strings
                    val_str = str(value).strip()
                    if val_str: # Only add if it's not an empty string
                        if tag == "DateTimeOriginal":
                            human_readable_data["Date Taken"] = val_str
                        elif tag == "Make":
                            human_readable_data["Camera Make"] = val_str
                        elif tag == "Model":
                            human_readable_data["Camera Model"] = val_str
                        elif tag == "Software":
                            human_readable_data["Software"] = val_str
        
        if not human_readable_data:
            return {}, "No sensitive metadata found."
            
        return human_readable_data, "Metadata read successfully."
        
    except Exception as e:
        print(f"Metadata read error: {e}")
        return None, "Could not read metadata. File may be unsupported."

# --- 5. METADATA REMOVER (No changes) ---

def meta_remove(image_file):
    """
    Removes all EXIF and other metadata from a PIL Image.
    Returns a new, clean PIL Image object.
    """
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