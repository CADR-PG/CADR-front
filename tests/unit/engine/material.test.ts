import { describe, expect, it } from 'vitest';
import {
  normalizeUrl,
  normalizeUrlRaw,
} from '@/engine/components/helpers/material';

const AZURITE = 'http://cadr.azurite:10000/devstoreaccount1/assets/tex.png';

describe('normalizeUrl / normalizeUrlRaw', () => {
  it('returns a 1x1 transparent PNG placeholder when there is no file', () => {
    expect(normalizeUrl(undefined)).toMatch(/^data:image\/png;base64,/);
    expect(normalizeUrlRaw(undefined)).toMatch(/^data:image\/png;base64,/);
  });

  it('in DEV mode rewrites the local Azurite storage host to the Vite proxy prefix', () => {
    // Vitest runs with import.meta.env.DEV === true
    expect(import.meta.env.DEV).toBe(true);
    // NOTE: the trailing "/" of the host is consumed by the replacement, so the
    // result is "/azurite" + path WITHOUT a separating slash. The Vite proxy
    // still matches the "/azurite" prefix, but this is inconsistent with
    // uploadFileStorage() in api/client.ts, which keeps the slash.
    const expected = '/azuritedevstoreaccount1/assets/tex.png';
    expect(normalizeUrl({ data: { downloadUrl: AZURITE } })).toBe(expected);
    expect(normalizeUrlRaw({ downloadUrl: AZURITE })).toBe(expected);
  });

  it('leaves non-Azurite URLs untouched', () => {
    const url = 'https://cdn.example.com/a.glb';
    expect(normalizeUrlRaw({ downloadUrl: url })).toBe(url);
  });
});
