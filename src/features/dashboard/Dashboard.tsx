import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, BookOpen } from 'lucide-react';
import { useCourse } from '../../hooks/useCourse';
import { useAuth } from '../../app/AuthProvider';
import { progressFor } from '../../services/api';
import { CourseSelector, PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { formatDate } from '../../lib/calendar';
export default function Dashboard() {
  const { course, items } = useCourse();
  const { profile } = useAuth();
  const progress = useQuery({
    queryKey: ['progress', course.id, profile?.id],
    queryFn: () => progressFor(course.id, profile!.id),
  });
  const materials = items.filter((i) => i.kind === 'material' || i.kind === 'topic');
  const next = materials.find((m) => !progress.data?.some((p) => p.id === m.id && p.completed));
  const event = items
    .filter((i) => i.kind === 'event' && Date.parse(i.endsAt) > Date.now())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  const assignment = items
    .filter((i) => i.kind === 'assignment' && i.deadline > Date.now())
    .sort((a, b) => a.deadline - b.deadline)[0];
  const announcement = items.find((i) => i.kind === 'announcement' && i.pinned);
  return (
    <>
      <CourseSelector />
      <PageHeading title={course.title} subtitle="Vaše mjesto za učenje i istraživanje." />
      <section className="continue-panel">
        <div className="continue-copy">
          <span className="eyebrow">
            <BookOpen size={16} /> Nastavite učiti
          </span>
          <h2>{next?.title || 'Istražite nastavne materijale'}</h2>
          <p>{next?.body || course.description}</p>
          <Button asChild>
            <Link to={next ? `/materials/${next.chapterId}/${next.id}` : '/materials'}>
              {next ? 'Otvori temu' : 'Pregledaj materijale'}
              <ArrowRight size={17} />
            </Link>
          </Button>
        </div>
        <div aria-hidden="true" className="technical-object">
          <div className="iso-cube">
            <i />
            <i />
            <i />
          </div>
          <span className="mono">x · y · z</span>
        </div>
      </section>
      <div className="dashboard-details">
        {event && (
          <section>
            <span className="eyebrow">Sljedeći termin</span>
            <h3>{event.title}</h3>
            <p>
              {formatDate(event.startsAt)} · {event.location}
            </p>
            <Link className="text-link" to="/calendar">
              Otvori kalendar <ArrowUpRight size={16} />
            </Link>
          </section>
        )}
        {assignment && (
          <section>
            <span className="eyebrow">Rok predaje</span>
            <h3>{assignment.title}</h3>
            <p>{formatDate(assignment.deadline)}</p>
            <Link className="text-link" to={`/assignments/${assignment.id}`}>
              Otvori zadatak <ArrowUpRight size={16} />
            </Link>
          </section>
        )}
        {announcement && (
          <section>
            <span className="eyebrow">Važna obavijest</span>
            <h3>{announcement.title}</h3>
            <p className="clamp">{announcement.body}</p>
            <Link className="text-link" to="/announcements">
              Pročitaj obavijesti <ArrowUpRight size={16} />
            </Link>
          </section>
        )}
      </div>
      <footer className="course-footer">
        <span>{course.lecturer}</span>
        <span>{course.schedule}</span>
      </footer>
    </>
  );
}
