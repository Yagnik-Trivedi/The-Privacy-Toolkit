import sqlite3

DB_NAME = 'notes.db'

def init_db(db_name=DB_NAME):
    """
    Connects to the DB and creates the 'notes' table if it doesn't exist.
    This is safe to run every time the server starts.
    """
    try:
        conn = sqlite3.connect(db_name)
        cursor = conn.cursor()

        # Use "IF NOT EXISTS" to prevent errors if the table is already there
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS notes (
            id TEXT PRIMARY KEY,
            content TEXT NOT NULL,
            created_at INTEGER,
            expires_at INTEGER
        )
        ''')
        # Migrate databases created before expiry existed.
        cols = {row[1] for row in cursor.execute("PRAGMA table_info(notes)")}
        if 'created_at' not in cols:
            cursor.execute("ALTER TABLE notes ADD COLUMN created_at INTEGER")
        if 'expires_at' not in cols:
            cursor.execute("ALTER TABLE notes ADD COLUMN expires_at INTEGER")
        # Notes written before expiry existed get the default 24h from now.
        cursor.execute(
            "UPDATE notes SET expires_at = CAST(strftime('%s','now') AS INTEGER) + 86400 "
            "WHERE expires_at IS NULL"
        )

        conn.commit()
        conn.close()
        
        print(f"Database '{db_name}' initialized successfully.")

    except sqlite3.Error as e:
        print(f"An error occurred during database initialization: {e}")

if __name__ == '__main__':
    # This allows you to still run 'python db_setup.py' locally
    # to test it if you want.
    init_db()