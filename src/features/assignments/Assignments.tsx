import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCourse } from '../../hooks/useCourse';
import { useAuth } from '../../app/AuthProvider';
import { privateRows, call, uploadSubmission, downloadPrivate } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { Empty, Loading, ErrorNotice } from '../../components/Feedback';
import { ActionStatus } from '../../components/ActionStatus';
import { useAction } from '../../hooks/useAction';
import { formatDate } from '../../lib/calendar';
import { errorMessage } from '../../lib/errors';
import { canSubmit } from '../../../functions/src/domain';
export default function Assignments() {
  const { course, items, staff } = useCourse();
  const { profile } = useAuth();
  const { id } = useParams();
  const action = useAction(),
    cache = useQueryClient();
  const [tab, setTab] = useState('active'),
    [comment, setComment] = useState(''),
    [files, setFiles] = useState<File[]>([]),
    [percent, setPercent] = useState(0);
  const cancel = useRef<(() => void) | null>(null);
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
                {(submitted.files as { path: string; name: string }[]).map((f) => (
                  <Button
                    key={f.path}
                    variant="ghost"
                    onClick={() => void action.run(() => downloadPrivate(f.path, f.name), '')}
                  >
                    {f.name} ↓
                  </Button>
                ))}
                <Link to="/grades">Moji rezultati →</Link>
              </section>
            )}
            {!staff && canSubmit(assignment) && !submitted?.reviewed ? (
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  void action.run(async () => {
                    const attachments = [];
                    for (const file of files) {
                      if (file.size > assignment.maxFileMB * 1024 * 1024)
                        throw new Error('file-too-large');
                      const upload = uploadSubmission(
                        course.id,
                        profile!.id,
                        assignment.id,
                        file,
                        setPercent,
                      );
                      cancel.current = upload.cancel;
                      attachments.push(await upload.promise);
                    }
                    cancel.current = null;
                    await call('submitAssignment', {
                      courseId: course.id,
                      assignmentId: assignment.id,
                      comment,
                      files: attachments.length ? attachments : submitted?.files || [],
                    });
                    setFiles([]);
                    setPercent(0);
                    await cache.invalidateQueries({ queryKey: ['submissions'] });
                  }, 'Predaja je potvrđena na poslužitelju.');
                }}
              >
                <label>
                  Komentar
                  <textarea
                    rows={5}
                    maxLength={10000}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </label>
                <label>
                  Prilozi (do 5 datoteka, svaka do {assignment.maxFileMB} MB)
                  <input
                    type="file"
                    multiple
                    accept={assignment.acceptedTypes.map((t) => '.' + t).join(',')}
                    onChange={(e) => {
                      const chosen = Array.from(e.target.files || []);
                      if (
                        chosen.length > 5 ||
                        chosen.some((f) => f.size > assignment.maxFileMB * 1024 * 1024)
                      ) {
                        e.target.setCustomValidity('Najviše 5 datoteka unutar dopuštene veličine.');
                        e.target.reportValidity();
                        return;
                      }
                      e.target.setCustomValidity('');
                      setFiles(chosen);
                    }}
                  />
                </label>
                <p className="muted">
                  Formati: {assignment.acceptedTypes.join(', ')}. Zamjena predaje dopuštena je do
                  roka, ako rad još nije pregledan.
                </p>
                {action.busy && (
                  <>
                    <progress value={percent} max={100} aria-label="Prijenos datoteke" />
                    <Button type="button" variant="ghost" onClick={() => cancel.current?.()}>
                      Prekini prijenos
                    </Button>
                  </>
                )}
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
