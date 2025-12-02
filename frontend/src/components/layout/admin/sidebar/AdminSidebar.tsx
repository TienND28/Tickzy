import React from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Bell, Users, Calendar, FileText, Tag, MapPin, MessageSquare, Star, ChevronLeft, ChevronRight } from 'lucide-react';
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
      icon: LayoutDashboard,
      path: '/admin/dashboard',
      tooltip: 'Tổng quan hệ thống và thống kê'
    },
    {
      id: 'notifications',
      title: 'Quản lý thông báo',
      icon: Bell,
      path: '/admin/notifications',
      tooltip: 'Gửi và quản lý thông báo đến người dùng'
    },
    {
      id: 'users',
      title: 'Quản lý người dùng',
      icon: Users,
      path: '/admin/users',
      tooltip: 'Quản lý tài khoản người dùng'
    },
    {
      id: 'events',
      title: 'Quản lý Sự kiện',
      icon: Calendar,
      path: '/admin/events',
      tooltip: 'Tạo và quản lý sự kiện, vé'
    },
    {
      id: 'activity-logs',
      title: 'Quản lý log',
      icon: FileText,
      path: '/admin/activity-logs',
      tooltip: 'Xem hoạt động, đăng ký mới và API đã test'
    },
    {
      id: 'event-types',
      title: 'Loại Sự kiện',
      icon: Tag,
      path: '/admin/event-types',
      tooltip: 'Quản lý loại sự kiện'
    },
    {
      id: 'venues',
      title: 'Địa điểm',
      icon: MapPin,
      path: '/admin/venues',
      tooltip: 'Quản lý địa điểm'
    },
    {
      id: 'messages',
      title: 'Tin nhắn',
      icon: MessageSquare,
      path: '/admin/messages',
      tooltip: 'Xem và quản lý tin nhắn'
    },
    {
      id: 'feedback',
      title: 'Đánh giá',
      icon: Star,
      path: '/admin/feedback',
      tooltip: 'Xem và quản lý đánh giá từ người dùng'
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
          <ul className="nav-list">
            {menuItems.map((item) => (
              <li key={item.id} className="nav-item">
                  <Link
                  to={item.path}
                  className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                  title={collapsed ? item.tooltip : ''}
                >
                  {React.createElement(item.icon, { className: 'nav-icon', size: 20 })}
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

      <div className="sidebar-footer">
        <button
          className="collapse-btn"
          onClick={onToggle}
          title={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
        >
          {collapsed ? (
            <ChevronRight className="collapse-icon" size={16} />
          ) : (
            <ChevronLeft className="collapse-icon" size={16} />
          )}
          {!collapsed && <span className="collapse-text">Thu gọn thanh bên</span>}
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
