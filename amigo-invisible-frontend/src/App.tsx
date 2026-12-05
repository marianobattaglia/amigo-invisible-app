import { errorText } from './resource';
import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, firebaseInitError, googleProvider } from './firebase';
import { CreateGroup, Home, InvitationView, Welcome } from './components/EntryViews';
import { GroupView } from './components/GroupViews';
import { ChatView } from './components/ChatView';
import { HeaderActions } from './components/HeaderActions';
import { Loading, Notice } from './components/shared';
import { NotificationsProvider } from './notifications';

export default function App() {
  const { pathname } = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(firebaseInitError);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (account) => {
      setUser(account);
      setLoading(false);
    }, (exception) => {
      setError(errorText(exception));
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let focusTimer: number;
    let viewportFrame = 0;
    const revealFocusedField = () => {
      const field = document.activeElement;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) || field.closest('.chat-screen')) return;
      if (field.hasAttribute('data-reveal-on-keyboard')) {
        const visibleBottom = viewport.offsetTop + viewport.height - 12;
        const action = field.form?.querySelector('button[type="submit"], button:not([type])');
        const actionBottom = action?.getBoundingClientRect().bottom ?? visibleBottom;
        const fieldBounds = field.getBoundingClientRect();
        const headerHeight = document.querySelector('.topbar')?.getBoundingClientRect().height ?? 0;
        const availableAbove = fieldBounds.top - viewport.offsetTop - headerHeight - 8;
        const shift = Math.max(fieldBounds.bottom - visibleBottom, Math.min(actionBottom - visibleBottom, availableAbove));
        if (shift > 1) window.scrollBy(0, shift);
        return;
      }
      field.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    const update = () => {
      if (viewportFrame) return;
      viewportFrame = window.requestAnimationFrame(() => {
        viewportFrame = 0;
        const { height, offsetTop } = viewport;
        const { style } = document.documentElement;
        style.setProperty('--visible-height', `${height}px`);
        style.setProperty('--visible-top', `${offsetTop}px`);
        style.setProperty('--obscured-bottom', `${Math.max(0, window.innerHeight - height - offsetTop)}px`);
        window.clearTimeout(focusTimer);
        focusTimer = window.setTimeout(revealFocusedField, 100);
      });
    };
    const focus = () => {
      window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(revealFocusedField, 350);
    };
    update();
    document.addEventListener('focusin', focus);
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      window.cancelAnimationFrame(viewportFrame);
      window.clearTimeout(focusTimer);
      document.removeEventListener('focusin', focus);
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      document.documentElement.style.removeProperty('--visible-height');
      document.documentElement.style.removeProperty('--visible-top');
      document.documentElement.style.removeProperty('--obscured-bottom');
    };
  }, []);

  async function login() {
    if (!auth || !googleProvider) return false;
    setError(null);
    setBusy(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      setUser(credential.user);
      return true;
    } catch (exception) {
      setError(errorText(exception));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const access = { run: login, busy: busy || !auth, error };
  const welcome = <Welcome login={access} />;

  const chatScreen = Boolean(user && /^\/groups\/[^/]+\/chats(?:\/|$)/.test(pathname));
  const accountActions = user && <HeaderActions key={user.uid} name={user.displayName} onSignOut={() => {
    if (auth) void signOut(auth).catch((exception: unknown) => setError(errorText(exception)));
  }} />;

  return <NotificationsProvider key={user?.uid ?? 'signed-out'} enabled={Boolean(user)}>
    <header className="topbar">
      <div className="shell topbar-inner">
        <Link className="brand" to="/"><span aria-hidden="true">✦</span> Amigo Invisible</Link>
        {accountActions}
      </div>
    </header>
    <main className={chatScreen ? 'shell chat-main' : 'shell'} id="main-content">
      {user && <Notice error={error} />}
      {loading ? <Loading /> : <Routes>
        <Route path="/" element={user ? <Home key={user.uid} user={user} /> : welcome} />
        <Route path="/unirse/:code" element={user ? <InvitationView key={`${pathname}:${user.uid}`} user={user} /> : welcome} />
        <Route path="/groups/new" element={user ? <CreateGroup key={user.uid} user={user} /> : welcome} />
        <Route path="/groups/:groupId" element={user ? <GroupView key={`${pathname}:${user.uid}`} user={user} /> : welcome} />
        <Route path="/groups/:groupId/draw" element={user ? <GroupView key={`${pathname}:${user.uid}`} user={user} draw /> : welcome} />
        <Route path="/groups/:groupId/chats/:chatId?" element={user ? <ChatView key={`${pathname}:${user.uid}`} accountActions={accountActions} /> : welcome} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>}
    </main>
  </NotificationsProvider>;
}
