import { useGoogleLogin } from '@react-oauth/google';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { userLoginWithGoogle } from '../api/client';
import { useSnackbarStore } from '../stores/snackbarStore';
import ServerError from '../types/ServerError';

/**
 * Google login using the popup authorization-code flow. The backend exchanges
 * the returned `code` using the `postmessage` redirect URI, so a popup flow
 * (not a full-page redirect) is required.
 */
export default function useLoginWithGoogle() {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbarStore();

  const { mutate, isPending } = useMutation({
    mutationFn: userLoginWithGoogle,
    onSuccess: () => {
      openSnackbar('Successfully logged in with Google!', 'success');
      navigate('/dashboard');
    },
    onError: (error: AxiosError<ServerError>) => {
      openSnackbar(
        error?.response?.data?.message || 'Failed to log in with Google',
        'error',
      );
    },
  });

  const login = useGoogleLogin({
    flow: 'auth-code',
    onSuccess: ({ code }) => mutate({ code }),
    onError: () => openSnackbar('Google authorization failed', 'error'),
    onNonOAuthError: (error) => {
      // e.g. popup closed by the user or blocked by the browser
      if (error.type === 'popup_failed_to_open') {
        openSnackbar('Allow popups to log in with Google', 'error');
      }
    },
  });

  return { login, isPending };
}
