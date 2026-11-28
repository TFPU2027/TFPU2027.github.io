import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, ExternalLink, Check, BookOpen } from 'lucide-react';
import { useCourse } from '../../hooks/useCourse';
import { useAuth } from '../../app/AuthProvider';
import { PageHeading, CourseSelector } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { Empty, ErrorNotice } from '../../components/Feedback';
import { progressFor, saveProgress } from '../../services/api';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
import { errorMessage } from '../../lib/errors';
export const materialLabels: Record<string, string> = {
  predavanje: 'Predavanje',
  vjezbe: 'Vježbe',
  podcast: 'Podcast',
  dokument: 'Dokument',
  video: 'Video',
  link: 'Vanjska poveznica',
  model: '3D model',
  ostalo: 'Ostalo',
};
export default function Materials() {
  const { course, items } = useCourse();
  const { profile } = useAuth();
  const { chapterId, itemId } = useParams();
  const [search, setSearch] = useState(''),
    [type, setType] = useState('all');
  const action = useAction(),
    cache = useQueryClient();
  const progress = useQuery({
    queryKey: ['progress', course.id, profile?.id],
    queryFn: () => progressFor(course.id, profile!.id),
  });
  const chapter = items.find((i) => i.id === chapterId),
    item = items.find((i) => i.id === itemId);
  const chapters = items.filter((i) => i.kind === 'chapter');
  const content = items.filter(
    (i) => ['material', 'topic'].includes(i.kind) && (!chapterId || i.chapterId === chapterId),
  );
  const shown = content.filter(
    (i) =>
      (type === 'all' || i.materialType === type) &&
      `${i.title} ${i.body}`.toLocaleLowerCase('hr').includes(search.toLocaleLowerCase('hr')),
  );
  const complete = progress.data?.some((p) => p.id === itemId && p.completed);
  const index = content.findIndex((i) => i.id === itemId);
  if (itemId && !item) return <Empty>Materijal nije dostupan.</Empty>;
  return (
    <>
      <CourseSelector />
      {chapterId && (
        <Link className="back-link" to={itemId ? `/materials/${chapterId}` : '/materials'}>
          <ArrowLeft size={16} /> {itemId ? 'Natrag na poglavlje' : 'Sva poglavlja'}
        </Link>
      )}
      <PageHeading
        title={item?.title || chapter?.title || 'Nastavni materijali'}
        subtitle={
          item?.body || chapter?.body || 'Od temelja do naprednih metoda. Učite vlastitim ritmom.'
        }
      />
      {!chapterId && (
        <nav className="course-edit-actions drive-folders" aria-label="Mape materijala">
          {[
            [course.mainDriveUrl, 'Google Disk'],
            [course.predavanjaDriveUrl, 'Predavanja'],
            [course.vjezbeDriveUrl, 'Vježbe'],
            [course.podcastDriveUrl, 'Podcast'],
          ]
            .filter(([url]) => url)
            .map(([url, label]) => (
              <a className="text-link" key={label} href={url} target="_blank" rel="noreferrer">
                {label} ↗
              </a>
            ))}
        </nav>
      )}
      {item ? (
        <article className="reading-pane">
          {item.body && <p className="prose">{item.body}</p>}
          <span className={`tag ${item.materialType}`}>{materialLabels[item.materialType]}</span>
          {item.url && (
            <p>
              <Button asChild>
                <a href={item.url} target="_blank" rel="noopener noreferrer">
                  Otvori materijal <ExternalLink size={16} />
                </a>
              </Button>
            </p>
          )}
          <p className="muted">
            Poveznica se otvara u vanjskom servisu. Pristup Google Driveu ovisi o dopuštenjima
            vlasnika.
          </p>
          <hr />
          <Button
            variant={complete ? 'outline' : 'default'}
            disabled={action.busy}
            onClick={() =>
              void action.run(
                async () => {
                  await saveProgress(course.id, profile!.id, item.id, !complete);
                  await cache.invalidateQueries({ queryKey: ['progress'] });
                },
                complete ? 'Materijal je označen kao nedovršen.' : 'Napredak je spremljen.',
              )
            }
          >
            <Check size={17} />
            {complete ? 'Označeno kao dovršeno' : 'Označi kao dovršeno'}
          </Button>
          <ActionStatus {...action} />
          {progress.error && <ErrorNotice message={errorMessage(progress.error)} />}
          <div className="pagination">
            {index > 0 && (
              <Link to={`/materials/${chapterId}/${content[index - 1].id}`}>
                ← Prethodni materijal
              </Link>
            )}
            {index < content.length - 1 && (
              <Link to={`/materials/${chapterId}/${content[index + 1].id}`}>
                Sljedeći materijal →
              </Link>
            )}
          </div>
        </article>
      ) : (
        <>
          <div className="filters">
            <label className="search">
              <span className="sr-only">Pretraži materijale</span>
              <input
                placeholder="Pretraži teme i materijale…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <label>
              <span className="sr-only">Vrsta materijala</span>
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="all">Sve vrste</option>
                {Object.entries(materialLabels).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!chapterId && !search && type === 'all' ? (
            <div className="chapter-list">
              {chapters.map((c, n) => (
                <Link className="chapter-row" key={c.id} to={`/materials/${c.id}`}>
                  <span className="chapter-number mono">{String(n + 1).padStart(2, '0')}</span>
                  <div>
                    <h2>{c.title}</h2>
                    <p>{c.body}</p>
                    <small>{content.filter((m) => m.chapterId === c.id).length} materijala</small>
                  </div>
                  <ArrowRight size={20} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="list">
              {shown.map((m) => (
                <Link
                  key={m.id}
                  to={`/materials/${m.chapterId || 'general'}/${m.id}`}
                  className="material-row"
                >
                  <BookOpen size={20} />
                  <div>
                    <span className={`tag ${m.materialType}`}>
                      {materialLabels[m.materialType]}
                    </span>
                    <h3>{m.title}</h3>
                    <p>{m.body}</p>
                  </div>
                  {progress.data?.some((p) => p.id === m.id && p.completed) ? (
                    <Check size={18} />
                  ) : (
                    <ArrowRight size={18} />
                  )}
                </Link>
              ))}
              {!shown.length && <Empty>Nema materijala za odabrane uvjete.</Empty>}
            </div>
          )}
          <details className="outcomes">
            <summary>Cilj kolegija i ishodi učenja</summary>
            <p>{course.description}</p>
            <ol>
              {course.outcomes.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ol>
          </details>
        </>
      )}
    </>
  );
}
