import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCourse } from '../../hooks/useCourse';
import { useAuth } from '../../app/AuthProvider';
import { PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { Empty } from '../../components/Feedback';
import { rowsFor, markRead, saveProgress, progressFor } from '../../services/api';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
export default function Announcements() {
  const { items, course } = useCourse();
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const cache = useQueryClient(),
    action = useAction();
  const notifications = useQuery({
    queryKey: ['notifications', profile?.id],
    queryFn: () => rowsFor(`users/${profile!.id}/notifications`),
  });
  const read = useQuery({
    queryKey: ['progress', course.id, profile?.id],
    queryFn: () => progressFor(course.id, profile!.id),
  });
  const announcements = items.filter(
    (i) =>
      i.kind === 'announcement' &&
      `${i.title} ${i.body}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <PageHeading title="Obavijesti" subtitle="Novosti i informacije o kolegiju." />
      <label className="search">
        <span className="sr-only">Pretraži obavijesti</span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pretraži obavijesti…"
        />
      </label>
      <ActionStatus {...action} />
      {announcements.map((a) => (
        <article key={a.id} className={`announcement ${a.pinned ? 'pinned' : ''}`}>
          <span className="eyebrow">{a.pinned ? 'Važna obavijest' : 'Obavijest'}</span>
          <h2>{a.title}</h2>
          <p className="prose">{a.body}</p>
          {a.url && (
            <a className="text-link" href={a.url} target="_blank" rel="noreferrer">
              Otvori prilog ↗
            </a>
          )}
          <Button
            variant="ghost"
            disabled={action.busy || read.data?.some((r) => r.id === a.id && r.completed)}
            onClick={() =>
              void action.run(async () => {
                await saveProgress(course.id, profile!.id, a.id, true);
                await cache.invalidateQueries({ queryKey: ['progress'] });
              })
            }
          >
            {read.data?.some((r) => r.id === a.id && r.completed)
              ? 'Pročitano'
              : 'Označi kao pročitano'}
          </Button>
        </article>
      ))}
      {!announcements.length && <Empty>Nema objavljenih obavijesti.</Empty>}
      {!!notifications.data?.length && (
        <section>
          <h2>Obavijesti o računu</h2>
          {notifications.data.map((n) => (
            <article className="list-row" key={n.id}>
              <div>
                <h3>{String(n.title)}</h3>
                <p>{String(n.body)}</p>
              </div>
              <Button
                variant="ghost"
                disabled={n.read || action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await markRead(profile!.id, n.id);
                    await cache.invalidateQueries({ queryKey: ['notifications'] });
                  })
                }
              >
                {n.read ? 'Pročitano' : 'Označi pročitano'}
              </Button>
            </article>
          ))}
        </section>
      )}
    </>
  );
}
