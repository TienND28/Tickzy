import React from "react";
import { useNavigate } from "react-router-dom";
import "./OrganizerPageheader.scss"

interface OrganizerPageHeaderProps {
  title: string; // ✅ Thêm props title
}

const OrganizerPageHeader: React.FC<OrganizerPageHeaderProps> = ({ title }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
    navigate("/login");
  };

  const user = JSON.parse(localStorage.getItem("auth_user") || "{}");

  return (
    <header className="organizer-header">
      <div className="header-left">
        {/* ✅ Dùng props title ở đây */}
        <h2 className="header-title">{title}</h2>
      </div>

      <div className="header-right">
        <div className="header-user">
          <img
            src={user?.avatar || "/images/default-avatar.png"}
            alt="avatar"
            className="header-avatar"
          />
          <div className="header-info">
            <span className="username">{user?.fullName || "Organizer"}</span>
            <span className="role">
              {user?.role === "organizer" ? "Người tổ chức" : "Tài khoản"}
            </span>
          </div>
        </div>

        <button className="logout-btn" onClick={handleLogout}>
          Đăng xuất
        </button>
      </div>
    </header>
  );
};

export default OrganizerPageHeader;
