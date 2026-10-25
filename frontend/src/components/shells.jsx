import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutGrid, ScanSearch, ImageDown, KeyRound, Flame, Search, WifiOff } from 'lucide-react';
import { Logo, ThemeSwitch, ApiPill } from './ui';
import { useAuth } from '../lib/auth';
import { useApiStatus } from '../lib/apiStatus';
import { pingHealth } from '../lib/api';
import Guide from './Guide';

export function PublicTop() {
  const { currentUser } = useAuth();
  return (
    <header className="pub-top">
      <div className="in">
        <Logo />
        <nav className="pub-nav" aria-label="Main">
          <NavLink to="/tools/metadata">Tools</NavLink>
          <NavLink to="/how-it-works">How it works</NavLink>
          <NavLink to="/privacy">Privacy</NavLink>
        </nav>
        <div className="pub-actions" style={{ marginLeft: 'auto' }}>
          <span className="hide-m"><ThemeSwitch /></span>
          {!currentUser && <Link to="/login" className="link hide-m">Sign in</Link>}
          <Link to={currentUser ? '/desk' : '/login'} className="btn sm">Open the toolkit</Link>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="cols">
          <div style={{ display: 'grid', gap: 12 }}>
            <Logo />
            <span className="label">Built by Yagnik Trivedi · Open source</span>
          </div>
          <nav aria-label="Footer">
            <Link to="/tools/metadata">Inspect &amp; Scrub</Link>
            <Link to="/tools/steganography">Hide a message</Link>
            <Link to="/tools/burn-notes">Burn notes</Link>
            <Link to="/how-it-works">How it works</Link>
            <Link to="/privacy">Privacy</Link>
            <a href="https://github.com/Yagnik-Trivedi/The-Privacy-Toolkit" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          </nav>
        </div>
        <hr className="rule" />
        <div className="cols"><span className="label">© {new Date().getFullYear()} The Privacy Toolkit</span><ThemeSwitch /></div>
      </div>
    </footer>
  );
}

export function PublicShell() {
  return (
    <>
      <a href="#main" className="sr-only">Skip to content</a>
      <PublicTop />
      <main id="main" className="page-enter"><Outlet /></main>
      <Footer />
    </>
  );
}

const NAV = [
  { to: '/desk', label: 'Desk', icon: LayoutGrid },
  { to: '/inspect', label: 'Inspect & Scrub', short: 'Inspect', icon: ScanSearch },
  { to: '/hide', label: 'Hide a message', short: 'Hide', icon: ImageDown },
  { to: '/reveal', label: 'Reveal a message', short: 'Reveal', icon: KeyRound },
  { to: '/burn', label: 'Burn note', short: 'Burn', icon: Flame },
];

function Avatar({ user }) {
  const letter = (user?.displayName || user?.email || '?').trim()[0]?.toUpperCase();
  return <span className="avatar" aria-hidden="true">{letter}</span>;
}

export function AppShell() {
  const { currentUser } = useAuth();
  const status = useApiStatus();
  const [guide, setGuide] = useState(false);
  const loc = useLocation();

  useEffect(() => { pingHealth(); }, []);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setGuide((g) => !g); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  return (
    <div className="app">
      <a href="#main" className="sr-only">Skip to content</a>
      <aside className="rail" aria-label="App navigation">
        <Logo to="/desk" />
        <button type="button" className="btn outline ask" onClick={() => setGuide(true)}>
          <Search size={16} /> Ask the guide <kbd>⌘K</kbd>
        </button>
        <nav>
          {NAV.map(({ to, label, icon: Icon }) => ( // eslint-disable-line no-unused-vars
            <NavLink key={to} to={to} className={({ isActive }) => `navitem ${isActive ? 'active' : ''}`}>
              <Icon size={16} strokeWidth={1.5} aria-hidden="true" />{label}
            </NavLink>
          ))}
        </nav>
        <div className="bottom">
          <ApiPill />
          <ThemeSwitch />
          <Link to="/account" className="acct">
            <Avatar user={currentUser} />
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{currentUser?.displayName || currentUser?.email}</span>
              <span className="label">Account</span>
            </span>
          </Link>
        </div>
      </aside>

      <div className="main">
        <header className="mtop">
          <Logo to="/desk" />
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button type="button" className="btn ghost" onClick={() => setGuide(true)} aria-label="Ask the guide"><Search size={18} /> Ask</button>
            <Link to="/account" aria-label="Account"><Avatar user={currentUser} /></Link>
          </div>
        </header>
        {status === 'down' && (
          <div className="banner" role="alert">
            <WifiOff size={14} /> API unreachable. Tools that need the server are paused.
            <button type="button" className="link" style={{ color: 'inherit' }} onClick={pingHealth}>Retry</button>
          </div>
        )}
        <main id="main" className="main-in page-enter" key={loc.pathname}><Outlet /></main>
      </div>

      <nav className="tabbar" aria-label="Tools">
        {NAV.map(({ to, label, short, icon: Icon }) => ( // eslint-disable-line no-unused-vars
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon size={20} strokeWidth={1.5} aria-hidden="true" />{short || label}
          </NavLink>
        ))}
      </nav>

      {guide && <Guide onClose={() => setGuide(false)} />}
    </div>
  );
}
