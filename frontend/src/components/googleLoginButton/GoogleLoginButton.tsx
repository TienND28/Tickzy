import React, { useState, useEffect, useRef } from 'react';
// import { initiateGoogleLogin } from '../../services/authService'; // Bỏ cái cũ
import { AuthResponse } from '../../services/authService';
import './GoogleLoginButton.scss';

const BACKEND_URL = 'http://localhost:8000/api/auth/google/start'; 

interface GoogleLoginButtonProps {
  onSuccess: (data: AuthResponse) => void;
  onError: (error: Error) => void;
}

const GoogleLoginButton: React.FC<GoogleLoginButtonProps> = ({ onSuccess, onError }) => {
  const [isLoading, setIsLoading] = useState(false);
  // [FIX] Dùng useRef để nắm đầu thằng Popup
  const popupRef = useRef<Window | null>(null);

  useEffect(() => {
    // Hàm xử lý khi nhận được tin thành công
    const handleLoginSuccess = (token: string, user: any) => {
      console.log('✅ [Button] Nhận tín hiệu thành công -> Đang đóng popup...');
      
      // 1. Gọi callback cho LoginPage xử lý tiếp (chuyển trang/lưu redux)
      onSuccess({ token, user });
      setIsLoading(false);
      
      // 2. [QUAN TRỌNG] Bố tự tay đóng cửa sổ con
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close();
      }
    };

    // Kênh 1: Nghe postMessage (Chuẩn)
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'GOOGLE_LOGIN_SUCCESS') {
        const { token, user } = event.data.payload;
        handleLoginSuccess(token, user);
      }
      if (event.data?.type === 'GOOGLE_LOGIN_ERROR') {
        setIsLoading(false);
        onError(new Error(event.data.error));
        if (popupRef.current) popupRef.current.close();
      }
    };

    // Kênh 2: Nghe LocalStorage (Dự phòng khi Kênh 1 bị chặn)
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'google_auth_sync' && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          // Chỉ xử lý tin nhắn mới trong vòng 5s
          if (Date.now() - data.timestamp < 5000) {
             handleLoginSuccess(data.token, data.user);
             // Xóa ngay để không xử lý lại
             localStorage.removeItem('google_auth_sync');
          }
        } catch (e) {}
      }
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('storage', handleStorage);
    };
  }, [onSuccess, onError]);

  const handleGoogleLogin = () => {
    setIsLoading(true);
    
    // Tính toán vị trí giữa màn hình
    const width = 500;
    const height = 600;
    const left = window.screenX + (window.innerWidth - width) / 2;
    const top = window.screenY + (window.innerHeight - height) / 2;

    // [FIX] Mở popup và lưu vào biến Ref
    popupRef.current = window.open(
      BACKEND_URL,
      'google_login_popup',
      `width=${width},height=${height},left=${left},top=${top}`
    );

    // Fallback: Nếu user tự tắt popup bằng tay
    const timer = setInterval(() => {
        if (popupRef.current && popupRef.current.closed) {
            clearInterval(timer);
            setIsLoading(false);
        }
    }, 1000);
  };

  return (
    <button
      type="button"
      className={`google-login-btn ${isLoading ? 'loading' : ''}`}
      onClick={handleGoogleLogin}
      disabled={isLoading}
    >
      <svg className="google-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
      </svg>
      <span>{isLoading ? 'Đang kết nối...' : 'Đăng nhập với Google'}</span>
    </button>
  );
};

export default GoogleLoginButton;