import { AxiosError } from 'axios';
import type ServerError from '../types/ServerError';
import { useSnackbarStore } from '../stores/snackbarStore';

export function getErrorMessage(error: unknown, fallback: string) {
  const data = (error as AxiosError<ServerError>)?.response?.data;
  return data?.message || fallback;
}

export function notifyError(error: unknown, fallback = 'Something went wrong') {
  useSnackbarStore
    .getState()
    .openSnackbar(getErrorMessage(error, fallback), 'error');
}

export function notifySuccess(message: string) {
  useSnackbarStore.getState().openSnackbar(message, 'success');
}
