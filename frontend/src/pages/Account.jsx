import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteUser, signOut } from 'firebase/auth';
import { toast } from 'react-hot-toast';
import { auth } from '../firebaseConfig';
import { useAuth } from '../lib/auth';
import { clearLedger } from '../lib/ledger';
import { ThemeSwitch, FieldRow, useTitle } from '../components/ui';

export default function Account() {
  useTitle('Account');
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const methods = currentUser?.providerData.map((p) => (p.providerId === 'google.com' ? 'Google' : 'Email + password')).join(', ');

  const remove = async () => {
    setBusy(true);
    try {
      await deleteUser(currentUser);
      clearLedger();
      toast.success('Account deleted');
      navigate('/');
    } catch (e) {
      toast.error(e.code === 'auth/requires-recent-login' ? 'For safety, sign out, sign back in, then delete.' : 'Couldn’t delete the account. Try again.');
    } finally { setBusy(false); }
  };

  return (
    <>
      <div className="page-head"><span className="label">Account</span><h1 className="h1" style={{ marginTop: 8 }}>Your file.</h1></div>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="sheet" style={{ display: 'grid', gap: 14 }}>
          <FieldRow k="Email" v={currentUser?.email} />
          <FieldRow k="Sign-in" v={methods} />
          <FieldRow k="Verified" v={currentUser?.emailVerified ? 'Yes' : 'No'} />
          <hr className="rule" style={{ margin: '8px 0' }} />
          <div className="report-head"><span className="label">Theme</span><ThemeSwitch /></div>
          <div className="report-head"><span className="label">Ledger on this device</span><button type="button" className="link" onClick={() => { clearLedger(); toast.success('Ledger cleared'); }}>Clear</button></div>
          <button type="button" className="btn outline" onClick={() => signOut(auth).then(() => navigate('/'))}>Sign out</button>
        </div>
        <div className="sheet" style={{ borderColor: 'var(--danger)', display: 'grid', gap: 14 }}>
          <span className="label" style={{ color: 'var(--danger)' }}>Delete account</span>
          <p className="muted small" style={{ margin: 0 }}>Removes your sign-in record. Burn notes you sent still expire on their own. This can’t be undone.</p>
          <label className="label" htmlFor="del">Type DELETE to confirm</label>
          <input id="del" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
          <button type="button" className="btn danger" disabled={confirm !== 'DELETE' || busy} onClick={remove}>{busy && <span className="spinner" />}Delete my account</button>
        </div>
      </div>
    </>
  );
}
