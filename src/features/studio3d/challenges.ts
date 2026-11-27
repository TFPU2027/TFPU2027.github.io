import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
export type Vector = [number, number, number];
export type Shape = 'box' | 'sphere' | 'cylinder';
export type Item = {
  id: string;
  shape: Shape;
  name: string;
  position: Vector;
  rotation: Vector;
  scale: Vector;
  color: string;
};
export type Challenge = { id: string; title: string; instruction: string; items: Item[] };
const part = (id: string, shape: Shape, name: string, position: Vector, scale: Vector): Item => ({
  id,
  shape,
  name,
  position,
  scale,
  rotation: [0, 0, 0],
  color: '#a8b89b',
});
export const challenges: Challenge[] = [
  {
    id: 'bridge',
    title: 'Mali most',
    instruction: 'Složi dva stupa i vodoravnu gredu od tri kocke.',
    items: [
      part('left', 'box', 'Lijevi stup', [-1.5, 1, 0], [1, 2, 1]),
      part('right', 'box', 'Desni stup', [1.5, 1, 0], [1, 2, 1]),
      part('beam', 'box', 'Greda', [0, 2.25, 0], [4, 0.5, 1]),
    ],
  },
  {
    id: 'snowman',
    title: 'Snjegović',
    instruction: 'Složi tri kugle, od najveće na dnu do najmanje na vrhu.',
    items: [
      part('bottom', 'sphere', 'Donja kugla', [0, 1, 0], [2, 2, 2]),
      part('middle', 'sphere', 'Srednja kugla', [0, 2.5, 0], [1.5, 1.5, 1.5]),
      part('top', 'sphere', 'Gornja kugla', [0, 3.5, 0], [1, 1, 1]),
    ],
  },
  {
    id: 'stand',
    title: 'Postolje s kuglom',
    instruction: 'Na široki cilindar postavi uski stup i kuglu na vrh.',
    items: [
      part('base', 'cylinder', 'Baza', [0, 0.25, 0], [3, 0.5, 3]),
      part('column', 'cylinder', 'Stup', [0, 1.5, 0], [0.6, 2, 0.6]),
      part('ball', 'sphere', 'Kugla', [0, 3, 0], [1, 1, 1]),
    ],
  },
];

// Deterministic volume sampling: compare the union of solids, not names, colors or object order.
// Local primitive bounds are [-.5, .5]. Extra overlapping copies do not inflate the score.
function inside(shape: Shape, x: number, y: number, z: number) {
  if (shape === 'sphere') return x * x + y * y + z * z <= 0.250000001;
  if (shape === 'cylinder') return Math.abs(y) <= 0.500000001 && x * x + z * z <= 0.250000001;
  return Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= 0.500000001;
}
function halton(index: number, base: number) {
  let result = 0,
    fraction = 1;
  while (index > 0) {
    fraction /= base;
    result += fraction * (index % base);
    index = Math.floor(index / base);
  }
  return result;
}
const samples = new Map<Shape, Vector[]>();
function points(shape: Shape) {
  if (!samples.has(shape)) {
    const list: Vector[] = [];
    for (let n = 1; list.length < 2048; n++) {
      const point: Vector = [halton(n, 2) - 0.5, halton(n, 3) - 0.5, halton(n, 5) - 0.5];
      if (inside(shape, ...point)) list.push(point);
    }
    samples.set(shape, list);
  }
  return samples.get(shape)!;
}
function prepare(items: Item[]) {
  return items.map((item) => {
    const matrix = new Matrix4().compose(
      new Vector3(...item.position),
      new Quaternion().setFromEuler(new Euler(...item.rotation)),
      new Vector3(...item.scale),
    );
    const inverse = matrix.clone().invert().elements;
    const volume =
      item.scale.reduce((a, b) => a * b, 1) *
      (item.shape === 'sphere' ? Math.PI / 6 : item.shape === 'cylinder' ? Math.PI / 4 : 1);
    return {
      item,
      matrix,
      volume,
      contains: (p: Vector3) =>
        inside(
          item.shape,
          inverse[0] * p.x + inverse[4] * p.y + inverse[8] * p.z + inverse[12],
          inverse[1] * p.x + inverse[5] * p.y + inverse[9] * p.z + inverse[13],
          inverse[2] * p.x + inverse[6] * p.y + inverse[10] * p.z + inverse[14],
        ),
    };
  });
}
function coverage(own: ReturnType<typeof prepare>, other: ReturnType<typeof prepare>) {
  let volume = 0,
    intersection = 0;
  const world = new Vector3();
  for (const part of own) {
    const cloud = points(part.item.shape);
    for (const local of cloud) {
      world.set(...local).applyMatrix4(part.matrix);
      const overlaps = own.reduce((sum, p) => sum + Number(p.contains(world)), 0);
      const weight = part.volume / cloud.length / Math.max(1, overlaps);
      volume += weight;
      if (other.some((p) => p.contains(world))) intersection += weight;
    }
  }
  return { volume, intersection };
}
export function compareModels(actual: Item[], target: Item[]) {
  if (!actual.length || !target.length)
    return { score: 0, covered: 0, extra: actual.length ? 100 : 0 };
  const a = prepare(actual),
    t = prepare(target);
  const reference = coverage(t, a),
    submitted = coverage(a, t);
  const overlap = Math.min(
    reference.volume,
    submitted.volume,
    (reference.intersection + submitted.intersection) / 2,
  );
  const percentage = (value: number) => Math.round(Math.max(0, Math.min(100, value * 100)));
  return {
    score: percentage(overlap / (reference.volume + submitted.volume - overlap)),
    covered: percentage(reference.intersection / reference.volume),
    extra: percentage(1 - submitted.intersection / submitted.volume),
  };
}
