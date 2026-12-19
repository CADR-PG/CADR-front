import { useQuery } from '@tanstack/react-query';
import { getMyOrders } from '../api/client';
import useUserStore from '../stores/useUserStore';

function useGetMyOrders(refetchInterval?: number | false) {
  const { isLoggedIn } = useUserStore();

  return useQuery({
    queryKey: ['shop', 'orders'],
    queryFn: getMyOrders,
    enabled: isLoggedIn,
    refetchOnMount: 'always',
    refetchInterval,
  });
}

export default useGetMyOrders;
