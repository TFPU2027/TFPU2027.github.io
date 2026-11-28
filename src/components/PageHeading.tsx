import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';
import { Button } from './ui/button';
import { useCourse } from '../hooks/useCourse';
export function PageHeading({
  title,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  const { profile } = useAuth();
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);
  const kind = (
    {
      materials: segments[2] ? 'material' : segments[1] ? 'chapter' : 'material',
      announcements: 'announcement',
      calendar: 'event',
      assignments: 'assignment',
      studio: 'model',
    } as Record<string, string>
  )[segments[0]];
  const editId =
    segments[0] === 'materials'
      ? segments[2] || segments[1]
      : segments[0] === 'assignments'
        ? segments[1]
        : undefined;
  const editLink = kind
    ? `/manage?kind=${kind}${editId ? `&edit=${encodeURIComponent(editId)}` : ''}`
    : segments[0] === 'consultations' && profile?.role === 'administrator'
      ? '/admin/courses'
      : null;
  return (
    <header className="page-heading">
      <div>
        <h2>{title}</h2>
      </div>
      <div className="course-edit-actions">
        {editLink && profile?.role !== 'student' && (
          <Button asChild variant="outline">
            <Link to={editLink}>Uredi sadržaj</Link>
          </Button>
        )}
        {action}
      </div>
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
