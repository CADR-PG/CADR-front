import { useMutation, useQueryClient } from '@tanstack/react-query';
import { buyGame } from '../api/client';
import { useSnackbarStore } from '../stores/snackbarStore';
import { getErrorMessage } from '../utils/getErrorMessage';
import { PaymentMethod } from '../types/Shop';

type BuyGameVariables = {
  gameId: string;
  paymentMethod: PaymentMethod;
};

function useBuyGame() {
  const queryClient = useQueryClient();
  const { openSnackbar } = useSnackbarStore();

  return useMutation({
    mutationFn: ({ gameId, paymentMethod }: BuyGameVariables) =>
      buyGame(gameId, paymentMethod),
    onSuccess: (response) => {
      const checkoutUrl = response.data.checkoutUrl;
      if (checkoutUrl) {
        window.location.assign(checkoutUrl);
        return;
      }
      queryClient.invalidateQueries({ queryKey: ['shop', 'library'] });
      queryClient.invalidateQueries({ queryKey: ['shop', 'wallet'] });
      queryClient.invalidateQueries({ queryKey: ['shop', 'orders'] });
      openSnackbar('Game added to your library', 'success');
    },
    onError: (err: unknown) => {
      openSnackbar(getErrorMessage(err, 'Failed to buy game'), 'error');
    },
  });
}

export default useBuyGame;
