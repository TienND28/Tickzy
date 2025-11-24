import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const { profile } = useAdminProfile();
  // Defensive helpers to coerce profile fields to string for rendering
  const renderProfileName = (p: any) => {
    if (!p) return 'Admin';
    const name = p.name;
    if (typeof name === 'string') return name;
    if (name && typeof name === 'object') return (name.name || name.fullName || JSON.stringify(name));
    return String(name || p.fullName || 'Admin');
  };

  const renderProfileEmail = (p: any) => {
    if (!p) return '';
    const email = p.email;
    if (typeof email === 'string') return email;
    return String(email || '');
  };
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);

  const languages = [
    { code: 'vi', name: t('language.vietnamese'), flag: '🇻🇳' },
    { code: 'en', name: t('language.english'), flag: '🇺🇸' },
    { code: 'ja', name: t('language.japanese'), flag: '🇯🇵' }
  ];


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
          <span className="breadcrumb-item">{t('nav.adminPanel')}</span>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{t('nav.dashboard')}</span>
        </div>
      </div>

      <div className="header-right">
        {/* Theme Toggle */}
        <button
          className="header-btn theme-toggle"
          onClick={onToggleDarkMode}
          title={t('common.themeToggle')}
        >
          <span className="btn-icon">
            {darkMode ? '☀' : '🌙'}
          </span>
        </button>

        {/* Language Toggle */}
        <div className="language-dropdown">
          <button
            className="header-btn language-toggle"
            onClick={handleLanguageMenuToggle}
            title={t('common.languageToggle')}
          >
            <span className="btn-icon language-icon">文A</span>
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
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt={renderProfileName(profile)}
                  className="avatar-image"
                />
              ) : (
                <span className="avatar-initial">
                  {renderProfileName(profile).charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="user-info">
              <span className="user-name">{renderProfileName(profile)}</span>
              <span className="user-role"> admin</span>
            </div>
            <span className="dropdown-arrow">▼</span>
          </button>

          {showUserMenu && (
            <div className="dropdown-menu user-menu">
              <div className="menu-header">
                <div className="user-avatar-large">
                  {profile.avatar ? (
                    <img
                      src={profile.avatar}
                      alt={renderProfileName(profile)}
                      className="avatar-image"
                    />
                  ) : (
                    <span className="avatar-initial">
                      {renderProfileName(profile).charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="user-details">
                  <span className="user-name">{renderProfileName(profile)}</span>
                  <span className="user-email">{renderProfileEmail(profile)}</span>
                </div>
              </div>

              <div className="menu-items">
                <button className="menu-item logout" onClick={handleLogout}>
                  <span className="item-icon">🚪</span>
                  <span className="item-text">{t('common.logout')}</span>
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
