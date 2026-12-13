import { useEffect, useMemo, useRef } from 'react';
import { Button } from '@mui/material';
import {
  ChatMessageEventType,
  ChatMessageType,
  type ChatId,
  type ChatMessage,
} from '../../types/Community';
import { useChatMessages } from '../../hooks/community/useMessages';
import UserAvatar from './UserAvatar';
import { formatTime } from './chatUtils';

interface Props {
  chatId: ChatId;
  myId: string | undefined;
  pinnedIds: Set<string>;
  onReply: (message: ChatMessage) => void;
  onEdit: (message: ChatMessage) => void;
  onDelete: (message: ChatMessage) => void;
  onPin: (message: ChatMessage) => void;
  onUnpin: (message: ChatMessage) => void;
  onNewestMessage: (message: ChatMessage) => void;
}

function MessageList({
  chatId,
  myId,
  pinnedIds,
  onReply,
  onEdit,
  onDelete,
  onPin,
  onUnpin,
  onNewestMessage,
}: Props) {
  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useChatMessages(chatId);
  const bottomRef = useRef<HTMLDivElement>(null);

  const messages = useMemo(
    () => [...(data?.pages.flatMap((p) => p.messages) ?? [])].reverse(),
    [data],
  );

  const newest = messages[messages.length - 1];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [newest?.id, chatId]);

  useEffect(() => {
    if (newest) onNewestMessage(newest);
  }, [newest, onNewestMessage]);

  if (isLoading) return <div className="community-messages">Loading...</div>;

  return (
    <div className="community-messages">
      {hasNextPage && (
        <Button
          size="small"
          onClick={() => void fetchNextPage()}
          disabled={isFetchingNextPage}
        >
          Load older messages
        </Button>
      )}
      {messages.length === 0 && (
        <p className="community-empty">No messages yet</p>
      )}
      {messages.map((message) => {
        if (
          message.type === ChatMessageType.Event &&
          message.eventType === ChatMessageEventType.MessagePinned
        ) {
          return (
            <div key={message.id} className="community-message-event">
              {message.sender.name} pinned a message
            </div>
          );
        }
        const mine = message.senderId === myId;
        const deleted = message.deletedAt !== null;
        const pinned = pinnedIds.has(message.id);
        return (
          <div
            key={message.id}
            className={`community-message ${mine ? 'mine' : ''}`}
          >
            {!mine && <UserAvatar profile={message.sender} size={32} />}
            <div className="community-message__body">
              <div className="community-message__meta">
                {!mine && <strong>{message.sender.name}</strong>}
                <small>{formatTime(message.sentAt)}</small>
                {message.editedAt && !deleted && <small>edited</small>}
                {pinned && <small>pinned</small>}
              </div>
              {message.referencedMessage && !deleted && (
                <div className="community-message__reply">
                  {message.referencedMessage.content ?? 'Deleted message'}
                </div>
              )}
              <div
                className={`community-message__content ${
                  deleted ? 'deleted' : ''
                }`}
              >
                {deleted ? 'Message deleted' : message.content}
              </div>
              {!deleted && (
                <div className="community-message__actions">
                  <button onClick={() => onReply(message)}>Reply</button>
                  {mine && (
                    <button onClick={() => onEdit(message)}>Edit</button>
                  )}
                  {mine && (
                    <button onClick={() => onDelete(message)}>Delete</button>
                  )}
                  {pinned ? (
                    <button onClick={() => onUnpin(message)}>Unpin</button>
                  ) : (
                    <button onClick={() => onPin(message)}>Pin</button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}

export default MessageList;
