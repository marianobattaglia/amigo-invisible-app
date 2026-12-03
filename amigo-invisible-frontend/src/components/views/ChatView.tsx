import React, { useEffect, useState, useMemo } from 'react';
import moment from 'moment';
import 'moment-timezone';
import './ChatView.css';

import { useParams } from 'react-router-dom';
import { Header } from '../common/Header';
import { sendMessage, getAssignment, type Message, type Assignment } from '../../api/groups';
import { auth, db } from '../../firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { useRef } from 'react';

import DateSeparator from '../ui/chat/DateSeparator';

const ChatView: React.FC = () => {
  const { groupId, chatId } = useParams<{ groupId: string; chatId: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentUserId = auth?.currentUser?.uid;

  useEffect(() => {
    if (!groupId || !chatId || !currentUserId || !db) {
      setLoading(false);
      setError("Información insuficiente para cargar el chat.");
      return;
    }

    const fetchAssignment = getAssignment(groupId, currentUserId);

    const messagesRef = collection(db, 'groups', groupId, 'chats', chatId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

   const fetchMessages = () => {
      let unsubscribeFromSnapshot: () => void;
      return new Promise<Message[]>((resolve, reject) => {
        unsubscribeFromSnapshot = onSnapshot(q, (querySnapshot) => {
          const fetchedMessages: Message[] = [];
          querySnapshot.forEach((doc) => {
            fetchedMessages.push({ id: doc.id, ...doc.data() } as Message);
          });
          setMessages(fetchedMessages);
          resolve(fetchedMessages);
        }, (err) => {
          console.error(err);
          setError('Error al escuchar los mensajes.');
          setLoading(false);
          reject(err);
        });
      }).then((messages) => {
        return { messages, unsubscribe: unsubscribeFromSnapshot };
      });
    };

    Promise.all([fetchAssignment, fetchMessages()])
      .then(([assignment, { messages, unsubscribe }]) => {
        setAssignment(assignment);
        setLoading(false);
        setMessages(messages);

        return () => {
          unsubscribe();
        };
      })
      .catch((err) => {
        setError('Error al cargar la información del chat.');
        console.error(err);
        setLoading(false);
      });

    return () => { };
  }, [groupId, chatId, currentUserId]);

  const participantName = useMemo(() => {
    if (!assignment || !currentUserId || !chatId) return 'Chat';

    // El chatId se forma con los UIDs ordenados: user1_user2
    const participantIds = chatId.split('_');
    const otherUserId = participantIds.find(id => id !== currentUserId);

    if (otherUserId === assignment.receiver.uid) {
      return `Chat con tu Destinatario (${assignment.receiver.name})`;
    }
    if (otherUserId === assignment.giver.uid) {
      return 'Chat con tu Amigo Invisible';
    }
    
    return 'Chat';
  }, [assignment, currentUserId, chatId]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !groupId || !chatId || !currentUserId) return;

    try {
      const sentMessage = await sendMessage(groupId, chatId, {
        senderId: currentUserId,
        text: newMessage,
      });
      setMessages((prevMessages) => [...prevMessages, sentMessage]);
      setNewMessage('');
    } catch (err) {
      setError('Error al enviar el mensaje.');
      console.error(err);
    }
  };

  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const parseDDMMYYYY = (timestamp: string): Date | null => {
    const parts = timestamp.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (parts) {
      const day = parseInt(parts[1], 10);
      const month = parseInt(parts[2], 10); // 1-indexed
      const year = parseInt(parts[3], 10);

      const date = new Date(year, month - 1, day);
      if (!isNaN(date.getTime()) && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
        console.log('Parsed DD/MM/AAAA:', timestamp, '->', date);
        return date;
      }
    }
    return null;
  };

  const parseFirebaseStringFormat = (timestamp: string): Date | null => {
    try {
      const dateRegex = /(\d{1,2}) de (\w+) de (\d{4}), (\d{1,2}:\d{2}:\d{2}\s?[ap]\.m\.) UTC([+-]\d{1,2})/;
      const match = timestamp.match(dateRegex);

      if (match) {
        const [, dayStr, monthName, yearStr, timeStr, utcOffsetStr] = match;
        const monthIndex = [
          'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
          'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
        ].indexOf(monthName.toLowerCase());

        const day = parseInt(dayStr, 10);
        const year = parseInt(yearStr, 10);

        if (monthIndex !== -1 && !isNaN(year) && !isNaN(day)) {
          // Construir una cadena de fecha ISO para un parseo más fiable
          const formattedMonth = String(monthIndex + 1).padStart(2, '0');
          const formattedDay = String(day).padStart(2, '0');
          const isoDate = `${year}-${formattedMonth}-${formattedDay}T${timeStr.replace(' p.m.', ' PM').replace(' a.m.', ' AM')}:00.000${utcOffsetStr}:00`;
          
          const date = new Date(isoDate);
          if (!isNaN(date.getTime())) {
            console.log('Parsed Firebase string format:', timestamp, '->', date);
            return date;
          }
        }
      }
      console.error('Error parsing string timestamp (Firebase format):', timestamp);
      return null;
    } catch (error) {
      console.error('Error parsing string timestamp (Firebase format) with exception:', timestamp, error);
      return null;
    }
  };

  const parseFirebaseObject = (timestamp: any): Date | null => {
    if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp) {
      console.log('Parsed Firebase Timestamp object:', timestamp, '->', new Date(timestamp.seconds * 1000));
      return new Date(timestamp.seconds * 1000);
    }
    return null;
  };

  const parseTimestamp = (timestamp: any): Date | null => {
    if (typeof timestamp === 'string') {
      let date = parseDDMMYYYY(timestamp);
      if (date) return date;

      date = parseFirebaseStringFormat(timestamp);
      if (date) return date;

      console.error('Could not parse string timestamp with any known format:', timestamp);
      return null;
    } else if (typeof timestamp === 'object') {
      const date = parseFirebaseObject(timestamp);
      if (date) return date;
    }

    console.error('Invalid timestamp format:', timestamp);
    return null;
  };

  const groupMessagesByDate = (messages: Message[]) => {
    const groupedMessages: { [date: string]: Message[] } = {};

    messages.forEach((message) => {
      const date: Date | null = parseTimestamp(message.timestamp);
      if (date) {
        const dateString = date.toLocaleDateString('es-AR', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        });
        if (!groupedMessages[dateString]) {
          groupedMessages[dateString] = [];
        }
        groupedMessages[dateString].push(message);
      }
    });

    return groupedMessages;
  };

  const groupedMessages = useMemo(() => groupMessagesByDate(messages), [messages]);

  const getSeparatorText = (date: string): string => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const messageDate = parseTimestamp(date);

    if (!messageDate || isNaN(messageDate.getTime())) {
      console.error('Invalid messageDate:', date, messageDate);
      return "Invalid Date";
    }

    const todayString = today.toLocaleDateString('es-AR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const yesterdayString = yesterday.toLocaleDateString('es-AR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

    const messageDateString = messageDate.toLocaleDateString('es-AR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

    if (todayString === messageDateString) {
      return "Hoy";
    } else if (yesterdayString === messageDateString) {
      return "Ayer";
    } else {
      const diff = today.getTime() - messageDate.getTime();
      const diffDays = Math.ceil(diff / (1000 * 3600 * 24));

      if (diffDays < 7) {
        const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        return days[messageDate.getDay()];
      } else {
        return messageDate.toLocaleDateString('es-AR');
      }
    }
  };

  const formatTime = (timestamp: any): string => {
    const date = parseTimestamp(timestamp);
    if (date) {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return moment(date).tz(timeZone).locale('es').format('HH:mm');
    }
    return '';
  };

  return (
    <div className="app-main">
      <Header showUserMenu />
      <div className="chat-container">
        <div className="chat-header">
          <h2>{participantName}</h2>
        </div>
        <div className="chat-messages" ref={messagesRef}>
          {loading && <p>Cargando mensajes...</p>}
          {error && <p className="error-message">{error}</p>}
          {!loading && Object.entries(groupedMessages).map(([date, messagesForDate]) => (
            <React.Fragment key={date}>
              <DateSeparator dateText={getSeparatorText(date)} />
              {messagesForDate.map((message) => (
                <div key={message.id} className={`message ${message.senderId === currentUserId ? 'me' : 'other'}`}>
                  {message.text}
                  <span className="message-time">{formatTime(message.timestamp)}</span>
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
        <div className="chat-input">
          <input
            type="text"
            placeholder="Escribe un mensaje..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
          />
          <button onClick={handleSendMessage}>Enviar</button>
        </div>
      </div>
    </div>
  );
};

export default ChatView;
