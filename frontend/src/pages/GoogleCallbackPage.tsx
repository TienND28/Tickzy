import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../hooks/reduxHooks';
import { setCredentials } from '../features/auth/authSlice';
import { useAuthModal } from '../contexts/LoginModalContext';
import axiosClient from '../api/axiosClient';
import SuccessPopup from '../components/successPopup/SuccessPopup';

const GoogleCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { openLoginModal } = useAuthModal();
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'pending'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successUser, setSuccessUser] = useState<any>(null);
  const [pendingEmail, setPendingEmail] = useState('');

  useEffect(() => {
    const handleGoogleCallback = async () => {
      try {
        console.log('GoogleCallbackPage loaded');
        console.log('Current URL:', window.location.href);
        console.log('Search params:', searchParams.toString());
        
        // Kiểm tra nếu đang ở backend URL (localhost:8000), redirect về frontend với error
        if (window.location.hostname === 'localhost' && window.location.port === '8000') {
          const error = new URLSearchParams(window.location.search).get('error');
          if (error) {
            console.log('Detected backend URL with error, redirecting to frontend...');
            // Redirect về frontend callback page với error param
            window.location.href = `${window.location.protocol}//${window.location.hostname}:3000/auth/google/callback?error=${error}`;
            return;
          }
        }
        
        // Check for direct token (if backend already processed)
        const token = searchParams.get('token');
        const userParam = searchParams.get('user');
        
        // Check for email verification pending
        const email = searchParams.get('email');
        
        // Check for email verification success
        const verified = searchParams.get('verified');
        
        // Check for authorization code (standard OAuth flow)
        const code = searchParams.get('code');
        const error = searchParams.get('error');
        const state = searchParams.get('state');

        // Xử lý error từ Google OAuth hoặc từ backend (khi user cancel hoặc có lỗi)
        if (error) {
          console.error('Google OAuth error detected:', error);
          
          // Xác định thông báo lỗi phù hợp
          let errorMsg = 'Đăng nhập thất bại';
          let shouldShowModal = true;
          
          // Nếu user cancel (access_denied hoặc user_cancelled)
          if (error === 'access_denied' || error === 'user_cancelled') {
            console.log('User cancelled Google login');
            errorMsg = 'Bạn đã hủy đăng nhập bằng Google';
            shouldShowModal = true;
          } else {
            // Các error khác
            errorMsg = `Đăng nhập thất bại: ${error}`;
            shouldShowModal = true;
          }
          
          setStatus('error');
          setErrorMessage(errorMsg);
          
          // Xử lý popup mode (nếu đang ở trong popup)
          if (window.opener && !window.opener.closed) {
            try {
              window.opener.postMessage({
                type: 'GOOGLE_LOGIN_ERROR',
                error: errorMsg,
                shouldOpenLogin: shouldShowModal
              }, '*');
              console.log('✅ Sent error message to parent window');
            } catch (err) {
              console.error('Error sending message:', err);
            }
            
            // Đóng popup sau khi gửi message
            setTimeout(() => {
              window.close();
            }, 300);
          } else {
            // Nếu không phải popup, mở modal login và redirect về home
            if (shouldShowModal) {
              openLoginModal();
            }
            setTimeout(() => navigate('/'), 500);
          }
          return;
        }

        // Case 1: Email verification success - Auto trigger Google login
        if (verified === 'true' && email) {
          console.log('Email verification successful for:', email);
          setStatus('success');
          
          // Auto redirect to Google login to complete the flow
          setTimeout(() => {
            console.log('🔄 Auto-redirecting to Google login...');
            window.location.href = '/api/auth/google/start';
          }, 2000);
          
          return;
        }

        // Case 2: Email verification pending
        if (email && !token && !verified) {
          console.log('Email verification pending for:', email);
          setStatus('pending');
          setPendingEmail(email);
          return;
        }

        // Case 3: Direct token from backend (already processed)
        if (token && userParam) {
          try {
            const parsedUser = JSON.parse(decodeURIComponent(userParam));
            
            // Normalize user ID - backend có thể trả về _id (MongoDB ObjectId) hoặc id (string)
            let userId = '';
            if (parsedUser.id) {
              userId = typeof parsedUser.id === 'object' ? String(parsedUser.id) : parsedUser.id.toString();
            } else if (parsedUser._id) {
              userId = typeof parsedUser._id === 'object' ? String(parsedUser._id) : parsedUser._id.toString();
            }
            
            // Normalize user object
            const user = {
              ...parsedUser,
              id: userId || parsedUser.id || parsedUser._id,
            };
            
            // Lưu vào Redux store
            dispatch(setCredentials({ token, user }));

            // Lưu vào localStorage
            localStorage.setItem('auth_token', token);
            localStorage.setItem('auth_user', JSON.stringify(user));

            setStatus('success');

            // Debug user object
            console.log('User object from Google:', user);
            // Check if this is popup mode
            const isPopup = window.opener && !window.opener.closed;
            
            // Xử lý popup mode
            if (isPopup) {
              console.log('Popup mode - sending success message to parent');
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
                setTimeout(() => navigate(user.role === 'admin' ? '/dashboard' : '/'), 2000);
              }
            } else {
              // Same tab - show success popup
              console.log('Same tab mode - showing success popup');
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

        // Case 4: Authorization code (need to call backend)
        if (!code) {
          console.error('No authorization code or token found');
          setStatus('error');
          setErrorMessage('Không tìm thấy mã xác thực từ Google');
          
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage({
              type: 'GOOGLE_LOGIN_ERROR',
              error: 'Không tìm thấy thông tin đăng nhập',
              shouldOpenLogin: true
            }, '*');
            setTimeout(() => window.close(), 300);
          } else {
            openLoginModal();
            setTimeout(() => navigate('/'), 500);
          }
          return;
        }

        // Gọi API backend để xử lý callback
        setStatus('loading');
        console.log('Calling backend with code:', code);

        try {
          const response = await axiosClient.get(`/auth/google/callback?code=${code}&state=${state || ''}`);
          
          console.log('Backend response:', response.data);

          // Kiểm tra nếu backend trả về error (JSON response với success: false)
          const responseData = response.data as any;
          if (responseData && responseData.success === false) {
            throw new Error(responseData.message || 'Google authentication failed');
          }

          const { token: backendToken, user: backendUser } = responseData as { token: string; user: any };

          if (backendToken && backendUser) {
            // Normalize user ID - backend có thể trả về _id (MongoDB ObjectId) hoặc id (string)
            let userId = '';
            if (backendUser.id) {
              userId = typeof backendUser.id === 'object' ? String(backendUser.id) : backendUser.id.toString();
            } else if (backendUser._id) {
              userId = typeof backendUser._id === 'object' ? String(backendUser._id) : backendUser._id.toString();
            }
            
            // Normalize user object
            const normalizedUser = {
              ...backendUser,
              id: userId || backendUser.id || backendUser._id,
            };
            
            // Lưu vào Redux store
            dispatch(setCredentials({ token: backendToken, user: normalizedUser }));
            
            // Lưu vào localStorage
            localStorage.setItem('auth_token', backendToken);
            localStorage.setItem('auth_user', JSON.stringify(normalizedUser));
            
            setStatus('success');

            // Debug user object
            console.log('User object from backend:', normalizedUser);
            
            // Handle popup or same tab
            if (window.opener && !window.opener.closed) {
              console.log('Popup mode - sending success message');
              window.opener.postMessage({
                type: 'GOOGLE_LOGIN_SUCCESS',
                payload: { token: backendToken, user: normalizedUser }
              }, '*');
              setTimeout(() => window.close(), 500);
            } else {
              console.log('Same tab mode - showing success popup');
              setSuccessUser(normalizedUser);
              setShowSuccessPopup(true);
            }
          } else {
            throw new Error('Invalid response from backend');
          }
        } catch (apiError: any) {
          // Xử lý lỗi từ API call (bao gồm cả JSON error response)
          console.error('Backend API error:', apiError);
          throw apiError; // Re-throw để xử lý ở catch block bên ngoài
        }

      } catch (error: any) {
        console.error('Google callback error:', error);
        setStatus('error');
        setErrorMessage(error.response?.data?.message || error.message || 'Có lỗi xảy ra trong quá trình đăng nhập');
        
        if (window.opener && !window.opener.closed) {
          try {
            window.opener.postMessage({
              type: 'GOOGLE_LOGIN_ERROR',
              error: error.response?.data?.message || error.message,
              shouldOpenLogin: true
            }, '*');
            console.log('✅ Sent error message to parent window');
          } catch (err) {
            console.error('Error sending message:', err);
          }
          setTimeout(() => {
            window.close();
          }, 300);
        } else {
          // Mở modal login và redirect về home
          openLoginModal();
          setTimeout(() => navigate('/home'), 300);
        }
      }
    };

    handleGoogleCallback();
  }, [searchParams, navigate, dispatch, openLoginModal]);

  // If this page is opened as a popup (window.opener exists) we avoid rendering the large
  // inline card UI — the popup will send a postMessage to the opener and close itself.
  const isPopup = typeof window !== 'undefined' && !!window.opener;

  return (
    <>
      {!isPopup && (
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

            {status === 'pending' && (
              <>
                <div style={{ fontSize: '48px', color: '#2196f3', marginBottom: '20px' }}>✉️</div>
                <p style={{ color: '#2196f3', fontSize: '18px', fontWeight: 'bold' }}>Cần xác thực email</p>
                <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>
                  Chúng tôi đã gửi email xác thực đến:<br/>
                  <strong>{pendingEmail}</strong>
                </p>
                <p style={{ color: '#666', fontSize: '12px', marginBottom: '20px' }}>
                  Vui lòng kiểm tra email và nhấp vào link xác thực để hoàn tất đăng ký.
                </p>
                <button
                  onClick={() => navigate('/')}
                  style={{
                    background: '#2196f3',
                    color: 'white',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Về trang chủ
                </button>
              </>
            )}

            {status === 'success' && searchParams.get('verified') === 'true' && (
              <>
                <div style={{ fontSize: '48px', color: '#4caf50', marginBottom: '20px' }}>✅</div>
                <p style={{ color: '#4caf50', fontSize: '18px', fontWeight: 'bold' }}>Email đã được xác thực!</p>
                <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>
                  Tài khoản của bạn đã được kích hoạt thành công.<br/>
                  <strong>Đang tự động đăng nhập...</strong>
                </p>
                <div style={{
                  width: '30px',
                  height: '30px',
                  border: '3px solid #f3f3f3',
                  borderTop: '3px solid #4caf50',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  margin: '0 auto 20px'
                }}></div>
                <p style={{ color: '#999', fontSize: '12px' }}>
                  Bạn sẽ được chuyển đến Google để hoàn tất đăng nhập...
                </p>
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
        </div>
      )}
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
        autoCloseMs={1000}
        user={successUser}
      />
    </>
  );
};

export default GoogleCallbackPage;
