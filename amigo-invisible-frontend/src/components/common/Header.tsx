import { useContext, useState, useRef, useEffect } from 'react';

import NotificationsIcon from '../../assets/icons/notifications.svg';
import HelpIcon from '../../assets/icons/help.svg';
import PersonIcon from '../../assets/icons/person.svg';

import { AuthContext } from '../../App';
import { auth } from '../../firebase';
import { signOut } from 'firebase/auth';

type HeaderProps = {
  showUserMenu: boolean;
};

export function Header({ showUserMenu }: HeaderProps) {
  console.log(showUserMenu) // TODO: remove
  const { user } = useContext(AuthContext);
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleNotificationsClick = () => {
    console.log('Notifications clicked');
  };

  const handleHelpClick = () => {
    console.log('Help clicked');
  };

  const handlePersonClick = () => {
    setShowMenu(!showMenu);
  };

  const handleSignOut = async () => {
    try {
      if (auth) {
        await signOut(auth);
        console.log('User signed out');
      }
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const getFirstName = (fullName: string | null | undefined) => {
    if (!fullName) return '';
    return fullName?.split(' ')[0];
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuRef, showMenu]);

  return (
    <header className="app-header" role="banner">
      <div className="app-header-inner">
        <div className="app-header-left">
          <span className="clickable-text" onClick={() => {window.location.href = '/';}}>Tu amigo invisible</span>
        </div>
        <div className="app-header-center" />
        <div className="app-header-right">
          <div style={{display: 'flex', alignItems: 'center'}}>
            <img src={NotificationsIcon} alt="Notifications" onClick={handleNotificationsClick} style={{ cursor: 'pointer', width: '24px', height: '24px' }} />
            <span style={{margin: '0 8px'}}> | </span>
            <img src={HelpIcon} alt="Help" onClick={handleHelpClick} style={{ cursor: 'pointer', width: '24px', height: '24px' }} />
            <span style={{margin: '0 8px'}}> | </span>
            <div style={{position: 'relative'}} ref={menuRef}>
              <img src={PersonIcon} alt="Person" onClick={handlePersonClick} style={{ cursor: 'pointer', width: '24px', height: '24px' }} />
              {showMenu && (
                <div className="dropdown-menu" style={{ position: 'absolute', top: '100%', right: 0, backgroundColor: 'white', border: '1px solid #ccc', borderRadius: '5px', padding: '5px' }}>
                  <button className="dropdown-item" onClick={handleSignOut} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                    Desloguearse
                  </button>
                </div>
              )}
            </div>
          </div>
          <span style={{marginLeft: '10px'}}>{user?.displayName ? getFirstName(user.displayName) : ''}</span>
        </div>
      </div>
    </header>
  );
}
