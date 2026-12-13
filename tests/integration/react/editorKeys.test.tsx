// @vitest-environment jsdom
/**
 * Integration: keyboard shortcuts in the editor
 *   drei KeyboardControls state -> useEditorKeys -> Command factories
 *   -> EntityManager history -> ECS scene -> useEntities (valtio snapshot)
 *
 * `useKeyboardControls` from @react-three/drei is replaced with a tiny fake
 * that reads from a mutable `keys` object – everything else is real.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReactNode, useState } from 'react';
import { act, renderHook } from '@testing-library/react';
import { resetECS } from '../../helpers/ecs';
import useEditorKeys from '@/hooks/useEditorKeys';
import useEntities from '@/hooks/useEntities';
import { EditorContext, EditorContextValues } from '@/data/EditorContext';
import { useClipboardStore } from '@/stores/clipboardStore';
import { createEntity, Entity } from '@/engine/Entity';
import Name from '@/engine/components/Name';
import Controls from '@/types/Controls';

const keys: Partial<Record<Controls, boolean>> = {};

vi.mock('@react-three/drei', () => ({
  useKeyboardControls: (selector: (s: typeof keys) => boolean) =>
    selector(keys),
}));

let focused: Entity | null = null;

function Provider({ children }: { children: ReactNode }) {
  const [f, focus] = useState<Entity | null>(focused);
  focused = f;
  return (
    <EditorContext.Provider
      value={{ focused: f, focus } as unknown as EditorContextValues}
    >
      {children}
    </EditorContext.Provider>
  );
}

/** Renders the hooks and returns a helper that "presses" a key combination. */
function setup() {
  const view = renderHook(
    () => {
      useEditorKeys();
      return useEntities();
    },
    { wrapper: Provider },
  );
  const press = (...combo: Controls[]) => {
    act(() => {
      combo.forEach((k) => (keys[k] = true));
    });
    view.rerender();
    act(() => {
      combo.forEach((k) => (keys[k] = false));
    });
    view.rerender();
  };
  return { view, press };
}

describe('Editor keyboard shortcuts (integration)', () => {
  let em: ReturnType<typeof resetECS>['em'];
  let root: Entity;
  let box: Entity;

  beforeEach(() => {
    em = resetECS().em;
    Object.keys(keys).forEach((k) => delete keys[k as Controls]);
    useClipboardStore.setState({ clipboard: null });
    root = createEntity();
    box = createEntity();
    em.addComponent(new Name('Box'), box);
    focused = null;
  });

  it('useEntities re-renders with the current list of entities', async () => {
    const { view } = setup();
    expect(view.result.current).toEqual([root, box]);

    await act(async () => {
      createEntity();
    });
    expect(view.result.current).toHaveLength(3);
  });

  it('Delete removes the focused entity and clears focus', () => {
    focused = box;
    const { press } = setup();

    press(Controls.del);

    expect(em.getEntities()).toEqual([root]);
    expect(focused).toBeNull();
  });

  it('Delete without a focused entity does nothing', () => {
    const { press } = setup();
    press(Controls.del);
    expect(em.getEntities()).toEqual([root, box]);
  });

  it('Ctrl+Z after Delete restores the entity and focuses it again', () => {
    focused = box;
    const { press } = setup();

    press(Controls.del);
    press(Controls.ctrl, Controls.z);

    expect(em.getComponent(Name, box)?.displayName).toBe('Box');
    expect(focused).toBe(box);
  });

  it('Ctrl+C copies the focused entity id to the clipboard store', () => {
    focused = box;
    const { press } = setup();
    press(Controls.ctrl, Controls.copy);
    expect(useClipboardStore.getState().clipboard).toBe(box);
  });

  it('Ctrl+V pastes a deep copy under the focused entity and focuses it', () => {
    focused = box;
    const { press } = setup();
    press(Controls.ctrl, Controls.copy);
    press(Controls.ctrl, Controls.paste);

    const copy = focused as Entity | null;
    expect(copy).not.toBe(box);
    expect(em.getComponent(Name, copy!)?.displayName).toBe('Box');
    expect(em.getEntities()).toHaveLength(3);
  });

  it('Ctrl+V with nothing focused pastes under the scene root', () => {
    useClipboardStore.setState({ clipboard: box });
    const { press } = setup();
    press(Controls.ctrl, Controls.paste);

    expect(em.getEntities()).toHaveLength(3);
  });

  it('a paste can be undone with Ctrl+Z', () => {
    useClipboardStore.setState({ clipboard: box });
    const { press } = setup();
    press(Controls.ctrl, Controls.paste);
    press(Controls.ctrl, Controls.z);

    expect(em.getEntities()).toEqual([root, box]);
  });

  it('copy/paste keys without Ctrl are ignored', () => {
    focused = box;
    const { press } = setup();
    press(Controls.copy);
    press(Controls.paste);
    expect(useClipboardStore.getState().clipboard).toBeNull();
    expect(em.getEntities()).toHaveLength(2);
  });
});
