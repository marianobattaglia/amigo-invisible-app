import { useEffect, useMemo, useState } from 'react';
import { HomeHeader } from '../common/HomeHeader';
import { UIGroupList, type Group } from '../ui/UIGroupList';
import { UIGroupAdd } from '../ui/UIGroupAdd';
import { Header } from '../common/Header';
import { addParticipant, createGroup, getGroups } from '../../api/groups';

type HomeViewProps = {
  user: {
    displayName: string;
    email: string;
    photoURL?: string;
    uid: string;
  };
};

export function HomeView({ user }: HomeViewProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [mode, setMode] = useState<'list' | 'add'>('list');

  const fetchGroups = async () => {
    try {
      const userGroups = await getGroups(user.uid);
      setGroups(userGroups);
      if (userGroups.length === 0) {
        setMode('add');
      }
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleJoinGroup = async (code: string) => {
    try {
      await addParticipant(code, {
        uid: user.uid,
        name: user.displayName,
        email: user.email,
      });
      await fetchGroups(); // Re-fetch groups to update the list
      setMode('list');
    } catch (err) {
      alert((err as Error).message);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, [user.uid]);

  const hasAnyGroup = groups.length > 0;

  const handleCreateGroup = async (name: string) => {
    try {
      await createGroup({
        name,
        ownerId: user.uid,
        ownerName: user.displayName,
        ownerEmail: user.email,
      });
      await fetchGroups(); // Re-fetch groups to update the list
      setMode('list');
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const header = useMemo(() => (
    <HomeHeader photoURL={user.photoURL} />
  ), [user.photoURL]);

  return (
    <div className="app-main">
      <Header showUserMenu />
      <div className="home-container">
        {header}

        {mode === 'list' ? (
          <UIGroupList
            groups={groups}
            onAddMoreGroups={() => setMode('add')}
          />
        ) : (
          <UIGroupAdd
            hasAnyGroup={hasAnyGroup}
            onBackToList={() => setMode('list')}
            onCreateGroup={handleCreateGroup}
            onJoinGroup={handleJoinGroup}
          />
        )}
      </div>
    </div>
  );
}
