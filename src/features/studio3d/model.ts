import {
  Box3,
  BufferGeometry,
  Group,
  LoadingManager,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export async function loadModel(file: File): Promise<Object3D> {
  if (file.size > 50 * 1024 * 1024) throw new Error('Model smije imati najviše 50 MB.');
  const extension = file.name.split('.').pop()?.toLowerCase();
  const manager = new LoadingManager();
  manager.setURLModifier((url) => {
    if (!url.startsWith('data:') && !url.startsWith('blob:'))
      throw new Error(
        'Model mora sadržavati sve resurse. Koristite samostalni GLB ili ugrađeni GLTF.',
      );
    return url;
  });
  let model: Object3D;
  const buffer = await file.arrayBuffer();
  if (extension === 'stl' || extension === 'ply') {
    const geometry: BufferGeometry =
      extension === 'stl' ? new STLLoader().parse(buffer) : new PLYLoader().parse(buffer);
    geometry.computeVertexNormals();
    model = new Mesh(geometry, new MeshStandardMaterial({ roughness: 0.8 }));
  } else if (extension === 'obj')
    model = new OBJLoader(manager).parse(new TextDecoder().decode(buffer));
  else if (extension === 'glb' || extension === 'gltf') {
    const gltf = await new GLTFLoader(manager).parseAsync(
      extension === 'gltf' ? new TextDecoder().decode(buffer) : buffer,
      '',
    );
    model = gltf.scene;
  } else throw new Error('Podržani formati: STL, OBJ, PLY, GLTF i GLB.');
  const box = new Box3().setFromObject(model),
    size = box.getSize(new Vector3());
  if (!Number.isFinite(size.length()) || size.length() === 0) {
    disposeModel(model);
    throw new Error('Model nema valjanu geometriju.');
  }
  const group = new Group();
  group.add(model);
  return group;
}
export function modelStats(model: Object3D) {
  const size = new Box3().setFromObject(model).getSize(new Vector3());
  let vertices = 0,
    triangles = 0;
  model.traverse((o) => {
    if (o instanceof Mesh) {
      vertices += o.geometry.attributes.position?.count || 0;
      triangles += (o.geometry.index?.count || o.geometry.attributes.position?.count || 0) / 3;
    }
  });
  return { size, vertices, triangles: Math.floor(triangles) };
}
export function disposeModel(model: Object3D) {
  model.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of materials) {
        if ('map' in m && m.map && typeof m.map === 'object' && 'dispose' in m.map)
          (m.map as { dispose: () => void }).dispose();
        m.dispose();
      }
    }
  });
}
