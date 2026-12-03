import { useEffect, useMemo, useState, createContext } from 'react';
import { Route, Routes } from 'react-router-dom';
import './App.css';
import { auth, googleProvider, firebaseInitError } from './firebase';
import { OnboardingView } from './components/views/OnboardingView';
import { onAuthStateChanged, signInWithPopup, type User } from 'firebase/auth';

import { HomeView } from './components/views/HomeView';
import ChatListView from './components/views/ChatListView';
import ChatView from './components/views/ChatView';
import GroupDetailView from './components/views/GroupDetailView';

interface AuthContextProps {
  user: User | null;
}

export const AuthContext = createContext<AuthContextProps>({ user: null });

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const userInfo = useMemo(() => {
    if (!user) return null;
    return {
      displayName: user.displayName || 'Sin nombre',
      email: user.email || 'Sin email',
      photoURL: user.photoURL || undefined,
      uid: user.uid,
    };
  }, [user]);

  async function handleGoogleLogin() {
    setError(null);
    try {
      if (!auth || !googleProvider) throw new Error('Firebase no está inicializado');
      await signInWithPopup(auth, googleProvider);
    } catch (e: any) {
      setError(e?.message || 'Error en login');
    }
  }

  if (firebaseInitError) {
    return (
      <OnboardingView
        onGoogleLogin={handleGoogleLogin}
        error={error}
        firebaseInitError={firebaseInitError}
      />
    );
  }

  if (loading) {
    return (
      <div className="onboarding-root">
        <div className="card-onboarding">
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

  if (userInfo) {
    return (
      <AuthContext.Provider value={{ user }}>
        <Routes>
          <Route path="/" element={<HomeView user={userInfo} />} />
          <Route path="/groups/:groupId" element={<GroupDetailView />} />
          <Route path="/groups/:groupId/chats" element={<ChatListView />} />
          <Route path="/groups/:groupId/chats/:chatId" element={<ChatView />} />
        </Routes>
      </AuthContext.Provider>
    );
  }

  return (
    <OnboardingView
      onGoogleLogin={handleGoogleLogin}
      error={error}
      firebaseInitError={null}
    />
  );
}

export default App;
