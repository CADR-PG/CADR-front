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

  // notifyBodyReady(entity) no longer receives the body – it re-reads
  // RigidBody.ref in a microtask, so the ref has to be mounted on the
  // component first (as RigidBodyController's ref callback does).
  const mount = (e: string, body: RapierRigidBody) =>
    em.addComponent(Object.assign(new RBody(), { ref: body }), e);

  it('waits for notifyBodyReady when the body is not mounted yet', async () => {
    const e = em.createEntity();
    const promise = waitForBody(e);
    const body = fakeBody();

    mount(e, body);
    notifyBodyReady(e);

    const result = await promise;
    expect(result.isValid).toBe(body.isValid);
  });

  it('an invalid (already removed) ref is not returned', async () => {
    const e = em.createEntity();
    mount(e, fakeBody(false));
    const promise = waitForBody(e);
    const fresh = fakeBody();

    // addComponent won't overwrite an existing component – swap the ref in
    // place, the same way RigidBodyController's ref callback does.
    em.getComponent(RBody, e)!.ref = fresh;
    notifyBodyReady(e);

    const result = await promise;
    expect(result.isValid).toBe(fresh.isValid);
    expect(result.isValid()).toBe(true);
  });

  it('does not resolve while the mounted ref is still invalid', async () => {
    const e = em.createEntity();
    const promise = waitForBody(e, 500);
    mount(e, fakeBody(false));
    notifyBodyReady(e);

    // Let the microtask run – the waiter must still be pending, so it
    // eventually hits the timeout instead of resolving with a dead body.
    await Promise.resolve();
    vi.advanceTimersByTime(500);
    await expect(promise).rejects.toThrow(/not mounted/);
  });

  it('resolves all concurrent waiters for the same entity', async () => {
    const e = em.createEntity();
    const p1 = waitForBody(e);
    const p2 = waitForBody(e);
    const body = fakeBody();

    mount(e, body);
    notifyBodyReady(e);

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.isValid).toBe(body.isValid);
    expect(r2.isValid).toBe(body.isValid);
  });

  it('rejects after the timeout', async () => {
    const e = em.createEntity();
    const promise = waitForBody(e, 500);
    vi.advanceTimersByTime(500);
    await expect(promise).rejects.toThrow(/not mounted/);
  });

  it('notifying an entity nobody waits for is harmless', () => {
    expect(() => notifyBodyReady('nobody')).not.toThrow();
  });
});
