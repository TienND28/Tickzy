import React, { useState, useEffect } from 'react';
import { Calendar, Send, Users, Pencil, Trash2, Search, FileText, CheckCircle2 } from 'lucide-react';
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
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingNotification, setEditingNotification] = useState<Notification | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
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
        image: 'https://images.unsplash.com/photo-1581090561466-c2f73d8d3d31?auto=format&fit=crop&w=1200&q=60',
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
        image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=60',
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
        image: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1200&q=60',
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
    const matchesStatus = statusFilter === 'all' || notification.status === statusFilter;
    
    return matchesSearch && matchesStatus;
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
    setForm({ title: '', content: '', image: '', targetAll: true, selectedUsers: [] });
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
        type: editingNotification.type, // Giữ type cũ khi edit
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
        type: 'info', // Mặc định là 'info' khi tạo mới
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return { text: 'Bản nháp', color: '#6b7280', icon: '📝' };
      case 'sent':
        return { text: 'Đã gửi', color: '#10b981', icon: '📤' };
      case 'scheduled':
        return { text: 'Đã lên lịch', color: '#f59e0b', icon: '⏰' };
      default:
        return { text: 'Bản nháp', color: '#6b7280', icon: '📝' };
    }
  };

  const deleteOne = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const getTargetText = (target: string, recipients: string[]) => {
    if (target === 'all') return 'Tất cả người dùng';
    return `${recipients.length} người dùng cụ thể`;
  };

  return (
    <div className="notification-management">
      <AdminPageHeader 
        title="Quản lý thông báo"
        showBackButton={false}
        rightContent={
          <button 
            className="btn btn-primary"
            onClick={openCreate}
          >
            <span className="btn-icon">➕</span>
            <span>Tạo thông báo</span>
          </button>
        }
      />

      <div className="search-filter-wrapper">
        <div className="search-box">
          <input
            type="text"
            placeholder="Tìm kiếm thông báo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <span className="search-icon">
            <Search size={16} />
          </span>
        </div>
        
        <div className="filter-group">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="draft">Bản nháp</option>
            <option value="sent">Đã gửi</option>
            <option value="scheduled">Đã lên lịch</option>
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <div className="selection-info">
          <span>
            {selectedNotifications.length > 0 
              ? `Đã chọn ${selectedNotifications.length} thông báo`
              : 'Chọn để thực hiện hành động'
            }
          </span>
        </div>
        <div className="bulk-actions">
          <button 
            className="btn btn-danger"
            onClick={handleDeleteNotifications}
            disabled={selectedNotifications.length === 0}
          >
            <span className="btn-icon">
              <Trash2 size={14} />
            </span>
            <span>Xóa đã chọn</span>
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

              <div className="card-main">
                <div className="card-header">
                  <div className="card-header-left">
                    {notification.image ? (
                      <div className="card-header-icon">
                        <img 
                          src={notification.image} 
                          alt={notification.title}
                          onError={(e) => {
                            const target = e.currentTarget as HTMLImageElement;
                            if (target.src.indexOf('/Logo.png') === -1) {
                              target.src = '/Logo.png';
                            }
                          }}
                        />
                      </div>
                    ) : (
                      <div className="card-header-icon">
                        <span className="icon-megaphone">📢</span>
                      </div>
                    )}
                    <div className="card-header-text">
                      <span>Thông báo hệ thống</span>
                    </div>
                  </div>
                </div>

                <div className="notification-info">
                  <h3 className="notification-title">{notification.title}</h3>
                  
                  <div className="notification-details">
                    <div className="detail-item">
                      <span className="detail-icon">
                        <Calendar size={16} />
                      </span>
                      <span className="detail-text">
                        {new Date(notification.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    {notification.sentAt ? (
                      <div className="detail-item">
                        <span className="detail-icon">
                          <Send size={16} />
                        </span>
                        <span className="detail-text">
                          {new Date(notification.sentAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                    ) : (
                      <div className="detail-item" style={{ visibility: 'hidden' }}>
                        <span className="detail-icon">
                          <Send size={16} />
                        </span>
                        <span className="detail-text">-</span>
                      </div>
                    )}
                    <div className="detail-item">
                      <span className="detail-icon">
                        <Users size={16} />
                      </span>
                      <span className="detail-text">{getTargetText(notification.target, notification.recipients)}</span>
                    </div>
                  </div>
                </div>

                <div className="card-footer">
                  <div className="card-badges">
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
                      title="Chỉnh sửa" 
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(notification);
                      }}
                    >
                      <Pencil size={16} />
                    </button>
                    <button 
                      className="action-btn delete-btn" 
                      title="Xóa" 
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteOne(notification.id);
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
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
        <div className="modal-overlay notification-modal-overlay">
          <div className="modal notification-modal">
            <div className="modal-header notification-modal-header">
              <div className="modal-title-section">
                <div className="modal-icon">📢</div>
                <div className="modal-title-content">
                  <h3>{editingNotification ? 'Cập nhật thông báo' : 'Tạo thông báo mới'}</h3>
                  <p>{editingNotification ? 'Chỉnh sửa thông tin thông báo' : 'Tạo và gửi thông báo mới đến người dùng'}</p>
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
                    Tiêu đề
                  </label>
                  <div className="input-wrapper">
                    <input 
                      className="form-input" 
                      placeholder="Nhập tiêu đề thông báo"
                      value={form.title} 
                      onChange={e => setForm({ ...form, title: e.target.value })} 
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Nội dung
                  </label>
                  <div className="input-wrapper">
                    <textarea 
                      className="form-textarea" 
                      rows={4} 
                      placeholder="Nhập nội dung thông báo"
                      value={form.content} 
                      onChange={e => setForm({ ...form, content: e.target.value })} 
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Đối tượng
                  </label>
                  <div className="select-wrapper">
                    <select 
                      className="form-select" 
                      value={form.targetAll ? 'all' : 'specific'} 
                      onChange={e => setForm({ ...form, targetAll: e.target.value === 'all' })}
                    >
                      <option value="all">Tất cả người dùng</option>
                      <option value="specific">Chọn người dùng</option>
                    </select>
                    <div className="select-arrow">▼</div>
                  </div>
                </div>

                {!form.targetAll && (
                  <div className="form-group">
                    <label className="form-label">
                      Chọn người dùng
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
                            <span className="user-name">Người dùng {userId}</span>
                          </label>
                        ))}
                      </div>
                      <div className="selected-count">
                        Đã chọn {form.selectedUsers.length} người dùng
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="form-group">
                  <label className="form-label">
                    Hình ảnh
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
                          <span className="file-text">Chưa chọn file</span>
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
                  Hủy
                </button>
                <button className="btn btn-save" onClick={saveNotification}>
                  {editingNotification ? 'Cập nhật' : 'Tạo'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDetailModal && selectedNotification && (
        <div className="modal-overlay notification-detail-overlay">
          <div className="modal notification-detail-modal">
            <div className="modal-body notification-detail-body">
              <button className="close-btn" onClick={closeDetailModal}>
                <span className="close-icon">✖</span>
              </button>
              <div className="form-section">
                <div className="detail-section">
                  <div className="detail-left">
                    <h2 className="notification-title-large">{selectedNotification.title}</h2>
                    
                    <div className="form-group">
                      <label className="form-label">
                        <CheckCircle2 size={18} className="label-icon" />
                        <span className="label-text">TRẠNG THÁI:</span>
                        <span className="label-value">
                          {selectedNotification.status === 'draft' && 'BẢN NHÁP'}
                          {selectedNotification.status === 'sent' && 'ĐÃ GỬI'}
                          {selectedNotification.status === 'scheduled' && 'ĐÃ LÊN LỊCH'}
                        </span>
                      </label>
                    </div>
                    
                    <div className="form-group">
                      <label className="form-label">
                        <Users size={18} className="label-icon" />
                        ĐỐI TƯỢNG:
                      </label>
                      <div className="info-value-wrapper">
                        <span className="info-value">
                          {selectedNotification.target === 'all' ? 'Tất cả người dùng' : `${selectedNotification.recipients.length} người dùng cụ thể`}
                        </span>
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <label className="form-label">
                        <Calendar size={18} className="label-icon" />
                        NGÀY TẠO:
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
                          <Send size={18} className="label-icon" />
                          NGÀY GỬI:
                        </label>
                        <div className="info-value-wrapper">
                          <span className="info-value">
                            {new Date(selectedNotification.sentAt).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="detail-right">
                    {selectedNotification.image && (
                      <div className="detail-image">
                        <img 
                          src={selectedNotification.image} 
                          alt={selectedNotification.title}
                          onError={(e) => {
                            const target = e.currentTarget as HTMLImageElement;
                            if (target.src.indexOf('/Logo.png') === -1) {
                              target.src = '/Logo.png';
                            }
                          }}
                        />
                      </div>
                    )}
                    <div className="form-group">
                      <label className="form-label">
                        <FileText size={18} className="label-icon" />
                        NỘI DUNG:
                      </label>
                      <div className="content-wrapper">
                        <p className="content-text">{selectedNotification.content}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer notification-detail-footer">
              <div className="footer-actions">
                <button className="btn btn-cancel" onClick={closeDetailModal}>
                  <span className="btn-icon">❌</span>
                  Hủy
                </button>
                <button className="btn btn-primary" onClick={handleEditFromDetail}>
                  <span className="btn-icon">✏️</span>
                  Chỉnh sửa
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
