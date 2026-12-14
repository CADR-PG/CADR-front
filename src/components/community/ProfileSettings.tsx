import { useEffect, useRef, useState } from 'react';
import { Button, MenuItem, TextField } from '@mui/material';
import {
  useChangeAvatar,
  useMyProfile,
  useRemoveAvatar,
  useUpdateMyProfile,
  useUpdateUserSettings,
  useUserSettings,
} from '../../hooks/community/useProfile';
import { GroupInvitePolicy } from '../../types/Community';
import { notifyError, notifySuccess } from '../../utils/apiError';
import UserAvatar from './UserAvatar';
import { formatTime } from './chatUtils';

function ProfileSettings() {
  const { data: profile } = useMyProfile();
  const { data: settings } = useUserSettings();
  const update = useUpdateMyProfile();
  const changeAvatar = useChangeAvatar();
  const removeAvatar = useRemoveAvatar();
  const updateSettings = useUpdateUserSettings();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setNote(profile.note ?? '');
    }
  }, [profile]);

  if (!profile) return <div className="community-panel">Loading...</div>;

  return (
    <div className="community-panel">
      <h3>Profile</h3>
      <div className="community-row">
        <UserAvatar profile={profile} size={72} />
        <div className="community-column">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              changeAvatar.mutate(file, {
                onSuccess: () => notifySuccess('Avatar changed'),
                onError: (err) => notifyError(err, 'Failed to change avatar'),
              });
            }}
          />
          <Button
            size="small"
            variant="outlined"
            onClick={() => fileRef.current?.click()}
            disabled={changeAvatar.isPending}
          >
            Change avatar
          </Button>
          {profile.avatarUrl && (
            <Button
              size="small"
              color="error"
              onClick={() =>
                removeAvatar.mutate(undefined, {
                  onError: (err) => notifyError(err, 'Failed to remove avatar'),
                })
              }
            >
              Remove avatar
            </Button>
          )}
          <small>
            Avatar changes left: {profile.avatarChangeLimit.remainingEdits}/
            {profile.avatarChangeLimit.maxEditsPerDay}, resets{' '}
            {formatTime(profile.avatarChangeLimit.resetsAt)}
          </small>
        </div>
      </div>
      <TextField
        label="Display name"
        size="small"
        fullWidth
        margin="dense"
        value={name}
        slotProps={{ htmlInput: { maxLength: 100 } }}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label="Note"
        size="small"
        fullWidth
        multiline
        minRows={2}
        margin="dense"
        value={note}
        slotProps={{ htmlInput: { maxLength: 500 } }}
        onChange={(e) => setNote(e.target.value)}
      />
      <small>
        Profile edits left today: {profile.editLimit.remainingEdits}/
        {profile.editLimit.maxEditsPerDay}, resets{' '}
        {formatTime(profile.editLimit.resetsAt)}
      </small>
      <div>
        <Button
          variant="contained"
          disabled={!name.trim() || update.isPending}
          onClick={() =>
            update.mutate(
              { name: name.trim(), note: note.trim() || null },
              {
                onSuccess: () => notifySuccess('Profile updated'),
                onError: (err) => notifyError(err, 'Failed to update profile'),
              },
            )
          }
        >
          Save profile
        </Button>
      </div>

      <h3>Settings</h3>
      <TextField
        select
        size="small"
        fullWidth
        label="Who can add me to group chats"
        value={settings?.groupInvitePolicy ?? GroupInvitePolicy.Everyone}
        onChange={(e) =>
          updateSettings.mutate(
            {
              groupInvitePolicy: Number(e.target.value) as GroupInvitePolicy,
            },
            {
              onSuccess: () => notifySuccess('Settings saved'),
              onError: (err) => notifyError(err, 'Failed to save settings'),
            },
          )
        }
      >
        <MenuItem value={GroupInvitePolicy.Everyone}>Everyone</MenuItem>
        <MenuItem value={GroupInvitePolicy.FriendsOnly}>Friends only</MenuItem>
        <MenuItem value={GroupInvitePolicy.Nobody}>Nobody</MenuItem>
      </TextField>
    </div>
  );
}

export default ProfileSettings;
