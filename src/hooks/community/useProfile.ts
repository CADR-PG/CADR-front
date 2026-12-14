import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  changeMyAvatar,
  getMyUserProfile,
  getUserProfiles,
  getUserSettings,
  removeMyAvatar,
  updateMyUserProfile,
  updateUserSettings,
} from '../../api/community';
import { communityKeys } from './queryKeys';

export function useMyProfile() {
  return useQuery({
    queryKey: communityKeys.profile,
    queryFn: getMyUserProfile,
  });
}

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateMyUserProfile,
    onSuccess: (data) => queryClient.setQueryData(communityKeys.profile, data),
  });
}

export function useChangeAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changeMyAvatar,
    onSuccess: (data) => queryClient.setQueryData(communityKeys.profile, data),
  });
}

export function useRemoveAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeMyAvatar,
    onSuccess: (data) => queryClient.setQueryData(communityKeys.profile, data),
  });
}

export function useUserSettings() {
  return useQuery({
    queryKey: communityKeys.settings,
    queryFn: getUserSettings,
  });
}

export function useUpdateUserSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUserSettings,
    onSuccess: (data) => queryClient.setQueryData(communityKeys.settings, data),
  });
}

export function useUserSearch(search: string, page = 1) {
  return useQuery({
    queryKey: communityKeys.profiles(search, page),
    queryFn: () =>
      getUserProfiles({
        SearchPhrase: search || undefined,
        PageNumber: page,
        PageSize: 20,
      }),
    enabled: search.trim().length > 0,
  });
}
