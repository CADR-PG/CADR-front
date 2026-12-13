import { beforeEach, describe, expect, it } from 'vitest';
import { Matrix4 } from 'three';
import { expectVec3Close, resetECS, spawn } from '../../helpers/ecs';
import {
  applyMatrix,
  cloneEntityTree,
  flattenHierarchy,
  getNestedParent,
  getWorldMatrix,
  getWorldTransform,
  getWorldTransformOmitRoot,
  isInRigidBody,
  isInvisible,
  isNestedScene,
  setParent,
  toMatrix,
} from '@/engine/Hierarchy';
import Transform from '@/engine/components/Transform';
import Parent from '@/engine/components/Parent';
import Children from '@/engine/components/Children';
import Name from '@/engine/components/Name';
import Invisible from '@/engine/components/Invisible';
import NestedScene from '@/engine/components/NestedScene';
import RBody from '@/engine/components/RigidBody';

describe('Hierarchy', () => {
  let em: ReturnType<typeof resetECS>['em'];

  beforeEach(() => {
    em = resetECS().em;
  });

  const parentOf = (e: string) => em.getComponent(Parent, e)?.entity ?? null;
  const childrenOf = (e: string) =>
    em.getComponent(Children, e)?.children ?? [];
  const posOf = (e: string) => [...em.getComponent(Transform, e)!.position];

  describe('toMatrix / applyMatrix', () => {
    it('are inverse operations (round trip preserves position, rotation, scale)', () => {
      const t = new Transform([1, -2, 3], [0.3, 0.7, -0.2], [2, 0.5, 1.5]);
      const back = new Transform();
      applyMatrix(back, toMatrix(t));

      expectVec3Close(back.position, t.position);
      expectVec3Close(back.rotation, t.rotation);
      expectVec3Close(back.scale, t.scale);
    });

    it('identity Transform gives identity matrix', () => {
      expect(toMatrix(new Transform()).equals(new Matrix4())).toBe(true);
    });
  });

  describe('setParent', () => {
    it('links Parent and Children components in both directions', () => {
      const p = spawn();
      const c = spawn();
      setParent(p, c);

      expect(parentOf(c)).toBe(p);
      expect(childrenOf(p)).toEqual([c]);
    });

    it('preserves the world position: local transform is recomputed relative to the parent', () => {
      const p = spawn([10, 0, 0]);
      const c = spawn([12, 3, 0]);
      setParent(p, c);

      expectVec3Close(posOf(c), [2, 3, 0]);
      expectVec3Close(getWorldTransform(c).position, [12, 3, 0]);
    });

    it('preserves world position under a rotated and scaled parent', () => {
      const p = spawn([0, 0, 0], undefined, [0, Math.PI / 2, 0], [2, 2, 2]);
      const c = spawn([4, 0, 0]);
      setParent(p, c);

      expectVec3Close(getWorldTransform(c).position, [4, 0, 0]);
      // local scale must compensate the parent's scale
      expectVec3Close(em.getComponent(Transform, c)!.scale, [0.5, 0.5, 0.5]);
    });

    it('moves a child from the old parent to the new one', () => {
      const a = spawn();
      const b = spawn();
      const c = spawn();
      setParent(a, c);
      setParent(b, c);

      expect(childrenOf(a)).toEqual([]);
      expect(childrenOf(b)).toEqual([c]);
      expect(parentOf(c)).toBe(b);
    });

    it('setParent(null) detaches and restores world coordinates as local', () => {
      const p = spawn([5, 5, 5]);
      const c = spawn([6, 5, 5]);
      setParent(p, c);
      setParent(null, c);

      expect(em.has(Parent, c)).toBe(false);
      expect(childrenOf(p)).toEqual([]);
      expectVec3Close(posOf(c), [6, 5, 5]);
    });

    it('ignores parenting an entity to itself', () => {
      const a = spawn();
      setParent(a, a);
      expect(em.has(Parent, a)).toBe(false);
    });

    it('prevents cycles: an ancestor cannot become a child of its descendant', () => {
      const root = spawn();
      const mid = spawn();
      const leaf = spawn();
      setParent(root, mid);
      setParent(mid, leaf);

      setParent(leaf, root); // would create root -> mid -> leaf -> root

      expect(em.has(Parent, root)).toBe(false);
      expect(childrenOf(leaf)).toEqual([]);
    });
  });

  describe('world transforms', () => {
    it('getWorldMatrix composes transforms along the whole chain', () => {
      const a = spawn([1, 0, 0]);
      const b = spawn([1, 1, 0]);
      const c = spawn([1, 1, 1]);
      setParent(a, b);
      setParent(b, c);
      // Move the root – descendants follow
      em.getComponent(Transform, a)!.position = [11, 0, 0];

      const world = new Transform();
      applyMatrix(world, getWorldMatrix(c));
      expectVec3Close(world.position, [11, 1, 1]);
    });

    it('getWorldTransformOmitRoot ignores the transform of the top-most entity', () => {
      const root = spawn([100, 0, 0]);
      const child = spawn([101, 0, 0]);
      setParent(root, child); // local child pos = [1,0,0]

      expectVec3Close(getWorldTransformOmitRoot(child).position, [1, 0, 0]);
      expectVec3Close(getWorldTransform(child).position, [101, 0, 0]);
    });
  });

  describe('tree queries', () => {
    it('flattenHierarchy lists all descendants depth-first', () => {
      const r = spawn();
      const a = spawn();
      const a1 = spawn();
      const b = spawn();
      setParent(r, a);
      setParent(a, a1);
      setParent(r, b);

      expect(flattenHierarchy(r)).toEqual([a, a1, b]);
      expect(flattenHierarchy(a1)).toEqual([]);
    });

    it('isInvisible is inherited from any ancestor', () => {
      const r = spawn();
      const a = spawn();
      const b = spawn();
      setParent(r, a);
      setParent(a, b);

      expect(isInvisible(b)).toBe(false);
      em.addComponent(new Invisible(), r);
      expect(isInvisible(b)).toBe(true);
    });

    it('isInRigidBody checks ancestors only, not the entity itself', () => {
      const body = spawn();
      const collider = spawn();
      setParent(body, collider);
      em.addComponent(new RBody(), body);

      expect(isInRigidBody(collider)).toBe(true);
      expect(isInRigidBody(body)).toBe(false);
    });

    it('isNestedScene / getNestedParent find the closest NestedScene ancestor', () => {
      const scene = spawn();
      const nested = spawn();
      const inner = spawn();
      const deep = spawn();
      setParent(scene, nested);
      setParent(nested, inner);
      setParent(inner, deep);
      em.addComponent(new NestedScene('file-1'), nested);

      expect(isNestedScene(deep)).toBe(true);
      expect(getNestedParent(deep)).toBe(nested);
      expect(isNestedScene(nested)).toBe(false);
      expect(getNestedParent(scene)).toBeNull();
    });
  });

  describe('cloneEntityTree', () => {
    it('deep-clones the whole subtree under a new parent', () => {
      const target = spawn([0, 10, 0], 'target');
      const src = spawn([1, 0, 0], 'src');
      const child = spawn([2, 0, 0], 'child');
      setParent(src, child);

      const copy = cloneEntityTree(src, target);

      expect(copy).not.toBe(src);
      expect(parentOf(copy)).toBe(target);
      expect(em.getComponent(Name, copy)?.displayName).toBe('src');
      const [childCopy] = childrenOf(copy);
      expect(childCopy).toBeDefined();
      expect(childCopy).not.toBe(child);
      expect(em.getComponent(Name, childCopy)?.displayName).toBe('child');
      // original untouched
      expect(childrenOf(src)).toEqual([child]);
    });

    it('preserves world positions of the copied entities', () => {
      const target = spawn([0, 10, 0]);
      const src = spawn([1, 0, 0]);
      const copy = cloneEntityTree(src, target);

      expectVec3Close(getWorldTransform(copy).position, [1, 0, 0]);
    });

    it('pasting a tree into itself terminates and creates exactly one copy', () => {
      // Regression for the infinite recursion described in Hierarchy.ts
      const src = spawn([0, 0, 0], 'src');
      const child = spawn([0, 0, 0], 'child');
      setParent(src, child);
      const before = em.getEntities().length;

      const copy = cloneEntityTree(src, child);

      expect(em.getEntities().length).toBe(before + 2);
      expect(parentOf(copy)).toBe(child);
    });

    it('copies are independent from the source data', () => {
      const target = spawn();
      const src = spawn([1, 1, 1], 'src');
      const copy = cloneEntityTree(src, target);
      em.getComponent(Name, copy)!.displayName = 'renamed';

      expect(em.getComponent(Name, src)?.displayName).toBe('src');
    });
  });
});
