import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../hooks/reduxHooks";
import { logout } from "../../../features/auth/authSlice";
import {
  LayoutDashboard,
  Calendar,
  Ticket,
  Settings,
  LogOut,
  PlusCircle,
} from "lucide-react";
import "./Sidebar.scss";

const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const menuItems = [
    { label: "Tổng quan", icon: <LayoutDashboard size={24} />, path: "/dashboard" },
    { label: "Cài đặt tài khoản", icon: <Settings size={24} />, path: "/dashboard/settings" },
    { label: "Vé của tôi", icon: <Ticket size={24} />, path: "/dashboard/tickets" },
    { label: "Sự kiện của tôi", icon: <Calendar size={24} />, path: "/dashboard/events" },
  ];

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
  };

  const userName = user?.fullName || user?.name || "User";
  const userAvatar = user?.avatar || user?.picture;
  const userInitials = userName.charAt(0).toUpperCase();

  return (
    <aside className="sidebar">
      
      <div className="sidebar-user-profile">
        <div className="user-avatar-container">
          {userAvatar ? (
            <img
              src={userAvatar}
              alt={userName}
              className="user-avatar-image"
              onError={(e) => {
                const img = e.currentTarget;
                const fallback = img.nextElementSibling as HTMLElement;
                if (img && fallback) {
                  img.style.display = "none";
                  fallback.style.display = "flex";
                }
              }}
            />
          ) : null}
          <div className="user-avatar-placeholder" style={{ display: userAvatar ? "none" : "flex" }}>
            {userInitials}
          </div>
        </div>
        <div className="user-info">
          <p className="user-info-label">Tài khoản của</p>
          <p className="user-name">{userName}</p>
        </div>
      </div>

      {/* Menu Items */}
      <nav className="sidebar-menu">
        {menuItems.map((item) => {
          const isActive = item.path === "/dashboard" 
            ? location.pathname === "/dashboard" 
            : location.pathname === item.path || location.pathname.startsWith(item.path + "/");
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`menu-item ${isActive ? "active" : ""}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
        
        {/* Tạo sự kiện button */}
        <Link
          to="/dashboard/events/create"
          className="menu-item create-event-menu-item"
        >
          <PlusCircle size={24} />
          <span>Tạo sự kiện</span>
        </Link>
      </nav>

      {/* Logout Button */}
      <div className="sidebar-footer">
        <button className="logout-btn" onClick={handleLogout}>
          <LogOut size={22} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;

