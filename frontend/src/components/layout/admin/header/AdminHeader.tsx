import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, LogOut } from 'lucide-react';
import { useAdminProfile } from '../../../../contexts/AdminProfileContext';
import './AdminHeader.scss';

interface User {
  name?: string;
  fullName?: string;
  email?: string;
  avatar?: string;
  picture?: string;
}

interface AdminHeaderProps {
  user: User;
  onLogout: () => void;
}

const AdminHeader: React.FC<AdminHeaderProps> = ({
  user,
  onLogout
}) => {
  const { profile } = useAdminProfile();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleUserMenuToggle = () => {
    setShowUserMenu(!showUserMenu);
  };

  const handleSettings = () => {
    navigate('/admin/settings');
    setShowUserMenu(false);
  };

  const handleLogout = () => {
    onLogout();
    setShowUserMenu(false);
  };

  return (
    <header className="admin-header">
      <div className="header-right">

        {/* User Menu */}
        <div className="user-dropdown">
          <button
            className="user-profile"
            onClick={handleUserMenuToggle}
          >
            <div className="user-avatar">
              {profile.avatar ? (
                <img 
                  src={profile.avatar} 
                  alt={profile.name}
                  className="avatar-image"
                />
              ) : (
                <span className="avatar-initial">
                  {profile.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="user-info">
              <span className="user-name">{profile.name}</span>
              <span className="user-role"> admin</span>
            </div>
            <span className="dropdown-arrow">▼</span>
          </button>

          {showUserMenu && (
            <div className="dropdown-menu user-menu">
              <div className="menu-items">
                <button className="menu-item" onClick={handleSettings}>
                  <Settings className="item-icon" size={16} />
                  <span className="item-text">Cài đặt cá nhân</span>
                </button>
                <div className="menu-divider"></div>
                <button className="menu-item logout" onClick={handleLogout}>
                  <LogOut className="item-icon" size={16} />
                  <span className="item-text">Đăng xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Overlay for dropdowns */}
      {showUserMenu && (
        <div 
          className="dropdown-overlay"
          onClick={() => {
            setShowUserMenu(false);
          }}
        />
      )}
    </header>
  );
};

export default AdminHeader;
