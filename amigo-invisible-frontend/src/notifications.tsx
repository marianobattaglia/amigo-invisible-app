import { useEffect, useState, type ReactNode } from 'react';
import { getNotifications, type ChatNotification } from './api/groups';
import { NotificationContext } from './notificationContext';

export function NotificationsProvider({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const [notices, setNotices] = useState<ChatNotification[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let controller: AbortController | undefined;
    let disposed = false;
    const refresh = () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      void getNotifications(current.signal).then((result) => {
        if (disposed || current.signal.aborted) return;
        setNotices(result);
        setLoaded(true);
        setFailed(false);
      }, () => {
        if (!disposed && !current.signal.aborted) setFailed(true);
      });
    };
    refresh();
    const interval = window.setInterval(refresh, 20_000);
    window.addEventListener('chat-read', refresh);
    return () => {
      disposed = true;
      controller?.abort();
      window.clearInterval(interval);
      window.removeEventListener('chat-read', refresh);
    };
  }, [generation, enabled]);

  return <NotificationContext.Provider value={{ notices, loaded, failed, refresh: () => setGeneration((value) => value + 1) }}>{children}</NotificationContext.Provider>;
}

