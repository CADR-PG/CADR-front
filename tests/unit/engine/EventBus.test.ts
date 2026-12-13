import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventBus, EventMessageData } from '@/engine/EventBus';

interface CollisionEvent extends EventMessageData {
  type: 'collisionEnter';
  other: string;
}

describe('EventBus', () => {
  beforeEach(() => {
    // singleton – start every test with no subscribers
    EventBus.instance.subscribers = {};
  });

  it('is a singleton', () => {
    expect(EventBus.instance).toBe(EventBus.instance);
  });

  it('delivers a published event to all subscribers of that type, in order', () => {
    const calls: string[] = [];
    EventBus.instance.subscribe('collisionEnter', () => calls.push('first'));
    EventBus.instance.subscribe('collisionEnter', () => calls.push('second'));

    EventBus.instance.publish<CollisionEvent>({
      data: { type: 'collisionEnter', other: 'wall' },
    });

    expect(calls).toEqual(['first', 'second']);
  });

  it('passes the event payload to the callback', () => {
    const cb = vi.fn();
    EventBus.instance.subscribe('collisionEnter', cb);
    const data: CollisionEvent = { type: 'collisionEnter', other: 'enemy' };

    EventBus.instance.publish({ data });

    expect(cb).toHaveBeenCalledWith(data);
  });

  it('does not deliver events of other types', () => {
    const cb = vi.fn();
    EventBus.instance.subscribe('collisionExit', cb);
    EventBus.instance.publish({ data: { type: 'collisionEnter' } });
    expect(cb).not.toHaveBeenCalled();
  });

  it('publishing with no subscribers is a no-op', () => {
    expect(() =>
      EventBus.instance.publish({ data: { type: 'animationFinished' } }),
    ).not.toThrow();
  });

  it('an exception in one subscriber does not stop the others', () => {
    const after = vi.fn();
    EventBus.instance.subscribe('contactForce', () => {
      throw new Error('user script bug');
    });
    EventBus.instance.subscribe('contactForce', after);

    EventBus.instance.publish({ data: { type: 'contactForce' } });

    expect(after).toHaveBeenCalledOnce();
    expect(console.error).toHaveBeenCalledWith(expect.any(Error));
  });
});
