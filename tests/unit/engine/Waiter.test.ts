import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetECS } from '../../helpers/ecs';
import {
  clearBodyWaiters,
  notifyBodyReady,
  waitForBody,
} from '@/engine/Waiter';
import RBody from '@/engine/components/RigidBody';
import { RapierRigidBody } from '@react-three/rapier';

const fakeBody = (valid = true) =>
  ({ isValid: () => valid }) as unknown as RapierRigidBody;

describe('Waiter (waiting for physics bodies to mount)', () => {
  let em: ReturnType<typeof resetECS>['em'];

  beforeEach(() => {
    em = resetECS().em;
    clearBodyWaiters();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves immediately when the RigidBody already has a valid ref', async () => {
    const e = em.createEntity();
    const body = fakeBody();
    em.addComponent(Object.assign(new RBody(), { ref: body }), e);

    const result = await waitForBody(e);
    // The component lives in a valtio proxy, so we get a proxied view of the
    // same object – compare by its members, not by reference.
    expect(result.isValid).toBe(body.isValid);
    expect(result.isValid()).toBe(true);
  });

  it('waits for notifyBodyReady when the body is not mounted yet', async () => {
    const e = em.createEntity();
    const promise = waitForBody(e);
    const body = fakeBody();

    notifyBodyReady(e, body);

    await expect(promise).resolves.toBe(body);
  });

  it('an invalid (already removed) ref is not returned', async () => {
    const e = em.createEntity();
    em.addComponent(Object.assign(new RBody(), { ref: fakeBody(false) }), e);
    const promise = waitForBody(e);
    const fresh = fakeBody();
    notifyBodyReady(e, fresh);
    await expect(promise).resolves.toBe(fresh);
  });

  it('resolves all concurrent waiters for the same entity', async () => {
    const e = em.createEntity();
    const p1 = waitForBody(e);
    const p2 = waitForBody(e);
    const body = fakeBody();
    notifyBodyReady(e, body);
    await expect(Promise.all([p1, p2])).resolves.toEqual([body, body]);
  });

  it('rejects after the timeout', async () => {
    const e = em.createEntity();
    const promise = waitForBody(e, 500);
    vi.advanceTimersByTime(500);
    await expect(promise).rejects.toThrow(/not mounted/);
  });

  it('notifying an entity nobody waits for is harmless', () => {
    expect(() => notifyBodyReady('nobody', fakeBody())).not.toThrow();
  });
});
