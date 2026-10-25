import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Flame, Share2, Eye } from 'lucide-react';
import QRCode from 'qrcode';
import { api, errorMessage } from '../lib/api';
import { encryptNote } from '../lib/noteCrypto';
import { addLedger } from '../lib/ledger';
import { Disclosure, WakeStrip, Stamp, Tag, CopyButton, useTitle } from '../components/ui';

const MAX = 5000;
const TTL = [[3600, '1 hour'], [86400, '24 hours'], [604800, '7 days']];

export default function Burn() {
  useTitle('Burn note');
  const loc = useLocation();
  const [text, setText] = useState(loc.state?.prefill || '');
  const [ttl, setTtl] = useState(86400);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [link, setLink] = useState(null);
  const [lifted, setLifted] = useState(false);
  const [qr, setQr] = useState('');

  useEffect(() => {
    if (link) QRCode.toDataURL(link.url, { margin: 1, width: 264, color: { dark: '#16150F', light: '#FFFFFF' } }).then(setQr, () => {});
  }, [link]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const { payload, key } = await encryptNote(text);
      const { data } = await api.post('/create-note', { content: payload, expires_in: ttl });
      const base = `${window.location.origin}/n/${data.note_id}`;
      setLink({ url: `${base}#k=${key}`, base, key, expires: new Date(data.expires_at * 1000) });
      setText('');
      addLedger(`Burn note created · expires ${new Date(data.expires_at * 1000).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`);
    } catch (e2) { setErr(await errorMessage(e2)); } finally { setBusy(false); }
  };

  if (link) {
    return (
      <div style={{ maxWidth: 760 }}>
        <div className="sheet offset sheet-enter" style={{ display: 'grid', gap: 20 }}>
          <div className="report-head"><span className="label">One-time link</span><Stamp tone="signal">Burns after reading</Stamp></div>
          {!lifted ? (
            <>
              <button type="button" className="lift-btn" onClick={() => setLifted(true)}><Eye size={16} style={{ verticalAlign: 'middle', marginRight: 8 }} />Tap to lift · show your link</button>
              <p className="hint">The link is shown once. Copy it before you leave this page.</p>
            </>
          ) : (
            <>
              <div className="linkbox"><span>{link.base}<span className="key">#k={link.key}</span></span></div>
              <p className="hint" style={{ margin: 0 }}>The highlighted part is the decryption key. It never reaches our server, so we can’t read the note.</p>
              <div className="actions">
                <CopyButton text={link.url} label="Copy link" className="btn" />
                {navigator.share && <button type="button" className="btn outline" onClick={() => navigator.share({ url: link.url, text: 'Open when ready. It works once.' }).catch(() => {})}><Share2 size={16} />Share…</button>}
              </div>
              <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
                {qr && <img className="qr" src={qr} alt="QR code for the one-time link" />}
                <div style={{ display: 'grid', gap: 8 }}>
                  <span className="label">Expires {link.expires.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · or after 1 read</span>
                  <span className="hint">Show the QR to someone in the room.</span>
                </div>
              </div>
              <div className="callout">Anyone with the link can open it once, so send it to the right person. Chat apps that build link previews won’t burn it: the note only loads when the recipient presses the button.</div>
            </>
          )}
          <button type="button" className="btn ghost" style={{ justifySelf: 'start' }} onClick={() => { setLink(null); setLifted(false); setQr(''); }}>Write another</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div className="tags"><Tag>One-time link</Tag><Tag tone="signal">Burns after reading</Tag></div>
        <h1 className="display-l">Burn note.</h1>
        <p className="body-l">Write it. Share the link. It works once, then it’s gone.</p>
      </div>
      <form className="tool-grid" onSubmit={submit}>
        <div className="field">
          <label className="label" htmlFor="note">Memo</label>
          <textarea id="note" className="textarea memo" value={text} maxLength={MAX} onChange={(e) => setText(e.target.value)} placeholder="Wi-Fi: HomeNet · password: …" />
          <span className={`counter ${text.length >= MAX * 0.9 ? 'over' : text.length >= MAX * 0.75 ? 'warn' : ''}`}>{text.length.toLocaleString()} / {MAX.toLocaleString()}</span>
        </div>
        <div className="tool-form">
          <div className="field">
            <span className="label">Expires after</span>
            <div className="seg" role="group" aria-label="Expiry">
              {TTL.map(([v, l]) => <button key={v} type="button" aria-pressed={ttl === v} onClick={() => setTtl(v)}>{l}</button>)}
            </div>
          </div>
          <div className="field">
            <span className="label">Options</span>
            <label className="check"><input type="checkbox" disabled /> Require a passphrase <Tag>Soon</Tag></label>
            <label className="check"><input type="checkbox" disabled /> Notify me when read <Tag>Soon</Tag></label>
          </div>
          <Disclosure mode="device">Encrypted in your browser · key lives only in the link · we can’t read it · deleted on first read or expiry</Disclosure>
          <WakeStrip />
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn lg block" disabled={busy || !text.trim()}>{busy ? <span className="spinner" /> : <Flame size={18} />}Create one-time link</button>
        </div>
      </form>
    </>
  );
}
