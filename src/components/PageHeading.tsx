import type { ReactNode } from 'react';
import { useCourse } from '../hooks/useCourse';
export function PageHeading({
  title,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h2>{title}</h2>
      </div>
      {action}
    </header>
  );
}
export function CourseSelector() {
  const { course, courses, setCourseId } = useCourse();
  if (courses.length <= 1) return null;
  return (
    <div className="course-selector">
      {courses.length > 1 ? (
        <label>
          <span className="sr-only">Kolegij</span>
          <select value={course.id} onChange={(e) => setCourseId(e.target.value)}>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <span>{course.academicYear}</span>
      )}
    </div>
  );
}
