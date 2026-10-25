import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebaseConfig';

const AuthContext = createContext({ currentUser: null, loading: true });

export function AuthProvider({ children }) {
  const [state, setState] = useState({ currentUser: null, loading: true });
  useEffect(() => onAuthStateChanged(auth, (user) => setState({ currentUser: user, loading: false })), []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
