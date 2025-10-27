import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAdminProfile } from '../../contexts/AdminProfileContext';
import './AdminSettings.scss';

const AdminSettings: React.FC = () => {
  const { profile, updateProfile, isLoading: contextLoading } = useAdminProfile();
  const [activeTab, setActiveTab] = useState('profile');
  const [showSuccess, setShowSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    bio: profile.bio,
    avatar: profile.avatar
  });

  // Update form data when profile changes
  useEffect(() => {
    setFormData({
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      bio: profile.bio,
      avatar: profile.avatar
    });
  }, [profile]);

  // Listen for profile update events
  useEffect(() => {
    const handleProfileUpdate = () => {
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    };

    window.addEventListener('admin-profile-updated', handleProfileUpdate);
    return () => window.removeEventListener('admin-profile-updated', handleProfileUpdate);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type and size
      if (!file.type.startsWith('image/')) {
        alert('Vui lòng chọn file hình ảnh hợp lệ');
        return;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        alert('Kích thước file không được vượt quá 5MB');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        setFormData(prev => ({
          ...prev,
          avatar: event.target?.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    await updateProfile(formData);
  };

  const handleReset = () => {
    setFormData({
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      bio: profile.bio,
      avatar: profile.avatar
    });
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const tabs = [
    { id: 'profile', label: 'Thông tin cá nhân', icon: '👤', description: 'Quản lý thông tin cá nhân và ảnh đại diện' },
    { id: 'security', label: 'Bảo mật', icon: '🔒', description: 'Cài đặt mật khẩu và bảo mật tài khoản' },
    { id: 'notifications', label: 'Thông báo', icon: '🔔', description: 'Tùy chỉnh thông báo và cảnh báo' },
    { id: 'preferences', label: 'Tùy chọn', icon: '⚙️', description: 'Cài đặt ngôn ngữ và giao diện' }
  ];

  return (
    <div className="admin-settings">
      {/* Success Notification */}
      {showSuccess && (
        <div className="success-notification">
          <div className="success-content">
            <span className="success-icon">✅</span>
            <span>Thông tin đã được cập nhật thành công!</span>
          </div>
        </div>
      )}

      <div className="page-header">
        <div className="header-left">
          <Link to="/admin/dashboard" className="back-btn">
            <span className="back-icon">←</span>
            <span>Quay lại Dashboard</span>
          </Link>
          <div className="page-title-section">
            <h1 className="page-title">Cài đặt cá nhân</h1>
            <p className="page-subtitle">Quản lý thông tin cá nhân và cài đặt tài khoản</p>
          </div>
        </div>
      </div>

      <div className="settings-container">
        <div className="settings-sidebar">
          <div className="user-profile-card">
            <div className="profile-header">
              <div className="profile-avatar">
                {formData.avatar ? (
                  <img src={formData.avatar} alt="Avatar" />
                ) : (
                  <span className="avatar-initial">
                    {formData.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="avatar-status">
                  <span className="status-dot"></span>
                </div>
              </div>
              <div className="profile-info">
                <h3 className="profile-name">{formData.name}</h3>
                <p className="profile-role">
                  <span className="role-icon">👑</span>
                  <span>Administrator</span>
                </p>
                <div className="profile-badge">
                  <span className="badge-text">Verified</span>
                </div>
              </div>
            </div>
            
            <div className="profile-stats">
              <div className="stat-item">
                <div className="stat-icon">📅</div>
                <div className="stat-content">
                  <span className="stat-value">24</span>
                  <span className="stat-label">Sự kiện</span>
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-icon">👥</div>
                <div className="stat-content">
                  <span className="stat-value">1,234</span>
                  <span className="stat-label">Người dùng</span>
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-icon">📊</div>
                <div className="stat-content">
                  <span className="stat-value">98%</span>
                  <span className="stat-label">Uptime</span>
                </div>
              </div>
            </div>
          </div>

          <nav className="settings-nav">
            <div className="nav-header">
              <h3>Cài đặt</h3>
            </div>
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <div className="nav-content">
                  <span className="nav-icon">{tab.icon}</span>
                  <div className="nav-text">
                    <span className="nav-label">{tab.label}</span>
                    <span className="nav-description">{tab.description}</span>
                  </div>
                </div>
                <span className="nav-arrow">→</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="settings-content">
          {activeTab === 'profile' && (
            <div className="settings-section">
              <div className="section-header">
                <h2 className="section-title">Thông tin cá nhân</h2>
                <p className="section-description">Cập nhật thông tin cá nhân và ảnh đại diện của bạn</p>
              </div>
              
              <div className="form-container">
                <div className="avatar-section">
                  <div className="avatar-preview">
                    {formData.avatar ? (
                      <img src={formData.avatar} alt="Avatar" />
                    ) : (
                      <span className="avatar-initial">
                        {formData.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="avatar-overlay">
                      <span className="overlay-icon">📷</span>
                    </div>
                  </div>
                  <div className="avatar-actions">
                    <button className="btn btn-primary" onClick={triggerFileInput}>
                      <span className="btn-icon">📷</span>
                      <span>Đổi ảnh đại diện</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      style={{ display: 'none' }}
                    />
                    {formData.avatar && (
                      <button 
                        className="btn btn-danger"
                        onClick={() => setFormData(prev => ({ ...prev, avatar: '' }))}
                      >
                        <span className="btn-icon">🗑️</span>
                        <span>Xóa ảnh</span>
                      </button>
                    )}
                  </div>
                  <div className="avatar-info">
                    <p>JPG, PNG hoặc GIF. Tối đa 5MB.</p>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="name">
                      <span className="label-text">Họ và tên</span>
                      <span className="label-required">*</span>
                    </label>
                    <div className="input-wrapper">
                      <span className="input-icon">👤</span>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className="form-input"
                        placeholder="Nhập họ và tên của bạn"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="email">
                      <span className="label-text">Email</span>
                      <span className="label-required">*</span>
                    </label>
                    <div className="input-wrapper">
                      <span className="input-icon">📧</span>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="form-input"
                        placeholder="Nhập địa chỉ email"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="phone">
                      <span className="label-text">Số điện thoại</span>
                    </label>
                    <div className="input-wrapper">
                      <span className="input-icon">📱</span>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className="form-input"
                        placeholder="Nhập số điện thoại"
                      />
                    </div>
                  </div>

                  <div className="form-group full-width">
                    <label htmlFor="bio">
                      <span className="label-text">Giới thiệu</span>
                    </label>
                    <div className="textarea-wrapper">
                      <span className="textarea-icon">📝</span>
                      <textarea
                        id="bio"
                        name="bio"
                        value={formData.bio}
                        onChange={handleInputChange}
                        className="form-textarea"
                        rows={4}
                        placeholder="Giới thiệu về bản thân..."
                      />
                    </div>
                  </div>
                </div>

                <div className="form-actions">
                  <button 
                    className={`btn btn-primary ${contextLoading ? 'loading' : ''}`} 
                    onClick={handleSave}
                    disabled={contextLoading}
                  >
                    {contextLoading ? (
                      <>
                        <span className="btn-spinner"></span>
                        <span>Đang lưu...</span>
                      </>
                    ) : (
                      <>
                        <span className="btn-icon">💾</span>
                        <span>Lưu thay đổi</span>
                      </>
                    )}
                  </button>
                  <button className="btn btn-secondary" onClick={handleReset}>
                    <span className="btn-icon">↻</span>
                    <span>Đặt lại</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="settings-section">
              <div className="section-header">
                <h2 className="section-title">Bảo mật</h2>
                <p className="section-description">Quản lý bảo mật tài khoản và cài đặt đăng nhập</p>
              </div>
              <div className="security-settings">
                <div className="security-item">
                  <div className="security-icon">🔑</div>
                  <div className="security-info">
                    <h3>Đổi mật khẩu</h3>
                    <p>Cập nhật mật khẩu để bảo mật tài khoản của bạn</p>
                    <span className="security-status">Cập nhật lần cuối: 30 ngày trước</span>
                  </div>
                  <button className="btn btn-primary">
                    <span className="btn-icon">🔑</span>
                    <span>Đổi mật khẩu</span>
                  </button>
                </div>

                <div className="security-item">
                  <div className="security-icon">🔐</div>
                  <div className="security-info">
                    <h3>Xác thực hai yếu tố</h3>
                    <p>Thêm lớp bảo mật bổ sung cho tài khoản</p>
                    <span className="security-status">Chưa kích hoạt</span>
                  </div>
                  <button className="btn btn-secondary">
                    <span className="btn-icon">🔐</span>
                    <span>Kích hoạt 2FA</span>
                  </button>
                </div>

                <div className="security-item">
                  <div className="security-icon">📱</div>
                  <div className="security-info">
                    <h3>Phiên đăng nhập</h3>
                    <p>Quản lý các thiết bị đã đăng nhập</p>
                    <span className="security-status">3 thiết bị đang hoạt động</span>
                  </div>
                  <button className="btn btn-secondary">
                    <span className="btn-icon">📱</span>
                    <span>Xem phiên</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="settings-section">
              <div className="section-header">
                <h2 className="section-title">Thông báo</h2>
                <p className="section-description">Tùy chỉnh cách bạn nhận thông báo từ hệ thống</p>
              </div>
              <div className="notification-settings">
                <div className="notification-item">
                  <div className="notification-icon">📧</div>
                  <div className="notification-info">
                    <h3>Email thông báo</h3>
                    <p>Nhận thông báo qua email về các hoạt động quan trọng</p>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div className="notification-icon">📅</div>
                  <div className="notification-info">
                    <h3>Thông báo sự kiện</h3>
                    <p>Thông báo về sự kiện mới và cập nhật</p>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div className="notification-icon">⚠️</div>
                  <div className="notification-info">
                    <h3>Thông báo hệ thống</h3>
                    <p>Thông báo về bảo trì và cập nhật hệ thống</p>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div className="notification-icon">🔔</div>
                  <div className="notification-info">
                    <h3>Thông báo trình duyệt</h3>
                    <p>Hiển thị thông báo trên trình duyệt</p>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="settings-section">
              <div className="section-header">
                <h2 className="section-title">Tùy chọn</h2>
                <p className="section-description">Cài đặt ngôn ngữ, múi giờ và giao diện</p>
              </div>
              <div className="preference-settings">
                <div className="preference-item">
                  <div className="preference-icon">🌐</div>
                  <div className="preference-info">
                    <h3>Ngôn ngữ</h3>
                    <p>Chọn ngôn ngữ hiển thị cho giao diện</p>
                  </div>
                  <div className="preference-control">
                    <select className="form-select">
                      <option value="vi">🇻🇳 Tiếng Việt</option>
                      <option value="en">🇺🇸 English</option>
                      <option value="ja">🇯🇵 日本語</option>
                    </select>
                  </div>
                </div>

                <div className="preference-item">
                  <div className="preference-icon">🕐</div>
                  <div className="preference-info">
                    <h3>Múi giờ</h3>
                    <p>Thiết lập múi giờ địa phương</p>
                  </div>
                  <div className="preference-control">
                    <select className="form-select">
                      <option value="Asia/Ho_Chi_Minh">🇻🇳 Asia/Ho_Chi_Minh (GMT+7)</option>
                      <option value="UTC">🌍 UTC (GMT+0)</option>
                      <option value="America/New_York">🇺🇸 America/New_York (GMT-5)</option>
                    </select>
                  </div>
                </div>

                <div className="preference-item">
                  <div className="preference-icon">🎨</div>
                  <div className="preference-info">
                    <h3>Chế độ hiển thị</h3>
                    <p>Chọn giao diện sáng hoặc tối</p>
                  </div>
                  <div className="preference-control">
                    <select className="form-select">
                      <option value="light">☀️ Sáng</option>
                      <option value="dark">🌙 Tối</option>
                      <option value="auto">🔄 Tự động</option>
                    </select>
                  </div>
                </div>

                <div className="preference-item">
                  <div className="preference-icon">📊</div>
                  <div className="preference-info">
                    <h3>Mật độ hiển thị</h3>
                    <p>Chọn mật độ thông tin hiển thị</p>
                  </div>
                  <div className="preference-control">
                    <select className="form-select">
                      <option value="compact">📦 Compact</option>
                      <option value="comfortable">🛋️ Comfortable</option>
                      <option value="spacious">🌌 Spacious</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
