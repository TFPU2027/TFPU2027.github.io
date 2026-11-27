import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { pageRows, call, type Row } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { Modal } from '../../components/ui/dialog';
import { Loading, ErrorNotice, Empty } from '../../components/Feedback';
import { errorMessage } from '../../lib/errors';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
const statusLabels: Record<string, string> = {
  pending: 'Na čekanju',
  approved: 'Odobren',
  rejected: 'Odbijen',
  suspended: 'Obustavljen',
};
export default function Users() {
  const [after, setAfter] = useState(''),
    [search, setSearch] = useState(''),
    [status, setStatus] = useState('all'),
    [selected, setSelected] = useState<Row | null>(null);
  const action = useAction();
  const users = useQuery({
    queryKey: ['admin-users', after],
    queryFn: () => pageRows('users', after),
  });
  const courses = useQuery({ queryKey: ['admin-courses'], queryFn: () => pageRows('courses') });
  if (users.isLoading) return <Loading />;
  if (users.error)
    return <ErrorNotice message={errorMessage(users.error)} retry={() => void users.refetch()} />;
  return (
    <>
      <PageHeading
        title="Korisnici i odobrenja"
        subtitle="Pristup zahtijeva vaše odobrenje. Potvrda e-pošte nije potrebna."
      />
      <div className="filters">
        <label>
          Pretraži učitanu stranicu
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ime ili e-pošta"
          />
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">Svi statusi</option>
            {Object.entries(statusLabels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      {users.data
        ?.filter(
          (u) =>
            (status === 'all' || u.status === status) &&
            `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(search.toLowerCase()),
        )
        .map((u) => (
          <button key={u.id} className="list-row row-button" onClick={() => setSelected(u)}>
            <div>
              <h3>
                {u.firstName} {u.lastName}
              </h3>
              <p>{u.email}</p>
            </div>
            <span className="tag">{statusLabels[u.status]}</span>
          </button>
        ))}
      {!users.data?.length && <Empty>Nema korisnika na ovoj stranici.</Empty>}
      <div className="pagination">
        <Button variant="outline" disabled={!after} onClick={() => setAfter('')}>
          Prva stranica
        </Button>
        <Button
          variant="outline"
          disabled={(users.data?.length || 0) < 50}
          onClick={() => setAfter(users.data!.at(-1)!.id)}
        >
          Sljedećih 50
        </Button>
      </div>
      <Modal
        open={!!selected}
        onOpenChange={(v) => !v && setSelected(null)}
        title="Upravljanje računom"
        description="Promjene ovlasti i statusa bilježe se u dnevniku aktivnosti."
      >
        {selected && (
          <form
            key={selected.id}
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void action.run(async () => {
                await call('manageUser', {
                  uid: selected.id,
                  role: selected.role === 'administrator' ? selected.role : f.get('role'),
                  status: selected.role === 'administrator' ? selected.status : f.get('status'),
                  courseIds: f.getAll('courseIds'),
                });
                await users.refetch();
                setSelected(null);
              });
            }}
          >
            <p>
              {selected.firstName} {selected.lastName}
              <br />
              {selected.email}
              <br />
              JMBAG: {selected.studentId || 'Nije naveden'}
              <br />
              {selected.program}
            </p>
            <label>
              Uloga
              <select
                name="role"
                defaultValue={selected.role}
                disabled={selected.role === 'administrator'}
              >
                <option value="student">Student</option>
                <option value="assistant">Asistent</option>
                <option value="administrator">Administrator</option>
              </select>
            </label>
            <label>
              Status
              <select
                name="status"
                defaultValue={selected.status}
                disabled={selected.role === 'administrator'}
              >
                {Object.entries(statusLabels).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {selected.role === 'administrator' && (
              <p>Ulogu i status administratora možete promijeniti u Firebase konzoli.</p>
            )}
            <fieldset>
              <legend>Dodijeljeni kolegiji</legend>
              {courses.data?.map((c) => (
                <label key={c.id} className="checkbox">
                  <input
                    type="checkbox"
                    name="courseIds"
                    value={c.id}
                    defaultChecked={selected.courseIds?.includes(c.id)}
                  />
                  {c.title}
                </label>
              ))}
            </fieldset>
            <label className="checkbox">
              <input type="checkbox" required />
              Potvrđujem promjene statusa, uloge i upisa.
            </label>
            <ActionStatus {...action} />
            <Button disabled={action.busy}>Potvrdi promjene</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
