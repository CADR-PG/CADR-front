/**
 * Integration: editing session with undo
 *   Command factories -> EntityManager.pushCommand/popCommand (per-scene history)
 *   -> Entity / Hierarchy / components
 *
 * Simulates what a user does in the editor (create, rename, move, reparent,
 * duplicate, delete) and then presses Ctrl+Z repeatedly. After every undo the
 * scene must be equal to the state from before the corresponding action.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { snapshot } from 'valtio';
import { resetECS } from '../helpers/ecs';
import {
  makeCreateEntityCommand,
  makeDestroyEntityCommand,
  makePasteEntityCommand,
  makeSetCommand,
  makeSetParentCommand,
  makeSetVec3Command,
} from '@/engine/Command';
import { createEntity, Entity } from '@/engine/Entity';
import Name from '@/engine/components/Name';
import Transform from '@/engine/components/Transform';
import Children from '@/engine/components/Children';
import Parent from '@/engine/components/Parent';

/**
 * Semantic view of a scene used for comparisons. Differences that do not
 * change the meaning of the scene are normalized away:
 *  - order of Children (undo of a delete re-appends the child at the end),
 *  - an empty Children component (left behind when the last child is moved
 *    out – equivalent to having no Children component),
 *  - floating point noise from matrix decomposition (-0 vs 0, 1e-16).
 */
function sceneState(em: ReturnType<typeof resetECS>['em']) {
  const raw = structuredClone(snapshot(em.getScene().entities)) as Record<
    string,
    Record<string, { children?: string[] }>
  >;
  for (const comps of Object.values(raw)) {
    if (comps.Children) {
      if (comps.Children.children!.length === 0) delete comps.Children;
      else comps.Children.children!.sort();
    }
  }
  return JSON.parse(
    JSON.stringify(raw, (_k, v) =>
      typeof v === 'number' ? Math.round(v * 1e6) / 1e6 + 0 : v,
    ),
  );
}

describe('Editor session with undo (integration)', () => {
  let em: ReturnType<typeof resetECS>['em'];
  const focus = vi.fn();

  beforeEach(() => {
    em = resetECS().em;
    focus.mockClear();
  });

  it('every action can be undone in reverse order back to the initial scene', () => {
    const root = createEntity();
    em.addComponent(new Name('Scene'), root);
    const states: ReturnType<typeof sceneState>[] = [sceneState(em)];
    const act = (cmd: { execute(): void; undo(): void }) => {
      em.pushCommand(cmd);
      states.push(sceneState(em));
    };

    // 1. create "Box" under root
    act(
      makeCreateEntityCommand(root, focus, (e) => {
        em.addComponent(new Name('Box'), e);
        em.addComponent(new Transform([0, 0, 0]), e);
      }),
    );
    const box = focus.mock.lastCall![0] as Entity;

    // 2. create "Lamp" under root
    act(
      makeCreateEntityCommand(root, focus, (e) => {
        em.addComponent(new Name('Lamp'), e);
        em.addComponent(new Transform([0, 4, 0]), e);
      }),
    );
    const lamp = focus.mock.lastCall![0] as Entity;

    // 3. rename the box (inspector text field)
    act(makeSetCommand('Crate', em.getComponent(Name, box)!, 'displayName'));

    // 4. move the box along X (inspector number field)
    act(makeSetVec3Command(3, em.getComponent(Transform, box)!, 'position', 0));

    // 5. drag the lamp onto the box in the hierarchy window
    act(makeSetParentCommand(box, lamp));

    // 6. Ctrl+C / Ctrl+V the box (with the lamp inside) under root
    act(makePasteEntityCommand(box, root, focus));

    // 7. create a temporary "Note" entity under root...
    act(
      makeCreateEntityCommand(root, focus, (e) =>
        em.addComponent(new Name('Note'), e),
      ),
    );
    const note = focus.mock.lastCall![0] as Entity;

    // 8. ...and delete it again
    act(makeDestroyEntityCommand(note, focus));

    expect(em.getScene().history).toHaveLength(8);

    // Ctrl+Z x8 – after each step the scene equals the previous snapshot
    for (let i = states.length - 2; i >= 0; i--) {
      em.popCommand();
      expect(sceneState(em), `after undoing step ${i + 1}`).toEqual(states[i]);
    }

    expect(em.getEntities()).toEqual([root]);
  });

  it('undoing a delete brings back the same entity id, data and parent link', () => {
    const root = createEntity();
    const e = createEntity();
    em.addComponent(new Name('Barrel'), e);
    em.addComponent(new Transform([1, 2, 3]), e);

    em.pushCommand(makeDestroyEntityCommand(e, focus));
    em.popCommand();

    expect(em.getComponent(Name, e)?.displayName).toBe('Barrel');
    expect(em.getComponent(Transform, e)?.position).toEqual([1, 2, 3]);
    expect(em.getComponent(Parent, e)?.entity).toBe(root);
    expect(focus).toHaveBeenLastCalledWith(e);
  });

  // resurrectEntity() removes the Parent component and calls setParent(), which
  // treats the stored LOCAL transform as if it were a WORLD transform and
  // converts it again. With a parent that is not at the origin the entity
  // jumps after undo (here: local x -3 becomes -6).
  it.fails(
    'BUG: undoing delete of a child of a moved parent keeps its local transform',
    () => {
      createEntity();
      const parent = createEntity();
      em.addComponent(new Transform([3, 0, 0]), parent);
      const child = createEntity();
      em.addComponent(new Transform([0, 0, 0]), child);
      em.pushCommand(makeSetParentCommand(parent, child)); // local x = -3

      em.pushCommand(makeDestroyEntityCommand(child, focus));
      em.popCommand();

      expect(em.getComponent(Transform, child)?.position[0]).toBeCloseTo(-3);
    },
  );

  // makeDestroyEntityCommand stores a *reference* to the components and only
  // re-creates the deleted entity itself. Descendants are destroyed by
  // Children.onEntityDestroyed and are neither stored nor restored, and the
  // restored entity's Children list was emptied during destruction.
  it.fails('BUG: undoing delete restores the whole deleted subtree', () => {
    createEntity();
    const group = createEntity();
    const child = createEntity();
    em.pushCommand(makeSetParentCommand(group, child));

    em.pushCommand(makeDestroyEntityCommand(group, focus));
    em.popCommand();

    expect(em.getEntities()).toContain(child);
    expect(em.getComponent(Children, group)?.children).toEqual([child]);
  });

  it('undo history is independent for every open scene tab', () => {
    createEntity();
    const firstSceneEntity = em.getEntities()[0];
    em.pushCommand(
      makeSetCommand(
        'renamed',
        (() => {
          em.addComponent(new Name('n'), firstSceneEntity);
          return em.getComponent(Name, firstSceneEntity)!;
        })(),
        'displayName',
      ),
    );

    em.createScene();
    em.popCommand(); // nothing to undo in the new tab

    expect(em.getComponent(Name, firstSceneEntity)?.displayName).toBe(
      'renamed',
    );

    em.currentScene = 0;
    em.popCommand();
    expect(em.getComponent(Name, firstSceneEntity)?.displayName).toBe('n');
  });
});
