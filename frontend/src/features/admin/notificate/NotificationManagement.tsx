import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Users, Trash2, Search, FileText, CheckCircle2, Image as ImageIcon, Megaphone, Plus } from 'lucide-react';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import './NotificationManagement.scss';
import {
  getNotificationTypes,
  getNotificationTargets,
  getAllNotifications,
  createNotification,
  deleteNotification,
  restoreNotification,
  type Notification as ApiNotification,
  type NotificationTarget,
} from '../../../services/notificationService';

// Frontend interface để tương thích với UI hiện tại
interface Notification {
  id: string;
  _id?: string; // Backend ID
  title: string;
  content: string;
  image?: string;
  images?: string[]; // Support multiple images
  type: string;
  target: string;
  recipients?: string[];
  status: 'active' | 'inactive'; // Map từ isActive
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
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [loading, setLoading] = useState(false);
  const [targets, setTargets] = useState<NotificationTarget[]>([]);
  const [defaultTypeId, setDefaultTypeId] = useState<string>(''); // Store default type ID
  const [form, setForm] = useState({
    title: '',
    content: '',
    image: '',
    target: 'all' as 'all' | 'organizer' | 'attendee', // Hardcoded target options
    selectedUsers: [] as string[],
  });
  const [contentImages, setContentImages] = useState<ImageFile[]>([]); // Images for content textarea (will be used as main image)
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

  // Load targets on mount
  useEffect(() => {
    const loadTargets = async () => {
      try {
        const targetsData = await getNotificationTargets();
        setTargets(targetsData);
      } catch (error) {
        console.error('Error loading targets:', error);
      }
    };
    
    loadTargets();
  }, []);

  // Load notifications when filters change
  useEffect(() => {
    const loadNotifications = async () => {
      setLoading(true);
      try {
        // Map frontend status filter to backend status
        const backendStatus: 'all' | 'active' | 'deleted' = 
          statusFilter === 'all' ? 'all' :
          statusFilter === 'active' ? 'active' : 'deleted';
        
        const response = await getAllNotifications({
          page: 1,
          limit: 100, // Load all for now, can add pagination later
          search: searchTerm || undefined,
          status: backendStatus,
        });
        
        // Transform API notifications to frontend format
        const transformedNotifications: Notification[] = response.data.map((notif: ApiNotification, index: number) => {
          // Get target object or key
          const targetObj = typeof notif.target === 'object' ? notif.target :
            targets.find(t => t._id === notif.target);
          let targetKey = targetObj ? (targetObj as NotificationTarget).key : '';
          
          // Map backend key to frontend key (nếu backend dùng 'user' thì map về 'attendee')
          if (targetKey === 'user') {
            targetKey = 'attendee';
          }
          
          // Store default type ID from first notification if available
          if (!defaultTypeId && notif.type && index === 0) {
            const typeId = typeof notif.type === 'object' ? (notif.type as any)._id : notif.type;
            if (typeId) {
              setDefaultTypeId(typeId);
            }
          }
          
          return {
            id: notif._id,
            _id: notif._id,
            title: notif.title,
            content: notif.content,
            image: notif.image || undefined, // Include image URL from API
            type: typeof notif.type === 'object' ? (notif.type as any).key || 'info' : 'info',
            target: targetKey || 'all', // Use key instead of object
            recipients: notif.targetUsers || [],
            status: notif.isActive ? 'active' : 'inactive',
            createdAt: notif.createdAt,
          };
        });
        
        setNotifications(transformedNotifications);
      } catch (error) {
        console.error('Error loading notifications:', error);
        setNotifications([]);
      } finally {
        setLoading(false);
      }
    };
    
    loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, statusFilter, targets]);

  // Notifications are already filtered by API, but we can add client-side filtering if needed
  const filteredNotifications = notifications;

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
    setForm({ 
      title: '', 
      content: '', 
      image: '', 
      target: 'all', // Default to 'all'
      selectedUsers: [] 
    });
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

  const saveNotification = async () => {
    if (!validateForm()) {
      return;
    }
    
    // Get target ID from key
    // Map frontend key to backend key (có thể backend dùng 'user' thay vì 'attendee')
    const backendKey = form.target === 'attendee' ? 'user' : form.target;
    const targetObj = targets.find(t => t.key === backendKey || t.key === form.target);
    
    if (!targetObj) {
      console.error('Available targets:', targets);
      console.error('Looking for key:', form.target, 'or', backendKey);
      setErrors(prev => ({ ...prev, form: 'Không tìm thấy đối tượng thông báo' }));
      return;
    }
    
    console.log('Creating notification with target:', {
      formTarget: form.target,
      backendKey,
      targetObjKey: targetObj.key,
      targetObjId: targetObj._id
    });
    
    // Get default type ID if not available
    let typeIdToUse = defaultTypeId;
    if (!typeIdToUse) {
      // Nếu chưa có defaultTypeId, load types để lấy type đầu tiên
      setLoading(true);
      try {
        const typesData = await getNotificationTypes();
        const defaultType = typesData.find(t => t.key === 'info') || typesData[0];
        if (defaultType) {
          typeIdToUse = defaultType._id;
          setDefaultTypeId(defaultType._id);
        } else {
          setErrors(prev => ({ ...prev, form: 'Không tìm thấy loại thông báo mặc định' }));
          setLoading(false);
          return;
        }
      } catch (error: any) {
        console.error('Error loading types:', error);
        setErrors(prev => ({ ...prev, form: 'Không thể tải loại thông báo. Vui lòng thử lại.' }));
        setLoading(false);
        return;
      }
    }
    
    setLoading(true);
    try {
      // Get first image from contentImages as main image
      const mainImageFile = contentImages.length > 0 ? contentImages[0].file : undefined;
      
      await createNotification({
        title: form.title,
        content: form.content,
        type: typeIdToUse, // Use default type
        target: targetObj._id, // Use target ID from key
        image: mainImageFile || undefined, // Pass first image file from contentImages
      });
      
      // Reload notifications to get the new one
      const response = await getAllNotifications({
        page: 1,
        limit: 100,
        status: statusFilter === 'all' ? 'all' : statusFilter === 'active' ? 'active' : 'deleted',
      });
      
      const transformedNotifications: Notification[] = response.data.map((notif: ApiNotification) => {
        // Get target object or key
        const targetObj = typeof notif.target === 'object' ? notif.target :
          targets.find(t => t._id === notif.target);
        const targetKey = targetObj ? (targetObj as NotificationTarget).key : '';
        
        return {
          id: notif._id,
          _id: notif._id,
          title: notif.title,
          content: notif.content,
          image: notif.image || undefined, // Include image URL from API
          type: typeof notif.type === 'object' ? (notif.type as any).key || 'info' : 'info',
          target: targetKey || 'all', // Use key instead of object
          recipients: notif.targetUsers || [],
          status: notif.isActive ? 'active' : 'inactive',
          createdAt: notif.createdAt,
        };
      });
      
      setNotifications(transformedNotifications);
      closeAddModal();
      setErrors({});
    } catch (error: any) {
      console.error('Error creating notification:', error);
      setErrors(prev => ({ ...prev, form: error.message || 'Không thể tạo thông báo' }));
    } finally {
      setLoading(false);
    }
  };

  // Handler for content image upload (from textarea) - This will be used as main image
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

    // Chỉ cho phép 1 ảnh - thay thế ảnh cũ nếu có
    const id = `content-img-${Date.now()}-${Math.random()}`;
    const preview = URL.createObjectURL(file);
    
    // Cleanup old image preview if exists
    if (contentImages.length > 0) {
      contentImages.forEach(img => {
        if (img.preview.startsWith('blob:')) {
          URL.revokeObjectURL(img.preview);
        }
      });
    }
    
    // Set new image (only one image allowed)
    setContentImages([{ id, file, preview }]);
    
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

  const deleteOne = async (id: string) => {
    // Luôn dùng force delete (xóa vĩnh viễn) khi click thùng rác
    if (!window.confirm('Bạn có chắc chắn muốn xóa vĩnh viễn thông báo này? Hành động này không thể hoàn tác.')) {
      return;
    }
    
    setLoading(true);
    try {
      // Luôn dùng force delete (xóa vĩnh viễn)
      await deleteNotification(id, true);
      
      // Reload notifications
      const backendStatus: 'all' | 'active' | 'deleted' = 
        statusFilter === 'all' ? 'all' :
        statusFilter === 'active' ? 'active' : 'deleted';
      
      const response = await getAllNotifications({
        page: 1,
        limit: 100,
        status: backendStatus,
      });
      
      const transformedNotifications: Notification[] = response.data.map((notif: ApiNotification) => {
        // Get target object or key
        const targetObj = typeof notif.target === 'object' ? notif.target :
          targets.find(t => t._id === notif.target);
        const targetKey = targetObj ? (targetObj as NotificationTarget).key : '';
        
        return {
          id: notif._id,
          _id: notif._id,
          title: notif.title,
          content: notif.content,
          image: notif.image || undefined, // Include image URL from API
          type: typeof notif.type === 'object' ? (notif.type as any).key || 'info' : 'info',
          target: targetKey || 'all', // Use key instead of object
          recipients: notif.targetUsers || [],
          status: notif.isActive ? 'active' : 'inactive',
          createdAt: notif.createdAt,
        };
      });
      
      setNotifications(transformedNotifications);
    } catch (error: any) {
      console.error('Error deleting notification:', error);
      alert(error.message || 'Không thể xóa thông báo');
    } finally {
      setLoading(false);
    }
  };

  const toggleNotificationStatus = async (id: string) => {
    const notification = notifications.find(n => n.id === id);
    if (!notification) return;
    
    setLoading(true);
    try {
      // Toggle status: active -> inactive (dùng softDelete), inactive -> active (dùng restore)
      if (notification.status === 'active') {
        // Chuyển từ active sang inactive (ẩn khỏi người dùng)
        await deleteNotification(id, false); // softDelete
      } else {
        // Chuyển từ inactive sang active (hiển thị lại)
        await restoreNotification(id);
      }
      
      // Reload notifications to get updated status
      const backendStatus: 'all' | 'active' | 'deleted' = 'all';
      const response = await getAllNotifications({
        page: 1,
        limit: 100,
        status: backendStatus,
      });
      
      const transformedNotifications: Notification[] = response.data.map((notif: ApiNotification) => {
        // Get target object or key
        const targetObj = typeof notif.target === 'object' ? notif.target :
          targets.find(t => t._id === notif.target);
        let targetKey = targetObj ? (targetObj as NotificationTarget).key : '';
        
        // Map backend key to frontend key (nếu backend dùng 'user' thì map về 'attendee')
        if (targetKey === 'user') {
          targetKey = 'attendee';
        }
        
        return {
          id: notif._id,
          _id: notif._id,
          title: notif.title,
          content: notif.content,
          image: notif.image || undefined, // Include image URL from API
          type: typeof notif.type === 'object' ? (notif.type as any).key || 'info' : 'info',
          target: targetKey || 'all', // Use key instead of object
          recipients: notif.targetUsers || [],
          status: notif.isActive ? 'active' : 'inactive',
          createdAt: notif.createdAt,
        };
      });
      
      setNotifications(transformedNotifications);
      
      // Update selected notification if modal is open
      const updated = transformedNotifications.find(n => n.id === id);
      if (updated && selectedNotification && selectedNotification.id === id) {
        setSelectedNotification(updated);
      }
    } catch (error: any) {
      console.error('Error toggling notification status:', error);
      alert(error.message || 'Không thể thay đổi trạng thái thông báo');
    } finally {
      setLoading(false);
    }
  };

  const getTargetText = (target: string, recipients?: string[]) => {
    // Map backend keys to Vietnamese text
    const keyMap: { [key: string]: string } = {
      'all': 'Mọi người',
      'organizer': 'Tất cả nhà tổ chức',
      'attendee': 'Tất cả người dùng',
      'user': 'Tất cả người dùng',
      'specific_users': recipients && recipients.length > 0 
        ? `${recipients.length} người dùng cụ thể` 
        : 'Người dùng cụ thể',
    };
    
    return keyMap[target] || target;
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
                          crossOrigin="anonymous"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          onError={(e) => {
                            const target = e.currentTarget as HTMLImageElement;
                            console.error('Image load error:', target.src);
                            if (target.src.indexOf('/Logo.png') === -1) {
                              target.src = '/Logo.png';
                            }
                          }}
                          onLoad={() => {
                            console.log('Image loaded successfully:', notification.image);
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

      {!loading && filteredNotifications.length === 0 && (
        <div className="empty-state">
          <div className="empty-illustration">
            <svg viewBox="0 0 200 200" className="empty-illustration-svg">
              {/* Sky gradient */}
              <defs>
                <linearGradient id="skyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style={{stopColor: '#ff6b35', stopOpacity: 1}} />
                  <stop offset="100%" style={{stopColor: '#ff8c42', stopOpacity: 1}} />
                </linearGradient>
                <linearGradient id="oceanGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style={{stopColor: '#ff6b35', stopOpacity: 1}} />
                  <stop offset="100%" style={{stopColor: '#c0392b', stopOpacity: 1}} />
                </linearGradient>
              </defs>
              
              {/* Sky */}
              <rect x="0" y="0" width="200" height="130" fill="url(#skyGradient)" />
              
              {/* Sun */}
              <circle cx="100" cy="130" r="40" fill="#ffd700" />
              
              {/* Ocean */}
              <rect x="0" y="130" width="200" height="70" fill="url(#oceanGradient)" />
              
              {/* Waves */}
              <path d="M 0 130 Q 50 120 100 130 T 200 130 L 200 200 L 0 200 Z" fill="#ffffff" opacity="0.3" />
              
              {/* Beach */}
              <rect x="0" y="160" width="200" height="40" fill="#f4e4bc" />
              
              {/* Character */}
              <circle cx="100" cy="145" r="12" fill="#ffd700" />
              <ellipse cx="100" cy="160" rx="15" ry="18" fill="#ffd700" />
              <ellipse cx="95" cy="155" rx="3" ry="4" fill="#ffffff" />
              <ellipse cx="105" cy="155" rx="3" ry="4" fill="#ffffff" />
              <ellipse cx="100" cy="160" rx="2" ry="3" fill="#000000" />
              <line x1="88" y1="165" x2="85" y2="175" stroke="#ffd700" strokeWidth="3" strokeLinecap="round" />
              <line x1="112" y1="165" x2="115" y2="175" stroke="#ffd700" strokeWidth="3" strokeLinecap="round" />
              <line x1="100" y1="178" x2="100" y2="190" stroke="#ffd700" strokeWidth="4" strokeLinecap="round" />
              <line x1="92" y1="190" x2="88" y2="195" stroke="#ffd700" strokeWidth="3" strokeLinecap="round" />
              <line x1="108" y1="190" x2="112" y2="195" stroke="#ffd700" strokeWidth="3" strokeLinecap="round" />
              
              {/* Shadow */}
              <ellipse cx="100" cy="195" rx="20" ry="5" fill="#000000" opacity="0.3" />
            </svg>
          </div>
          <h3>Không tìm thấy thông báo</h3>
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
                  disabled={loading || !form.title.trim() || !form.content.trim() || !form.target}
                >
                  Lưu
                </button>
                {errors.form && <div className="error-message">{errors.form}</div>}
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
                          crossOrigin="anonymous"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          onError={(e) => {
                            const target = e.currentTarget as HTMLImageElement;
                            console.error('Image load error:', target.src);
                            if (target.src.indexOf('/Logo.png') === -1) {
                              target.src = '/Logo.png';
                            }
                          }}
                          onLoad={() => {
                            console.log('Image loaded successfully:', selectedNotification.image);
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
                         <div className="content-text">
                           {selectedNotification.content.split('\n').map((line, index) => {
                             const trimmed = line.trim();
                             
                             // Nếu là dòng trống, render <br>
                             if (!trimmed) {
                               return <br key={index} />;
                             }
                             
                             // Nếu là bullet point (bắt đầu bằng - hoặc •)
                             if (trimmed.startsWith('-') || trimmed.startsWith('•')) {
                               return (
                                 <div key={index} className="content-line content-bullet">
                                   <span className="bullet-marker">•</span>
                                   <span className="bullet-text">{trimmed.substring(1).trim()}</span>
                                 </div>
                               );
                             }
                             
                             // Dòng thường
                             return (
                               <div key={index} className="content-line">
                                 {trimmed}
                               </div>
                             );
                           })}
                         </div>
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


