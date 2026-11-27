import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls, TransformControls } from '@react-three/drei';
import { Mesh } from 'three';
import { Button } from '../../components/ui/button';
import { ErrorBoundary } from '../../components/Feedback';

import { compareModels, type Item, type Shape, type Vector, type Challenge } from './challenges';
import { ReferenceShape } from './ReferencePreview';
type Mode = 'translate' | 'rotate' | 'scale';
const names: Record<Shape, string> = { box: 'Kocka', sphere: 'Kugla', cylinder: 'Cilindar' };
const initial = (): Item[] => [
  {
    id: 'initial',
    shape: 'box',
    name: 'Kocka 1',
    position: [0, 0.5, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    color: '#a8b89b',
  },
];
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
function ShapeObject({
  item,
  selected,
  mode,
  select,
  change,
}: {
  item: Item;
  selected: boolean;
  mode: Mode;
  select: () => void;
  change: (patch: Partial<Item>) => void;
}) {
  const mesh = useRef<Mesh>(null);
  const shape = (
    <mesh
      ref={mesh}
      position={item.position}
      rotation={item.rotation}
      scale={item.scale}
      onClick={(e) => {
        e.stopPropagation();
        select();
      }}
    >
      {item.shape === 'box' ? (
        <boxGeometry />
      ) : item.shape === 'sphere' ? (
        <sphereGeometry args={[0.5, 32, 24]} />
      ) : (
        <cylinderGeometry args={[0.5, 0.5, 1, 32]} />
      )}
      <meshStandardMaterial
        color={item.color}
        roughness={0.65}
        emissive={selected ? item.color : '#000000'}
        emissiveIntensity={selected ? 0.12 : 0}
      />
    </mesh>
  );
  return (
    <>
      {shape}
      {selected && (
        <TransformControls
          object={mesh as React.RefObject<Mesh>}
          mode={mode}
          size={0.8}
          onMouseUp={() => {
            const m = mesh.current;
            if (!m) return;
            const position = m.position.toArray().map((v) => clamp(v, -100, 100)) as Vector;
            const scale = m.scale.toArray().map((v) => clamp(v, 0.1, 20)) as Vector;
            const rotation: Vector = [m.rotation.x, m.rotation.y, m.rotation.z];
            m.position.fromArray(position);
            m.scale.fromArray(scale);
            change({ position, rotation, scale });
          }}
        />
      )}
    </>
  );
}
function CoordinateInput({
  label,
  value,
  step,
  min,
  max,
  commit,
}: {
  label: string;
  value: number;
  step: number;
  min: number;
  max: number;
  commit: (value: number) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const rounded = Number(value.toFixed(2));
  useEffect(() => {
    if (ref.current) ref.current.value = String(rounded);
  }, [rounded]);
  return (
    <input
      ref={ref}
      aria-label={label}
      type="number"
      step={step}
      min={min}
      max={max}
      defaultValue={rounded}
      onBlur={(e) => {
        if (e.target.value !== '' && e.target.checkValidity()) commit(Number(e.target.value));
        else e.target.value = String(rounded);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
    />
  );
}
export default function Exercise({
  active,
  challenge,
  preview,
}: {
  active: boolean;
  challenge?: Challenge;
  preview: () => void;
}) {
  const [outline, setOutline] = useState(false);
  const [result, setResult] = useState<{
    items: Item[];
    challengeId: string;
    score: number;
    covered: number;
    extra: number;
  } | null>(null);
  const [items, setItems] = useState<Item[]>(initial);
  const [selectedId, select] = useState<string | null>('initial');
  const [mode, setMode] = useState<Mode>('translate');
  const [view, setView] = useState(0);
  const counter = useRef(1);
  const [webgl] = useState(() => {
    try {
      return !!document.createElement('canvas').getContext('webgl2');
    } catch {
      return false;
    }
  });
  const currentResult =
    result && result.items === items && result.challengeId === challenge?.id ? result : null;
  const selected = items.find((i) => i.id === selectedId);
  function change(id: string, patch: Partial<Item>) {
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }
  function add(shape: Shape) {
    const id = crypto.randomUUID();
    const n = ++counter.current;
    setItems((list) => [
      ...list,
      {
        id,
        shape,
        name: `${names[shape]} ${n}`,
        position: [((n - 1) % 5) * 1.5, 0.5, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        color: '#a8b89b',
      },
    ]);
    select(id);
  }
  return (
    <div className="studio exercise">
      {challenge && (
        <section className="challenge-check" aria-label="Provjera vježbe">
          <div className="challenge-actions">
            <strong>{challenge.title}</strong>
            <Button variant="outline" onClick={preview}>
              Pogledaj predložak
            </Button>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={outline}
                onChange={(e) => setOutline(e.target.checked)}
              />
              Obris predloška
            </label>
            <Button
              onClick={() =>
                setResult({
                  ...compareModels(items, challenge.items),
                  items,
                  challengeId: challenge.id,
                })
              }
            >
              Provjeri sličnost
            </Button>
          </div>
          {currentResult ? (
            <div className="challenge-result" role="status">
              <strong className="challenge-score">≈ {currentResult.score}% sličnosti</strong>
              <progress aria-label="Sličnost s predloškom" value={currentResult.score} max={100} />
              <p>
                {currentResult.score >= 95
                  ? 'Odlično! Model je vrlo blizu predlošku.'
                  : !items.length
                    ? 'Dodaj oblike pa pokušaj ponovno.'
                    : currentResult.extra > 25
                      ? 'Dio tvog modela je izvan predloška. Provjeri položaj i veličinu dijelova.'
                      : 'Još nedostaje dio oblika. Provjeri dimenzije i raspored dijelova.'}
              </p>
              <small>
                Približno preklapanje u prostoru, uključujući veličinu i rotaciju. Boja se ne
                ocjenjuje.
              </small>
            </div>
          ) : result ? (
            <p className="exercise-hint" role="status">
              Model ili zadatak je promijenjen. Provjeri ponovno.
            </p>
          ) : null}
        </section>
      )}
      <div className="studio-toolbar">
        {(Object.keys(names) as Shape[]).map((shape) => (
          <Button
            key={shape}
            variant="outline"
            disabled={items.length >= 30}
            onClick={() => add(shape)}
          >
            + {names[shape]}
          </Button>
        ))}
        <Button
          variant="ghost"
          onClick={() => {
            setItems(initial());
            select('initial');
            setMode('translate');
            counter.current = 1;
            setView((v) => v + 1);
          }}
        >
          Vrati na početak
        </Button>
      </div>
      <div className="exercise-layout">
        <div>
          <div className="studio-toolbar" role="group" aria-label="Alat za oblikovanje">
            {(
              [
                ['translate', 'Pomakni'],
                ['rotate', 'Rotiraj'],
                ['scale', 'Veličina'],
              ] as const
            ).map(([value, label]) => (
              <Button
                key={value}
                variant={mode === value ? 'default' : 'ghost'}
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
              >
                {label}
              </Button>
            ))}
            <Button variant="ghost" onClick={() => setView((v) => v + 1)}>
              Vrati pogled
            </Button>
          </div>
          <div className="viewport exercise-viewport" aria-label="3D prostor za vježbu">
            {!active ? null : webgl ? (
              <ErrorBoundary>
                <Canvas
                  key={view}
                  frameloop="demand"
                  dpr={[1, 1.5]}
                  camera={{ position: [6, 5, 8], fov: 45 }}
                >
                  <ambientLight intensity={1.5} />
                  <directionalLight position={[4, 8, 5]} intensity={2.5} />
                  <Grid
                    args={[40, 40]}
                    cellSize={1}
                    cellColor="#85705b"
                    sectionColor="#526a47"
                    sectionSize={5}
                    fadeDistance={45}
                  />
                  <axesHelper args={[2]} />
                  {outline &&
                    challenge?.items.map((item) => (
                      <ReferenceShape key={`reference-${item.id}`} item={item} outline />
                    ))}
                  {items.map((item) => (
                    <ShapeObject
                      key={item.id}
                      item={item}
                      selected={selectedId === item.id}
                      mode={mode}
                      select={() => select(item.id)}
                      change={(patch) => change(item.id, patch)}
                    />
                  ))}
                  <OrbitControls
                    makeDefault
                    minDistance={1}
                    maxDistance={150}
                    target={[1, 0.5, 0]}
                  />
                </Canvas>
              </ErrorBoundary>
            ) : (
              <p className="notice">Za 3D vježbu uključite hardversko ubrzanje u pregledniku.</p>
            )}
          </div>
          <p className="exercise-hint">
            Odaberi oblik pa povuci obojenu os. Prazan prostor povuci za pogled, kotačić za zum.
          </p>
        </div>
        <aside className="exercise-inspector" aria-label="Svojstva oblika">
          <label>
            Objekt
            <select value={selectedId || ''} onChange={(e) => select(e.target.value || null)}>
              <option value="">Odaberi objekt</option>
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          </label>
          {selected ? (
            <>
              {(['position', 'rotation', 'scale'] as const).map((property) => (
                <fieldset key={property}>
                  <legend>
                    {
                      { position: 'Položaj', rotation: 'Rotacija (°)', scale: 'Veličina (×)' }[
                        property
                      ]
                    }
                  </legend>
                  <div className="exercise-coordinates">
                    {['X', 'Y', 'Z'].map((axis, index) => (
                      <label key={axis}>
                        {axis}
                        <CoordinateInput
                          label={`${{ position: 'Položaj', rotation: 'Rotacija', scale: 'Veličina' }[property]} ${axis}`}
                          value={
                            property === 'rotation'
                              ? (selected.rotation[index] * 180) / Math.PI
                              : selected[property][index]
                          }
                          step={property === 'rotation' ? 5 : property === 'position' ? 0.05 : 0.1}
                          min={property === 'scale' ? 0.1 : property === 'position' ? -100 : -360}
                          max={property === 'scale' ? 20 : property === 'position' ? 100 : 360}
                          commit={(value) => {
                            const vector = [...selected[property]] as Vector;
                            vector[index] = value * (property === 'rotation' ? Math.PI / 180 : 1);
                            change(selected.id, { [property]: vector });
                          }}
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              <label className="exercise-color">
                Boja oblika
                <input
                  type="color"
                  value={selected.color}
                  onChange={(e) => change(selected.id, { color: e.target.value })}
                />
              </label>
              <Button
                variant="outline"
                onClick={() => {
                  setItems((list) => list.filter((i) => i.id !== selected.id));
                  select(items.find((i) => i.id !== selected.id)?.id || null);
                }}
              >
                Izbriši objekt
              </Button>
            </>
          ) : (
            <p className="muted">Dodaj oblik za početak vježbe.</p>
          )}
          <small className="muted">
            Vježba ostaje otvorena dok si na ovoj stranici. Ne sprema se u bazu.
          </small>
        </aside>
      </div>
    </div>
  );
}
