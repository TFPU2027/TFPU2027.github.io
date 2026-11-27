import { enablePush, disablePush } from '../../services/push';
import { useEffect, useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useTheme } from '../../app/ThemeProvider';
import { useAuth } from '../../app/AuthProvider';
import { auth } from '../../config/firebase';
import { savePreferences } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { profile, logout } = useAuth();
  const action = useAction();
  const [install, setInstall] = useState<InstallEvent | null>(null);
  useEffect(() => {
    const listener = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    window.addEventListener('beforeinstallprompt', listener);
    return () => window.removeEventListener('beforeinstallprompt', listener);
  }, []);
  return (
    <>
      <PageHeading title="Postavke" subtitle="Prilagodite prostor načinu na koji učite." />
      <ActionStatus {...action} />
      <section className="setting-row">
        <div>
          <h2>Izgled</h2>
          <p>Svijetla tema koristi tople tonove; tamna čuva isti karakter.</p>
        </div>
        <label>
          <span className="sr-only">Tema</span>
          <select
            value={theme}
            onChange={(e) => void action.run(() => setTheme(e.target.value as typeof theme))}
          >
            <option value="light">Svijetla</option>
            <option value="dark">Tamna</option>
            <option value="system">Sustav</option>
          </select>
        </label>
      </section>
      <section className="setting-row">
        <div>
          <h2>Obavijesti</h2>
          <p>Postavka obavijesti o kolegiju.</p>
        </div>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={profile?.notifications ?? true}
            onChange={(e) =>
              void action.run(() =>
                savePreferences(profile!.id, { notifications: e.target.checked }),
              )
            }
          />
          Uključene
        </label>
      </section>
      <section className="setting-row">
        <div>
          <h2>Push obavijesti</h2>
          <p>
            Uključite obavijesti za ovaj preglednik. Sadržaj ocjena neće se prikazivati na
            zaključanom zaslonu.
          </p>
        </div>
        <div className="inline-actions">
          <Button
            variant="outline"
            disabled={!import.meta.env.VITE_FIREBASE_VAPID_KEY || action.busy}
            onClick={() =>
              void action.run(() => enablePush(profile!.id), 'Push obavijesti su uključene.')
            }
          >
            Uključi
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              void action.run(() => disablePush(profile!.id), 'Push obavijesti su isključene.')
            }
          >
            Isključi
          </Button>
        </div>
      </section>
      <section className="setting-row">
        <div>
          <h2>Instalirajte aplikaciju</h2>
          <p>
            {install
              ? 'Dodajte kolegij na svoj uređaj.'
              : 'U izborniku preglednika odaberite Instaliraj aplikaciju. Na iOS-u: Dijeli → Dodaj na početni zaslon.'}
          </p>
        </div>
        {install && (
          <Button
            variant="outline"
            onClick={() =>
              void action.run(async () => {
                await install.prompt();
                await install.userChoice;
                setInstall(null);
              }, '')
            }
          >
            Instaliraj
          </Button>
        )}
      </section>
      <section className="setting-row">
        <div>
          <h2>Lozinka</h2>
          <p>Poveznica za promjenu stiže na vašu e-poštu.</p>
        </div>
        <Button
          variant="outline"
          onClick={() =>
            void action.run(
              () => sendPasswordResetEmail(auth, profile!.email),
              'Poveznica je poslana.',
            )
          }
        >
          Promijeni lozinku
        </Button>
      </section>
      <section className="setting-row">
        <div>
          <h2>O aplikaciji</h2>
          <p>Verzija 0.1.0 · Jezik: hrvatski</p>
          <p>
            Izvanmrežno je dostupan okvir aplikacije. Nastavni i privatni podaci zahtijevaju vezu.
          </p>
        </div>
      </section>
      <Button variant="ghost" onClick={() => void action.run(logout, '')}>
        Odjavi se
      </Button>
    </>
  );
}
