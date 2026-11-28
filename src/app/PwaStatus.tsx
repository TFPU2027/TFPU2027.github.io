import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import InstallApp from './InstallApp';
import { Button } from '../components/ui/button';
export default function PwaStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  const {
    needRefresh: [refresh, setRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return (
    <>
      <InstallApp />
      {!online && (
        <div role="status" className="offline-banner">
          Izvanmrežni način · promjene i privatni podaci zahtijevaju vezu.
        </div>
      )}
      {refresh && (
        <div role="status" className="update-banner">
          <p>Dostupna je nova verzija. Spremite promjene prije osvježavanja.</p>
          <Button onClick={() => void updateServiceWorker(true)}>Osvježi</Button>
          <Button variant="ghost" onClick={() => setRefresh(false)}>
            Kasnije
          </Button>
        </div>
      )}
    </>
  );
}
