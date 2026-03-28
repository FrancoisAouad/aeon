import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu } from 'primereact/menu';
import type { Menu as MenuRef } from 'primereact/menu';
import './top-bar.css';
import { UserMenuButton } from '../../atoms/user-menu-button/user-menu-button';
import DefaultAvatar from '../../../assets/images/default-image.jpg';
import { logout } from '../../../pages/login/login.service';

export const TopNavBar: React.FC<{ pageTitle: string }> = ({ pageTitle }) => {
  const [userMenuVisible, setUserMenuVisible] = useState(false);

  const menuRef = React.useRef<MenuRef>(null);
  const navigate = useNavigate();

  const unreadMessages = 4;
  const pendingDocs = 9;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const userMenuItems = useMemo(() => [
    {
      label: 'Profile',
      icon: 'pi pi-user',
      command: () => {
        console.log('View Profile');
      },
    },
    {
      label: 'Settings',
      icon: 'pi pi-cog',
      command: () => {
        console.log('View Settings');
      },
    },
    { separator: true },
    {
      label: 'Logout',
      icon: 'pi pi-sign-out',
      command: handleLogout,
    },
  ], [handleLogout]);

  const handleToggleMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    menuRef.current?.toggle(event);
  };

  const profileImageSource = DefaultAvatar;

  return (
    <header className="top-nav-bar-container">
      <div className="nav-title-section">
        <span className="current-page-title">{pageTitle}</span>
      </div>

      <div className="nav-actions-section">
        <Menu model={userMenuItems} popup ref={menuRef} onHide={() => setUserMenuVisible(false)} />

        <UserMenuButton
          username="Francois"
          imageUrl={profileImageSource}
          onClick={handleToggleMenu}
          ariaControls="user-menu-popup"
          ariaHaspopup={true}
        />
      </div>
    </header>
  );
};
