import { expect } from 'vitest';
import { ECS } from '@/engine/ECS';
import { GAME_SCENE } from '@/engine/EntityManager';
import { useEditorSettingsStore } from '@/stores/editorSettingsStore';
import Transform, { Vec3 } from '@/engine/components/Transform';
import Name from '@/engine/components/Name';
import { Entity } from '@/engine/Entity';

/**
 * ECS and EntityManager are singletons (by design of the engine). Tests must
 * not leak state into each other, so before every test we bring the manager
 * back to the state right after construction: exactly one empty scene,
 * no game scene, no systems. The component registry (`mapNameToClass`) is
 * kept, because components register themselves once on module import.
 */
export function resetECS() {
  const ecs = ECS.instance;
  const em = ecs.entityManager;

  ecs.clearSystems();
  ecs.isRunning = false;

  em.scenes.splice(0, em.scenes.length);
  em.game.entities = {};
  em.game.root = null;
  em.game.history = [];
  em.currentScene = 0;
  em.savedScene = GAME_SCENE;
  em.sceneId = 0;
  em.toDestroy = [];
  em.refs = {};
  em.animations = {};

  useEditorSettingsStore.setState({ scenes: [], game: null });
  em.createScene();

  return { ecs, em };
}

/** Creates an entity with a Transform (and optionally a Name). */
export function spawn(
  position: Vec3 = [0, 0, 0],
  name?: string,
  rotation: Vec3 = [0, 0, 0],
  scale: Vec3 = [1, 1, 1],
): Entity {
  const em = ECS.instance.entityManager;
  const e = em.createEntity();
  em.addComponent(new Transform(position, rotation, scale), e);
  if (name !== undefined) em.addComponent(new Name(name), e);
  return e;
}

/** Element-wise toBeCloseTo for Vec3 (floating point after matrix math). */
export function expectVec3Close(
  actual: number[],
  expected: number[],
  digits = 5,
) {
  expect(actual).toHaveLength(3);
  actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i], digits));
}
