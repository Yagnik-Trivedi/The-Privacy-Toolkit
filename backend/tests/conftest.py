import os, sys, tempfile
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("NOTES_DB", os.path.join(tempfile.mkdtemp(), "notes.db"))

import firebase_admin
from firebase_admin import credentials

# No real Firebase in tests: stub credential loading and app init.
mock.patch.object(credentials, "Certificate", lambda *a, **k: object()).start()
mock.patch.object(firebase_admin, "initialize_app", lambda *a, **k: None).start()
