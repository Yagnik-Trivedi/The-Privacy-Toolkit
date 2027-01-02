import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { decryptNote, isEncrypted, hasValidNoteKey } from '../lib/noteCrypto';
import { Logo, ThemeSwitch, Stamp, Tag, Redact, CopyButton, useTitle } from '../components/ui';

export default function NoteView() {
  useTitle('A note for you', { noindex: true });
  const { id } = useParams();
  const [state, setState] = useState('sealed'); // sealed | loading | open | gone | badkey
  const [text, setText] = useState('');
  const [at, setAt] = useState(null);
  const [lift, setLift] = useState(false);
  // Read the key once; the fragment is never sent to the server.
  const [key] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('k'));

  useEffect(() => { if (state === 'open') { const t = setTimeout(() => setLift(true), 250); return () => clearTimeout(t); } return undefined; }, [state]);

  const open = async () => {
       if (!hasValidNoteKey(key)) {
      setState('badkey');
      return;
    }
    setState('loading');
    try {
      const { data } = await api.get(`/get-note/${encodeURIComponent(id)}`);
      if (isEncrypted(data.content)) {
        if (!key) { setState('badkey'); return; }
        try { setText(await decryptNote(data.content, key)); } catch { setState('badkey'); return; }
      } else setText(data.content); // notes created before browser-side encryption
      setAt(new Date());
      setState('open');
      window.history.replaceState(null, '', window.location.pathname); // drop the key from the address bar
    } catch (e) {
      setState(e.response?.status === 404 ? 'gone' : 'error');
    }
  };

  return (
    <div className="center-page">
      <header className="pub-top"><div className="in"><Logo /><div style={{ marginLeft: 'auto' }}><ThemeSwitch /></div></div></header>
      <main>
        <div className="envelope sheet offset" style={{ display: 'grid', gap: 20 }} aria-live="polite">
          {state === 'sealed' || state === 'loading' ? (
            <>
              <div className="report-head"><Tag>Confidential</Tag><Stamp tone="signal">One read only</Stamp></div>
              <h1 className="h1">Someone sent you a note.</h1>
              <p className="muted">It will be permanently deleted the moment it opens. Copy anything you need.</p>
              <button type="button" className="btn lg block" onClick={open} disabled={state === 'loading'}>{state === 'loading' && <span className="spinner" />}Open and destroy</button>
              {state === 'loading' && <p className="hint">If this takes a while, the server is waking up. Free hosting naps when idle.</p>}
            </>
          ) : state === 'open' ? (
            <>
              <div className="report-head"><span className="label">Opened {at.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><Stamp tone="danger">Destroyed</Stamp></div>
              <div className="telegram"><Redact revealed={lift}>{text}</Redact></div>
              <p className="hint" style={{ margin: 0 }}>This note no longer exists on the server. If you leave this page, it’s gone.</p>
              <div className="actions"><CopyButton text={text} className="btn" /><Link to="/" className="link">Want to send one back?</Link></div>
            </>
          ) : state === 'badkey' ? (
            <>
              <Stamp tone="danger" size="lg">Key missing</Stamp>
              <h1 className="h2">This link is incomplete.</h1>
              <p className="muted">The part after # holds the key to read the note, and it was cut off. Ask the sender for the full link.</p>
            </>
          ) : state === 'error' ? (
            <>
              <Stamp tone="danger">Can’t reach the server</Stamp>
              <p className="muted">The connection failed, so we could not confirm whether the note was opened or destroyed. Please check before trying again.</p>
              <button type="button" className="btn" onClick={open}>Try again</button>
            </>
          ) : (
            <>
              <Stamp tone="danger" size="lg">Destroyed</Stamp>
              <h1 className="h2">This note has already been read, has expired, or never existed.</h1>
              <p className="muted">That’s the point.</p>
              <Link to="/" className="link" style={{ justifySelf: 'start' }}>What is this? →</Link>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
