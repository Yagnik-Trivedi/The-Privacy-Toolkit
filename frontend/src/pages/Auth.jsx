import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup,
  sendPasswordResetEmail, sendEmailVerification,
} from 'firebase/auth';
import { auth } from '../firebaseConfig';
import { PasswordField, Tag, useTitle } from '../components/ui';

const FACTS = [
  'A single phone photo can carry your GPS position to six decimal places, accurate to about 10 cm.',
  'Most chat apps keep messages forever on every device in the conversation, backups included.',
  'Your camera model and software version can link photos you posted under different accounts.',
];

const GoogleLogo = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" />
    <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" />
    <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" />
    <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" />
  </svg>
);

const MESSAGES = {
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/user-not-found': 'Incorrect email or password.',
  'auth/email-already-in-use': 'That email already has an account. Sign in instead.',
  'auth/weak-password': 'Use at least 8 characters.',
  'auth/invalid-email': 'That doesn’t look like an email address.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'Can’t reach the sign-in service. Check your connection.',
};
const msg = (e) => MESSAGES[e.code] || 'Something went wrong. Please try again.';

export default function Auth() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') === 'signup' ? 'signup' : 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [fact] = useState(() => FACTS[Math.floor(Math.random() * FACTS.length)]);
  const navigate = useNavigate();
  useTitle(mode === 'reset' ? 'Reset password' : mode === 'signup' ? 'Create account' : 'Sign in');
  useEffect(() => { setError(''); setSent(false); }, [mode]);

  const run = async (fn) => {
    setBusy(true); setError('');
    try { await fn(); } catch (e) { if (e.code !== 'auth/popup-closed-by-user') setError(msg(e)); } finally { setBusy(false); }
  };

  const submit = (e) => {
    e.preventDefault();
    if (mode === 'reset') return run(async () => { await sendPasswordResetEmail(auth, email); setSent(true); });
    if (mode === 'signup' && password.length < 8) { setError('Use at least 8 characters.'); return undefined; }
    return run(async () => {
      if (mode === 'signup') {
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(user).catch(() => {});
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      navigate('/desk');
    });
  };

  return (
    <div className="auth">
      <div className="form-side">
        <div style={{ width: 'min(420px, 100%)' }}>
          {mode === 'reset' ? (
            <>
              <h1 className="h1" style={{ marginBottom: 8 }}>Reset your password</h1>
              <p className="muted">We’ll email you a link to choose a new one.</p>
            </>
          ) : (
            <>
              <h1 className="h1" style={{ marginBottom: 24 }}>{mode === 'signup' ? 'Open a file.' : 'Welcome back.'}</h1>
              <div className="tabs" role="tablist">
                <button type="button" role="tab" aria-selected={mode === 'signin'} onClick={() => setMode('signin')}>Sign in</button>
                <button type="button" role="tab" aria-selected={mode === 'signup'} onClick={() => setMode('signup')}>Create account</button>
              </div>
              <button type="button" className="btn outline block lg" disabled={busy}
                onClick={() => run(async () => { await signInWithPopup(auth, new GoogleAuthProvider()); navigate('/desk'); })}>
                <GoogleLogo /> Continue with Google
              </button>
              <div className="divider label" style={{ margin: '24px 0' }}>or with email</div>
            </>
          )}

          {sent ? (
            <div className="callout safe" role="status">If an account exists for <strong>{email}</strong>, a reset link is on its way. Check your spam folder too.</div>
          ) : (
            <form onSubmit={submit} className="tool-form" noValidate>
              <div className="field">
                <label className="label" htmlFor="email">Email</label>
                <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              {mode !== 'reset' && (
                <PasswordField id="pw" label="Password" value={password} onChange={setPassword}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'} meter={mode === 'signup'} />
              )}
              {error && <p className="err" role="alert">{error}</p>}
              <button className="btn lg block" disabled={busy || !email || (mode !== 'reset' && !password)}>
                {busy && <span className="spinner" />}
                {mode === 'reset' ? 'Send reset link' : mode === 'signup' ? 'Create account' : 'Sign in'}
              </button>
            </form>
          )}
          <div className="actions" style={{ marginTop: 24, justifyContent: 'space-between' }}>
            {mode === 'signin' && <button type="button" className="link" onClick={() => setMode('reset')}>Forgot password?</button>}
            {mode === 'reset' && <button type="button" className="link" onClick={() => setMode('signin')}>← Back to sign in</button>}
            <Link to="/" className="link">Home</Link>
          </div>
        </div>
      </div>
      <aside className="panel ink-panel">
        <Tag tone="ink">Field note 07</Tag>
        <p className="display-l" style={{ fontFamily: 'var(--font-display)', lineHeight: 1.1 }}>“{fact}”</p>
        <span className="label">Free · open source · no ads</span>
      </aside>
    </div>
  );
}
