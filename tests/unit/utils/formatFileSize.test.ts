import { describe, expect, it } from 'vitest';
import { formatFileSize } from '@/utils/formatFileSize';

describe('formatFileSize', () => {
  it.each([
    [0, '0 B'],
    [-5, '0 B'],
    [1, '1 B'],
    [1023, '1023 B'],
    [1024, '1.0 KB'],
    [1536, '1.5 KB'],
    [1024 ** 2, '1.0 MB'],
    [5.25 * 1024 ** 3, '5.3 GB'],
    [1024 ** 4, '1.0 TB'],
  ])('%d bytes -> %s', (bytes, expected) => {
    expect(formatFileSize(bytes)).toBe(expected);
  });

  it('caps the unit at TB for very large values', () => {
    expect(formatFileSize(2048 * 1024 ** 4)).toBe('2048.0 TB');
  });

  it('bytes are shown without decimals, larger units with one', () => {
    expect(formatFileSize(512)).not.toContain('.');
    expect(formatFileSize(2048)).toMatch(/^\d+\.\d KB$/);
  });
});
