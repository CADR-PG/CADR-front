import { ChatType, type Chat } from '../../types/Community';

export function chatTitle(chat: Chat) {
  if (chat.type === ChatType.Direct) return chat.counterpart?.name ?? 'Chat';
  return chat.name ?? 'Group chat';
}

export function formatTime(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString([], { day: '2-digit', month: '2-digit' }) +
        ' ' +
        date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
