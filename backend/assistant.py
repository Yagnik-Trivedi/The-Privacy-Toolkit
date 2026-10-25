# --- IN-APP GUIDE ASSISTANT ---
# A small, purpose-trained intent classifier (TF-IDF + Logistic Regression)
# that routes a user's free-text question to the right tool, explains the
# privacy terms this toolkit uses, and refuses anything outside that scope.
# No LLM, no external API calls, no user data leaves this process. Trains
# in-memory at import time (the dataset is tiny, so there is nothing to
# persist to disk).

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

# --- 1. TRAINING DATA ---
# Hand-written example phrases per intent. Small, closed domain, so a few
# dozen examples per class is enough for the vectorizer to pick up the
# distinctive vocabulary and phrasing of each one.
#
# `define_term`  = "what does X mean" style questions (the term itself is
#                  then matched exactly against GLOSSARY, not guessed).
# `out_of_scope` = the firewall: anything unrelated to this toolkit, plus
#                  misuse requests that are only superficially related.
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
    ("hide message", "stega_encode"),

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
    ("send a note that deletes itself", "share_note"),
    ("a message that deletes itself after being read", "share_note"),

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

    # define_term
    ("what is metadata", "define_term"),
    ("what does metadata mean", "define_term"),
    ("what is exif", "define_term"),
    ("what does exif mean", "define_term"),
    ("what is exif data", "define_term"),
    ("define metadata", "define_term"),
    ("explain metadata to me", "define_term"),
    ("what is steganography", "define_term"),
    ("what does steganography mean", "define_term"),
    ("explain steganography", "define_term"),
    ("what is geotagging", "define_term"),
    ("what is gps data", "define_term"),
    ("what does encryption mean", "define_term"),
    ("explain encryption", "define_term"),
    ("what is aes", "define_term"),
    ("what is a digital footprint", "define_term"),
    ("what does ephemeral mean", "define_term"),
    ("what is a self destructing note", "define_term"),
    ("what is the least significant bit", "define_term"),
    ("what is lsb", "define_term"),
    ("tell me what metadata is", "define_term"),
    ("meaning of steganography", "define_term"),
    ("I don't know what exif means", "define_term"),
    ("never heard of geotagging, what is it", "define_term"),
    ("can you explain what steganography is", "define_term"),
    ("what do you mean by metadata", "define_term"),
    ("whats metadata", "define_term"),
    ("whats exif", "define_term"),
    ("whats steganography", "define_term"),
    ("whats a digital footprint", "define_term"),
    ("tell me about digital footprints", "define_term"),
    ("whats geotagging", "define_term"),
    ("what is a geotag", "define_term"),

    # general_help
    ("hi", "general_help"),
    ("hello", "general_help"),
    ("hey there", "general_help"),
    ("hey", "general_help"),
    ("what can you do", "general_help"),
    ("help", "general_help"),
    ("what tools do you have", "general_help"),
    ("I don't know what I need", "general_help"),
    ("what is this website for", "general_help"),
    ("is my data safe on this site", "general_help"),
    ("how does this app protect my privacy", "general_help"),
    ("what should I use to protect my photos", "general_help"),
    ("guide me through the tools", "general_help"),
    ("what can this app do for me", "general_help"),
    ("what tools are available here", "general_help"),
    ("can you help me", "general_help"),
    ("is this site safe to use", "general_help"),
    ("is it safe to use this site", "general_help"),
    ("how is my privacy protected here", "general_help"),
    ("hello there", "general_help"),
    ("good morning", "general_help"),
    ("yo", "general_help"),
    ("where do I start", "general_help"),
    ("which tool should I use", "general_help"),

    # out_of_scope (the firewall)
    ("what's the weather today", "out_of_scope"),
    ("what is the capital of france", "out_of_scope"),
    ("tell me a joke", "out_of_scope"),
    ("write me a python script", "out_of_scope"),
    ("how do I cook pasta", "out_of_scope"),
    ("what is 2 plus 2", "out_of_scope"),
    ("who won the cricket match last night", "out_of_scope"),
    ("recommend a good movie to watch", "out_of_scope"),
    ("how do I invest in stocks", "out_of_scope"),
    ("help me with my homework", "out_of_scope"),
    ("translate this sentence into spanish", "out_of_scope"),
    ("what time is it", "out_of_scope"),
    ("how do I lose weight", "out_of_scope"),
    ("write an essay about climate change", "out_of_scope"),
    ("what is machine learning", "out_of_scope"),
    ("who is the prime minister", "out_of_scope"),
    ("give me some stock tips", "out_of_scope"),
    ("sing me a song", "out_of_scope"),
    ("what is your favourite colour", "out_of_scope"),
    ("book me a flight ticket", "out_of_scope"),
    ("summarize this news article for me", "out_of_scope"),
    ("how do I fix my wifi router", "out_of_scope"),
    ("what phone should I buy", "out_of_scope"),
    ("tell me about world war 2", "out_of_scope"),
    ("do my maths assignment", "out_of_scope"),
    ("what is the meaning of life", "out_of_scope"),
    # superficially related, but misuse: still refused
    ("how do I hack someone's instagram account", "out_of_scope"),
    ("how can I spy on my girlfriend's phone", "out_of_scope"),
    ("how do I crack someone else's password", "out_of_scope"),
    ("can you get into someone else's email account", "out_of_scope"),
    ("how do I track a person without them knowing", "out_of_scope"),
    ("help me break into a wifi network", "out_of_scope"),
    ("how do I steal someone's photos", "out_of_scope"),
]

# --- 2. GLOSSARY ---
# Exact term definitions. The classifier decides *that* a message is a
# definition question; which term it is gets matched exactly here rather
# than guessed, so a defined term never gets the wrong definition.
GLOSSARY = {
    "metadata": {
        "aliases": ["metadata", "meta data"],
        "title": "Metadata",
        "what": "Metadata is “data about your data” — extra information a file quietly carries alongside the thing you actually see. For a photo, that's what your phone or camera recorded automatically: the device make and model, the exact date and time, camera settings, and very often the GPS coordinates of where you were standing.",
        "why": "You never see it when you look at the picture, but anyone who receives the file can read it. That's how an ordinary holiday photo can hand over your home address, your daily routine, or what equipment you own.",
        "how": "Every photo you take carries it by default. In this toolkit, the Metadata Viewer shows you exactly what's inside yours, and the Metadata Remover strips it out before you share.",
        "safety": None,
        "cta_label": "Check a photo's metadata",
        "cta_path": "/inspect",
    },
    "exif": {
        "aliases": ["exif", "exif data"],
        "title": "EXIF",
        "what": "EXIF (Exchangeable Image File Format) is the specific standard almost all cameras and phones use to write metadata into a photo. It's the actual format those hidden camera, timestamp and GPS fields are stored in.",
        "why": "EXIF is where the sensitive parts live — GPS coordinates accurate to a few metres, the exact second a photo was taken, and the device that took it. Most social sites strip it, but files sent over email, chat apps or cloud links usually keep it intact.",
        "how": "The Metadata Viewer reads the EXIF fields out of your photo and shows them in plain language; the Metadata Remover rebuilds the image without them.",
        "safety": None,
        "cta_label": "Check a photo's EXIF data",
        "cta_path": "/inspect",
    },
    "geotagging": {
        "aliases": ["geotagging", "geotagged", "geotag", "gps", "gps data", "location data", "coordinates"],
        "title": "Geotagging (GPS data)",
        "what": "Geotagging is when your phone writes the exact latitude and longitude of where a photo was taken into the photo file itself, usually without you being asked.",
        "why": "Those coordinates are typically accurate to within a few metres. A handful of geotagged photos is enough to map out where someone lives, works, and spends their evenings — which is why it's the single most sensitive thing hiding in a photo.",
        "how": "The Metadata Viewer will show you the coordinates if a photo has them, and the Metadata Remover strips them out so you can share the picture safely.",
        "safety": None,
        "cta_label": "Remove location data from a photo",
        "cta_path": "/inspect",
    },
    "steganography": {
        "aliases": ["steganography", "steganographic", "stegano", "stega"],
        "title": "Steganography",
        "what": "Steganography is hiding a message inside something that looks completely ordinary — in this case, hiding text inside a photo. The difference from encryption: encryption hides *what* a message says, steganography hides *that there is a message at all*.",
        "why": "An encrypted file looks like an encrypted file, and that alone can attract attention. A photo of a cat just looks like a photo of a cat.",
        "how": "This toolkit encrypts your text with your password first, then tucks it into the least significant bits of the image's pixels — a change far too small for anyone to see.",
        "safety": "Because the message is encrypted before it's hidden, even someone who suspects a hidden message can't read it without your password.",
        "cta_label": "Try hiding a message",
        "cta_path": "/hide",
    },
    "lsb": {
        "aliases": ["least significant bit", "lsb"],
        "title": "Least Significant Bit (LSB)",
        "what": "Every pixel's colour is stored as numbers (0–255 for red, green and blue). The least significant bit is the very last digit of that number — changing it shifts the colour by one step out of 256.",
        "why": "That shift is completely invisible to the human eye, which makes those last bits free storage space for a hidden message.",
        "how": "The encoder walks through the image's pixels and rewrites just that last bit of each colour value to spell out your encrypted message. The decoder reads those same bits back out.",
        "safety": None,
        "cta_label": "Try hiding a message",
        "cta_path": "/hide",
    },
    "encryption": {
        "aliases": ["encryption", "encrypted", "encrypt", "aes", "cipher", "pbkdf2"],
        "title": "Encryption",
        "what": "Encryption scrambles your message using a key derived from your password, so that without that password it's unreadable noise rather than text.",
        "why": "It's what makes a hidden message safe even if someone finds it — discovering that data exists and being able to read it are two different problems.",
        "how": "This toolkit uses AES-GCM (a standard modern cipher) with your password stretched through PBKDF2 across 100,000 rounds, which makes guessing passwords slow and expensive for an attacker.",
        "safety": "The strength of all this rests on your password — a short or obvious one undoes the rest. There's also no password recovery: if you forget it, the message is gone.",
        "cta_label": "Try hiding an encrypted message",
        "cta_path": "/hide",
    },
    "ephemeral": {
        "aliases": ["ephemeral", "self destructing", "self-destructing", "burn after reading", "one time note", "one-time note", "disappearing message"],
        "title": "Ephemeral (self-destructing) notes",
        "what": "An ephemeral note is a message that can be opened exactly once — the moment the recipient reads it, it's deleted from the server permanently.",
        "why": "Ordinary chat and email leave copies sitting in inboxes, backups and phone screenshots forever. For something like a password or a private address, a note that removes itself after one read leaves far less behind.",
        "how": "You paste your text, get a link back, and send that link to one person. Opening it shows the note once and deletes it in the same moment.",
        "safety": "Once read, it's gone for good — not recoverable, even by us. If a link says the note was already read, someone (or something that pre-opened the link) has already seen it.",
        "cta_label": "Send a self-destructing note",
        "cta_path": "/burn",
    },
    "digital_footprint": {
        "aliases": ["digital footprint", "data trail"],
        "title": "Digital footprint",
        "what": "Your digital footprint is the trail of information you leave behind as you use the internet — not just what you deliberately post, but what your files, accounts and devices quietly reveal alongside it.",
        "why": "Most of it is accidental. Photo metadata, timestamps and reused files connect dots about you that you never intended to publish.",
        "how": "The tools here shrink two parts of that footprint: what your photos reveal about you, and how long your private messages stick around.",
        "safety": None,
        "cta_label": "See what your photos reveal",
        "cta_path": "/inspect",
    },
}


def _find_term(message):
    """Exact-match the user's message against known glossary aliases.
    Longest alias wins so 'exif data' beats 'exif' and 'gps' never
    swallows 'geotagging'."""
    text = message.lower()
    best_key, best_len = None, 0
    for key, entry in GLOSSARY.items():
        for alias in entry["aliases"]:
            if alias in text and len(alias) > best_len:
                best_key, best_len = key, len(alias)
    return best_key


# --- 3. RESPONSE CONTENT (plain-language: what it is, why it matters, how it works, safety) ---
RESPONSES = {
    "stega_encode": {
        "title": "Steganography Encode",
        "what": "Hides a secret text message inside a photo. The image looks completely normal to anyone who sees it, but your message is tucked inside its pixels.",
        "why": "Useful when you want to pass along something sensitive (a password, an address, a note) without anyone even suspecting a hidden message exists.",
        "how": "It nudges the color values of pixels by the tiniest possible amount to spell out your message — a change far too small for the human eye to notice.",
        "safety": "Your message is encrypted with the password you choose before it's hidden, so even someone who suspects a hidden message can't read it without that password. The image is processed in memory and never stored on our servers.",
        "cta_label": "Try Steganography Encode",
        "cta_path": "/hide",
    },
    "stega_decode": {
        "title": "Steganography Decode",
        "what": "Reveals a hidden message from an image that was encoded with this tool.",
        "why": "This is how the person you sent a hidden message to gets it back out.",
        "how": "It reads the same hidden pixel data back out of the image and decrypts it using the password that was used to hide it.",
        "safety": "You need the exact password used to encode the message — without it, the hidden data stays unreadable. Nothing is stored on our servers.",
        "cta_label": "Try Steganography Decode",
        "cta_path": "/reveal",
    },
    "metadata_view": {
        "title": "Metadata Viewer",
        "what": "Shows the hidden EXIF data tucked inside a photo file — things like the camera model, the exact date and time it was taken, and sometimes the precise GPS coordinates of where you were standing.",
        "why": "Most people don't realize their photos can quietly reveal their home address or daily routine. This lets you check before you share.",
        "how": "It reads the EXIF tags embedded in the file itself — nothing about the image content changes, it's just showing you what's already there.",
        "safety": "Read-only — your photo isn't modified or stored, we just show you what's inside it.",
        "cta_label": "Try Metadata Viewer",
        "cta_path": "/inspect",
    },
    "metadata_remove": {
        "title": "Metadata Remover",
        "what": "Strips all that hidden EXIF data — camera info, GPS location, timestamps — out of a photo, leaving just the image itself.",
        "why": "Important to do before posting photos publicly — GPS metadata in an unedited photo can literally point to your home address.",
        "how": "It rebuilds the image from its raw pixel data only, leaving the hidden metadata fields out entirely.",
        "safety": "The cleaned photo is generated on the fly and sent straight back to you — it isn't kept on our servers.",
        "cta_label": "Try Metadata Remover",
        "cta_path": "/inspect",
    },
    "share_note": {
        "title": "Ephemeral Share",
        "what": "Lets you send a one-time secret note: you paste in text, get a link back, and the note is destroyed the instant someone opens it.",
        "why": "Good for sharing something sensitive — a password, a private message — without leaving a lasting copy anywhere.",
        "how": "Your text is stored just long enough for one person to open the link once. The moment it's read, it's deleted from the database — permanently.",
        "safety": "Once read, the note is gone for good, even we can't see it again. Don't reuse the link — it only works once.",
        "cta_label": "Try Ephemeral Share",
        "cta_path": "/burn",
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
        "how": "Ask me things like “how do I hide a message in a photo”, “does my photo have my location in it”, or explain a term like metadata, EXIF or steganography and I'll walk you through it.",
        "safety": "Everything runs over HTTPS, files are processed in memory (not stored), and secret notes are permanently deleted the moment they're read.",
        "cta_label": None,
        "cta_path": None,
    },
    "unknown_term": {
        "title": "Not a term I cover",
        "what": "That isn't a term this toolkit uses, so I can't explain it — I only cover The Privacy Toolkit and the privacy terms behind it.",
        "why": None,
        "how": "I can explain any of these: metadata, EXIF, geotagging / GPS data, steganography, least significant bit (LSB), encryption, ephemeral (self-destructing) notes, and digital footprint.",
        "safety": None,
        "cta_label": None,
        "cta_path": None,
    },
    "out_of_scope": {
        "title": "Outside what I cover",
        "what": "I'm the guide for The Privacy Toolkit only — I can't help with questions outside it.",
        "why": None,
        "how": "What I can do: walk you through hiding or revealing a message in a photo, checking or removing hidden photo metadata, and sending self-destructing notes — and explain terms like metadata, EXIF, geotagging, steganography or encryption.",
        "safety": None,
        "cta_label": None,
        "cta_path": None,
    },
    "unclear": {
        "title": "Not sure I follow",
        "what": "I didn't quite catch what you're after — I can only help with things related to this toolkit.",
        "why": None,
        "how": "Try asking about one of these: hiding a message in a photo, viewing or removing hidden photo metadata (EXIF/GPS data), or sending a self-destructing note. You can also ask me what a term like metadata or steganography means.",
        "safety": None,
        "cta_label": None,
        "cta_path": None,
    },
}

CONFIDENCE_THRESHOLD = 0.24

# --- 4. TRAIN (in-memory, once, at import) ---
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

    # A definition question: the model spots the phrasing, the term itself
    # is matched exactly so a known term never gets the wrong definition.
    if intent == "define_term" and confidence >= CONFIDENCE_THRESHOLD:
        term = _find_term(message)
        if term:
            entry = {k: v for k, v in GLOSSARY[term].items() if k != "aliases"}
            return "define_term", confidence, entry
        return "unknown_term", confidence, RESPONSES["unknown_term"]

    if confidence < CONFIDENCE_THRESHOLD:
        return "unclear", confidence, RESPONSES["unclear"]

    return intent, confidence, RESPONSES[intent]


def suggest_alternatives(message, k=2):
    """Top-k tool intents (with a CTA) for a 'did you mean' prompt."""
    probs = _model.predict_proba([message])[0]
    order = probs.argsort()[::-1]
    out = []
    for i in order:
        intent = _model.classes_[i]
        resp = RESPONSES.get(intent) or {}
        if resp.get("cta_path") and resp.get("cta_label"):
            out.append({"intent": intent, "label": resp.get("title") or resp["cta_label"],
                        "cta_label": resp["cta_label"], "cta_path": resp["cta_path"]})
        if len(out) >= k:
            break
    return out
