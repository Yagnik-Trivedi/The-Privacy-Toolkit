// Per-page search metadata for the public routes. Read by useTitle at runtime
// and by vite.config.js at build time, which writes a static HTML file per
// route so crawlers see the right title/description/canonical without JS.
export const SITE = 'https://theprivacytoolkit.netlify.app';

export const PAGES = {
  '/': {
    title: 'The Privacy Toolkit — Remove Photo Metadata, Hide Messages in Images, Self-Destructing Notes',
    description: 'Free, open-source privacy tools: see and remove the hidden GPS location and EXIF data in your photos, hide an encrypted message inside an image, and send notes that self-destruct after one read.',
  },
  '/tools/metadata': {
    title: 'Remove EXIF & GPS Location Data from Photos — Free Metadata Remover',
    description: 'See what your photos give away — GPS location, camera, date and time — and strip EXIF metadata before you share. Free online photo metadata viewer and remover.',
  },
  '/tools/steganography': {
    title: 'Hide a Secret Message in an Image — Free Encrypted Steganography Tool',
    description: 'Hide a password-protected, AES-256 encrypted message inside a photo. Free online steganography tool to encode and decode hidden text in images.',
  },
  '/tools/burn-notes': {
    title: 'Self-Destructing Notes — Send a One-Time Secret Link',
    description: 'Send a password or private message as a link that can be read once, then deletes itself. End-to-end encrypted burn-after-reading notes, free.',
  },
  '/how-it-works': {
    title: 'How It Works — Encryption, EXIF Scrubbing & Steganography Explained',
    description: 'How The Privacy Toolkit protects you: AES-256-GCM encryption, in-memory EXIF metadata removal, least-significant-bit steganography and zero-knowledge burn notes.',
  },
  '/privacy': {
    title: 'Privacy Policy — The Privacy Toolkit',
    description: 'What The Privacy Toolkit stores and what it never does: photos you scrub never leave your device, others are processed in memory and never saved, notes are stored only as ciphertext, and there are no trackers.',
  },
};

export const canonicalFor = (path) => SITE + (path.length > 1 ? path.replace(/\/+$/, '') : '/');
