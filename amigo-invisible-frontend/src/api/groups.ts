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
};
export type Participant = { uid: string; name: string };
export type GroupDetail = Group & { ownerId: string; participants: Participant[] };
export type Invitation = { name: string; names: string[]; closed: string | null; alreadyMember: boolean };
export type Wish = { own: string; recipient: string };
export type Chat = { id: string; name: string; role: 'secret' | 'recipient' | 'archive' };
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

export const getGroups = () => request<Group[]>('/groups');
export const getGroup = (id: string) => request<GroupDetail>(url(id));
export const createGroup = (value: GroupCreateBody) => request<{ id: string }>('/groups', body('POST', value));
export const getInvitation = (code: string) => request<Invitation>(`/invitations/${encodeURIComponent(code)}`);
export const joinGroup = (code: string, name: string) => request<{ id: string }>(`${url(code)}/participants`, body('POST', { name }));
export const drawGroup = (id: string, exclusions: [string, string][]) => request<unknown>(`${url(id)}/draw`, body('POST', { exclusions }));
export const getWishes = (id: string) => request<Wish>(`${url(id)}/wishes`);
export const saveWish = (id: string, text: string) => request<{ text: string }>(`${url(id)}/wishes`, body('PUT', { text }));
export const getChats = (id: string) => request<Chat[]>(`${url(id)}/chats`);
export const getMessages = (id: string, chat: string) => request<Message[]>(messages(id, chat));
export const sendMessage = (id: string, chat: string, text: string) => request<Message>(messages(id, chat), body('POST', { text }));

export type ChatNotification = { groupId: string; groupName: string; chatId: string; chatName: string; timestamp: string };

export const getNotifications = () => request<ChatNotification[]>('/notifications');
export const markChatRead = (id: string, chat: string, messageId: string) =>
  request<{ cleared: boolean }>(`${url(id)}/chats/${encodeURIComponent(chat)}/read`, body('PUT', { messageId }));
