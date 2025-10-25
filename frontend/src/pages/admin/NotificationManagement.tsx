import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './NotificationManagement.scss';

interface Notification {
  id: string;
  title: string;
  content: string;
  image?: string;
  type: 'info' | 'warning' | 'success' | 'error';
  target: 'all' | 'specific';
  recipients: string[];
  status: 'draft' | 'sent' | 'scheduled';
  createdAt: string;
  sentAt?: string;
  scheduledAt?: string;
}

const NotificationManagement: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingNotification, setEditingNotification] = useState<Notification | null>(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
    type: 'info' as Notification['type'],
    image: '',
    targetAll: true,
  });

  // Debug dark mode
  useEffect(() => {
    const checkTheme = () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark' || 
                    document.documentElement.classList.contains('dark-theme');
      console.log('Dark mode status:', isDark);
    };
    
    checkTheme();
    
    // Listen for theme changes
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class']
    });
    
    return () => observer.disconnect();
  }, []);

  // Mock data - in real app, this would come from API
  useEffect(() => {
    const mockNotifications: Notification[] = [
      {
        id: '1',
        title: 'Thông báo bảo trì hệ thống',
        content: 'Hệ thống sẽ được bảo trì từ 2:00 - 4:00 ngày 25/10/2024',
        image: '',
        type: 'warning',
        target: 'all',
        recipients: [],
        status: 'sent',
        createdAt: '2024-10-20',
        sentAt: '2024-10-20'
      },
      {
        id: '2',
        title: 'Sự kiện mới: Tech Conference 2024',
        content: 'Chúng tôi xin thông báo về sự kiện Tech Conference 2024 sẽ diễn ra vào ngày 15/12/2024',
        image: '',
        type: 'info',
        target: 'all',
        recipients: [],
        status: 'sent',
        createdAt: '2024-10-19',
        sentAt: '2024-10-19'
      },
      {
        id: '3',
        title: 'Cảm ơn bạn đã tham gia',
        content: 'Cảm ơn bạn đã tham gia sự kiện React Workshop. Chúng tôi hy vọng bạn đã có trải nghiệm tuyệt vời!',
        image: '',
        type: 'success',
        target: 'specific',
        recipients: ['user1', 'user2', 'user3'],
        status: 'draft',
        createdAt: '2024-10-18'
      }
    ];
    setNotifications(mockNotifications);
  }, []);

  const filteredNotifications = notifications.filter(notification => {
    const matchesSearch = notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         notification.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || notification.type === typeFilter;
    const matchesStatus = statusFilter === 'all' || notification.status === statusFilter;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  const handleSelectNotification = (notificationId: string) => {
    setSelectedNotifications(prev => 
      prev.includes(notificationId) 
        ? prev.filter(id => id !== notificationId)
        : [...prev, notificationId]
    );
  };

  // const handleSelectAll = () => {
  //   if (selectedNotifications.length === filteredNotifications.length) {
  //     setSelectedNotifications([]);
  //   } else {
  //     setSelectedNotifications(filteredNotifications.map(notification => notification.id));
  //   }
  // };

  const handleDeleteNotifications = () => {
    setNotifications(prev => prev.filter(notification => !selectedNotifications.includes(notification.id)));
    setSelectedNotifications([]);
  };

  const handleSendNotification = (notificationId: string) => {
    setNotifications(prev => prev.map(notification => 
      notification.id === notificationId 
        ? { ...notification, status: 'sent', sentAt: new Date().toISOString().split('T')[0] }
        : notification
    ));
  };

  const openCreate = () => {
    setEditingNotification(null);
    setForm({ title: '', content: '', type: 'info', image: '', targetAll: true });
    setShowAddModal(true);
  };

  const openEdit = (n: Notification) => {
    setEditingNotification(n);
    setForm({ title: n.title, content: n.content, type: n.type, image: n.image || '', targetAll: n.target === 'all' });
    setShowAddModal(true);
  };

  const saveNotification = () => {
    if (!form.title.trim() || !form.content.trim()) { alert('Vui lòng nhập tiêu đề và nội dung'); return; }
    if (editingNotification) {
      setNotifications(prev => prev.map(n => n.id === editingNotification.id ? {
        ...n,
        title: form.title,
        content: form.content,
        type: form.type,
        image: form.image,
        target: form.targetAll ? 'all' : 'specific',
      } : n));
    } else {
      const newN: Notification = {
        id: Date.now().toString(),
        title: form.title,
        content: form.content,
        image: form.image,
        type: form.type,
        target: form.targetAll ? 'all' : 'specific',
        recipients: [],
        status: 'draft',
        createdAt: new Date().toISOString().split('T')[0]
      };
      setNotifications(prev => [newN, ...prev]);
    }
    setShowAddModal(false);
  };

  const deleteOne = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'info':
        return { text: 'Thông tin', color: '#3b82f6', icon: 'ℹ️' };
      case 'warning':
        return { text: 'Cảnh báo', color: '#f59e0b', icon: '⚠️' };
      case 'success':
        return { text: 'Thành công', color: '#10b981', icon: '✅' };
      case 'error':
        return { text: 'Lỗi', color: '#ef4444', icon: '❌' };
      default:
        return { text: 'Thông tin', color: '#3b82f6', icon: 'ℹ️' };
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return { text: 'Nháp', color: '#6b7280', icon: '📝' };
      case 'sent':
        return { text: 'Đã gửi', color: '#10b981', icon: '📤' };
      case 'scheduled':
        return { text: 'Đã lên lịch', color: '#f59e0b', icon: '⏰' };
      default:
        return { text: 'Nháp', color: '#6b7280', icon: '📝' };
    }
  };

  const getTargetText = (target: string, recipients: string[]) => {
    if (target === 'all') return 'Tất cả người dùng';
    return `${recipients.length} người dùng cụ thể`;
  };

  return (
    <div className="notification-management">
      <div className="page-header">
        <div className="header-left">
          <Link to="/admin/dashboard" className="back-btn">
            <span className="back-icon">←</span>
            <span>Quay lại Dashboard</span>
          </Link>
          <h1 className="page-title">Quản lý thông báo</h1>
        </div>
        <div className="header-right">
          <button 
            className="btn btn-primary"
            onClick={openCreate}
          >
            <span className="btn-icon">➕</span>
            <span>Tạo thông báo</span>
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Tìm kiếm thông báo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <span className="search-icon">🔍</span>
        </div>
        
        <div className="filter-group">
          <select 
            value={typeFilter} 
            onChange={(e) => setTypeFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">Tất cả loại</option>
            <option value="info">Thông tin</option>
            <option value="warning">Cảnh báo</option>
            <option value="success">Thành công</option>
            <option value="error">Lỗi</option>
          </select>
          
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="draft">Nháp</option>
            <option value="sent">Đã gửi</option>
            <option value="scheduled">Đã lên lịch</option>
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <div className="selection-info">
          <span>
            {selectedNotifications.length > 0 
              ? `${selectedNotifications.length} thông báo được chọn`
              : 'Chọn thông báo để thực hiện hành động'
            }
          </span>
        </div>
        <div className="bulk-actions">
          <button 
            className="btn btn-danger"
            onClick={handleDeleteNotifications}
            disabled={selectedNotifications.length === 0}
          >
            <span className="btn-icon">🗑️</span>
            <span>Xóa đã chọn</span>
          </button>
        </div>
      </div>

      <div className="notifications-list">
        {filteredNotifications.map(notification => (
          <div key={notification.id} className="notification-card">
            <div className="card-header">
              <div className="card-checkbox">
                <input
                  type="checkbox"
                  checked={selectedNotifications.includes(notification.id)}
                  onChange={() => handleSelectNotification(notification.id)}
                />
              </div>
              <div className="card-badges">
                <span 
                  className="type-badge"
                  style={{ backgroundColor: getTypeBadge(notification.type).color }}
                >
                  {getTypeBadge(notification.type).icon} {getTypeBadge(notification.type).text}
                </span>
                <span 
                  className="status-badge"
                  style={{ backgroundColor: getStatusBadge(notification.status).color }}
                >
                  {getStatusBadge(notification.status).icon} {getStatusBadge(notification.status).text}
                </span>
              </div>
              <div className="card-actions">
                <button className="btn btn-sm btn-primary" title="Chỉnh sửa" onClick={() => openEdit(notification)}>✏️</button>
                {notification.status === 'draft' && (
                  <button 
                    className="btn btn-sm btn-success"
                    onClick={() => handleSendNotification(notification.id)}
                    title="Gửi ngay"
                  >
                    📤
                  </button>
                )}
                <button className="btn btn-sm btn-danger" title="Xóa" onClick={() => deleteOne(notification.id)}>🗑️</button>
              </div>
            </div>

            <div className="card-content">
              <div className="notification-image">
                {notification.image ? (
                  <img src={notification.image} alt={notification.title} />
                ) : (
                  <div className="image-placeholder">
                    <span className="placeholder-icon">📢</span>
                  </div>
                )}
              </div>

              <div className="notification-details">
                <h3 className="notification-title">{notification.title}</h3>
                <p className="notification-content">{notification.content}</p>

                <div className="notification-meta">
                  <div className="meta-item">
                    <span className="meta-icon">👥</span>
                    <span className="meta-text">{getTargetText(notification.target, notification.recipients)}</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-icon">📅</span>
                    <span className="meta-text">
                      Tạo: {new Date(notification.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  {notification.sentAt && (
                    <div className="meta-item">
                      <span className="meta-icon">📤</span>
                      <span className="meta-text">
                        Gửi: {new Date(notification.sentAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  )}
                  {notification.scheduledAt && (
                    <div className="meta-item">
                      <span className="meta-icon">⏰</span>
                      <span className="meta-text">
                        Lên lịch: {new Date(notification.scheduledAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredNotifications.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">🔔</div>
          <h3>Không tìm thấy thông báo</h3>
          <p>Thử thay đổi bộ lọc hoặc tìm kiếm khác</p>
        </div>
      )}

      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{editingNotification ? 'Cập nhật thông báo' : 'Tạo thông báo mới'}</h3>
              <button className="close" onClick={() => setShowAddModal(false)}>✖</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Tiêu đề</label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Nội dung</label>
                <textarea className="form-textarea" rows={4} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Loại</label>
                  <select className="form-input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as any })}>
                    <option value="info">Thông tin</option>
                    <option value="warning">Cảnh báo</option>
                    <option value="success">Thành công</option>
                    <option value="error">Lỗi</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Gửi đến</label>
                  <select className="form-input" value={form.targetAll ? 'all' : 'specific'} onChange={e => setForm({ ...form, targetAll: e.target.value === 'all' })}>
                    <option value="all">Tất cả người dùng</option>
                    <option value="specific">Người dùng cụ thể</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Hủy</button>
              <button className="btn btn-primary" onClick={saveNotification}>{editingNotification ? 'Lưu' : 'Tạo'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationManagement;
