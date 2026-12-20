import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import {
  deleteChatMessage,
  editChatMessage,
  getChatMessages,
  getPinnedMessages,
  pinChatMessage,
  sendChatMessage,
  unpinChatMessage,
} from '../../api/community';
import { ChatMessageType } from '../../types/Community';
import type {
  ChatId,
  ChatMessage,
  ChatMessageId,
  ChatMessagePin,
  CursorPaginated,
  GetChatMessagesResponse,
  UserProfileSummary,
} from '../../types/Community';
import { communityKeys } from './queryKeys';

type MessagesData = InfiniteData<GetChatMessagesResponse, ChatMessageId | null>;

export function useChatMessages(chatId: ChatId | null) {
  return useInfiniteQuery({
    queryKey: communityKeys.messages(chatId ?? ''),
    queryFn: ({ pageParam }) =>
      getChatMessages(chatId!, {
        Before: pageParam ?? undefined,
        Limit: 50,
      }),
    initialPageParam: null as ChatMessageId | null,
    getNextPageParam: (lastPage) =>
      lastPage.messages.length >= 50
        ? lastPage.messages[lastPage.messages.length - 1].id
        : undefined,
    enabled: chatId !== null,
  });
}

export function usePinnedMessages(chatId: ChatId | null) {
  return useQuery({
    queryKey: communityKeys.pinned(chatId ?? ''),
    queryFn: () => getPinnedMessages(chatId!, { PageSize: 50 }),
    enabled: chatId !== null,
  });
}

export function compareIds(a: string, b: string) {
  if (a.length !== b.length) return a.length - b.length;
  return a < b ? -1 : a > b ? 1 : 0;
}

export function patchMessages(
  queryClient: QueryClient,
  chatId: ChatId,
  patch: (messages: ChatMessage[]) => ChatMessage[],
) {
  queryClient.setQueryData<MessagesData>(
    communityKeys.messages(chatId),
    (old) => {
      if (!old) return old;
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          messages: patch(page.messages),
        })),
      };
    },
  );
}

export function insertMessage(
  queryClient: QueryClient,
  chatId: ChatId,
  message: ChatMessage,
  clientMessageId?: string | null,
) {
  queryClient.setQueryData<MessagesData>(
    communityKeys.messages(chatId),
    (old) => {
      if (!old) return old;
      const exists = old.pages.some((p) =>
        p.messages.some(
          (m) =>
            m.id === message.id ||
            (clientMessageId && m.id === clientMessageId),
        ),
      );
      if (exists) {
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            messages: page.messages.map((m) =>
              m.id === message.id ||
              (clientMessageId && m.id === clientMessageId)
                ? message
                : m,
            ),
          })),
        };
      }
      const [first, ...rest] = old.pages;
      return {
        ...old,
        pages: [{ ...first, messages: [message, ...first.messages] }, ...rest],
      };
    },
  );
}

export function useSendMessage(
  chatId: ChatId,
  me: UserProfileSummary | undefined,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      content,
      repliedMessageId,
      clientMessageId,
    }: {
      content: string;
      repliedMessageId?: ChatMessageId | null;
      clientMessageId: string;
    }) =>
      sendChatMessage(chatId, { content, repliedMessageId, clientMessageId }),
    onMutate: ({ content, clientMessageId }) => {
      if (!me) return;
      insertMessage(queryClient, chatId, {
        id: clientMessageId,
        type: ChatMessageType.User,
        eventType: null,
        content,
        senderId: me.userId,
        sender: me,
        sentAt: new Date().toISOString(),
        editedAt: null,
        deletedAt: null,
        referencedMessage: null,
      });
    },
    onSuccess: (message, { clientMessageId }) =>
      insertMessage(queryClient, chatId, message, clientMessageId),
    onError: (_error, { clientMessageId }) =>
      patchMessages(queryClient, chatId, (messages) =>
        messages.filter((m) => m.id !== clientMessageId),
      ),
  });
}

export function useEditMessage(chatId: ChatId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      messageId,
      content,
    }: {
      messageId: ChatMessageId;
      content: string;
    }) => editChatMessage(chatId, messageId, content),
    onSuccess: (message) =>
      patchMessages(queryClient, chatId, (messages) =>
        messages.map((m) => (m.id === message.id ? message : m)),
      ),
  });
}

export function useDeleteMessage(chatId: ChatId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: ChatMessageId) =>
      deleteChatMessage(chatId, messageId),
    onSuccess: (_data, messageId) =>
      patchMessages(queryClient, chatId, (messages) =>
        messages.map((m) =>
          m.id === messageId
            ? { ...m, content: null, deletedAt: new Date().toISOString() }
            : m,
        ),
      ),
  });
}

export function usePinMessage(chatId: ChatId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: ChatMessageId) => pinChatMessage(chatId, messageId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: communityKeys.pinned(chatId) }),
  });
}

export function useUnpinMessage(chatId: ChatId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: ChatMessageId) =>
      unpinChatMessage(chatId, messageId),
    onSuccess: (_data, messageId) =>
      queryClient.setQueryData<CursorPaginated<ChatMessagePin>>(
        communityKeys.pinned(chatId),
        (old) =>
          old
            ? {
                ...old,
                items: old.items.filter((p) => p.message.id !== messageId),
              }
            : old,
      ),
  });
}
