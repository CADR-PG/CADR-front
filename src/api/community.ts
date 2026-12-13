import { apiClient } from './client';
import type {
  BlockedUser,
  Chat,
  ChatId,
  ChatMessage,
  ChatMessageId,
  ChatMessagePin,
  ChatParticipant,
  ChatParticipantReadState,
  CreateGroupChatData,
  CursorPaginated,
  Friend,
  GetChatMessagesQuery,
  GetChatMessagesResponse,
  GetPinnedMessagesQuery,
  IncomingFriendRequest,
  Listed,
  MyUserProfile,
  OffsetPaginated,
  OutgoingFriendRequest,
  PageQuery,
  SendMessageData,
  UpdateUserProfileData,
  UserId,
  UserProfileSummary,
  UserSettings,
} from '../types/Community';

export const getUserProfiles = async (params?: PageQuery) =>
  (
    await apiClient.get<OffsetPaginated<UserProfileSummary>>('/user-profiles', {
      params,
    })
  ).data;

export const getMyUserProfile = async () =>
  (await apiClient.get<MyUserProfile>('/user-profile')).data;

export const updateMyUserProfile = async (data: UpdateUserProfileData) =>
  (await apiClient.put<MyUserProfile>('/user-profile', data)).data;

export const changeMyAvatar = async (file: File) => {
  const form = new FormData();
  form.append('file', file);
  return (
    await apiClient.put<MyUserProfile>('/user-profile/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  ).data;
};

export const removeMyAvatar = async () =>
  (await apiClient.delete<MyUserProfile>('/user-profile/avatar')).data;

export const getUserSettings = async () =>
  (await apiClient.get<UserSettings>('/user-settings')).data;

export const updateUserSettings = async (data: UserSettings) =>
  (await apiClient.put<UserSettings>('/user-settings', data)).data;

export const getFriends = async (
  params?: PageQuery & { FriendId?: UserId },
) =>
  (
    await apiClient.get<OffsetPaginated<Friend>>('/friends', {
      params,
    })
  ).data;

export const removeFriend = async (friendId: UserId) =>
  await apiClient.post('/friends/remove', { friendId });

export const getIncomingFriendRequests = async (
  params?: PageQuery & { SenderId?: UserId },
) =>
  (
    await apiClient.get<OffsetPaginated<IncomingFriendRequest>>(
      '/friend-requests/incoming',
      { params },
    )
  ).data;

export const getOutgoingFriendRequests = async (
  params?: PageQuery & { ReceiverId?: UserId },
) =>
  (
    await apiClient.get<OffsetPaginated<OutgoingFriendRequest>>(
      '/friend-requests/outgoing',
      { params },
    )
  ).data;

export const sendFriendRequest = async (receiverId: UserId) =>
  (
    await apiClient.post<OutgoingFriendRequest>('/friend-requests/send', {
      receiverId,
    })
  ).data;

export const acceptFriendRequest = async (friendRequestId: string) =>
  (await apiClient.post<Friend>(`/friend-requests/${friendRequestId}/accept`))
    .data;

export const cancelFriendRequest = async (friendRequestId: string) =>
  await apiClient.post(`/friend-requests/${friendRequestId}/cancel`);

export const declineFriendRequest = async (friendRequestId: string) =>
  await apiClient.post(`/friend-requests/${friendRequestId}/decline`);

export const getBlockedUsers = async (
  params?: PageQuery & { BlockedId?: UserId },
) =>
  (
    await apiClient.get<OffsetPaginated<BlockedUser>>('/blocked-users', {
      params,
    })
  ).data;

export const blockUser = async (userId: UserId) =>
  (await apiClient.post<BlockedUser>('/blocked-users/block', { userId })).data;

export const unblockUser = async (userId: UserId) =>
  await apiClient.post('/blocked-users/unblock', { userId });

export const getChats = async (params?: PageQuery) =>
  (await apiClient.get<OffsetPaginated<Chat>>('/chats', { params })).data;

export const getChat = async (chatId: ChatId) =>
  (await apiClient.get<Chat>(`/chats/${chatId}`)).data;

export const getChatReadStates = async (chatId: ChatId) =>
  (
    await apiClient.get<Listed<ChatParticipantReadState>>(
      `/chats/${chatId}/read-states`,
    )
  ).data;

export const startDirectChat = async (userId: UserId) =>
  (await apiClient.post<Chat>('/direct-chats', { userId })).data;

export const createGroupChat = async (data: CreateGroupChatData) =>
  (await apiClient.post<Chat>('/group-chats', data)).data;

export const markChatAsRead = async (
  chatId: ChatId,
  messageId: ChatMessageId,
) => await apiClient.post(`/chats/${chatId}/read`, { messageId });

export const renameGroupChat = async (chatId: ChatId, name: string) =>
  await apiClient.post(`/group-chats/${chatId}/rename`, { name });

export const deleteGroupChat = async (chatId: ChatId) =>
  await apiClient.post(`/group-chats/${chatId}/delete`);

export const leaveGroupChat = async (chatId: ChatId) =>
  await apiClient.post(`/group-chats/${chatId}/leave`);

export const getChatMembers = async (chatId: ChatId) =>
  (
    await apiClient.get<Listed<ChatParticipant>>(`/chats/${chatId}/members`)
  ).data;

export const addGroupChatMembers = async (
  chatId: ChatId,
  memberIds: UserId[],
) =>
  (
    await apiClient.post<Listed<ChatParticipant>>(
      `/group-chats/${chatId}/members`,
      { memberIds },
    )
  ).data;

export const removeGroupChatMember = async (
  chatId: ChatId,
  memberId: UserId,
) => await apiClient.post(`/group-chats/${chatId}/members/${memberId}`);

export const promoteGroupChatMember = async (
  chatId: ChatId,
  memberId: UserId,
) => await apiClient.post(`/group-chats/${chatId}/members/${memberId}/promote`);

export const demoteGroupChatMember = async (
  chatId: ChatId,
  memberId: UserId,
) => await apiClient.post(`/group-chats/${chatId}/members/${memberId}/demote`);

export const getGroupChatMemberCandidates = async (
  chatId: ChatId,
  params?: PageQuery,
) =>
  (
    await apiClient.get<OffsetPaginated<UserProfileSummary>>(
      `/group-chats/${chatId}/member-candidates`,
      { params },
    )
  ).data;

export const getNewGroupChatMemberCandidates = async (params?: PageQuery) =>
  (
    await apiClient.get<OffsetPaginated<UserProfileSummary>>(
      '/group-chats/member-candidates',
      { params },
    )
  ).data;

export const getChatMessages = async (
  chatId: ChatId,
  params?: GetChatMessagesQuery,
) =>
  (
    await apiClient.get<GetChatMessagesResponse>(`/chats/${chatId}/messages`, {
      params,
    })
  ).data;

export const sendChatMessage = async (
  chatId: ChatId,
  data: SendMessageData,
) =>
  (
    await apiClient.post<ChatMessage>(`/chats/${chatId}/send-message`, data)
  ).data;

export const editChatMessage = async (
  chatId: ChatId,
  messageId: ChatMessageId,
  content: string,
) =>
  (
    await apiClient.post<ChatMessage>(
      `/chats/${chatId}/messages/${messageId}/edit`,
      { content },
    )
  ).data;

export const deleteChatMessage = async (
  chatId: ChatId,
  messageId: ChatMessageId,
) => await apiClient.delete(`/chats/${chatId}/messages/${messageId}`);

export const getPinnedMessages = async (
  chatId: ChatId,
  params?: GetPinnedMessagesQuery,
) =>
  (
    await apiClient.get<CursorPaginated<ChatMessagePin>>(
      `/chats/${chatId}/pinned-messages`,
      { params },
    )
  ).data;

export const pinChatMessage = async (
  chatId: ChatId,
  messageId: ChatMessageId,
) => await apiClient.put(`/chats/${chatId}/pins/${messageId}`);

export const unpinChatMessage = async (
  chatId: ChatId,
  messageId: ChatMessageId,
) =>
  await apiClient.post(`/chats/${chatId}/pinned-messages/${messageId}/unpin`);
