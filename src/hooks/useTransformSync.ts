import { RefObject, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Euler, Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import { Entity } from '@/engine/Entity';
import { computeWorldMatrix } from '@/engine/Hierarchy';

type Target = RefObject<Object3D | null> | Object3D | null;

interface TransformSyncOptions {
  // skip syncing, e.g. while TransformControls owns the object
  enabled?: boolean;
  // cameras ignore rotation around Z
  ignoreRoll?: boolean;
}

// Shared temporaries, so syncing every frame doesn't allocate.
const world = new Matrix4();
const p = new Vector3();
const q = new Quaternion();
const s = new Vector3();
const e = new Euler();

// Reads the entity's world transform straight from the ECS proxy (not a
// snapshot) and writes it to the object every frame, so transform changes
// don't re-render React components.
export default function useTransformSync(
  entity: Entity,
  target: Target,
  { enabled = true, ignoreRoll = false }: TransformSyncOptions = {},
) {
  const sync = () => {
    const object = target && 'current' in target ? target.current : target;
    if (!enabled || !object) return;

    computeWorldMatrix(entity, world).decompose(p, q, s);
    e.setFromQuaternion(q, 'YXZ');
    object.position.copy(p);
    object.rotation.set(e.x, e.y, ignoreRoll ? 0 : e.z, 'YXZ');
    object.scale.copy(s);
  };

  useFrame(sync);

  // apply right after mount / re-render, so the object never shows up
  // with a default transform before the next frame
  useLayoutEffect(() => {
    sync();
  });
}
