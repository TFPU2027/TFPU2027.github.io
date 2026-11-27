import { useState } from 'react';
import { addMonths, eachDayOfInterval, endOfMonth, format, startOfMonth, getDay } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { hr } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { useCourse } from '../../hooks/useCourse';
import { PageHeading, CourseSelector } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { Empty } from '../../components/Feedback';
import { formatDate, toICS, googleCalendarUrl } from '../../lib/calendar';
import { download } from '../../services/api';
export default function Calendar() {
  const { items, course } = useCourse();
  const [month, setMonth] = useState(new Date()),
    [selected, setSelected] = useState('');
  const events = items
    .filter((i) => i.kind === 'event')
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const shown = events.filter(
    (e) =>
      formatInTimeZone(e.startsAt, 'Europe/Zagreb', selected ? 'yyyy-MM-dd' : 'yyyy-MM') ===
      (selected || format(month, 'yyyy-MM')),
  );
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  return (
    <>
      <CourseSelector />
      <PageHeading
        title="Kalendar nastave"
        subtitle="Raspored u vremenskoj zoni Europe/Zagreb."
        action={
          <Button
            variant="outline"
            disabled={!events.length}
            onClick={() =>
              download(
                new Blob([toICS(events)], { type: 'text/calendar;charset=utf-8' }),
                'raspored.ics',
              )
            }
          >
            <Download size={16} />
            Preuzmi ICS
          </Button>
        }
      />
      <div className="calendar-toolbar">
        <Button
          variant="ghost"
          aria-label="Prethodni mjesec"
          onClick={() => {
            setMonth(addMonths(month, -1));
            setSelected('');
          }}
        >
          <ChevronLeft />
        </Button>
        <h2>{format(month, 'LLLL yyyy.', { locale: hr })}</h2>
        <Button
          variant="ghost"
          aria-label="Sljedeći mjesec"
          onClick={() => {
            setMonth(addMonths(month, 1));
            setSelected('');
          }}
        >
          <ChevronRight />
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setMonth(new Date());
            setSelected('');
          }}
        >
          Danas
        </Button>
      </div>
      <div className="calendar-grid">
        {['Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub', 'Ned'].map((d) => (
          <span key={d} className="weekday">
            {d}
          </span>
        ))}
        {Array.from({ length: (getDay(days[0]) + 6) % 7 }, (_, i) => (
          <div key={`gap${i}`} />
        ))}
        {days.map((day) => {
          const key = format(day, 'yyyy-MM-dd');
          const count = events.filter(
            (e) => formatInTimeZone(e.startsAt, 'Europe/Zagreb', 'yyyy-MM-dd') === key,
          ).length;
          return (
            <button
              key={key}
              aria-pressed={selected === key}
              className={`calendar-day ${count ? 'has-events' : ''}`}
              onClick={() => setSelected(selected === key ? '' : key)}
            >
              <span>{format(day, 'd')}</span>
              {count > 0 && <small>{count} termina</small>}
            </button>
          );
        })}
      </div>
      {selected && (
        <Button variant="ghost" onClick={() => setSelected('')}>
          Prikaži cijeli mjesec
        </Button>
      )}
      <div className="agenda">
        {shown.map((e) => (
          <article className="agenda-row" key={e.id}>
            <div className="mono">
              {formatDate(e.startsAt)}
              <br />
              {formatInTimeZone(e.endsAt, 'Europe/Zagreb', 'HH:mm')}
            </div>
            <div>
              <h3>{e.title}</h3>
              <p>
                {e.location} ·{' '}
                {e.modality === 'online'
                  ? 'Online'
                  : e.modality === 'hybrid'
                    ? 'Hibridno'
                    : 'Uživo'}
              </p>
              <p>{e.body}</p>
              <div className="inline-actions">
                <a href={googleCalendarUrl(e)} target="_blank" rel="noreferrer">
                  Dodaj u Google kalendar ↗
                </a>
                {e.modality !== 'onsite' && course.onlineUrl && (
                  <a href={course.onlineUrl} target="_blank" rel="noreferrer">
                    Google Meet ↗
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
        {!shown.length && <Empty>Nema upisanih termina za odabrano razdoblje.</Empty>}
      </div>
    </>
  );
}
