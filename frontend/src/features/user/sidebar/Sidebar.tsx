import React, { useState, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../hooks/reduxHooks";
import { logout } from "../../../features/auth/authSlice";
import { useRole } from "../../../hooks/useRole";
import {
  LayoutDashboard,
  Calendar,
  Ticket,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Star,
  MessageCircle,
} from "lucide-react";
import "./Sidebar.scss";

const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { isUser, isOrganizer } = useRole();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const allMenuItems = [
    { label: "Tổng quan", icon: <LayoutDashboard size={24} />, path: "/dashboard" },
    { label: "Cài đặt tài khoản", icon: <Settings size={24} />, path: "/dashboard/settings" },
    { label: "Vé của tôi", icon: <Ticket size={24} />, path: "/dashboard/tickets" },
    { label: "Sự kiện của tôi", icon: <Calendar size={24} />, path: "/dashboard/events", hideForUser: true },
    { label: "Đánh Giá", icon: <Star size={24} />, path: "/dashboard/review" },
    { label: "Liên Lạc Với Admin", icon: <MessageCircle size={24} />, path: "/dashboard/contact-admin" },
  ];

  // Filter menu items based on role - hide "Sự kiện của tôi" for User role, show for Organizer
  const menuItems = useMemo(() => {
    return allMenuItems.filter(item => {
      // Ẩn "Sự kiện của tôi" cho User role
      if (isUser && item.hideForUser) {
        return false;
      }
      // Hiển thị cho Organizer và Admin (nếu họ ở /dashboard thay vì /admin)
      return true;
    });
  }, [isUser, isOrganizer]);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
  };

  const userName = user?.fullName || user?.name || "User";
  const userAvatar = user?.avatar || user?.picture;
  const userInitials = userName.charAt(0).toUpperCase();

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  return (
    <aside className={`sidebar ${isCollapsed ? "collapsed" : ""}`}>
      {/* User Profile Section */}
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
        {!isCollapsed && (
          <div className="user-info">
            <p className="user-info-label">Tài khoản của</p>
            <p className="user-name">{userName}</p>
          </div>
        )}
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
              title={isCollapsed ? item.label : ""}
            >
              {item.icon}
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
        
        {/* Logout Button - moved here */}
        <button 
          className="menu-item logout-btn" 
          onClick={handleLogout}
          title={isCollapsed ? "Đăng xuất" : ""}
        >
          <LogOut size={24} />
          {!isCollapsed && <span>Đăng xuất</span>}
        </button>
      </nav>

      {/* Toggle Button - moved to footer */}
      <div className="sidebar-footer">
        <button className="sidebar-toggle" onClick={toggleSidebar}>
          {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;

