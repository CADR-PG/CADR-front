import {
  RapierRigidBody,
  RigidBody,
  useAfterPhysicsStep,
} from '@react-three/rapier';
import RBody from '../../engine/components/RigidBody';
import useEntityManager from '../../hooks/useEntityManager';
import ControllerProps from '../../types/ControllerProps';
import { JSX, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { useEditorContext } from '../../hooks/useEditorContext';
import usePhysicsHandlers from '../../hooks/usePhysicsHandlers';
import * as THREE from 'three';
import { ECS } from '../../engine/ECS';
import Transform from '../../engine/components/Transform';
import { useMeshContext } from '@/hooks/useMeshContext';
import {
  applyMatrixInPlace,
  computeWorldMatrix,
  flattenHierarchy,
  getWorldTransform,
  isInRigidBody,
} from '@/engine/Hierarchy';
import Parent from '@/engine/components/Parent';
import useTransformSync from '@/hooks/useTransformSync';
import Collider from '@/engine/components/Collider';
import ComponentNames from '@/data/ComponentNames';
import { Clone, useGLTF } from '@react-three/drei';
import GLTF from '@/engine/components/GLTF';
import useDownloadFile from '@/hooks/useDownloadFile';
import { normalizeUrl } from '@/engine/components/helpers/material';
import { notifyBodyReady } from '@/engine/Waiter';
import { ref } from 'valtio';

interface RigidBodyControllerProps {
  children: JSX.Element | JSX.Element[];
}

const p = new THREE.Vector3();
const r = new THREE.Quaternion();
const s = new THREE.Vector3();
const world = new THREE.Matrix4();
const local = new THREE.Matrix4();

function RigidBodyModel({ gltf }: { gltf: GLTF }) {
  const { data: modelUrl } = useDownloadFile(gltf.source);
  const model = useGLTF(
    modelUrl ? normalizeUrl(modelUrl) : '/error.glb',
    gltf.useDraco,
    gltf.useMeshOpt,
  );

  return <Clone object={model.scene ?? null} visible={false} />;
}

// NOTE: this component is a smoking pile of garbage. proceed with caution.
export default function RigidBodyController({
  entity,
  children,
}: ControllerProps & RigidBodyControllerProps) {
  const em = useEntityManager();
  const rigidBody = em.getComponent(RBody, entity);
  const rbWrite = ECS.instance.entityManager.getComponent(RBody, entity);
  const { running } = useEditorContext();
  const physicsHandlers = usePhysicsHandlers();
  // const { world } = useRapier();
  // world.forEachCollider((c) => console.log(c.radius()));
  const transformWrite = ECS.instance.entityManager.getComponent(
    Transform,
    entity,
  );
  const parent = em.getComponent(Parent, entity)?.entity;
  const { object: mesh } = useMeshContext();
  // component mounts on running, initial position will be overwritten
  // when starting the game again
  const [initial] = useState(() => getWorldTransform(entity));
  const objectRef = useRef<THREE.Object3D>(null);
  useTransformSync(entity, objectRef);

  // TODO: bad idea.....
  const gltf = em.getComponent(GLTF, entity);

  // sync Transform component with real transformation based on physics
  useAfterPhysicsStep(() => {
    if (
      !rigidBody ||
      !rbWrite ||
      !rbWrite.ref ||
      !running ||
      !transformWrite ||
      !mesh ||
      !initial
    ) {
      return;
    }

    const tr = rbWrite.ref.translation();
    const ro = rbWrite.ref.rotation();
    p.set(tr.x, tr.y, tr.z);
    r.set(ro.x, ro.y, ro.z, ro.w);
    s.fromArray(initial.scale);
    world.compose(p, r, s);

    if (parent) {
      computeWorldMatrix(parent, local).invert().multiply(world);
    } else {
      local.copy(world);
    }
    // game scene only, no undo history holds these arrays
    applyMatrixInPlace(transformWrite, local);

    // useTransformSync would do this too, but its useFrame may run before the
    // physics step, which would show the body one frame late
    mesh.position.copy(p);
    mesh.quaternion.copy(r);
    mesh.scale.copy(s);
  });

  const userData = useMemo(
    () => ({
      entity,
    }),
    [entity],
  );

  const setBodyRef = useCallback(
    (body: RapierRigidBody | null) => {
      if (rbWrite) rbWrite.ref = body ? ref(body) : null;
      if (body) notifyBodyReady(entity);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entity],
  );

  return rigidBody && running ? (
    <RigidBody
      {...physicsHandlers}
      name={entity}
      userData={userData}
      ref={setBodyRef}
      activeCollisionTypes={rigidBody.activeCollisionTypes}
      additionalSolverIterations={rigidBody.additionalSolverIterations}
      angularDamping={rigidBody.angularDamping}
      canSleep={rigidBody.canSleep}
      ccd={rigidBody.ccd}
      colliders={rigidBody.colliders === '' ? undefined : rigidBody.colliders}
      collisionGroups={rigidBody.collisionGroups}
      contactSkin={rigidBody.contactSkin}
      dominanceGroup={rigidBody.dominanceGroup}
      friction={rigidBody.friction}
      gravityScale={rigidBody.gravityScale}
      includeInvisible={true}
      mass={rigidBody.mass}
      restitution={rigidBody.restitution}
      sensor={rigidBody.sensor}
      softCcdPrediction={rigidBody.softCcdPrediction}
      type={rigidBody.type}
      position={initial.position}
      rotation={initial.rotation}
      scale={initial.scale}
      // linearVelocity={rigidBody.linearVelocity}
      lockRotations={rigidBody.lockRotations}
      lockTranslations={rigidBody.lockTranslations}
    >
      {gltf ? (
        <Suspense fallback={null}>
          <RigidBodyModel gltf={gltf} />
        </Suspense>
      ) : (
        <mesh geometry={mesh?.geometry} scale={[1, 1, 1]} visible={false} />
      )}
      {children}
      {flattenHierarchy(entity).map((collider) => {
        const c = ECS.instance.entityManager.getComponent(Collider, collider);
        if (!c || !c.element) return null;
        {
          /* const tr = getWorldTransformOmitRoot(collider); */
        }
        {
          /* const trp = getWorldTransform(collider); */
        }
        const colliderPos = ECS.instance.entityManager.getComponent(
          Transform,
          collider,
        );

        const ColliderComponent = ComponentNames[c.element];
        return (
          // making a new group is dumb I think but whatever
          <group
            position={colliderPos!.position}
            rotation={colliderPos!.rotation}
          >
            <ColliderComponent entity={collider} />
          </group>
        );
      })}
    </RigidBody>
  ) : !isInRigidBody(entity) ? (
    <object3D ref={objectRef} visible={false}>
      {children}
    </object3D>
  ) : null;
}
