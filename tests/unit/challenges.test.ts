import { describe, expect, it } from 'vitest';
import { challenges, compareModels, type Item } from '../../src/features/studio3d/challenges';
const copy = <T>(items: T): T => structuredClone(items);
describe('practice model similarity', () => {
  const bridge = challenges[0].items;
  it('scores an exact model at 100 regardless of colors, IDs and object order', () => {
    const model = copy(bridge)
      .reverse()
      .map((part, index) => ({ ...part, id: String(index), color: '#ff0000', name: 'Student' }));
    expect(compareModels(model, bridge).score).toBe(100);
  });
  it('handles empty and completely displaced models', () => {
    expect(compareModels([], bridge).score).toBe(0);
    const model = copy(bridge);
    model.forEach((p) => {
      p.position[0] += 20;
    });
    expect(compareModels(model, bridge).score).toBe(0);
  });
  it('rewards getting closer and penalizes missing or extra geometry', () => {
    const near = copy(bridge),
      far = copy(bridge);
    near[0].position[0] += 0.1;
    far[0].position[0] += 1;
    expect(compareModels(near, bridge).score).toBeGreaterThan(compareModels(far, bridge).score);
    expect(compareModels(bridge.slice(0, 2), bridge).score).toBeLessThan(85);
    const extra = copy(bridge[0]);
    extra.id = 'extra';
    extra.position = [10, 1, 0];
    expect(compareModels([...bridge, extra], bridge).score).toBeLessThan(85);
  });
  it('compares solid geometry, including size, rotation and primitive shape', () => {
    const target: Item[] = [{ ...copy(bridge[0]), position: [0, 0, 0], scale: [4, 0.5, 1] }];
    const scaled = copy(target);
    scaled[0].scale = [8, 1, 2];
    expect(compareModels(scaled, target).score).toBeLessThan(20);
    const rotated = copy(target);
    rotated[0].rotation[2] = Math.PI / 2;
    expect(compareModels(rotated, target).score).toBeLessThan(25);
    const sphere = copy(target);
    sphere[0].shape = 'sphere';
    expect(compareModels(sphere, target).score).toBeLessThan(70);
  });
  it('respects rotational symmetry and does not reward duplicate solids', () => {
    const target: Item[] = [{ ...copy(bridge[0]), position: [0, 0, 0], scale: [1, 1, 1] }];
    const rotated = copy(target);
    rotated[0].rotation[1] = Math.PI / 2;
    expect(compareModels(rotated, target).score).toBe(100);
    expect(compareModels([...target, ...copy(target)], target).score).toBe(100);
    const snowman = copy(challenges[1].items);
    snowman.forEach((p) => {
      p.rotation = [0.7, 1.2, 2.3];
    });
    expect(compareModels(snowman, challenges[1].items).score).toBeGreaterThanOrEqual(99);
  });
});
