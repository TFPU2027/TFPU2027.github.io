import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { savePreferences } from '../services/api';
type Theme = 'light' | 'dark' | 'system';
const Context = createContext<{ theme: Theme; setTheme: (v: Theme) => Promise<void> }>({
  theme: 'light',
  setTheme: async () => {},
});
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const [theme, set] = useState<Theme>(() => {
    try {
      return (localStorage.getItem('theme') as Theme) || 'light';
    } catch {
      return 'light';
    }
  });
  useEffect(() => {
    if (profile?.theme) set(profile.theme);
  }, [profile?.theme]);
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = resolved;
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', resolved === 'dark' ? '#211F1B' : '#F5F2EC');
    };
    apply();
    media.addEventListener('change', apply);
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* Storage may be disabled. */
    }
    return () => media.removeEventListener('change', apply);
  }, [theme]);
  async function setTheme(v: Theme) {
    set(v);
    if (profile) await savePreferences(profile.id, { theme: v });
  }
  return <Context.Provider value={{ theme, setTheme }}>{children}</Context.Provider>;
}
export const useTheme = () => useContext(Context);
