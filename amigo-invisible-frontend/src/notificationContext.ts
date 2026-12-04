import { createContext, useContext } from 'react';
import type { ChatNotification } from './api/groups';

type NotificationState = { notices: ChatNotification[]; loaded: boolean; failed: boolean; refresh: () => void };
export const NotificationContext = createContext<NotificationState>({ notices: [], loaded: false, failed: false, refresh: () => {} });
export const useNotifications = () => useContext(NotificationContext);
