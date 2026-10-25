import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Tag, Stamp, Redact, FieldRow, useTitle } from '../components/ui';

const SAMPLE = [
  ['Latitude', '21.1702° N'], ['Longitude', '72.8311° E'], ['Camera', 'iPhone 14 Pro'],
  ['Taken', '2026-08-14 19:42'], ['Software', 'iOS 18.6'],
];

function Specimen() {
  const [wiped, setWiped] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running || wiped >= SAMPLE.length) return undefined;
    const t = setTimeout(() => setWiped((w) => w + 1), 220);
    return () => clearTimeout(t);
  }, [running, wiped]);
  const done = wiped >= SAMPLE.length;
  return (
    <div className="sheet offset" aria-label="Demo with sample data">
      <div className="report-head" style={{ marginBottom: 16 }}>
        <Tag tone="ink">Evidence card</Tag><span className="label">Demo · sample data · runs on this page</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: 20 }}>
        <div className="frame" style={{ padding: 8 }}><div className="specimen-photo" /><div className="meta"><span>01A</span><span>IMG_2041.JPG</span></div></div>
        <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          <span className="label">Field report</span>
          {SAMPLE.map(([k, v], i) => <FieldRow key={k} k={k} v={i < wiped ? '—' : v} struck={false} />)}
          <p className="small muted" style={{ marginTop: 8 }}>This is what a normal phone photo carries. Anyone you send the file to can read it.</p>
        </div>
      </div>
      <div className="report-head" style={{ marginTop: 20 }}>
        {done
          ? <button type="button" className="btn outline" onClick={() => { setWiped(0); setRunning(false); }}>Reset demo</button>
          : <button type="button" className="btn" onClick={() => setRunning(true)} disabled={running}>Scrub</button>}
        {done ? <Stamp tone="safe">Scrubbed</Stamp> : <span className="label">{SAMPLE.length - wiped} fields exposed</span>}
      </div>
    </div>
  );
}

const TOOLS = [
  ['01', 'Exif metadata', 'Inspect & Scrub', 'See the location, device and time hidden in a photo, then strip it in one click.', '/tools/metadata'],
  ['02', 'Steganography · encode', 'Hide a Message', 'Tuck an encrypted message inside an ordinary-looking picture.', '/tools/steganography'],
  ['03', 'Steganography · decode', 'Reveal a Message', 'Got the picture and the password? Get the message back.', '/tools/steganography'],
  ['04', 'One-time link', 'Burn Note', 'Send a password or secret as a link that works exactly once.', '/tools/burn-notes'],
];

const FAQ = [
  ['Will a hidden message survive WhatsApp or Instagram?', 'No. Those apps recompress images, which wipes the hidden bits. Send the encoded picture as a file or document instead (email, Drive, Signal “document”).'],
  ['Can you read my burn notes?', 'No. Notes are encrypted in your browser and the key lives only in the part of the link after #, which browsers never send to a server. We store ciphertext and delete it on first read or at expiry.'],
  ['Do you keep my photos?', 'No. Photos are processed in memory on our server and the result is sent straight back. Nothing is written to disk.'],
  ['Why do I need an account?', 'The image tools are heavy for a free server, so an account keeps abuse down. Reading a burn note never needs one.'],
  ['Why is the first request sometimes slow?', 'The server runs on free hosting that sleeps when idle. The first request wakes it, which can take up to about 40 seconds.'],
];

export default function Landing() {
  useTitle();
  const [lift, setLift] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLift(true), 350); return () => clearTimeout(t); }, []);
  return (
    <>
      <section className="wrap hero">
        <div>
          <div className="tags eyebrow"><Tag>Exhibit A</Tag><Tag>File no. PTK-001</Tag></div>
          <h1 className="display-xl">Share the photo.<br /><Redact revealed={lift}><em>Not</em> the fine print.</Redact></h1>
          <p className="body-l" style={{ marginTop: 24 }}>
            Free tools to see what your photos give away and <span className="hl">scrub it before you post</span>. Also: hide a message inside a picture, and send a note that destroys itself after one read.
          </p>
          <div className="ctas">
            <Link to="/login" className="btn lg">Open the toolkit <ArrowRight size={18} /></Link>
            <Link to="/tools/metadata" className="btn outline lg">See what your photo reveals</Link>
          </div>
          <span className="label">Free · Open source · No ads</span>
        </div>
        <Specimen />
      </section>

      <section className="section" style={{ borderTop: '1px solid var(--rule)' }}>
        <div className="wrap">
          <div className="label eyebrow">File 02 · The kit</div>
          <h2 className="display-l">Four tools. One job:<br /><em>you</em> decide what gets seen.</h2>
          <div className="grid-4">
            {TOOLS.map(([n, sub, title, body, to]) => (
              <Link key={n} to={to} className="card">
                <span className="folder-tab">Tool {n}</span>
                <span className="label">{sub}</span>
                <h3 className="h3">{title}</h3>
                <p className="small muted" style={{ margin: 0 }}>{body}</p>
                <span className="link" style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>Learn more →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="label eyebrow">File 03 · Disclosure</div>
          <div className="report-head" style={{ alignItems: 'end', flexWrap: 'wrap', gap: 24, marginBottom: 40 }}>
            <h2 className="display-l">How it works, <em>honestly.</em></h2>
            <p className="muted" style={{ maxWidth: 420, margin: 0 }}>Photos go to our server over HTTPS, get processed in memory and come straight back. We don’t pretend otherwise.</p>
          </div>
          <div className="grid-3">
            <div className="card"><Tag>What we see</Tag><h3 className="h3">Your file, for a moment.</h3><p className="small muted">Held in memory while we process it. Never written to disk.</p></div>
            <div className="card"><Tag>What we keep</Tag><h3 className="h3">Your email. Your note, briefly.</h3><p className="small muted">Your sign-in email, and burn notes as unreadable ciphertext until first read or expiry.</p></div>
            <div className="card ink-panel"><Tag tone="ink">What we never keep</Tag><h3 className="h3">Photos. Messages. Passwords.</h3><p className="small muted">None of them, ever. <Link to="/how-it-works" style={{ color: 'inherit' }}>Read the details →</Link></p></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="label">Under the hood</span>
          <div className="tags"><Tag>AES-256-GCM</Tag><Tag>PBKDF2-SHA256 ×100,000</Tag><Tag>LSB steganography</Tag><Tag>Browser-side note encryption</Tag><Tag>One-read deletion</Tag></div>
          <a className="link" href="https://github.com/Yagnik-Trivedi/The-Privacy-Toolkit" target="_blank" rel="noopener noreferrer">Read the code ↗</a>
        </div>
      </section>

      <section className="section">
        <div className="narrow faq">
          <div className="label eyebrow">File 04 · Questions</div>
          {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>
    </>
  );
}
