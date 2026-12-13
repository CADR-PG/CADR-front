// @vitest-environment jsdom
/**
 * Integration: login flow
 *   useLogin (react-query) -> API -> router navigation / snackbar store
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReactNode } from 'react';
import { renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AxiosError } from 'axios';
import { userLogin } from '@/api/client';
import useLogin from '@/hooks/useLogin';
import { useSnackbarStore } from '@/stores/snackbarStore';

vi.mock('@/api/client', () => ({ userLogin: vi.fn() }));

function Location() {
  return <div data-testid="path">{useLocation().pathname}</div>;
}

function setup() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route
            path="*"
            element={
              <>
                {children}
                <Location />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
  return wrapper;
}

const credentials = { email: 'jan@pg.edu.pl', password: 'secret' };

describe('useLogin (integration)', () => {
  beforeEach(() => {
    useSnackbarStore.setState({ open: false, message: '' });
  });

  it('on success navigates to the dashboard', async () => {
    vi.mocked(userLogin).mockResolvedValue({ status: 200 } as never);
    const { result } = renderHook(() => useLogin(), { wrapper: setup() });

    result.current.mutate(credentials as never);

    await waitFor(() =>
      expect(screen.getByTestId('path')).toHaveTextContent('/dashboard'),
    );
    expect(vi.mocked(userLogin).mock.calls[0][0]).toEqual(credentials);
    expect(useSnackbarStore.getState().open).toBe(false);
  });

  it('on error shows the server message in the snackbar and stays on /login', async () => {
    const err = new AxiosError('401');
    err.response = { data: { message: 'Invalid credentials' } } as never;
    vi.mocked(userLogin).mockRejectedValue(err);
    const { result } = renderHook(() => useLogin(), { wrapper: setup() });

    result.current.mutate(credentials as never);

    await waitFor(() => expect(useSnackbarStore.getState().open).toBe(true));
    expect(useSnackbarStore.getState()).toMatchObject({
      message: 'Invalid credentials',
      severity: 'error',
    });
    expect(screen.getByTestId('path')).toHaveTextContent('/login');
  });

  it('falls back to a generic message when the server sends none', async () => {
    const err = new AxiosError('Network Error');
    err.response = { data: {} } as never;
    vi.mocked(userLogin).mockRejectedValue(err);
    const { result } = renderHook(() => useLogin(), { wrapper: setup() });

    result.current.mutate(credentials as never);

    await waitFor(() =>
      expect(useSnackbarStore.getState().message).toBe('Login failed'),
    );
  });
});
