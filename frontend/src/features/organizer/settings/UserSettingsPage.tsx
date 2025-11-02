import React, { useState, useRef } from "react";
import { useAppSelector, useAppDispatch } from "../../../hooks/reduxHooks";
import { updateUserProfile } from "../../../features/auth/authSlice";
import Toast from "../../../components/common/Toast/Toast";
import "./UserSettingsPage.scss";

const UserSettingsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    fullName: user?.fullName || user?.name || "",
    phoneNumber: (user as any)?.phoneNumber || "",
    countryCode: (user as any)?.countryCode || "+84",
    email: user?.email || "",
    dateOfBirth: (user as any)?.dateOfBirth || user?.birthday || "",
    gender: user?.gender || "male",
  });

  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user?.avatar || user?.picture || null
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        setErrors((prev) => ({
          ...prev,
          avatar: "Vui lòng chọn file ảnh hợp lệ",
        }));
        return;
      }

      // Validate file size
      if (file.size > 5 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          avatar: "Kích thước file phải nhỏ hơn 5MB",
        }));
        return;
      }

      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.avatar;
        return newErrors;
      });

      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        setErrors((prev) => ({
          ...prev,
          avatar: "Vui lòng chọn file ảnh hợp lệ",
        }));
        return;
      }

      // Validate file size
      if (file.size > 5 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          avatar: "Kích thước file phải nhỏ hơn 5MB",
        }));
        return;
      }

      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.avatar;
        return newErrors;
      });

      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const calculateAge = (dateOfBirth: string): number => {
    if (!dateOfBirth) return 0;
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const validateDateOfBirth = (dateOfBirth: string): string | null => {
    if (!dateOfBirth) {
      return "Ngày tháng năm sinh không được để trống";
    }

    const birthDate = new Date(dateOfBirth);
    const today = new Date();

    // Check if date is valid
    if (isNaN(birthDate.getTime())) {
      return "Ngày sinh không hợp lệ";
    }

    // Check if date is in the future
    if (birthDate > today) {
      return "Ngày sinh không thể là tương lai";
    }

    // Calculate age
    const age = calculateAge(dateOfBirth);

    // Check age range (12-80)
    if (age < 12 || age > 80) {
      return "Vui lòng chọn độ tuổi trong khoảng 12 - 80";
    }

    return null;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    
    // Validate date of birth immediately when changed
    if (name === "dateOfBirth") {
      const error = validateDateOfBirth(value);
      if (error) {
        setErrors((prev) => ({ ...prev, dateOfBirth: error }));
      } else {
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors.dateOfBirth;
          return newErrors;
        });
      }
    } else {
      // Clear error when user starts typing for other fields
      if (errors[name]) {
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[name];
          return newErrors;
        });
      }
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validate full name
    if (!formData.fullName.trim()) {
      newErrors.fullName = "Vui lòng nhập họ tên đầy đủ";
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = "Họ tên phải có ít nhất 2 ký tự";
    }

    // Validate phone number
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = `Vui lòng nhập Số điện thoại (${formData.countryCode})`;
    } else {
      const phoneRegex = /^[0-9]{9,11}$/;
      if (!phoneRegex.test(formData.phoneNumber.replace(/\s/g, ""))) {
        newErrors.phoneNumber = "Số điện thoại không hợp lệ";
      }
    }

    // Validate email
    if (!formData.email.trim()) {
      newErrors.email = "Vui lòng nhập email";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = "Email không hợp lệ";
      }
    }

    // Validate date of birth
    const dateOfBirthError = validateDateOfBirth(formData.dateOfBirth);
    if (dateOfBirthError) {
      newErrors.dateOfBirth = dateOfBirthError;
    }

    // Validate gender
    if (!formData.gender) {
      newErrors.gender = "Vui lòng chọn Giới tính";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowToast(false);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      // Prepare data for submission
      const updateData: any = {
        fullName: formData.fullName.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        countryCode: formData.countryCode,
        email: formData.email.trim(),
        dateOfBirth: formData.dateOfBirth,
        birthday: formData.dateOfBirth, // Also set birthday for compatibility
        gender: formData.gender,
      };

      // Add avatar if uploaded
      if (avatarPreview && avatarPreview.startsWith("data:")) {
        updateData.avatar = avatarPreview;
      } else if (avatarPreview) {
        updateData.avatar = avatarPreview;
      }

      // Dispatch update action
      await dispatch(updateUserProfile(updateData)).unwrap();

      // Show success toast
      setToastMessage("Cập nhật thông tin tài khoản thành công!");
      setShowToast(true);
    } catch (error: any) {
      setErrors({
        submit: error.message || "Có lỗi xảy ra khi cập nhật thông tin. Vui lòng thử lại.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const userInitials = formData.fullName
    ? formData.fullName.charAt(0).toUpperCase()
    : user?.fullName?.charAt(0).toUpperCase() || 
      user?.name?.charAt(0).toUpperCase() || 
      "NA";

  return (
    <div className="user-settings-page">
      {/* Toast Notification */}
      <Toast
        message={toastMessage}
        type="success"
        isVisible={showToast}
        onClose={() => setShowToast(false)}
        duration={3000}
      />

      <h1 className="page-title">Thông tin tài khoản</h1>
      <p className="page-description">
        Cung cấp thông tin chính xác sẽ hỗ trợ bạn trong quá trình mua vé, hoặc khi cần xác thực vé
      </p>

      {/* Error Message */}
      {errors.submit && (
        <div className="error-message">
          {errors.submit}
        </div>
      )}

      <form onSubmit={handleSubmit} className="settings-form">
        {/* Avatar Upload Section */}
        <div className="avatar-upload-section">
          <div
            className="avatar-preview-container"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleAvatarClick}
          >
            {avatarPreview ? (
              <>
                <img
                  src={avatarPreview}
                  alt="Avatar Preview"
                  className="avatar-preview"
                />
                <div className="avatar-camera-overlay">
                  <span className="camera-icon">📷</span>
                </div>
              </>
            ) : (
              <div className="avatar-placeholder">
                {userInitials}
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: "none" }}
          />
        </div>

        {/* Full Name */}
        <div className="form-group">
          <label htmlFor="fullName">Họ và tên</label>
          <input
            type="text"
            id="fullName"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            placeholder="Nhập ở đây"
            className={errors.fullName ? "error" : ""}
          />
          {errors.fullName && (
            <span className="error-text">{errors.fullName}</span>
          )}
        </div>

        {/* Phone Number */}
        <div className="form-group">
          <label htmlFor="phoneNumber">Số điện thoại</label>
          <div className="phone-input-group">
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
              placeholder="Nhập ở đây"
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
          <div className="email-input-wrapper">
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={`email-input ${errors.email ? "error" : ""}`}
              placeholder="Nhập email của bạn"
            />
            
            {errors.email && (
              <span className="error-icon">!</span>
            )}
          </div>
          {errors.email && (
            <span className="error-text">{errors.email}</span>
          )}
        </div>

        {/* Date of Birth */}
        <div className="form-group">
          <label htmlFor="dateOfBirth">Ngày tháng năm sinh</label>
          <div className="date-input-wrapper">
            <input
              type="date"
              id="dateOfBirth"
              name="dateOfBirth"
              value={formData.dateOfBirth}
              onChange={handleChange}
              className={errors.dateOfBirth ? "error" : ""}
            />
            {errors.dateOfBirth && (
              <span className="error-icon">!</span>
            )}
          </div>
          {errors.dateOfBirth && (
            <span className="error-text">{errors.dateOfBirth}</span>
          )}
        </div>

        {/* Gender */}
        <div className="form-group gender-group">
          <label>Giới tính</label>
          <div className="gender-options">
            <label className="gender-option">
              <input
                type="radio"
                name="gender"
                value="male"
                checked={formData.gender === "male"}
                onChange={handleChange}
              />
              <span>Nam</span>
            </label>
            <label className="gender-option">
              <input
                type="radio"
                name="gender"
                value="female"
                checked={formData.gender === "female"}
                onChange={handleChange}
              />
              <span>Nữ</span>
            </label>
            <label className="gender-option">
              <input
                type="radio"
                name="gender"
                value="other"
                checked={formData.gender === "other"}
                onChange={handleChange}
              />
              <span>Khác</span>
            </label>
          </div>
          {errors.gender && (
            <span className="error-text">{errors.gender}</span>
          )}
        </div>

        {/* Submit Button */}
        <button 
          type="submit" 
          className="submit-button"
          disabled={isLoading}
        >
          {isLoading ? "Đang cập nhật..." : "Hoàn thành"}
        </button>
      </form>
    </div>
  );
};

export default UserSettingsPage;

