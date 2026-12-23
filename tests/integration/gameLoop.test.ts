/**
 * Integration: running a game (play mode)
 *   EntityManager.enterGame/exitGame -> ECS.start/update with user-style
 *   Systems -> deferred destruction (destroyTree) -> EventBus -> GameConsole
 *
 * Systems are written exactly like a user script would write them (extending
 * System and querying components by class or by string name).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { snapshot } from 'valtio';
import { resetECS, spawn } from '../helpers/ecs';
import { ECS } from '@/engine/ECS';
import { System } from '@/engine/System';
import { Entity, createEntity, destroyTree } from '@/engine/Entity';
import { EventBus, EventMessageData } from '@/engine/EventBus';
import GameConsole from '@/engine/GameConsole';
import { setParent } from '@/engine/Hierarchy';
import Transform, { addVec3, Vec3 } from '@/engine/components/Transform';
import Name from '@/engine/components/Name';
import NestedScene from '@/engine/components/NestedScene';
import { Component } from '@/engine/Component';
import { useConsoleStore } from '@/stores/consoleStore';
import UpdateData from '@/types/UpdateData';
import StartData from '@/types/StartData';

// ---- "user script" components & systems -----------------------------------
interface Velocity extends Component {
  name: 'Velocity';
  v: Vec3;
}
interface Lifetime extends Component {
  name: 'Lifetime';
  frames: number;
}

class MovementSystem extends System {
  constructor() {
    super(Transform, 'Velocity');
  }
  start() {}
  update(entities: Entity[]) {
    const em = ECS.instance.entityManager;
    for (const e of entities) {
      const t = em.getComponent(Transform, e)!;
      const { v } = em.getComponentS('Velocity', e) as Velocity;
      t.position = addVec3(t.position, v);
    }
  }
}

class LifetimeSystem extends System {
  constructor() {
    super('Lifetime');
  }
  start() {}
  update(entities: Entity[]) {
    const em = ECS.instance.entityManager;
    for (const e of entities) {
      const life = em.getComponentS('Lifetime', e) as Lifetime;
      life.frames--;
      if (life.frames <= 0) {
        GameConsole.log(`${em.getComponent(Name, e)?.displayName} expired`);
        destroyTree(e);
      }
    }
  }
}

const frame = {} as UpdateData;

describe('Game loop (integration)', () => {
  let ecs: ECS;
  let em: ECS['entityManager'];

  beforeEach(() => {
    ({ ecs, em } = resetECS());
    EventBus.instance.subscribers = {};
    useConsoleStore.setState({ logs: [] });
  });

  /** Builds the play-mode scene the way the editor would (fresh game scene). */
  function startGame() {
    em.enterGame();
    const root = createEntity();
    em.addComponent(new Name('Game'), root);
    ecs.registerSystem(new LifetimeSystem());
    ecs.registerSystem(new MovementSystem());
    ecs.isRunning = true;
    ecs.start({} as StartData);
    return root;
  }

  it('play mode runs on a separate scene; the edited scene is untouched afterwards', () => {
    const editorBox = spawn([0, 0, 0], 'Editor box');
    const editorState = structuredClone(snapshot(em.getComponents(editorBox)));

    startGame();
    const bullet = createEntity();
    em.addComponent(new Transform(), bullet);
    em.addComponent({ name: 'Velocity', v: [1, 0, 0] } as Velocity, bullet);
    for (let i = 0; i < 3; i++) ecs.update(frame);

    ecs.isRunning = false;
    em.exitGame();

    expect(em.getEntities()).toEqual([editorBox]);
    expect(structuredClone(snapshot(em.getComponents(editorBox)))).toEqual(
      editorState,
    );
  });

  it('systems move entities every frame based on their components', () => {
    startGame();
    const fast = createEntity();
    em.addComponent(new Transform(), fast);
    em.addComponent({ name: 'Velocity', v: [0, 2, 0] } as Velocity, fast);
    const still = createEntity();
    em.addComponent(new Transform([9, 9, 9]), still);

    for (let i = 0; i < 5; i++) ecs.update(frame);

    expect(em.getComponent(Transform, fast)?.position).toEqual([0, 10, 0]);
    expect(em.getComponent(Transform, still)?.position).toEqual([9, 9, 9]);
  });

  it('entities destroyed from a system disappear at the end of the frame and are logged', () => {
    startGame();
    const spark = createEntity();
    em.addComponent(new Name('Spark'), spark);
    em.addComponent({ name: 'Lifetime', frames: 2 } as Lifetime, spark);

    ecs.update(frame);
    expect(em.getEntities()).toContain(spark);
    ecs.update(frame);
    expect(em.getEntities()).not.toContain(spark);

    expect(useConsoleStore.getState().logs.map((l) => l.message)).toEqual([
      'Spark expired',
    ]);
  });

  it('destroying an entity inside a nested scene removes the whole prefab instance', () => {
    const root = startGame();
    const enemy = createEntity(); // prefab instance placeholder
    em.addComponent(new NestedScene('enemy-prefab'), enemy);
    const body = createEntity();
    const weapon = createEntity();
    setParent(enemy, body);
    setParent(body, weapon);
    em.addComponent({ name: 'Lifetime', frames: 1 } as Lifetime, weapon);

    ecs.update(frame);

    expect(em.getEntities()).toEqual([root]);
  });

  it('collision events published by physics reach subscribers registered by scripts', () => {
    interface Hit extends EventMessageData {
      type: 'collisionEnter';
      a: Entity;
      b: Entity;
    }
    startGame();
    const player = createEntity();
    em.addComponent(new Name('Player'), player);
    const coin = createEntity();
    em.addComponent(new Name('Coin'), coin);

    // "script": pick up coins on contact
    let collector: Entity | null = null;
    EventBus.instance.subscribe('collisionEnter', (data) => {
      const { a, b } = data as Hit;
      if (em.getComponent(Name, b)?.displayName === 'Coin') {
        collector = a;
        GameConsole.log('coin collected');
        destroyTree(b);
      }
    });

    // physics handler would publish this:
    EventBus.instance.publish<Hit>({
      data: { type: 'collisionEnter', a: player, b: coin },
    });
    ecs.update(frame);

    expect(collector).toBe(player);
    expect(em.getEntities()).not.toContain(coin);
    expect(useConsoleStore.getState().logs.slice(-1)[0]?.message).toBe(
      'coin collected',
    );
  });
});
