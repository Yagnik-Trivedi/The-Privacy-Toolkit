import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { sendEmailVerification } from 'firebase/auth';
import { toast } from 'react-hot-toast';
import { useAuth } from '../lib/auth';
import { readLedger, clearLedger, ago } from '../lib/ledger';
import { Tag, useTitle } from '../components/ui';

const INTENTS = [
  ['Check a photo before I post it', 'Inspect & Scrub', '/inspect'],
  ['Clean a link before I share it', 'Link cleaner', '/links'],
  ['Send a password or secret safely', 'Burn note', '/burn'],
  ['Hide a message in a picture', 'Hide', '/hide'],
  ['Read a hidden message', 'Reveal', '/reveal'],
];

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

export default function Desk() {
  useTitle('Desk');
  const { currentUser } = useAuth();
  const [ledger, setLedger] = useState(readLedger);
  const name = (currentUser?.displayName || '').split(' ')[0];
  const needsVerify = currentUser && !currentUser.emailVerified && currentUser.providerData.some((p) => p.providerId === 'password');

  return (
    <>
      <div className="page-head">
        <span className="label">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        <h1 className="display-l" style={{ marginTop: 8 }}>{greeting()}{name ? `, ${name}` : ''}.</h1>
      </div>
      {needsVerify && (
        <div className="callout" style={{ marginBottom: 32, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          Please verify your email. We sent a link to {currentUser.email}.
          <button type="button" className="link" onClick={() => sendEmailVerification(currentUser).then(() => toast.success('Verification email sent'), () => toast.error('Try again in a minute'))}>Resend</button>
        </div>
      )}
      <section style={{ marginBottom: 56 }}>
        <span className="label">What do you want to do?</span>
        <div style={{ marginTop: 12 }}>
          {INTENTS.map(([text, tag, to]) => (
            <Link key={to} to={to} className="intent"><span>{text}</span><span className="label">{tag} <ArrowRight size={14} style={{ verticalAlign: 'middle' }} /></span></Link>
          ))}
        </div>
      </section>
      <section className="grid-2" style={{ alignItems: 'start' }}>
        <div className="sheet">
          <div className="report-head" style={{ marginBottom: 12 }}>
            <span className="label">Ledger · this device only</span>
            {ledger.length > 0 && <button type="button" className="link" onClick={() => { clearLedger(); setLedger([]); }}>Clear ledger</button>}
          </div>
          {ledger.length === 0
            ? <p className="muted small">Nothing yet. What you do here is listed on this device only, and never leaves it.</p>
            : <table className="ledger"><tbody>{ledger.slice(0, 8).map((l) => <tr key={l.at}><td>{l.text}</td><td>{ago(l.at)}</td></tr>)}</tbody></table>}
        </div>
        <div className="sheet offset">
          <Tag>Glossary</Tag>
          <h2 className="h2" style={{ margin: '14px 0 8px' }}>What is EXIF?</h2>
          <p className="muted">Notes your camera writes inside every photo: location, device and time. Invisible when you look at the picture, readable by anyone who has the file.</p>
          <Link to="/inspect" className="link">Check a photo →</Link>
        </div>
      </section>
    </>
  );
}
