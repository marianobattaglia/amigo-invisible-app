import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAssignment, type Assignment } from '../../api/groups';
import { auth } from '../../firebase';
import { Header } from '../common/Header';

const ChatListView: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAssignment = async () => {
      if (!groupId || !auth?.currentUser) return;
      try {
        const assignmentData = await getAssignment(groupId, auth.currentUser.uid);
        setAssignment(assignmentData);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    fetchAssignment();
  }, [groupId]);

  const handleNavigateToChat = (participantId: string) => {
    if (!groupId || !auth?.currentUser) return;
    
    const currentUserUid = auth.currentUser.uid;
    const participants = [currentUserUid, participantId].sort();
    const chatId = participants.join('_');
    
    navigate(`/groups/${groupId}/chats/${chatId}`);
  };

  if (loading) {
    return (
      <div className="app-main">
        <Header showUserMenu />
        <div className="home-container">
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-main">
        <Header showUserMenu />
        <div className="home-container">
          <p>Error: {error}</p>
        </div>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="app-main">
        <Header showUserMenu />
        <div className="home-container">
          <p>No se encontró la asignación. Asegúrate de que el sorteo se haya realizado.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-main">
      <Header showUserMenu />
      <div className="home-container">
        <h2>Chats</h2>
        <div className="group-list">
          <button className="group-row" onClick={() => handleNavigateToChat(assignment.receiver.uid)}>
            <div className="group-row-title">Chat con tu Destinatario ({assignment.receiver.name}) 🎁</div>
          </button>
          <button className="group-row" onClick={() => handleNavigateToChat(assignment.giver.uid)}>
            <div className="group-row-title">Chat con tu Amigo Invisible 🕵️</div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatListView;
