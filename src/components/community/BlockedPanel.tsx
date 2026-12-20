import { Button } from '@mui/material';
import {
  useBlockedUsers,
  useUnblockUser,
} from '../../hooks/community/useFriends';
import { notifyError } from '../../utils/apiError';
import UserAvatar from './UserAvatar';
import { formatTime } from './chatUtils';

function BlockedPanel() {
  const blocked = useBlockedUsers();
  const unblock = useUnblockUser();

  return (
    <div className="community-panel">
      <h3>Blocked users</h3>
      <div className="community-list">
        {blocked.data?.items.length === 0 && (
          <p className="community-empty">No blocked users</p>
        )}
        {blocked.data?.items.map((item) => (
          <div key={item.profile.userId} className="community-list__item">
            <UserAvatar profile={item.profile} />
            <div className="community-list__text">
              <div>{item.profile.name}</div>
              <small>Blocked {formatTime(item.blockedAt)}</small>
            </div>
            <Button
              size="small"
              onClick={() =>
                unblock.mutate(item.profile.userId, {
                  onError: (e) => notifyError(e, 'Failed to unblock user'),
                })
              }
            >
              Unblock
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default BlockedPanel;
