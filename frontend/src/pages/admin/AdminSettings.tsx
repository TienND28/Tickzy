import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAdminProfile } from '../../contexts/AdminProfileContext';
import './AdminSettings.scss';

const AdminSettings: React.FC = () => {
  const { t } = useTranslation();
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
    { id: 'profile', label: t('settings.personalInfo'), icon: '👤', description: '' },
    { id: 'security', label: t('settings.security'), icon: '🔒', description: '' },
    { id: 'notifications', label: t('settings.notifications'), icon: '🔔', description: '' },
    { id: 'preferences', label: t('settings.preferences'), icon: '⚙️', description: '' }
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
            <span>{t('settings.backToDashboard')}</span>
          </Link>
          <div className="page-title-section">
            <h1 className="page-title">{t('settings.personalSettings')}</h1>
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
                  <span className="stat-label">{t('settings.events')}</span>
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-icon">👥</div>
                <div className="stat-content">
                  <span className="stat-value">1,234</span>
                  <span className="stat-label">{t('settings.users')}</span>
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
                    {tab.description && <span className="nav-description">{tab.description}</span>}
                  </div>
                </div>
              </button>
            ))}
          </nav>
        </div>

        <div className="settings-content">
          {activeTab === 'profile' && (
            <div className="settings-section">
              <div className="section-header">
                <h2 className="section-title">{t('settings.personalInfo')}</h2>
                <p className="section-description">{t('settings.updatePersonalInfo')}</p>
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
                      <span>{t('settings.changeAvatar')}</span>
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
                        <span>{t('settings.deleteImage')}</span>
                      </button>
                    )}
                  </div>
                  <div className="avatar-info">
                    <p>{t('settings.imageFormat')}</p>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="name">
                      <span className="label-text">{t('settings.fullName')}</span>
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
                      <span className="label-text">{t('settings.phoneNumber')}</span>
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
                      <span className="label-text">{t('settings.about')}</span>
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
                        placeholder={t('settings.aboutPlaceholder')}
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
                        <span>{t('settings.saveChanges')}</span>
                      </>
                    )}
                  </button>
                  <button className="btn btn-secondary" onClick={handleReset}>
                    <span className="btn-icon">↻</span>
                    <span>{t('settings.reset')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="settings-section">
              <div className="section-header">
                <h2 className="section-title">{t('settings.security')}</h2>
                <p className="section-description">{t('settings.securityDescription')}</p>
              </div>
              <div className="security-settings">
                <div className="security-item">
                  <div className="security-icon">🔑</div>
                  <div className="security-info">
                    <h3>{t('settings.changePassword')}</h3>
                    <span className="security-status">{t('settings.lastUpdated')}: 30 {t('settings.daysAgo')}</span>
                  </div>
                  <button className="btn btn-primary">
                    <span className="btn-icon">🔑</span>
                    <span>{t('settings.changePassword')}</span>
                  </button>
                </div>

                <div className="security-item">
                  <div className="security-icon">🔐</div>
                  <div className="security-info">
                    <h3>{t('settings.twoFactorAuth')}</h3>
                    <span className="security-status">{t('settings.notActivated')}</span>
                  </div>
                  <button className="btn btn-secondary">
                    <span className="btn-icon">🔐</span>
                    <span>{t('settings.activate2FA')}</span>
                  </button>
                </div>

                <div className="security-item">
                  <div className="security-icon">📱</div>
                  <div className="security-info">
                    <h3>{t('settings.loginSessions')}</h3>
                    <span className="security-status">3 {t('settings.activeDevices')}</span>
                  </div>
                  <button className="btn btn-secondary">
                    <span className="btn-icon">📱</span>
                    <span>{t('settings.viewSessions')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="settings-section">
              <div className="section-header">
                <h2 className="section-title">{t('settings.notifications')}</h2>
                <p className="section-description">{t('settings.notificationsDescription')}</p>
              </div>
              <div className="notification-settings">
                <div className="notification-item">
                  <div className="notification-icon">📧</div>
                  <div className="notification-info">
                    <h3>{t('settings.emailNotifications')}</h3>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div className="notification-icon">📅</div>
                  <div className="notification-info">
                    <h3>{t('settings.eventNotifications')}</h3>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div className="notification-icon">⚠️</div>
                  <div className="notification-info">
                    <h3>{t('settings.systemNotifications')}</h3>
                  </div>
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div className="notification-icon">🔔</div>
                  <div className="notification-info">
                    <h3>{t('settings.browserNotifications')}</h3>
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
                <h2 className="section-title">{t('settings.preferences')}</h2>
                <p className="section-description">{t('settings.preferencesDescription')}</p>
              </div>
              <div className="preference-settings">
                <div className="preference-item">
                  <div className="preference-icon">🌐</div>
                  <div className="preference-info">
                    <h3>{t('settings.language')}</h3>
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
                    <h3>{t('settings.timezone')}</h3>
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
                    <h3>{t('settings.displayMode')}</h3>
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
                    <h3>{t('settings.displayDensity')}</h3>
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
