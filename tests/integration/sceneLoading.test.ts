/**
 * Integration: Scene loading pipeline
 *   API (requestFileDownload) -> fetch(JSON) -> EntityManager.loadComponents
 *   -> EntityManager.setScene -> loadExternalScene (nested scenes / prefabs)
 *   -> Hierarchy.setParent -> editorSettingsStore
 *
 * Only the network boundary is mocked (API client + global fetch). Everything
 * else – ECS, EntityManager, Hierarchy, components, zustand store – is real.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetECS } from '../helpers/ecs';
import { loadExternalScene, loadScene } from '@/engine/Scene';
import { requestFileDownload } from '@/api/client';
import { useEditorSettingsStore } from '@/stores/editorSettingsStore';
import Name from '@/engine/components/Name';
import Parent from '@/engine/components/Parent';
import Children from '@/engine/components/Children';
import External from '@/engine/components/External';
import NestedScene from '@/engine/components/NestedScene';
import Transform from '@/engine/components/Transform';
import { flattenHierarchy, isNestedScene } from '@/engine/Hierarchy';
import SceneJSON from '@/types/SceneJSON';

vi.mock('@/api/client', () => ({ requestFileDownload: vi.fn() }));

// ---- fake backend ---------------------------------------------------------
const files: Record<string, SceneJSON> = {};
const urlOf = (fileId: string) => `https://storage.test/${fileId}`;

// Script components are ES modules imported from a URL at runtime.
// data: URLs let us provide a real module without a server.
const VALID_SCRIPT = `data:text/javascript,export default function init(sdk){ globalThis.__cadrScriptInit = !!sdk.ECS; }`;

function setupBackend() {
  vi.mocked(requestFileDownload).mockImplementation(
    async (_project: string, fileId: string) => {
      if (fileId === 'script-ok')
        return { data: { downloadUrl: VALID_SCRIPT } } as never;
      if (fileId === 'script-missing') throw new Error('404');
      return { data: { downloadUrl: urlOf(fileId) } } as never;
    },
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const id = url.replace('https://storage.test/', '');
      if (!files[id]) throw new Error(`no file ${id}`);
      // return a fresh copy each time, like a real HTTP response
      return { json: async () => structuredClone(files[id]) };
    }),
  );
}

// ---- fixtures -------------------------------------------------------------
/** A small prefab: "Tree" root with one child "Leaves". */
files['prefab-tree'] = {
  camera: [0, 0, 0],
  root: 't-root',
  entities: {
    't-root': {
      Name: new Name('Tree'),
      Transform: new Transform([50, 0, 0]), // will be reset on import
      Children: new Children(['t-leaves']),
    },
    't-leaves': {
      Name: new Name('Leaves'),
      Transform: new Transform([0, 3, 0]),
      Parent: new Parent('t-root'),
    },
  },
};

/** A prefab that itself contains the tree prefab (nested 2 levels). */
files['prefab-forest'] = {
  camera: [0, 0, 0],
  root: 'f-root',
  entities: {
    'f-root': {
      Name: new Name('Forest'),
      Children: new Children(['f-tree']),
    },
    'f-tree': {
      Name: new Name('Tree slot'),
      NestedScene: new NestedScene('prefab-tree'),
      Transform: new Transform(),
      Parent: new Parent('f-root'),
    },
  },
};

/** Main level: root + ground + two instances of the same tree prefab. */
files['level-1'] = {
  camera: [1, 2, 3],
  root: 'root',
  entities: {
    root: {
      Name: new Name('Level'),
      Children: new Children(['ground', 'tree-a', 'tree-b']),
    },
    ground: {
      Name: new Name('Ground'),
      Transform: new Transform(),
      Parent: new Parent('root'),
    },
    'tree-a': {
      Name: new Name('Tree A'),
      NestedScene: new NestedScene('prefab-tree'),
      Transform: new Transform([-5, 0, 0]),
      Parent: new Parent('root'),
    },
    'tree-b': {
      Name: new Name('Tree B'),
      NestedScene: new NestedScene('prefab-tree'),
      Transform: new Transform([5, 0, 0]),
      Parent: new Parent('root'),
    },
  },
};

describe('Scene loading (integration)', () => {
  let em: ReturnType<typeof resetECS>['em'];

  beforeEach(() => {
    em = resetECS().em;
    setupBackend();
  });

  afterEach(() => vi.unstubAllGlobals());

  const nameOf = (e: string) => em.getComponent(Name, e)?.displayName;
  const childrenOf = (e: string) =>
    em.getComponent(Children, e)?.children ?? [];

  describe('loadScene', () => {
    it('loads entities, root and camera of the main scene into the current tab', async () => {
      await loadScene('project', {
        id: 'level-1',
        name: 'Level 1',
        directoryId: 'd1',
      });

      const scene = em.getScene();
      expect(scene.root).toBe('root');
      expect(scene.lastCameraPosition).toEqual([1, 2, 3]);
      expect(nameOf('ground')).toBe('Ground');
    });

    it('updates the scene tab in the editor store and leaves the scene clean', async () => {
      await loadScene('project', {
        id: 'level-1',
        name: 'Level 1',
        directoryId: 'd1',
      });

      expect(useEditorSettingsStore.getState().scenes[0]).toEqual({
        id: 'level-1',
        name: 'Level 1',
        directoryId: 'd1',
      });
      expect(em.getScene().dirty).toBe(false);
    });

    it('instantiates nested scenes (prefabs) under their placeholder entities', async () => {
      await loadScene('project', {
        id: 'level-1',
        name: 'Level 1',
        directoryId: 'd1',
      });

      const [treeRootA] = childrenOf('tree-a');
      expect(nameOf(treeRootA)).toBe('Tree');
      const [leavesA] = childrenOf(treeRootA);
      expect(nameOf(leavesA)).toBe('Leaves');
      expect(isNestedScene(leavesA)).toBe(true);
    });

    it('two instances of the same prefab get distinct entity ids (UUID remapping)', async () => {
      await loadScene('project', {
        id: 'level-1',
        name: 'Level 1',
        directoryId: 'd1',
      });

      const a = flattenHierarchy('tree-a');
      const b = flattenHierarchy('tree-b');
      expect(a).toHaveLength(2);
      expect(b).toHaveLength(2);
      expect(new Set([...a, ...b]).size).toBe(4);
      // the original ids from the prefab file are not used at all
      expect(em.getEntities()).not.toContain('t-root');
      expect(em.getEntities()).not.toContain('t-leaves');
    });

    it('Parent/Children references inside the prefab are rewritten to the new ids', async () => {
      await loadScene('project', {
        id: 'level-1',
        name: 'Level 1',
        directoryId: 'd1',
      });

      const [treeRoot] = childrenOf('tree-b');
      const [leaves] = childrenOf(treeRoot);
      expect(em.getComponent(Parent, leaves)?.entity).toBe(treeRoot);
      expect(em.getComponent(Parent, treeRoot)?.entity).toBe('tree-b');
    });

    it('imported entities are marked External (excluded when saving the parent scene)', async () => {
      await loadScene('project', {
        id: 'level-1',
        name: 'Level 1',
        directoryId: 'd1',
      });

      const imported = [
        ...flattenHierarchy('tree-a'),
        ...flattenHierarchy('tree-b'),
      ];
      imported.forEach((e) => expect(em.has(External, e)).toBe(true));
      expect(em.has(External, 'ground')).toBe(false);
    });

    it("the prefab root's transform is reset so the placeholder controls placement", async () => {
      await loadScene('project', {
        id: 'level-1',
        name: 'Level 1',
        directoryId: 'd1',
      });

      const [treeRoot] = childrenOf('tree-a');
      expect(em.getComponent(Transform, treeRoot)?.position).toEqual([0, 0, 0]);
    });

    it('can load into a background tab without touching the active one', async () => {
      em.createScene(); // active = 1
      await loadScene(
        'project',
        { id: 'level-1', name: 'L', directoryId: 'd' },
        0,
      );

      expect(em.getSceneAt(0).root).toBe('root');
      expect(em.getScene().root).toBeNull();
      expect(em.getComponent(Name, 'ground')?.displayName).toBe('Ground');
    });
  });

  describe('loadExternalScene', () => {
    it('without a parent creates a wrapper entity with Name, NestedScene and Transform', async () => {
      const wrapper = await loadExternalScene('project', {
        id: 'prefab-tree',
        name: 'Tree.scene',
      });

      expect(nameOf(wrapper)).toBe('Tree.scene');
      expect(em.getComponent(NestedScene, wrapper)?.fileId).toBe('prefab-tree');
      expect(em.has(Transform, wrapper)).toBe(true);
      expect(flattenHierarchy(wrapper).map(nameOf)).toEqual(['Tree', 'Leaves']);
    });

    it('loads nested scenes recursively (prefab inside prefab)', async () => {
      const wrapper = await loadExternalScene('project', {
        id: 'prefab-forest',
        name: 'Forest',
      });

      expect(flattenHierarchy(wrapper).map(nameOf)).toEqual([
        'Forest',
        'Tree slot',
        'Tree',
        'Leaves',
      ]);
    });
  });

  describe('script components', () => {
    beforeEach(() => {
      files['scripted'] = {
        camera: [0, 0, 0],
        root: 'r',
        entities: {
          r: {
            Name: new Name('Player'),
            PlayerController: { name: 'PlayerController', fileId: 'script-ok' },
            Broken: { name: 'Broken', fileId: 'script-missing' },
          } as never,
        },
      };
      (globalThis as Record<string, unknown>).__cadrScriptInit = undefined;
    });

    it('imports the script module and calls its init(sdk)', async () => {
      await loadScene('project', {
        id: 'scripted',
        name: 's',
        directoryId: 'd',
      });

      expect((globalThis as Record<string, unknown>).__cadrScriptInit).toBe(
        true,
      );
      expect(em.is('PlayerController', 'r')).toBe(true);
    });

    it('drops components whose script file no longer exists, keeps the rest', async () => {
      await loadScene('project', {
        id: 'scripted',
        name: 's',
        directoryId: 'd',
      });

      expect(em.is('Broken', 'r')).toBe(false);
      expect(nameOf('r')).toBe('Player');
    });
  });
});
