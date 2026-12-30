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
    title: 'Remove EXIF & GPS Data from Photos | The Privacy Toolkit',
    description: 'See what your photos give away — GPS location, camera, date and time — and strip EXIF metadata before you share. Free online photo metadata viewer and remover.',
  },
  '/tools/steganography': {
    title: 'Hide a Secret Message in an Image | The Privacy Toolkit',
    description: 'Hide a password-protected, AES-256 encrypted message inside a photo. Free online steganography tool to encode and decode hidden text in images.',
  },
  '/tools/burn-notes': {
    title: 'Self-Destructing Notes, One-Time Secret Links | The Privacy Toolkit',
    description: 'Send a password or private message as a link that can be read once, then deletes itself. End-to-end encrypted burn-after-reading notes, free.',
  },
  '/tools/link-cleaner': {
    title: 'Remove Tracking from Links (utm, fbclid, igsh) | The Privacy Toolkit',
    description: 'Paste a link and get it back without tracking parameters such as utm_source, fbclid and igsh. Free, and the link never leaves your browser.',
  },
  '/how-it-works': {
    title: 'How It Works: Encryption & Steganography | The Privacy Toolkit',
    description: 'How The Privacy Toolkit protects you: AES-256-GCM encryption, in-memory EXIF metadata removal, least-significant-bit steganography and zero-knowledge burn notes.',
  },
  '/privacy': {
    title: 'Privacy Policy — The Privacy Toolkit',
    description: 'What The Privacy Toolkit stores and what it never does: photos you scrub never leave your device, others are processed in memory and never saved, notes are stored only as ciphertext, and there are no trackers.',
  },
};

// Home page tool cards. Rendered by Landing and prerendered by vite.config.js.
export const HOME_H1 = 'Share the photo. Not the fine print.';
export const HOME_TOOLS = [
  { n: '01', name: 'Inspect & Scrub', h2: 'Remove EXIF & GPS metadata from photos', body: 'See the location, device and time hidden in a photo, then strip it in one click.', to: '/tools/metadata' },
  { n: '02', name: 'Hide a Message', h2: 'Hide a secret message inside an image', body: 'Tuck an encrypted message inside an ordinary-looking picture.', to: '/tools/steganography' },
  { n: '03', name: 'Reveal a Message', h2: 'Reveal a hidden message from an image', body: 'Got the picture and the password? Get the message back.', to: '/tools/steganography' },
  { n: '04', name: 'Burn Note', h2: 'Send self-destructing notes', body: 'Send a password or secret as a link that works exactly once.', to: '/tools/burn-notes' },
];

export const canonicalFor = (path) => SITE + (path.length > 1 ? path.replace(/\/+$/, '') : '/');
