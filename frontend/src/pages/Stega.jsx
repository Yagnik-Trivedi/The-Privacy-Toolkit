import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Lock, Unlock, Flame } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { addLedger } from '../lib/ledger';
import { DropZone, Frame, Disclosure, WakeStrip, Stamp, Tag, Redact, PasswordField, CopyButton, loadImage, downloadBlob, useTitle } from '../components/ui';

const MAX_WORDS = 60;
const words = (t) => t.trim().split(/\s+/).filter(Boolean).length;

// Browsers can't encode every format the server can read; normalise to PNG first.
async function toPng(file) {
  if (file.type === 'image/png') return file;
  const bmp = await createImageBitmap(file);
  const c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  c.getContext('2d').drawImage(bmp, 0, 0);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

function useImage() {
  const [img, setImg] = useState(null);
  const [error, setError] = useState('');
  const onFiles = async ([f]) => { setError(''); try { setImg(await loadImage(f)); } catch (e) { setError(e.message.split('|')[1]); } };
  const clear = () => { if (img) URL.revokeObjectURL(img.url); setImg(null); };
  return { img, error, onFiles, clear };
}

export function Hide() {
  useTitle('Hide a message');
  const { img, error, onFiles, clear } = useImage();
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);
  const n = words(message);
  const bytes = new TextEncoder().encode(message).length + 52;
  const capacity = img?.dims ? Math.floor((img.dims.w * img.dims.h * 3) / 8) : 0;
  const tooBig = capacity && bytes > capacity;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      fd.append('file', await toPng(img.file), 'image.png');
      fd.append('message', message);
      fd.append('password', password);
      const res = await api.post('/stega-encode', fd, { responseType: 'blob' });
      const name = `encoded_${img.file.name.replace(/\.[^.]+$/, '')}.png`;
      setResult({ url: URL.createObjectURL(res.data), name });
      addLedger(`Hid a message in ${img.file.name}`);
    } catch (e2) { setErr(await errorMessage(e2)); } finally { setBusy(false); }
  };

  if (result) {
    return (
      <div className="narrow" style={{ padding: 0, maxWidth: 720, margin: 0 }}>
        <div className="sheet offset sheet-enter" style={{ display: 'grid', gap: 20 }}>
          <div className="report-head"><span className="label">Hide · complete</span><Stamp>Encoded</Stamp></div>
          <figure className="frame" style={{ margin: 0 }}><img src={result.url} alt="Encoded image" /><figcaption className="meta"><span>01A</span><span>{result.name}</span></figcaption></figure>
          <button type="button" className="btn lg" onClick={() => downloadBlob(result.url, result.name)}><Download size={18} />Download PNG</button>
          <div className="callout">Send it as a <strong>file</strong> (email, Drive, Signal “document”). Apps like WhatsApp and Instagram recompress images and destroy the hidden message.</div>
          <div className="actions">
            <Link className="btn outline" to="/burn" state={{ prefill: `Password for the picture I sent: ${password}` }}><Flame size={16} />Send the password as a burn note</Link>
            <button type="button" className="btn ghost" onClick={() => { setResult(null); setMessage(''); setPassword(''); clear(); }}>Hide another</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div className="tags"><Tag>Steganography · encode</Tag></div>
        <h1 className="display-l">Hide a message.</h1>
        <p className="body-l">Your message is encrypted with your password, then tucked into the picture’s pixels. To everyone else it’s just a photo.</p>
      </div>
      <form className="tool-grid" onSubmit={submit}>
        <div className="tool-form">
          <span className="label">01 · Cover image</span>
          {img ? <Frame img={img} onRemove={clear} /> : <DropZone onFiles={onFiles} error={error} />}
          {img && capacity > 0 && (
            <div className="field">
              <div className="meter-row"><span className="label">Capacity</span><span className="label">{(capacity / 1024).toFixed(0)} KB · message uses {((bytes / capacity) * 100).toFixed(2)}%</span></div>
              <div className="meter" style={{ gridTemplateColumns: '1fr' }}><span className="on" style={{ width: `${Math.max(1, Math.min(100, (bytes / capacity) * 100))}%` }} /></div>
            </div>
          )}
        </div>
        <div className="tool-form">
          <div className="field">
            <label className="label" htmlFor="msg">02 · Message</label>
            <textarea id="msg" className="textarea" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Meet at the usual place, 7pm." />
            <span className={`counter ${n > MAX_WORDS ? 'over' : n >= MAX_WORDS * 0.8 ? 'warn' : ''}`}>{n} / {MAX_WORDS} words</span>
          </div>
          <PasswordField id="pw" label="03 · Password" value={password} onChange={setPassword} meter generate placeholder="A strong password or passphrase" />
          <Disclosure>Processed in memory on our server · never stored · deleted when the response is sent</Disclosure>
          <WakeStrip />
          {err && <p className="err" role="alert">{err}</p>}
          {tooBig && <p className="err">This image is too small for the message. Use a bigger picture.</p>}
          <button className="btn lg block" disabled={busy || !img || !message.trim() || !password || n > MAX_WORDS || tooBig}>
            {busy ? <span className="spinner" /> : <Lock size={18} />}Hide message
          </button>
        </div>
      </form>
    </>
  );
}

export function Reveal() {
  useTitle('Reveal a message');
  const { img, error, onFiles, clear } = useImage();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState(null); // {kind, text}
  const [lift, setLift] = useState(false);

  useEffect(() => { if (state?.kind === 'ok') { const t = setTimeout(() => setLift(true), 250); return () => clearTimeout(t); } setLift(false); return undefined; }, [state]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setState(null);
    try {
      const fd = new FormData();
      fd.append('file', img.file);
      fd.append('password', password);
      const { data } = await api.post('/stega-decode', fd);
      setState({ kind: 'ok', text: data.message });
      addLedger('Revealed a hidden message');
    } catch (e2) {
      const m = await errorMessage(e2);
      // Keep the image loaded so the user can retry the password.
      setState({ kind: /password/i.test(m) ? 'password' : /no secret/i.test(m) ? 'none' : 'error', text: m });
    } finally { setBusy(false); }
  };

  const ERR = {
    password: ['Wrong password', 'The image holds a message, but this password doesn’t open it.'],
    none: ['No message found', 'This image has no hidden message, or a chat app recompressed it.'],
    error: ['Couldn’t read', null],
  };

  return (
    <>
      <div className="page-head">
        <div className="tags"><Tag>Steganography · decode</Tag></div>
        <h1 className="display-l">Reveal a message.</h1>
        <p className="body-l">Drop the picture you were sent and enter the password you were given.</p>
      </div>
      {state?.kind === 'ok' ? (
        <div className="sheet offset sheet-enter" style={{ display: 'grid', gap: 20, maxWidth: 720 }}>
          <div className="report-head"><span className="label">Decoded telegram</span><Stamp tone="safe">Revealed</Stamp></div>
          <div className="telegram" aria-live="polite"><Redact revealed={lift}>{state.text}</Redact></div>
          <div className="actions">
            <CopyButton text={state.text} />
            <button type="button" className="btn ghost" onClick={() => { setState(null); setPassword(''); clear(); }}>Clear from screen</button>
          </div>
        </div>
      ) : (
        <form className="tool-grid" onSubmit={submit}>
          <div className="tool-form">
            {img ? <Frame img={img} onRemove={() => { clear(); setState(null); }} /> : <DropZone onFiles={onFiles} error={error} label="Drop the encoded PNG · or browse" />}
          </div>
          <div className="tool-form">
            <PasswordField id="pw" label="Password" value={password} onChange={setPassword} autoComplete="off" placeholder="The password you were given" />
            <Disclosure>Processed in memory on our server · never stored · deleted when the response is sent</Disclosure>
            <WakeStrip />
            {state && (
              <div className="sheet" role="alert" style={{ display: 'grid', gap: 10 }}>
                <Stamp tone="danger">{ERR[state.kind][0]}</Stamp>
                <p style={{ margin: 0 }}>{ERR[state.kind][1] || state.text}</p>
                {state.kind === 'none' && <Link to="/tools/steganography" className="link" style={{ justifySelf: 'start' }}>Why this happens →</Link>}
              </div>
            )}
            <button className="btn lg block" disabled={busy || !img || !password}>{busy ? <span className="spinner" /> : <Unlock size={18} />}{state?.kind === 'password' ? 'Try again' : 'Reveal'}</button>
          </div>
        </form>
      )}
    </>
  );
}
