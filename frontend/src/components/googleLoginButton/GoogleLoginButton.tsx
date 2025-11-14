import React, { useState } from 'react';
import { jwtDecode } from 'jwt-decode';
import { useAppDispatch } from '../../hooks/reduxHooks';
import { setCredentials } from '../../features/auth/authSlice';
import { useAuthModal } from '../../contexts/LoginModalContext';
import { API_ENDPOINTS } from '../../configs/api.config';
import { checkEmailExists, loginWithGoogle, linkGoogleAccount } from '../../services/authService';
import AccountLinkModal from '../accountLinkModal/AccountLinkModal';
import './GoogleLoginButton.scss';

interface GoogleUser {
  sub: string;
  email: string;
  name: string;
  picture?: string;
}

interface GoogleLoginButtonProps {
  onSuccess?: (result: { token: string; user: any }) => void;
  onError?: (error: any) => void;
}

const GoogleLoginButton: React.FC<GoogleLoginButtonProps> = ({ onSuccess, onError }) => {
  const dispatch = useAppDispatch();
  const { openLoginModal } = useAuthModal();
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [linkModalData, setLinkModalData] = useState<{
    email: string;
    credential: string;
  } | null>(null);
  const [isLinking, setIsLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const handleGoogleCredential = async (credential: string) => {
    try {
      // Decode Google JWT để lấy thông tin user
      const googleUser: GoogleUser = jwtDecode(credential);
      
      console.log('🔍 [GoogleLoginButton] Checking email before Google login:', googleUser.email);
      
      // CASE 2: Kiểm tra email đã tồn tại chưa
      // Nếu email đã đăng ký bằng password → hiện modal link account
      // Nếu email chưa tồn tại hoặc đã có Google → backend sẽ tự động xử lý (tìm user bằng email, login vào nếu tồn tại)
      const emailCheck = await checkEmailExists(googleUser.email);

      if (emailCheck.exists && emailCheck.hasPassword && !emailCheck.hasGoogleId) {
        // CASE 2: Email đã đăng ký bằng password, chưa liên kết Google
        // Hiện modal để nhập password và liên kết account
        console.log('🔗 [GoogleLoginButton] Email exists with password, showing link modal');
        setLinkModalData({
          email: googleUser.email,
          credential
        });
        setIsLinkModalOpen(true);
        setLinkError(null);
        return;
      }
      
      // CASE 2: Email chưa tồn tại hoặc đã liên kết Google
      // Backend Google callback sẽ tự động:
      // - Tìm user bằng email: User.findOne({ email: verified.email })
      // - Nếu user tồn tại → login vào user đó (cùng account)
      // - Nếu user không tồn tại → tạo user mới
      // Vậy case 2 đã được xử lý ở backend, không cần làm gì thêm ở frontend
      console.log('✅ [GoogleLoginButton] Proceeding with Google login/register (backend will handle account linking)');
      const response = await loginWithGoogle(credential);

      // Lưu vào Redux store
      dispatch(setCredentials(response));

      // Gọi callback success
      if (onSuccess) {
        onSuccess(response);
      }

    } catch (error: any) {
      console.error('❌ [GoogleLoginButton] Google login error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Đăng nhập Google thất bại';
      if (onError) {
        onError(errorMessage);
      }
    }
  };

  const handleLinkAccount = async (password: string) => {
    if (!linkModalData) return;

    setIsLinking(true);
    setLinkError(null);

    try {
      const response = await linkGoogleAccount(linkModalData.credential, password);

      // Lưu vào Redux store
      dispatch(setCredentials(response));

      // Đóng modal
      setIsLinkModalOpen(false);
      setLinkModalData(null);

      // Gọi callback success
      if (onSuccess) {
        onSuccess(response);
      }

    } catch (error: any) {
      console.error('Account linking error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Liên kết tài khoản thất bại';
      setLinkError(errorMessage);
    } finally {
      setIsLinking(false);
    }
  };

  const handleGoogleLogin = () => {
    // Lưu returnUrl (trang hiện tại) trước khi mở popup
    const currentPath = window.location.pathname + window.location.search;
    sessionStorage.setItem('auth_return_url', currentPath);
    console.log('💾 [GoogleLoginButton] Saved return URL:', currentPath);
    
    // Open Google OAuth in popup window
    const width = 500;
    const height = 600;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;

    const popup = window.open(
      API_ENDPOINTS.AUTH.GOOGLE_START,
      'Google Login',
      `width=${width},height=${height},left=${left},top=${top}`
    );

    // Listen for message from popup
    const handleMessage = (event: MessageEvent) => {
      // Log để debug
      console.log('📨 Received message from popup:', event.data, 'Origin:', event.origin);
      
      // Kiểm tra message type trước, sau đó mới check origin (để đảm bảo nhận được message)
      if (event.data && event.data.type === 'GOOGLE_LOGIN_SUCCESS') {
        // Security: Check origin cho success message
        if (event.origin !== window.location.origin && !event.origin.includes('localhost')) {
          console.log('⚠️ Message from different origin ignored:', event.origin);
          return;
        }
      
        const { token, user } = event.data.payload;

        // Thay vì xử lý trực tiếp, chuyển qua credential handler
        // để kiểm tra account linking
        if (event.data.credential) {
          handleGoogleCredential(event.data.credential);
        } else {
          // Fallback: xử lý như cũ nếu không có credential
          dispatch(setCredentials({ token, user }));
          
          // Lấy returnUrl và xóa khỏi sessionStorage
          const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
          sessionStorage.removeItem('auth_return_url');
          console.log('✅ [GoogleLoginButton] Google login successful, return URL:', returnUrl);
          
          if (onSuccess) {
            onSuccess({ token, user });
          }
        }

        // Close popup
        popup?.close();

        // Remove event listener
        window.removeEventListener('message', handleMessage);
      } else if (event.data && event.data.type === 'GOOGLE_LOGIN_PENDING') {
        console.log('📧 Google login pending - email verification required:', event.data.email);
        
        popup?.close();
        window.removeEventListener('message', handleMessage);
        
        // Hiển thị thông báo cần verify email
        if (onError) {
          onError(`Vui lòng kiểm tra email ${event.data.email} và xác thực tài khoản trước khi đăng nhập.`);
        } else {
          alert(`Vui lòng kiểm tra email ${event.data.email} và xác thực tài khoản trước khi đăng nhập.`);
        }
      } else if (event.data && event.data.type === 'GOOGLE_LOGIN_ERROR') {
        console.log('❌ Google login error received:', event.data);
        
        popup?.close();
        
        // Nếu có flag shouldOpenLogin hoặc user cancel, mở modal login
        if (event.data.shouldOpenLogin || 
            event.data.error === 'User cancelled' || 
            event.data.error === 'access_denied' ||
            event.data.error?.includes('cancelled') ||
            event.data.error?.includes('access_denied')) {
          console.log('✅ User cancelled Google login, opening login modal...');
          // Mở modal login ngay lập tức
          openLoginModal();
          // Không gọi onError để không hiển thị error popup
        } else {
          if (onError) {
            onError(event.data.error);
          }
        }
        window.removeEventListener('message', handleMessage);
      }
    };

    window.addEventListener('message', handleMessage);
    
    // Track if we've received any message
    let messageReceived = false;
    let popupCheckInterval: NodeJS.Timeout | null = null;
    let popupUrlCheckInterval: NodeJS.Timeout | null = null;
    
    // Override original handleMessage to track messages
    const originalHandleMessage = handleMessage;
    const trackedHandleMessage = (event: MessageEvent) => {
      messageReceived = true;
      originalHandleMessage(event);
    };
    
    // Replace listener with tracked version
    window.removeEventListener('message', handleMessage);
    window.addEventListener('message', trackedHandleMessage);
    
    // Track thời gian popup mở
    const popupOpenTime = Date.now();
    let hasSeenGoogleDomain = false;
    let hasSeenBackendDomain = false;
    let lastKnownDomain: string | null = null;
    
    // Monitor popup để detect các trạng thái
    popupUrlCheckInterval = setInterval(() => {
      if (!popup || popup.closed) {
        clearInterval(popupUrlCheckInterval!);
        return;
      }
      
      try {
        // Kiểm tra popup URL
        const popupUrl = popup.location.href;
        const popupHost = new URL(popupUrl).host;
        
        // Track domain changes
        if (popupHost.includes('accounts.google.com')) {
          hasSeenGoogleDomain = true;
          lastKnownDomain = 'google';
        } else if (popupHost.includes('localhost:8000')) {
          hasSeenBackendDomain = true;
          lastKnownDomain = 'backend';
          
          // Nếu đang ở backend domain và URL có error parameter
          if (popupUrl.includes('error=access_denied') || 
              popupUrl.includes('api/auth/google/callback?error=') ||
              (popupUrl.includes('api/auth/google/callback') && !popupUrl.includes('code=') && !popupUrl.includes('token='))) {
            console.log('✅ Detected backend error URL in popup, closing and opening login modal...');
            clearInterval(popupUrlCheckInterval!);
            clearInterval(popupCheckInterval!);
            clearTimeout(timeoutFallback);
            window.removeEventListener('message', trackedHandleMessage);
            popup.close();
            openLoginModal();
            return;
          }
        } else if (popupHost.includes('localhost:3000') || popupHost.includes(window.location.host)) {
          lastKnownDomain = 'frontend';
          
          // Nếu đang ở frontend callback với error
          if (popupUrl.includes('/auth/google/callback') && popupUrl.includes('error=')) {
            console.log('✅ Detected frontend callback with error, closing and opening login modal...');
            clearInterval(popupUrlCheckInterval!);
            clearInterval(popupCheckInterval!);
            clearTimeout(timeoutFallback);
            window.removeEventListener('message', trackedHandleMessage);
            popup.close();
            openLoginModal();
            return;
          }
        }
      } catch (e: any) {
        // Cross-origin error - không thể access popup location
        // Điều này xảy ra khi popup đang ở backend domain hoặc Google OAuth domain
        
        // Nếu đã từng thấy backend domain và bây giờ có cross-origin error
        // Có thể popup đang ở backend error page (hiển thị JSON)
        if (hasSeenBackendDomain && lastKnownDomain === 'backend') {
          const timeSincePopupOpen = Date.now() - popupOpenTime;
          
          // Nếu popup đã mở > 3 giây và chưa nhận được message
          // Có thể là backend error page (JSON response)
          if (timeSincePopupOpen > 3000 && !messageReceived) {
            console.log('✅ Cross-origin error on backend domain after 3s, no message - likely error page - closing popup and opening login modal...');
            clearInterval(popupUrlCheckInterval!);
            clearInterval(popupCheckInterval!);
            clearTimeout(timeoutFallback);
            window.removeEventListener('message', trackedHandleMessage);
            popup.close();
            openLoginModal();
            return;
          }
        }
      }
    }, 500); // Check mỗi 500ms
    
    // Timeout fallback: Nếu sau 5 giây chưa nhận được message và popup vẫn mở
    // Có thể popup đang hiển thị error page
    const timeoutFallback = setTimeout(() => {
      if (!messageReceived && popup && !popup.closed) {
        console.log('Timeout: No message received after 5s, popup still open - likely error page - closing popup and opening login modal...');
        clearInterval(popupUrlCheckInterval!);
        clearInterval(popupCheckInterval!);
        window.removeEventListener('message', trackedHandleMessage);
        popup.close();
        openLoginModal();
      }
    }, 5000); // 5 giây timeout
    
    // Cleanup if popup is closed manually
    popupCheckInterval = setInterval(() => {
      if (popup?.closed) {
        clearInterval(popupCheckInterval!);
        clearInterval(popupUrlCheckInterval!);
        clearTimeout(timeoutFallback);
        window.removeEventListener('message', trackedHandleMessage);
        
        // Nếu popup đóng mà chưa nhận được message (có thể user đã cancel)
        if (!messageReceived) {
          console.log('Popup closed without message, user likely cancelled - opening login modal...');
          openLoginModal();
        }
      }
    }, 500); // Check mỗi 500ms để phản ứng nhanh hơn
  };

  return (
    <>
      <button
        type="button"
        className="google-login-btn"
        onClick={handleGoogleLogin}
      >
        <svg className="google-icon" viewBox="0 0 24 24" width="20" height="20">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        <span>Đăng nhập với Google</span>
      </button>

      {/* Account Link Modal */}
      <AccountLinkModal
        isOpen={isLinkModalOpen}
        onClose={() => {
          setIsLinkModalOpen(false);
          setLinkModalData(null);
          setLinkError(null);
        }}
        email={linkModalData?.email || ''}
        googleCredential={linkModalData?.credential || ''}
        onConfirm={handleLinkAccount}
        isLoading={isLinking}
        error={linkError || undefined}
      />
    </>
  );
};

export default GoogleLoginButton;
