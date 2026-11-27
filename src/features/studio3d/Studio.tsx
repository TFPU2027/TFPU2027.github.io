import { useEffect, useRef, useState } from 'react';
import type { Object3D } from 'three';
import { Maximize, RotateCcw, Upload } from 'lucide-react';
import { useCourse } from '../../hooks/useCourse';
import { PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { ErrorBoundary } from '../../components/Feedback';
import { loadModel, modelStats, disposeModel } from './model';
import Scene from './Scene';
import Exercise from './Exercise';
import { challenges } from './challenges';
import ReferencePreview from './ReferencePreview';
export default function Studio() {
  const { items } = useCourse();
  const [challengeId, setChallengeId] = useState('bridge');
  const challenge = challenges.find((c) => c.id === challengeId);
  const [tab, setTab] = useState<'exercise' | 'viewer' | 'file'>('exercise');
  const [object, setObject] = useState<Object3D | null>(null),
    [name, setName] = useState('Parametarski čvor'),
    [wireframe, setWireframe] = useState(false),
    [grid, setGrid] = useState(true),
    [axes, setAxes] = useState(false),
    [color, setColor] = useState('#A8B89B'),
    [reset, setReset] = useState(0),
    [orthographic, setOrthographic] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const generation = useRef(0);
  useEffect(
    () => () => {
      if (object) disposeModel(object);
    },
    [object],
  );
  const stats = object ? modelStats(object) : null;
  async function open(file: File) {
    const id = ++generation.current;
    setBusy(true);
    setError('');
    try {
      const next = await loadModel(file);
      if (id !== generation.current) {
        disposeModel(next);
        return;
      }
      setObject(next);
      setName(file.name);
      setReset((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Model se ne može otvoriti.');
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }
  return (
    <>
      <PageHeading
        title="3D studio"
        subtitle="Istražite geometriju. Lokalni modeli ostaju na vašem uređaju."
      />
      <label className="challenge-select">
        Vježba
        <select
          value={challengeId}
          onChange={(e) => {
            setChallengeId(e.target.value);
            if (!e.target.value && tab === 'viewer') setTab('exercise');
          }}
        >
          <option value="">Slobodna vježba</option>
          {challenges.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <div className="tabs" role="group" aria-label="Način rada studija">
        <button aria-pressed={tab === 'exercise'} onClick={() => setTab('exercise')}>
          Vježba oblikovanja
        </button>
        <button
          disabled={!challenge}
          aria-pressed={tab === 'viewer'}
          onClick={() => setTab('viewer')}
        >
          Pregled modela
        </button>
        <button aria-pressed={tab === 'file'} onClick={() => setTab('file')}>
          Moja datoteka
        </button>
      </div>
      <div hidden={tab !== 'exercise'}>
        <Exercise
          active={tab === 'exercise'}
          challenge={challenge}
          preview={() => setTab('viewer')}
        />
      </div>
      {tab === 'viewer' && challenge && (
        <ReferencePreview challenge={challenge} start={() => setTab('exercise')} />
      )}
      {tab === 'file' && (
        <div>
          <div ref={container} className="studio">
            <div className="studio-toolbar">
              <label className="button primary">
                <Upload size={16} />
                {busy ? 'Učitavanje…' : 'Otvori model'}
                <input
                  className="sr-only"
                  type="file"
                  accept=".stl,.obj,.ply,.gltf,.glb"
                  disabled={busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void open(file);
                  }}
                />
              </label>
              <Button variant="ghost" onClick={() => setReset((v) => v + 1)}>
                <RotateCcw size={16} />
                Prilagodi prikaz
              </Button>
              <Button
                variant="ghost"
                aria-label="Cijeli zaslon"
                onClick={() => {
                  const task = document.fullscreenElement
                    ? document.exitFullscreen()
                    : container.current?.requestFullscreen();
                  task?.catch(() => setError('Preglednik ne podržava cijeli zaslon.'));
                }}
              >
                <Maximize size={17} />
              </Button>
              <label className="color-control">
                Boja
                <input
                  aria-label="Boja modela"
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />
              </label>
            </div>
            {error && (
              <p role="alert" className="notice error">
                {error}
              </p>
            )}
            <div className="viewport">
              <ErrorBoundary key={name}>
                <Scene
                  object={object}
                  wireframe={wireframe}
                  grid={grid}
                  axes={axes}
                  color={color}
                  reset={reset}
                  orthographic={orthographic}
                />
              </ErrorBoundary>
              <span className="viewport-label mono">{name}</span>
            </div>
            <div className="studio-controls">
              {[
                ['grid', 'Mreža', grid, setGrid],
                ['axes', 'Osi', axes, setAxes],
                ['wire', 'Žičani prikaz', wireframe, setWireframe],
                ['ortho', 'Ortografski', orthographic, setOrthographic],
              ].map(([id, label, value, set]) => (
                <label className="checkbox" key={String(id)}>
                  <input
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={(e) => (set as (b: boolean) => void)(e.target.checked)}
                  />
                  {String(label)}
                </label>
              ))}
            </div>
          </div>
          <details className="model-info" open>
            <summary>Informacije o modelu</summary>
            <p className="mono">
              {stats
                ? `${stats.vertices.toLocaleString('hr-HR')} vrhova · ${stats.triangles.toLocaleString('hr-HR')} trokuta · ${stats.size
                    .toArray()
                    .map((n) => n.toFixed(3))
                    .join(' × ')} jedinica`
                : 'Demonstracijska parametarska geometrija · povucite za rotaciju'}
            </p>
            <p className="muted">
              Dimenzije su u jedinicama modela, ne nužno u milimetrima. GLTF/GLB mora imati ugrađene
              resurse. OBJ materijali iz vanjskih MTL datoteka nisu učitani.
            </p>
          </details>
        </div>
      )}
      {items.some((i) => i.kind === 'model') && (
        <section>
          <h2>Modeli kolegija</h2>
          {items
            .filter((i) => i.kind === 'model')
            .map((m) => (
              <article className="list-row" key={m.id}>
                <div>
                  <h3>{m.title}</h3>
                  <p>{m.body}</p>
                </div>
                <a href={m.url} target="_blank" rel="noreferrer">
                  Preuzmi model ↗
                </a>
              </article>
            ))}
          <p className="muted">Preuzeti model otvorite gumbom „Otvori model”.</p>
        </section>
      )}
    </>
  );
}
