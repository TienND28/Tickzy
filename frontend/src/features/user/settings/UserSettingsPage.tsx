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
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // --- Avatar Handlers ---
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

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => e.preventDefault();
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  // --- Form Handlers ---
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

  const calculateAge = (dob: string) => {
    if (!dob) return 0;
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const validateDateOfBirth = (dob: string): string | null => {
    if (!dob) return "Ngày sinh không được để trống";
    const birth = new Date(dob);
    if (isNaN(birth.getTime())) return "Ngày sinh không hợp lệ";
    if (birth > new Date()) return "Ngày sinh không thể là tương lai";
    const age = calculateAge(dob);
    if (age < 12 || age > 80) return "Vui lòng chọn tuổi 12-80";
    return null;
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.fullName.trim()) newErrors.fullName = "Họ tên không được trống";
    if (!formData.email.trim()) newErrors.email = "Email không được trống";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      newErrors.email = "Email không hợp lệ";
    if (!formData.phoneNumber.trim()) newErrors.phoneNumber = "SĐT không được trống";
    else if (!/^[0-9]{9,11}$/.test(formData.phoneNumber.replace(/\s/g, "")))
      newErrors.phoneNumber = "SĐT không hợp lệ";
    const dobErr = validateDateOfBirth(formData.dateOfBirth);
    if (dobErr) newErrors.dateOfBirth = dobErr;
    if (!formData.gender) newErrors.gender = "Vui lòng chọn giới tính";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsLoading(true);
    try {
      const data: any = { ...formData, avatar: avatarPreview };
      await dispatch(updateUserProfile(data)).unwrap();
      setToastMessage("Cập nhật thông tin thành công!");
      setShowToast(true);
    } catch (err: any) {
      setErrors({ submit: err.message || "Có lỗi, thử lại." });
    } finally {
      setIsLoading(false);
    }
  };

  const userInitials = formData.fullName
    ? formData.fullName.charAt(0).toUpperCase()
    : "NA";

  return (
    <div className="user-settings-page">
      <Toast
        message={toastMessage}
        type="success"
        isVisible={showToast}
        onClose={() => setShowToast(false)}
        duration={3000}
      />

      {/* Header Card */}
      <div className="header-card">
        <div
          className="avatar-container"
          onClick={handleAvatarClick}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          {avatarPreview ? (
            <img src={avatarPreview} alt="avatar" />
          ) : (
            <div className="avatar-placeholder">{userInitials}</div>
          )}
          <div className="camera-overlay">📷</div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: "none" }}
          />
        </div>
        <div className="user-info">
          <div className="name">{formData.fullName}</div>
          <div className="role">Organizer</div>
          <div className="badge">Pro Member</div>
        </div>
      </div>

      {/* Form Section */}
      <form onSubmit={handleSubmit} className="form-section">
        <div className="form-group">
          <label htmlFor="fullName">Họ và tên</label>
          <input
            type="text"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            className={errors.fullName ? "error" : ""}
          />
          {errors.fullName && <span className="error-text">{errors.fullName}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="phoneNumber">Số điện thoại</label>
          <div className="phone-input-group">
            <select
              name="countryCode"
              value={formData.countryCode}
              onChange={handleChange}
            >
              <option value="+84">+84</option>
              <option value="+1">+1</option>
              <option value="+44">+44</option>
              <option value="+86">+86</option>
            </select>
            <input
              type="text"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              className={errors.phoneNumber ? "error" : ""}
            />
          </div>
          {errors.phoneNumber && <span className="error-text">{errors.phoneNumber}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className={errors.email ? "error" : ""}
          />
          {errors.email && <span className="error-text">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="dateOfBirth">Ngày sinh</label>
          <input
            type="date"
            name="dateOfBirth"
            value={formData.dateOfBirth}
            onChange={handleChange}
            className={errors.dateOfBirth ? "error" : ""}
          />
          {errors.dateOfBirth && <span className="error-text">{errors.dateOfBirth}</span>}
        </div>

        <div className="form-group gender-group">
          <label>Giới tính</label>
          <div className="gender-options">
            {["male", "female", "other"].map((g) => (
              <label key={g} className="gender-option">
                <input
                  type="radio"
                  name="gender"
                  value={g}
                  checked={formData.gender === g}
                  onChange={handleChange}
                />
                <span>{g === "male" ? "Nam" : g === "female" ? "Nữ" : "Khác"}</span>
              </label>
            ))}
          </div>
          {errors.gender && <span className="error-text">{errors.gender}</span>}
        </div>

        {errors.submit && <div className="error-message">{errors.submit}</div>}

        <button type="submit" className="submit-button" disabled={isLoading}>
          {isLoading ? "Đang cập nhật..." : "Hoàn thành"}
        </button>
      </form>
    </div>
  );
};

export default UserSettingsPage;
