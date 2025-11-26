import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Clock from '../clock/Clock';
import './AdminSidebar.scss';

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  currentPath: string;
}

const AdminSidebar: React.FC<AdminSidebarProps> = ({ collapsed, onToggle, currentPath }) => {
  const { t } = useTranslation();

  const menuItems = [
    {
      id: 'dashboard',
      title: t('sidebar.dashboard'),
      icon: '⊞',
      path: '/admin/dashboard',
      tooltip: t('sidebar.dashboard.tooltip')
    },
    {
      id: 'notifications',
      title: t('sidebar.notifications'),
      icon: '🔔',
      path: '/admin/notifications',
      tooltip: t('sidebar.notifications.tooltip')
    },
    {
      id: 'users',
      title: t('sidebar.users'),
      icon: '👥',
      path: '/admin/users',
      tooltip: t('sidebar.users.tooltip')
    },
    {
      id: 'events',
      title: t('sidebar.events'),
      icon: '🎪',
      path: '/admin/events',
      tooltip: t('sidebar.events.tooltip')
    },
    {
      id: 'activity-logs',
      title: 'Quản lý log',
      icon: '📜',
      path: '/admin/activity-logs',
      tooltip: 'Xem hoạt động, đăng ký mới và API đã test'
    },

    {
      id: 'event-types',
      title: 'Loại Sự kiện',
      icon: '🏷️',
      path: '/admin/event-types',
      tooltip: 'Quản lý loại sự kiện'
    },
    {
      id: 'venues',
      title: 'Địa điểm',
      icon: '📍', // Location icon for venues
      path: '/admin/venues',
      tooltip: 'Quản lý địa điểm'
    }
  ];

  const personalItems = [
    {
      id: 'settings',
      title: t('sidebar.settings'),
      icon: '⚙️',
      path: '/admin/settings',
      tooltip: t('sidebar.settings.tooltip')
    }
  ];

  const isActive = (path: string) => {
    return currentPath === path || currentPath.startsWith(path + '/');
  };

  return (
    <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="logo">
          <img src="/Logo.png" alt="Tickzy" className="logo-image" />
          {!collapsed && (
            <div className="logo-text">
              <span className="logo-title">Tickzy</span>
              <span className="logo-subtitle">Admin Panel</span>
            </div>
          )}
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <h3 className="section-title">{t('sidebar.sections.dashboard')}</h3>
          <ul className="nav-list">
            {menuItems.map((item) => (
              <li key={item.id} className="nav-item">
                <Link
                  to={item.path}
                  className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                  title={collapsed ? item.tooltip : ''}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {!collapsed && <span className="nav-text">{item.title}</span>}
                  {collapsed && (
                    <div className="nav-tooltip">
                      <div className="tooltip-content">
                        <span className="tooltip-title">{item.title}</span>
                        <span className="tooltip-desc">{item.tooltip}</span>
                      </div>
                    </div>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="nav-section">
          <h3 className="section-title">{t('sidebar.sections.personal')}</h3>
          <ul className="nav-list">
            {personalItems.map((item) => (
              <li key={item.id} className="nav-item">
                <Link
                  to={item.path}
                  className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                  title={collapsed ? item.tooltip : ''}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {!collapsed && <span className="nav-text">{item.title}</span>}
                  {collapsed && (
                    <div className="nav-tooltip">
                      <div className="tooltip-content">
                        <span className="tooltip-title">{item.title}</span>
                        <span className="tooltip-desc">{item.tooltip}</span>
                      </div>
                    </div>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {!collapsed && <Clock />}

      <div className="sidebar-footer">
        <button
          className="collapse-btn"
          onClick={onToggle}
          title={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
        >
          <span className="collapse-icon">{collapsed ? '▶' : '◀'}</span>
          {!collapsed && <span className="collapse-text">{t('sidebar.collapse')}</span>}
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
