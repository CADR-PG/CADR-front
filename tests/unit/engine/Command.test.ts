import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetECS, spawn } from '../../helpers/ecs';
import {
  makeAddComponentCommand,
  makeCreateEntityCommand,
  makeDestroyEntityCommand,
  makeDragCommand,
  makeLoadSceneCommand,
  makePasteEntityCommand,
  makePopPointsCommand,
  makePushArrayCommand,
  makePushPointsCommand,
  makeRemoveArrayCommand,
  makeRemoveComponentCommand,
  makeSetCollisionCommand,
  makeSetCommand,
  makeSetDataCommand,
  makeSetParentCommand,
  makeSetPointsCommand,
  makeSetVec3Command,
} from '@/engine/Command';
import { createEntity } from '@/engine/Entity';
import { setParent } from '@/engine/Hierarchy';
import { loadExternalScene } from '@/engine/Scene';
import Transform from '@/engine/components/Transform';
import Name from '@/engine/components/Name';
import Parent from '@/engine/components/Parent';
import Children from '@/engine/components/Children';
import Invisible from '@/engine/components/Invisible';
import { GeometryPointsData } from '@/types/GeometryPointsData';
import { Component } from '@/engine/Component';

// Loading a scene needs the backend; only the returned entity matters here.
vi.mock('@/engine/Scene', () => ({
  loadExternalScene: vi.fn(),
}));

describe('Command factories (undo system)', () => {
  let em: ReturnType<typeof resetECS>['em'];

  beforeEach(() => {
    em = resetECS().em;
  });

  describe('property setters', () => {
    it('makeSetCommand sets a field and restores the previous value on undo', () => {
      const name = new Name('old');
      const cmd = makeSetCommand('new', name, 'displayName');

      cmd.execute();
      expect(name.displayName).toBe('new');
      cmd.undo();
      expect(name.displayName).toBe('old');
    });

    it('makeSetCommand captures the previous value at creation time', () => {
      const name = new Name('A');
      const cmd = makeSetCommand('C', name, 'displayName');
      name.displayName = 'B'; // changed by something else in between
      cmd.execute();
      cmd.undo();
      expect(name.displayName).toBe('A');
    });

    it('makeSetVec3Command changes a single axis only', () => {
      const t = new Transform([1, 2, 3]);
      const cmd = makeSetVec3Command(9, t, 'position', 1);

      cmd.execute();
      expect(t.position).toEqual([1, 9, 3]);
      cmd.undo();
      expect(t.position).toEqual([1, 2, 3]);
    });

    it('makeSetCollisionCommand toggles one bit (XOR) and undo toggles it back', () => {
      const c = { name: 'Collider', collisionGroups: 0b0101 } as Component & {
        collisionGroups: number;
      };
      const cmd = makeSetCollisionCommand(c, 0b0010);

      cmd.execute();
      expect(c.collisionGroups).toBe(0b0111);
      cmd.undo();
      expect(c.collisionGroups).toBe(0b0101);
    });

    it('makeDragCommand: execute is a no-op, undo restores the pre-drag transform', () => {
      const t = new Transform([5, 5, 5], [1, 1, 1], [2, 2, 2]);
      const cmd = makeDragCommand(t, [0, 0, 0], [0, 0, 0], [1, 1, 1]);

      cmd.execute();
      expect(t.position).toEqual([5, 5, 5]);
      cmd.undo();
      expect(t).toMatchObject({
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      });
    });
  });

  describe('geometry points (Lathe/Extrude editors)', () => {
    const pts = (): GeometryPointsData =>
      ({
        points: [
          [0, 0],
          [1, 1],
        ],
      }) as GeometryPointsData;

    it('makeSetPointsCommand edits x or y of one point', () => {
      const g = pts();
      const cmd = makeSetPointsCommand(7, g, 1, 0);
      cmd.execute();
      expect(g.points[1]).toEqual([7, 1]);
      cmd.undo();
      expect(g.points[1]).toEqual([1, 1]);
    });

    it('makePushPointsCommand appends [0,0]; undo removes it', () => {
      const g = pts();
      const cmd = makePushPointsCommand(g);
      cmd.execute();
      expect(g.points).toHaveLength(3);
      cmd.undo();
      expect(g.points).toHaveLength(2);
    });

    it('makePopPointsCommand removes the last point; undo brings back the same point', () => {
      const g = pts();
      const cmd = makePopPointsCommand(g);
      cmd.execute();
      expect(g.points).toEqual([[0, 0]]);
      cmd.undo();
      expect(g.points).toEqual([
        [0, 0],
        [1, 1],
      ]);
    });
  });

  describe('arrays', () => {
    it('makePushArrayCommand / undo removes the pushed value', () => {
      const arr = ['a', 'b'];
      const cmd = makePushArrayCommand('c', arr);
      cmd.execute();
      expect(arr).toEqual(['a', 'b', 'c']);
      cmd.undo();
      expect(arr).toEqual(['a', 'b']);
    });

    it('makeRemoveArrayCommand / undo re-inserts at the original index', () => {
      const arr = ['a', 'b', 'c'];
      const cmd = makeRemoveArrayCommand(1, arr);
      cmd.execute();
      expect(arr).toEqual(['a', 'c']);
      cmd.undo();
      expect(arr).toEqual(['a', 'b', 'c']);
    });
  });

  describe('components', () => {
    it('makeAddComponentCommand adds and undo removes the component', () => {
      const e = em.createEntity();
      const cmd = makeAddComponentCommand(new Invisible(), e);
      cmd.execute();
      expect(em.has(Invisible, e)).toBe(true);
      cmd.undo();
      expect(em.has(Invisible, e)).toBe(false);
    });

    it('makeRemoveComponentCommand removes and undo restores the same data', () => {
      const e = em.createEntity();
      em.addComponent(new Name('keep me'), e);
      const cmd = makeRemoveComponentCommand(Name, e);
      cmd.execute();
      expect(em.has(Name, e)).toBe(false);
      cmd.undo();
      expect(em.getComponent(Name, e)?.displayName).toBe('keep me');
    });

    it('makeSetDataCommand swaps a whole component (e.g. change geometry type)', () => {
      const e = spawn([1, 1, 1]);
      const cmd = makeSetDataCommand(e, Transform, new Transform([2, 2, 2]));
      cmd.execute();
      expect(em.getComponent(Transform, e)?.position).toEqual([2, 2, 2]);
      cmd.undo();
      expect(em.getComponent(Transform, e)?.position).toEqual([1, 1, 1]);
    });

    it('makeSetDataCommand undo removes the component if there was none before', () => {
      const e = em.createEntity();
      const cmd = makeSetDataCommand(e, Name, new Name('new'));
      cmd.execute();
      cmd.undo();
      expect(em.has(Name, e)).toBe(false);
    });
  });

  describe('entities and hierarchy', () => {
    it('makeSetParentCommand reparents and undo restores the old parent', () => {
      const a = spawn();
      const b = spawn();
      const c = spawn();
      setParent(a, c);

      const cmd = makeSetParentCommand(b, c);
      cmd.execute();
      expect(em.getComponent(Parent, c)?.entity).toBe(b);
      cmd.undo();
      expect(em.getComponent(Parent, c)?.entity).toBe(a);
    });

    it('makeSetParentCommand undo detaches when there was no parent', () => {
      const a = spawn();
      const c = spawn();
      const cmd = makeSetParentCommand(a, c);
      cmd.execute();
      cmd.undo();
      expect(em.has(Parent, c)).toBe(false);
    });

    it('makeCreateEntityCommand creates, initializes, parents and focuses the entity', () => {
      const root = createEntity();
      const focused = createEntity();
      const focus = vi.fn();
      const cmd = makeCreateEntityCommand(focused, focus, (e) =>
        em.addComponent(new Name('fresh'), e),
      );

      cmd.execute();
      const created = focus.mock.calls[0][0] as string;
      expect(em.getComponent(Name, created)?.displayName).toBe('fresh');
      expect(em.getComponent(Parent, created)?.entity).toBe(focused);

      cmd.undo();
      expect(em.getEntities()).not.toContain(created);
      expect(focus).toHaveBeenLastCalledWith(null);
      expect(root).toBeDefined();
    });

    it('makeDestroyEntityCommand destroys and undo resurrects with same id, data and parent', () => {
      const root = createEntity();
      const e = createEntity();
      em.addComponent(new Name('victim'), e);
      const focus = vi.fn();
      const cmd = makeDestroyEntityCommand(e, focus);

      cmd.execute();
      expect(em.getEntities()).not.toContain(e);
      expect(focus).toHaveBeenCalledWith(null);

      cmd.undo();
      expect(em.getComponent(Name, e)?.displayName).toBe('victim');
      expect(em.getComponent(Parent, e)?.entity).toBe(root);
      expect(em.getComponent(Children, root)?.children).toContain(e);
      expect(focus).toHaveBeenLastCalledWith(e);
    });

    it('makePasteEntityCommand clones the source and undo destroys the clone', () => {
      const root = createEntity();
      const src = createEntity();
      em.addComponent(new Name('src'), src);
      const focus = vi.fn();
      const cmd = makePasteEntityCommand(src, root, focus);

      cmd.execute();
      const pasted = focus.mock.calls[0][0] as string;
      expect(pasted).not.toBe(src);
      expect(em.getComponent(Name, pasted)?.displayName).toBe('src');

      cmd.undo();
      expect(em.getEntities()).not.toContain(pasted);
      expect(em.getEntities()).toContain(src);
    });

    it('makeLoadSceneCommand: undo destroys the entity returned by the scene loader', async () => {
      const nestedRoot = em.createEntity();
      vi.mocked(loadExternalScene).mockResolvedValue(nestedRoot);

      const cmd = await makeLoadSceneCommand('project', {
        id: 'f',
        name: 'Level',
      } as never);
      cmd.execute();
      expect(em.getEntities()).toContain(nestedRoot);
      cmd.undo();
      expect(em.getEntities()).not.toContain(nestedRoot);
    });
  });
});
