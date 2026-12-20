import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addGroupChatMembers,
  createGroupChat,
  deleteGroupChat,
  demoteGroupChatMember,
  getChat,
  getChatMembers,
  getChatReadStates,
  getChats,
  getGroupChatMemberCandidates,
  getNewGroupChatMemberCandidates,
  leaveGroupChat,
  markChatAsRead,
  promoteGroupChatMember,
  removeGroupChatMember,
  renameGroupChat,
  startDirectChat,
} from '../../api/community';
import type {
  Chat,
  ChatId,
  ChatMessageId,
  UserId,
} from '../../types/Community';
import { communityKeys } from './queryKeys';

export function useChats() {
  return useQuery({
    queryKey: communityKeys.chats,
    queryFn: () => getChats({ PageSize: 100 }),
  });
}

export function useChat(chatId: ChatId | null) {
  return useQuery({
    queryKey: communityKeys.chat(chatId ?? ''),
    queryFn: () => getChat(chatId!),
    enabled: chatId !== null,
  });
}

export function useChatMembers(chatId: ChatId | null) {
  return useQuery({
    queryKey: communityKeys.members(chatId ?? ''),
    queryFn: () => getChatMembers(chatId!),
    enabled: chatId !== null,
  });
}

export function useChatReadStates(chatId: ChatId | null) {
  return useQuery({
    queryKey: communityKeys.readStates(chatId ?? ''),
    queryFn: () => getChatReadStates(chatId!),
    enabled: chatId !== null,
  });
}

export function useMemberCandidates(chatId: ChatId | null, search: string) {
  return useQuery({
    queryKey: communityKeys.candidates(chatId, search),
    queryFn: () =>
      chatId
        ? getGroupChatMemberCandidates(chatId, {
            SearchPhrase: search || undefined,
            PageSize: 30,
          })
        : getNewGroupChatMemberCandidates({
            SearchPhrase: search || undefined,
            PageSize: 30,
          }),
  });
}

export function upsertChat(
  queryClient: ReturnType<typeof useQueryClient>,
  chat: Chat,
) {
  queryClient.setQueryData<{ items: Chat[] }>(communityKeys.chats, (old) => {
    if (!old) return old;
    const exists = old.items.some((c) => c.id === chat.id);
    return {
      ...old,
      items: exists
        ? old.items.map((c) => (c.id === chat.id ? chat : c))
        : [chat, ...old.items],
    };
  });
  queryClient.setQueryData(communityKeys.chat(chat.id), chat);
}

export function useStartDirectChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startDirectChat,
    onSuccess: (chat) => {
      upsertChat(queryClient, chat);
      void queryClient.invalidateQueries({ queryKey: communityKeys.chats });
    },
  });
}

export function useCreateGroupChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGroupChat,
    onSuccess: (chat) => {
      upsertChat(queryClient, chat);
      void queryClient.invalidateQueries({ queryKey: communityKeys.chats });
    },
  });
}

export function useMarkChatAsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      chatId,
      messageId,
    }: {
      chatId: ChatId;
      messageId: ChatMessageId;
    }) => markChatAsRead(chatId, messageId),
    onSuccess: (_data, { chatId, messageId }) => {
      const patch = (chat: Chat): Chat =>
        chat.id === chatId
          ? { ...chat, lastReadMessageId: messageId, unreadMessagesCount: 0 }
          : chat;
      queryClient.setQueryData<{ items: Chat[] }>(communityKeys.chats, (old) =>
        old ? { ...old, items: old.items.map(patch) } : old,
      );
    },
  });
}

function useChatAdminMutation<TVariables>(
  fn: (variables: TVariables) => Promise<unknown>,
  chatIdOf: (variables: TVariables) => ChatId,
  refreshChats = false,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (_data, variables) => {
      const chatId = chatIdOf(variables);
      void queryClient.invalidateQueries({
        queryKey: communityKeys.members(chatId),
      });
      void queryClient.invalidateQueries({
        queryKey: communityKeys.chat(chatId),
      });
      if (refreshChats) {
        void queryClient.invalidateQueries({ queryKey: communityKeys.chats });
      }
    },
  });
}

export const useRenameGroupChat = () =>
  useChatAdminMutation(
    ({ chatId, name }: { chatId: ChatId; name: string }) =>
      renameGroupChat(chatId, name),
    (v) => v.chatId,
    true,
  );

export const useDeleteGroupChat = () =>
  useChatAdminMutation(
    ({ chatId }: { chatId: ChatId }) => deleteGroupChat(chatId),
    (v) => v.chatId,
    true,
  );

export const useLeaveGroupChat = () =>
  useChatAdminMutation(
    ({ chatId }: { chatId: ChatId }) => leaveGroupChat(chatId),
    (v) => v.chatId,
    true,
  );

export const useAddGroupMembers = () =>
  useChatAdminMutation(
    ({ chatId, memberIds }: { chatId: ChatId; memberIds: UserId[] }) =>
      addGroupChatMembers(chatId, memberIds),
    (v) => v.chatId,
  );

export const useRemoveGroupMember = () =>
  useChatAdminMutation(
    ({ chatId, memberId }: { chatId: ChatId; memberId: UserId }) =>
      removeGroupChatMember(chatId, memberId),
    (v) => v.chatId,
  );

export const usePromoteGroupMember = () =>
  useChatAdminMutation(
    ({ chatId, memberId }: { chatId: ChatId; memberId: UserId }) =>
      promoteGroupChatMember(chatId, memberId),
    (v) => v.chatId,
  );

export const useDemoteGroupMember = () =>
  useChatAdminMutation(
    ({ chatId, memberId }: { chatId: ChatId; memberId: UserId }) =>
      demoteGroupChatMember(chatId, memberId),
    (v) => v.chatId,
  );
