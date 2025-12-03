import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Bell, Users, Calendar, FileText, Tag, MapPin, MessageSquare, Star, ChevronLeft, ChevronRight, DollarSign } from 'lucide-react';
import { chatService, ChatConversation } from '../../../../services/chatService';
import { socketChatService, SocketMessage } from '../../../../services/socketChatService';
import { getAllNotifications } from '../../../../services/notificationService';
import './AdminSidebar.scss';

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  currentPath: string;
}

const AdminSidebar: React.FC<AdminSidebarProps> = ({ collapsed, onToggle, currentPath }) => {
  const [unreadConversationsCount, setUnreadConversationsCount] = useState<number>(0);
  const [withdrawalRequestsCount, setWithdrawalRequestsCount] = useState<number>(0);

  // Fetch số lượng conversations có unread messages
  useEffect(() => {
    const fetchUnreadConversations = async () => {
      try {
        console.log('[AdminSidebar] Fetching unread conversations count...');
        const conversations = await chatService.getConversations();
        
        // Đếm số lượng conversations có unreadCount > 0
        const count = conversations.filter((conv: ChatConversation) => {
          const unreadCount = conv.unreadCount || 0;
          return unreadCount > 0;
        }).length;
        
        console.log('[AdminSidebar] Unread conversations count:', count);
        setUnreadConversationsCount(count);
      } catch (error: any) {
        console.error('[AdminSidebar] Error fetching unread conversations:', error);
      }
    };

    // Connect Socket.IO nếu chưa connect
    socketChatService.connect();

    // Fetch ngay lập tức
    fetchUnreadConversations();

    // Setup Socket.IO listener để cập nhật khi có tin nhắn mới
    const handleNewMessage = (socketMsg: SocketMessage) => {
      console.log('[AdminSidebar] New message received, refreshing unread count');
      fetchUnreadConversations();
    };

    socketChatService.onMessageNew(handleNewMessage);

    // Polling mỗi 10 giây để cập nhật (backup)
    const interval = setInterval(fetchUnreadConversations, 10000);

    return () => {
      clearInterval(interval);
      socketChatService.offReceiveMessage(handleNewMessage);
    };
  }, []);

  // Fetch số lượng withdrawal requests
  useEffect(() => {
    const fetchWithdrawalRequests = async () => {
      try {
        const notifications = await getAllNotifications({ 
          page: 1, 
          limit: 100, 
          status: 'active' 
        });
        
        // Đếm số lượng notifications về withdrawal requests
        const count = notifications.data.filter((notif: any) => 
          notif.title.includes('Yêu cầu rút tiền') || 
          notif.title.includes('withdrawal') ||
          notif.content.includes('yêu cầu rút tiền')
        ).length;
        
        setWithdrawalRequestsCount(count);
      } catch (error: any) {
        console.error('[AdminSidebar] Error fetching withdrawal requests:', error);
      }
    };

    // Fetch ngay lập tức
    fetchWithdrawalRequests();

    // Polling mỗi 10 giây để cập nhật
    const interval = setInterval(fetchWithdrawalRequests, 10000);

    return () => {
      clearInterval(interval);
    };
  }, []);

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
      id: 'revenue',
      title: 'Quản lý Doanh thu',
      icon: DollarSign,
      path: '/admin/revenue',
      tooltip: 'Quản lý ví admin và phân chia doanh thu cho organizer'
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
      title: 'Quản lý địa điểm',
      icon: MapPin,
      path: '/admin/venues',
      tooltip: 'Quản lý địa điểm'
    },
    {
      id: 'feedback',
      title: 'Quản lý đánh giá',
      icon: Star,
      path: '/admin/feedback',
      tooltip: 'Xem và quản lý đánh giá từ người dùng'
    },
    {
      id: 'activity-logs',
      title: 'Quản lý log',
      icon: FileText,
      path: '/admin/activity-logs',
      tooltip: 'Xem hoạt động, đăng ký mới và API đã test'
    },
    {
      id: 'messages',
      title: 'Tin nhắn',
      icon: MessageSquare,
      path: '/admin/messages',
      tooltip: 'Xem và quản lý tin nhắn'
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
                  <div className="nav-icon-wrapper">
                    {React.createElement(item.icon, { className: 'nav-icon', size: 20 })}
                    {item.id === 'messages' && unreadConversationsCount > 0 && (
                      <span className="sidebar-unread-badge">{unreadConversationsCount > 99 ? '99+' : unreadConversationsCount}</span>
                    )}
                    {item.id === 'revenue' && withdrawalRequestsCount > 0 && (
                      <span className="sidebar-unread-badge">{withdrawalRequestsCount > 99 ? '99+' : withdrawalRequestsCount}</span>
                    )}
                  </div>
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
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
