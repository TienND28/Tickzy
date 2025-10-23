import React from 'react';
import { Link } from 'react-router-dom';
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
      icon: '📊',
      path: '/admin/dashboard',
      description: 'Tổng quan hệ thống'
    },
    {
      id: 'notifications',
      title: 'Quản lý thông báo',
      icon: '🔔',
      path: '/admin/notifications',
      description: 'Gửi và quản lý thông báo'
    },
    {
      id: 'users',
      title: 'Quản lý User',
      icon: '👥',
      path: '/admin/users',
      description: 'Quản lý người dùng'
    },
    {
      id: 'events',
      title: 'Quản lý Sự kiện',
      icon: '🎪',
      path: '/admin/events',
      description: 'Quản lý sự kiện và vé'
    }
  ];

  const personalItems = [
    {
      id: 'settings',
      title: 'Cài đặt cá nhân',
      icon: '⚙️',
      path: '/admin/settings',
      description: 'Thông tin cá nhân'
    }
  ];

  const isActive = (path: string) => {
    return currentPath === path || currentPath.startsWith(path + '/');
  };

  return (
    <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="logo">
          <span className="logo-icon">🎉</span>
          {!collapsed && (
            <div className="logo-text">
              <span className="logo-title">EventHub</span>
              <span className="logo-subtitle">Admin Panel</span>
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
                  title={collapsed ? item.title : ''}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {!collapsed && (
                    <>
                      <span className="nav-text">{item.title}</span>
                      <span className="nav-description">{item.description}</span>
                    </>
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
                  title={collapsed ? item.title : ''}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {!collapsed && (
                    <>
                      <span className="nav-text">{item.title}</span>
                      <span className="nav-description">{item.description}</span>
                    </>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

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
