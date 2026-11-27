import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import type { Challenge, Item } from './challenges';
import { ErrorBoundary } from '../../components/Feedback';
export function ReferenceShape({ item, outline = false }: { item: Item; outline?: boolean }) {
  return (
    <mesh
      position={item.position}
      rotation={item.rotation}
      scale={item.scale}
      raycast={outline ? () => {} : undefined}
    >
      {item.shape === 'box' ? (
        <boxGeometry />
      ) : item.shape === 'sphere' ? (
        <sphereGeometry args={[0.5, 32, 24]} />
      ) : (
        <cylinderGeometry args={[0.5, 0.5, 1, 32]} />
      )}
      {outline ? (
        <meshBasicMaterial
          color="#c58a48"
          wireframe
          transparent
          opacity={0.32}
          depthWrite={false}
        />
      ) : (
        <meshStandardMaterial color={item.color} roughness={0.65} />
      )}
    </mesh>
  );
}
export default function ReferencePreview({
  challenge,
  start,
}: {
  challenge: Challenge;
  start: () => void;
}) {
  const [webgl] = useState(() => {
    try {
      return !!document.createElement('canvas').getContext('webgl2');
    } catch {
      return false;
    }
  });
  return (
    <section className="studio challenge-preview">
      <div className="studio-toolbar">
        <strong>{challenge.title}</strong>
        <button className="button primary" onClick={start}>
          Započni slagati
        </button>
      </div>
      <div className="viewport" aria-label="Predložak za vježbu">
        {webgl ? (
          <ErrorBoundary>
            <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ position: [6, 5, 8], fov: 45 }}>
              <ambientLight intensity={1.5} />
              <directionalLight position={[4, 8, 5]} intensity={2.5} />
              <Grid
                args={[40, 40]}
                cellSize={1}
                sectionSize={5}
                cellColor="#85705b"
                sectionColor="#526a47"
                fadeDistance={45}
              />
              <axesHelper args={[2]} />
              {challenge.items.map((item) => (
                <ReferenceShape key={item.id} item={item} />
              ))}
              <OrbitControls makeDefault target={[0, 1.5, 0]} minDistance={2} maxDistance={30} />
            </Canvas>
          </ErrorBoundary>
        ) : (
          <p className="notice">Uključite hardversko ubrzanje za pregled predloška.</p>
        )}
      </div>
      <p className="exercise-hint">{challenge.instruction} Jedno polje mreže = 1 jedinica.</p>
      <details className="challenge-help">
        <summary>Pomoć: dimenzije i položaji</summary>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Dio</th>
                <th>Veličina X / Y / Z</th>
                <th>Položaj X / Y / Z</th>
              </tr>
            </thead>
            <tbody>
              {challenge.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.scale.join(' / ')}</td>
                  <td>{item.position.join(' / ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Svi dijelovi imaju rotaciju 0°. Veličina kugle označava promjer.</p>
      </details>
    </section>
  );
}
