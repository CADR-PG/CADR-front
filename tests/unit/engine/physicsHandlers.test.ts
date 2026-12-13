import { beforeEach, describe, expect, it, vi } from 'vitest';
import physicsHandlers from '@/engine/handlers/Physics';
import { EventBus, EventMessageType } from '@/engine/EventBus';

describe('Physics handlers -> EventBus bridge', () => {
  beforeEach(() => {
    EventBus.instance.subscribers = {};
  });

  it.each([
    ['onCollisionEnter', 'collisionEnter'],
    ['onCollisionExit', 'collisionExit'],
    ['onIntersectionEnter', 'intersectEnter'],
    ['onIntersectionExit', 'intersectExit'],
    ['onContactForce', 'contactForce'],
  ] as const)(
    '%s publishes a "%s" event carrying the Rapier payload',
    (handler, type) => {
      const cb = vi.fn();
      EventBus.instance.subscribe(type as EventMessageType, cb);
      const payload = { target: {}, other: {} };

      (physicsHandlers[handler] as (p: unknown) => void)(payload);

      expect(cb).toHaveBeenCalledWith({ type, payload });
    },
  );
});
