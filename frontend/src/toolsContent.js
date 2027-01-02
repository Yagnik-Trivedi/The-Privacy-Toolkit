// Copy for the public tool explainers. Plain data so vite.config.js can also
// render it into the static HTML that crawlers see.
export const TOOLS = {
  metadata: {
    to: '/inspect', tag: 'Exif metadata', title: 'Inspect & Scrub', h1: 'What does your photo give away?',
    intro: 'Every phone photo carries hidden notes called EXIF metadata: where it was taken, on what device and exactly when. Inspect & Scrub shows you those notes and strips them before you share.',
    risk: ['Latitude 21.1702° N, longitude 72.8311° E: accurate to a few metres, often your front door.', 'Camera iPhone 14 Pro, software iOS 18.6: links your photos to each other and to you.', 'Taken Friday 19:42: reveals routines, like when you are home.'],
    steps: ['Open Inspect & Scrub. No account needed.', 'Drop a photo. You get an exposure report; location stays hidden until you choose to look.', 'Press “Scrub all & download” to get a clean copy with the same pixels.'],
    how: 'Everything happens in your browser: the photo is never uploaded. We read the EXIF block on your device, and scrubbing redraws the image from its pixels alone, so no metadata survives.',
    limits: ['Scrubbing removes EXIF only. The picture itself can still give away a place (a street sign, a view from a window).', 'Most social networks strip EXIF on upload anyway, but email, chat “document” sends and cloud links usually keep it.', 'HEIC and RAW files aren’t supported yet; export to JPG first.'],
  },
  steganography: {
    to: '/hide', tag: 'Steganography', title: 'Hide & Reveal a Message', h1: 'Hide a message in plain sight.',
    intro: 'Steganography hides the fact that a message exists. We encrypt your message with a password, then tuck it into the lowest bit of the picture’s pixels. To everyone else it’s just a photo.',
    risk: ['A message sent as text is visibly a secret. A photo of your cat isn’t.', 'Only someone with the image and the password can read it.'],
    steps: ['Open Hide a Message, no account needed. Drop a cover image and write up to 60 words.', 'Pick a strong password, or press Generate for a four-word passphrase.', 'Download the PNG and send it as a file. Share the password separately, ideally as a burn note.', 'The recipient opens Reveal a Message, drops the image and enters the password.'],
    how: 'Everything happens in your browser: the picture, the message and the password are never uploaded. Your message is encrypted with AES-256-GCM using a key derived from your password with PBKDF2-SHA256 (100,000 rounds). The ciphertext is written into the least-significant bit of each colour channel. A wrong password fails the GCM check, so tampering is detected.',
    limits: ['Chat apps and social networks recompress images and destroy the hidden message. Always send the PNG as a file.', 'It hides a message from casual eyes, not from forensic analysis that looks for steganography.', 'The protection is only as strong as the password.'],
  },
  'burn-notes': {
    tag: 'One-time link', title: 'Burn Note', h1: 'Send a secret that reads once.',
    intro: 'A burn note is a link that shows its message exactly once, then deletes it. Use it for Wi-Fi passwords, door codes and anything you don’t want sitting in a chat history.',
    risk: ['Passwords pasted into chats live forever in backups and on every device in the conversation.', 'A burn note leaves only a dead link behind.'],
    steps: ['Open Burn Note, write the note (up to 5,000 characters) and pick an expiry: 1 hour, 24 hours or 7 days.', 'Copy the link, or show the QR code to someone in the room.', 'When they open it and press “Open and destroy”, the note is shown and deleted.'],
    how: 'Your browser encrypts the note with a random AES-256-GCM key before sending it. The key is placed after the # in the link, a part browsers never send to servers, so we only ever store ciphertext. The note is deleted on first read, or swept at expiry.',
    limits: ['Anyone who has the full link can read the note once. Send it to the right person.', 'Link previews: the note isn’t fetched until the recipient presses the button, so chat apps building a preview can’t burn it.', 'Once shown, the recipient can copy or screenshot it. We can’t stop that.'],
  },
  'link-cleaner': {
    to: '/links', tag: 'Tracking parameters', title: 'Link Cleaner', h1: 'What does your link say about you?',
    intro: 'Links copied from apps, ads and newsletters often carry extra parts that tell the site who shared them and where. The link cleaner removes the known ones and keeps the rest.',
    risk: ['?igsh=… and ?si=… can connect the person who opens a link with the person who shared it.', 'utm_source and fbclid tell the site which app, mail or ad brought you.', 'Some links first go through Facebook or Google, which record the click.'],
    steps: ['Open the link cleaner. No account needed.', 'Paste the link. You see at once what was removed.', 'Copy the clean link and share it.'],
    how: 'Your browser compares the names in the link with a short list of known tracking parameters. The link is never opened, sent or stored.',
    limits: ['Only known tracking is removed. A site can still hide an identifier in another part of the link.', 'Short links such as bit.ly stay as they are, because reading them means opening them.', 'Test the clean link if it matters: a few sites need the parts we remove.'],
  },
};
