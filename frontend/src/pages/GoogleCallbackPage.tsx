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

        // Case 1: Direct token from backend (already processed)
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
            
            // ✅ QUAN TRỌNG: Gửi message về parent window nếu đang ở trong popup
            // Điều này xảy ra khi:
            // 1. User login bằng Google → mở popup → chọn account → đã verify → redirect về đây
            // 2. User login bằng Google → mở popup → chọn account → chưa verify → click link verify → redirect về đây (tab mới)
            
            const isPopup = window.opener && !window.opener.closed;
            // ✅ QUAN TRỌNG: Check localStorage thay vì sessionStorage (vì tab mới không có sessionStorage của popup)
            const popupActive = localStorage.getItem('google_login_popup_active');
            const popupTimestamp = localStorage.getItem('google_login_popup_timestamp');
            const hasPopupFlag = popupActive === 'true' && 
                                 popupTimestamp && 
                                 (Date.now() - parseInt(popupTimestamp)) < 300000; // 5 phút
            
            console.log('🔍 [GoogleCallback] isPopup:', isPopup);
            console.log('🔍 [GoogleCallback] popupActive:', popupActive);
            console.log('🔍 [GoogleCallback] popupTimestamp:', popupTimestamp);
            console.log('🔍 [GoogleCallback] hasPopupFlag:', hasPopupFlag);
            console.log('🔍 [GoogleCallback] Time diff:', popupTimestamp ? (Date.now() - parseInt(popupTimestamp)) : 'N/A', 'ms');
            
            if (isPopup) {
              // Trường hợp 1: Đang ở trong popup (window.opener tồn tại)
              console.log('✅ [GoogleCallback] Sending success message to parent window (popup mode)...');
              console.log('✅ [GoogleCallback] Token:', token ? 'Present' : 'Missing');
              console.log('✅ [GoogleCallback] User:', user);
              
              try {
                window.opener.postMessage({
                  type: 'GOOGLE_LOGIN_SUCCESS',
                  payload: { token, user }
                }, '*'); // Use * for cross-origin just in case
                console.log('✅ [GoogleCallback] Message sent successfully, closing popup...');
                
                // Xóa flag
                sessionStorage.removeItem('google_login_popup_active');
                sessionStorage.removeItem('pending_google_email');
                
                // Đóng popup ngay lập tức sau khi gửi message
                // Parent window sẽ nhận message và tự động login
                setTimeout(() => {
                  window.close();
                }, 500);
              } catch (error) {
                console.error('❌ [GoogleCallback] Error sending message to parent:', error);
                // Fallback: không đóng popup, để user tự đóng hoặc redirect
                setTimeout(() => {
                  if (user.role === 'admin') {
                    navigate('/dashboard');
                  } else {
                    navigate('/');
                  }
                }, 2000);
              }
            } else if (hasPopupFlag) {
              // Trường hợp 2: Mở trong tab mới nhưng có popup flag (từ verify email)
              // Sử dụng BroadcastChannel để gửi message về popup
              console.log('✅ [GoogleCallback] Tab mới với popup flag, using BroadcastChannel...');
              console.log('✅ [GoogleCallback] Token:', token ? 'Present' : 'Missing');
              console.log('✅ [GoogleCallback] User:', user);
              
              try {
                // Lưu token và user vào localStorage để popup có thể lấy
                localStorage.setItem('google_login_pending_token', token);
                localStorage.setItem('google_login_pending_user', JSON.stringify(user));
                localStorage.setItem('google_login_pending_time', Date.now().toString());
                console.log('💾 [GoogleCallback] Saved token to localStorage');
                
                // Gửi message qua BroadcastChannel
                const channel = new BroadcastChannel('google_login_channel');
                console.log('📡 [GoogleCallback] Created BroadcastChannel');
                
                // Gửi message ngay lập tức
                channel.postMessage({
                  type: 'GOOGLE_LOGIN_SUCCESS',
                  payload: { token, user }
                });
                console.log('✅ [GoogleCallback] BroadcastChannel message sent (first time)');
                
                // Gửi nhiều lần để đảm bảo popup nhận được
                let retryCount = 0;
                const retryInterval = setInterval(() => {
                  retryCount++;
                  channel.postMessage({
                    type: 'GOOGLE_LOGIN_SUCCESS',
                    payload: { token, user }
                  });
                  console.log(`✅ [GoogleCallback] BroadcastChannel message sent (retry ${retryCount})`);
                  
                  if (retryCount >= 5) {
                    clearInterval(retryInterval);
                    channel.close();
                  }
                }, 200);
                
                // Xóa flag sau 2 giây
                setTimeout(() => {
                  localStorage.removeItem('google_login_popup_active');
                  localStorage.removeItem('google_login_popup_timestamp');
                  sessionStorage.removeItem('pending_google_email');
                }, 2000);
                
                // ✅ QUAN TRỌNG: Tab mới chỉ cần gửi BroadcastChannel message
                // Trang chính (App.tsx) sẽ nhận message và tự động login
                // Tab này sẽ tự động đóng sau khi gửi message
                
                // Đợi trang chính nhận message (1 giây)
                setTimeout(() => {
                  // Thử đóng tab này
                  // Trang chính đã nhận message và tự động login
                  try {
                    window.close();
                  } catch (error) {
                    // Nếu không đóng được (tab không được mở bởi script), redirect về trang chính
                    // Trang chính đã tự động login rồi, nên chỉ cần redirect
                    window.location.replace('/');
                  }
                }, 1000);
                
              } catch (error) {
                console.error('❌ [GoogleCallback] Error using BroadcastChannel:', error);
                // Fallback: tự động login và redirect về trang chính
                dispatch(setCredentials({ token, user }));
                localStorage.setItem('auth_token', token);
                localStorage.setItem('auth_user', JSON.stringify(user));
                window.location.href = '/';
              }
            } else {
              // If callback opened in same tab (not popup), show the same SuccessPopup
              console.log('ℹ️ [GoogleCallback] Not in popup mode, showing success popup...');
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
        // Nếu không có code và không có token, có thể là user đã cancel hoặc có lỗi
        // Backend sẽ redirect về /auth/google/error với error parameter
        // Nếu đến đây mà không có code và không có token, có thể là trường hợp đặc biệt
        if (!code) {
          console.error('No authorization code or token found');
          setStatus('error');
          setErrorMessage('Không tìm thấy mã xác thực từ Google. Có thể bạn đã hủy đăng nhập.');
          
          if (window.opener && !window.opener.closed) {
            try {
              window.opener.postMessage({
                type: 'GOOGLE_LOGIN_ERROR',
                error: 'Không tìm thấy mã xác thực. Có thể bạn đã hủy đăng nhập.',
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
            
            // LUÔN gửi message về parent window (popup → main tab)
            if (window.opener && !window.opener.closed) {
              console.log('Sending success message to parent window...');
              try {
                window.opener.postMessage({
                  type: 'GOOGLE_LOGIN_SUCCESS',
                  payload: { token: backendToken, user: normalizedUser }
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
