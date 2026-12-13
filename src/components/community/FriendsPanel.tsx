import { useState } from 'react';
import { Button, TextField } from '@mui/material';
import {
  useBlockUser,
  useFriends,
  useRemoveFriend,
  useSendFriendRequest,
} from '../../hooks/community/useFriends';
import { useUserSearch } from '../../hooks/community/useProfile';
import { useStartDirectChat } from '../../hooks/community/useChats';
import type { ChatId } from '../../types/Community';
import { notifyError, notifySuccess } from '../../utils/apiError';
import UserAvatar from './UserAvatar';

interface Props {
  onOpenChat: (chatId: ChatId) => void;
}

function FriendsPanel({ onOpenChat }: Props) {
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const friends = useFriends(filter);
  const found = useUserSearch(search);
  const removeFriend = useRemoveFriend();
  const sendRequest = useSendFriendRequest();
  const block = useBlockUser();
  const startChat = useStartDirectChat();

  const openChat = (userId: string) =>
    startChat.mutate(userId, {
      onSuccess: (chat) => onOpenChat(chat.id),
      onError: (e) => notifyError(e, 'Failed to open chat'),
    });

  const blockUser = (userId: string) =>
    block.mutate(userId, {
      onSuccess: () => notifySuccess('User blocked'),
      onError: (e) => notifyError(e, 'Failed to block user'),
    });

  return (
    <div className="community-panel">
      <h3>Friends</h3>
      <TextField
        size="small"
        fullWidth
        placeholder="Filter friends"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      <div className="community-list">
        {friends.data?.items.length === 0 && (
          <p className="community-empty">No friends</p>
        )}
        {friends.data?.items.map((friend) => (
          <div key={friend.profile.userId} className="community-list__item">
            <UserAvatar profile={friend.profile} />
            <div className="community-list__text">{friend.profile.name}</div>
            <div className="community-list__actions">
              <Button
                size="small"
                onClick={() => openChat(friend.profile.userId)}
              >
                Message
              </Button>
              <Button
                size="small"
                color="error"
                onClick={() =>
                  removeFriend.mutate(friend.profile.userId, {
                    onError: (e) => notifyError(e, 'Failed to remove friend'),
                  })
                }
              >
                Remove
              </Button>
              <Button
                size="small"
                color="error"
                onClick={() => blockUser(friend.profile.userId)}
              >
                Block
              </Button>
            </div>
          </div>
        ))}
      </div>

      <h3>Find people</h3>
      <TextField
        size="small"
        fullWidth
        placeholder="Search users by name"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="community-list">
        {found.data?.items.map((profile) => (
          <div key={profile.userId} className="community-list__item">
            <UserAvatar profile={profile} />
            <div className="community-list__text">{profile.name}</div>
            <div className="community-list__actions">
              <Button size="small" onClick={() => openChat(profile.userId)}>
                Message
              </Button>
              <Button
                size="small"
                onClick={() =>
                  sendRequest.mutate(profile.userId, {
                    onSuccess: () => notifySuccess('Friend request sent'),
                    onError: (e) =>
                      notifyError(e, 'Failed to send friend request'),
                  })
                }
              >
                Add friend
              </Button>
              <Button
                size="small"
                color="error"
                onClick={() => blockUser(profile.userId)}
              >
                Block
              </Button>
            </div>
          </div>
        ))}
        {found.data?.items.length === 0 && (
          <p className="community-empty">No users found</p>
        )}
      </div>
    </div>
  );
}

export default FriendsPanel;
