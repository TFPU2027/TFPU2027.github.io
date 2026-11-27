import { useAuth } from '../../app/AuthProvider';
import { Button } from '../../components/ui/button';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
import { call } from '../../services/api';
import { Box } from 'lucide-react';
export default function AccountGate() {
  const { user, profile, refresh, logout, error, registrationError, retryRegistration } = useAuth();
  const profileError = error || registrationError;
  const action = useAction();
  const status = profile?.status;
  return (
    <main className="gate">
      <Box size={32} />
      <h1>
        {!profile
          ? profileError
            ? 'Račun je izrađen. Profil trenutačno nije dostupan.'
            : 'Dovršite profil računa'
          : status === 'rejected'
            ? 'Zahtjev nije odobren'
            : status === 'suspended'
              ? 'Račun je privremeno obustavljen'
              : 'Vaš račun čeka odobrenje'}
      </h1>
      <p>
        {status === 'rejected' || status === 'suspended'
          ? 'Za dodatne informacije obratite se administratoru kolegija.'
          : 'Nakon odobrenja administratora moći ćete pristupiti nastavnim materijalima. Potvrda e-pošte nije potrebna.'}
      </p>
      {profileError && (
        <div role="alert" className="notice error">
          <p>{profileError}</p>
          <p>
            Ne trebate ponovno stvarati račun. Administrator treba provjeriti jesu li Firebase
            pravila i funkcije objavljeni za ovaj projekt.
          </p>
          <Button
            disabled={action.busy}
            onClick={() => void action.run(retryRegistration, 'Profil je ponovno provjeren.')}
          >
            Pokušaj ponovno
          </Button>
        </div>
      )}
      {!profile && !profileError && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void action.run(async () => {
              await call('createProfile', {
                firstName: f.get('firstName'),
                lastName: f.get('lastName'),
                studentId: f.get('studentId'),
                program: f.get('program'),
              });
              await refresh();
            }, 'Profil je izrađen i čeka odobrenje administratora.');
          }}
        >
          <label>
            Ime
            <input
              name="firstName"
              required
              maxLength={80}
              defaultValue={user?.displayName?.split(' ')[0] || ''}
            />
          </label>
          <label>
            Prezime
            <input
              name="lastName"
              required
              maxLength={80}
              defaultValue={user?.displayName?.split(' ').slice(1).join(' ') || ''}
            />
          </label>
          <label>
            JMBAG
            <input name="studentId" maxLength={30} />
          </label>
          <label>
            Studijski program
            <input name="program" maxLength={150} />
          </label>
          <Button disabled={action.busy}>Dovrši registraciju</Button>
        </form>
      )}
      <ActionStatus {...action} />
      <div className="stack">
        <Button
          variant="outline"
          disabled={action.busy}
          onClick={() => void action.run(refresh, 'Status je osvježen.')}
        >
          Osvježi status
        </Button>
        <Button variant="ghost" onClick={() => void action.run(logout, '')}>
          Odjavi se
        </Button>
      </div>
    </main>
  );
}
