import sqlite3
import os

# Define the database name
DB_NAME = 'notes.db'

def create_database():
    """
    Creates the 'notes.db' database and the 'notes' table
    if they don't already exist.
    """
    
    # Check if the database file already exists
    if os.path.exists(DB_NAME):
        print(f"Database '{DB_NAME}' already exists.")
        return

    print(f"Creating database '{DB_NAME}'...")
    
    try:
        # conn will create the file if it doesn't exist
        conn = sqlite3.connect(DB_NAME)
        cursor = conn.cursor()

        # --- Create the 'notes' table ---
        # This table will store our ephemeral (self-destructing) notes.
        # - id: A unique, random 8-character string (our "share link")
        # - content: The encrypted text note
        # - created_at: A timestamp to know when it was made
        
        cursor.execute('''
        CREATE TABLE notes (
            id TEXT PRIMARY KEY,
            content TEXT NOT-NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        ''')

        # Commit the changes and close the connection
        conn.commit()
        conn.close()
        
        print(f"Successfully created '{DB_NAME}' and 'notes' table.")

    except sqlite3.Error as e:
        print(f"An error occurred: {e}")
        # If something went wrong, delete the partial db file
        if os.path.exists(DB_NAME):
            os.remove(DB_NAME)
        print("Database creation failed.")

# --- MAIN RUNNER ---
# This makes the script runnable from the command line
if __name__ == '__main__':
    create_database()