import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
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
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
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

  const openDetailModal = (notification: Notification) => {
    setSelectedNotification(notification);
    setShowDetailModal(true);
    // Prevent body scroll when modal is open
    document.body.classList.add('modal-open');
  };

  const closeDetailModal = () => {
    setShowDetailModal(false);
    setSelectedNotification(null);
    // Restore body scroll
    document.body.classList.remove('modal-open');
  };

  const handleEditFromDetail = () => {
    if (selectedNotification) {
      console.log('Editing notification from detail:', selectedNotification);
      setEditingNotification(selectedNotification);
      setForm({ 
        title: selectedNotification.title, 
        content: selectedNotification.content, 
        type: selectedNotification.type, 
        image: selectedNotification.image || '', 
        targetAll: selectedNotification.target === 'all',
        selectedUsers: selectedNotification.recipients || []
      });
      setImagePreview(selectedNotification.image || '');
      setImageFile(null);
      closeDetailModal();
      setShowAddModal(true);
    }
  };

  // const handleSendNotification = (notificationId: string) => {
  //   setNotifications(prev => prev.map(notification => 
  //     notification.id === notificationId 
  //       ? { ...notification, status: 'sent', sentAt: new Date().toISOString().split('T')[0] }
  //       : notification
  //   ));
  // };

  const openCreate = () => {
    setEditingNotification(null);
    setForm({ title: '', content: '', type: 'info', image: '', targetAll: true, selectedUsers: [] });
    setImagePreview('');
    setImageFile(null);
    setShowAddModal(true);
  };

  const openEdit = (n: Notification) => {
    console.log('Opening edit for notification:', n);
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
      <AdminPageHeader 
        title={t('notification.management')}
        rightContent={
          <button 
            className="btn btn-primary"
            onClick={openCreate}
          >
            <span className="btn-icon">➕</span>
            <span>{t('notification.createNotification')}</span>
          </button>
        }
      />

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
          <div 
            key={notification.id} 
            className="notification-card"
            onClick={() => openDetailModal(notification)}
            style={{ cursor: 'pointer' }}
          >
            <div className="card-content">
              <div className="card-checkbox">
                <input
                  type="checkbox"
                  checked={selectedNotifications.includes(notification.id)}
                  onChange={(e) => {
                    e.stopPropagation();
                    handleSelectNotification(notification.id);
                  }}
                />
              </div>
              
              {!notification.image && (
                <div className="notification-icon">
                  <span className="icon-megaphone">📢</span>
                </div>
              )}

              <div className="notification-info">
                <h3 className="notification-title">{notification.title}</h3>
                <p className="notification-description">{notification.content}</p>
                
                {notification.image && (
                  <div className="notification-image">
                    <img src={notification.image} alt={notification.title} />
                  </div>
                )}
                
                <div className="notification-details">
                  <div className="detail-item">
                    <span className="detail-icon">👥</span>
                    <span className="detail-text">{getTargetText(notification.target, notification.recipients)}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-icon">📅</span>
                    <span className="detail-text">
                      {t('notification.created')}: {new Date(notification.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  {notification.sentAt && (
                    <div className="detail-item">
                      <span className="detail-icon">📤</span>
                      <span className="detail-text">
                        {t('notification.sent')}: {new Date(notification.sentAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="card-badges">
                <span 
                  className="type-badge"
                  style={{ backgroundColor: getTypeBadge(notification.type).color }}
                >
                  {getTypeBadge(notification.type).text}
                </span>
                <span 
                  className="status-badge"
                  style={{ backgroundColor: getStatusBadge(notification.status).color }}
                >
                  {getStatusBadge(notification.status).text}
                </span>
              </div>

              <div className="card-actions">
                <button 
                  className="action-btn edit-btn" 
                  title={t('notification.edit')} 
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(notification);
                  }}
                >
                  ✏️
                </button>
                <button 
                  className="action-btn delete-btn" 
                  title={t('notification.delete')} 
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteOne(notification.id);
                  }}
                >
                  🗑️
                </button>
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
        <div className="modal-overlay notification-modal-overlay">
          <div className="modal notification-modal">
            <div className="modal-header notification-modal-header">
              <div className="modal-title-section">
                <div className="modal-icon">📢</div>
                <div className="modal-title-content">
                  <h3>{editingNotification ? t('notification.updateNotification') : t('notification.createNewNotification')}</h3>
                  <p>{editingNotification ? t('notification.updateNotificationSubtitle') : t('notification.createNotificationSubtitle')}</p>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
                <span className="close-icon">✖</span>
              </button>
            </div>
            
            <div className="modal-body notification-modal-body">
              <div className="form-section">
                <div className="form-group">
                  <label className="form-label">
                    <span className="label-icon">📝</span>
                    {t('notification.title')}
                  </label>
                  <div className="input-wrapper">
                    <input 
                      className="form-input" 
                      placeholder={t('notification.title')}
                      value={form.title} 
                      onChange={e => setForm({ ...form, title: e.target.value })} 
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <span className="label-icon">📄</span>
                    {t('notification.content')}
                  </label>
                  <div className="input-wrapper">
                    <textarea 
                      className="form-textarea" 
                      rows={4} 
                      placeholder={t('notification.content')}
                      value={form.content} 
                      onChange={e => setForm({ ...form, content: e.target.value })} 
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">🏷️</span>
                      {t('notification.type')}
                    </label>
                    <div className="select-wrapper">
                      <select 
                        className="form-select" 
                        value={form.type} 
                        onChange={e => setForm({ ...form, type: e.target.value as any })}
                      >
                        <option value="info">ℹ️ {t('notification.typeInfo')}</option>
                        <option value="warning">⚠️ {t('notification.typeWarning')}</option>
                        <option value="success">✅ {t('notification.typeSuccess')}</option>
                        <option value="error">❌ {t('notification.typeError')}</option>
                      </select>
                      <div className="select-arrow">▼</div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">👥</span>
                      {t('notification.target')}
                    </label>
                    <div className="select-wrapper">
                      <select 
                        className="form-select" 
                        value={form.targetAll ? 'all' : 'specific'} 
                        onChange={e => setForm({ ...form, targetAll: e.target.value === 'all' })}
                      >
                        <option value="all">👥 {t('notification.allUsers')}</option>
                        <option value="specific">👤 {t('notification.selectUsers')}</option>
                      </select>
                      <div className="select-arrow">▼</div>
                    </div>
                  </div>
                </div>

                {!form.targetAll && (
                  <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">👤</span>
                      {t('notification.selectUsers')}
                    </label>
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
                
                <div className="form-group">
                  <label className="form-label">
                    <span className="label-icon">🖼️</span>
                    {t('notification.image')}
                  </label>
                  <div className="file-upload-wrapper">
                    <input 
                      type="file" 
                      id="notification-image-upload"
                      accept="image/*" 
                      onChange={handleImageUpload} 
                      className="file-input"
                    />
                    <label htmlFor="notification-image-upload" className="file-upload-display">
                      {imagePreview ? (
                        <div className="image-preview">
                          <img src={imagePreview} alt="Preview" />
                          <button 
                            type="button" 
                            className="remove-image-btn" 
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              removeImage();
                            }}
                          >
                            ✖
                          </button>
                        </div>
                      ) : (
                        <div className="file-upload-placeholder">
                          <span className="file-icon">📁</span>
                          <span className="file-text">{t('notification.noFileSelected')}</span>
                        </div>
                      )}
                    </label>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer notification-modal-footer">
              <div className="footer-actions">
                <button className="btn btn-cancel" onClick={() => setShowAddModal(false)}>
                  <span className="btn-icon">❌</span>
                  {t('notification.cancel')}
                </button>
                <button className="btn btn-save" onClick={saveNotification}>
                  <span className="btn-icon">{editingNotification ? '💾' : '➕'}</span>
                  {editingNotification ? t('notification.update') : t('notification.create')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDetailModal && selectedNotification && (
        <div className="modal-overlay notification-detail-overlay">
          <div className="modal notification-detail-modal">
            <div className="modal-header notification-detail-header">
              <div className="modal-title-section">
                <div className="modal-icon">📢</div>
                <div className="modal-title-content">
                  <h3>{t('notification.detailTitle')}</h3>
                  <p>{selectedNotification.title}</p>
                </div>
              </div>
              <button className="close-btn" onClick={closeDetailModal}>
                <span className="close-icon">✖</span>
              </button>
            </div>
            
            <div className="modal-body notification-detail-body">
              <div className="form-section">
                <div className="detail-section">
                  <div className="detail-image">
                    {selectedNotification.image ? (
                      <img src={selectedNotification.image} alt={selectedNotification.title} />
                    ) : (
                      <div className="image-placeholder">
                        <span className="placeholder-icon">📢</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="detail-info">
                    <div className="form-group">
                      <label className="form-label">
                        <span className="label-icon">🏷️</span>
                        {t('notification.type')}
                      </label>
                      <div className="info-value-wrapper">
                        <span className={`type-badge ${selectedNotification.type}`}>
                          {selectedNotification.type === 'info' && `📢 ${t('notification.typeInfo')}`}
                          {selectedNotification.type === 'warning' && `⚠️ ${t('notification.typeWarning')}`}
                          {selectedNotification.type === 'success' && `✅ ${t('notification.typeSuccess')}`}
                          {selectedNotification.type === 'error' && `❌ ${t('notification.typeError')}`}
                        </span>
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <label className="form-label">
                        <span className="label-icon">📊</span>
                        {t('notification.status')}
                      </label>
                      <div className="info-value-wrapper">
                        <span className={`status-badge ${selectedNotification.status}`}>
                          {selectedNotification.status === 'draft' && `📝 ${t('notification.statusDraft')}`}
                          {selectedNotification.status === 'sent' && `📤 ${t('notification.statusSent')}`}
                          {selectedNotification.status === 'scheduled' && `⏰ ${t('notification.statusScheduled')}`}
                        </span>
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <label className="form-label">
                        <span className="label-icon">👥</span>
                        {t('notification.target')}
                      </label>
                      <div className="info-value-wrapper">
                        <span className="info-value">
                          {selectedNotification.target === 'all' ? t('notification.allUsers') : t('notification.specificUsers', { count: selectedNotification.recipients.length })}
                        </span>
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <label className="form-label">
                        <span className="label-icon">📅</span>
                        {t('notification.createdAt')}
                      </label>
                      <div className="info-value-wrapper">
                        <span className="info-value">
                          {new Date(selectedNotification.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                    </div>
                    
                    {selectedNotification.sentAt && (
                      <div className="form-group">
                        <label className="form-label">
                          <span className="label-icon">📤</span>
                          {t('notification.sentAt')}
                        </label>
                        <div className="info-value-wrapper">
                          <span className="info-value">
                            {new Date(selectedNotification.sentAt).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                      </div>
                    )}
                    
                    {selectedNotification.scheduledAt && (
                      <div className="form-group">
                        <label className="form-label">
                          <span className="label-icon">⏰</span>
                          {t('notification.scheduledAt')}
                        </label>
                        <div className="info-value-wrapper">
                          <span className="info-value">
                            {new Date(selectedNotification.scheduledAt).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <span className="label-icon">📝</span>
                    {t('notification.content')}
                  </label>
                  <div className="content-wrapper">
                    <p className="content-text">{selectedNotification.content}</p>
                  </div>
                </div>
                
                <div className="form-group">
                  <div className={`status-message ${selectedNotification.status}`}>
                    <span className="message-icon">
                      {selectedNotification.status === 'sent' ? '📤' : 
                       selectedNotification.status === 'scheduled' ? '⏰' : '📝'}
                    </span>
                    <span className="message-text">
                      {selectedNotification.status === 'sent' && t('notification.notificationSent')}
                      {selectedNotification.status === 'scheduled' && t('notification.notificationScheduled')}
                      {selectedNotification.status === 'draft' && t('notification.notificationDraft')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer notification-detail-footer">
              <div className="footer-actions">
                <button className="btn btn-cancel" onClick={closeDetailModal}>
                  <span className="btn-icon">❌</span>
                  {t('notification.cancel')}
                </button>
                <button className="btn btn-primary" onClick={handleEditFromDetail}>
                  <span className="btn-icon">✏️</span>
                  {t('notification.edit')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationManagement;
