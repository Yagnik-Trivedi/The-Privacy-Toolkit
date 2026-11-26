import { Link, Navigate, useParams } from 'react-router-dom';
import { Tag, Stamp, useTitle } from '../components/ui';

const TOOLS = {
  metadata: {
    tag: 'Exif metadata', title: 'Inspect & Scrub', h1: 'What does your photo give away?',
    intro: 'Every phone photo carries hidden notes called EXIF metadata: where it was taken, on what device and exactly when. Inspect & Scrub shows you those notes and strips them before you share.',
    risk: ['Latitude 21.1702° N, longitude 72.8311° E: accurate to a few metres, often your front door.', 'Camera iPhone 14 Pro, software iOS 18.6: links your photos to each other and to you.', 'Taken Friday 19:42: reveals routines, like when you are home.'],
    steps: ['Sign in and open Inspect & Scrub.', 'Drop a photo. You get an exposure report; location stays hidden until you choose to look.', 'Press “Scrub all & download” to get a clean copy with the same pixels.'],
    how: 'Everything happens in your browser: the photo is never uploaded. We read the EXIF block on your device, and scrubbing redraws the image from its pixels alone, so no metadata survives.',
    limits: ['Scrubbing removes EXIF only. The picture itself can still give away a place (a street sign, a view from a window).', 'Most social networks strip EXIF on upload anyway, but email, chat “document” sends and cloud links usually keep it.', 'HEIC and RAW files aren’t supported yet; export to JPG first.'],
  },
  steganography: {
    tag: 'Steganography', title: 'Hide & Reveal a Message', h1: 'Hide a message in plain sight.',
    intro: 'Steganography hides the fact that a message exists. We encrypt your message with a password, then tuck it into the lowest bit of the picture’s pixels. To everyone else it’s just a photo.',
    risk: ['A message sent as text is visibly a secret. A photo of your cat isn’t.', 'Only someone with the image and the password can read it.'],
    steps: ['Open Hide a Message, drop a cover image, write up to 60 words.', 'Pick a strong password, or press Generate for a four-word passphrase.', 'Download the PNG and send it as a file. Share the password separately, ideally as a burn note.', 'The recipient opens Reveal a Message, drops the image and enters the password.'],
    how: 'Your message is encrypted with AES-256-GCM using a key derived from your password with PBKDF2-SHA256 (100,000 rounds). The ciphertext is written into the least-significant bit of each colour channel. A wrong password fails the GCM check, so tampering is detected.',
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
};

export function ToolExplainer() {
  const { slug } = useParams();
  const t = TOOLS[slug];
  useTitle(t?.title);
  if (!t) return <Navigate to="/404" replace />;
  return (
    <article className="narrow prose" style={{ padding: '64px 24px 120px' }}>
      <div className="tags eyebrow"><Tag>{t.tag}</Tag><Tag>Public explainer</Tag></div>
      <h1 className="display-l" style={{ marginBottom: 20 }}>{t.h1}</h1>
      <p className="body-l">{t.intro}</p>
      <div className="sheet offset" style={{ margin: '40px 0' }}>
        <span className="label">What’s at risk</span>
        <ul style={{ margin: '12px 0 0' }}>{t.risk.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>
      <h2>How to use it</h2>
      <ol>{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <h2>How it works</h2>
      <p>{t.how}</p>
      <h2>Limits you should know</h2>
      <ul>{t.limits.map((s) => <li key={s}>{s}</li>)}</ul>
      <div className="actions" style={{ marginTop: 40 }}>
        <Link to="/login" className="btn lg">Open {t.title}</Link>
        <Link to="/how-it-works" className="link">Security model →</Link>
      </div>
      <div className="sticky-cta"><Link to="/login" className="btn block">Open {t.title}</Link></div>
    </article>
  );
}

export function HowItWorks() {
  useTitle('How it works');
  return (
    <article className="narrow prose" style={{ padding: '64px 24px 120px' }}>
      <div className="tags eyebrow"><Tag>Security model</Tag><Tag>Plain English</Tag></div>
      <h1 className="display-l">How it works, <em>honestly.</em></h1>
      <p className="body-l">What happens to your data in each tool, what we use to protect it, and what this toolkit does not protect against.</p>

      <h2>Inspect & Scrub</h2>
      <div className="flow"><div>Your photo</div><div className="dark">Your browser · never uploaded</div><div>Clean copy</div></div>
      <p>Metadata is read and removed on your device. Scrubbing redraws the picture from its pixels alone and saves a fresh file, so nothing else survives. The photo never reaches our server.</p>

      <h2>Hide, Reveal</h2>
      <div className="flow"><div>Your browser</div><div>HTTPS</div><div className="dark">Our server · in memory only</div><div>Back to you</div></div>
      <p>The image is processed in memory by our Flask server and the result is returned in the same response. It is never written to disk and never logged. Images are limited to 10 megapixels and 20 MB.</p>

      <h2>Burn notes</h2>
      <div className="flow"><div>Encrypted in your browser</div><div>Ciphertext → server</div><div className="dark">Key stays in #link</div><div>Deleted on read / expiry</div></div>
      <p>Your browser generates a random key, encrypts the note and keeps the key in the link fragment (after #). Browsers never send the fragment to servers, so we can’t read notes. The ciphertext is deleted the moment it’s fetched, or swept at expiry. The note is only fetched when the recipient presses “Open and destroy”, so link-preview bots don’t burn it.</p>

      <h2>Crypto choices</h2>
      <table className="table">
        <thead><tr><th>Where</th><th>What</th><th>Why</th></tr></thead>
        <tbody>
          <tr><td>Hidden messages</td><td>AES-256-GCM</td><td>Authenticated: a wrong password or tampered image is detected.</td></tr>
          <tr><td>Password → key</td><td>PBKDF2-SHA256, 100,000 rounds, random salt</td><td>Slows down password guessing.</td></tr>
          <tr><td>Burn notes</td><td>AES-256-GCM via Web Crypto, key in URL fragment</td><td>Zero-knowledge: the server stores only ciphertext.</td></tr>
          <tr><td>Transport</td><td>HTTPS (TLS)</td><td>Nobody on the network can read uploads.</td></tr>
        </tbody>
      </table>

      <h2>What this does not protect against</h2>
      <div className="callout">
        <ul style={{ margin: 0 }}>
          <li>Steganography hides a message from casual observers, not from forensic tools built to detect it.</li>
          <li>Hidden messages don’t survive recompression by chat apps and social networks.</li>
          <li>Scrubbing metadata doesn’t hide what’s visible in the picture itself.</li>
          <li>A weak password undoes strong encryption.</li>
          <li>Anyone with a burn-note link can open it once. We can’t tell who.</li>
          <li>Hide and Reveal trust our server while they run. If you can’t, don’t upload.</li>
        </ul>
      </div>
      <p style={{ marginTop: 32 }}>The code is open: <a href="https://github.com/Yagnik-Trivedi/The-Privacy-Toolkit" target="_blank" rel="noopener noreferrer">read it on GitHub</a>.</p>
    </article>
  );
}

export function Privacy() {
  useTitle('Privacy policy');
  return (
    <article className="narrow prose" style={{ padding: '64px 24px 120px' }}>
      <div className="tags eyebrow"><Tag>Privacy policy</Tag><Tag>Updated 25 Oct 2026</Tag></div>
      <h1 className="display-l">Privacy, in one table.</h1>
      <table className="table" style={{ marginTop: 32 }}>
        <thead><tr><th>Data</th><th>Why</th><th>How long</th></tr></thead>
        <tbody>
          <tr><td>Your email (and Google name, if you use Google sign-in)</td><td>To sign you in, via Firebase Authentication</td><td>Until you delete your account</td></tr>
          <tr><td>Photos you upload</td><td>To hide or reveal a message (Inspect &amp; Scrub runs on your device and uploads nothing)</td><td>Seconds, in memory only. Never stored.</td></tr>
          <tr><td>Hidden messages and passwords</td><td>To encrypt or decrypt</td><td>Never stored</td></tr>
          <tr><td>Burn notes</td><td>To deliver them once</td><td>Ciphertext only, until first read or expiry (max 7 days)</td></tr>
          <tr><td>Analytics and trackers</td><td>—</td><td>None</td></tr>
          <tr><td>Your activity ledger</td><td>Shown on your Desk</td><td>In your browser only. Clear it any time.</td></tr>
        </tbody>
      </table>
      <h2>Third parties</h2>
      <p>Firebase (Google) handles sign-in. The site is hosted on Netlify and the API on Render; like any host, they see standard connection data such as IP addresses. Fonts are served from this site, not from Google.</p>
      <h2>Your choices</h2>
      <p>You can delete your account from the Account page, which removes your sign-in record. Questions: open an issue on <a href="https://github.com/Yagnik-Trivedi/The-Privacy-Toolkit/issues" target="_blank" rel="noopener noreferrer">GitHub</a>.</p>
    </article>
  );
}

export function NotFound() {
  useTitle('Not found', { noindex: true });
  return (
    <section className="narrow" style={{ padding: '120px 24px', textAlign: 'center', display: 'grid', gap: 24, justifyItems: 'center' }}>
      <Stamp tone="signal" size="lg">Filed away</Stamp>
      <h1 className="display-l">This page was never declassified.</h1>
      <p className="muted">The link may be mistyped, or the page moved.</p>
      <Link to="/" className="btn">Back to the front page</Link>
    </section>
  );
}
