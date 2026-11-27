import { useAuth } from '../../app/AuthProvider';
import { savePreferences } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
export default function Profile() {
  const { profile } = useAuth();
  const action = useAction();
  if (!profile) return null;
  return (
    <>
      <PageHeading title="Moj profil" subtitle="Vaši osobni podaci i informacije o računu." />
      <form
        className="stack reading-pane"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void action.run(() =>
            savePreferences(profile.id, {
              firstName: String(f.get('firstName')),
              lastName: String(f.get('lastName')),
            }),
          );
        }}
      >
        <div className="form-grid">
          <label>
            Ime
            <input name="firstName" defaultValue={profile.firstName} required maxLength={80} />
          </label>
          <label>
            Prezime
            <input name="lastName" defaultValue={profile.lastName} required maxLength={80} />
          </label>
        </div>
        <label>
          E-pošta
          <input value={profile.email} readOnly />
        </label>
        <label>
          JMBAG
          <input value={profile.studentId || 'Nije naveden'} readOnly />
        </label>
        <p>
          Uloga:{' '}
          {
            { administrator: 'Administrator', assistant: 'Asistent', student: 'Student' }[
              profile.role
            ]
          }
        </p>
        <p>Program: {profile.program || 'Nije naveden'}</p>
        <p>Za promjenu identifikacijskih podataka ili upisa obratite se administratoru.</p>
        <ActionStatus {...action} />
        <Button disabled={action.busy}>Spremi profil</Button>
      </form>
    </>
  );
}
