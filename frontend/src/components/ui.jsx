/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Server, Smartphone, Upload, X, Dices, Copy, Check } from 'lucide-react';
import { useTheme } from '../lib/theme';
import { useApiStatus, getWakingSince } from '../lib/apiStatus';
import { strength, STRENGTH_LABEL, generatePassphrase } from '../lib/passphrase';
import { toast } from 'react-hot-toast';
import { PAGES, canonicalFor } from '../seo';

export const MAX_MP = 10;
export const MAX_BYTES = 20 * 1024 * 1024;

export function Logo({ to = '/' }) {
  return (
    <Link to={to} className="logo" aria-label="The Privacy Toolkit, home">
      <span>The</span><span className="bar" aria-hidden="true" /><span>Toolkit</span>
    </Link>
  );
}

export function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" className="theme-switch" onClick={toggleTheme}
      aria-label={`Theme: ${theme}. Switch to ${theme === 'carbon' ? 'paper' : 'carbon'}`}>
      <span className={theme === 'paper' ? 'on' : ''}>PAPER</span>
      <span className="track"><span className="knob" /></span>
      <span className={theme === 'carbon' ? 'on' : ''}>CARBON</span>
    </button>
  );
}

export function Tag({ children, tone }) {
  return <span className={`tag ${tone || ''}`}>{children}</span>;
}

export function Stamp({ children, tone, size }) {
  return <span className={`stamp ${tone || ''} ${size || ''}`} role="status">{children}</span>;
}

/** Text hidden under an ink bar until `revealed`. Content stays in the DOM for screen readers. */
export function Redact({ revealed, children }) {
  return (
    <span className={`redact ${revealed ? 'revealed' : 'covered'}`}>
      <span className="content" aria-hidden={!revealed}>{children}</span>
      <span className="bar" aria-hidden="true" />
    </span>
  );
}

export function Disclosure({ mode = 'server', children }) {
  const Icon = mode === 'device' ? Smartphone : Server;
  return (
    <div className="disclosure">
      <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
      <span>{children}</span>
      <Link className="link" to="/how-it-works">How?</Link>
    </div>
  );
}

/** Shown in place of a primary action while the free-tier server wakes up. */
export function WakeStrip() {
  const status = useApiStatus();
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (status !== 'waking') return undefined;
    const id = setInterval(() => setSecs(Math.round((Date.now() - (getWakingSince() || Date.now())) / 1000)), 500);
    return () => clearInterval(id);
  }, [status]);
  if (status !== 'waking') return null;
  return (
    <div className="wake" role="status" aria-live="polite">
      <span className="fill" aria-hidden="true" />
      <span style={{ position: 'relative' }}>Waking the server · free hosting naps when idle · usually under 40 s</span>
      <span style={{ position: 'relative' }}>{String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')}</span>
    </div>
  );
}

export function ApiPill() {
  const status = useApiStatus();
  const text = { idle: 'API · CHECKING', awake: 'API · AWAKE', waking: 'API · WAKING…', down: 'API · UNREACHABLE' }[status];
  return <span className={`pill ${status}`}><span className="dot" />{text}</span>;
}

const fmtMB = (b) => `${(b / 1024 / 1024).toFixed(1)} MB`;

export async function readDims(file) {
  try {
    const bmp = await createImageBitmap(file);
    const d = { w: bmp.width, h: bmp.height };
    bmp.close?.();
    return d;
  } catch { return null; }
}

/** Validates an image and returns { file, url, dims } or throws a readable error. */
export async function loadImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('NOT AN IMAGE|Choose a JPG, PNG or WEBP photo.');
  if (file.size > MAX_BYTES) throw new Error(`TOO LARGE|This file is ${fmtMB(file.size)}. The limit is 20 MB.`);
  const dims = await readDims(file);
  if (dims && (dims.w * dims.h) / 1e6 > MAX_MP) throw new Error(`TOO LARGE|This photo is ${((dims.w * dims.h) / 1e6).toFixed(1)} MP. The limit is ${MAX_MP} MP.`);
  return { file, url: URL.createObjectURL(file), dims };
}

/** Contact-sheet drop zone. onFiles receives an array of File. */
export function DropZone({ onFiles, multiple, label = 'Drop a photo · or browse', accept = 'image/*', error }) {
  const ref = useRef();
  const [over, setOver] = useState(false);
  const pick = (files) => { const arr = Array.from(files || []); if (arr.length) onFiles(arr); };
  return (
    <div
      className={`drop ${over ? 'over' : ''} ${error ? 'bad' : ''}`}
      role="button" tabIndex={0} aria-label={`${label}. ${error ? error : ''}`}
      onClick={() => ref.current.click()}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ref.current.click(); } }}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files); }}
    >
      <Upload size={22} strokeWidth={1.5} aria-hidden="true" />
      <span className="label" style={{ color: 'inherit' }}>{over ? 'Release to load' : label}</span>
      <span className="label">JPG PNG WEBP · ≤10 MP · ≤20 MB{multiple ? ' · up to 20 files' : ''}</span>
      {error && <span className="err" role="alert">{error}</span>}
      <input ref={ref} type="file" accept={accept} multiple={multiple} hidden
        onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

export function Frame({ img, n = '01A', onRemove, children }) {
  return (
    <figure className="frame" style={{ margin: 0 }}>
      <img src={img.url} alt={`Loaded photo ${img.file.name}`} />
      {onRemove && <button type="button" className="x" onClick={onRemove} aria-label="Remove photo"><X size={16} /></button>}
      <figcaption className="meta">
        <span>{n}</span>
        <span>{img.file.name}</span>
        <span>{fmtMB(img.file.size)}{img.dims ? ` · ${((img.dims.w * img.dims.h) / 1e6).toFixed(1)} MP` : ''}</span>
      </figcaption>
      {children}
    </figure>
  );
}

export function PasswordField({ id, label, value, onChange, meter, generate, placeholder, autoComplete = 'new-password' }) {
  const [show, setShow] = useState(false);
  const s = strength(value);
  const doGenerate = () => {
    const p = generatePassphrase();
    onChange(p);
    setShow(true);
    navigator.clipboard?.writeText(p).then(() => toast.success('Passphrase copied'), () => {});
  };
  return (
    <div className="field">
      <div className="meter-row">
        <label className="label" htmlFor={id}>{label}</label>
        {generate && <button type="button" className="link" onClick={doGenerate}><Dices size={12} /> Generate</button>}
      </div>
      <div className="pw-wrap">
        <input id={id} className="input" type={show ? 'text' : 'password'} value={value}
          onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} spellCheck={false} />
        <button type="button" className="pw-eye" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {meter && value && (
        <>
          <div className="meter-row">
            <div className={`meter s${s}`} style={{ flex: 1 }} aria-hidden="true">{[1, 2, 3, 4].map((i) => <span key={i} className={i <= s ? 'on' : ''} />)}</div>
            <span className="label">{STRENGTH_LABEL[s]}</span>
          </div>
          {s < 3 && <p className="hint warn" role="status">Short passwords can be guessed. Your message is only as strong as this password.</p>}
        </>
      )}
    </div>
  );
}

export function FieldRow({ k, v, struck }) {
  return (
    <div className="frow">
      <span className="k">{k}</span><span className="dots" aria-hidden="true" />
      <span className={`v ${struck ? 'struck' : ''}`}>{v}</span>
    </div>
  );
}

export function CopyButton({ text, label = 'Copy', className = 'btn outline' }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={className} onClick={() => navigator.clipboard.writeText(text).then(() => { setDone(true); toast.success('Copied'); setTimeout(() => setDone(false), 2000); })}>
      {done ? <Check size={16} /> : <Copy size={16} />}{done ? 'Copied' : label}
    </button>
  );
}

export function downloadBlob(url, filename) {
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
}

function setHead(selector, attr, value) {
  const el = document.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

export function useTitle(title, { noindex } = {}) {
  useEffect(() => {
    const path = window.location.pathname;
    const seo = PAGES[path.length > 1 ? path.replace(/\/+$/, '') : '/'];
    document.title = seo ? seo.title : title ? `${title} · The Privacy Toolkit` : PAGES['/'].title;
    if (seo) setHead('meta[name="description"]', 'content', seo.description);
    setHead('link[rel="canonical"]', 'href', canonicalFor(path));
    let tag = document.querySelector('meta[name="robots"]');
    if (noindex) {
      if (!tag) { tag = document.createElement('meta'); tag.name = 'robots'; document.head.appendChild(tag); }
      tag.content = 'noindex, nofollow';
    } else if (tag) tag.remove();
  }, [title, noindex]);
}
