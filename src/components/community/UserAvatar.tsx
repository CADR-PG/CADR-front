import { Avatar } from '@mui/material';
import type { UserProfileSummary } from '../../types/Community';

function resolveAvatarUrl(url: string | null) {
  if (!url) return undefined;
  return import.meta.env.DEV
    ? url.replace('http://cadr.azurite:10000', '/azurite')
    : url;
}

interface Props {
  profile: Pick<UserProfileSummary, 'name' | 'avatarUrl'>;
  size?: number;
}

function UserAvatar({ profile, size = 36 }: Props) {
  return (
    <Avatar
      src={resolveAvatarUrl(profile.avatarUrl)}
      alt={profile.name}
      sx={{ width: size, height: size }}
    >
      {profile.name.charAt(0).toUpperCase()}
    </Avatar>
  );
}

export default UserAvatar;
