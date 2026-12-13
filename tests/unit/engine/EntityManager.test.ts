import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetECS, spawn } from '../../helpers/ecs';
import { Component } from '@/engine/Component';
import { GAME_SCENE } from '@/engine/EntityManager';
import Transform from '@/engine/components/Transform';
import Name from '@/engine/components/Name';
import Invisible from '@/engine/components/Invisible';
import { useEditorSettingsStore } from '@/stores/editorSettingsStore';
import SceneJSON from '@/types/SceneJSON';

describe('EntityManager', () => {
  let em: ReturnType<typeof resetECS>['em'];

  beforeEach(() => {
    em = resetECS().em;
  });

  describe('entities', () => {
    it('createEntity returns a unique UUID and registers an empty component map', () => {
      const a = em.createEntity();
      const b = em.createEntity();

      expect(a).toMatch(/^[0-9a-f-]{36}$/);
      expect(a).not.toBe(b);
      expect(em.getEntities()).toEqual([a, b]);
      expect(em.getComponents(a)).toEqual({});
    });

    it('pushEntity inserts an entity together with ready-made components', () => {
      const e = em.pushEntity({ Name: new Name('pushed') });
      expect(em.getComponent(Name, e)?.displayName).toBe('pushed');
    });

    it('pushEntity can target a scene other than the current one', () => {
      em.createScene(); // current scene becomes index 1
      const e = em.pushEntity({ Name: new Name('in scene 0') }, 0);

      expect(em.getEntities()).not.toContain(e);
      expect(Object.keys(em.getSceneAt(0).entities)).toContain(e);
    });
  });

  describe('components', () => {
    it('addComponent stores a plain copy of the component under its name', () => {
      const e = em.createEntity();
      const t = new Transform([1, 2, 3]);
      em.addComponent(t, e);

      const stored = em.getComponent(Transform, e)!;
      expect(stored.position).toEqual([1, 2, 3]);
      // A shallow copy is stored, not the instance itself
      expect(stored).not.toBe(t);
      expect(stored).not.toBeInstanceOf(Transform);
    });

    it('addComponent does not overwrite an existing component of the same name', () => {
      const e = em.createEntity();
      em.addComponent(new Name('first'), e);
      em.addComponent(new Name('second'), e);

      expect(em.getComponent(Name, e)?.displayName).toBe('first');
    });

    it('removeComponent and removeComponentByName delete the component', () => {
      const e = em.createEntity();
      em.addComponent(new Name('x'), e);
      em.addComponent(new Transform(), e);

      em.removeComponent(Name, e);
      em.removeComponentByName('Transform', e);

      expect(em.getComponents(e)).toEqual({});
    });

    it('has / is / getComponent / getComponentS agree with each other', () => {
      const e = em.createEntity();
      em.addComponent(new Invisible(), e);

      expect(em.has(Invisible, e)).toBe(true);
      expect(em.is('Invisible', e)).toBe(true);
      expect(em.getComponent(Invisible, e)).not.toBeNull();
      expect(em.getComponentS('Invisible', e)).not.toBeNull();

      expect(em.has(Name, e)).toBe(false);
      expect(em.is('Name', e)).toBe(false);
      expect(em.getComponent(Name, e)).toBeNull();
      expect(em.getComponentS('Name', e)).toBeNull();
    });

    it('hasAll accepts both component classes and user component names (strings)', () => {
      const e = em.createEntity();
      em.addComponent(new Transform(), e);
      em.addComponent({ name: 'PlayerController' } as Component, e);

      expect(
        em.hasAll([Transform as unknown as Component, 'PlayerController'], e),
      ).toBe(true);
      expect(em.hasAll(['PlayerController', 'Enemy'], e)).toBe(false);
      expect(em.hasAll([], e)).toBe(true);
    });

    it('queries against a non-existent entity fail safely and log an error', () => {
      expect(em.has(Name, 'ghost')).toBe(false);
      expect(em.getComponent(Name, 'ghost')).toBeNull();
      expect(em.getComponents('ghost')).toEqual({});
      expect(em.getComponents(null)).toEqual({});
      expect(console.error).toHaveBeenCalled();
    });

    it('registerComponent maps the component name to its class', () => {
      class Health implements Component {
        name = 'Health';
        constructor(public hp = 100) {}
      }
      em.registerComponent(Health);
      expect(em.mapNameToClass['Health']).toBe(Health);
    });
  });

  describe('destroyEntity', () => {
    it('removes the entity, its ref and resets the scene root if needed', () => {
      const e = spawn();
      em.getScene().root = e;
      em.refs[e] = null;

      em.destroyEntity(e);

      expect(em.getEntities()).not.toContain(e);
      expect(e in em.refs).toBe(false);
      expect(em.getScene().root).toBeNull();
    });

    it('calls the static onEntityDestroyed hook of every component it holds', () => {
      const hook = vi.fn();
      class Tracked implements Component {
        name = 'Tracked';
        static onEntityDestroyed = hook;
      }
      em.registerComponent(Tracked);

      const e = em.createEntity();
      em.addComponent(new Tracked(), e);
      em.destroyEntity(e);

      expect(hook).toHaveBeenCalledOnce();
      expect(hook).toHaveBeenCalledWith(e);
    });

    it('is a no-op for an unknown entity', () => {
      const e = spawn();
      em.destroyEntity('ghost');
      expect(em.getEntities()).toEqual([e]);
    });
  });

  describe('scenes', () => {
    it('starts with exactly one scene that is also tracked by the editor store', () => {
      expect(em.scenes).toHaveLength(1);
      expect(em.currentScene).toBe(0);
      expect(useEditorSettingsStore.getState().scenes).toHaveLength(1);
    });

    it('createScene adds a scene, switches to it and assigns increasing ids', () => {
      const id = em.createScene();

      expect(em.scenes).toHaveLength(2);
      expect(em.currentScene).toBe(1);
      expect(id).toBe(1);
      expect(useEditorSettingsStore.getState().scenes).toHaveLength(2);
    });

    it('entities are isolated between scenes, but find() can locate them anywhere', () => {
      const inFirst = em.createEntity();
      em.createScene();
      const inSecond = em.createEntity();

      expect(em.getEntities()).toEqual([inSecond]);
      expect(em.find(inFirst)).toBe(em.getSceneAt(0));
      expect(em.find(inSecond)).toBe(em.getSceneAt(1));
    });

    it('setScene replaces the content of a scene with deserialized JSON', () => {
      const json: SceneJSON = {
        camera: [9, 8, 7],
        root: 'root-id',
        entities: { 'root-id': { Name: new Name('Root') } },
      };
      em.getScene().dirty = true;

      em.setScene(json, 0);

      const scene = em.getSceneAt(0);
      expect(scene.root).toBe('root-id');
      expect(scene.lastCameraPosition).toEqual([9, 8, 7]);
      expect(scene.dirty).toBe(false);
      expect(em.getComponent(Name, 'root-id')?.displayName).toBe('Root');
    });
  });

  describe('game mode', () => {
    it('enterGame switches to an empty, separate game scene', () => {
      const editorEntity = spawn();
      em.enterGame();

      expect(em.currentScene).toBe(GAME_SCENE);
      expect(em.savedScene).toBe(0);
      expect(em.getEntities()).toEqual([]);
      expect(em.getScene()).toBe(em.game);
      // editor scene untouched
      expect(Object.keys(em.getSceneAt(0).entities)).toEqual([editorEntity]);
    });

    it('exitGame restores the previously active editor scene', () => {
      em.createScene();
      em.enterGame();
      em.exitGame();

      expect(em.currentScene).toBe(1);
      expect(em.savedScene).toBe(GAME_SCENE);
    });

    it('entering/exiting twice is idempotent', () => {
      em.enterGame();
      em.enterGame();
      expect(em.savedScene).toBe(0);
      em.exitGame();
      em.exitGame();
      expect(em.currentScene).toBe(0);
    });

    it('each enterGame starts from a fresh game scene', () => {
      em.enterGame();
      em.createEntity();
      em.exitGame();
      em.enterGame();
      expect(em.getEntities()).toEqual([]);
    });
  });

  describe('command history', () => {
    it('pushCommand executes the command and records it; popCommand undoes it (LIFO)', () => {
      const log: string[] = [];
      const cmd = (n: string) => ({
        execute: () => log.push(`do ${n}`),
        undo: () => log.push(`undo ${n}`),
      });

      em.pushCommand(cmd('A'));
      em.pushCommand(cmd('B'));
      em.popCommand();
      em.popCommand();

      expect(log).toEqual(['do A', 'do B', 'undo B', 'undo A']);
      expect(em.getScene().history).toHaveLength(0);
    });

    it('popCommand on empty history does nothing', () => {
      expect(() => em.popCommand()).not.toThrow();
    });

    it('history is kept per scene', () => {
      em.pushCommand({ execute: () => {}, undo: () => {} });
      em.createScene();
      expect(em.getScene().history).toHaveLength(0);
      expect(em.getSceneAt(0).history).toHaveLength(1);
    });
  });
});
