import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { useCourse } from '../../hooks/useCourse';
import { useAuth } from '../../app/AuthProvider';
import { privateRows, download } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Empty, Loading, ErrorNotice } from '../../components/Feedback';
import { errorMessage } from '../../lib/errors';
import { Button } from '../../components/ui/button';
import Papa from 'papaparse';
export default function Records() {
  const { course, staff } = useCourse();
  const { profile } = useAuth();
  const attendance = useLocation().pathname === '/attendance';
  const kind = attendance ? 'attendance' : 'grades';
  const data = useQuery({
    queryKey: [kind, course.id, profile?.id],
    queryFn: () => privateRows(course.id, kind, profile!),
  });
  if (data.isLoading) return <Loading />;
  if (data.error)
    return <ErrorNotice message={errorMessage(data.error)} retry={() => void data.refetch()} />;
  return (
    <>
      <PageHeading
        title={attendance ? 'Evidencija prisutnosti' : 'Rezultati i povratne informacije'}
        subtitle={
          attendance
            ? 'Evidencija ne utječe automatski na ocjenu.'
            : 'Objavljeni bodovi nisu službena institucionalna ocjena.'
        }
        action={
          staff && (
            <Button
              variant="outline"
              onClick={() =>
                download(
                  new Blob([Papa.unparse(data.data || [], { escapeFormulae: true })], {
                    type: 'text/csv;charset=utf-8',
                  }),
                  'rezultati.csv',
                )
              }
            >
              Izvezi CSV
            </Button>
          )
        }
      />
      {data.data?.map((r) => (
        <article className="record" key={r.id}>
          <h2>{attendance ? r.eventTitle : r.assignmentTitle}</h2>
          {staff && <p className="mono">Student: {r.ownerId}</p>}
          {attendance ? (
            <>
              <p>
                {
                  { present: 'Prisutan', absent: 'Odsutan', excused: 'Opravdano', late: 'Kasni' }[
                    String(r.status)
                  ]
                }
              </p>
              <p>{r.note}</p>
            </>
          ) : (
            <>
              <strong className="score mono">
                {r.points} / {r.maxPoints}
              </strong>
              <p className="prose">{r.feedback}</p>
              {staff && !r.published && <span className="tag">Nacrt · nije vidljivo studentu</span>}
            </>
          )}
        </article>
      ))}
      {!data.data?.length && (
        <Empty>
          {attendance ? 'Još nema evidentiranih dolazaka.' : 'Još nema objavljenih rezultata.'}
        </Empty>
      )}
    </>
  );
}
