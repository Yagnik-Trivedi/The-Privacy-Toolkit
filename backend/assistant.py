# --- IN-APP GUIDE ASSISTANT ---
# A small, purpose-trained intent classifier (TF-IDF + Logistic Regression)
# that routes a user's free-text question to the right tool and returns a
# plain-language explanation. No LLM, no external API calls, no user data
# leaves this process. Trains in-memory at import time (dataset is tiny,
# training takes well under a second, so there's nothing to persist to disk).

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

# --- 1. TRAINING DATA ---
# Hand-written example phrases per intent. Small, closed domain (6 tools),
# so a few dozen examples per class is enough for the vectorizer to pick up
# the distinctive vocabulary of each tool.
TRAINING_DATA = [
    # stega_encode
    ("how do I hide a secret message in a photo", "stega_encode"),
    ("hide text inside an image", "stega_encode"),
    ("I want to encode a message into a picture", "stega_encode"),
    ("steganography encode", "stega_encode"),
    ("conceal a message in an image file", "stega_encode"),
    ("embed a hidden text in my photo", "stega_encode"),
    ("put a secret password inside an image", "stega_encode"),
    ("hide information inside a picture secretly", "stega_encode"),
    ("how to encrypt and hide a message in an image", "stega_encode"),
    ("I need to send a secret hidden in a photo", "stega_encode"),
    ("stash a note inside a jpg without anyone noticing", "stega_encode"),
    ("hide my message in this picture", "stega_encode"),
    ("encode secret text into photo pixels", "stega_encode"),
    ("how do I use the steganography encoder", "stega_encode"),
    ("write invisible text into an image", "stega_encode"),

    # stega_decode
    ("how do I read a hidden message from an image", "stega_decode"),
    ("decode a secret from this photo", "stega_decode"),
    ("extract the hidden text in an image", "stega_decode"),
    ("reveal the message someone hid in this picture", "stega_decode"),
    ("steganography decode", "stega_decode"),
    ("uncover the secret inside this image file", "stega_decode"),
    ("I got an image with a hidden message, how do I open it", "stega_decode"),
    ("read the encoded message from a picture", "stega_decode"),
    ("decrypt the hidden text in this photo", "stega_decode"),
    ("how do I use the steganography decoder", "stega_decode"),
    ("find the secret text embedded in this image", "stega_decode"),
    ("get the hidden password out of this picture", "stega_decode"),
    ("decode", "stega_decode"),
    ("decode image", "stega_decode"),

    # steganography glossary (routes to the tool whose explanation covers it)
    ("what is steganography", "stega_encode"),
    ("what does steganography mean", "stega_encode"),
    ("what is stega", "stega_encode"),
    ("explain steganography to me", "stega_encode"),

    # metadata_view
    ("does this photo have my location in it", "metadata_view"),
    ("show me the metadata of this image", "metadata_view"),
    ("check exif data on a picture", "metadata_view"),
    ("what information is hidden in my photo", "metadata_view"),
    ("view the camera details stored in this image", "metadata_view"),
    ("can people see where I took this photo", "metadata_view"),
    ("inspect exif metadata", "metadata_view"),
    ("what data does my photo reveal about me", "metadata_view"),
    ("see gps coordinates embedded in a picture", "metadata_view"),
    ("how do I check what's hidden inside a photo file", "metadata_view"),
    ("read exif tags from an image", "metadata_view"),
    ("does my picture leak my address", "metadata_view"),
    ("does this photo reveal where I live", "metadata_view"),
    ("will this picture show people my home address", "metadata_view"),
    ("can this image expose my location to someone", "metadata_view"),
    ("check if my photo gives away where I was", "metadata_view"),
    ("check exif", "metadata_view"),
    ("view metadata", "metadata_view"),
    ("check photo metadata", "metadata_view"),

    # metadata/exif glossary (routes to the tool whose explanation covers it)
    ("what is metadata", "metadata_view"),
    ("what does metadata mean", "metadata_view"),
    ("what is exif", "metadata_view"),
    ("what does exif mean", "metadata_view"),
    ("define metadata", "metadata_view"),
    ("explain metadata to me", "metadata_view"),
    ("what is exif data", "metadata_view"),

    # metadata_remove
    ("remove the location data from my photo", "metadata_remove"),
    ("strip exif metadata before I post this picture", "metadata_remove"),
    ("scrub gps data from an image", "metadata_remove"),
    ("clean my photo before sharing it online", "metadata_remove"),
    ("delete hidden camera info from a picture", "metadata_remove"),
    ("how do I remove metadata from a photo", "metadata_remove"),
    ("make my picture safe to post by removing exif data", "metadata_remove"),
    ("wipe the metadata off this image", "metadata_remove"),
    ("erase timestamp and location from my photo", "metadata_remove"),
    ("sanitize a picture before uploading", "metadata_remove"),
    ("strip hidden data from my image", "metadata_remove"),
    ("strip metadata", "metadata_remove"),
    ("remove exif from image", "metadata_remove"),
    ("remove metadata", "metadata_remove"),

    # share_note
    ("send a secret note that disappears after reading", "share_note"),
    ("share a one time message", "share_note"),
    ("create a self destructing note", "share_note"),
    ("I want to send a password that deletes itself after it's read", "share_note"),
    ("how do I share a secret that can only be read once", "share_note"),
    ("burn after reading note", "share_note"),
    ("send a private message that self destructs", "share_note"),
    ("create a link that shows a secret only once", "share_note"),
    ("share sensitive text securely and temporarily", "share_note"),
    ("how do I use the ephemeral note tool", "share_note"),
    ("send a password that vanishes after being read once", "share_note"),
    ("send a message that disappears after one view", "share_note"),
    ("self destructing note", "share_note"),
    ("one time secret link", "share_note"),
    ("what is a self destructing note", "share_note"),
    ("what does ephemeral mean", "share_note"),

    # view_note
    ("I got a secret note link, how do I open it", "view_note"),
    ("someone sent me a one time note", "view_note"),
    ("how do I read a self destructing note", "view_note"),
    ("open a shared secret note link", "view_note"),
    ("view the note that was shared with me", "view_note"),
    ("what happens when I open a burn after reading link", "view_note"),
    ("someone gave me a link to a secret note", "view_note"),
    ("I received a self destructing note link", "view_note"),
    ("got sent a one time secret link, what do I do", "view_note"),
    ("a friend shared a secret note link with me", "view_note"),

    # general_help
    ("hi", "general_help"),
    ("hello", "general_help"),
    ("hey there", "general_help"),
    ("what can you do", "general_help"),
    ("help", "general_help"),
    ("what tools do you have", "general_help"),
    ("I don't know what I need", "general_help"),
    ("what is this website for", "general_help"),
    ("is my data safe on this site", "general_help"),
    ("how does this app protect my privacy", "general_help"),
    ("what should I use to protect my photos", "general_help"),
    ("guide me through the tools", "general_help"),
    ("hi there", "general_help"),
    ("hey", "general_help"),
    ("what can this app do for me", "general_help"),
    ("what tools are available here", "general_help"),
    ("can you help me", "general_help"),
    ("is this site safe to use", "general_help"),
    ("is it safe to use this site", "general_help"),
    ("how is my privacy protected here", "general_help"),
]

# --- 2. RESPONSE CONTENT (plain-language: what it is, why it matters, how it works, safety) ---
RESPONSES = {
    "stega_encode": {
        "title": "Steganography Encode",
        "what": "Hides a secret text message inside a photo. The image looks completely normal to anyone who sees it, but your message is tucked inside its pixels.",
        "why": "Useful when you want to pass along something sensitive (a password, an address, a note) without anyone even suspecting a hidden message exists.",
        "how": "It nudges the color values of pixels by the tiniest possible amount to spell out your message — a change far too small for the human eye to notice.",
        "safety": "Your message is encrypted with the password you choose before it's hidden, so even someone who suspects a hidden message can't read it without that password. The image is processed in memory and never stored on our servers.",
        "cta_label": "Try Steganography Encode",
        "cta_path": "/stega-encode",
    },
    "stega_decode": {
        "title": "Steganography Decode",
        "what": "Reveals a hidden message from an image that was encoded with this tool.",
        "why": "This is how the person you sent a hidden message to gets it back out.",
        "how": "It reads the same hidden pixel data back out of the image and decrypts it using the password that was used to hide it.",
        "safety": "You need the exact password used to encode the message — without it, the hidden data stays unreadable. Nothing is stored on our servers.",
        "cta_label": "Try Steganography Decode",
        "cta_path": "/stega-decode",
    },
    "metadata_view": {
        "title": "Metadata Viewer",
        "what": "Shows the hidden EXIF data tucked inside a photo file — things like the camera model, the exact date and time it was taken, and sometimes the precise GPS coordinates of where you were standing.",
        "why": "Most people don't realize their photos can quietly reveal their home address or daily routine. This lets you check before you share.",
        "how": "It reads the EXIF tags embedded in the file itself — nothing about the image content changes, it's just showing you what's already there.",
        "safety": "Read-only — your photo isn't modified or stored, we just show you what's inside it.",
        "cta_label": "Try Metadata Viewer",
        "cta_path": "/metadata-view",
    },
    "metadata_remove": {
        "title": "Metadata Remover",
        "what": "Strips all that hidden EXIF data — camera info, GPS location, timestamps — out of a photo, leaving just the image itself.",
        "why": "Important to do before posting photos publicly — GPS metadata in an unedited photo can literally point to your home address.",
        "how": "It rebuilds the image from its raw pixel data only, leaving the hidden metadata fields out entirely.",
        "safety": "The cleaned photo is generated on the fly and sent straight back to you — it isn't kept on our servers.",
        "cta_label": "Try Metadata Remover",
        "cta_path": "/metadata-remove",
    },
    "share_note": {
        "title": "Ephemeral Share",
        "what": "Lets you send a one-time secret note: you paste in text, get a link back, and the note is destroyed the instant someone opens it.",
        "why": "Good for sharing something sensitive — a password, a private message — without leaving a lasting copy anywhere.",
        "how": "Your text is stored just long enough for one person to open the link once. The moment it's read, it's deleted from the database — permanently.",
        "safety": "Once read, the note is gone for good, even we can't see it again. Don't reuse the link — it only works once.",
        "cta_label": "Try Ephemeral Share",
        "cta_path": "/share",
    },
    "view_note": {
        "title": "Reading a Shared Note",
        "what": "If someone sent you a secret-note link, opening it is how you read it — there's no separate page to navigate to, just open the link you were given.",
        "why": "This is the receiving side of the Ephemeral Share tool.",
        "how": "Opening the link fetches the note once and immediately deletes it from the server, so it can only ever be read one time.",
        "safety": "If the link says the note was already read or doesn't exist, that means it's already been opened (by you or someone else) and is gone for good — there's no way to recover it.",
        "cta_label": None,
        "cta_path": None,
    },
    "general_help": {
        "title": "The Privacy Toolkit",
        "what": "A set of tools for keeping your photos and messages private: hiding secret messages inside images, checking and stripping hidden location/camera data from photos, and sending self-destructing notes.",
        "why": "Everyday files leak more than people expect — photos carry GPS data, and plain messages leave permanent copies. These tools close those gaps.",
        "how": "Ask me things like “how do I hide a message in a photo”, “does my photo have my location in it”, or “how do I send a note that deletes itself” and I'll point you to the right tool.",
        "safety": "Everything runs over HTTPS, files are processed in memory (not stored), and secret notes are permanently deleted the moment they're read.",
        "cta_label": None,
        "cta_path": None,
    },
    "unclear": {
        "title": "Not sure I follow",
        "what": "I didn't quite catch what you're after — I can only help with things related to this toolkit.",
        "why": None,
        "how": "Try asking about one of these: hiding a message in a photo, viewing or removing hidden photo metadata (EXIF/GPS data), or sending a self-destructing note.",
        "safety": None,
        "cta_label": None,
        "cta_path": None,
    },
}

CONFIDENCE_THRESHOLD = 0.28

# --- 3. TRAIN (in-memory, once, at import) ---
_texts = [t for t, _ in TRAINING_DATA]
_labels = [l for _, l in TRAINING_DATA]

_model = Pipeline([
    ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=1)),
    ("clf", LogisticRegression(max_iter=1000)),
])
_model.fit(_texts, _labels)


def predict_intent(message):
    """Returns (intent, confidence, response_dict) for a free-text user message."""
    probs = _model.predict_proba([message])[0]
    classes = _model.classes_
    best_idx = probs.argmax()
    intent, confidence = classes[best_idx], float(probs[best_idx])

    if confidence < CONFIDENCE_THRESHOLD:
        return "unclear", confidence, RESPONSES["unclear"]

    return intent, confidence, RESPONSES[intent]
