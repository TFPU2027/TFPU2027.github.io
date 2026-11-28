import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
export default function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(
    () =>
      matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone),
  );
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const capture = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const done = () => {
      setInstalled(true);
      setPrompt(null);
      setHelp(false);
    };
    const media = matchMedia('(display-mode: standalone)');
    const displayChanged = () => {
      if (media.matches) done();
    };
    window.addEventListener('beforeinstallprompt', capture);
    window.addEventListener('appinstalled', done);
    media.addEventListener('change', displayChanged);
    return () => {
      window.removeEventListener('beforeinstallprompt', capture);
      window.removeEventListener('appinstalled', done);
      media.removeEventListener('change', displayChanged);
    };
  }, []);
  useEffect(() => {
    const requested = () => {
      if (!installed) setHelp(true);
    };
    window.addEventListener('pwa-install-request', requested);
    return () => window.removeEventListener('pwa-install-request', requested);
  }, [installed]);
  async function install() {
    if (!prompt) {
      setHelp(true);
      return;
    }
    setBusy(true);
    try {
      await prompt.prompt();
      await prompt.userChoice;
      setPrompt(null);
      setHelp(false);
    } catch {
      setHelp(true);
      setPrompt(null);
    } finally {
      setBusy(false);
    }
  }
  if (installed) return null;
  return (
    <>
      <Button className="install-app-button" disabled={busy} onClick={() => void install()}>
        <Download size={16} aria-hidden="true" />
        Instaliraj aplikaciju
      </Button>
      <Modal open={help} onOpenChange={setHelp} title="Instaliraj aplikaciju">
        {prompt ? (
          <Button disabled={busy} onClick={() => void install()}>
            Instaliraj na uređaj
          </Button>
        ) : (
          <div className="stack">
            <p>
              <strong>iPhone / iPad:</strong> u Safariju otvori Dijeli → Dodaj na početni zaslon.
            </p>
            <p>
              <strong>Android ili računalo:</strong> u izborniku preglednika potraži „Instaliraj
              aplikaciju” ili „Dodaj na početni zaslon”.
            </p>
            <p className="muted">
              Ako ta opcija nije dostupna, aplikaciju možeš nastaviti koristiti u pregledniku.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
