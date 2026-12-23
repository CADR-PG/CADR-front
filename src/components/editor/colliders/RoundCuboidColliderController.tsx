import { RoundCuboidCollider } from '@react-three/rapier';
import ControllerProps from '../../../types/ControllerProps';
import RoundCuboid from '../../../engine/components/colliders/RoundCuboid';
import usePhysicsHandlers from '../../../hooks/usePhysicsHandlers';
import usePhysics from '../../../hooks/usePhysics';

export default function RoundCuboidColliderController({
  entity,
}: ControllerProps) {
  const { params, args } = usePhysics<RoundCuboid>(entity);
  const physicsHandlers = usePhysicsHandlers();
  return (
    params && (
      <RoundCuboidCollider
        {...physicsHandlers}
        {...params}
        args={[
          args.halfWidth,
          args.halfHeight,
          args.halfDepth,
          args.borderRadius,
        ]}
      />
    )
  );
}
