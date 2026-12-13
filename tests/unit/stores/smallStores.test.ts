import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useConsoleStore } from '@/stores/consoleStore';
import { useEditorSettingsStore } from '@/stores/editorSettingsStore';
import { useClipboardStore } from '@/stores/clipboardStore';
import { useSnackbarStore } from '@/stores/snackbarStore';
import { useAnimationStore } from '@/stores/animationStore';
import useUserStore from '@/stores/useUserStore';
import GameConsole from '@/engine/GameConsole';

describe('consoleStore', () => {
  beforeEach(() => useConsoleStore.setState({ logs: [] }));

  it('starts with a welcome message', () => {
    // initial state is captured by zustand at creation time
    expect(useConsoleStore.getInitialState().logs[0].message).toBe(
      'Welcome to CADR Engine!',
    );
  });

  it('log() appends entries with id, level and timestamp (default level "log")', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    useConsoleStore.getState().log('hello');
    useConsoleStore.getState().log('careful', 'warn');

    const [a, b] = useConsoleStore.getState().logs;
    expect(a).toMatchObject({
      level: 'log',
      message: 'hello',
      timestamp: 1234,
    });
    expect(b.level).toBe('warn');
    expect(a.id).not.toBe(b.id);
  });

  it('non-string messages are serialized to JSON', () => {
    useConsoleStore.getState().log({ hp: 10, pos: [1, 2] });
    expect(useConsoleStore.getState().logs[0].message).toBe(
      '{"hp":10,"pos":[1,2]}',
    );
  });

  it('keeps only the newest 500 entries', () => {
    for (let i = 0; i < 510; i++) useConsoleStore.getState().log(`m${i}`);
    const logs = useConsoleStore.getState().logs;
    expect(logs).toHaveLength(500);
    expect(logs[0].message).toBe('m10');
    expect(logs[499].message).toBe('m509');
  });

  it('clear() removes all entries', () => {
    useConsoleStore.getState().log('x');
    useConsoleStore.getState().clear();
    expect(useConsoleStore.getState().logs).toEqual([]);
  });

  it('GameConsole (scripting API) forwards to the store with proper levels', () => {
    GameConsole.log('l');
    GameConsole.warn('w');
    GameConsole.error('e');
    expect(useConsoleStore.getState().logs.map((l) => l.level)).toEqual([
      'log',
      'warn',
      'error',
    ]);
  });
});

describe('editorSettingsStore (open scene tabs)', () => {
  const asset = (id: string) => ({ id, name: id, directoryId: 'd' });
  beforeEach(() =>
    useEditorSettingsStore.setState({
      scenes: [asset('a'), asset('b'), asset('c')],
      game: null,
    }),
  );
  const ids = () => useEditorSettingsStore.getState().scenes.map((s) => s?.id);

  it('pushScene appends a tab', () => {
    useEditorSettingsStore.getState().pushScene(asset('d'));
    expect(ids()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('removeScene / removeScenes remove by index', () => {
    useEditorSettingsStore.getState().removeScene(1);
    expect(ids()).toEqual(['a', 'c']);
    useEditorSettingsStore.getState().removeScenes([0, 1]);
    expect(ids()).toEqual([]);
  });

  it('updateScene replaces only the tab at the given index', () => {
    useEditorSettingsStore.getState().updateScene(asset('x'), 2);
    expect(ids()).toEqual(['a', 'b', 'x']);
  });

  it('updateScene(null) turns a tab into an unsaved, empty scene', () => {
    useEditorSettingsStore.getState().updateScene(null, 0);
    expect(useEditorSettingsStore.getState().scenes[0]).toEqual({
      id: null,
      name: null,
      directoryId: null,
    });
  });

  it('setScenes / setGame', () => {
    useEditorSettingsStore.getState().setScenes([asset('z')]);
    useEditorSettingsStore.getState().setGame('scene-file');
    expect(ids()).toEqual(['z']);
    expect(useEditorSettingsStore.getState().game).toBe('scene-file');
  });
});

describe('clipboardStore', () => {
  it('copy() stores an entity id, clear() empties it', () => {
    useClipboardStore.getState().copy('e1');
    expect(useClipboardStore.getState().clipboard).toBe('e1');
    useClipboardStore.getState().clear();
    expect(useClipboardStore.getState().clipboard).toBeNull();
  });
});

describe('snackbarStore', () => {
  it('openSnackbar sets message and severity; closeSnackbar only hides it', () => {
    useSnackbarStore.getState().openSnackbar('Saved', 'success');
    expect(useSnackbarStore.getState()).toMatchObject({
      message: 'Saved',
      severity: 'success',
      open: true,
    });
    useSnackbarStore.getState().closeSnackbar();
    expect(useSnackbarStore.getState()).toMatchObject({
      message: 'Saved',
      open: false,
    });
  });
});

describe('animationStore', () => {
  it('tracks playing clip and clip list per entity independently', () => {
    const s = useAnimationStore.getState();
    s.setPlaying('walk', 'e1');
    s.setPlaying('idle', 'e2');
    s.setClips(['walk', 'run'], 'e1');

    expect(useAnimationStore.getState().playing).toMatchObject({
      e1: 'walk',
      e2: 'idle',
    });
    expect(useAnimationStore.getState().clips.e1).toEqual(['walk', 'run']);
  });
});

describe('useUserStore', () => {
  it('setUser stores the user, logoutUser resets to the initial state', () => {
    useUserStore.getState().setUser({
      isLoggedIn: true,
      email: 'a@b.pl',
      isEmailConfirmed: true,
      firstName: 'Jan',
      lastName: 'Kowalski',
    });
    expect(useUserStore.getState().isLoggedIn).toBe(true);

    useUserStore.getState().logoutUser();
    expect(useUserStore.getState()).toMatchObject({
      isLoggedIn: false,
      email: '',
      firstName: '',
    });
  });
});
