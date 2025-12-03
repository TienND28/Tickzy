import React, { useState, useRef, useEffect } from "react";
import { Settings, Camera } from "lucide-react";
import { useAppSelector, useAppDispatch } from "../../../hooks/reduxHooks";
import { setCredentials } from "../../../features/auth/authSlice";
import { getUserProfile, updateUserProfile, uploadProfileImage } from "../../../services/userService";
import Toast from "../../../components/common/toast/Toast";
import { normalizeRole } from "../../../utils/roleUtils";
import "./UserSettingsPage.scss";

const UserSettingsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profileData, setProfileData] = useState<any>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  
  const userName = profileData?.name || user?.fullName || user?.name || "User";
  const userInitials = userName.charAt(0).toUpperCase();
  
  // Get role from user data and normalize it
  const userRole = user?.role || profileData?.role;
  const normalizedRole = normalizeRole(userRole);
  const roleDisplayName = normalizedRole === 'attendee' ? 'Attendee' : normalizedRole === 'organizer' ? 'Organizer' : 'Admin';

  const [formData, setFormData] = useState({
    fullName: "",
    phoneNumber: "",
    countryCode: "+84",
    email: "",
    dateOfBirth: "",
    gender: "Male",
  });

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Fetch profile data from API when component mounts
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoadingProfile(true);
        const profile = await getUserProfile();
        setProfileData(profile);
        
        // Format birthday for date input (YYYY-MM-DD)
        let formattedBirthday = "";
        const profileAny = profile as any;
        if (profileAny.birthday || profileAny.dateOfBirth) {
          const birthday = profileAny.birthday || profileAny.dateOfBirth;
          if (birthday) {
            const date = new Date(birthday);
            if (!isNaN(date.getTime())) {
              formattedBirthday = date.toISOString().split('T')[0];
            }
          }
        }
        
        // Extract phone number and country code
        // Backend may store phone with or without country code
        const phone = profile.phone || "";
        let phoneNumber = phone;
        let countryCode = "+84";
        
        if (phone) {
          // If phone starts with +, extract country code
          if (phone.startsWith("+")) {
            const match = phone.match(/^(\+\d{1,3})(.*)$/);
            if (match) {
              countryCode = match[1];
              phoneNumber = match[2].trim();
            }
          } else {
            // Phone is just numbers, use default country code
            phoneNumber = phone.trim();
          }
        }
        
        setFormData({
          fullName: profile.name || "",
          phoneNumber: phoneNumber,
          countryCode: countryCode,
          email: profile.email || "",
          dateOfBirth: formattedBirthday,
          gender: profileAny.gender || "Male",
        });
        
        setAvatarPreview(profileAny.avatar || profileAny.profileImage || null);
      } catch (error: any) {
        console.error("Error fetching profile:", error);
        setErrors({ submit: error.message || "Không thể tải thông tin profile" });
      } finally {
        setIsLoadingProfile(false);
      }
    };

    fetchProfile();
  }, []);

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
    setErrors({});
    
    try {
      // Validate phone number format (9-11 digits only, no country code)
      if (formData.phoneNumber && !/^[0-9]{9,11}$/.test(formData.phoneNumber)) {
        setErrors({ phoneNumber: "Số điện thoại phải có 9-11 chữ số" });
        setIsLoading(false);
        return;
      }
      
      // Prepare update data
      // Backend validation requires phone to be 9-11 digits only (no country code)
      const updateData: any = {
        name: formData.fullName,
        gender: formData.gender,
      };
      
      // Only add phone if it's provided and valid
      if (formData.phoneNumber && formData.phoneNumber.trim()) {
        updateData.phone = formData.phoneNumber.trim();
      }
      
      // Add birthday if provided (format: YYYY-MM-DD)
      if (formData.dateOfBirth) {
        updateData.birthday = formData.dateOfBirth;
      }
      
      // Handle avatar upload if there's a new file
      if (avatarFile) {
        try {
          // Upload avatar via FormData
          const avatarUrl = await uploadProfileImage(avatarFile);
          updateData.avatar = avatarUrl;
        } catch (avatarError: any) {
          console.error("Avatar upload error:", avatarError);
          // If avatar upload fails, try to continue with other updates
          // But show warning
          setErrors({ avatar: "Không thể upload ảnh đại diện, nhưng sẽ cập nhật thông tin khác" });
        }
      }
      // Note: If no new avatar file, don't send avatar in updateData
      // Backend will keep the existing avatar
      
      // Call API to update profile
      const updatedProfile = await updateUserProfile(updateData);
      
      // Update local state
      setProfileData(updatedProfile);
      
      // Update Redux store with new user data
      const updatedProfileAny = updatedProfile as any;
      const updatedUser = {
        ...user,
        name: updatedProfile.name,
        fullName: updatedProfile.name,
        phone: updatedProfile.phone,
        avatar: updatedProfileAny.avatar || updatedProfileAny.profileImage,
        gender: updatedProfileAny.gender,
        birthday: updatedProfileAny.birthday || updatedProfileAny.dateOfBirth,
        role: updatedProfileAny.role || user?.role,
      };
      
      dispatch(setCredentials({ 
        token: localStorage.getItem("auth_token") || "", 
        user: updatedUser 
      }));
      
      setToastMessage("Cập nhật thông tin thành công!");
      setShowToast(true);
      
      // Clear avatar file after successful upload
      setAvatarFile(null);
    } catch (err: any) {
      console.error("Update profile error:", err);
      
      // Extract error message from API response
      let errorMessage = "Có lỗi xảy ra, vui lòng thử lại.";
      if (err.response?.data?.details) {
        // Backend validation errors
        const details = err.response.data.details;
        if (Array.isArray(details) && details.length > 0) {
          errorMessage = details[0].message || details[0] || errorMessage;
        } else if (typeof details === 'string') {
          errorMessage = details;
        } else if (details.message) {
          errorMessage = details.message;
        }
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setErrors({ submit: errorMessage });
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
      {isLoadingProfile ? (
        <div className="settings-loading">
          <p>Đang tải thông tin...</p>
        </div>
      ) : (
        <div className="settings-main-content">
          {/* Profile Card */}
          <div className="profile-card">
          <div className="profile-avatar-section">
            <div className={`avatar-wrapper ${normalizedRole === 'organizer' ? 'organizer-avatar' : ''}`}>
              {normalizedRole === 'organizer' ? (
                <div className="gradient-border-wrapper">
                  {/* Ánh sáng chạy xung quanh */}
                  <div className="light-ring"></div>
                  {avatarPreview ? (
                    <img src={avatarPreview} alt={userName} className="avatar-image" />
                  ) : (
                    <div className="avatar-placeholder">{userInitials}</div>
                  )}
                </div>
              ) : (
                <>
                  {avatarPreview ? (
                    <img src={avatarPreview} alt={userName} className="avatar-image" />
                  ) : (
                    <div className="avatar-placeholder">{userInitials}</div>
                  )}
                </>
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
            <div className="profile-role">{roleDisplayName}</div>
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
      )}
    </div>
  );
};

export default UserSettingsPage;
