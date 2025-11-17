import React, { useEffect } from "react";
import { useAppDispatch } from "./hooks/reduxHooks";
import { setCredentials } from "./features/auth/authSlice";
import AppRoutes from "./routes/AppRoutes";
import { AuthModalProvider, useAuthModal } from "./contexts/LoginModalContext";
import LoginPage from "./features/auth/login/LoginPage";
import RegisterPage from "./features/auth/register/RegisterPage";
import ForgotPasswordPage from "./features/auth/forgot-password/ForgotPasswordPage";
import "./i18n/i18n";
import Header from "./components/layout/home/header/Header";

const AppContent: React.FC = () => {
  const { currentModal, closeModal, switchToModal } = useAuthModal();
  const dispatch = useAppDispatch();
  
  // ✅ QUAN TRỌNG: Global listener cho BroadcastChannel message (từ tab mới khi verify email)
  // Điều này đảm bảo trang chính có thể nhận message và tự động login ngay cả khi tab mới đã đóng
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
        
        // Kiểm tra xem đã login chưa (tránh duplicate)
        const currentToken = localStorage.getItem('auth_token');
        if (currentToken === token) {
          console.log('⚠️ [App] Already logged in with this token, skipping...');
          return;
        }
        
        // Tự động login
        dispatch(setCredentials({ token, user }));
        localStorage.setItem('auth_token', token);
        localStorage.setItem('auth_user', JSON.stringify(user));
        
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
            
            dispatch(setCredentials({ token: pendingToken, user }));
            localStorage.setItem('auth_token', pendingToken);
            localStorage.setItem('auth_user', pendingUser);
            
            // Xóa pending data
            localStorage.removeItem('google_login_pending_token');
            localStorage.removeItem('google_login_pending_user');
            localStorage.removeItem('google_login_pending_time');
            localStorage.removeItem('google_login_popup_active');
            localStorage.removeItem('google_login_popup_timestamp');
            sessionStorage.removeItem('pending_google_email');
            
            // Đóng modal nếu đang mở
            closeModal();
            
            // Refresh trang
            window.location.reload();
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

  return (
    <>
      <Header /> 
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
