import { request } from './client';

export type GroupCreateBody = {
  name: string;
  budget?: number;
  drawDate?: string; // ISO
  ownerId?: string;
  ownerName?: string;
  ownerEmail?: string;
};
export type CreateGroupResp = { id: string };

export function createGroup(body: GroupCreateBody) {
  return request<CreateGroupResp>('/groups', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export type GroupStatus = { status: string };

export function getGroupStatus(groupId: string) {
  return request<GroupStatus>(`/groups/${groupId}/status`);
}

export type AddParticipantBody = { name: string; email?: string | null; uid: string };
export type AddParticipantResp = { id: string };

export function addParticipant(groupId: string, body: AddParticipantBody) {
  return request<AddParticipantResp>(`/groups/${groupId}/participants`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export type Group = {
  id: string;
  name: string;
  // ... otros campos de grupo
};

export function getGroups(userId:string) {
  return request<Group[]>(`/groups?userId=${userId}`);
}

export type Participant = {
  uid: string;
  name: string;
  email: string;
};

export type GroupDetail = {
  id: string;
  name: string;
  code: string;
  participants: Participant[];
  isDrawDone: boolean;
};

export function getGroupDetail(groupId: string) {
  return request<GroupDetail>(`/groups/${groupId}`);
}

export function drawGroup(groupId: string) {
  return request<{ ok: boolean; count: number }>(`/groups/${groupId}/draw`, {
    method: 'POST',
  });
}

export type Assignment = {
  receiver: Participant;
  giver: Participant;
};

export function getAssignment(groupId: string, userId: string) {
  return request<Assignment>(`/groups/${groupId}/assignments?userId=${userId}`);
}

// Chat types
export type Chat = {
  id: string;
  groupId: string;
  participants: string[];
};

export type Message = {
  id: string;
  senderId: string;
  text: string;
  timestamp: string; // ISO Date
};

export function getChats(userId: string) {
  return request<Chat[]>(`/chats?userId=${userId}`);
}

export function getMessages(groupId: string, chatId: string) {
  return request<Message[]>(`/groups/${groupId}/chats/${chatId}/messages`);
}

export type SendMessageBody = {
  senderId: string;
  text: string;
};

export function sendMessage(groupId: string, chatId: string, body: SendMessageBody) {
  return request<Message>(`/groups/${groupId}/chats/${chatId}/messages`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
