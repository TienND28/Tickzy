import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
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
    selectedUsers: [] as string[],
  });
  const [imagePreview, setImagePreview] = useState<string>('');
  const [imageFile, setImageFile] = useState<File | null>(null); // For future file upload to server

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
    setForm({ title: '', content: '', type: 'info', image: '', targetAll: true, selectedUsers: [] });
    setImagePreview('');
    setImageFile(null);
    setShowAddModal(true);
  };

  const openEdit = (n: Notification) => {
    setEditingNotification(n);
    setForm({ 
      title: n.title, 
      content: n.content, 
      type: n.type, 
      image: n.image || '', 
      targetAll: n.target === 'all',
      selectedUsers: n.recipients || []
    });
    setImagePreview(n.image || '');
    setImageFile(null);
    setShowAddModal(true);
  };

  const saveNotification = () => {
    if (!form.title.trim() || !form.content.trim()) { alert('Vui lòng nhập tiêu đề và nội dung'); return; }
    
    // Use imageFile if available, otherwise use form.image
    const finalImage = imageFile ? URL.createObjectURL(imageFile) : form.image;
    
    if (editingNotification) {
      setNotifications(prev => prev.map(n => n.id === editingNotification.id ? {
        ...n,
        title: form.title,
        content: form.content,
        type: form.type,
        image: finalImage,
        target: form.targetAll ? 'all' : 'specific',
        recipients: form.targetAll ? [] : form.selectedUsers,
      } : n));
    } else {
      const newN: Notification = {
        id: Date.now().toString(),
        title: form.title,
        content: form.content,
        image: finalImage,
        type: form.type,
        target: form.targetAll ? 'all' : 'specific',
        recipients: form.targetAll ? [] : form.selectedUsers,
        status: 'draft',
        createdAt: new Date().toISOString().split('T')[0]
      };
      setNotifications(prev => [newN, ...prev]);
    }
    setShowAddModal(false);
    setImageFile(null);
    setImagePreview('');
  };

  const deleteOne = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
        setForm({ ...form, image: e.target?.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview('');
    setForm({ ...form, image: '' });
  };

  const handleUserSelection = (userId: string) => {
    setForm(prev => ({
      ...prev,
      selectedUsers: prev.selectedUsers.includes(userId)
        ? prev.selectedUsers.filter(id => id !== userId)
        : [...prev.selectedUsers, userId]
    }));
  };



  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'info':
        return { text: t('notification.typeInfo'), color: '#3b82f6', icon: 'ℹ️' };
      case 'warning':
        return { text: t('notification.typeWarning'), color: '#f59e0b', icon: '⚠️' };
      case 'success':
        return { text: t('notification.typeSuccess'), color: '#10b981', icon: '✅' };
      case 'error':
        return { text: t('notification.typeError'), color: '#ef4444', icon: '❌' };
      default:
        return { text: t('notification.typeInfo'), color: '#3b82f6', icon: 'ℹ️' };
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return { text: t('notification.statusDraft'), color: '#6b7280', icon: '📝' };
      case 'sent':
        return { text: t('notification.statusSent'), color: '#10b981', icon: '📤' };
      case 'scheduled':
        return { text: t('notification.statusScheduled'), color: '#f59e0b', icon: '⏰' };
      default:
        return { text: t('notification.statusDraft'), color: '#6b7280', icon: '📝' };
    }
  };

  const getTargetText = (target: string, recipients: string[]) => {
    if (target === 'all') return t('notification.allUsers');
    return t('notification.specificUsers', { count: recipients.length });
  };

  return (
    <div className="notification-management">
      <div className="page-header">
        <div className="header-left">
          <Link to="/admin/dashboard" className="back-btn">
            <span className="back-icon">←</span>
            <span>{t('notification.backToDashboard')}</span>
          </Link>
          <h1 className="page-title">{t('notification.management')}</h1>
        </div>
        <div className="header-right">
          <button 
            className="btn btn-primary"
            onClick={openCreate}
          >
            <span className="btn-icon">➕</span>
            <span>{t('notification.createNotification')}</span>
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder={t('notification.searchPlaceholder')}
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
            <option value="all">{t('notification.allTypes')}</option>
            <option value="info">{t('notification.typeInfo')}</option>
            <option value="warning">{t('notification.typeWarning')}</option>
            <option value="success">{t('notification.typeSuccess')}</option>
            <option value="error">{t('notification.typeError')}</option>
          </select>
          
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">{t('notification.allStatuses')}</option>
            <option value="draft">{t('notification.statusDraft')}</option>
            <option value="sent">{t('notification.statusSent')}</option>
            <option value="scheduled">{t('notification.statusScheduled')}</option>
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <div className="selection-info">
          <span>
            {selectedNotifications.length > 0 
              ? t('notification.selectedCount', { count: selectedNotifications.length })
              : t('notification.selectToAction')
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
            <span>{t('notification.deleteSelected')}</span>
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
                <button className="btn btn-sm btn-primary" title={t('notification.edit')} onClick={() => openEdit(notification)}>✏️</button>
                {notification.status === 'draft' && (
                  <button 
                    className="btn btn-sm btn-success"
                    onClick={() => handleSendNotification(notification.id)}
                    title={t('notification.sent')}
                  >
                    📤
                  </button>
                )}
                <button className="btn btn-sm btn-danger" title={t('notification.delete')} onClick={() => deleteOne(notification.id)}>🗑️</button>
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
                      {t('notification.created')}: {new Date(notification.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  {notification.sentAt && (
                    <div className="meta-item">
                      <span className="meta-icon">📤</span>
                      <span className="meta-text">
                        {t('notification.sent')}: {new Date(notification.sentAt).toLocaleDateString('vi-VN')}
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
          <div className="modal notification-modal">
            <div className="modal-header">
              <h3>{editingNotification ? t('notification.updateNotification') : t('notification.createNewNotification')}</h3>
              <button className="close" onClick={() => setShowAddModal(false)}>✖</button>
            </div>
            <div className="modal-body">

              <div className="form-group">
                <label className="form-label">
                  <span className="label-text">{t('notification.title')}</span>
                  <span className="required">*</span>
                </label>
                <input 
                  className="form-input" 
                  placeholder={t('notification.title')}
                  value={form.title} 
                  onChange={e => setForm({ ...form, title: e.target.value })} 
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  <span className="label-text">{t('notification.content')}</span>
                  <span className="required">*</span>
                </label>
                <textarea 
                  className="form-textarea" 
                  rows={4} 
                  placeholder={t('notification.content')}
                  value={form.content} 
                  onChange={e => setForm({ ...form, content: e.target.value })} 
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('notification.image')}</label>
                <div className="image-upload-section">
                  {imagePreview ? (
                    <div className="image-preview">
                      <img src={imagePreview} alt="Preview" />
                      <button type="button" className="remove-image-btn" onClick={removeImage}>
                        ✖
                      </button>
                    </div>
                  ) : (
                    <div className="image-upload-area">
                      <input
                        type="file"
                        id="image-upload"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="image-input"
                      />
                      <label htmlFor="image-upload" className="upload-label">
                        <span className="upload-icon">📷</span>
                        <span className="upload-text">{t('notification.uploadImage')}</span>
                        <span className="upload-hint">JPG, PNG, GIF (tối đa 5MB)</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">{t('notification.type')}</label>
                  <select 
                    className="form-input" 
                    value={form.type} 
                    onChange={e => setForm({ ...form, type: e.target.value as any })}
                  >
                    <option value="info">ℹ️ {t('notification.typeInfo')}</option>
                    <option value="warning">⚠️ {t('notification.typeWarning')}</option>
                    <option value="success">✅ {t('notification.typeSuccess')}</option>
                    <option value="error">❌ {t('notification.typeError')}</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">{t('notification.target')}</label>
                  <select 
                    className="form-input" 
                    value={form.targetAll ? 'all' : 'specific'} 
                    onChange={e => setForm({ ...form, targetAll: e.target.value === 'all' })}
                  >
                    <option value="all">👥 {t('notification.allUsers')}</option>
                    <option value="specific">👤 {t('notification.selectUsers')}</option>
                  </select>
                </div>
              </div>

              {!form.targetAll && (
                <div className="form-group">
                  <label className="form-label">{t('notification.selectUsers')}</label>
                  <div className="user-selection">
                    <div className="user-list">
                      {['user1', 'user2', 'user3', 'user4', 'user5'].map(userId => (
                        <label key={userId} className="user-item">
                          <input
                            type="checkbox"
                            checked={form.selectedUsers.includes(userId)}
                            onChange={() => handleUserSelection(userId)}
                          />
                          <span className="user-name">{t('notification.selectUsers')} {userId}</span>
                        </label>
                      ))}
                    </div>
                    <div className="selected-count">
                      {t('notification.selectedCount', { count: form.selectedUsers.length })}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-cancel" 
                onClick={() => setShowAddModal(false)}
                title={t('notification.cancel')}
              >
                <span className="btn-icon">🚫</span>
                <span className="btn-text">{t('notification.cancel')}</span>
                <span className="btn-shine"></span>
              </button>
              <button 
                className="btn btn-create btn-ready"
                onClick={saveNotification}
                title={t('notification.create')}
              >
                <span className="btn-icon">{editingNotification ? '💾' : '🚀'}</span>
                <span className="btn-text">
                  {editingNotification ? t('notification.update') : t('notification.create')}
                </span>
                <span className="btn-shine"></span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationManagement;
