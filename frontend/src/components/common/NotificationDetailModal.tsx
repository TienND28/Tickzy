import React, { useEffect, useState } from 'react';
import { X, Clock, User, Tag } from 'lucide-react';
import { getNotificationById, Notification } from '../../services/notificationService';
import './NotificationDetailModal.scss';

interface NotificationDetailModalProps {
  notificationId: string | null;
  isOpen: boolean;
  onClose: () => void;
  initialNotification?: Notification | null;
}

const NotificationDetailModal: React.FC<NotificationDetailModalProps> = ({
  notificationId,
  isOpen,
  onClose,
  initialNotification
}) => {
  const [notification, setNotification] = useState<Notification | null>(initialNotification || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && notificationId) {
      // Nếu đã có initialNotification và ID khớp, dùng luôn
      if (initialNotification && initialNotification._id === notificationId) {
        setNotification(initialNotification);
        setError(null);
        return;
      }

      // Nếu không, fetch từ API
      setLoading(true);
      setError(null);
      getNotificationById(notificationId)
        .then((data) => {
          setNotification(data);
        })
        .catch((err) => {
          console.error('Error fetching notification:', err);
          setError('Không thể tải chi tiết thông báo');
        })
        .finally(() => {
          setLoading(false);
        });
    } else if (!isOpen) {
      // Reset khi đóng modal
      setNotification(null);
      setError(null);
    }
  }, [isOpen, notificationId, initialNotification]);

  // Đóng modal khi click vào overlay
  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Đóng modal khi nhấn ESC
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden'; // Ngăn scroll body khi modal mở
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) {
      return 'Vừa xong';
    }
    
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes} phút trước`;
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours} giờ trước`;
    }
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) {
      return `${diffInDays} ngày trước`;
    }
    
    return date.toLocaleDateString('vi-VN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isOpen) return null;

  return (
    <div 
      className="notification-detail-modal-overlay" 
      onClick={handleOverlayClick}
      onWheel={(e) => {
        // Ngăn scroll background khi scroll trên overlay (nhưng không phải trên modal)
        if (e.target === e.currentTarget) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div className="notification-detail-modal">
        <div className="notification-detail-modal-header">
          <h2>Chi tiết thông báo</h2>
          <button className="close-button" onClick={onClose} aria-label="Đóng">
            <X size={20} />
          </button>
        </div>

        <div 
          className="notification-detail-modal-content"
          onWheel={(e) => {
            // Ngăn scroll background khi scroll trong modal content
            const element = e.currentTarget;
            const { scrollTop, scrollHeight, clientHeight } = element;
            const delta = e.deltaY;
            
            // Nếu scroll lên và đã ở đầu, hoặc scroll xuống và đã ở cuối
            // thì ngăn event bubble lên parent (background)
            if ((delta < 0 && scrollTop === 0) || 
                (delta > 0 && scrollTop + clientHeight >= scrollHeight - 1)) {
              e.stopPropagation();
            }
          }}
        >
          {loading ? (
            <div className="notification-detail-loading">
              <div className="loading-spinner"></div>
              <p>Đang tải thông báo...</p>
            </div>
          ) : error ? (
            <div className="notification-detail-error">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <p>{error}</p>
              <button className="retry-button" onClick={() => {
                if (notificationId) {
                  setLoading(true);
                  setError(null);
                  getNotificationById(notificationId)
                    .then((data) => {
                      setNotification(data);
                    })
                    .catch((err) => {
                      setError('Không thể tải chi tiết thông báo');
                    })
                    .finally(() => {
                      setLoading(false);
                    });
                }
              }}>
                Thử lại
              </button>
            </div>
          ) : notification ? (
            <>
              {/* Image Section */}
              {notification.image && (
                <div className="notification-detail-image">
                  <img src={notification.image} alt={notification.title} />
                </div>
              )}

              {/* Title */}
              <div className="notification-detail-title">
                <h3>{notification.title}</h3>
              </div>

              {/* Content */}
              <div className="notification-detail-body">
                <p>{notification.content}</p>
              </div>

              {/* Metadata */}
              <div className="notification-detail-metadata">
                <div className="metadata-item">
                  <Clock size={16} />
                  <span>{formatDate(notification.createdAt)}</span>
                </div>
                
                {notification.type && typeof notification.type === 'object' && (
                  <div className="metadata-item">
                    <Tag size={16} />
                    <span>{notification.type.key || 'Loại thông báo'}</span>
                  </div>
                )}

                {notification.target && typeof notification.target === 'object' && (
                  <div className="metadata-item">
                    <User size={16} />
                    <span>{notification.target.key || 'Đối tượng'}</span>
                  </div>
                )}
              </div>

              {/* Footer Info */}
              <div className="notification-detail-footer">
                <div className="footer-info">
                  <span className="info-label">Ngày tạo:</span>
                  <span className="info-value">
                    {new Date(notification.createdAt).toLocaleDateString('vi-VN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
                {notification.updatedAt && notification.updatedAt !== notification.createdAt && (
                  <div className="footer-info">
                    <span className="info-label">Cập nhật lần cuối:</span>
                    <span className="info-value">
                      {new Date(notification.updatedAt).toLocaleDateString('vi-VN', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="notification-detail-empty">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <p>Không tìm thấy thông báo</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationDetailModal;

