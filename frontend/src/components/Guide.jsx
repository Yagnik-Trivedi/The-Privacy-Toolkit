import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { api } from '../lib/api';

const SUGGESTIONS = ['What is metadata?', 'Does my photo reveal my location?', 'Send a password safely', 'What is steganography?'];

function Answer({ r, alternatives, onGo, onAsk }) {
  const [fb, setFb] = useState(null);
  const sections = [['What', r.what], ['Why it matters', r.why], ['How', r.how], ['Safety', r.safety]].filter(([, v]) => v);
  return (
    <div className="gcard">
      <h3 className="h3">{r.title}</h3>
      {sections.map(([k, v]) => <div className="sec" key={k}><span className="label">{k}</span><p>{v}</p></div>)}
      {alternatives?.length > 0 && (
        <div className="sec">
          <span className="label">Did you mean</span>
          <div className="chips" style={{ marginTop: 6 }}>
            {alternatives.map((a) => <button key={a.intent} type="button" className="chip" onClick={() => onGo(a.cta_path)}>{a.label}</button>)}
          </div>
        </div>
      )}
      {r.cta_path && <div><button type="button" className="btn sm" onClick={() => onGo(r.cta_path)}>{r.cta_label}</button></div>}
      <div className="label" style={{ display: 'flex', gap: 10 }}>
        {fb ? 'Thanks for the feedback' : (<>Helpful?
          <button type="button" className="link" onClick={() => setFb('y')}>Yes</button>
          <button type="button" className="link" onClick={() => { setFb('n'); onAsk?.(); }}>No</button></>)}
      </div>
    </div>
  );
}

export default function Guide({ onClose }) {
  const [input, setInput] = useState('');
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef();
  const bodyRef = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  useEffect(() => { bodyRef.current?.scrollTo({ top: 1e6, behavior: 'smooth' }); }, [items, busy]);

  const ask = async (text) => {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    setItems((it) => [...it, { q }]);
    setInput('');
    setBusy(true);
    try {
      const { data } = await api.post('/assistant', { message: q });
      setItems((it) => [...it, { r: data.response, alternatives: data.alternatives }]);
    } catch {
      setItems((it) => [...it, { r: { title: 'Can’t reach the guide', what: 'The server didn’t answer. Try again in a moment.' } }]);
    } finally { setBusy(false); }
  };

  const go = (path) => { onClose(); navigate(path); };

  return (
    <div className="scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Privacy guide">
        <header>
          <Search size={18} aria-hidden="true" />
          <form style={{ flex: 1, display: 'flex' }} onSubmit={(e) => { e.preventDefault(); ask(); }}>
            <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about a tool or a privacy term…" aria-label="Ask the privacy guide" maxLength={500} />
          </form>
          <button type="button" className="btn ghost sm" onClick={onClose} aria-label="Close guide"><X size={18} /></button>
        </header>
        <div className="body" ref={bodyRef} aria-live="polite">
          {items.length === 0 && (
            <>
              <span className="label">Try asking</span>
              <div className="chips">{SUGGESTIONS.map((s) => <button key={s} type="button" className="chip" onClick={() => ask(s)}>{s}</button>)}</div>
            </>
          )}
          {items.map((it, i) => (it.q
            ? <div key={i} className="q">{it.q}</div>
            : <Answer key={i} r={it.r} alternatives={it.alternatives} onGo={go} />))}
          {busy && <div className="typing" aria-label="Thinking"><span /><span /><span /></div>}
        </div>
        <footer className="label">Runs on our server · no AI service · messages not stored</footer>
      </div>
    </div>
  );
}
