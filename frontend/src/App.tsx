import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "./hooks/reduxHooks";
import { setCredentials } from "./features/auth/authSlice";
import AppRoutes from "./routes/AppRoutes";
import { AuthModalProvider, useAuthModal } from "./contexts/LoginModalContext";
import LoginPage from "./features/auth/login/LoginPage";
import RegisterPage from "./features/auth/register/RegisterPage";
import ForgotPasswordPage from "./features/auth/forgot-password/ForgotPasswordPage";
import Header from "./components/layout/home/header/Header";
import RoleBasedRedirect from "./components/RoleBasedRedirect";
import { getUserProfile } from "./services/userService";
import { normalizeRole } from "./utils/roleUtils";
import { useLocation } from "react-router-dom";
import { useRole } from "./hooks/useRole";

const AppContent: React.FC = () => {
  const { currentModal, closeModal, switchToModal } = useAuthModal();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector(state => state.auth.user);
  const token = useAppSelector(state => state.auth.token);
  const location = useLocation();
  const { isUser, isAdmin, isOrganizer } = useRole();
  
  // Ẩn Header khi attendee hoặc organizer ở dashboard, hoặc admin ở khu vực admin
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isDashboardRoute = location.pathname.startsWith('/dashboard');
  const shouldHideHeader =
    ((isUser || isOrganizer) && isDashboardRoute) ||
    (isAdmin && isAdminRoute);
  
  useEffect(() => {
    const broadcastChannel = new BroadcastChannel('google_login_channel');
    
    const handleBroadcastMessage = (event: MessageEvent) => {
      console.log('📨 [App] Received BroadcastChannel message:', event.data);
      console.log('📨 [App] Message origin:', event.origin);
      
      if (event.data && event.data.type === 'GOOGLE_LOGIN_SUCCESS') {
        const { token, user } = event.data.payload;
        
        console.log('✅ [App] Received login success via BroadcastChannel');
        console.log('✅ [App] Token:', token ? 'Present' : 'Missing');
        console.log('✅ [App] User:', user);
        
        // Frontend và backend đều dùng 'attendee', không cần map
        const userRole = user.role || 'attendee';
        const normalizedUser = { ...user, role: userRole };
        
        // Xóa localStorage cũ trước
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        
        // Tự động login với role đã được map
        dispatch(setCredentials({ token, user: normalizedUser }));
        localStorage.setItem('auth_token', token);
        localStorage.setItem('auth_user', JSON.stringify(normalizedUser));
        
        // Xóa flag và localStorage
        localStorage.removeItem('google_login_popup_active');
        localStorage.removeItem('google_login_popup_timestamp');
        sessionStorage.removeItem('pending_google_email');
        sessionStorage.removeItem('auth_return_url');
        localStorage.removeItem('email_verify_tab');
        localStorage.removeItem('google_login_pending_token');
        localStorage.removeItem('google_login_pending_user');
        localStorage.removeItem('google_login_pending_time');
        
        // Đóng modal nếu đang mở
        closeModal();
        
        // Không cần reload, chỉ cần update state (Redux đã tự động update UI)
        console.log('✅ [App] Login state updated, no reload needed');
      }
    };
    
    broadcastChannel.addEventListener('message', handleBroadcastMessage);
    
    // Cleanup
    return () => {
      broadcastChannel.removeEventListener('message', handleBroadcastMessage);
      broadcastChannel.close();
    };
  }, [dispatch, closeModal]);
  
  // ✅ Fallback: Listen for storage events (khi tab mới update localStorage)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      // Chỉ xử lý khi có thay đổi auth_token từ tab khác
      if (e.key === 'auth_token' && e.newValue && e.oldValue !== e.newValue) {
        console.log('📨 [App] Received storage event for auth_token change');
        
        // Kiểm tra xem có user data không
        const userStr = localStorage.getItem('auth_user');
        if (userStr && e.newValue) {
          try {
            const user = JSON.parse(userStr);
            const currentToken = localStorage.getItem('auth_token');
            
            // Chỉ update nếu token khác với token hiện tại
            if (currentToken && currentToken !== e.oldValue) {
              console.log('✅ [App] Updating auth state from storage event');
              dispatch(setCredentials({ token: currentToken, user }));
              closeModal();
            }
          } catch (error) {
            console.error('Error parsing user from storage:', error);
          }
        }
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [dispatch, closeModal]);
  
  // ✅ Check pending ticket purchase khi user login thành công (chỉ cho các trường hợp không được handle ở LoginPage)
  useEffect(() => {
    if (user && token) {
      // Delay để đảm bảo LoginPage đã xử lý xong
      setTimeout(() => {
        const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
        if (pendingTicket) {
          console.log('👤 [App] LoginPage missed pending ticket, App will handle it');
          try {
            const ticketData = JSON.parse(pendingTicket);
            console.log('🎫 [App] Found pending ticket purchase, redirecting to checkout:', ticketData);
            
            sessionStorage.removeItem('pending_ticket_purchase');
            sessionStorage.removeItem('auth_return_url');
            
            // Đóng modal nếu đang mở
            closeModal();
            
            // Navigate đến checkout
            navigate("/checkout", { state: ticketData });
          } catch (error) {
            console.error('❌ [App] Error parsing pending ticket:', error);
          }
        }
      }, 500); // Đợi 500ms để LoginPage xử lý trước
    }
  }, [user, token, navigate, closeModal]);
  
  // ✅ QUAN TRỌNG: Check localStorage để lấy token nếu có (fallback)
  useEffect(() => {
    const checkPendingLogin = () => {
      const pendingToken = localStorage.getItem('google_login_pending_token');
      const pendingUser = localStorage.getItem('google_login_pending_user');
      const pendingTime = localStorage.getItem('google_login_pending_time');
      
      if (pendingToken && pendingUser && pendingTime) {
        const timeDiff = Date.now() - parseInt(pendingTime);
        // Chỉ xử lý nếu token mới hơn 10 giây
        if (timeDiff < 10000) {
          console.log('✅ [App] Found pending login in localStorage');
          try {
            const user = JSON.parse(pendingUser);
            
            // QUAN TRỌNG: Normalize role từ backend sang frontend
            const frontendRole = normalizeRole(user.role);
            const normalizedUser = { ...user, role: frontendRole };
            
            // Xóa localStorage cũ trước
            localStorage.removeItem('auth_token');
            localStorage.removeItem('auth_user');
            
            dispatch(setCredentials({ token: pendingToken, user: normalizedUser }));
            localStorage.setItem('auth_token', pendingToken);
            localStorage.setItem('auth_user', JSON.stringify(normalizedUser));
            
            // Xóa pending data
            localStorage.removeItem('google_login_pending_token');
            localStorage.removeItem('google_login_pending_user');
            localStorage.removeItem('google_login_pending_time');
            localStorage.removeItem('google_login_popup_active');
            localStorage.removeItem('google_login_popup_timestamp');
            sessionStorage.removeItem('pending_google_email');
            
            // Đóng modal nếu đang mở
            closeModal();
            
            // KHÔNG reload trang - Redux đã update state rồi
            // Chỉ navigate nếu cần
            console.log('✅ [App] Login state updated via BroadcastChannel, no reload needed');
          } catch (error) {
            console.error('Error parsing pending user:', error);
          }
        }
      }
    };
    
    // Check ngay lập tức
    checkPendingLogin();
    
    // Check định kỳ mỗi 500ms
    const interval = setInterval(checkPendingLogin, 500);
    
    return () => clearInterval(interval);
  }, [dispatch, closeModal]);

  // ✅ QUAN TRỌNG: Refresh user profile từ backend định kỳ để đảm bảo role luôn mới nhất
  // Đặc biệt quan trọng khi admin đổi role của user
  // Tối ưu: Không refresh ngay sau khi login để tránh reload nhiều lần
  useEffect(() => {
    // Không refresh nếu không có token/user
    if (!token || !user) {
      return;
    }
    
    // QUAN TRỌNG: Track thời gian login để tránh refresh quá sớm
    const loginTime = Date.now();
    let hasRefreshedAfterLogin = false;
    
    const refreshUserProfile = async () => {
      // QUAN TRỌNG: Kiểm tra xem có đang logout không
      // Nếu đang logout, không refresh profile
      try {
        const isLoggingOut = sessionStorage.getItem('is_logging_out');
        if (isLoggingOut === 'true') {
          console.log('⏭️ [App] Skipping refresh - user is logging out');
          return;
        }
      } catch (err) {
        // Ignore
      }
      
      // Kiểm tra lại token và user từ Redux state
      if (!token || !user) {
        return;
      }
      
      // QUAN TRỌNG: Không refresh trong 5 giây đầu sau khi login
      // Để tránh reload nhiều lần khi vừa login
      const timeSinceLogin = Date.now() - loginTime;
      if (timeSinceLogin < 5000 && !hasRefreshedAfterLogin) {
        console.log('⏭️ [App] Skipping refresh - too soon after login (', timeSinceLogin, 'ms)');
        return;
      }
      
      // QUAN TRỌNG: Double check - nếu Redux có user nhưng localStorage không có token
      // Có thể đang trong quá trình logout, không refresh
      const storedToken = localStorage.getItem('auth_token');
      if (!storedToken || storedToken !== token) {
        console.log('⏭️ [App] Token mismatch, skipping refresh');
        return;
      }

      // QUAN TRỌNG: Không refresh nếu đang ở admin dashboard
      // Admin không cần refresh profile định kỳ vì họ không bị đổi role
      const currentPath = window.location.pathname;
      if (currentPath.startsWith('/admin')) {
        console.log('⏭️ [App] Skipping profile refresh - admin is in admin dashboard');
        return;
      }

      try {
        console.log('🔄 [App] Refreshing user profile from backend to get latest role...');
        const updatedUser = await getUserProfile();
        
        // getUserProfile đã normalize role rồi
        const userRole = updatedUser.role as 'attendee' | 'organizer' | 'admin';
        
        // Normalize role cũ để so sánh đúng
        const currentRawRole = (user as any)?.role;
        const currentNormalizedRole = normalizeRole(currentRawRole);
        
        // So sánh role mới với role cũ (đã normalize cả hai)
        if (currentNormalizedRole !== userRole) {
          console.log('🔄 [App] Role changed! Reloading page...', {
            oldRole: currentRawRole,
            oldNormalized: currentNormalizedRole,
            newRole: userRole
          });
          
          // Cập nhật Redux state và localStorage với role mới
          dispatch(setCredentials({ token, user: updatedUser }));
          localStorage.setItem('auth_user', JSON.stringify(updatedUser));
          
          // Reload trang để áp dụng thay đổi role
          window.location.reload();
        } else {
          console.log('✅ [App] User role is up to date:', userRole);
          hasRefreshedAfterLogin = true;
        }
      } catch (error) {
        console.error('❌ [App] Error refreshing user profile:', error);
        // QUAN TRỌNG: Nếu error là 401 (unauthorized), có thể user đã logout
        if ((error as any)?.response?.status === 401) {
          console.log('🔒 [App] 401 Unauthorized - user may have logged out, clearing auth data');
          localStorage.removeItem('auth_token');
          localStorage.removeItem('auth_user');
        }
      }
    };

    // Refresh sau 5 giây (để tránh conflict với login flow)
    const timeoutId = setTimeout(() => {
      hasRefreshedAfterLogin = true;
      refreshUserProfile();
    }, 5000);
    
    // Refresh định kỳ mỗi 30 giây để detect role changes từ admin
    const intervalId = setInterval(refreshUserProfile, 30000);
    
    // Refresh khi window focus (user quay lại tab) - nhưng không refresh trong 5 giây đầu
    const handleFocus = () => {
      if (!window.location.pathname.startsWith('/admin')) {
        const timeSinceLogin = Date.now() - loginTime;
        if (timeSinceLogin >= 5000) {
          refreshUserProfile();
        }
      }
    };
    window.addEventListener('focus', handleFocus);
    
    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [token, user, dispatch]);

  return (
    <>
      {!shouldHideHeader && <Header />}
      <RoleBasedRedirect />
      <AppRoutes />
      {/* Render modal versions of auth pages */}
      {currentModal === 'login' && (
          <LoginPage
            onSuccess={closeModal}
            onSwitchToRegister={() => switchToModal('register')}
            onSwitchToForgotPassword={() => switchToModal('forgot-password')}
          />
      )}

      {currentModal === 'register' && (
        <RegisterPage
          onSuccess={closeModal}
          onSwitchToLogin={() => switchToModal('login')}
        />
      )}

      {currentModal === 'forgot-password' && (
        <ForgotPasswordPage
          onSuccess={closeModal}
          onSwitchToLogin={() => switchToModal('login')}
          onSwitchToRegister={() => switchToModal('register')}
        />
      )}
    </>
  );
};

const App: React.FC = () => {
  return (
    <AuthModalProvider>
      <AppContent />
    </AuthModalProvider>
  );
};

export default App;
