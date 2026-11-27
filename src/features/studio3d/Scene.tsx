import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bounds, Center, ContactShadows, OrbitControls, Grid } from '@react-three/drei';
import { Mesh, MeshStandardMaterial, type Object3D } from 'three';
function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}
function Model({
  object,
  color,
  wireframe,
}: {
  object: Object3D;
  color: string;
  wireframe: boolean;
}) {
  useEffect(() => {
    const original = new Map<Mesh, Mesh['material']>();
    const material = new MeshStandardMaterial({
      color,
      wireframe,
      roughness: 0.75,
      metalness: 0.05,
    });
    object.traverse((o) => {
      if (o instanceof Mesh) {
        original.set(o, o.material);
        o.material = material;
      }
    });
    return () => {
      original.forEach((m, o) => (o.material = m));
      material.dispose();
    };
  }, [object, color, wireframe]);
  return <primitive object={object} />;
}
export default function Scene({
  decorative = false,
  object,
  color = '#A8B89B',
  wireframe = false,
  grid = false,
  axes = false,
  reset = 0,
  orthographic = false,
}: {
  decorative?: boolean;
  object?: Object3D | null;
  color?: string;
  wireframe?: boolean;
  grid?: boolean;
  axes?: boolean;
  reset?: number;
  orthographic?: boolean;
}) {
  const [supported] = useState(supportsWebGL);
  if (!supported)
    return (
      <div className="webgl-fallback">
        <span aria-hidden="true">◇</span>
        <p>
          {decorative
            ? 'Oblikujte svoje ideje.'
            : 'WebGL nije dostupan. Pokušajte preglednik s uključenim hardverskim ubrzanjem.'}
        </p>
      </div>
    );
  return (
    <Canvas
      key={orthographic ? 'ortho' : 'perspective'}
      orthographic={orthographic}
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ position: [5, 4, 6], fov: 42, ...(orthographic ? { zoom: 65 } : {}) }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={1.6} />
      <directionalLight position={[4, 8, 5]} intensity={3} />
      <directionalLight position={[-4, 2, -3]} intensity={1} />
      <Bounds key={reset} fit clip observe margin={1.35}>
        <Center>
          {object ? (
            <Model object={object} color={color} wireframe={wireframe} />
          ) : (
            <group rotation={[0.3, 0, -0.2]}>
              <mesh>
                <torusKnotGeometry args={[1, 0.34, 160, 24, 2, 3]} />
                <meshStandardMaterial color={color} roughness={0.8} wireframe={wireframe} />
              </mesh>
            </group>
          )}
        </Center>
      </Bounds>
      {grid && (
        <Grid
          position={[0, -1.6, 0]}
          args={[20, 20]}
          cellColor="#85705B"
          sectionColor="#657B59"
          fadeDistance={30}
        />
      )}{' '}
      {axes && <axesHelper args={[3]} />}{' '}
      {decorative && (
        <ContactShadows
          position={[0, -1.7, 0]}
          opacity={0.25}
          scale={9}
          blur={2.8}
          far={4}
          frames={1}
        />
      )}
      <OrbitControls
        makeDefault
        enablePan={!decorative}
        enableZoom={!decorative}
        minDistance={0.1}
        maxDistance={10000}
      />
    </Canvas>
  );
}
