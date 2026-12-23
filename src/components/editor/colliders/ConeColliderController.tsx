import ControllerProps from '../../../types/ControllerProps';
import Cone from '../../../engine/components/colliders/Cone';
import { ConeCollider } from '@react-three/rapier';
import usePhysicsHandlers from '../../../hooks/usePhysicsHandlers';
import usePhysics from '../../../hooks/usePhysics';

export default function ConeColliderController({ entity }: ControllerProps) {
  const { params, args } = usePhysics<Cone>(entity);
  const physicsHandlers = usePhysicsHandlers();
  return (
    params && (
      <ConeCollider
        {...physicsHandlers}
        {...params}
        args={[args.halfHeight, args.radius]}
      />
    )
  );
}
