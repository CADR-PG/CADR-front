import '@testing-library/jest-dom/vitest';
import { beforeEach, vi } from 'vitest';

// The engine logs a lot (EventBus, commands, scene loading). Silence it so the
// test output only shows test results. Individual tests can still assert on
// these spies, e.g. `expect(console.error).toHaveBeenCalled()`.
beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'trace').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
