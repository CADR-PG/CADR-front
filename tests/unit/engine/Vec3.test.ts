import { describe, expect, it } from 'vitest';
import { addVec3, subVec3 } from '@/engine/components/Transform';

describe('Vec3 helpers', () => {
  it('addVec3 adds component-wise', () => {
    expect(addVec3([1, 2, 3], [10, 20, 30])).toEqual([11, 22, 33]);
  });

  it('subVec3 subtracts component-wise', () => {
    expect(subVec3([10, 20, 30], [1, 2, 3])).toEqual([9, 18, 27]);
  });

  it('missing operands are treated leniently', () => {
    expect(addVec3(undefined, [1, 1, 1])).toEqual([1, 1, 1]);
    expect(addVec3([1, 1, 1], undefined)).toEqual([1, 1, 1]);
    expect(addVec3(undefined, undefined)).toEqual([0, 0, 0]);
    expect(subVec3([1, 1, 1], undefined)).toEqual([1, 1, 1]);
  });

  it('NOTE: subVec3(undefined, v) returns v, not -v', () => {
    // Documents current behaviour: the missing minuend is not treated as zero.
    expect(subVec3(undefined, [1, 2, 3])).toEqual([1, 2, 3]);
  });

  it('does not mutate its inputs', () => {
    const a: [number, number, number] = [1, 1, 1];
    addVec3(a, [1, 1, 1]);
    expect(a).toEqual([1, 1, 1]);
  });
});
