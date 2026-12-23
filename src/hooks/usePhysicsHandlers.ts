import { useSyncExternalStore } from 'react';
import { EventBus } from '@/engine/EventBus';
import physicsHandlers, { onContactForce } from '@/engine/handlers/Physics';

// both objects are module constants, so Rapier's event effects only re-run
// when contact force events actually get toggled
const withContactForce = { ...physicsHandlers, onContactForce };

const listen = (listener: () => void) => EventBus.instance.listen(listener);
const hasContactForce = () => EventBus.instance.hasSubscribers('contactForce');

// Contact force events fire for every touching pair on every physics step, so
// they're only enabled while some script actually subscribes to them.
export default function usePhysicsHandlers() {
  return useSyncExternalStore(listen, hasContactForce)
    ? withContactForce
    : physicsHandlers;
}
