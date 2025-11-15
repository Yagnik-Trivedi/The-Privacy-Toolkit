# test_stega_memory.py
import io
from PIL import Image
from utils import stega_encode, stega_decode 

# Configuration
TEST_IMAGE_PATH = "large_test_image.jpg" 
SECRET_MESSAGE = "This is a super secret message for testing memory consumption." * 10 
TEST_PASSWORD = "testpassword123"

def run_tests():
    print(f"Loading test image: {TEST_IMAGE_PATH}")
    
    try:
        with open(TEST_IMAGE_PATH, 'rb') as f:
            image_stream = io.BytesIO(f.read())

        print("\n--- Starting Stega Encode Test ---")
        image_stream.seek(0) # Reset stream position before use
        encoded_img, encode_status = stega_encode(image_stream, SECRET_MESSAGE, TEST_PASSWORD)
        
        if encoded_img is None:
            print(f"Encode failed: {encode_status}")
            return
            
        print(f"Encode successful. Status: {encode_status}")

        encoded_stream = io.BytesIO()
        encoded_img.save(encoded_stream, format='PNG')
        encoded_stream.seek(0)
        
        print("\n--- Starting Stega Decode Test ---")

        decoded_message, decode_status = stega_decode(encoded_stream, TEST_PASSWORD)

        print(f"Decode successful. Status: {decode_status}")
        
        print("\n--- Verification ---")
        if decoded_message == SECRET_MESSAGE:
            print("✅ Data integrity check passed: Message decoded correctly.")
        else:
            print("❌ Data integrity check FAILED.")
            
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == '__main__':
    run_tests()