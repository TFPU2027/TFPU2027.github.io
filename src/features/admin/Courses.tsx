import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { courseSchema, type Course } from '../../lib/domain';
import { pageRows, call } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { Modal } from '../../components/ui/dialog';
import { Loading, ErrorNotice } from '../../components/Feedback';
import { errorMessage } from '../../lib/errors';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
const fields: [keyof Course, string][] = [
  ['title', 'Naziv'],
  ['code', 'Šifre kolegija'],
  ['academicYear', 'Akademska godina'],
  ['semester', 'Semestar'],
  ['description', 'Cilj / opis'],
  ['lecturer', 'Nositelj'],
  ['lecturerEmail', 'E-pošta nositelja'],
  ['lecturerConsult', 'Konzultacije nositelja'],
  ['assistant', 'Asistent'],
  ['assistantEmail', 'E-pošta asistenta'],
  ['assistantConsult', 'Konzultacije asistenta'],
  ['room', 'Dvorane'],
  ['schedule', 'Tjedni raspored'],
  ['onlineUrl', 'Google Meet'],
  ['mainDriveUrl', 'Glavna Drive mapa'],
  ['predavanjaDriveUrl', 'Mapa predavanja'],
  ['vjezbeDriveUrl', 'Mapa vježbi'],
  ['podcastDriveUrl', 'Mapa podcasta'],
];
export default function Courses() {
  const data = useQuery({ queryKey: ['admin-courses'], queryFn: () => pageRows('courses') });
  const [edit, setEdit] = useState<Course | null>(null),
    [open, setOpen] = useState(false),
    [error, setError] = useState('');
  const action = useAction();
  const cache = useQueryClient();
  if (data.isLoading) return <Loading />;
  if (data.error) return <ErrorNotice message={errorMessage(data.error)} />;
  return (
    <>
      <PageHeading
        title="Podaci predmeta"
        action={
          <Button
            onClick={() => {
              setEdit(null);
              setOpen(true);
            }}
          >
            Dodaj kolegij
          </Button>
        }
      />
      <p className="muted">
        Odaberi predmet za uređivanje naziva, opisa, ishoda, nastavnika i poveznica na Google Disk.
        Objavljene promjene vide svi odobreni korisnici predmeta.
      </p>
      {data.data?.map((c) => (
        <button
          key={c.id}
          className="list-row row-button"
          onClick={() => {
            setEdit(c as Course);
            setOpen(true);
          }}
        >
          <h3>{c.title}</h3>
          <span>{c.academicYear} →</span>
        </button>
      ))}
      <Modal open={open} onOpenChange={setOpen} title={edit ? 'Uredi kolegij' : 'Novi kolegij'}>
        <form
          key={edit?.id || 'new'}
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const raw = Object.fromEntries(fields.map(([k]) => [k, String(f.get(k) || '')]));
            const parsed = courseSchema.safeParse({
              ...raw,
              deliveryMode: f.get('deliveryMode'),
              published: f.get('published') === 'on',
              outcomes: String(f.get('outcomes') || '')
                .split('\n')
                .filter(Boolean),
            });
            if (!parsed.success) {
              setError(parsed.error.issues.map((i) => `${i.path}: ${i.message}`).join(' · '));
              return;
            }
            setError('');
            void action.run(async () => {
              await call('saveCourse', {
                id: edit?.id || crypto.randomUUID(),
                course: parsed.data,
              });
              await data.refetch();
              await cache.invalidateQueries({ queryKey: ['courses'] });
              setOpen(false);
            });
          }}
        >
          {fields.map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                name={key}
                required={['title', 'lecturerEmail', 'assistantEmail'].includes(key)}
                type={key.endsWith('Email') ? 'email' : key.endsWith('Url') ? 'url' : 'text'}
                defaultValue={String(edit?.[key] || '')}
              />
            </label>
          ))}
          <label>
            Ishodi učenja (jedan po retku)
            <textarea name="outcomes" rows={6} defaultValue={edit?.outcomes.join('\n')} />
          </label>
          <label>
            Način nastave
            <select name="deliveryMode" defaultValue={edit?.deliveryMode || 'onsite'}>
              <option value="onsite">Uživo</option>
              <option value="online">Online</option>
              <option value="hybrid">Hibridno</option>
            </select>
          </label>
          <label className="checkbox">
            <input name="published" type="checkbox" defaultChecked={edit?.published ?? true} />
            Aktivan kolegij
          </label>
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <ActionStatus {...action} />
          <Button disabled={action.busy}>Spremi kolegij</Button>
        </form>
      </Modal>
    </>
  );
}
