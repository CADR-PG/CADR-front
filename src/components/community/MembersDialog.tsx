import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import {
  useAddGroupMembers,
  useChatMembers,
  useChatReadStates,
  useDeleteGroupChat,
  useDemoteGroupMember,
  useLeaveGroupChat,
  useMemberCandidates,
  usePromoteGroupMember,
  useRemoveGroupMember,
  useRenameGroupChat,
} from '../../hooks/community/useChats';
import { ChatParticipantRole, type Chat } from '../../types/Community';
import { notifyError } from '../../utils/apiError';
import UserAvatar from './UserAvatar';
import { chatTitle, formatTime } from './chatUtils';

interface Props {
  open: boolean;
  chat: Chat;
  myId: string | undefined;
  onClose: () => void;
}

function MembersDialog({ open, chat, myId, onClose }: Props) {
  const { data: members } = useChatMembers(open ? chat.id : null);
  const { data: readStates } = useChatReadStates(open ? chat.id : null);
  const [name, setName] = useState(chatTitle(chat));
  const [search, setSearch] = useState('');
  const candidates = useMemberCandidates(open ? chat.id : null, search);

  const rename = useRenameGroupChat();
  const add = useAddGroupMembers();
  const remove = useRemoveGroupMember();
  const promote = usePromoteGroupMember();
  const demote = useDemoteGroupMember();
  const leave = useLeaveGroupChat();
  const deleteChat = useDeleteGroupChat();

  const items = members?.items ?? [];
  const isAdmin =
    items.find((m) => m.profile.userId === myId)?.role ===
    ChatParticipantRole.Admin;

  const onError = (message: string) => (e: unknown) => notifyError(e, message);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Group members</DialogTitle>
      <DialogContent>
        {isAdmin && (
          <div className="community-row">
            <TextField
              size="small"
              fullWidth
              label="Group name"
              value={name}
              slotProps={{ htmlInput: { maxLength: 100 } }}
              onChange={(e) => setName(e.target.value)}
            />
            <Button
              disabled={!name.trim() || name.trim() === chatTitle(chat)}
              onClick={() =>
                rename.mutate(
                  { chatId: chat.id, name: name.trim() },
                  { onError: onError('Failed to rename group') },
                )
              }
            >
              Rename
            </Button>
          </div>
        )}
        <div className="community-list">
          {items.map((member) => {
            const state = readStates?.items.find(
              (s) => s.participantId === member.profile.userId,
            );
            const memberAdmin = member.role === ChatParticipantRole.Admin;
            const self = member.profile.userId === myId;
            return (
              <div key={member.profile.userId} className="community-list__item">
                <UserAvatar profile={member.profile} />
                <div className="community-list__text">
                  <div>
                    {member.profile.name}
                    {memberAdmin ? ' (admin)' : ''}
                    {self ? ' (you)' : ''}
                  </div>
                  {state?.lastMessageReadAt && (
                    <small>Read {formatTime(state.lastMessageReadAt)}</small>
                  )}
                </div>
                {isAdmin && !self && (
                  <div className="community-list__actions">
                    {memberAdmin ? (
                      <Button
                        size="small"
                        onClick={() =>
                          demote.mutate(
                            {
                              chatId: chat.id,
                              memberId: member.profile.userId,
                            },
                            { onError: onError('Failed to demote member') },
                          )
                        }
                      >
                        Demote
                      </Button>
                    ) : (
                      <Button
                        size="small"
                        onClick={() =>
                          promote.mutate(
                            {
                              chatId: chat.id,
                              memberId: member.profile.userId,
                            },
                            { onError: onError('Failed to promote member') },
                          )
                        }
                      >
                        Promote
                      </Button>
                    )}
                    <Button
                      size="small"
                      color="error"
                      onClick={() =>
                        remove.mutate(
                          { chatId: chat.id, memberId: member.profile.userId },
                          { onError: onError('Failed to remove member') },
                        )
                      }
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {isAdmin && (
          <>
            <h4>Add members</h4>
            <TextField
              size="small"
              fullWidth
              placeholder="Search users"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="community-list">
              {(candidates.data?.items ?? []).map((profile) => (
                <div key={profile.userId} className="community-list__item">
                  <UserAvatar profile={profile} />
                  <div className="community-list__text">{profile.name}</div>
                  <Button
                    size="small"
                    onClick={() =>
                      add.mutate(
                        { chatId: chat.id, memberIds: [profile.userId] },
                        { onError: onError('Failed to add member') },
                      )
                    }
                  >
                    Add
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button
          color="error"
          onClick={() =>
            leave.mutate(
              { chatId: chat.id },
              { onSuccess: onClose, onError: onError('Failed to leave group') },
            )
          }
        >
          Leave
        </Button>
        {isAdmin && (
          <Button
            color="error"
            onClick={() =>
              deleteChat.mutate(
                { chatId: chat.id },
                {
                  onSuccess: onClose,
                  onError: onError('Failed to delete group'),
                },
              )
            }
          >
            Delete group
          </Button>
        )}
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

export default MembersDialog;
