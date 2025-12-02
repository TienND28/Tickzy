import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '../hooks/reduxHooks';
import { useRole } from '../hooks/useRole';

/**
 * Component để tự động redirect user đến đúng trang dựa trên role
 * Chỉ redirect khi user đã đăng nhập và đang ở trang không phù hợp với role
 */
const RoleBasedRedirect: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector(state => state.auth.user);
  const { isAdmin, isOrganizer, isUser, isLoggedIn } = useRole();

  useEffect(() => {
    // Chỉ redirect nếu user đã đăng nhập
    if (!isLoggedIn || !user) {
      return;
    }

    const currentPath = location.pathname;
    const userRole = (user as any)?.role;
    const normalizedRole = userRole; // Không cần normalize nữa, frontend và backend đều dùng 'attendee'

    console.log('🔍 [RoleBasedRedirect] Checking redirect:', {
      currentPath,
      isAdmin,
      isOrganizer,
      isUser,
      userRole,
      normalizedRole
    });

    // Không redirect checkout page
    if (currentPath.startsWith('/checkout')) {
      console.log('✅ [RoleBasedRedirect] Checkout page - no redirect');
      return;
    }

    // Cho phép User và Organizer truy cập homepage tự do
    // Chỉ redirect admin từ homepage (HomePage đã tự xử lý)
    if (currentPath === '/' || currentPath === '/home') {
      // Không redirect User và Organizer - họ có thể ở homepage
      // Admin sẽ được redirect bởi HomePage component
      return;
    }

    // QUAN TRỌNG: Nếu admin đang ở /admin/*, KHÔNG redirect
    // Admin phải được giữ ở admin dashboard
    if (isAdmin && currentPath.startsWith('/admin')) {
      console.log('✅ [RoleBasedRedirect] Admin is in admin dashboard - no redirect needed');
      return;
    }

    // Nếu admin đang ở /dashboard, redirect đến /admin/dashboard
    if (isAdmin && currentPath.startsWith('/dashboard')) {
      console.log('🔄 [RoleBasedRedirect] Admin in user dashboard - redirecting to admin dashboard');
      navigate('/admin/dashboard', { replace: true });
      return;
    }

    // Nếu organizer hoặc user đang ở /admin, redirect đến /dashboard
    if ((isOrganizer || isUser) && currentPath.startsWith('/admin')) {
      console.log('🔄 [RoleBasedRedirect] User/Organizer in admin area - redirecting to user dashboard');
      navigate('/dashboard', { replace: true });
      return;
    }
  }, [user, isAdmin, isOrganizer, isUser, isLoggedIn, navigate, location.pathname]);

  return null; // Component này không render gì
};

export default RoleBasedRedirect;

