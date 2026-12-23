import { CylinderCollider } from '@react-three/rapier';
import ControllerProps from '../../../types/ControllerProps';
import Cylinder from '../../../engine/components/colliders/Cylinder';
import usePhysicsHandlers from '../../../hooks/usePhysicsHandlers';
import usePhysics from '../../../hooks/usePhysics';

export default function CylinderColliderController({
  entity,
}: ControllerProps) {
  const { params, args } = usePhysics<Cylinder>(entity);
  const physicsHandlers = usePhysicsHandlers();
  return (
    params && (
      <CylinderCollider
        {...physicsHandlers}
        {...params}
        args={[args.halfHeight, args.radius]}
      />
    )
  );
}
