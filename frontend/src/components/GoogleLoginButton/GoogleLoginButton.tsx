import React, { useState } from 'react';
import { jwtDecode } from 'jwt-decode';
import { useAppDispatch } from '../../hooks/reduxHooks';
import { setCredentials } from '../../features/auth/authSlice';
import { API_ENDPOINTS } from '../../configs/api.config';
import { checkEmailExists, loginWithGoogle, linkGoogleAccount } from '../../services/authService';
import AccountLinkModal from '../AccountLinkModal/AccountLinkModal';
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
      
      // Kiểm tra email đã tồn tại chưa
      const emailCheck = await checkEmailExists(googleUser.email);
      
      if (emailCheck.exists && emailCheck.hasPassword && !emailCheck.hasGoogleId) {
        // Trường hợp: Email đã đăng ký bằng password, chưa liên kết Google
        // Hiện modal để nhập password và liên kết
        setLinkModalData({
          email: googleUser.email,
          credential
        });
        setIsLinkModalOpen(true);
        setLinkError(null);
        return;
      }
      
      // Trường hợp: Email chưa tồn tại hoặc đã liên kết Google
      // Tiến hành login/register Google bình thường
      const response = await loginWithGoogle(credential);
      
      // Lưu vào Redux store
      dispatch(setCredentials(response));
      
      // Gọi callback success
      if (onSuccess) {
        onSuccess(response);
      }
      
    } catch (error: any) {
      console.error('Google login error:', error);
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
      // Security: Check origin
      if (event.origin !== window.location.origin) return;
      
      if (event.data.type === 'GOOGLE_LOGIN_SUCCESS') {
        const { token, user } = event.data.payload;
        
        // Thay vì xử lý trực tiếp, chuyển qua credential handler
        // để kiểm tra account linking
        if (event.data.credential) {
          handleGoogleCredential(event.data.credential);
        } else {
          // Fallback: xử lý như cũ nếu không có credential
          dispatch(setCredentials({ token, user }));
          if (onSuccess) {
            onSuccess({ token, user });
          }
        }
        
        // Close popup
        popup?.close();
        
        // Remove event listener
        window.removeEventListener('message', handleMessage);
      } else if (event.data.type === 'GOOGLE_LOGIN_ERROR') {
        popup?.close();
        if (onError) {
          onError(event.data.error);
        }
        window.removeEventListener('message', handleMessage);
      }
    };

    window.addEventListener('message', handleMessage);
    
    // Cleanup if popup is closed manually
    const checkPopup = setInterval(() => {
      if (popup?.closed) {
        clearInterval(checkPopup);
        window.removeEventListener('message', handleMessage);
      }
    }, 1000);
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
