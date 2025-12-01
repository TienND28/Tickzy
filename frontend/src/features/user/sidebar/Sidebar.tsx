import React, { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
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
  PlusCircle,
  Star,
  Home,
  MessageSquare,
} from "lucide-react";
import "./Sidebar.scss";

const Sidebar: React.FC = () => {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { isUser, isOrganizer } = useRole();
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Filter menu items based on role
  const menuItems = useMemo(() => {
    const allMenuItems = [
      // 1. Trang chủ: Hiện cho tất cả mọi người (nằm trên cùng)
      { label: "Trang chủ", icon: <Home size={24} />, path: "/" },

      // 2. Tổng quan: Chỉ cho Organizer
      { label: "Tổng quan", icon: <LayoutDashboard size={24} />, path: "/dashboard", hideForUser: true },

      // Các mục chung
      { label: "Cài đặt tài khoản", icon: <Settings size={24} />, path: "/dashboard/settings" },
      { label: "Vé của tôi", icon: <Ticket size={24} />, path: "/dashboard/tickets" },
      
      // 3. Đánh giá sự kiện: Chỉ User thường thấy (Organizer bị ẩn)
      { 
        label: "Đánh giá sự kiện", 
        icon: <Star size={24} />, 
        path: "/dashboard/review",
        hideForOrganizer: true 
      },
      
      // 4. Sự kiện của tôi: Chỉ cho Organizer
      { label: "Sự kiện của tôi", icon: <Calendar size={24} />, path: "/dashboard/events", hideForUser: true },
      
      // 5. Phản hồi: Chỉ cho Organizer
      { 
        label: "Phản hồi", 
        icon: <MessageSquare size={24} />, 
        path: "/dashboard/feedback", 
        hideForUser: true 
      },
    ];

    return allMenuItems.filter(item => {
      // Logic 1: Ẩn menu đối với Organizer (ví dụ: Đánh giá sự kiện)
      if ((item as any).hideForOrganizer) {
        if (isOrganizer) return false;
        return true;
      }

      // Logic 2: Ẩn các mục quản lý đối với User thường (ví dụ: Tổng quan, Phản hồi)
      if (item.hideForUser) {
        if (isUser) return false;
        return true;
      }
      
      // Mặc định: Hiển thị (bao gồm Trang chủ)
      return true;
    });
  }, [isUser, isOrganizer, user]);

  const handleLogout = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.nativeEvent.stopImmediatePropagation();
    
    const performLogout = () => {
      const keysToRemove = [
        'auth_token', 'auth_user', 'google_login_pending_token',
        'google_login_pending_user', 'google_login_pending_time',
        'google_login_popup_active', 'google_login_popup_timestamp'
      ];
      
      keysToRemove.forEach(key => localStorage.removeItem(key));
      sessionStorage.removeItem('pending_google_email');
      dispatch(logout());
      
      try {
        sessionStorage.setItem('is_logging_out', 'true');
      } catch (err) {}
      
      window.location.replace("/");
    };
    
    performLogout();
  };

  const userName = user?.fullName || user?.name || "User";
  const userAvatar = user?.avatar || user?.picture;
  const userInitials = userName.charAt(0).toUpperCase();

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  return (
    // Class no-header được thêm vào để đảm bảo sidebar hiển thị đúng trong dashboard layout
    <aside className={`sidebar ${isCollapsed ? "collapsed" : ""} no-header`}>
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
          const isCreateEventPage = location.pathname === "/dashboard/events/create";
          
          if (item.path === "/dashboard") {
            isActive = location.pathname === "/dashboard" && !isCreateEventPage;
          } else if (item.path === "/dashboard/events") {
            isActive = (location.pathname === item.path || 
                      (location.pathname.startsWith(item.path + "/") && 
                       !location.pathname.startsWith(item.path + "/create"))) && !isCreateEventPage;
          } else {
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
          type="button"
          className="menu-item logout-btn" 
          onClick={handleLogout}
          onMouseDown={(e) => e.preventDefault()}
          title={isCollapsed ? "Đăng xuất" : ""}
          style={{ cursor: 'pointer' }}
        >
          <LogOut size={24} />
          {!isCollapsed && <span>Đăng xuất</span>}
        </button>
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-toggle" onClick={toggleSidebar}>
          {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;