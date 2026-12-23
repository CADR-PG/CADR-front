import { RoundConeCollider } from '@react-three/rapier';
import ControllerProps from '../../../types/ControllerProps';
import RoundCone from '../../../engine/components/colliders/RoundCone';
import usePhysicsHandlers from '../../../hooks/usePhysicsHandlers';
import usePhysics from '../../../hooks/usePhysics';

export default function RoundConeColliderController({
  entity,
}: ControllerProps) {
  const { params, args } = usePhysics<RoundCone>(entity);
  const physicsHandlers = usePhysicsHandlers();
  return (
    params && (
      <RoundConeCollider
        {...physicsHandlers}
        {...params}
        args={[args.halfHeight, args.radius, args.borderRadius]}
      />
    )
  );
}
