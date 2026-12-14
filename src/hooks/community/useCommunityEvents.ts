import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiUrl } from '../../api/client';
import type {
  Chat,
  ChatMessageCreatedEvent,
  ChatMessageDeletedEvent,
  ChatMessagePinnedEvent,
  ChatMessageUnpinnedEvent,
  ChatMessageUpdatedEvent,
  ChatParticipantReadState,
  ChatReadStateChangedEvent,
  CursorPaginated,
  ChatMessagePin,
  Listed,
} from '../../types/Community';
import { communityKeys } from './queryKeys';
import { upsertChat } from './useChats';
import { insertMessage, patchMessages } from './useMessages';

function useCommunityEvents(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) return;

    const source = new EventSource(`${apiUrl}/community/events`, {
      withCredentials: true,
    });

    const listen = <T>(name: string, handler: (data: T) => void) => {
      source.addEventListener(name, (event) => {
        try {
          handler(JSON.parse((event as MessageEvent<string>).data) as T);
        } catch {
          return;
        }
      });
    };

    source.addEventListener('ready', () => {
      void queryClient.invalidateQueries({ queryKey: communityKeys.all });
    });

    listen<Chat>('chat.created', (chat) => upsertChat(queryClient, chat));
    listen<Chat>('chat.joined', (chat) => upsertChat(queryClient, chat));

    listen<ChatMessageCreatedEvent>('chat.message.created', (event) => {
      insertMessage(
        queryClient,
        event.chatId,
        event.message,
        event.clientMessageId,
      );
      void queryClient.invalidateQueries({ queryKey: communityKeys.chats });
    });

    listen<ChatMessageUpdatedEvent>('chat.message.updated', (event) => {
      patchMessages(queryClient, event.chatId, (messages) =>
        messages.map((m) => (m.id === event.message.id ? event.message : m)),
      );
      void queryClient.invalidateQueries({ queryKey: communityKeys.chats });
      void queryClient.invalidateQueries({
        queryKey: communityKeys.pinned(event.chatId),
      });
    });

    listen<ChatMessageDeletedEvent>('chat.message.deleted', (event) => {
      patchMessages(queryClient, event.chatId, (messages) =>
        messages.map((m) =>
          m.id === event.messageId
            ? { ...m, content: null, deletedAt: event.deletedAt }
            : m,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: communityKeys.chats });
      void queryClient.invalidateQueries({
        queryKey: communityKeys.pinned(event.chatId),
      });
    });

    listen<ChatMessagePinnedEvent>('chat.message.pinned', (event) => {
      insertMessage(queryClient, event.chatId, event.eventMessage);
      queryClient.setQueryData<CursorPaginated<ChatMessagePin>>(
        communityKeys.pinned(event.chatId),
        (old) =>
          old && !old.items.some((p) => p.message.id === event.pin.message.id)
            ? { ...old, items: [event.pin, ...old.items] }
            : old,
      );
      void queryClient.invalidateQueries({ queryKey: communityKeys.chats });
    });

    listen<ChatMessageUnpinnedEvent>('chat.message.unpinned', (event) => {
      queryClient.setQueryData<CursorPaginated<ChatMessagePin>>(
        communityKeys.pinned(event.chatId),
        (old) =>
          old
            ? {
                ...old,
                items: old.items.filter(
                  (p) => p.message.id !== event.messageId,
                ),
              }
            : old,
      );
    });

    listen<ChatReadStateChangedEvent>('chat.read-state', (event) => {
      queryClient.setQueryData<Listed<ChatParticipantReadState>>(
        communityKeys.readStates(event.chatId),
        (old) => {
          if (!old) return old;
          const exists = old.items.some(
            (s) => s.participantId === event.readState.participantId,
          );
          return {
            items: exists
              ? old.items.map((s) =>
                  s.participantId === event.readState.participantId
                    ? event.readState
                    : s,
                )
              : [...old.items, event.readState],
          };
        },
      );
    });

    return () => source.close();
  }, [enabled, queryClient]);
}

export default useCommunityEvents;
