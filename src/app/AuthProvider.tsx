import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onIdTokenChanged, signOut, type User } from 'firebase/auth';
import { onSnapshot, doc } from 'firebase/firestore';
import { useQueryClient } from '@tanstack/react-query';
import { auth, db } from '../config/firebase';
import { errorMessage } from '../lib/errors';
import type { Profile } from '../../functions/src/domain';
type AuthState = {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};
const Context = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [profile, setProfile] = useState<Profile | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  const cache = useQueryClient();
  useEffect(() => {
    let unsubscribe = () => {};
    let authorization='';
    const stop = onIdTokenChanged(auth, (u) => {
      unsubscribe();
      cache.clear();
      setUser(u);
      setProfile(null);
      setError('');
      if (!u) {
        setLoading(false);
        return;
      }
      setLoading(true);
      unsubscribe = onSnapshot(
        doc(db, 'users', u.uid),
        (d) => {
          const next=JSON.stringify([d.data()?.role,d.data()?.status,d.data()?.courseIds]);
          if(authorization && authorization!==next) cache.clear();
          authorization=next;
          setProfile(d.exists() ? ({ ...d.data(), id: d.id } as Profile) : null);
          setLoading(false);
        },
        (e) => {
          setError(errorMessage(e));
          setLoading(false);
        },
      );
    });
    return () => {
      stop();
      unsubscribe();
    };
  }, [cache]);
  async function refresh() {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setUser(auth.currentUser);
    }
  }
  async function logout() {
    await signOut(auth);
    cache.clear();
    setProfile(null);
  }
  return (
    <Context.Provider value={{ user, profile, loading, error, refresh, logout }}>
      {children}
    </Context.Provider>
  );
}
export function useAuth() {
  const c = useContext(Context);
  if (!c) throw new Error('Missing auth provider');
  return c;
}
