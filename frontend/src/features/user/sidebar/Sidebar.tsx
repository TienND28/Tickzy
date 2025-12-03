import React, { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../hooks/reduxHooks";
import { logout } from "../../../features/auth/authSlice";
import { useRole } from "../../../hooks/useRole";
import { normalizeRole } from "../../../utils/roleUtils";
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
} from "lucide-react";
import "./Sidebar.scss";

const Sidebar: React.FC = () => {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { isUser, isOrganizer } = useRole();
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Filter menu items based on role - hide "Sự kiện của tôi" and "Tổng quan" for User role, show for Organizer
  // Hide "Đánh giá sự kiện" and "Vé của tôi" for Organizer role
  const menuItems = useMemo(() => {
    const allMenuItems = [
      { label: "Trang chủ", icon: <Home size={24} />, path: "/", showForUser: true },
      { label: "Tổng quan", icon: <LayoutDashboard size={24} />, path: "/dashboard", hideForUser: true },
      { label: "Cài đặt tài khoản", icon: <Settings size={24} />, path: "/dashboard/settings" },
      { label: "Vé của tôi", icon: <Ticket size={24} />, path: "/dashboard/tickets", hideForOrganizer: true },
      { label: "Đánh giá sự kiện", icon: <Star size={24} />, path: "/dashboard/review", hideForOrganizer: true },
      { label: "Sự kiện của tôi", icon: <Calendar size={24} />, path: "/dashboard/events", hideForUser: true },
    ];

    const userRole = (user as any)?.role;
    // Frontend và backend đều dùng 'attendee', không cần normalize
    const normalizedRole = userRole;
    
    console.log('🔍 [Sidebar] Role check:', { 
      isUser, 
      isOrganizer, 
      rawRole: userRole,
      normalizedRole,
      shouldHideEvents: isUser
    });
    
    return allMenuItems.filter(item => {
      // ✅ FIXED: Ẩn "Đánh giá sự kiện" và "Vé của tôi" cho Organizer
      if (item.hideForOrganizer && isOrganizer) {
        console.log(`🚫 [Sidebar] Hiding "${item.label}" for Organizer role`);
        return false;
      }
      
      // QUAN TRỌNG: Ẩn "Sự kiện của tôi" CHỈ cho User role
      // Organizer PHẢI thấy "Sự kiện của tôi"
      if (item.hideForUser) {
        // Chỉ ẩn nếu là User role (không phải Organizer)
        if (isUser) {
          console.log('🚫 [Sidebar] Hiding "Sự kiện của tôi" for User role');
          return false;
        }
        // Organizer và Admin thấy "Sự kiện của tôi"
        console.log('✅ [Sidebar] Showing "Sự kiện của tôi" for Organizer/Admin');
        return true;
      }
      
      // Hiển thị "Trang chủ" cho cả User và Organizer
      if (item.showForUser) {
        if (isUser || isOrganizer) {
          console.log('✅ [Sidebar] Showing "Trang chủ" for User/Organizer role');
          return true;
        }
        console.log('🚫 [Sidebar] Hiding "Trang chủ" for Admin');
        return false;
      }
      
      // Các menu items khác hiển thị cho tất cả
      return true;
    });
  }, [isUser, isOrganizer, user]);

  const handleLogout = (e: React.MouseEvent<HTMLButtonElement>) => {
    // QUAN TRỌNG: Prevent default và stop propagation NGAY LẬP TỨC
    e.preventDefault();
    e.stopPropagation();
    e.nativeEvent.stopImmediatePropagation();
    
    console.log('🚪 [Sidebar] Logging out...', {
      role: user?.role,
      isOrganizer,
      isUser,
      timestamp: new Date().toISOString()
    });
    
    // QUAN TRỌNG: Tạo một function logout độc lập, không phụ thuộc vào React
    const performLogout = () => {
      console.log('🔄 [Sidebar] Performing logout cleanup...');
      
      // Xóa tất cả localStorage liên quan đến auth
      const keysToRemove = [
        'auth_token',
        'auth_user',
        'google_login_pending_token',
        'google_login_pending_user',
        'google_login_pending_time',
        'google_login_popup_active',
        'google_login_popup_timestamp'
      ];
      
      keysToRemove.forEach(key => {
        try {
          localStorage.removeItem(key);
          console.log(`✅ [Sidebar] Removed localStorage: ${key}`);
        } catch (err) {
          console.error(`❌ [Sidebar] Error removing ${key}:`, err);
        }
      });
      
      // Xóa sessionStorage
      try {
        sessionStorage.removeItem('pending_google_email');
        console.log('✅ [Sidebar] Removed sessionStorage: pending_google_email');
      } catch (err) {
        console.error('❌ [Sidebar] Error removing sessionStorage:', err);
      }
      
      // Clear Redux state (dispatch logout)
      try {
        dispatch(logout());
        console.log('✅ [Sidebar] Dispatched logout action');
      } catch (err) {
        console.error('❌ [Sidebar] Error dispatching logout:', err);
      }
      
      // QUAN TRỌNG: Dùng window.location.replace để redirect
      // Không dùng setTimeout vì có thể bị chặn bởi logic khác
      console.log('🔄 [Sidebar] Redirecting to homepage...');
      
      // Đặt một flag trong sessionStorage để báo cho App.tsx biết đang logout
      // Để App.tsx không refresh profile trong quá trình logout
      try {
        sessionStorage.setItem('is_logging_out', 'true');
      } catch (err) {
        // Ignore
      }
      
      // Dùng window.location.replace ngay lập tức
      // Không dùng setTimeout để tránh bị chặn
      window.location.replace("/");
    };
    
    // Gọi performLogout ngay lập tức
    performLogout();
  };

  const userName = user?.fullName || user?.name || "User";
  const userAvatar = user?.avatar || user?.picture;
  const userInitials = userName.charAt(0).toUpperCase();
  
  // Get role for avatar styling
  const userRole = user?.role;
  const normalizedRole = normalizeRole(userRole);

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  return (
    <aside className={`sidebar ${isCollapsed ? "collapsed" : ""} ${isUser ? "no-header" : ""}`}>
      {/* User Profile Section */}
      <div className="sidebar-user-profile">
        <div className={`user-avatar-container ${normalizedRole === 'organizer' ? 'organizer-avatar' : ''}`}>
          {normalizedRole === 'organizer' ? (
            <div className="gradient-border-wrapper">
              {/* Ánh sáng chạy xung quanh */}
              <div className="light-ring"></div>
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
          ) : (
            <>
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
            </>
          )}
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
          type="button"
          className="menu-item logout-btn" 
          onClick={handleLogout}
          onMouseDown={(e) => {
            // Prevent default ngay cả khi mousedown
            e.preventDefault();
          }}
          title={isCollapsed ? "Đăng xuất" : ""}
          style={{ cursor: 'pointer' }}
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

