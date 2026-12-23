import Collider, { ColliderData } from '../engine/components/Collider';
import Transform from '../engine/components/Transform';
import { Entity } from '../engine/Entity';
import useEntityManager from './useEntityManager';

export default function usePhysics<T extends ColliderData>(entity: Entity) {
  const em = useEntityManager();
  const c = em.getComponent(Collider, entity);
  // `has` instead of `getComponent` - reading the Transform from the snapshot
  // would re-render colliders on every transform change
  if (!em.has(Transform, entity) || !c) return {};

  return {
    params: {
      name: entity,
      position: c.position,
      rotation: c.rotation,
      scale: c.scale,
      activeCollisionTypes: c.activeCollisionTypes,
      collisionGroups: c.collisionGroups,
      contactSkin: c.contactSkin,
      friction: c.friction,
      frictionCombineRule: c.frictionCombineRule,
      mass: c.mass,
      restitution: c.restitution,
      sensor: c.sensor,
    },
    args: c.data as T,
  };
}
