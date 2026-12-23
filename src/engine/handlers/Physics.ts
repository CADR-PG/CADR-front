import {
  CollisionEnterPayload,
  CollisionPayload,
  ContactForcePayload,
} from '@react-three/rapier';
import { EventBus } from '../EventBus';
import {
  CollisionEnter,
  CollisionExit,
  ContactForce,
  IntersectEnter,
  IntersectExit,
} from '../events/Physics';

const physicsHandlers = {
  onCollisionEnter: (payload: CollisionEnterPayload) => {
    EventBus.instance.publish<CollisionEnter>({
      data: {
        type: 'collisionEnter',
        payload,
      },
    });
  },

  onCollisionExit: (payload: CollisionPayload) => {
    EventBus.instance.publish<CollisionExit>({
      data: {
        type: 'collisionExit',
        payload,
      },
    });
  },

  onIntersectionEnter: (payload: CollisionPayload) => {
    EventBus.instance.publish<IntersectEnter>({
      data: {
        type: 'intersectEnter',
        payload,
      },
    });
  },

  onIntersectionExit: (payload: CollisionPayload) => {
    EventBus.instance.publish<IntersectExit>({
      data: {
        type: 'intersectExit',
        payload,
      },
    });
  },
};

// Kept separate on purpose: Rapier emits contact force events for every
// touching pair on every step, so it's only attached while a script listens
// (see usePhysicsHandlers).
export const onContactForce = (payload: ContactForcePayload) => {
  EventBus.instance.publish<ContactForce>({
    data: {
      type: 'contactForce',
      payload,
    },
  });
};

export default physicsHandlers;
