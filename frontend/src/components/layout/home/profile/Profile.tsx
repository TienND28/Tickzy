import React, { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "../../../../hooks/reduxHooks";
import { updateUserProfile } from "../../../../features/auth/authSlice";
import "./profile.scss";

const Profile: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);

  const [formData, setFormData] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    password: "",
    avatar: user?.avatar || "",
    birthday: user?.birthday || "",
    gender: user?.gender || "", 
  });

  const [preview, setPreview] = useState<string | null>(user?.avatar || null);
  const [message, setMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.fullName || "",
        email: user.email || "",
        password: "",
        avatar: user.avatar || "",
        birthday: user.birthday || "",
        gender: user.gender || "",

      });
      setPreview(user.avatar || null);
    }
  }, [user]);

  const handleChange = (
  e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
        setFormData((prev) => ({ ...prev, avatar: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Nếu không chọn đổi mật khẩu thì bỏ field password
      const dataToSubmit: Partial<typeof formData> = { ...formData };

      if (!showPassword || !formData.password) {
        delete dataToSubmit.password; // ✅ hợp lệ vì là Partial<>
      }

    dispatch(updateUserProfile(dataToSubmit));
    setMessage("✅ Cập nhật thông tin thành công!");
    setTimeout(() => setMessage(null), 3000);
  };

  return (
    <div className="profile-wrapper">
      <div className="profile-card">
        <h2 className="profile-title">👤 Thông tin tài khoản</h2>

        <form onSubmit={handleSubmit} className="profile-form">
          <div className="avatar-section">
            <label htmlFor="avatar-upload" className="avatar-upload-label">
              <img
                src={
                  preview ||
                  "https://cdn-icons-png.flaticon.com/512/847/847969.png"
                }
                alt="Avatar"
                className="avatar-image"
              />
              <div className="avatar-overlay">Thay ảnh</div>
            </label>
            <input
              type="file"
              id="avatar-upload"
              accept="image/*"
              onChange={handleAvatarChange}
            />
          </div>

          <div className="form-group">
            <label>Họ và tên</label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              readOnly
              className="readonly"
            />
          </div>

          {/* Toggle đổi mật khẩu */}
          <div className="form-group password-toggle">
            <label>Đổi mật khẩu</label>
            <div
              className="toggle-link"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? "❌ Hủy đổi mật khẩu" : "🔒 Nhấn để đổi mật khẩu"}
            </div>
          </div>

          {showPassword && (
            <div className="form-group fade-in">
              <label>Mật khẩu mới</label>
              <input
                type="password"
                name="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
              />
            </div>
          )}

          <div className="form-group">
            <label>Ngày tháng năm sinh</label>
            <input
              type="date"
              name="birthday"
              value={formData.birthday}
              onChange={handleChange}
            />
          </div>

          {/* 🆕 Giới tính */}
          <label className="gender-label">Giới tính</label>
          <div className="gender-options">
            <label className="gender-option">
              <input
                type="radio"
                name="gender"
                value="male"
                checked={formData.gender === "male"}
                onChange={handleChange}
              />
              <span className="custom-radio"></span>
              Nam
            </label>

            <label className="gender-option">
              <input
                type="radio"
                name="gender"
                value="female"
                checked={formData.gender === "female"}
                onChange={handleChange}
              />
              <span className="custom-radio"></span>
              Nữ
            </label>

            <label className="gender-option">
              <input
                type="radio"
                name="gender"
                value="other"
                checked={formData.gender === "other"}
                onChange={handleChange}
              />
              <span className="custom-radio"></span>
              Khác
            </label>
          </div>

          <button type="submit" className="btn-save">
            💾 Lưu thay đổi
          </button>

          {message && <p className="success-message">{message}</p>}
        </form>
      </div>
    </div>
  );
};

export default Profile;
