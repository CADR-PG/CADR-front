import { beforeEach, describe, expect, it } from 'vitest';
import { resetECS } from '../../helpers/ecs';
import {
  createEntity,
  destroyTree,
  destroyTreeUnsafe,
  resurrectEntity,
  searchByName,
  searchTree,
} from '@/engine/Entity';
import { setParent } from '@/engine/Hierarchy';
import Name from '@/engine/components/Name';
import Parent from '@/engine/components/Parent';
import Children from '@/engine/components/Children';
import Invisible from '@/engine/components/Invisible';
import NestedScene from '@/engine/components/NestedScene';
import Transform from '@/engine/components/Transform';
import { Component } from '@/engine/Component';

describe('Entity helpers', () => {
  let em: ReturnType<typeof resetECS>['em'];

  beforeEach(() => {
    em = resetECS().em;
  });

  describe('createEntity', () => {
    it('the first entity in a scene becomes its root', () => {
      const root = createEntity();
      expect(em.getScene().root).toBe(root);
      expect(em.has(Parent, root)).toBe(false);
    });

    it('subsequent entities are attached as children of the root', () => {
      const root = createEntity();
      const a = createEntity();
      const b = createEntity();

      expect(em.getComponent(Children, root)?.children).toEqual([a, b]);
      expect(em.getComponent(Parent, a)?.entity).toBe(root);
    });

    it('can create an entity in a non-current scene', () => {
      em.createScene();
      const e = createEntity(0);
      expect(em.getSceneAt(0).root).toBe(e);
      expect(em.getScene().root).toBeNull();
    });
  });

  describe('resurrectEntity', () => {
    it('restores an entity with the given id, components and parent', () => {
      const root = createEntity();
      const id = 'restored-id';

      resurrectEntity(id, { Name: new Name('back') }, root);

      expect(em.getComponent(Name, id)?.displayName).toBe('back');
      expect(em.getComponent(Parent, id)?.entity).toBe(root);
      expect(em.getComponent(Children, root)?.children).toContain(id);
    });

    it('drops a stale Parent component before re-parenting', () => {
      const root = createEntity();
      resurrectEntity(
        'x',
        { Parent: new Parent('deleted-parent') as Component },
        root,
      );
      expect(em.getComponent(Parent, 'x')?.entity).toBe(root);
    });

    it('becomes the scene root when there is no parent and no root', () => {
      resurrectEntity('lonely', {});
      expect(em.getScene().root).toBe('lonely');
    });

    it('reports an error when the id is already used', () => {
      const e = createEntity();
      resurrectEntity(e, {});
      expect(console.error).toHaveBeenCalledWith('Entity already exists');
    });
  });

  describe('searchTree / searchByName', () => {
    let root: string, a: string, b: string, deep: string;

    beforeEach(() => {
      root = createEntity();
      a = createEntity();
      b = createEntity();
      deep = createEntity();
      setParent(b, deep);
      em.addComponent(new Name('Player'), deep);
      em.addComponent(new Invisible(), deep);
      em.addComponent({ name: 'Weapon' } as Component, b);
    });

    it('searchTree finds the first entity with a component class (DFS)', () => {
      expect(searchTree(Invisible, root)).toBe(deep);
    });

    it('searchTree accepts user component names', () => {
      expect(searchTree('Weapon', root)).toBe(b);
    });

    it('searchTree returns the start entity itself if it matches', () => {
      expect(searchTree('Weapon', b)).toBe(b);
    });

    it('searchTree returns null when nothing matches', () => {
      expect(searchTree(NestedScene, root)).toBeNull();
      expect(searchTree(Invisible, a)).toBeNull();
    });

    it('searchByName finds entities by display name', () => {
      expect(searchByName('Player', root)).toBe(deep);
      expect(searchByName('Nobody', root)).toBeNull();
    });
  });

  describe('destroyTree', () => {
    it('queues the entity for deferred destruction (safe inside systems)', () => {
      const root = createEntity();
      const e = createEntity();
      destroyTree(e);

      expect(em.toDestroy).toEqual([e]);
      expect(em.getEntities()).toContain(e); // not destroyed yet
      expect(root).toBeDefined();
    });

    it('for entities inside a nested scene, queues the whole nested scene', () => {
      createEntity();
      const nested = createEntity();
      em.addComponent(new NestedScene('file'), nested);
      const inner = createEntity();
      setParent(nested, inner);

      destroyTree(inner);
      expect(em.toDestroy).toEqual([nested]);
    });

    it('destroyTreeUnsafe destroys immediately, including all children', () => {
      const root = createEntity();
      const parent = createEntity();
      const child = createEntity();
      setParent(parent, child);
      em.addComponent(new Transform(), child);

      destroyTreeUnsafe(parent);

      expect(em.getEntities()).toEqual([root]);
      // Parent.onEntityDestroyed removed it from the root's children
      expect(em.getComponent(Children, root)?.children).toEqual([]);
    });
  });
});
