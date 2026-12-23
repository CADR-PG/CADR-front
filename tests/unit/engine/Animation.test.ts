import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LoopOnce, LoopRepeat } from 'three';
import { resetECS } from '../../helpers/ecs';
import {
  notifyAnimationReady,
  playAnimation,
  stopAllAnimations,
  stopAnimation,
  waitForAnimation,
} from '@/engine/Animation';
import { useAnimationStore } from '@/stores/animationStore';

// Lightweight stand-in for THREE.AnimationAction – only the used API.
function fakeAction() {
  return { play: vi.fn(), stop: vi.fn(), setLoop: vi.fn() };
}

describe('Animation', () => {
  let em: ReturnType<typeof resetECS>['em'];

  beforeEach(() => {
    em = resetECS().em;
    useAnimationStore.setState({ playing: {}, clips: {} });
  });

  afterEach(() => vi.useRealTimers());

  it('playAnimation stops other clips, sets loop mode and plays the requested one', async () => {
    const e = em.createEntity();
    const walk = fakeAction();
    const run = fakeAction();
    em.animations[e] = { walk, run } as never;

    await playAnimation('run', e);

    expect(walk.stop).toHaveBeenCalled();
    expect(run.setLoop).toHaveBeenCalledWith(LoopOnce, 1);
    expect(run.play).toHaveBeenCalled();
    expect(useAnimationStore.getState().playing[e]).toBe('run');
  });

  it('looping animations repeat infinitely', async () => {
    const e = em.createEntity();
    const idle = fakeAction();
    em.animations[e] = { idle } as never;

    await playAnimation('idle', e, LoopRepeat);

    expect(idle.setLoop).toHaveBeenCalledWith(LoopRepeat, Infinity);
  });

  it('playAnimation waits until the model registers its animations', async () => {
    const e = em.createEntity();
    const jump = fakeAction();
    const promise = playAnimation('jump', e);

    notifyAnimationReady(e, { jump } as never);
    await promise;

    expect(jump.play).toHaveBeenCalled();
  });

  it('waitForAnimation rejects after the timeout', async () => {
    vi.useFakeTimers();
    const e = em.createEntity();
    const promise = waitForAnimation(e, 100);
    vi.advanceTimersByTime(100);
    await expect(promise).rejects.toThrow(/not mounted/);
  });

  it('stopAnimation stops a clip and clears the playing state', () => {
    const e = em.createEntity();
    const walk = fakeAction();
    em.animations[e] = { walk } as never;
    useAnimationStore.getState().setPlaying('walk', e);

    stopAnimation('walk', e);

    expect(walk.stop).toHaveBeenCalled();
    expect(useAnimationStore.getState().playing[e]).toBeNull();
  });

  it('stopAllAnimations stops every clip of every entity in the scene', () => {
    const a = em.createEntity();
    const b = em.createEntity();
    em.createEntity(); // entity without animations
    const clips = [fakeAction(), fakeAction(), fakeAction()];
    em.animations[a] = { x: clips[0], y: clips[1] } as never;
    em.animations[b] = { z: clips[2] } as never;

    stopAllAnimations();

    clips.forEach((c) => expect(c.stop).toHaveBeenCalled());
    expect(useAnimationStore.getState().playing).toEqual({
      [a]: null,
      [b]: null,
    });
  });
});
