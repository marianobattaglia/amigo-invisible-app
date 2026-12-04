import { errorText, useCalendarClock, useResource } from '../resource';
import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { getChats, getMessages, markChatRead, sendMessage, type Chat, type Message } from '../api/groups';
import { currentZone, today } from '../exchange';
import { Back, Heading, Loading, Notice } from './shared';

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
  const load = useCallback(() => getChats(groupId), [groupId]);
  const chats = useResource(groupId, load);
  const back = `/groups/${groupId}`;
  if (!chatId) return <Navigate to={back} replace />;
  if (!chats?.data) return <><Back to={back} /><Loading error={chats?.error} /></>;
  const chat = chats.data.find(({ id }) => id === chatId);
  if (!chat) return <><Back to={back} /><Notice error="No se encontró este chat. Abrilo desde el grupo." /></>;
  return <Thread key={`${groupId}:${chatId}`} groupId={groupId} chat={chat} />;
}

function Thread({ groupId, chat }: { groupId: string; chat: Chat }) {
  const [messages, setMessages] = useState<Message[]>();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const version = useRef(0);
  const read = useRef<string | undefined>(undefined);
  const scroll = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let disposed = false;
    let timer: number;
    async function refresh() {
      const before = version.current;
      try {
        const result = await getMessages(groupId, chat.id);
        if (disposed || before !== version.current) return;
        setMessages(result);
        const latestIncoming = [...result].reverse().find((message) => !message.mine);
        if (chat.role !== 'archive' && !document.hidden && latestIncoming && read.current !== latestIncoming.id) {
          const status = await markChatRead(groupId, chat.id, latestIncoming.id);
          read.current = latestIncoming.id;
          if (status.cleared) window.dispatchEvent(new Event('chat-read'));
        }
      } catch (exception) {
        if (!disposed && before === version.current) setError(errorText(exception));
      } finally {
        if (!disposed && chat.role !== 'archive') timer = window.setTimeout(() => void refresh(), 6000);
      }
    }
    void refresh();
    return () => { disposed = true; window.clearTimeout(timer); };
  }, [groupId, chat.id, chat.role]);

  const now = useCalendarClock();
  const zone = currentZone();
  const currentDay = today(zone, now);
  const timeline = messages?.map((message) => {
    const date = new Date(message.timestamp);
    return { message, date, day: Number.isFinite(date.getTime()) ? today(zone, date) : null };
  });

  const count = messages?.length;
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [count]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending || !text.trim()) return;
    setSending(true);
    setError('');
    try {
      const message = await sendMessage(groupId, chat.id, text);
      version.current++;
      setMessages((previous) => [...(previous ?? []).filter(({ id }) => id !== message.id), message]);
      setText('');
    } catch (exception) {
      setError(errorText(exception));
    } finally {
      setSending(false);
    }
  }
  return <div className="narrow chat-screen">
    <Back to={`/groups/${groupId}`}>Volver al grupo</Back>
    <Heading title={chat.name} />
    <section className="panel thread">
      {!messages ? <Loading error={error} /> : messages.length === 0 ? <p className="muted">Todavía no hay mensajes.</p> : null}
      <ol className="messages" ref={scroll} role="log" aria-label="Mensajes" aria-live="polite">
        {timeline?.map(({ message, date, day }, index) => (
          <Fragment key={message.id}>
            {day && day !== timeline[index - 1]?.day && (
              <li className="date-separator"><time dateTime={day}>{dayLabel(date, day, currentDay)}</time></li>
            )}
            <li className={`message-bubble${message.mine ? ' mine' : ''}`}>
              <p className="preserve">{message.text}</p>
              {day && <time className="message-time" dateTime={message.timestamp}>{messageTime.format(date)}</time>}
            </li>
          </Fragment>
        ))}
      </ol>
      {messages && <Notice error={error} />}
      {chat.role !== 'archive' && <form className="inline chat-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="message">Mensaje</label>
        <textarea id="message" rows={2} placeholder="Escribí un mensaje" value={text} maxLength={4000} onChange={(event) => setText(event.target.value)} />
        <button className="button" disabled={sending || !text.trim()}>Enviar</button>
      </form>}
    </section>
  </div>;
}
