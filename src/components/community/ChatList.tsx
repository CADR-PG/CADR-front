import { useState } from 'react';
import { Badge, Button, TextField } from '@mui/material';
import { useChats } from '../../hooks/community/useChats';
import { ChatType, type Chat, type ChatId } from '../../types/Community';
import UserAvatar from './UserAvatar';
import { chatTitle, formatTime } from './chatUtils';

interface Props {
  selectedId: ChatId | null;
  onSelect: (chatId: ChatId) => void;
  onCreateGroup: () => void;
}

function ChatList({ selectedId, onSelect, onCreateGroup }: Props) {
  const { data, isLoading } = useChats();
  const [filter, setFilter] = useState('');

  const items = [...(data?.items ?? [])]
    .filter((chat) =>
      chatTitle(chat).toLowerCase().includes(filter.trim().toLowerCase()),
    )
    .sort((a, b) =>
      (b.lastMessage?.sentAt ?? b.createdAt).localeCompare(
        a.lastMessage?.sentAt ?? a.createdAt,
      ),
    );

  const avatarOf = (chat: Chat) =>
    chat.type === ChatType.Direct && chat.counterpart
      ? chat.counterpart
      : { name: chatTitle(chat), avatarUrl: null };

  return (
    <div className="community-chatlist">
      <div className="community-chatlist__top">
        <TextField
          size="small"
          placeholder="Search chats"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          fullWidth
        />
        <Button variant="outlined" onClick={onCreateGroup}>
          New group
        </Button>
      </div>
      <div className="community-chatlist__items">
        {isLoading && <p className="community-empty">Loading...</p>}
        {!isLoading && items.length === 0 && (
          <p className="community-empty">No chats yet</p>
        )}
        {items.map((chat) => (
          <button
            key={chat.id}
            className={`community-chatlist__item ${
              chat.id === selectedId ? 'active' : ''
            }`}
            onClick={() => onSelect(chat.id)}
          >
            <Badge
              color="primary"
              badgeContent={chat.unreadMessagesCount}
              max={99}
            >
              <UserAvatar profile={avatarOf(chat)} />
            </Badge>
            <div className="community-chatlist__text">
              <div className="community-chatlist__title">
                <span>{chatTitle(chat)}</span>
                {chat.lastMessage && (
                  <small>{formatTime(chat.lastMessage.sentAt)}</small>
                )}
              </div>
              <div className="community-chatlist__preview">
                {chat.lastMessage
                  ? `${chat.lastMessage.author.name}: ${
                      chat.lastMessage.content ?? ''
                    }`
                  : 'No messages'}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export default ChatList;
