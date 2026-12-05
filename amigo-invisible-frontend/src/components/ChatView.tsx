import { errorText, useCalendarClock, useResource, useOperationSignal } from '../resource';
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { getChats, getMessages, markChatRead, sendMessage, type Chat, type Message } from '../api/groups';
import { ApiError } from '../api/client';
import { currentZone, today } from '../exchange';
import { Back, Heading, LinkedText, Loading, Notice } from './shared';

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

export function ChatView() {
  const { groupId = '', chatId = '' } = useParams();
  const load = useCallback((signal: AbortSignal) => getChats(groupId, signal), [groupId]);
  const chats = useResource(groupId, load);
  const back = `/groups/${groupId}`;
  if (!chatId) return <Navigate to={back} replace />;
  if (!chats?.data) return <div className="narrow chat-screen"><Back to="/" /><div className="chat-status"><Loading error={chats.error} retry={chats.retry} slow={chats.slow} /></div></div>;
  const chat = chats.data.find(({ id }) => id === chatId);
  if (!chat) return <div className="narrow chat-screen"><Back to={back} /><div className="chat-status"><Notice error="No se encontró este chat. Abrilo desde el grupo." /></div></div>;
  return <Thread key={`${groupId}:${chatId}`} groupId={groupId} chat={chat} />;
}

function Thread({ groupId, chat }: { groupId: string; chat: Chat }) {
  const [messages, setMessages] = useState<Message[]>();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const startOperation = useOperationSignal();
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

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending || !text.trim()) return;
    const signal = startOperation();
    setSending(true);
    setError('');
    try {
      const message = await sendMessage(groupId, chat.id, text, signal);
      version.current++;
      followEnd.current = true;
      setMessages((previous) => [...(previous ?? []).filter(({ id }) => id !== message.id), message]);
      setText('');
    } catch (exception) {
      if (signal.aborted) return;
      setError(errorText(exception));
    } finally {
      setSending(false);
    }
  }
  return <div className="narrow chat-screen">
    <Back to={`/groups/${groupId}`}>Volver al grupo</Back>
    <Heading title={chat.name}>
      {chat.role !== 'archive' && <p className="chat-subtitle">{chat.role === 'recipient'
        ? 'Chat anónimo, no reveles quién sos' : 'Pedile pistas y adiviná quién es'}</p>}
    </Heading>
    <section className="panel thread">
      {!messages ? <Loading error={error} /> : messages.length === 0 ? <p className="muted">Todavía no hay mensajes.</p> : null}
      <ol className="messages" ref={scroll} tabIndex={0} role="log" aria-label="Mensajes" aria-live="polite" onScroll={(event) => {
        const list = event.currentTarget;
        followEnd.current = list.scrollHeight - list.clientHeight - list.scrollTop < 48;
      }}>
        {timeline?.map(({ message, date, day }, index) => (
          <Fragment key={message.id}>
            {day && day !== timeline[index - 1]?.day && (
              <li className="date-separator"><time dateTime={day}>{dayLabel(date, day, currentDay)}</time></li>
            )}
            <li className={`message-bubble${message.mine ? ' mine' : ''}`}>
              <LinkedText text={message.text} />
              {day && <time className="message-time" dateTime={message.timestamp}>{messageTime.format(date)}</time>}
            </li>
          </Fragment>
        ))}
      </ol>
      {messages && <Notice error={error} />}
      {chat.role !== 'archive' && <form className="inline chat-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="message">Mensaje</label>
        <textarea id="message" disabled={sending} rows={2} placeholder="Escribí un mensaje" value={text} maxLength={4000} onChange={(event) => setText(event.target.value)} />
        <button className="button" aria-live="polite" disabled={sending || !text.trim()}>{sending ? 'Enviando…' : 'Enviar'}</button>
      </form>}
    </section>
  </div>;
}
