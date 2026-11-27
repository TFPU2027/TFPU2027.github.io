import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useCourse } from '../../hooks/useCourse';
import { call, type Row } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Loading, ErrorNotice, Empty } from '../../components/Feedback';
import { Button } from '../../components/ui/button';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
import { errorMessage } from '../../lib/errors';
export default function Attendance() {
  const { course, items } = useCourse();
  const [after, setAfter] = useState('');
  const action = useAction();
  const students = useQuery({
    queryKey: ['students', course.id, after],
    queryFn: () =>
      call<{ rows: Row[]; cursor: string }>('listCourseStudents', { courseId: course.id, after }),
  });
  return (
    <>
      <PageHeading
        title="Evidencija nastave"
        subtitle="Prisutnost se bilježi za pojedini termin i studenta."
      />
      <ActionStatus {...action} />
      {students.isLoading ? (
        <Loading />
      ) : students.error ? (
        <ErrorNotice message={errorMessage(students.error)} />
      ) : (
        <form
          className="stack reading-pane"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void action.run(() =>
              call('saveAttendance', {
                courseId: course.id,
                eventId: f.get('eventId'),
                studentId: f.get('studentId'),
                status: f.get('status'),
                note: f.get('note'),
              }),
            );
          }}
        >
          <label>
            Termin
            <select name="eventId" required>
              <option value="">Odaberite termin</option>
              {items
                .filter((i) => i.kind === 'event')
                .map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.title}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Student
            <select name="studentId" required>
              <option value="">Odaberite studenta</option>
              {students.data?.rows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} · {s.studentId}
                </option>
              ))}
            </select>
          </label>
          {students.data?.cursor && students.data.rows.length === 50 && (
            <Button type="button" variant="ghost" onClick={() => setAfter(students.data!.cursor)}>
              Sljedećih 50 studenata
            </Button>
          )}
          {after && (
            <Button type="button" variant="ghost" onClick={() => setAfter('')}>
              Prva stranica
            </Button>
          )}
          <label>
            Status
            <select name="status">
              <option value="present">Prisutan</option>
              <option value="absent">Odsutan</option>
              <option value="excused">Opravdano</option>
              <option value="late">Kasni</option>
            </select>
          </label>
          <label>
            Bilješka
            <textarea name="note" maxLength={1000} />
          </label>
          <Button disabled={action.busy || !students.data?.rows.length}>Spremi prisutnost</Button>
          {!students.data?.rows.length && <Empty>Nema upisanih studenata.</Empty>}
        </form>
      )}
    </>
  );
}
