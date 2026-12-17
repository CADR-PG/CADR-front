import { useMutation } from '@tanstack/react-query';
import { topUpWallet } from '../api/client';
import { useSnackbarStore } from '../stores/snackbarStore';
import { getErrorMessage } from '../utils/getErrorMessage';

function useTopUpWallet() {
  const { openSnackbar } = useSnackbarStore();

  return useMutation({
    mutationFn: topUpWallet,
    onSuccess: (response) => {
      window.location.assign(response.data.checkoutUrl);
    },
    onError: (err: unknown) => {
      openSnackbar(getErrorMessage(err, 'Failed to top up wallet'), 'error');
    },
  });
}

export default useTopUpWallet;
