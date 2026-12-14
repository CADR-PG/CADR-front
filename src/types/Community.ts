export type ChatId = string;
export type ChatMessageId = string;
export type UserId = string;

export const ChatType = {
  Direct: 0,
  Group: 10,
  Project: 100,
} as const;
export type ChatType = (typeof ChatType)[keyof typeof ChatType];

export const ChatMessageType = {
  User: 0,
  Reply: 10,
  Forward: 20,
  Event: 30,
} as const;
export type ChatMessageType =
  (typeof ChatMessageType)[keyof typeof ChatMessageType];

export const ChatMessageEventType = {
  None: 0,
  MessagePinned: 100,
} as const;
export type ChatMessageEventType =
  (typeof ChatMessageEventType)[keyof typeof ChatMessageEventType];

export const ChatParticipantRole = {
  Member: 0,
  Admin: 10,
} as const;
export type ChatParticipantRole =
  (typeof ChatParticipantRole)[keyof typeof ChatParticipantRole];

export const GroupInvitePolicy = {
  Everyone: 0,
  FriendsOnly: 1,
  Nobody: 2,
} as const;
export type GroupInvitePolicy =
  (typeof GroupInvitePolicy)[keyof typeof GroupInvitePolicy];

export const OutgoingFriendRequestStatus = {
  Sent: 0,
  Accepted: 1,
} as const;
export type OutgoingFriendRequestStatus =
  (typeof OutgoingFriendRequestStatus)[keyof typeof OutgoingFriendRequestStatus];

export interface OffsetPaginated<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface Listed<T> {
  items: T[];
}

export interface PageQuery {
  SearchPhrase?: string;
  PageNumber?: number;
  PageSize?: number;
}

export interface UserProfileSummary {
  userId: UserId;
  name: string;
  avatarUrl: string | null;
}

export interface EditLimit {
  maxEditsPerDay: number;
  remainingEdits: number;
  resetsAt: string;
}

export interface MyUserProfile {
  userId: UserId;
  firstName: string | null;
  lastName: string | null;
  name: string;
  note: string | null;
  avatarUrl: string | null;
  editLimit: EditLimit;
  avatarChangeLimit: EditLimit;
}

export interface UpdateUserProfileData {
  name: string;
  note: string | null;
}

export interface UserSettings {
  groupInvitePolicy: GroupInvitePolicy;
}

export interface Friend {
  profile: UserProfileSummary;
  friendshipStartedAt: string;
}

export interface IncomingFriendRequest {
  id: string;
  sentAt: string;
  profile: UserProfileSummary;
}

export interface OutgoingFriendRequest {
  id: string | null;
  status: OutgoingFriendRequestStatus;
  sentAt: string | null;
  profile: UserProfileSummary;
}

export interface BlockedUser {
  profile: UserProfileSummary;
  blockedAt: string;
}

export interface LastMessageAuthor {
  id: UserId;
  name: string;
}

export interface LastMessage {
  id: ChatMessageId;
  content: string | null;
  sentAt: string;
  author: LastMessageAuthor;
}

export interface Chat {
  id: ChatId;
  name: string | null;
  type: ChatType;
  createdAt: string;
  counterpart: UserProfileSummary | null;
  isReadOnly: boolean;
  lastReadMessageId: ChatMessageId | null;
  unreadMessagesCount: number;
  lastMessage: LastMessage | null;
}

export interface ChatParticipant {
  profile: UserProfileSummary;
  name: string | null;
  joinedAt: string | null;
  role: ChatParticipantRole | null;
}

export interface ChatParticipantReadState {
  participantId: UserId;
  lastReadMessageId: ChatMessageId | null;
  lastMessageReadAt: string | null;
}

export interface ReferencedMessage {
  id: ChatMessageId;
  type: ChatMessageType;
  senderId: UserId;
  content: string | null;
}

export interface ChatMessage {
  id: ChatMessageId;
  type: ChatMessageType;
  eventType: ChatMessageEventType | null;
  content: string | null;
  senderId: UserId;
  sender: UserProfileSummary;
  sentAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  referencedMessage: ReferencedMessage | null;
}

export interface ChatMessagePin {
  pinnedBy: UserId;
  pinnedAt: string;
  message: ChatMessage;
}

export interface GetChatMessagesResponse {
  messages: ChatMessage[];
  senders: UserProfileSummary[];
}

export interface CursorPaginated<T> {
  items: T[];
  hasMore: boolean;
}

export interface GetChatMessagesQuery {
  SearchPhrase?: string;
  Around?: ChatMessageId;
  Before?: ChatMessageId;
  After?: ChatMessageId;
  Limit?: number;
}

export interface GetPinnedMessagesQuery {
  SearchPhrase?: string;
  BeforeMessageId?: ChatMessageId;
  AfterMessageId?: ChatMessageId;
  PageSize?: number;
}

export interface SendMessageData {
  clientMessageId: string;
  content: string;
  repliedMessageId?: ChatMessageId | null;
}

export interface CreateGroupChatData {
  name: string;
  memberIds?: UserId[];
}

export interface ChatMessageCreatedEvent {
  chatId: ChatId;
  clientMessageId: string | null;
  message: ChatMessage;
}

export interface ChatMessageUpdatedEvent {
  chatId: ChatId;
  message: ChatMessage;
}

export interface ChatMessageDeletedEvent {
  chatId: ChatId;
  messageId: ChatMessageId;
  deletedBy: UserId;
  deletedAt: string;
}

export interface ChatMessagePinnedEvent {
  chatId: ChatId;
  pin: ChatMessagePin;
  eventMessage: ChatMessage;
}

export interface ChatMessageUnpinnedEvent {
  chatId: ChatId;
  messageId: ChatMessageId;
  unpinnedBy: UserId;
}

export interface ChatReadStateChangedEvent {
  chatId: ChatId;
  readState: ChatParticipantReadState;
}
