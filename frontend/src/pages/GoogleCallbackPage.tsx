import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../hooks/reduxHooks';
import { setCredentials } from '../features/auth/authSlice';
import axiosClient from '../api/axiosClient';
import SuccessPopup from '../components/SuccessPopup/SuccessPopup';

const GoogleCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successUser, setSuccessUser] = useState<any>(null);

  useEffect(() => {
    const handleGoogleCallback = async () => {
      try {
        console.log('GoogleCallbackPage loaded');
        console.log('Current URL:', window.location.href);
        console.log('Search params:', searchParams.toString());
        
        // Check for direct token (if backend already processed)
        const token = searchParams.get('token');
        const userParam = searchParams.get('user');
        
        // Check for authorization code (standard OAuth flow)
        const code = searchParams.get('code');
        const error = searchParams.get('error');
        const state = searchParams.get('state');

        if (error) {
          console.error('Google OAuth error:', error);
          setStatus('error');
          setErrorMessage(`Đăng nhập thất bại: ${error}`);
          
          if (window.opener) {
            window.opener.postMessage({
              type: 'GOOGLE_LOGIN_ERROR',
              error: error
            }, window.location.origin);
            window.close();
          } else {
            setTimeout(() => navigate('/login'), 3000);
          }
          return;
        }

        // Case 1: Direct token from backend (already processed)
        if (token && userParam) {
          try {
            const user = JSON.parse(decodeURIComponent(userParam));
            
            // Lưu vào Redux store
            dispatch(setCredentials({ token, user }));
            
            // Lưu vào localStorage
            localStorage.setItem('auth_token', token);
            localStorage.setItem('auth_user', JSON.stringify(user));
            
            setStatus('success');

            // Debug user object
            console.log('User object from Google:', user);
            
            // Thử gửi message về parent window trước
            if (window.opener && !window.opener.closed) {
              console.log('Sending success message to parent window...');
              try {
                window.opener.postMessage({
                  type: 'GOOGLE_LOGIN_SUCCESS',
                  payload: { token, user }
                }, '*'); // Use * for cross-origin just in case
                console.log('Message sent successfully, closing popup...');
                
                // Đóng popup sau 1 giây để đảm bảo message được gửi
                setTimeout(() => {
                  window.close();
                }, 1000);
              } catch (error) {
                console.error('Error sending message to parent:', error);
                // Fallback: không đóng popup, để user tự đóng hoặc redirect
                setTimeout(() => {
                  if (user.role === 'admin') {
                    navigate('/dashboard');
                  } else {
                    navigate('/');
                  }
                }, 2000);
              }
            } else {
              // If callback opened in same tab, show the same SuccessPopup
              setSuccessUser(user);
              setShowSuccessPopup(true);
            }
            return;
          } catch (parseError) {
            console.error('Error parsing user data:', parseError);
            setStatus('error');
            setErrorMessage('Lỗi xử lý dữ liệu người dùng');
            setTimeout(() => navigate('/login'), 3000);
            return;
          }
        }

        // Case 2: Authorization code (need to call backend)
        if (!code) {
          console.error('No authorization code or token found');
          setStatus('error');
          setErrorMessage('Không tìm thấy mã xác thực từ Google');
          
          if (window.opener) {
            window.opener.postMessage({
              type: 'GOOGLE_LOGIN_ERROR',
              error: 'No authorization code or token'
            }, window.location.origin);
            window.close();
          } else {
            setTimeout(() => navigate('/login'), 3000);
          }
          return;
        }

        // Gọi API backend để xử lý callback
        setStatus('loading');
        console.log('Calling backend with code:', code);

        const response = await axiosClient.get(`/api/auth/google/callback?code=${code}&state=${state || ''}`);
        
        console.log('Backend response:', response.data);

        const { token: backendToken, user: backendUser } = response.data as { token: string; user: any };

        if (backendToken && backendUser) {
          // Lưu vào Redux store
          dispatch(setCredentials({ token: backendToken, user: backendUser }));
          
          // Lưu vào localStorage
          localStorage.setItem('auth_token', backendToken);
          localStorage.setItem('auth_user', JSON.stringify(backendUser));
          
          setStatus('success');

          // Debug user object
          console.log('User object from backend:', backendUser);
          
          // LUÔN gửi message về parent window (popup → main tab)
          if (window.opener && !window.opener.closed) {
            console.log('Sending success message to parent window...');
            try {
              window.opener.postMessage({
                type: 'GOOGLE_LOGIN_SUCCESS',
                payload: { token: backendToken, user: backendUser }
              }, window.location.origin);
              console.log('Message sent successfully, closing popup...');
              // Đóng popup sau 500ms để đảm bảo message được gửi
              setTimeout(() => {
                window.close();
              }, 500);
            } catch (error) {
              console.error('Error sending message to parent:', error);
              // Fallback: redirect trực tiếp
              window.location.href = '/';
            }
            } else {
              // If callback opened in same tab, show the same SuccessPopup
              setSuccessUser(backendUser);
              setShowSuccessPopup(true);
          }
        } else {
          throw new Error('Invalid response from backend');
        }

      } catch (error: any) {
        console.error('Google callback error:', error);
        setStatus('error');
        setErrorMessage(error.response?.data?.message || error.message || 'Có lỗi xảy ra trong quá trình đăng nhập');
        
        if (window.opener) {
          window.opener.postMessage({
            type: 'GOOGLE_LOGIN_ERROR',
            error: error.response?.data?.message || error.message
          }, window.location.origin);
          window.close();
        } else {
          setTimeout(() => navigate('/login'), 3000);
        }
      }
    };

    handleGoogleCallback();
  }, [searchParams, navigate, dispatch]);

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f5f5f5'
    }}>
      <div style={{ textAlign: 'center', padding: '40px', backgroundColor: 'white', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        {status === 'loading' && (
          <>
            <div style={{
              width: '50px',
              height: '50px',
              border: '5px solid #f3f3f3',
              borderTop: '5px solid #667eea',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 20px'
            }}></div>
            <p style={{ color: '#666', fontSize: '16px' }}>Đang xử lý đăng nhập Google...</p>
            <p style={{ color: '#999', fontSize: '12px' }}>Vui lòng không đóng cửa sổ này...</p>
          </>
        )}
        
        {status === 'success' && (
          <>
            <div style={{ fontSize: '48px', color: '#4CAF50', marginBottom: '20px' }}>✓</div>
            <p style={{ color: '#4CAF50', fontSize: '18px', fontWeight: 'bold' }}>Xác thực thành công!</p>
            <p style={{ color: '#666', fontSize: '14px' }}>
              {window.opener ? 'Đang gửi thông tin về trang chính...' : 'Đang chuyển hướng...'}
            </p>
            <div style={{ marginTop: '20px', fontSize: '12px', color: '#999' }}>
              Nếu cửa sổ không tự đóng, vui lòng đóng thủ công.
            </div>
          </>
        )}
        
        {status === 'error' && (
          <>
            <div style={{ fontSize: '48px', color: '#f44336', marginBottom: '20px' }}>✗</div>
            <p style={{ color: '#f44336', fontSize: '18px', fontWeight: 'bold' }}>Đăng nhập thất bại!</p>
            <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>{errorMessage}</p>
            <p style={{ color: '#999', fontSize: '12px' }}>Đang chuyển về trang đăng nhập...</p>
          </>
        )}
      </div>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
      <SuccessPopup
        isOpen={showSuccessPopup}
        onClose={() => {
          setShowSuccessPopup(false);
          if (successUser?.role === 'admin') navigate('/dashboard');
          else navigate('/');
        }}
        title={successUser?.role === 'admin' ? 'Đăng nhập admin thành công!' : 'Đăng nhập thành công!'}
        message={successUser?.role === 'admin' ? 'Bạn được chuyển đến Dashboard' : 'Chào mừng bạn quay trở lại EventHub'}
        autoCloseMs={1500}
        user={successUser}
      />
    </div>
  );
};

export default GoogleCallbackPage;
