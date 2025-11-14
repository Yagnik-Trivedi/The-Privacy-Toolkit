import sqlite3
import os

DB_NAME = 'notes.db'

def create_database():
    """
    Deletes the old DB file (if it exists) and
    creates a new, correct one with the 'notes' table.
    """
    
    if os.path.exists(DB_NAME):
        try:
            os.remove(DB_NAME)
            print(f"Removed old '{DB_NAME}'.")
        except Exception as e:
            print(f"Could not remove old '{DB_NAME}': {e}")
            print("This might be because your server is still running.")
            print("Please stop your 'python server.py' terminal and try again.")
            return

    print(f"Creating new database '{DB_NAME}'...")
    
    try:
        conn = sqlite3.connect(DB_NAME)
        cursor = conn.cursor()

        # --- Reverted to the original, simple 1-read table ---
        cursor.execute('''
        CREATE TABLE notes (
            id TEXT PRIMARY KEY,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        ''')

        conn.commit()
        conn.close()
        
        print(f"Successfully created '{DB_NAME}' and 'notes' table.")

    except sqlite3.Error as e:
        print(f"An error occurred: {e}")

if __name__ == '__main__':
    create_database()