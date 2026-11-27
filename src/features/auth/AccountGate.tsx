import { sendEmailVerification } from 'firebase/auth';
import { useAuth } from '../../app/AuthProvider';
import { Button } from '../../components/ui/button';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
import { call } from '../../services/api';
import { Box } from 'lucide-react';
export default function AccountGate() {
  const { user, profile, refresh, logout, error } = useAuth();
  const action = useAction();
  const status = profile?.status;
  return (
    <main className="gate">
      <Box size={32} />
      <h1>
        {!profile
          ? 'Dovršite registraciju'
          : status === 'rejected'
            ? 'Zahtjev nije odobren'
            : status === 'suspended'
              ? 'Račun je privremeno obustavljen'
              : !user?.emailVerified
                ? 'Potvrdite svoju e-poštu'
                : 'Vaš račun čeka odobrenje'}
      </h1>
      <p>
        {status === 'rejected' || status === 'suspended'
          ? 'Za dodatne informacije obratite se administratoru kolegija.'
          : 'Nakon potvrde e-pošte i odobrenja administratora moći ćete pristupiti nastavnim materijalima.'}
      </p>
      {error && <p className="error-text">{error}</p>}
      {!profile && (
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
              if (user && !user.emailVerified) await sendEmailVerification(user);
              await refresh();
            }, 'Profil je izrađen. Provjerite e-poštu.');
          }}
        >
          <label>
            Ime
            <input name="firstName" required maxLength={80} />
          </label>
          <label>
            Prezime
            <input name="lastName" required maxLength={80} />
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
        {user && !user.emailVerified && (
          <Button
            disabled={action.busy}
            onClick={() =>
              void action.run(() => sendEmailVerification(user), 'Poruka za potvrdu je poslana.')
            }
          >
            Pošalji potvrdu e-pošte
          </Button>
        )}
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
