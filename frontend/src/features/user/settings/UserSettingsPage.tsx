import React, { useState, useRef } from "react";
import { Settings, Camera } from "lucide-react";
import { useAppSelector, useAppDispatch } from "../../../hooks/reduxHooks";
import { updateUserProfile } from "../../../features/auth/authSlice";
import Toast from "../../../components/common/toast/Toast";
import "./UserSettingsPage.scss";

const UserSettingsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const userName = user?.fullName || user?.name || "User";
  const userAvatar = user?.avatar || user?.picture || null;
  const userInitials = userName.charAt(0).toUpperCase();

  const [formData, setFormData] = useState({
    fullName: user?.fullName || user?.name || "",
    phoneNumber: (user as any)?.phoneNumber || (user as any)?.phone || "",
    countryCode: (user as any)?.countryCode || "+84",
    email: user?.email || "",
    dateOfBirth: (user as any)?.dateOfBirth || user?.birthday || "",
    gender: user?.gender || "Male",
  });

   const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user?.avatar || user?.picture || null
  );
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Avatar handlers
  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({ ...prev, avatar: "Vui lòng chọn file ảnh hợp lệ" }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, avatar: "Kích thước file phải <5MB" }));
      return;
    }
    setErrors((prev) => ({ ...prev, avatar: "" }));
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  // Form handlers
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErr = { ...prev };
        delete newErr[name];
        return newErr;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const data: any = { 
        ...formData, 
        avatar: avatarPreview,
        name: formData.fullName,
        phone: formData.phoneNumber,
        birthday: formData.dateOfBirth,
      };
      await dispatch(updateUserProfile(data)).unwrap();
      setToastMessage("Cập nhật thông tin thành công!");
      setShowToast(true);
    } catch (err: any) {
      setErrors({ submit: err.message || "Có lỗi, thử lại." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="user-settings-page">
      <Toast
        message={toastMessage}
        type="success"
        isVisible={showToast}
        onClose={() => setShowToast(false)}
        duration={3000}
      />

      {/* Header Bar */}
      <div className="settings-header-bar">
        <div className="header-left">
          <div className="header-icon-wrapper">
            <Settings className="header-icon" size={24} />
          </div>
          <div className="header-text">
            <h1 className="page-title">Cài đặt tài khoản</h1>
            <p className="page-description">
              Quản lý thông tin cá nhân và cài đặt tài khoản của bạn
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="settings-main-content">
        {/* Profile Card */}
        <div className="profile-card">
          <div className="profile-avatar-section">
            <div className="avatar-wrapper">
              {avatarPreview ? (
                <img src={avatarPreview} alt={userName} className="avatar-image" />
              ) : (
                <div className="avatar-placeholder">{userInitials}</div>
              )}
              <button
                type="button"
                className="avatar-edit-button"
                onClick={handleAvatarClick}
                title="Chỉnh sửa ảnh đại diện"
              >
                <Camera size={14} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: "none" }}
              />
            </div>
            <div className="profile-name">{userName}</div>
            <div className="profile-role">Attendee</div>
          </div>
        </div>

        {/* Form Card */}
        <div className="form-card">
          <form onSubmit={handleSubmit} className="settings-form">
            {/* Họ và tên */}
            <div className="form-group">
              <label htmlFor="fullName">Họ và tên</label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                className={errors.fullName ? "error" : ""}
              />
              {errors.fullName && (
                <span className="error-text">{errors.fullName}</span>
              )}
            </div>

            {/* Số điện thoại */}
            <div className="form-group">
              <label htmlFor="phoneNumber">Số điện thoại</label>
              <div className="phone-input-wrapper">
                <select
                  name="countryCode"
                  value={formData.countryCode}
                  onChange={handleChange}
                  className="country-code-select"
                >
                  <option value="+84">+84</option>
                  <option value="+1">+1</option>
                  <option value="+44">+44</option>
                  <option value="+86">+86</option>
                </select>
                <input
                  type="text"
                  id="phoneNumber"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  className={errors.phoneNumber ? "error" : ""}
                />
              </div>
              {errors.phoneNumber && (
                <span className="error-text">{errors.phoneNumber}</span>
              )}
            </div>

            {/* Email */}
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                readOnly
                className="readonly"
              />
            </div>

            {/* Ngày sinh */}
            <div className="form-group">
              <label htmlFor="dateOfBirth">Ngày sinh</label>
              <input
                type="date"
                id="dateOfBirth"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleChange}
                className={errors.dateOfBirth ? "error" : ""}
              />
              {errors.dateOfBirth && (
                <span className="error-text">{errors.dateOfBirth}</span>
              )}
            </div>

            {/* Giới tính */}
            <div className="form-group">
              <label>Giới tính</label>
              <div className="gender-options">
                {[
                  { value: "Male", label: "Nam" },
                  { value: "Female", label: "Nữ" },
                  { value: "Other", label: "Khác" },
                ].map((option) => (
                  <label
                    key={option.value}
                    className={`gender-option ${
                      formData.gender === option.value ? "active" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="gender"
                      value={option.value}
                      checked={formData.gender === option.value}
                      onChange={handleChange}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
              {errors.gender && (
                <span className="error-text">{errors.gender}</span>
              )}
            </div>

            {errors.submit && (
              <div className="error-message">{errors.submit}</div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="submit-button"
              disabled={isLoading}
            >
              {isLoading ? "Đang lưu..." : "Lưu"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UserSettingsPage;
