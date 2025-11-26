import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Users, Trash2, Search, FileText, CheckCircle2, Image as ImageIcon, Megaphone, Plus } from 'lucide-react';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import './NotificationManagement.scss';

interface Notification {
  id: string;
  title: string;
  content: string;
  image?: string;
  images?: string[]; // Support multiple images
  type: 'info' | 'warning' | 'success' | 'error';
  target: 'all' | 'organizer' | 'attendee' | 'specific'; // Updated target types
  recipients: string[];
  status: 'active' | 'inactive';
  createdAt: string;
  sentAt?: string;
  scheduledAt?: string;
}

interface ImageFile {
  id: string;
  file: File;
  preview: string;
}

const NotificationManagement: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
    image: '',
    target: 'all' as 'all' | 'organizer' | 'attendee', // Updated target type
    selectedUsers: [] as string[],
  });
  const [contentImages, setContentImages] = useState<ImageFile[]>([]); // Images for content textarea
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const contentImageInputRef = useRef<HTMLInputElement>(null); // For image upload from content textarea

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
        status: 'active',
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
        status: 'active',
        createdAt: '2024-10-19',
        sentAt: '2024-10-19'
      },
      {
        id: '3',
        title: 'Cảm ơn bạn đã tham gia',
        content: 'Cảm ơn bạn đã tham gia sự kiện React Workshop. Chúng tôi hy vọng bạn đã có trải nghiệm tuyệt vời!',
        image: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1200&q=60',
        type: 'success',
        target: 'organizer',
        recipients: [],
        status: 'inactive',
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

  // const handleSelectAll = () => {
  //   if (selectedNotifications.length === filteredNotifications.length) {
  //     setSelectedNotifications([]);
  //   } else {
  //     setSelectedNotifications(filteredNotifications.map(notification => notification.id));
  //   }
  // };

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


  // const handleSendNotification = (notificationId: string) => {
  //   setNotifications(prev => prev.map(notification => 
  //     notification.id === notificationId 
  //       ? { ...notification, status: 'sent', sentAt: new Date().toISOString().split('T')[0] }
  //       : notification
  //   ));
  // };

  const openCreate = () => {
    setForm({ title: '', content: '', image: '', target: 'all', selectedUsers: [] });
    setContentImages([]);
    setErrors({});
    setShowAddModal(true);
    // Lock body scroll when modal is open
    document.body.classList.add('modal-open');
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    // Cleanup content images
    contentImages.forEach(img => {
      if (img.preview.startsWith('blob:')) {
        URL.revokeObjectURL(img.preview);
      }
    });
    setContentImages([]);
    // Unlock body scroll when modal is closed
    document.body.classList.remove('modal-open');
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};
    
    // Validate title
    if (!form.title.trim()) {
      newErrors.title = 'Tiêu đề là bắt buộc';
    } else if (form.title.length > 100) {
      newErrors.title = 'Tiêu đề không được vượt quá 100 ký tự';
    }
    
    // Validate content
    if (!form.content.trim()) {
      newErrors.content = 'Nội dung là bắt buộc';
    } else if (form.content.length > 2000) {
      newErrors.content = 'Nội dung không được vượt quá 2000 ký tự';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const saveNotification = () => {
    if (!validateForm()) {
      return;
    }
    
    // Get image URLs from content images
    const imageUrls = contentImages.map(img => img.preview);
    const finalImage = imageUrls[0] || form.image;
    
    const newN: Notification = {
      id: Date.now().toString(),
      title: form.title,
      content: form.content,
      image: finalImage,
      images: imageUrls.length > 0 ? imageUrls : undefined,
      type: 'info', // Mặc định là 'info' khi tạo mới
      target: form.target as 'all' | 'organizer' | 'attendee' | 'specific', // Đảm bảo type đúng
      recipients: form.selectedUsers.length > 0 ? form.selectedUsers : [], // Đảm bảo recipients đúng
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0]
    };
    setNotifications(prev => [newN, ...prev]);
    closeAddModal();
    setErrors({});
  };

  // Handler for content image upload (from textarea)
  const handleContentImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    // Chỉ lấy file đầu tiên
    const file = files[0];

    // Validate file type
    if (!file.type.startsWith('image/') || (!file.type.includes('jpeg') && !file.type.includes('jpg') && !file.type.includes('png'))) {
      setErrors(prev => ({ ...prev, contentImages: 'Chỉ chấp nhận file .jpg hoặc .png' }));
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, contentImages: 'Kích thước file không được vượt quá 5MB' }));
      return;
    }

    // Thêm ảnh vào content images
    const id = `content-img-${Date.now()}-${Math.random()}`;
    const preview = URL.createObjectURL(file);
    
    setContentImages(prev => [...prev, { id, file, preview }]);
    
    // Clear error if successful
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors.contentImages;
      return newErrors;
    });

    // Reset input
    if (event.target) {
      event.target.value = '';
    }
  };

  const removeContentImage = (imageId: string) => {
    setContentImages(prev => {
      const image = prev.find(img => img.id === imageId);
      if (image && image.preview.startsWith('blob:')) {
        URL.revokeObjectURL(image.preview);
      }
      return prev.filter(img => img.id !== imageId);
    });
  };


  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return { text: 'Hoạt động', color: '#10b981', icon: '✓', borderColor: '#ffffff' };
      case 'inactive':
        return { text: 'Không hoạt động', color: '#ef4444', icon: '✗', borderColor: '#ffffff' };
      default:
        return { text: 'Không hoạt động', color: '#ef4444', icon: '✗', borderColor: '#ffffff' };
    }
  };

  const deleteOne = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const toggleNotificationStatus = (id: string) => {
    setNotifications(prev => prev.map(notification => 
      notification.id === id 
        ? { ...notification, status: notification.status === 'active' ? 'inactive' : 'active' }
        : notification
    ));
    
    // Cập nhật selectedNotification nếu đang mở detail modal
    if (selectedNotification && selectedNotification.id === id) {
      setSelectedNotification(prev => prev ? {
        ...prev,
        status: prev.status === 'active' ? 'inactive' : 'active'
      } : null);
    }
  };

  const getTargetText = (target: string, recipients: string[]) => {
    if (target === 'all') return 'Mọi người';
    if (target === 'organizer') return 'Tất cả nhà tổ chức';
    if (target === 'attendee') return 'Tất cả người dùng';
    return `${recipients.length} người dùng cụ thể`;
  };

  // Auto-expand textarea
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setForm({ ...form, content: e.target.value });
    // Auto-resize với max-height 400px
    const textarea = e.target;
    textarea.style.height = 'auto';
    const newHeight = Math.min(textarea.scrollHeight, 400); // Max height 400px
    textarea.style.height = `${newHeight}px`;
    
    // Nếu vượt quá max-height, hiển thị scrollbar
    if (textarea.scrollHeight > 400) {
      textarea.style.overflowY = 'auto';
    } else {
      textarea.style.overflowY = 'hidden';
    }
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
            <Plus className="btn-icon" size={18} />
            <span>Tạo thông báo</span>
          </button>
        }
      />

      <div className="search-filter-wrapper">
        <div className="search-box">
          <span className="search-icon">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Tìm kiếm thông báo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        
        <div className="filter-group">
          <button
            className={`filter-btn ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            Tất cả
          </button>
          <button
            className={`filter-btn ${statusFilter === 'active' ? 'active' : ''}`}
            onClick={() => setStatusFilter('active')}
          >
            Hoạt động
          </button>
          <button
            className={`filter-btn ${statusFilter === 'inactive' ? 'active' : ''}`}
            onClick={() => setStatusFilter('inactive')}
          >
            Không hoạt động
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
                      style={{ 
                        backgroundColor: getStatusBadge(notification.status).color,
                        border: `1px solid ${getStatusBadge(notification.status).borderColor}`
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleNotificationStatus(notification.id);
                      }}
                    >
                      {getStatusBadge(notification.status).text}
                    </span>
                  </div>
                  
                  <div className="card-actions">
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
                <div className="modal-title-content">
                  <Megaphone size={20} className="header-icon" />
                  <h3>Tạo thông báo mới</h3>
                </div>
              </div>
              <button className="close-btn" onClick={closeAddModal}>
                <span className="close-icon">✖</span>
              </button>
            </div>
            
            <div className="modal-body notification-modal-body">
              <div className="form-section split-layout">
                {/* Cột Trái (40%) - Cài đặt */}
                <div className="form-column form-column-left">
                  <div className="form-group">
                    <label className="form-label">
                      Tiêu đề
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="text"
                        className={`form-input ${errors.title ? 'error' : ''}`}
                        placeholder="Nhập tiêu đề thông báo"
                        value={form.title} 
                        onChange={e => {
                          setForm({ ...form, title: e.target.value });
                          if (errors.title) {
                            setErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.title;
                              return newErrors;
                            });
                          }
                        }}
                        maxLength={100}
                      />
                      <div className="char-count">{form.title.length}/100</div>
                      {errors.title && <div className="error-message">{errors.title}</div>}
                    </div>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">
                      Đối tượng
                    </label>
                    <div className="select-wrapper">
                      <select 
                        className="form-select"
                        value={form.target}
                        onChange={e => setForm({ ...form, target: e.target.value as 'all' | 'organizer' | 'attendee' })}
                      >
                        <option value="all">Mọi người</option>
                        <option value="organizer">Tất cả nhà tổ chức</option>
                        <option value="attendee">Tất cả người dùng</option>
                      </select>
                      <div className="select-arrow">▼</div>
                    </div>
                  </div>
                </div>

                {/* Cột Phải (60%) - Nội dung */}
                <div className="form-column form-column-right">
                  <div className="form-group">
                    <label className="form-label">
                      Nội dung
                    </label>
                    <div className="input-wrapper textarea-wrapper">
                      <textarea 
                        className={`form-textarea auto-expand ${errors.content ? 'error' : ''}`}
                        placeholder="Nhập nội dung thông báo"
                        value={form.content} 
                        onChange={handleTextareaChange}
                        maxLength={2000}
                      />
                      <button
                        type="button"
                        className="textarea-image-upload-btn"
                        onClick={() => contentImageInputRef.current?.click()}
                        aria-label="Tải ảnh lên"
                      >
                        <ImageIcon size={18} />
                      </button>
                      <input
                        ref={contentImageInputRef}
                        type="file"
                        accept="image/jpeg,image/jpg,image/png"
                        onChange={handleContentImageUpload}
                        style={{ display: 'none' }}
                        aria-label="Chọn ảnh"
                      />
                      {/* Content Images Preview */}
                      {contentImages.length > 0 && (
                        <div className="content-images-preview">
                          {contentImages.map((img, index) => (
                            <div key={img.id} className="content-image-item">
                              <img 
                                src={img.preview} 
                                alt={`Content preview ${index + 1}`}
                                className="content-image-preview"
                              />
                              <button 
                                type="button" 
                                className="remove-content-image-btn" 
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  removeContentImage(img.id);
                                }}
                                title="Xóa ảnh"
                              >
                                ✖
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="char-count">{form.content.length}/2000</div>
                      {errors.content && <div className="error-message">{errors.content}</div>}
                      {errors.contentImages && <div className="error-message">{errors.contentImages}</div>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer notification-modal-footer">
              <div className="footer-actions">
                <button 
                  className="btn btn-save" 
                  onClick={saveNotification}
                  disabled={!form.title.trim() || !form.content.trim()}
                >
                  Lưu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDetailModal && selectedNotification && (
        <div className="modal-overlay notification-detail-overlay">
          <div className="modal notification-detail-modal">
            <div className="modal-header notification-detail-header-white">
              <div className="modal-title-section">
                <div className="modal-title-content">
                  <Megaphone size={20} className="header-icon" />
                  <h3>Chi tiết thông báo</h3>
                </div>
              </div>
              <button className="close-btn" onClick={closeDetailModal}>
                <span className="close-icon">✖</span>
              </button>
            </div>
            <div className="modal-body notification-detail-body">
              <div className="form-section">
                <div className="detail-section">
                  <div className="detail-left">
                    <h2 className="notification-title-large">{selectedNotification.title}</h2>
                    
                    <div className="form-group">
                      <label className="form-label">
                        <CheckCircle2 size={18} className="label-icon" />
                        <span className="label-text">TRẠNG THÁI:</span>
                        <span 
                          className={`label-value ${selectedNotification.status === 'inactive' ? 'label-value-inactive' : ''}`}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleNotificationStatus(selectedNotification.id);
                          }}
                          style={{ cursor: 'pointer', userSelect: 'none' }}
                        >
                          {selectedNotification.status === 'active' && 'HOẠT ĐỘNG'}
                          {selectedNotification.status === 'inactive' && 'KHÔNG HOẠT ĐỘNG'}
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
                          {getTargetText(selectedNotification.target, selectedNotification.recipients)}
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
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationManagement;


