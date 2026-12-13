/**
 * Component data contracts.
 *
 * Scenes are saved to the backend as JSON and loaded back as plain objects
 * (no classes). Every component and every "variant" data class (geometry,
 * light, material, collider) must therefore:
 *   - be constructible with default arguments,
 *   - survive a JSON round trip without losing information,
 *   - be identifiable by a unique string (`name` or `type`).
 * The variant classes are discovered automatically with import.meta.glob,
 * so new ones are covered without touching this file.
 */
import { describe, expect, it } from 'vitest';
import '@/data/Sdk'; // imports (and thus registers) almost all components
import { ECS } from '@/engine/ECS';
import Geometry from '@/engine/components/Geometry';
import Light from '@/engine/components/Light';
import Material from '@/engine/components/Material';
import Collider from '@/engine/components/Collider';
import { Component } from '@/engine/Component';

type DataClass = new () => { type: string };
type Module = { default: DataClass };

const variants = {
  geometries: import.meta.glob<Module>(
    '/src/engine/components/geometries/*.ts',
    { eager: true },
  ),
  lights: import.meta.glob<Module>('/src/engine/components/lights/*.ts', {
    eager: true,
  }),
  materials: import.meta.glob<Module>('/src/engine/components/materials/*.ts', {
    eager: true,
  }),
  colliders: import.meta.glob<Module>('/src/engine/components/colliders/*.ts', {
    eager: true,
  }),
};

const wrappers: Record<
  keyof typeof variants,
  new (data: { type: string }) => Component & {
    data: { type: string };
    element?: string;
  }
> = {
  geometries: Geometry,
  lights: Light,
  materials: Material,
  colliders: Collider,
};

const jsonRoundTrip = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe('Registered components', () => {
  const registry = Object.entries(ECS.instance.entityManager.mapNameToClass);

  it('the registry is not empty', () => {
    expect(registry.length).toBeGreaterThan(15);
  });

  it.each(registry)(
    '%s: default-constructible, registered under its own name, JSON-safe',
    (name, Cls) => {
      const instance = new Cls();
      expect(instance.name).toBe(name);
      expect(jsonRoundTrip(instance)).toEqual({ ...instance });
    },
  );
});

describe.each(Object.keys(variants) as (keyof typeof variants)[])(
  '%s data classes',
  (group) => {
    const classes = Object.entries(variants[group]).map(
      ([path, mod]) => [path.split('/').pop()!, mod.default] as const,
    );

    it('every file exports a class with a unique `type`', () => {
      const types = classes.map(([, Cls]) => new Cls().type);
      expect(types.every((t) => typeof t === 'string' && t.length > 0)).toBe(
        true,
      );
      expect(new Set(types).size).toBe(types.length);
    });

    it.each(classes)(
      '%s survives JSON round trip and is wrapped correctly',
      (_file, Cls) => {
        const data = new Cls();
        expect(jsonRoundTrip(data)).toEqual({ ...data });

        const component = new wrappers[group](data);
        // The wrapper copies the data and exposes its type as `element`,
        // which the inspector/renderer use to pick the right controller.
        expect(component.element).toBe(data.type);
        expect(component.data).toEqual({ ...data });
        expect(component.data).not.toBe(data);
      },
    );
  },
);
