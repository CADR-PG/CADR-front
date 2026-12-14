import type { ChatId } from '../../types/Community';

export const communityKeys = {
  all: ['community'] as const,
  profile: ['community', 'profile'] as const,
  profiles: (search: string, page: number) =>
    ['community', 'profiles', search, page] as const,
  settings: ['community', 'settings'] as const,
  friends: ['community', 'friends'] as const,
  incoming: ['community', 'requests', 'incoming'] as const,
  outgoing: ['community', 'requests', 'outgoing'] as const,
  blocked: ['community', 'blocked'] as const,
  chats: ['community', 'chats'] as const,
  chat: (chatId: ChatId) => ['community', 'chat', chatId] as const,
  members: (chatId: ChatId) => ['community', 'members', chatId] as const,
  readStates: (chatId: ChatId) => ['community', 'read-states', chatId] as const,
  messages: (chatId: ChatId) => ['community', 'messages', chatId] as const,
  pinned: (chatId: ChatId) => ['community', 'pinned', chatId] as const,
  candidates: (chatId: ChatId | null, search: string) =>
    ['community', 'candidates', chatId, search] as const,
};
