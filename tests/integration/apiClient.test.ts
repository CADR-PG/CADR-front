/**
 * Integration: HTTP client token refresh
 *   axios instance -> response interceptor -> /users/refresh -> retry
 *
 * The network is replaced by a custom axios adapter (a function that receives
 * the request config and returns a response), so the real interceptor and the
 * real endpoint functions from api/client.ts are exercised.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type {
  AxiosAdapter,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { AxiosError } from 'axios';
import {
  apiClient,
  apiUrl,
  fetchUser,
  getProjectAssets,
  renameFile,
} from '@/api/client';

type Route = (config: InternalAxiosRequestConfig) => [number, unknown];

const calls: string[] = [];
let route: Route;
const originalAdapter = apiClient.defaults.adapter;

const adapter: AxiosAdapter = async (config) => {
  calls.push(`${config.method?.toUpperCase()} ${config.url}`);
  const [status, data] = route(config);
  const response = {
    data,
    status,
    statusText: String(status),
    headers: {},
    config,
  } as AxiosResponse;
  if (status >= 400) {
    throw new AxiosError(
      `HTTP ${status}`,
      undefined,
      config,
      undefined,
      response,
    );
  }
  return response;
};

describe('API client (integration)', () => {
  beforeEach(() => {
    calls.length = 0;
    apiClient.defaults.adapter = adapter;
  });
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it('uses the Vite proxy prefix in development and sends cookies', () => {
    expect(apiUrl).toBe('/api');
    expect(apiClient.defaults.withCredentials).toBe(true);
  });

  it('endpoint helpers build the expected URLs and bodies', async () => {
    let body: unknown;
    route = (c) => {
      body = c.data;
      return [200, {}];
    };
    await getProjectAssets('p1');
    await renameFile('p1', 'f1', 'new.png');

    expect(calls).toEqual([
      'GET /projects/p1/assets',
      'POST /projects/p1/assets/files/f1/rename',
    ]);
    expect(JSON.parse(body as string)).toEqual({ name: 'new.png' });
  });

  it('on 401 refreshes the session and transparently retries the request', async () => {
    let refreshed = false;
    route = (c) => {
      if (c.url === '/users/refresh') {
        refreshed = true;
        return [200, {}];
      }
      return refreshed ? [200, { email: 'a@b.pl' }] : [401, {}];
    };

    const res = await fetchUser();

    expect(res.data).toEqual({ email: 'a@b.pl' });
    expect(calls).toEqual([
      'GET /users/me',
      'POST /users/refresh',
      'GET /users/me',
    ]);
  });

  it('non-401 errors are passed to the caller without a refresh', async () => {
    route = () => [500, { message: 'boom' }];

    await expect(fetchUser()).rejects.toMatchObject({
      response: { status: 500 },
    });
    expect(calls).toEqual(['GET /users/me']);
  });

  it('when refresh itself fails (expired session) the caller gets an error', async () => {
    route = (c) => (c.url === '/users/refresh' ? [403, {}] : [401, {}]);

    await expect(fetchUser()).rejects.toBeInstanceOf(AxiosError);
    expect(calls).toEqual(['GET /users/me', 'POST /users/refresh']);
  });

  it('BUG/RISK: if /users/refresh answers 401 the interceptor refreshes recursively', async () => {
    // The refresh request goes through the same interceptor, so a 401 from
    // /users/refresh triggers another refresh, and so on. We stop the loop
    // artificially after 5 attempts by answering 403.
    let refreshCalls = 0;
    route = (c) => {
      if (c.url === '/users/refresh') {
        refreshCalls++;
        return refreshCalls < 5 ? [401, {}] : [403, {}];
      }
      return [401, {}];
    };

    await expect(fetchUser()).rejects.toBeInstanceOf(AxiosError);
    // Expected behaviour would be exactly 1 refresh attempt
    expect(refreshCalls).toBe(5);
  });
});
