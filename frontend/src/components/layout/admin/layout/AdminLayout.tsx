import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAppSelector, useAppDispatch } from '../../../../hooks/reduxHooks';
import { logout } from '../../../../features/auth/authSlice';
import AdminSidebar from '../sidebar/AdminSidebar';
import AdminHeader from '../header/AdminHeader';
import { AdminProfileProvider } from '../../../../contexts/AdminProfileContext';
import './AdminLayout.scss';

interface AdminLayoutProps {
  children?: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Check if user is admin
  // Backend trả về role: 'admin', 'organizer', 'attendee'
  // Frontend cần check chính xác role từ backend
  const role = (user as any)?.role;
  const isAdmin = role === 'admin'; // Chỉ check 'admin', không convert 'attendee' thành 'user' ở đây

  useEffect(() => {
    console.log('🔐 [AdminLayout] Checking admin access:', {
      hasUser: !!user,
      userRole: role,
      isAdmin,
      userObject: user
    });
    
    if (!user) {
      console.warn('⚠️ [AdminLayout] No user found, redirecting to login');
      navigate('/login');
      return;
    }
    
    if (!isAdmin) {
      console.warn('⚠️ [AdminLayout] User is not admin, redirecting to dashboard. Role:', role);
      navigate('/dashboard');
      return;
    }
    
    console.log('✅ [AdminLayout] Admin access granted');
  }, [user, isAdmin, navigate, role]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  if (!user || !isAdmin) {
    return null;
  }

  return (
    <AdminProfileProvider>
      <div className="admin-layout">
        <AdminSidebar 
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
          currentPath={location.pathname}
        />
        <div className={`admin-main ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
          <AdminHeader
            user={user}
            onLogout={handleLogout}
          />
          <main className="admin-content">
            {children || <Outlet />}
          </main>
        </div>
      </div>
    </AdminProfileProvider>
  );
};

export default AdminLayout;
