import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../../hooks/reduxHooks';
import { useTranslation } from 'react-i18next';
import './AdminSettings.scss';

const AdminSettings: React.FC = () => {
  const { t } = useTranslation();
  const user = useAppSelector((state) => state.auth.user);
  const [activeTab, setActiveTab] = useState('profile');
  const [formData, setFormData] = useState({
    name: user?.name || user?.fullName || '',
    email: user?.email || '',
    phone: '',
    bio: '',
    avatar: user?.avatar || user?.picture || ''
  });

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

  const handleSave = () => {
    // In real app, this would save to API
    console.log('Saving profile:', formData);
    alert('Thông tin đã được cập nhật!');
  };

  const tabs = [
    { id: 'profile', label: t('settings.profile'), icon: '👤' },
    { id: 'security', label: t('settings.security'), icon: '🔒' },
    { id: 'notifications', label: t('settings.notifications'), icon: '🔔' },
    { id: 'preferences', label: t('settings.preferences'), icon: '⚙️' }
  ];

  return (
    <div className="admin-settings">
      <div className="page-header">
        <div className="header-left">
          <Link to="/admin/dashboard" className="back-btn">
            <span className="back-icon">←</span>
            <span>Quay lại Dashboard</span>
          </Link>
          <h1 className="page-title">{t('settings.title')}</h1>
        </div>
      </div>

      <div className="settings-container">
        <div className="settings-sidebar">
          <div className="user-profile-card">
            <div className="profile-avatar">
              {formData.avatar ? (
                <img src={formData.avatar} alt="Avatar" />
              ) : (
                <span className="avatar-initial">
                  {formData.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="profile-info">
              <h3 className="profile-name">{formData.name}</h3>
              <p className="profile-role">👑 Admin</p>
              <div className="profile-stats">
                <div className="stat-item">
                  <span className="stat-value">24</span>
                  <span className="stat-label">Sự kiện</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">1,234</span>
                  <span className="stat-label">Người dùng</span>
                </div>
              </div>
            </div>
          </div>

          <nav className="settings-nav">
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span className="nav-icon">{tab.icon}</span>
                <span className="nav-label">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="settings-content">
          {activeTab === 'profile' && (
            <div className="settings-section">
              <h2 className="section-title">Thông tin cá nhân</h2>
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
                  </div>
                  <div className="avatar-actions">
                    <label className="btn btn-secondary">
                      <span className="btn-icon">📷</span>
                      <span>Đổi ảnh đại diện</span>
                    </label>
                    <input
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
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="name">Họ và tên</label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="email">Email</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="phone">Số điện thoại</label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label htmlFor="bio">Giới thiệu</label>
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

                <div className="form-actions">
                  <button className="btn btn-primary" onClick={handleSave}>
                    <span className="btn-icon">💾</span>
                    <span>Lưu thay đổi</span>
                  </button>
                  <button className="btn btn-secondary">
                    <span className="btn-icon">↻</span>
                    <span>Đặt lại</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="settings-section">
              <h2 className="section-title">Bảo mật</h2>
              <div className="security-settings">
                <div className="security-item">
                  <div className="security-info">
                    <h3>Đổi mật khẩu</h3>
                    <p>Cập nhật mật khẩu để bảo mật tài khoản</p>
                  </div>
                  <button className="btn btn-primary">
                    <span className="btn-icon">🔑</span>
                    <span>Đổi mật khẩu</span>
                  </button>
                </div>

                <div className="security-item">
                  <div className="security-info">
                    <h3>Xác thực hai yếu tố</h3>
                    <p>Thêm lớp bảo mật bổ sung cho tài khoản</p>
                  </div>
                  <button className="btn btn-secondary">
                    <span className="btn-icon">🔐</span>
                    <span>Kích hoạt 2FA</span>
                  </button>
                </div>

                <div className="security-item">
                  <div className="security-info">
                    <h3>Phiên đăng nhập</h3>
                    <p>Quản lý các thiết bị đã đăng nhập</p>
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
              <h2 className="section-title">Thông báo</h2>
              <div className="notification-settings">
                <div className="notification-item">
                  <div className="notification-info">
                    <h3>Email thông báo</h3>
                    <p>Nhận thông báo qua email</p>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div className="notification-info">
                    <h3>Thông báo sự kiện</h3>
                    <p>Thông báo về sự kiện mới</p>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div className="notification-info">
                    <h3>Thông báo hệ thống</h3>
                    <p>Thông báo về bảo trì và cập nhật</p>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="settings-section">
              <h2 className="section-title">Tùy chọn</h2>
              <div className="preference-settings">
                <div className="preference-item">
                  <div className="preference-info">
                    <h3>Ngôn ngữ</h3>
                    <p>Chọn ngôn ngữ hiển thị</p>
                  </div>
                  <select className="form-select">
                    <option value="vi">Tiếng Việt</option>
                    <option value="en">English</option>
                    <option value="ja">日本語</option>
                  </select>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <h3>Múi giờ</h3>
                    <p>Thiết lập múi giờ địa phương</p>
                  </div>
                  <select className="form-select">
                    <option value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh (GMT+7)</option>
                    <option value="UTC">UTC (GMT+0)</option>
                    <option value="America/New_York">America/New_York (GMT-5)</option>
                  </select>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <h3>Chế độ hiển thị</h3>
                    <p>Chọn giao diện sáng hoặc tối</p>
                  </div>
                  <select className="form-select">
                    <option value="light">Sáng</option>
                    <option value="dark">Tối</option>
                    <option value="auto">Tự động</option>
                  </select>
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
