import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCourse } from '../../hooks/useCourse';
import { useAuth } from '../../app/AuthProvider';
import { privateRows, call } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { Empty, Loading, ErrorNotice } from '../../components/Feedback';
import { ActionStatus } from '../../components/ActionStatus';
import { useAction } from '../../hooks/useAction';
import { formatDate } from '../../lib/calendar';
import { errorMessage } from '../../lib/errors';
import { canSubmit } from '../../lib/domain';
export default function Assignments() {
  const { course, items, staff } = useCourse();
  const { profile } = useAuth();
  const { id } = useParams();
  const action = useAction(),
    cache = useQueryClient();
  const [tab, setTab] = useState('active');
  const submissions = useQuery({
    queryKey: ['submissions', course.id, profile?.id],
    queryFn: () => privateRows(course.id, 'submissions', profile!),
  });
  const assignments = items.filter((i) => i.kind === 'assignment');
  const assignment = assignments.find((i) => i.id === id);
  const submitted = submissions.data?.find(
    (s) => s.assignmentId === id && s.ownerId === profile?.id,
  );
  const shown = assignments.filter((a) => {
    const s = submissions.data?.find((s) => s.assignmentId === a.id && s.ownerId === profile?.id);
    return tab === 'graded' ? s?.reviewed : tab === 'submitted' ? s && !s.reviewed : !s;
  });
  if (submissions.isLoading) return <Loading />;
  if (submissions.error)
    return (
      <ErrorNotice
        message={errorMessage(submissions.error)}
        retry={() => void submissions.refetch()}
      />
    );
  if (id && !assignment) return <Empty>Zadatak nije dostupan.</Empty>;
  return (
    <>
      <PageHeading
        title={assignment?.title || 'Zadaci'}
        subtitle={
          assignment
            ? `Rok predaje: ${formatDate(assignment.deadline)}`
            : 'Vaš rad, od ideje do predaje.'
        }
      />
      <ActionStatus {...action} />
      {assignment ? (
        <>
          <Link className="back-link" to="/assignments">
            ← Svi zadaci
          </Link>
          <div className="reading-pane">
            <p className="prose">{assignment.body}</p>
            <p>Rok predaje: {formatDate(assignment.deadline)}</p>
            <p>
              {assignment.maxPoints} bodova ·{' '}
              {assignment.allowLate ? 'Zakašnjele predaje dopuštene' : 'Predaja do isteka roka'}
            </p>
            {assignment.url && (
              <a href={assignment.url} target="_blank" rel="noreferrer">
                Upute i prilozi ↗
              </a>
            )}
            {submitted && (
              <section className="notice success">
                <h3>{submitted.reviewed ? 'Predaja je pregledana' : 'Rad je predan'}</h3>
                <p>{submitted.comment}</p>
                {submitted.link && (
                  <a href={submitted.link} target="_blank" rel="noreferrer">
                    Otvori rad na Google Disku ↗
                  </a>
                )}
                <Link to="/grades">Moji rezultati →</Link>
              </section>
            )}
            {!staff && canSubmit(assignment) && !submitted?.reviewed ? (
              <form
                className="stack"
                key={assignment.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  void action.run(async () => {
                    await call('submitAssignment', {
                      courseId: course.id,
                      assignmentId: assignment.id,
                      comment: String(form.get('comment') || ''),
                      link: String(form.get('link') || ''),
                    });
                    await cache.invalidateQueries({ queryKey: ['submissions'] });
                  }, 'Predaja je potvrđena na poslužitelju.');
                }}
              >
                <label>
                  Komentar
                  <textarea
                    rows={5}
                    maxLength={10000}
                    name="comment"
                    defaultValue={submitted?.comment || ''}
                  />
                </label>
                <label>
                  Poveznica na rad na Google Disku
                  <input
                    type="url"
                    required
                    placeholder="https://drive.google.com/..."
                    name="link"
                    defaultValue={submitted?.link || ''}
                  />
                </label>
                <p className="muted">
                  Prenesite rad na Google Disk i omogućite nastavniku pristup. Ovdje se sprema samo
                  poveznica. Predaju možete zamijeniti do roka ako još nije pregledana.
                </p>
                <Button disabled={action.busy || !navigator.onLine}>
                  {submitted ? 'Zamijeni predaju' : 'Predaj rad'}
                </Button>
              </form>
            ) : (
              !staff && <p className="notice">Predaja trenutačno nije otvorena.</p>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="tabs" role="group" aria-label="Status zadataka">
            {[
              ['active', 'Aktivni'],
              ['submitted', 'Predani'],
              ['graded', 'Ocijenjeni'],
            ].map(([k, v]) => (
              <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>
                {v}
              </button>
            ))}
          </div>
          {shown.map((a) => (
            <Link className="assignment-row" key={a.id} to={`/assignments/${a.id}`}>
              <div>
                <h2>{a.title}</h2>
                <p>Rok: {formatDate(a.deadline)}</p>
              </div>
              <span className="mono">{a.maxPoints} bodova →</span>
            </Link>
          ))}
          {!shown.length && <Empty>Nema zadataka u ovoj kategoriji.</Empty>}
        </>
      )}
    </>
  );
}
