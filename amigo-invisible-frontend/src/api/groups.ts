import { request } from './client';

export type BudgetType = 'maximum' | 'approximate';
export type Group = {
  id: string;
  name: string;
  exchangeDate: string | null;
  timeZone: string | null;
  budget: number | null;
  budgetType: BudgetType | null;
  description: string;
  isDrawDone: boolean;
  showChatMessageTime?: boolean;
};
export type Participant = { uid: string; name: string };
export type GroupDetail = Group & { ownerId: string; viewerId?: string; participants: Participant[] };
export type Invitation = { name: string; names: string[]; closed: string | null; alreadyMember: boolean };
export type Wish = { own: string; recipient: string };
export type Chat = { id: string; name: string; role: 'secret' | 'recipient' | 'archive'; showChatMessageTime?: boolean };
export type Message = { id: string; text: string; mine: boolean; timestamp: string };
export type GroupCreateBody = {
  name: string;
  ownerName: string;
  budget: number;
  budgetType: BudgetType;
  exchangeDate: string;
  timeZone: string;
  description: string;
};

const url = (id: string) => `/groups/${encodeURIComponent(id)}`;
const messages = (id: string, chat: string) => `${url(id)}/chats/${encodeURIComponent(chat)}/messages`;
const body = (method: string, value: object) => ({ method, body: JSON.stringify(value) });

export const getGroups = (signal?: AbortSignal) => request<Group[]>('/groups', { signal });
export const getGroup = (id: string, signal?: AbortSignal) => request<GroupDetail>(`${url(id)}?view=private`, { signal });
export const createGroup = (value: GroupCreateBody, signal?: AbortSignal) => request<{ id: string }>('/groups', { ...body('POST', value), signal });
export type GroupUpdateBody = Partial<Omit<GroupCreateBody, 'ownerName'> & { showChatMessageTime: boolean }>;
export const updateGroup = (id: string, value: GroupUpdateBody, signal?: AbortSignal) => request<Group>(url(id), { ...body('PATCH', value), signal });
export const getInvitation = (code: string, signal?: AbortSignal) => request<Invitation>(`/invitations/${encodeURIComponent(code)}`, { signal });
export const joinGroup = (code: string, name: string, signal?: AbortSignal) => request<{ id: string }>(`${url(code)}/participants`, { ...body('POST', { name }), signal });
export const drawGroup = (id: string, exclusions: [string, string][], signal?: AbortSignal) => request<unknown>(`${url(id)}/draw`, { ...body('POST', { exclusions }), signal });
export const getWishes = (id: string, signal?: AbortSignal) => request<Wish>(`${url(id)}/wishes`, { signal });
export const saveWish = (id: string, text: string, signal?: AbortSignal) => request<{ text: string }>(`${url(id)}/wishes`, { ...body('PUT', { text }), signal });
export const getChats = (id: string, signal?: AbortSignal) => request<Chat[]>(`${url(id)}/chats`, { signal });
export const getMessages = (id: string, chat: string, signal?: AbortSignal) => request<Message[]>(messages(id, chat), { signal });
export const sendMessage = (id: string, chat: string, text: string, signal?: AbortSignal) => request<Message>(messages(id, chat), { ...body('POST', { text }), signal });

export type ChatNotification = { groupId: string; groupName: string; chatId: string; chatName: string; timestamp: string };

export const getNotifications = (signal?: AbortSignal) => request<ChatNotification[]>('/notifications', { signal });
export const markChatRead = (id: string, chat: string, messageId: string, signal?: AbortSignal) =>
  request<{ cleared: boolean }>(`${url(id)}/chats/${encodeURIComponent(chat)}/read`, { ...body('PUT', { messageId }), signal });
