import { useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase';

export function UserMenu() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleLogout() {
    if (!auth) return;
    try {
      await signOut(auth);
      setOpen(false);
    } catch (err) {
      console.error('Error al cerrar sesión', err);
    }
  }

  return (
    <div ref={menuRef} className="user-menu">
      <button
        className="user-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="user-icon" aria-hidden>
          {/* Silueta simple en SVG */}
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
            <path d="M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5zm0 2c-4.418 0-8 2.239-8 5v1h16v-1c0-2.761-3.582-5-8-5z"/>
          </svg>
        </span>
      </button>
      {open && (
        <div className="dropdown-menu" role="menu">
          <button className="dropdown-item" role="menuitem" onClick={handleLogout}>Cerrar sesión</button>
        </div>
      )}
    </div>
  );
}


