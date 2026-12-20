import { useMutation, useQueryClient } from '@tanstack/react-query';
import { setGamePrices } from '../api/client';
import { useSnackbarStore } from '../stores/snackbarStore';
import { getErrorMessage } from '../utils/getErrorMessage';
import { SetGamePricesData } from '../types/Shop';

function useSetGamePrices() {
  const queryClient = useQueryClient();
  const { openSnackbar } = useSnackbarStore();

  return useMutation({
    mutationFn: ({
      gameId,
      data,
    }: {
      gameId: string;
      data: SetGamePricesData;
    }) => setGamePrices(gameId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop'] });
      openSnackbar('Prices updated', 'success');
    },
    onError: (err: unknown) => {
      openSnackbar(getErrorMessage(err, 'Failed to update prices'), 'error');
    },
  });
}

export default useSetGamePrices;
