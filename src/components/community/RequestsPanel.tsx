import { Button } from '@mui/material';
import {
  useAcceptFriendRequest,
  useCancelFriendRequest,
  useDeclineFriendRequest,
  useIncomingRequests,
  useOutgoingRequests,
} from '../../hooks/community/useFriends';
import { OutgoingFriendRequestStatus } from '../../types/Community';
import { notifyError, notifySuccess } from '../../utils/apiError';
import UserAvatar from './UserAvatar';
import { formatTime } from './chatUtils';

function RequestsPanel() {
  const incoming = useIncomingRequests();
  const outgoing = useOutgoingRequests();
  const accept = useAcceptFriendRequest();
  const decline = useDeclineFriendRequest();
  const cancel = useCancelFriendRequest();

  return (
    <div className="community-panel">
      <h3>Incoming requests</h3>
      <div className="community-list">
        {incoming.data?.items.length === 0 && (
          <p className="community-empty">No incoming requests</p>
        )}
        {incoming.data?.items.map((request) => (
          <div key={request.id} className="community-list__item">
            <UserAvatar profile={request.profile} />
            <div className="community-list__text">
              <div>{request.profile.name}</div>
              <small>{formatTime(request.sentAt)}</small>
            </div>
            <div className="community-list__actions">
              <Button
                size="small"
                onClick={() =>
                  accept.mutate(request.id, {
                    onSuccess: () => notifySuccess('Friend added'),
                    onError: (e) => notifyError(e, 'Failed to accept request'),
                  })
                }
              >
                Accept
              </Button>
              <Button
                size="small"
                color="error"
                onClick={() =>
                  decline.mutate(request.id, {
                    onError: (e) => notifyError(e, 'Failed to decline request'),
                  })
                }
              >
                Decline
              </Button>
            </div>
          </div>
        ))}
      </div>

      <h3>Outgoing requests</h3>
      <div className="community-list">
        {outgoing.data?.items.length === 0 && (
          <p className="community-empty">No outgoing requests</p>
        )}
        {outgoing.data?.items.map((request) => (
          <div
            key={request.id ?? request.profile.userId}
            className="community-list__item"
          >
            <UserAvatar profile={request.profile} />
            <div className="community-list__text">
              <div>{request.profile.name}</div>
              {request.sentAt && <small>{formatTime(request.sentAt)}</small>}
            </div>
            <div className="community-list__actions">
              {request.status === OutgoingFriendRequestStatus.Accepted ? (
                <small>Accepted</small>
              ) : (
                request.id && (
                  <Button
                    size="small"
                    color="error"
                    onClick={() =>
                      cancel.mutate(request.id!, {
                        onError: (e) =>
                          notifyError(e, 'Failed to cancel request'),
                      })
                    }
                  >
                    Cancel
                  </Button>
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default RequestsPanel;
