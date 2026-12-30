import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './lib/theme';
import { AuthProvider, useAuth } from './lib/auth';
import { PublicShell, AppShell, PublicTop } from './components/shells';
import Landing from './pages/Landing';

const Auth = lazy(() => import('./pages/Auth'));
const Desk = lazy(() => import('./pages/Desk'));
const Inspect = lazy(() => import('./pages/Inspect'));
const Links = lazy(() => import('./pages/Links'));
const Hide = lazy(() => import('./pages/Stega').then((m) => ({ default: m.Hide })));
const Reveal = lazy(() => import('./pages/Stega').then((m) => ({ default: m.Reveal })));
const Burn = lazy(() => import('./pages/Burn'));
const NoteView = lazy(() => import('./pages/NoteView'));
const Account = lazy(() => import('./pages/Account'));
const ToolExplainer = lazy(() => import('./pages/PublicPages').then((m) => ({ default: m.ToolExplainer })));
const HowItWorks = lazy(() => import('./pages/PublicPages').then((m) => ({ default: m.HowItWorks })));
const Privacy = lazy(() => import('./pages/PublicPages').then((m) => ({ default: m.Privacy })));
const NotFound = lazy(() => import('./pages/PublicPages').then((m) => ({ default: m.NotFound })));

function Loading() {
  return (
    <div style={{ padding: 48, display: 'grid', gap: 14, maxWidth: 520 }} aria-label="Loading">
      {[70, 90, 55].map((w) => <span key={w} className="bar-skel" style={{ width: `${w}%` }} />)}
    </div>
  );
}

function Protected() {
  const { currentUser, loading } = useAuth();
  if (loading) return <Loading />;
  if (!currentUser) return <Navigate to="/login" replace />;
  return <AppShell />;
}

// Tools that run on the device need no account. Signed in, they keep the app layout.
function OpenToAll() {
  const { currentUser, loading } = useAuth();
  if (loading) return <Loading />;
  return currentUser ? <AppShell /> : <PublicShell tool />;
}

function GuestOnly({ children }) {
  const { currentUser, loading } = useAuth();
  if (loading) return <Loading />;
  return currentUser ? <Navigate to="/desk" replace /> : children;
}

// Old note links (/get-note/:id) keep working; hash (key) is preserved by the browser.
function LegacyNote() {
  const { id } = useParams();
  return <Navigate to={`/n/${id}${window.location.hash}`} replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-center" toastOptions={{ className: 'toast-strip', duration: 3500 }} />
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route element={<PublicShell />}>
                <Route index element={<Landing />} />
                <Route path="tools/:slug" element={<ToolExplainer />} />
                <Route path="how-it-works" element={<HowItWorks />} />
                <Route path="privacy" element={<Privacy />} />
                <Route path="404" element={<NotFound />} />
              </Route>
              <Route path="login" element={<GuestOnly><PublicTop /><Auth /></GuestOnly>} />
              <Route path="signup" element={<Navigate to="/login?mode=signup" replace />} />
              <Route path="n/:id" element={<NoteView />} />
              <Route path="get-note/:id" element={<LegacyNote />} />
              <Route element={<OpenToAll />}>
                <Route path="inspect" element={<Inspect />} />
                <Route path="links" element={<Links />} />
              </Route>
              <Route element={<Protected />}>
                <Route path="desk" element={<Desk />} />
                <Route path="hide" element={<Hide />} />
                <Route path="reveal" element={<Reveal />} />
                <Route path="burn" element={<Burn />} />
                <Route path="account" element={<Account />} />
              </Route>
              {/* Old routes from the previous design */}
              <Route path="dashboard" element={<Navigate to="/desk" replace />} />
              <Route path="metadata-view" element={<Navigate to="/inspect" replace />} />
              <Route path="metadata-remove" element={<Navigate to="/inspect" replace />} />
              <Route path="stega-encode" element={<Navigate to="/hide" replace />} />
              <Route path="stega-decode" element={<Navigate to="/reveal" replace />} />
              <Route path="share" element={<Navigate to="/burn" replace />} />
              <Route path="*" element={<PublicShell />}><Route path="*" element={<NotFound />} /></Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
