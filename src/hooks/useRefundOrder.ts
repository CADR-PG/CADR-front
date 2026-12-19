import { useMutation, useQueryClient } from '@tanstack/react-query';
import { refundOrder } from '../api/client';
import { useSnackbarStore } from '../stores/snackbarStore';
import { getErrorMessage } from '../utils/getErrorMessage';

function useRefundOrder() {
  const queryClient = useQueryClient();
  const { openSnackbar } = useSnackbarStore();

  return useMutation({
    mutationFn: refundOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop'] });
      openSnackbar(
        'Refund requested. The order will update once Stripe confirms it',
        'success',
      );
    },
    onError: (err: unknown) => {
      openSnackbar(getErrorMessage(err, 'Failed to request refund'), 'error');
    },
  });
}

export default useRefundOrder;
