import { errorText, useCalendarClock, useResource, useOperationSignal } from '../resource';
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getChats, getMessages, markChatRead, sendMessage, type Chat, type Message } from '../api/groups';
import { ApiError } from '../api/client';
import { currentZone, today } from '../exchange';
import { LinkedText, Loading, Notice } from './shared';

import { IncognitoIcon } from './IncognitoIcon';

const weekday = new Intl.DateTimeFormat('es-AR', { weekday: 'long' });
const dateLabel = new Intl.DateTimeFormat('es-AR');
const messageTime = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function dayLabel(date: Date, day: string, currentDay: string) {
  const daysAgo = (Date.parse(currentDay) - Date.parse(day)) / 86_400_000;
  if (daysAgo === 0) return 'Hoy';
  if (daysAgo === 1) return 'Ayer';
  if (daysAgo > 1 && daysAgo < 7) return weekday.format(date);
  return dateLabel.format(date);
}

const chatCopy = {
  secret: { subtitle: 'Quien te hace el regalo', notice: 'Pedile pistas y adiviná quién es.' },
  recipient: { subtitle: 'A quien le hacés el regalo', notice: 'Tu destinatario no sabe quién sos.' },
  archive: { subtitle: 'Conversación anterior', notice: '' },
};

function ChatAvatar({ chat }: { chat: Chat }) {
  return <span className="avatar chat-avatar" aria-hidden="true">
    {chat.role === 'secret' ? <IncognitoIcon />
      : chat.role === 'recipient' ? Array.from(chat.name)[0]?.toLocaleUpperCase('es-AR')
        : <span className="person-icon" />}
  </span>;
}

function ChatHeader({ back, chat, accountActions }: { back: string; chat?: Chat; accountActions: ReactNode }) {
  const copy = chat && chatCopy[chat.role];
  const title = chat?.role === 'secret' ? 'Amigo Invisible' : chat?.name;
  return <header className="chat-header">
    <div className="chat-header-row">
      <Link className="icon-button chat-back" to={back} aria-label="Volver al grupo">
        <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 5-7 7 7 7M5 12h14" /></svg>
      </Link>
      {chat && <ChatAvatar chat={chat} />}
      <div className="chat-identity">
        <h1 title={title}>{title ?? 'Chat'}</h1>
        {copy && <p>{copy.subtitle}</p>}
      </div>
      <div className="chat-mobile-actions">{accountActions}</div>
    </div>
    {copy?.notice && <p className="chat-role-notice"><IncognitoIcon />{copy.notice}</p>}
  </header>;
}

export function ChatView({ accountActions }: { accountActions: ReactNode }) {
  const { groupId = '', chatId = '' } = useParams();
  const load = useCallback((signal: AbortSignal) => getChats(groupId, signal), [groupId]);
  const chats = useResource(groupId, load);
  const back = `/groups/${groupId}`;
  if (!chatId) return <Navigate to={back} replace />;
  const chat = chats.data?.find(({ id }) => id === chatId);
  return <div className={`chat-screen chat-theme-${chat?.role ?? 'archive'}`}>
    <ChatHeader back={back} chat={chat} accountActions={accountActions} />
    {!chats.data ? <div className="chat-status"><Loading error={chats.error} retry={chats.retry} slow={chats.slow} /></div>
      : chat ? <Thread key={`${groupId}:${chatId}`} groupId={groupId} chat={chat} />
        : <div className="chat-status"><Notice error="No se encontró este chat. Abrilo desde el grupo." /></div>}
  </div>;
}

function Thread({ groupId, chat }: { groupId: string; chat: Chat }) {
  const [messages, setMessages] = useState<Message[]>();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);
  const startOperation = useOperationSignal();
  const sendingRequest = useRef(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const version = useRef(0);
  const read = useRef<string | undefined>(undefined);
  const scroll = useRef<HTMLOListElement>(null);
  const followEnd = useRef(true);
  const initialized = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    let timer: number;
    async function refresh() {
      const before = version.current;
      try {
        const result = await getMessages(groupId, chat.id, controller.signal);
        if (disposed || before !== version.current) return;
        setMessages(result);
        setError('');
        const latestIncoming = [...result].reverse().find((message) => !message.mine);
        if (chat.role !== 'archive' && !document.hidden && latestIncoming && read.current !== latestIncoming.id) {
          await markChatRead(groupId, chat.id, latestIncoming.id, controller.signal);
          read.current = latestIncoming.id;
          window.dispatchEvent(new Event('chat-read'));
        }
      } catch (exception) {
        if (!disposed && before === version.current) {
          if (exception instanceof ApiError && [401, 403, 404].includes(exception.status)) setMessages(undefined);
          setError(errorText(exception));
        }
      } finally {
        if (!disposed && chat.role !== 'archive') timer = window.setTimeout(() => void refresh(), 6000);
      }
    }
    void refresh();
    return () => { disposed = true; controller.abort(); window.clearTimeout(timer); };
  }, [groupId, chat.id, chat.role]);

  const now = useCalendarClock();
  const zone = currentZone();
  const currentDay = today(zone, now);
  const timeline = messages?.map((message) => {
    const date = new Date(message.timestamp);
    return { message, date, day: Number.isFinite(date.getTime()) ? today(zone, date) : null };
  });

  useLayoutEffect(() => {
    const list = scroll.current;
    if (!list || !messages) return;
    if (!initialized.current || followEnd.current) list.scrollTop = list.scrollHeight;
    initialized.current = true;
  }, [messages]);

  useLayoutEffect(() => {
    const input = field.current;
    if (!input) return;
    function resizeField(element: HTMLTextAreaElement) {
      const style = getComputedStyle(element);
      const initialHeight = Number.parseFloat(style.minHeight);
      const borders = Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth);
      element.style.height = `${initialHeight}px`;
      element.style.height = `${Math.min(initialHeight * 2, Math.max(initialHeight, element.scrollHeight + borders))}px`;
      const list = scroll.current;
      if (list && followEnd.current) list.scrollTop = list.scrollHeight;
    }
    resizeField(input);
    const resize = () => resizeField(input);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [text]);

  useLayoutEffect(() => {
    const list = scroll.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      if (followEnd.current) list.scrollTop = list.scrollHeight;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sendingRequest.current || !text.trim()) return;
    sendingRequest.current = true;
    const signal = startOperation();
    setSending(true);
    setSendError('');
    try {
      const message = await sendMessage(groupId, chat.id, text, signal);
      version.current++;
      followEnd.current = true;
      setMessages((previous) => [...(previous ?? []).filter(({ id }) => id !== message.id), message]);
      setText('');
    } catch (exception) {
      if (signal.aborted) return;
      setSendError(errorText(exception));
    } finally {
      sendingRequest.current = false;
      setSending(false);
    }
  }
  return <section className="thread" aria-label="Conversación">
      {!messages ? <div className="chat-status"><Loading error={error} /></div>
        : messages.length === 0 ? <p className="chat-status muted">Todavía no hay mensajes.</p> : null}
      <ol className="messages" ref={scroll} tabIndex={0} role="log" aria-label="Mensajes" aria-live="polite" onScroll={(event) => {
        const list = event.currentTarget;
        followEnd.current = list.scrollHeight - list.clientHeight - list.scrollTop < 48;
      }}>
        {timeline?.map(({ message, date, day }, index) => (
          <Fragment key={message.id}>
            {day && day !== timeline[index - 1]?.day && (
              <li className="date-separator"><time dateTime={day}>{dayLabel(date, day, currentDay)}</time></li>
            )}
            <li className={`message-row${message.mine ? ' mine' : ''}`}>
              {!message.mine && <ChatAvatar chat={chat} />}
              <div className="message-bubble">
                <LinkedText text={message.text} />
                {day && chat.showChatMessageTime !== false && <time className="message-time" dateTime={message.timestamp}>{messageTime.format(date)}</time>}
              </div>
            </li>
          </Fragment>
        ))}
      </ol>
      {messages && error && <div className="chat-status"><Notice error={error} /></div>}
      {sendError && <div className="chat-status"><Notice error={sendError} /></div>}
      {chat.role !== 'archive' && <form className="chat-form" autoComplete="off" onSubmit={submit}>
        <label className="sr-only" htmlFor="message">Mensaje</label>
        <textarea ref={field} id="message" name="message" autoComplete="off" inputMode="text" readOnly={sending} rows={1}
          placeholder={chat.role === 'recipient' ? `Escribí a ${chat.name}…` : 'Escribí a tu Amigo Invisible…'}
          value={text} maxLength={4000} onChange={(event) => setText(event.target.value)} />
        <button className="button chat-send" type="submit" aria-label="Enviar mensaje" disabled={sending || !text.trim()}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor"><path d="M21.65 2.35a1 1 0 0 1 .26 1.04l-6 18a1 1 0 0 1-1.86.09l-3.21-6.63-6.63-3.21a1 1 0 0 1 .09-1.86l16.3-7.69a1 1 0 0 1 1.05.26ZM7.17 10.8l4.77 2.31 5.25-5.25-10.02 2.94Zm6.44 3.75 2.11 4.35 3.38-10.14-5.49 5.79Z" /></svg>
        </button>
        <span className="sr-only" role="status">{sending ? 'Enviando mensaje…' : ''}</span>
      </form>}
    </section>;
}
