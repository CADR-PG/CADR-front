import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import useGetMyOrders from './useGetMyOrders';
import { OrderItem } from '../types/Shop';

const pendingStatuses = ['Created', 'Processing'];

function usePaymentStatus() {
  const queryClient = useQueryClient();
  const orders = useGetMyOrders(2000);

  const latest: OrderItem | undefined = (orders.data?.data || []).find(
    (order) => order.paidWithStripe,
  );
  const isPending = !latest || pendingStatuses.includes(latest.status);

  useEffect(() => {
    if (!latest || isPending) return;
    queryClient.invalidateQueries({ queryKey: ['shop', 'library'] });
    queryClient.invalidateQueries({ queryKey: ['shop', 'wallet'] });
  }, [latest, isPending, queryClient]);

  return { order: latest, isPending, isLoading: orders.isPending };
}

export default usePaymentStatus;
