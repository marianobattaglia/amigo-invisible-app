import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { drawGroup, getGroupDetail, type GroupDetail as GroupDetailType } from '../../api/groups';
import { Header } from '../common/Header';

const GroupDetailView: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const [group, setGroup] = useState<GroupDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGroupDetail = async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const groupDetail = await getGroupDetail(groupId);
      setGroup(groupDetail);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroupDetail();
  }, [groupId]);

  const handleCopyToClipboard = () => {
    if (group?.code) {
      navigator.clipboard.writeText(group.code);
      alert('Código copiado al portapapeles');
    }
  };

  const handleDraw = async () => {
    if (!groupId) return;
    try {
      await drawGroup(groupId);
      alert('Sorteo realizado con éxito');
      fetchGroupDetail(); // Re-fetch to update the draw status
    } catch (err) {
      alert((err as Error).message);
    }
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

  if (!group) {
    return (
      <div className="app-main">
        <Header showUserMenu />
        <div className="home-container">
          <p>No se encontró el grupo.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-main">
      <Header showUserMenu />
      <div className="home-container">
        <div className="group-detail-header">
          <h2>{group.name}</h2>
          <button className="secondary-btn" onClick={handleCopyToClipboard}>
            Código: {group.code}
          </button>
        </div>
        <div className="participants-section">
          <h3>Participantes</h3>
          <ul className="participants-list">
            {group.participants.map((p) => (
              <li key={p.uid}>{p.name}</li>
            ))}
          </ul>
        </div>
        <div className="draw-section">
          {group.isDrawDone ? (
            <button
              className="primary-btn"
              onClick={() => navigate(`/groups/${groupId}/chats`)}
            >
              ¡Escribile a tu amigo!
            </button>
          ) : (
            <button
              className="primary-btn"
              onClick={handleDraw}
            >
              Realizar Sorteo
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default GroupDetailView;
