import { Link, Navigate, useParams } from 'react-router-dom';
import { Tag, Stamp, useTitle } from '../components/ui';
import { TOOLS } from '../toolsContent';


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
        <Link to={t.to || '/login'} className="btn lg">Open {t.title}</Link>
        <Link to="/how-it-works" className="link">Security model →</Link>
      </div>
      <div className="sticky-cta"><Link to={t.to || '/login'} className="btn block">Open {t.title}</Link></div>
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
