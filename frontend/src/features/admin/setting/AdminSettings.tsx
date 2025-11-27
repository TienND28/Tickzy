import React, { useState, useRef, useEffect } from 'react';
import { Camera, Trash2, CheckCircle, Crown, Calendar, Users, Bell } from 'lucide-react';
import { useAdminProfile } from '../../../contexts/AdminProfileContext';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import './AdminSettings.scss';

const AdminSettings: React.FC = () => {
  const { profile, updateProfile, isLoading: contextLoading } = useAdminProfile();
  const [showSuccess, setShowSuccess] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    bio: profile.bio,
    avatar: profile.avatar
  });

  // Dark mode detection
  useEffect(() => {
    const checkDarkMode = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      const hasDarkClass = document.documentElement.classList.contains('dark-theme');
      const isDark = theme === 'dark' || hasDarkClass;
      setIsDarkMode(isDark);
    };

    checkDarkMode();
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { 
      attributes: true, 
      attributeFilter: ['data-theme', 'class'] 
    });

    return () => observer.disconnect();
  }, []);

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
        alert('Vui lòng chọn file ảnh hợp lệ.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert('Kích thước file vượt quá 5MB. Vui lòng chọn ảnh nhỏ hơn.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const avatarUrl = event.target?.result as string;
        setFormData(prev => ({ ...prev, avatar: avatarUrl }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile(formData);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

  const handleRemoveAvatar = () => {
    setFormData(prev => ({ ...prev, avatar: '' }));
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };


  // Mock data for statistics
  const stats = {
    events: 24,
    users: 1234,
    notifications: 156
  };

  return (
    <div className={`admin-settings ${isDarkMode ? 'dark-theme' : ''}`}>
      {/* Success Notification */}
      {showSuccess && (
        <div className="success-notification">
          <div className="success-content">
            <CheckCircle className="success-icon" size={20} />
            <span>Cập nhật thành công!</span>
          </div>
        </div>
      )}

      {/* Page Header */}
      <AdminPageHeader 
        title="Cài đặt"
        showBackButton={false}
      />

      {/* Settings Container */}
      <div className="settings-container">
        {/* Sidebar with Profile Info */}
        <div className="settings-sidebar">
          {/* User Profile Card */}
          <div className="user-profile-card">
            <div className="profile-header">
              <div className="profile-avatar">
                {formData.avatar ? (
                  <img src={formData.avatar} alt="Avatar" />
                ) : (
                  <div className="avatar-initial">
                    {formData.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="avatar-status">
                  <div className="status-dot"></div>
                </div>
              </div>
              <div className="profile-info">
                <h3 className="profile-name">{formData.name}</h3>
                <p className="profile-role">
                  <Crown className="role-icon" size={16} />
                  <span>Quản trị viên</span>
                </p>
                <div className="profile-badge">
                  <span className="badge-text">ĐÃ XÁC THỰC</span>
                </div>
              </div>
            </div>
            
            <div className="profile-stats">
              <div className="stat-item">
                <Calendar className="stat-icon" size={24} />
                <div className="stat-content">
                  <span className="stat-value">{stats.events}</span>
                  <span className="stat-label">Sự kiện</span>
                </div>
              </div>
              <div className="stat-item">
                <Users className="stat-icon" size={24} />
                <div className="stat-content">
                  <span className="stat-value">{stats.users.toLocaleString()}</span>
                  <span className="stat-label">Người dùng</span>
                </div>
              </div>
              <div className="stat-item">
                <Bell className="stat-icon" size={24} />
                <div className="stat-content">
                  <span className="stat-value">{stats.notifications}</span>
                  <span className="stat-label">Thông báo</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="settings-content">
          <div className="settings-section">
            <div className="section-header">
              <h2 className="section-title">Thông tin cá nhân</h2>
            </div>

            <form className="form-container" onSubmit={handleSubmit}>
              {/* Avatar Section */}
              <div className="avatar-section">
                <div className="avatar-preview" onClick={handleAvatarClick}>
                  {formData.avatar ? (
                    <img src={formData.avatar} alt="Avatar" />
                  ) : (
                    <div className="avatar-initial">
                      {formData.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="avatar-overlay">
                    <Camera className="overlay-icon" size={24} />
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  style={{ display: 'none' }}
                />
                <div className="avatar-actions">
                  <button type="button" className="btn btn-primary" onClick={handleAvatarClick}>
                    <Camera className="btn-icon" size={16} />
                    Đổi ảnh đại diện
                  </button>
                  {formData.avatar && (
                    <button type="button" className="btn btn-danger" onClick={handleRemoveAvatar}>
                      <Trash2 className="btn-icon" size={16} />
                      Xóa ảnh
                    </button>
                  )}
                </div>
                <div className="avatar-info">
                  <p>Định dạng: JPG, PNG hoặc GIF (tối đa 5MB)</p>
                </div>
              </div>

              {/* Form Fields */}
              <div className="form-grid">
                <div className="form-group">
                  <label>
                    <span className="label-text">Họ và tên</span>
                    <span className="label-required">*</span>
                  </label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      name="name"
                      className="form-input"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Họ và tên"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>
                    <span className="label-text">Email</span>
                    <span className="label-required">*</span>
                  </label>
                  <div className="input-wrapper">
                    <input
                      type="email"
                      name="email"
                      className="form-input"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Email"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>
                    <span className="label-text">Số điện thoại</span>
                  </label>
                  <div className="input-wrapper">
                    <input
                      type="tel"
                      name="phone"
                      className="form-input"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="Số điện thoại"
                    />
                  </div>
                </div>

                <div className="form-group full-width">
                  <label>
                    <span className="label-text">Giới thiệu</span>
                  </label>
                  <div className="textarea-wrapper">
                    <textarea
                      name="bio"
                      className="form-textarea"
                      value={formData.bio}
                      onChange={handleInputChange}
                      placeholder="Viết một vài dòng giới thiệu về bản thân..."
                      rows={4}
                    />
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className="form-actions">
                <button type="button" className="btn btn-secondary">
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={contextLoading}>
                  {contextLoading ? (
                    <>
                      <span className="btn-spinner"></span>
                      Đang tải...
                    </>
                  ) : (
                    <>
                      Lưu thay đổi
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;