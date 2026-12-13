import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  acceptFriendRequest,
  blockUser,
  cancelFriendRequest,
  declineFriendRequest,
  getBlockedUsers,
  getFriends,
  getIncomingFriendRequests,
  getOutgoingFriendRequests,
  removeFriend,
  sendFriendRequest,
  unblockUser,
} from '../../api/community';
import { communityKeys } from './queryKeys';

export function useFriends(search = '') {
  return useQuery({
    queryKey: [...communityKeys.friends, search],
    queryFn: () =>
      getFriends({ SearchPhrase: search || undefined, PageSize: 100 }),
  });
}

export function useIncomingRequests() {
  return useQuery({
    queryKey: communityKeys.incoming,
    queryFn: () => getIncomingFriendRequests({ PageSize: 100 }),
  });
}

export function useOutgoingRequests() {
  return useQuery({
    queryKey: communityKeys.outgoing,
    queryFn: () => getOutgoingFriendRequests({ PageSize: 100 }),
  });
}

export function useBlockedUsers() {
  return useQuery({
    queryKey: communityKeys.blocked,
    queryFn: () => getBlockedUsers({ PageSize: 100 }),
  });
}

function useRelationsMutation<TVariables, TResult>(
  fn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: communityKeys.friends });
      void queryClient.invalidateQueries({ queryKey: communityKeys.incoming });
      void queryClient.invalidateQueries({ queryKey: communityKeys.outgoing });
      void queryClient.invalidateQueries({ queryKey: communityKeys.blocked });
      void queryClient.invalidateQueries({
        queryKey: [...communityKeys.all, 'profiles'],
      });
    },
  });
}

export const useSendFriendRequest = () =>
  useRelationsMutation(sendFriendRequest);
export const useAcceptFriendRequest = () =>
  useRelationsMutation(acceptFriendRequest);
export const useDeclineFriendRequest = () =>
  useRelationsMutation(declineFriendRequest);
export const useCancelFriendRequest = () =>
  useRelationsMutation(cancelFriendRequest);
export const useRemoveFriend = () => useRelationsMutation(removeFriend);
export const useBlockUser = () => useRelationsMutation(blockUser);
export const useUnblockUser = () => useRelationsMutation(unblockUser);
