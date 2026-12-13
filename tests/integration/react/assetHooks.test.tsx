// @vitest-environment jsdom
/**
 * Integration: asset browser data flow
 *   React hook (react-query mutation) -> API client -> on success update of the
 *   zustand assets tree -> component re-render
 *
 * The project id comes from the URL (/editor/:uuid), so hooks are rendered
 * inside a real MemoryRouter + QueryClientProvider. Only the HTTP functions of
 * the API client are mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as api from '@/api/client';
import useCreateDirectory from '@/hooks/useCreateDirectory';
import useDeleteDirectory from '@/hooks/useDeleteDirectory';
import useRenameDirectory from '@/hooks/useRenameDirectory';
import useDeleteFile from '@/hooks/useDeleteFile';
import useRenameFile from '@/hooks/useRenameFile';
import useAssets from '@/stores/useAssets';
import { useAssetsStore } from '@/stores/assetsStore';
import type { AssetsDirectory } from '@/types/Assets';

vi.mock('@/api/client', () => ({
  getProjectAssets: vi.fn(),
  createDirectory: vi.fn(),
  deleteDirectory: vi.fn(),
  renameDirectory: vi.fn(),
  deleteFile: vi.fn(),
  renameFile: vi.fn(),
}));

const tree = (): AssetsDirectory => ({
  id: 'root',
  name: 'root',
  createdAt: '',
  lastModifiedAt: null,
  files: [
    {
      id: 'f1',
      name: 'grass.png',
      sizeInBytes: 1,
      createdAt: '',
      lastModifiedAt: null,
      directoryId: 'root',
    },
  ],
  directories: [
    {
      id: 'models',
      name: 'models',
      createdAt: '',
      lastModifiedAt: null,
      files: [],
      directories: [],
    },
  ],
});

function wrapperFor(path: string) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/editor/:uuid" element={children} />
          <Route path="*" element={children} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const inProject = wrapperFor('/editor/project-42');
const outsideProject = wrapperFor('/dashboard');
const assets = () => useAssetsStore.getState().assets!;

describe('Asset hooks (integration)', () => {
  beforeEach(() => {
    useAssetsStore.setState({ assets: tree() });
  });

  it('useAssets fetches the tree of the project from the URL on mount', async () => {
    useAssetsStore.setState({ assets: null });
    vi.mocked(api.getProjectAssets).mockResolvedValue({
      data: { assets: tree() },
    } as never);

    const { result } = renderHook(() => useAssets(), { wrapper: inProject });

    await waitFor(() => expect(result.current.assets?.id).toBe('root'));
    expect(api.getProjectAssets).toHaveBeenCalledWith('project-42');
  });

  it('useCreateDirectory calls the API and inserts the returned directory', async () => {
    vi.mocked(api.createDirectory).mockResolvedValue({
      data: { ...tree().directories![0], id: 'tex', name: 'textures' },
    } as never);
    const { result } = renderHook(() => useCreateDirectory(), {
      wrapper: inProject,
    });

    result.current.mutate({ name: 'textures', parentDirectoryId: 'root' });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.createDirectory).toHaveBeenCalledWith(
      'project-42',
      'textures',
      'root',
    );
    expect(assets().directories!.map((d) => d.name)).toEqual([
      'models',
      'textures',
    ]);
  });

  it('useDeleteDirectory removes the directory after the server confirms', async () => {
    vi.mocked(api.deleteDirectory).mockResolvedValue({} as never);
    const { result } = renderHook(() => useDeleteDirectory(), {
      wrapper: inProject,
    });

    result.current.mutate('models');

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(assets().directories).toEqual([]);
  });

  it('useRenameDirectory / useRenameFile rename nodes in the tree', async () => {
    vi.mocked(api.renameDirectory).mockResolvedValue({} as never);
    vi.mocked(api.renameFile).mockResolvedValue({} as never);
    const dir = renderHook(() => useRenameDirectory(), { wrapper: inProject });
    const file = renderHook(() => useRenameFile(), { wrapper: inProject });

    dir.result.current.mutate({ directoryId: 'models', name: '3D' });
    file.result.current.mutate({ fileId: 'f1', name: 'dirt.png' });

    await waitFor(() => {
      expect(assets().directories![0].name).toBe('3D');
      expect(assets().files![0].name).toBe('dirt.png');
    });
    expect(api.renameFile).toHaveBeenCalledWith('project-42', 'f1', 'dirt.png');
  });

  it('useDeleteFile removes the file from the tree', async () => {
    vi.mocked(api.deleteFile).mockResolvedValue({} as never);
    const { result } = renderHook(() => useDeleteFile(), {
      wrapper: inProject,
    });

    result.current.mutate('f1');

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(assets().files).toEqual([]);
  });

  it('the tree is NOT changed when the server request fails (no optimistic update)', async () => {
    vi.mocked(api.deleteFile).mockRejectedValue(new Error('500'));
    const before = assets();
    const { result } = renderHook(() => useDeleteFile(), {
      wrapper: inProject,
    });

    result.current.mutate('f1');

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(assets()).toBe(before);
    expect(console.error).toHaveBeenCalled();
  });

  it('outside of /editor/:uuid the mutation is rejected without calling the API', async () => {
    vi.mocked(api.deleteFile).mockClear();
    const { result } = renderHook(() => useDeleteFile(), {
      wrapper: outsideProject,
    });

    result.current.mutate('f1');

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('Project uuid is required!');
    expect(api.deleteFile).not.toHaveBeenCalled();
  });
});
