import { useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ArrowUp, ArrowDown, Plus } from 'lucide-react';
import { useCourse } from '../../hooks/useCourse';
import { contentSchema, type Content, type ContentInput } from '../../../functions/src/domain';
import { call } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { Modal } from '../../components/ui/dialog';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
import { materialLabels } from '../materials/Materials';
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz';
const kinds: Record<ContentInput['kind'], string> = {
  chapter: 'Poglavlje',
  topic: 'Tema',
  material: 'Materijal',
  announcement: 'Obavijest',
  assignment: 'Zadatak',
  event: 'Termin',
  model: '3D model',
};
function SortableRow({
  item,
  onEdit,
  onMove,
  first,
  last,
}: {
  item: Content;
  onEdit: () => void;
  onMove: (d: number) => void;
  first: boolean;
  last: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="list-row"
    >
      <button
        className="icon-button"
        {...attributes}
        {...listeners}
        aria-label={`Premjesti: ${item.title}`}
      >
        <GripVertical size={18} />
      </button>
      <button className="row-title" onClick={onEdit}>
        <span className="tag">{item.published ? 'Objavljeno' : 'Nacrt'}</span>
        <h3>{item.title}</h3>
      </button>
      <Button variant="ghost" disabled={first} onClick={() => onMove(-1)} aria-label="Pomakni gore">
        <ArrowUp size={16} />
      </Button>
      <Button variant="ghost" disabled={last} onClick={() => onMove(1)} aria-label="Pomakni dolje">
        <ArrowDown size={16} />
      </Button>
    </div>
  );
}
const localDate = (value: number | string) =>
  value ? formatInTimeZone(new Date(value), 'Europe/Zagreb', "yyyy-MM-dd'T'HH:mm") : '';
export default function ContentEditor() {
  const { course, items, reload } = useCourse();
  const [kind, setKind] = useState<ContentInput['kind']>('chapter'),
    [edit, setEdit] = useState<Content | null>(null),
    [open, setOpen] = useState(false),
    [validation, setValidation] = useState('');
  const action = useAction();
  const shown = items.filter((i) => i.kind === kind);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  async function reorder(from: number, to: number) {
    if (from < 0 || to < 0 || to >= shown.length) return;
    await action.run(async () => {
      await call('reorderContent', {
        courseId: course.id,
        ids: arrayMove(shown, from, to).map((i) => i.id),
      });
      await reload();
    });
  }
  return (
    <>
      <PageHeading
        title="Nastavni sadržaj"
        subtitle="Uređivanje i objava sadržaja kolegija."
        action={
          <Button
            onClick={() => {
              setEdit(null);
              setValidation('');
              setOpen(true);
            }}
          >
            <Plus size={17} />
            Dodaj {kinds[kind].toLowerCase()}
          </Button>
        }
      />
      <div className="filters">
        <label>
          Vrsta sadržaja
          <select value={kind} onChange={(e) => setKind(e.target.value as ContentInput['kind'])}>
            {Object.entries(kinds).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ActionStatus {...action} />
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over && active.id !== over.id)
            void reorder(
              shown.findIndex((i) => i.id === active.id),
              shown.findIndex((i) => i.id === over.id),
            );
        }}
      >
        <SortableContext items={shown.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          {shown.map((i, n) => (
            <SortableRow
              key={i.id}
              item={i}
              first={n === 0}
              last={n === shown.length - 1}
              onMove={(d) => void reorder(n, n + d)}
              onEdit={() => {
                setEdit(i);
                setValidation('');
                setOpen(true);
              }}
            />
          ))}
        </SortableContext>
      </DndContext>
      {!shown.length && <p className="empty">Još nema sadržaja ove vrste.</p>}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={`${edit ? 'Uredi' : 'Dodaj'}: ${kinds[kind]}`}
        description="Datumi i rokovi unose se u vremenskoj zoni Europe/Zagreb."
      >
        <form
          key={edit?.id || 'new'}
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const str = (k: string) => String(f.get(k) || '');
            const dt = (k: string) =>
              str(k) ? fromZonedTime(str(k), 'Europe/Zagreb').getTime() : 0;
            const candidate = {
              kind,
              title: str('title'),
              body: str('body'),
              chapterId: str('chapterId'),
              topicId: str('topicId'),
              url: str('url'),
              materialType: str('materialType') || 'link',
              order: edit?.order ?? items.length,
              published: f.get('published') === 'on',
              publishAt: dt('publishAt'),
              expiresAt: dt('expiresAt'),
              pinned: f.get('pinned') === 'on',
              startsAt: dt('startsAt') ? new Date(dt('startsAt')).toISOString() : '',
              endsAt: dt('endsAt') ? new Date(dt('endsAt')).toISOString() : '',
              location: str('location'),
              modality: str('modality') || 'onsite',
              deadline: dt('deadline'),
              maxPoints: Number(f.get('maxPoints') || 100),
              allowLate: f.get('allowLate') === 'on',
              maxFileMB: Number(f.get('maxFileMB') || 20),
              acceptedTypes:
                kind === 'assignment'
                  ? str('acceptedTypes')
                      .split(',')
                      .map((v) => v.trim().toLowerCase())
                  : ['pdf', 'stl', 'obj', 'glb'],
            };
            const parsed = contentSchema.safeParse(candidate);
            if (!parsed.success) {
              setValidation(parsed.error.issues.map((i) => i.message).join(' '));
              return;
            }
            setValidation('');
            void action.run(async () => {
              await call('saveContent', {
                courseId: course.id,
                id: edit?.id || crypto.randomUUID(),
                item: parsed.data,
              });
              await reload();
              setOpen(false);
            });
          }}
        >
          <label>
            Naslov
            <input name="title" required maxLength={500} defaultValue={edit?.title} />
          </label>
          <label>
            Opis / sadržaj
            <textarea name="body" rows={5} maxLength={10000} defaultValue={edit?.body} />
          </label>
          {['topic', 'material', 'model', 'assignment'].includes(kind) && (
            <>
              <label>
                Poglavlje
                <select name="chapterId" defaultValue={edit?.chapterId || ''}>
                  <option value="">Bez poglavlja</option>
                  {items
                    .filter((i) => i.kind === 'chapter')
                    .map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.title}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Tema
                <select name="topicId" defaultValue={edit?.topicId || ''}>
                  <option value="">Bez teme</option>
                  {items
                    .filter((i) => i.kind === 'topic')
                    .map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.title}
                      </option>
                    ))}
                </select>
              </label>
            </>
          )}
          {kind !== 'chapter' && (
            <label>
              Vanjska HTTPS poveznica
              <input name="url" type="url" defaultValue={edit?.url} />
            </label>
          )}
          {kind === 'material' && (
            <label>
              Vrsta materijala
              <select name="materialType" defaultValue={edit?.materialType || 'link'}>
                {Object.entries(materialLabels).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          )}
          {kind === 'announcement' && (
            <label className="checkbox">
              <input type="checkbox" name="pinned" defaultChecked={edit?.pinned} />
              Istaknuta obavijest
            </label>
          )}
          {kind === 'event' && (
            <>
              <div className="form-grid">
                <label>
                  Početak
                  <input
                    name="startsAt"
                    type="datetime-local"
                    required
                    defaultValue={localDate(edit?.startsAt || '')}
                  />
                </label>
                <label>
                  Završetak
                  <input
                    name="endsAt"
                    type="datetime-local"
                    required
                    defaultValue={localDate(edit?.endsAt || '')}
                  />
                </label>
              </div>
              <label>
                Lokacija
                <input name="location" defaultValue={edit?.location} />
              </label>
              <label>
                Način održavanja
                <select name="modality" defaultValue={edit?.modality || 'onsite'}>
                  <option value="onsite">Uživo</option>
                  <option value="online">Online</option>
                  <option value="hybrid">Hibridno</option>
                </select>
              </label>
            </>
          )}
          {kind === 'assignment' && (
            <>
              <label>
                Rok predaje
                <input
                  name="deadline"
                  type="datetime-local"
                  required
                  defaultValue={localDate(edit?.deadline || 0)}
                />
              </label>
              <div className="form-grid">
                <label>
                  Maksimalni bodovi
                  <input
                    name="maxPoints"
                    type="number"
                    min={0}
                    max={10000}
                    defaultValue={edit?.maxPoints ?? 100}
                  />
                </label>
                <label>
                  Veličina datoteke (MB)
                  <input
                    name="maxFileMB"
                    type="number"
                    min={1}
                    max={50}
                    defaultValue={edit?.maxFileMB ?? 20}
                  />
                </label>
              </div>
              <label>
                Formati, odvojeni zarezom
                <input
                  name="acceptedTypes"
                  defaultValue={edit?.acceptedTypes.join(', ') || 'pdf, stl, obj, glb'}
                />
              </label>
              <label className="checkbox">
                <input type="checkbox" name="allowLate" defaultChecked={edit?.allowLate} />
                Dopusti zakašnjele predaje
              </label>
            </>
          )}
          <details>
            <summary>Raspored objave</summary>
            <label>
              Objavi nakon
              <input
                type="datetime-local"
                name="publishAt"
                defaultValue={localDate(edit?.publishAt || 0)}
              />
            </label>
            <label>
              Sakrij nakon
              <input
                type="datetime-local"
                name="expiresAt"
                defaultValue={localDate(edit?.expiresAt || 0)}
              />
            </label>
          </details>
          <label className="checkbox">
            <input type="checkbox" name="published" defaultChecked={edit?.published} />
            Objavljeno studentima
          </label>
          <p className="muted">
            Za povlačenje ili arhiviranje uklonite oznaku „Objavljeno studentima”.
          </p>
          {validation && (
            <p role="alert" className="error-text">
              {validation}
            </p>
          )}
          <ActionStatus {...action} />
          <Button disabled={action.busy}>Spremi sadržaj</Button>
        </form>
      </Modal>
    </>
  );
}
