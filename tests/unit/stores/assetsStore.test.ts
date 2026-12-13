import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAssetsStore } from '@/stores/assetsStore';
import { getProjectAssets } from '@/api/client';
import type { AssetsDirectory, AssetsFile } from '@/types/Assets';

vi.mock('@/api/client', () => ({ getProjectAssets: vi.fn() }));

const dir = (
  id: string,
  directories: AssetsDirectory[] | null = null,
  files: AssetsFile[] | null = null,
): AssetsDirectory => ({
  id,
  name: id,
  createdAt: '2026-01-01',
  lastModifiedAt: null,
  directories,
  files,
});

const file = (id: string, directoryId: string): AssetsFile => ({
  id,
  name: `${id}.png`,
  sizeInBytes: 10,
  createdAt: '2026-01-01',
  lastModifiedAt: null,
  directoryId,
});

/*
 * root
 * ├── textures   (file: t1)
 * │   └── wood   (file: w1)
 * └── models
 */
function sampleTree() {
  return dir(
    'root',
    [
      dir(
        'textures',
        [dir('wood', null, [file('w1', 'wood')])],
        [file('t1', 'textures')],
      ),
      dir('models', null, null),
    ],
    [],
  );
}

const store = () => useAssetsStore.getState();
const find = (
  tree: AssetsDirectory,
  id: string,
): AssetsDirectory | undefined =>
  tree.id === id
    ? tree
    : tree.directories?.map((d) => find(d, id)).find(Boolean);

describe('assetsStore (immutable asset tree)', () => {
  beforeEach(() => {
    useAssetsStore.setState({ assets: sampleTree() });
  });

  it('fetch() loads the tree from the API', async () => {
    useAssetsStore.setState({ assets: null });
    vi.mocked(getProjectAssets).mockResolvedValue({
      data: { assets: dir('fromApi') },
    } as never);

    await store().fetch('project-1');

    expect(getProjectAssets).toHaveBeenCalledWith('project-1');
    expect(store().assets?.id).toBe('fromApi');
  });

  it('addDirectory inserts into a deeply nested parent', () => {
    store().addDirectory('wood', dir('oak'));
    expect(
      find(store().assets!, 'wood')?.directories?.map((d) => d.id),
    ).toEqual(['oak']);
  });

  it('addDirectory works when the parent had directories = null', () => {
    store().addDirectory('models', dir('characters'));
    expect(find(store().assets!, 'models')?.directories).toHaveLength(1);
  });

  it('removeDirectory removes a directory at any depth', () => {
    store().removeDirectory('wood');
    expect(find(store().assets!, 'wood')).toBeUndefined();
    expect(find(store().assets!, 'textures')).toBeDefined();
  });

  it('addFile / removeFile operate on the right directory', () => {
    store().addFile('models', file('m1', 'models'));
    expect(find(store().assets!, 'models')?.files?.map((f) => f.id)).toEqual([
      'm1',
    ]);

    store().removeFile('w1');
    expect(find(store().assets!, 'wood')?.files).toEqual([]);
  });

  it('renameDirectory / renameFile change only the targeted node', () => {
    store().renameDirectory('wood', 'Wood textures');
    store().renameFile('t1', 'brick.png');

    const tex = find(store().assets!, 'textures')!;
    expect(find(store().assets!, 'wood')?.name).toBe('Wood textures');
    expect(tex.files?.[0].name).toBe('brick.png');
    expect(tex.name).toBe('textures');
  });

  it('getDirs flattens the tree (pre-order)', () => {
    expect(
      store()
        .getDirs(store().assets!)
        .map((d) => d.id),
    ).toEqual(['root', 'textures', 'wood', 'models']);
  });

  describe('immutability (required for React/zustand change detection)', () => {
    it('never mutates the previous tree', () => {
      const before = store().assets!;
      const snapshot = structuredClone(before);

      store().addDirectory('wood', dir('oak'));
      store().removeFile('t1');
      store().renameDirectory('models', 'Models');

      expect(before).toEqual(snapshot);
      expect(store().assets).not.toBe(before);
    });

    it('creates new objects along the changed path', () => {
      const before = store().assets!;
      store().addDirectory('wood', dir('oak'));
      const after = store().assets!;

      expect(after).not.toBe(before);
      expect(find(after, 'textures')).not.toBe(find(before, 'textures'));
      expect(find(after, 'wood')).not.toBe(find(before, 'wood'));
    });
  });

  it('all mutations are no-ops while assets are not loaded', () => {
    useAssetsStore.setState({ assets: null });
    store().addDirectory('x', dir('y'));
    store().removeDirectory('x');
    store().addFile('x', file('f', 'x'));
    store().removeFile('f');
    store().renameDirectory('x', 'z');
    store().renameFile('f', 'z');
    expect(store().assets).toBeNull();
  });

  it('operations on unknown ids leave the content unchanged', () => {
    const before = structuredClone(store().assets);
    store().addDirectory('missing', dir('x'));
    store().removeFile('missing');
    store().renameDirectory('missing', 'x');
    expect(store().assets).toEqual(before);
  });
});
