import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getNotifications, type ChatNotification } from '../api/groups';

export function HeaderActions({ name, onSignOut }: { name: string | null; onSignOut: () => void }) {
  const [panel, setPanel] = useState<'notifications' | 'account'>();
  const [notices, setNotices] = useState<ChatNotification[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    let request = 0;
    const refresh = () => {
      if (pending || controller.signal.aborted) return;
      pending = true;
      const current = ++request;
      void getNotifications(controller.signal).then((result) => {
        if (controller.signal.aborted || current !== request) return;
        setNotices(result);
        setLoaded(true);
        setFailed(false);
      }, () => {
        if (!controller.signal.aborted && current === request) setFailed(true);
      }).finally(() => { pending = false; });
    };
    refresh();
    const interval = window.setInterval(refresh, 20_000);
    window.addEventListener('chat-read', refresh);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener('chat-read', refresh);
    };
  }, [pathname, panel]);

  function toggle(next: typeof panel) {
    setPanel(panel === next ? undefined : next);
  }

  return <div className="header-actions"
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPanel(undefined); }}
    onKeyDown={(event) => {
      if (event.key !== 'Escape' || !panel) return;
      event.currentTarget.querySelector<HTMLButtonElement>('[aria-expanded=true]')?.focus();
      setPanel(undefined);
    }}>
    <button className="icon-button" type="button" aria-expanded={panel === 'notifications'}
      aria-label={notices.length ? `Notificaciones, ${notices.length} chats sin leer` : 'Notificaciones'}
      onClick={() => toggle('notifications')}>
      <span className="bell-icon" aria-hidden="true" />
      {notices.length > 0 && <span className="notification-dot" aria-hidden="true" />}
    </button>
    <button className="icon-button" type="button" aria-label="Mi cuenta" aria-expanded={panel === 'account'}
      onClick={() => toggle('account')}><span className="person-icon" aria-hidden="true" /></button>
    {panel === 'notifications' && <section className="header-panel panel" aria-label="Notificaciones">
      <h2>Notificaciones</h2>
      {failed && <p role="status">No se pudieron actualizar las notificaciones.</p>}
      {notices.length > 0 ? <ul>{notices.map((notice) =>
        <li key={`${notice.groupId}:${notice.chatId}`}><Link
          to={`/groups/${notice.groupId}/chats/${notice.chatId}`} onClick={() => setPanel(undefined)}>
          <strong>{notice.chatName}</strong><small>{notice.groupName}</small>
        </Link></li>,
      )}</ul> : !failed && <p role="status">{loaded ? 'No tenés mensajes sin leer.' : 'Cargando…'}</p>}
    </section>}
    {panel === 'account' && <section className="header-panel panel stack" aria-label="Mi cuenta">
      {name && <strong>{name}</strong>}
      <button className="button white" onClick={onSignOut}>Cerrar sesión</button>
    </section>}
  </div>;
}
