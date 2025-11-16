import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../hooks/reduxHooks";
import { logout } from "../../../features/auth/authSlice";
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
  PlusCircle,
} from "lucide-react";
import "./Sidebar.scss";

const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const menuItems = [
    { label: "Tổng quan", icon: <LayoutDashboard size={24} />, path: "/dashboard" },
    { label: "Cài đặt tài khoản", icon: <Settings size={24} />, path: "/dashboard/settings" },
    { label: "Vé của tôi", icon: <Ticket size={24} />, path: "/dashboard/tickets" },
    { label: "Sự kiện của tôi", icon: <Calendar size={24} />, path: "/dashboard/events" },
    { label: "Đánh Giá", icon: <Star size={24} />, path: "/dashboard/review" },
    { label: "Liên Lạc Với Admin", icon: <MessageCircle size={24} />, path: "/dashboard/contact-admin" },
  ];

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
          let isActive = false;
          
          // Kiểm tra xem có đang ở trang tạo sự kiện không
          const isCreateEventPage = location.pathname === "/dashboard/events/create";
          
          if (item.path === "/dashboard") {
            // Chỉ active khi đúng path và không phải trang tạo sự kiện
            isActive = location.pathname === "/dashboard" && !isCreateEventPage;
          } else if (item.path === "/dashboard/events") {
            // Loại trừ trang tạo sự kiện khỏi active state
            isActive = (location.pathname === item.path || 
                      (location.pathname.startsWith(item.path + "/") && 
                       !location.pathname.startsWith(item.path + "/create"))) && !isCreateEventPage;
          } else {
            // Các menu item khác chỉ active khi đúng path và không phải trang tạo sự kiện
            isActive = (location.pathname === item.path || location.pathname.startsWith(item.path + "/")) && !isCreateEventPage;
          }
          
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
        
        {/* Tạo sự kiện button - chỉ active khi ở trang tạo sự kiện */}
        <Link
          to="/dashboard/events/create"
          className={`menu-item create-event-menu-item ${location.pathname === "/dashboard/events/create" ? "active" : ""}`}
        >
          <PlusCircle size={24} />
          {!isCollapsed && <span>Tạo sự kiện</span>}
        </Link>
        
        {/* Logout Button */}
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

