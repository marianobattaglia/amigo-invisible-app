import { useNavigate } from 'react-router-dom';
import { getGroupStatus } from '../../api/groups';

export type Group = {
  id: string;
  name: string;
  participantsCount?: number;
};

type UIGroupListProps = {
  groups: Group[];
  onAddMoreGroups: () => void;
};

export function UIGroupList({ groups, onAddMoreGroups }: UIGroupListProps) {
  const navigate = useNavigate();

  const handleSelectGroup = async (groupId: string) => {
    const groupStatus = await getGroupStatus(groupId);
    if (groupStatus.status === 'active') {
      navigate(`/groups/${groupId}/chats`);
    } else {
      navigate(`/groups/${groupId}`);
    }
  };

  return (
    <div className="home-section">
      <div className="group-list">
        {groups.length === 0 ? (
          <p style={{ color: '#6b7280' }}>Aún no participas en ninguna sesión</p>
        ) : (
          groups.map((g) => (
            <button key={g.id} className="group-row" onClick={() => handleSelectGroup(g.id)}>
              <div className="group-row-title">{g.name}</div>
              {typeof g.participantsCount === 'number' && (
                <div className="group-row-meta">{g.participantsCount} participantes</div>
              )}
              <div className="group-row-arrow">›</div>
            </button>
          ))
        )}
      </div>
      <button className="primary-btn" onClick={onAddMoreGroups} style={{ marginTop: 12 }}>
        Agregar más grupos
      </button>
    </div>
  );
}
