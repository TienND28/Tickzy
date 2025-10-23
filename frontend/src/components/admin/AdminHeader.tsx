import React, { useState } from 'react';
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
  darkMode: boolean;
  onToggleDarkMode: () => void;
  language: string;
  onLanguageChange: (lang: string) => void;
}

const AdminHeader: React.FC<AdminHeaderProps> = ({
  user,
  onLogout,
  darkMode,
  onToggleDarkMode,
  language,
  onLanguageChange
}) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);

  const languages = [
    { code: 'vi', name: 'Tiếng Việt', flag: '🇻🇳' },
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'ja', name: '日本語', flag: '🇯🇵' }
  ];

  const currentLanguage = languages.find(lang => lang.code === language) || languages[0];

  const handleUserMenuToggle = () => {
    setShowUserMenu(!showUserMenu);
    setShowLanguageMenu(false);
  };

  const handleLanguageMenuToggle = () => {
    setShowLanguageMenu(!showLanguageMenu);
    setShowUserMenu(false);
  };

  const handleLanguageChange = (langCode: string) => {
    onLanguageChange(langCode);
    setShowLanguageMenu(false);
  };

  const handleLogout = () => {
    onLogout();
    setShowUserMenu(false);
  };

  return (
    <header className="admin-header">
      <div className="header-left">
        <div className="breadcrumb">
          <span className="breadcrumb-item">Admin Panel</span>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Dashboard</span>
        </div>
      </div>

      <div className="header-right">
        {/* Theme Toggle */}
        <button
          className="header-btn theme-toggle"
          onClick={onToggleDarkMode}
          title={darkMode ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
        >
          <span className="btn-icon">
            {darkMode ? '☀️' : '🌙'}
          </span>
        </button>

        {/* Language Toggle */}
        <div className="language-dropdown">
          <button
            className="header-btn language-toggle"
            onClick={handleLanguageMenuToggle}
            title="Chuyển đổi ngôn ngữ"
          >
            <span className="btn-icon">{currentLanguage.flag}</span>
            <span className="btn-text">{currentLanguage.name}</span>
            <span className="dropdown-arrow">▼</span>
          </button>
          
          {showLanguageMenu && (
            <div className="dropdown-menu">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  className={`dropdown-item ${language === lang.code ? 'active' : ''}`}
                  onClick={() => handleLanguageChange(lang.code)}
                >
                  <span className="item-icon">{lang.flag}</span>
                  <span className="item-text">{lang.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="user-dropdown">
          <button
            className="user-profile"
            onClick={handleUserMenuToggle}
          >
            <div className="user-avatar">
              {user.avatar || user.picture ? (
                <img 
                  src={user.avatar || user.picture} 
                  alt={user.fullName || user.name || user.email}
                  className="avatar-image"
                />
              ) : (
                <span className="avatar-initial">
                  {(user.fullName || user.name || user.email)?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="user-info">
              <span className="user-name">{user.fullName || user.name || 'admin'}</span>
              <span className="user-role">👑 admin</span>
            </div>
            <span className="dropdown-arrow">▼</span>
          </button>

          {showUserMenu && (
            <div className="dropdown-menu user-menu">
              <div className="menu-header">
                <div className="user-avatar-large">
                  {user.avatar || user.picture ? (
                    <img 
                      src={user.avatar || user.picture} 
                      alt={user.fullName || user.name || user.email}
                      className="avatar-image"
                    />
                  ) : (
                    <span className="avatar-initial">
                      {(user.fullName || user.name || user.email)?.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="user-details">
                  <span className="user-name">{user.fullName || user.name || 'admin'}</span>
                  <span className="user-email">{user.email || ''}</span>
                </div>
              </div>
              
              <div className="menu-items">
                <button className="menu-item">
                  <span className="item-icon">⚙️</span>
                  <span className="item-text">Cài đặt cá nhân</span>
                </button>
                
                <button className="menu-item logout" onClick={handleLogout}>
                  <span className="item-icon">🚪</span>
                  <span className="item-text">Đăng xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Overlay for dropdowns */}
      {(showUserMenu || showLanguageMenu) && (
        <div 
          className="dropdown-overlay"
          onClick={() => {
            setShowUserMenu(false);
            setShowLanguageMenu(false);
          }}
        />
      )}
    </header>
  );
};

export default AdminHeader;
