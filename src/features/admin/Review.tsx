import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCourse } from '../../hooks/useCourse';
import { useAuth } from '../../app/AuthProvider';
import { privateRows, call, downloadPrivate, type Row } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Empty, Loading, ErrorNotice } from '../../components/Feedback';
import { errorMessage } from '../../lib/errors';
import { Modal } from '../../components/ui/dialog';
import { Button } from '../../components/ui/button';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
export default function Review() {
  const { course, items } = useCourse();
  const { profile } = useAuth();
  const [selected, setSelected] = useState<Row | null>(null),
    [search, setSearch] = useState('');
  const cache = useQueryClient(),
    action = useAction();
  const data = useQuery({
    queryKey: ['submissions', course.id, profile?.id],
    queryFn: () => privateRows(course.id, 'submissions', profile!),
  });
  const grades = useQuery({
    queryKey: ['grades', course.id, profile?.id],
    queryFn: () => privateRows(course.id, 'grades', profile!),
  });
  if (data.isLoading) return <Loading />;
  if (data.error) return <ErrorNotice message={errorMessage(data.error)} />;
  const previous = grades.data?.find((g) => g.id === selected?.id);
  return (
    <>
      <PageHeading
        title="Pregled predaja"
        subtitle="Pregledajte rad, unesite povratne informacije i objavite bodove."
      />
      <label className="search">
        Pretraži studente
        <input value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      {data.data
        ?.filter((s) => String(s.studentName).toLowerCase().includes(search.toLowerCase()))
        .map((s) => (
          <button key={s.id} className="list-row row-button" onClick={() => setSelected(s)}>
            <div>
              <h3>{s.studentName}</h3>
              <p>{items.find((a) => a.id === s.assignmentId)?.title}</p>
            </div>
            <span>{s.reviewed ? 'Pregledano' : 'Čeka pregled'} →</span>
          </button>
        ))}
      {!data.data?.length && <Empty>Nema predaja za pregled.</Empty>}
      <Modal
        open={!!selected}
        onOpenChange={(v) => !v && setSelected(null)}
        title="Pregled studentskog rada"
      >
        <ActionStatus {...action} />
        {selected && (
          <>
            <p>{selected.studentName}</p>
            <p className="prose">{selected.comment}</p>
            {(selected.files as { path: string; name: string }[]).map((f) => (
              <Button
                variant="outline"
                key={f.path}
                onClick={() => void action.run(() => downloadPrivate(f.path, f.name), '')}
              >
                {f.name} ↓
              </Button>
            ))}
            <form
              key={selected.id}
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void action.run(async () => {
                  await call('gradeSubmission', {
                    courseId: course.id,
                    submissionId: selected.id,
                    points: Number(f.get('points')),
                    feedback: f.get('feedback'),
                    published: f.get('published') === 'on',
                  });
                  await cache.invalidateQueries({ queryKey: ['grades'] });
                  await data.refetch();
                });
              }}
            >
              <label>
                Bodovi
                <input
                  type="number"
                  name="points"
                  min={0}
                  max={items.find((i) => i.id === selected.assignmentId)?.maxPoints}
                  step="0.1"
                  defaultValue={previous?.points || 0}
                  required
                />
              </label>
              <label>
                Povratne informacije
                <textarea
                  name="feedback"
                  rows={5}
                  maxLength={10000}
                  defaultValue={previous?.feedback || ''}
                />
              </label>
              <label className="checkbox">
                <input
                  type="checkbox"
                  name="published"
                  defaultChecked={previous?.published || false}
                />
                Objavi studentu
              </label>
              <Button disabled={action.busy}>Spremi ocjenjivanje</Button>
            </form>
          </>
        )}
      </Modal>
    </>
  );
}
