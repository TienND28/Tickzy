import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Send, Users, Pencil, Trash2, Search, FileText, CheckCircle2, Image as ImageIcon, Megaphone } from 'lucide-react';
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
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingNotification, setEditingNotification] = useState<Notification | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
    image: '',
    target: 'all' as 'all' | 'organizer' | 'attendee', // Updated target type
    selectedUsers: [] as string[],
  });
  const [uploadedImages, setUploadedImages] = useState<ImageFile[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null); // For image modal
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
        // Convert target để hiển thị trong dropdown
      // Nếu là 'specific', hiển thị 'all' trong dropdown nhưng giữ recipients
      let targetValue: 'all' | 'organizer' | 'attendee' = 'all';
      if (selectedNotification.target === 'organizer') {
        targetValue = 'organizer';
      } else if (selectedNotification.target === 'attendee') {
        targetValue = 'attendee';
      } else {
        // 'all' hoặc 'specific' đều hiển thị 'all' trong dropdown
        targetValue = 'all';
      }
      setForm({ 
        title: selectedNotification.title, 
        content: selectedNotification.content, 
        image: selectedNotification.image || '', 
        target: targetValue,
        selectedUsers: selectedNotification.recipients || [] // Giữ nguyên recipients để sau này lưu lại đúng
      });
      // Convert images to ImageFile format
      const images: ImageFile[] = [];
      if (selectedNotification.images && selectedNotification.images.length > 0) {
        selectedNotification.images.forEach((img, index) => {
          images.push({
            id: `existing-${index}`,
            file: null as any, // Existing image, no file
            preview: img
          });
        });
      } else if (selectedNotification.image) {
        images.push({
          id: 'existing-0',
          file: null as any,
          preview: selectedNotification.image
        });
      }
      setUploadedImages(images);
      setErrors({});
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
    setForm({ title: '', content: '', image: '', target: 'all', selectedUsers: [] });
    setUploadedImages([]);
    setErrors({});
    setShowAddModal(true);
  };

  const openEdit = (n: Notification) => {
    console.log('Opening edit for notification:', n);
    setEditingNotification(n);
    // Convert target để hiển thị trong dropdown
    // Nếu là 'specific', hiển thị 'all' trong dropdown nhưng giữ recipients
    let targetValue: 'all' | 'organizer' | 'attendee' = 'all';
    if (n.target === 'organizer') {
      targetValue = 'organizer';
    } else if (n.target === 'attendee') {
      targetValue = 'attendee';
    } else {
      // 'all' hoặc 'specific' đều hiển thị 'all' trong dropdown
      targetValue = 'all';
    }
    setForm({ 
      title: n.title, 
      content: n.content, 
      image: n.image || '', 
      target: targetValue,
      selectedUsers: n.recipients || [] // Giữ nguyên recipients để sau này lưu lại đúng
    });
    // Convert images to ImageFile format
    const images: ImageFile[] = [];
    if (n.images && n.images.length > 0) {
      n.images.forEach((img, index) => {
        images.push({
          id: `existing-${index}`,
          file: null as any,
          preview: img
        });
      });
    } else if (n.image) {
      images.push({
        id: 'existing-0',
        file: null as any,
        preview: n.image
      });
    }
    setUploadedImages(images);
    setErrors({});
    setShowAddModal(true);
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
    
    // Get image URLs from uploaded images
    const imageUrls = uploadedImages.map(img => img.preview);
    const finalImage = imageUrls[0] || form.image;
    
    if (editingNotification) {
      // Xác định target cuối cùng:
      // - Nếu form.target là 'all' và có selectedUsers → 'specific'
      // - Nếu form.target là 'all' và không có selectedUsers → 'all'
      // - Nếu form.target là 'organizer' → 'organizer'
      // - Nếu form.target là 'attendee' → 'attendee'
      // - Nếu ban đầu là 'specific' và vẫn có selectedUsers → 'specific'
      let finalTarget: 'all' | 'organizer' | 'attendee' | 'specific' = form.target as 'all' | 'organizer' | 'attendee';
      
      if (form.target === 'all') {
        if (form.selectedUsers.length > 0) {
          // Có selectedUsers → 'specific'
          finalTarget = 'specific';
        } else {
          // Không có selectedUsers → 'all'
          finalTarget = 'all';
        }
      } else if (form.target === 'organizer') {
        finalTarget = 'organizer';
      } else if (form.target === 'attendee') {
        finalTarget = 'attendee';
      }
      
      setNotifications(prev => prev.map(n => n.id === editingNotification.id ? {
        ...n,
        title: form.title,
        content: form.content,
        type: editingNotification.type, // Giữ type cũ khi edit
        image: finalImage,
        images: imageUrls.length > 0 ? imageUrls : undefined,
        target: finalTarget,
        recipients: form.selectedUsers.length > 0 ? form.selectedUsers : [], // Đảm bảo recipients đúng
      } : n));
    } else {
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
    }
    setShowAddModal(false);
    setEditingNotification(null); // Reset editing state khi đóng modal
    setUploadedImages([]);
    setErrors({});
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      // Validate file type
      if (!file.type.startsWith('image/') || (!file.type.includes('jpeg') && !file.type.includes('jpg') && !file.type.includes('png'))) {
        setErrors(prev => ({ ...prev, images: 'Chỉ chấp nhận file .jpg hoặc .png' }));
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors(prev => ({ ...prev, images: 'Kích thước file không được vượt quá 5MB' }));
        return;
      }

      // Validate max images (5 images)
      if (uploadedImages.length >= 5) {
        setErrors(prev => ({ ...prev, images: 'Tối đa 5 ảnh' }));
        return;
      }

      const id = `img-${Date.now()}-${Math.random()}`;
      const preview = URL.createObjectURL(file);
      
      setUploadedImages((prev) => [...prev, { id, file, preview }]);
      
      // Clear error if successful
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.images;
        return newErrors;
      });
    });

    // Reset input
    if (event.target) {
      event.target.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/') || (!file.type.includes('jpeg') && !file.type.includes('jpg') && !file.type.includes('png'))) {
        setErrors(prev => ({ ...prev, images: 'Chỉ chấp nhận file .jpg hoặc .png' }));
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setErrors(prev => ({ ...prev, images: 'Kích thước file không được vượt quá 5MB' }));
        return;
      }

      if (uploadedImages.length >= 5) {
        setErrors(prev => ({ ...prev, images: 'Tối đa 5 ảnh' }));
        return;
      }

      const id = `img-${Date.now()}-${Math.random()}`;
      const preview = URL.createObjectURL(file);
      
      setUploadedImages((prev) => [...prev, { id, file, preview }]);
      
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.images;
        return newErrors;
      });
    });
  };

  const removeImage = (imageId: string) => {
    setUploadedImages(prev => {
      const image = prev.find(img => img.id === imageId);
      if (image && image.preview.startsWith('blob:')) {
        URL.revokeObjectURL(image.preview);
      }
      return prev.filter(img => img.id !== imageId);
    });
  };

  const openImageModal = (index: number) => {
    setSelectedImageIndex(index);
  };

  const closeImageModal = () => {
    setSelectedImageIndex(null);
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
            <option value="active">Hoạt động</option>
            <option value="inactive">Không hoạt động</option>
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
                      style={{ 
                        backgroundColor: getStatusBadge(notification.status).color,
                        border: `1px solid ${getStatusBadge(notification.status).borderColor}`
                      }}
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
                <div className="modal-title-content">
                  <Megaphone size={20} className="header-icon" />
                  <h3>{editingNotification ? 'Cập nhật Thông báo' : 'Tạo thông báo mới'}</h3>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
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
                  
                  <div className="form-group">
                    <div 
                      className="file-upload-wrapper"
                      onDragOver={handleDragOver}
                      onDrop={handleDrop}
                    >
                      <input 
                        type="file" 
                        id="notification-image-upload"
                        accept="image/jpeg,image/jpg,image/png"
                        multiple
                        onChange={handleImageUpload} 
                        className="file-input"
                      />
                      
                      {uploadedImages.length > 0 ? (
                        <div className="image-thumbnails-container">
                          {uploadedImages.map((img, index) => (
                            <div key={img.id} className="image-thumbnail-wrapper">
                              <img 
                                src={img.preview} 
                                alt={`Preview ${index + 1}`}
                                className="image-thumbnail"
                                onClick={() => openImageModal(index)}
                              />
                              <button 
                                type="button" 
                                className="remove-image-btn" 
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  removeImage(img.id);
                                }}
                                title="Xóa ảnh"
                              >
                                ✖
                              </button>
                            </div>
                          ))}
                          {uploadedImages.length < 5 && (
                            <label htmlFor="notification-image-upload" className="add-image-btn">
                              <span>+</span>
                            </label>
                          )}
                        </div>
                      ) : (
                        <label htmlFor="notification-image-upload" className="file-upload-placeholder">
                          <span className="upload-icon">📷</span>
                          <span className="file-text">Kéo thả ảnh vào đây hoặc click để chọn</span>
                          <span className="file-hint">JPG, PNG (tối đa 5MB, tối đa 5 ảnh)</span>
                        </label>
                      )}
                      {errors.images && <div className="error-message">{errors.images}</div>}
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
                        multiple
                        onChange={handleImageUpload}
                        style={{ display: 'none' }}
                        aria-label="Chọn ảnh"
                      />
                      <div className="char-count">{form.content.length}/2000</div>
                      {errors.content && <div className="error-message">{errors.content}</div>}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Image Modal */}
            {selectedImageIndex !== null && uploadedImages[selectedImageIndex] && (
              <div className="image-modal-overlay" onClick={closeImageModal}>
                <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
                  <button className="image-modal-close" onClick={closeImageModal}>✖</button>
                  <img 
                    src={uploadedImages[selectedImageIndex].preview} 
                    alt={`Preview ${selectedImageIndex + 1}`}
                  />
                </div>
              </div>
            )}
            
            <div className="modal-footer notification-modal-footer">
              <div className="footer-actions">
                <button className="btn btn-cancel" onClick={() => setShowAddModal(false)}>
                  Hủy
                </button>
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
                        <span 
                          className={`label-value ${selectedNotification.status === 'inactive' ? 'label-value-inactive' : ''}`}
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
