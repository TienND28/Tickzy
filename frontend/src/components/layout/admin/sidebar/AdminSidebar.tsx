import React from 'react';
import { Link } from 'react-router-dom';
import Clock from '../clock/Clock';
import './AdminSidebar.scss';

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  currentPath: string;
}

const AdminSidebar: React.FC<AdminSidebarProps> = ({ collapsed, onToggle, currentPath }) => {
  const menuItems = [
    {
      id: 'dashboard',
      title: 'Bảng điều khiển',
      icon: '⊞',
      path: '/admin/dashboard',
      tooltip: 'Tổng quan hệ thống và thống kê'
    },
    {
      id: 'notifications',
      title: 'Quản lý thông báo',
      icon: '🔔',
      path: '/admin/notifications',
      tooltip: 'Gửi và quản lý thông báo đến người dùng'
    },
    {
      id: 'users',
      title: 'Quản lý người dùng',
      icon: '👥',
      path: '/admin/users',
      tooltip: 'Quản lý tài khoản người dùng'
    },
    {
      id: 'events',
      title: 'Quản lý Sự kiện',
      icon: '🎪',
      path: '/admin/events',
      tooltip: 'Tạo và quản lý sự kiện, vé'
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
      title: 'Cài đặt cá nhân',
      icon: '⚙️',
      path: '/admin/settings',
      tooltip: 'Thông tin cá nhân và cài đặt'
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
            </div>
          )}
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <h3 className="section-title">BẢNG ĐIỀU KHIỂN</h3>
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
          <h3 className="section-title">TRUNG TÂM CÁ NHÂN</h3>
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
          title={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
        >
          <span className="collapse-icon">
            {collapsed ? '▶' : '◀'}
          </span>
          {!collapsed && <span className="collapse-text">Thu gọn thanh bên</span>}
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
