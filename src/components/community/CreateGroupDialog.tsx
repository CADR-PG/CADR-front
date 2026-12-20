import { useState } from 'react';
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import {
  useCreateGroupChat,
  useMemberCandidates,
} from '../../hooks/community/useChats';
import type { ChatId, UserProfileSummary } from '../../types/Community';
import { notifyError } from '../../utils/apiError';
import UserAvatar from './UserAvatar';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (chatId: ChatId) => void;
}

function CreateGroupDialog({ open, onClose, onCreated }: Props) {
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<UserProfileSummary[]>([]);
  const candidates = useMemberCandidates(null, search);
  const create = useCreateGroupChat();

  const close = () => {
    setName('');
    setSearch('');
    setSelected([]);
    onClose();
  };

  const submit = () => {
    create.mutate(
      { name: name.trim(), memberIds: selected.map((p) => p.userId) },
      {
        onSuccess: (chat) => {
          onCreated(chat.id);
          close();
        },
        onError: (e) => notifyError(e, 'Failed to create group'),
      },
    );
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="sm">
      <DialogTitle>New group chat</DialogTitle>
      <DialogContent>
        <TextField
          fullWidth
          size="small"
          label="Group name"
          margin="dense"
          value={name}
          slotProps={{ htmlInput: { maxLength: 100 } }}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="community-chips">
          {selected.map((p) => (
            <Chip
              key={p.userId}
              label={p.name}
              onDelete={() =>
                setSelected((s) => s.filter((x) => x.userId !== p.userId))
              }
            />
          ))}
        </div>
        <TextField
          fullWidth
          size="small"
          placeholder="Search users"
          margin="dense"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="community-list">
          {(candidates.data?.items ?? [])
            .filter((p) => !selected.some((s) => s.userId === p.userId))
            .map((profile) => (
              <div key={profile.userId} className="community-list__item">
                <UserAvatar profile={profile} />
                <div className="community-list__text">{profile.name}</div>
                <Button
                  size="small"
                  onClick={() => setSelected((s) => [...s, profile])}
                >
                  Select
                </Button>
              </div>
            ))}
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!name.trim() || create.isPending}
          onClick={submit}
        >
          Create
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default CreateGroupDialog;
