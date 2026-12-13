import { useCallback, useMemo, useRef, useState } from 'react';
import { Button } from '@mui/material';
import { useChat, useMarkChatAsRead } from '../../hooks/community/useChats';
import {
  useDeleteMessage,
  useEditMessage,
  usePinMessage,
  usePinnedMessages,
  useSendMessage,
  useUnpinMessage,
} from '../../hooks/community/useMessages';
import { ChatType, type ChatId, type ChatMessage } from '../../types/Community';
import { useMyProfile } from '../../hooks/community/useProfile';
import { notifyError } from '../../utils/apiError';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import PinnedMessages from './PinnedMessages';
import MembersDialog from './MembersDialog';
import UserAvatar from './UserAvatar';
import { chatTitle } from './chatUtils';

interface Props {
  chatId: ChatId;
}

function ChatWindow({ chatId }: Props) {
  const { data: chat } = useChat(chatId);
  const { data: me } = useMyProfile();
  const { data: pinned } = usePinnedMessages(chatId);
  const [showPins, setShowPins] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const lastMarked = useRef<string | null>(null);

  const meSummary = me
    ? { userId: me.userId, name: me.name, avatarUrl: me.avatarUrl }
    : undefined;

  const send = useSendMessage(chatId, meSummary);
  const edit = useEditMessage(chatId);
  const remove = useDeleteMessage(chatId);
  const pin = usePinMessage(chatId);
  const unpin = useUnpinMessage(chatId);
  const markRead = useMarkChatAsRead();

  const pinnedIds = useMemo(
    () => new Set((pinned?.items ?? []).map((p) => p.message.id)),
    [pinned],
  );

  const handleNewest = useCallback(
    (message: ChatMessage) => {
      if (message.id.includes('-')) return;
      if (lastMarked.current === `${chatId}:${message.id}`) return;
      lastMarked.current = `${chatId}:${message.id}`;
      markRead.mutate({ chatId, messageId: message.id });
    },
    [chatId, markRead],
  );

  const sendMessage = (content: string) => {
    send.mutate(
      {
        content,
        repliedMessageId: replyTo?.id ?? null,
        clientMessageId: crypto.randomUUID(),
      },
      { onError: (e) => notifyError(e, 'Failed to send message') },
    );
    setReplyTo(null);
  };

  const saveEdit = (content: string) => {
    if (!editing) return;
    edit.mutate(
      { messageId: editing.id, content },
      { onError: (e) => notifyError(e, 'Failed to edit message') },
    );
    setEditing(null);
  };

  if (!chat) return <div className="community-chatwindow" />;

  const isGroup = chat.type === ChatType.Group;

  return (
    <div className="community-chatwindow">
      <div className="community-chatwindow__header">
        <UserAvatar
          profile={
            chat.counterpart ?? { name: chatTitle(chat), avatarUrl: null }
          }
        />
        <h3>{chatTitle(chat)}</h3>
        <div className="community-chatwindow__actions">
          <Button size="small" onClick={() => setShowPins((s) => !s)}>
            Pinned ({pinned?.items.length ?? 0})
          </Button>
          {isGroup && (
            <Button size="small" onClick={() => setShowMembers(true)}>
              Members
            </Button>
          )}
        </div>
      </div>
      {showPins && (
        <PinnedMessages
          pins={pinned?.items ?? []}
          onUnpin={(id) =>
            unpin.mutate(id, {
              onError: (e) => notifyError(e, 'Failed to unpin message'),
            })
          }
        />
      )}
      <MessageList
        chatId={chatId}
        myId={me?.userId}
        pinnedIds={pinnedIds}
        onReply={(m) => {
          setEditing(null);
          setReplyTo(m);
        }}
        onEdit={(m) => {
          setReplyTo(null);
          setEditing(m);
        }}
        onDelete={(m) =>
          remove.mutate(m.id, {
            onError: (e) => notifyError(e, 'Failed to delete message'),
          })
        }
        onPin={(m) =>
          pin.mutate(m.id, {
            onError: (e) => notifyError(e, 'Failed to pin message'),
          })
        }
        onUnpin={(m) =>
          unpin.mutate(m.id, {
            onError: (e) => notifyError(e, 'Failed to unpin message'),
          })
        }
        onNewestMessage={handleNewest}
      />
      <MessageInput
        disabled={chat.isReadOnly}
        replyTo={replyTo}
        editing={editing}
        onCancel={() => {
          setReplyTo(null);
          setEditing(null);
        }}
        onSend={sendMessage}
        onSaveEdit={saveEdit}
      />
      {isGroup && (
        <MembersDialog
          open={showMembers}
          chat={chat}
          myId={me?.userId}
          onClose={() => setShowMembers(false)}
        />
      )}
    </div>
  );
}

export default ChatWindow;
