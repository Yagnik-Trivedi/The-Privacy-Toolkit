import sqlite3

DB_NAME = 'notes.db'

def init_db():
    """
    Connects to the DB and creates the 'notes' table if it doesn't exist.
    This is safe to run every time the server starts.
    """
    try:
        conn = sqlite3.connect(DB_NAME)
        cursor = conn.cursor()

        # Use "IF NOT EXISTS" to prevent errors if the table is already there
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS notes (
            id TEXT PRIMARY KEY,
            content TEXT NOT NULL
        )
        ''')

        conn.commit()
        conn.close()
        
        print(f"Database '{DB_NAME}' initialized successfully.")

    except sqlite3.Error as e:
        print(f"An error occurred during database initialization: {e}")

if __name__ == '__main__':
    # This allows you to still run 'python db_setup.py' locally
    # to test it if you want.
    init_db()