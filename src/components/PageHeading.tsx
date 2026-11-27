import type { ReactNode } from 'react';
import { useCourse } from '../hooks/useCourse';
export function PageHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
export function CourseSelector() {
  const { course, courses, setCourseId } = useCourse();
  return (
    <div className="course-selector">
      <span className="mono">{course.code}</span>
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
