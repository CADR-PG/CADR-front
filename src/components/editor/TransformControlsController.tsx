import { TransformControls } from '@react-three/drei';
import ControllerProps from '../../types/ControllerProps';
import { useEditorContext } from '../../hooks/useEditorContext';
import useEntityManager from '../../hooks/useEntityManager';
import Transform from '../../engine/components/Transform';
import { ECS } from '../../engine/ECS';
import * as THREE from 'three';
import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import Parent from '@/engine/components/Parent';
import useTransformSync from '@/hooks/useTransformSync';
import { applyMatrix, getWorldMatrix, toMatrix } from '@/engine/Hierarchy';
import { makeDragCommand } from '@/engine/Command';

const p = new THREE.Vector3();
const r = new THREE.Quaternion();
const s = new THREE.Vector3();
const e = new THREE.Euler();

export default function TransformControlsController({
  entity,
}: ControllerProps) {
  const [lDragged, lDrag] = useState(false);
  const em = useEntityManager();
  const transform = ECS.instance.entityManager.getComponent(Transform, entity);
  const { running, editingMode, focused, drag, dragged } = useEditorContext();
  const ref = useRef<THREE.Object3D>(null!);
  const parent = em.getComponent(Parent, entity)?.entity;

  // while dragging, TransformControls owns the object and writes back to ECS
  useTransformSync(entity, ref, { enabled: !dragged });

  useFrame((_) => {
    if (!dragged || !lDragged || !transform) return;

    ref.current.matrixWorld.decompose(p, r, s);
    e.setFromQuaternion(r, 'YXZ');
    const newT = new Transform(
      [p.x, p.y, p.z],
      [e.x, e.y, e.z],
      [s.x, s.y, s.z],
    );
    const world = toMatrix(newT);
    const local = parent
      ? getWorldMatrix(parent).invert().multiply(world)
      : world;
    applyMatrix(transform, local);
  });

  return (
    <>
      <object3D ref={ref} />

      {!running && focused === entity && (
        <TransformControls
          object={ref}
          mode={editingMode}
          onMouseDown={() => {
            drag(true);
            lDrag(true);
            if (transform) {
              const command = makeDragCommand(
                transform,
                transform.position,
                transform.rotation,
                transform.scale,
              );
              ECS.instance.entityManager.pushCommand(command);
            }
          }}
          onMouseUp={() => {
            drag(false);
            lDrag(false);
          }}
        />
      )}
    </>
  );
}
