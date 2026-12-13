import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetECS, spawn } from '../../helpers/ecs';
import { ECS } from '@/engine/ECS';
import { System } from '@/engine/System';
import { Entity } from '@/engine/Entity';
import { Component } from '@/engine/Component';
import Transform from '@/engine/components/Transform';
import Name from '@/engine/components/Name';
import RBody from '@/engine/components/RigidBody';
import { Camera } from '@/engine/components/Camera';
import UpdateData from '@/types/UpdateData';
import StartData from '@/types/StartData';

// Minimal concrete System used to observe what the ECS passes to systems.
class SpySystem extends System {
  updates: Entity[][] = [];
  started = 0;
  update(entities: Entity[]) {
    this.updates.push([...entities]);
  }
  start() {
    this.started++;
  }
}

const updateData = {} as UpdateData;
const startData = {} as StartData;

describe('ECS', () => {
  let ecs: ECS;
  let em: ECS['entityManager'];

  beforeEach(() => {
    ({ ecs, em } = resetECS());
  });

  it('is a singleton', () => {
    expect(ECS.instance).toBe(ECS.instance);
  });

  describe('query', () => {
    it('returns only entities that have all requested components', () => {
      const withBoth = spawn([0, 0, 0], 'both');
      spawn(); // Transform only
      const nameOnly = em.createEntity();
      em.addComponent(new Name('n'), nameOnly);

      const result = ecs.query([
        Transform as unknown as Component,
        Name as unknown as Component,
      ]);

      expect(result).toEqual([withBoth]);
    });

    it('supports user-defined components referenced by string name', () => {
      const e = em.createEntity();
      em.addComponent({ name: 'Score', value: 0 } as unknown as Component, e);
      em.createEntity();

      expect(ecs.query(['Score'])).toEqual([e]);
    });

    it('an empty query matches every entity', () => {
      const a = em.createEntity();
      const b = em.createEntity();
      expect(ecs.query([])).toEqual([a, b]);
    });

    it('BUG: querying by a class whose JS name differs from its component name throws', () => {
      // hasAll() looks the class up by `component.name`, which for a class is the
      // *JavaScript class name* ("RBody"), not the component name ("RigidBody").
      // mapNameToClass["RBody"] is undefined and `new undefined()` throws.
      // Affected: RBody (RigidBody), cAudio (Audio), cPositionalAudio (PositionalAudio).
      const e = em.createEntity();
      em.addComponent(new RBody(), e);

      expect(() => ecs.query([RBody as unknown as Component])).toThrow(
        TypeError,
      );
      // Workaround that works today: reference the component by string
      expect(ecs.query(['RigidBody'])).toEqual([e]);
    });
  });

  describe('systems', () => {
    it('update() runs every registered system with its matching entities', () => {
      const moving = spawn();
      em.createEntity(); // not matching
      const transforms = new SpySystem(Transform);
      const all = new SpySystem();
      ecs.registerSystem(transforms);
      ecs.registerSystem(all);

      ecs.update(updateData);

      expect(transforms.updates).toEqual([[moving]]);
      expect(all.updates[0]).toHaveLength(2);
    });

    it('systems run in registration order', () => {
      const order: string[] = [];
      class Named extends System {
        constructor(private id: string) {
          super();
        }
        update() {
          order.push(this.id);
        }
        start() {}
      }
      ecs.registerSystem(new Named('physics'));
      ecs.registerSystem(new Named('render'));
      ecs.update(updateData);

      expect(order).toEqual(['physics', 'render']);
    });

    it('start() calls start on every system exactly once', () => {
      const a = new SpySystem();
      const b = new SpySystem();
      ecs.registerSystem(a);
      ecs.registerSystem(b);
      ecs.start(startData);

      expect([a.started, b.started]).toEqual([1, 1]);
    });

    it('clearSystems() removes all systems', () => {
      const s = new SpySystem();
      ecs.registerSystem(s);
      ecs.clearSystems();
      ecs.update(updateData);
      expect(s.updates).toHaveLength(0);
    });

    it('entities queued in toDestroy are removed after systems run (deferred destruction)', () => {
      const doomed = spawn();
      const seenBySystem = vi.fn();
      class Killer extends System {
        update(entities: Entity[]) {
          seenBySystem(entities.includes(doomed));
          em.toDestroy.push(doomed);
        }
        start() {}
      }
      ecs.registerSystem(new Killer());

      ecs.update(updateData);

      // entity still existed while the system was iterating
      expect(seenBySystem).toHaveBeenCalledWith(true);
      // ...and is gone after the frame
      expect(em.getEntities()).not.toContain(doomed);
      expect(em.toDestroy).toEqual([]);
    });
  });

  describe('clone', () => {
    it('creates a new entity with a deep copy of all components', () => {
      const src = spawn([1, 2, 3], 'orig');
      const copy = ecs.clone(src);

      expect(copy).not.toBe(src);
      expect(em.getComponent(Transform, copy)?.position).toEqual([1, 2, 3]);

      // Deep copy: mutating the clone does not affect the source
      em.getComponent(Transform, copy)!.position[0] = 100;
      em.getComponent(Name, copy)!.displayName = 'changed';
      expect(em.getComponent(Transform, src)?.position[0]).toBe(1);
      expect(em.getComponent(Name, src)?.displayName).toBe('orig');
    });
  });

  describe('dirty flag', () => {
    it('editing entity data in the editor marks the scene as dirty', async () => {
      const e = spawn();
      await Promise.resolve(); // valtio notifies subscribers asynchronously
      em.getScene().dirty = false;

      em.getComponent(Transform, e)!.position = [5, 5, 5];

      await vi.waitFor(() => expect(em.getScene().dirty).toBe(true));
    });

    it('changes made while the game is running do not mark the scene dirty', async () => {
      const e = spawn();
      await Promise.resolve();
      em.getScene().dirty = false;
      ecs.isRunning = true;

      em.getComponent(Transform, e)!.position = [5, 5, 5];
      await new Promise((r) => setTimeout(r, 0));

      expect(em.getScene().dirty).toBe(false);
    });
  });

  describe('ensureCamera', () => {
    it('does nothing if the scene already has a camera', () => {
      const cam = em.createEntity();
      em.addComponent(new Camera(), cam);
      ecs.ensureCamera();
      expect(em.getEntities()).toEqual([cam]);
    });

    // The lookup uses mapNameToClass['camera'] (lowercase) while the Camera
    // component registers itself as 'Camera'. As a result the function always
    // returns early and never creates a camera. Marked with `it.fails` so the
    // suite stays green; once the key is fixed this test will start passing
    // and Vitest will report it, reminding to change `it.fails` to `it`.
    it.fails('BUG: creates a default camera when the scene has none', () => {
      ecs.ensureCamera();
      const cameras = em.getEntities().filter((e) => em.has(Camera, e));
      expect(cameras).toHaveLength(1);
    });
  });
});
