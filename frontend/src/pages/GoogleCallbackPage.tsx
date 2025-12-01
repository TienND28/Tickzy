import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../hooks/reduxHooks';
import { setCredentials } from '../features/auth/authSlice';
import { useAuthModal } from '../contexts/LoginModalContext';
import axiosClient from '../api/axiosClient';
import SuccessPopup from '../components/successPopup/SuccessPopup';
import { normalizeRole } from '../utils/roleUtils';
import { getUserProfile } from '../services/userService';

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

  // --- HELPER: Ép đóng cửa sổ ---
  const forceClose = () => {
    try {
      window.opener = null;
      window.open('', '_self');
      window.close();
    } catch (e) { console.log('Close blocked', e); }
  };

  // Helper function để xử lý redirect sau login thành công
  const handleSuccessfulLogin = useCallback((user: any) => {
    const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
    if (pendingTicket) {
      try {
        const ticketData = JSON.parse(pendingTicket);
        sessionStorage.removeItem('pending_ticket_purchase');
        sessionStorage.removeItem('auth_return_url');
        navigate("/checkout", { state: ticketData, replace: true });
        return;
      } catch (error) { console.error(error); }
    }
    const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
    sessionStorage.removeItem('auth_return_url');
    setSuccessUser(user);
    setShowSuccessPopup(true);
  }, [navigate]);

  // --- HELPER: Hydrate ---
  const hydrateUserProfile = useCallback(async (token: string, fallbackUser?: any) => {
    if (!token) return fallbackUser ?? null;
    try {
      // Đảm bảo token có trong localStorage để axiosClient gửi kèm Authorization header
      localStorage.setItem('auth_token', token);

      const profile: any = await getUserProfile();
      const safeFallback: any = fallbackUser || {};

      if (!profile && fallbackUser) {
        dispatch(setCredentials({ token, user: fallbackUser }));
        return fallbackUser;
      }

      const normalizedRole = normalizeRole(safeFallback.role || profile?.role);
      
      const hydratedUser = {
        ...safeFallback, ...profile,
        id: profile?.id || profile?._id || safeFallback.id,
        role: normalizedRole,
        avatar: profile?.avatar || safeFallback.avatar || safeFallback.picture || null,
        picture: profile?.avatar || profile?.picture || safeFallback.picture || safeFallback.avatar || null,
      };

      dispatch(setCredentials({ token, user: hydratedUser }));
      return hydratedUser;
    } catch (profileError) {
      console.warn('⚠️ [GoogleCallback] Không thể đồng bộ profile, fallback user object sẽ được dùng', profileError);
      if (fallbackUser) {
        dispatch(setCredentials({ token, user: fallbackUser }));
        return fallbackUser;
      }
      if (fallbackUser && !window.opener) dispatch(setCredentials({ token, user: fallbackUser }));
      return fallbackUser || null;
    }
  }, [dispatch]);

  useEffect(() => {
    const handleGoogleCallback = async () => {
      try {
        console.log('GoogleCallbackPage loaded');
        console.log('Current URL:', window.location.href);
        console.log('Search params:', searchParams.toString());
        
        // Lưu returnUrl nếu chưa có (trang parent trước khi redirect)
        // CHỈ lưu nếu không phải tab mới từ email verify
        const fromEmail = searchParams.get('from_email') === 'true';
        const currentReturnUrl = sessionStorage.getItem('auth_return_url');
        
        if (!currentReturnUrl && !fromEmail) {
          // Lấy từ referrer hoặc mặc định là trang chủ
          const referrer = document.referrer;
          const returnUrl = referrer && referrer.includes(window.location.origin) 
            ? new URL(referrer).pathname + new URL(referrer).search
            : '/';
          sessionStorage.setItem('auth_return_url', returnUrl);
          console.log('💾 Saved return URL:', returnUrl);
        }
        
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
          const isUserCancelled = error === 'access_denied' || error === 'user_cancelled';
          
          if (isUserCancelled) {
            if (window.opener) {
              try { 
                window.opener.postMessage({ type: 'GOOGLE_LOGIN_CANCELLED', shouldOpenLogin: true, error: 'User cancelled' }, '*'); 
              } catch(e){}
              setTimeout(() => forceClose(), 100);
            } else {
              sessionStorage.removeItem('auth_return_url');
              setTimeout(() => {
                navigate('/', { replace: true });
                setTimeout(() => openLoginModal(), 200);
              }, 100);
            }
            return;
          }
          
          // Các error khác (thực sự có lỗi)
          setStatus('error');
          setErrorMessage(`Đăng nhập thất bại: ${error}`);
          
          if (window.opener && !window.opener.closed) {
            try {
              window.opener.postMessage({
                type: 'GOOGLE_LOGIN_ERROR',
                error: error,
                shouldOpenLogin: true
              }, '*');
              setTimeout(() => window.close(), 300);
            } catch (err) {
              console.error('Error sending message:', err);
            }
          } else {
            sessionStorage.removeItem('auth_return_url');
            setTimeout(() => {
              navigate('/', { replace: true });
              setTimeout(() => openLoginModal(), 200);
            }, 100);
          }
          return;
        }

        // Case 1: Email verification success - Auto trigger Google login
        if (verified === 'true' && email) {
          console.log('Email verification successful for:', email);
          setStatus('success');
          setTimeout(() => { window.location.href = '/api/auth/google/start'; }, 1000);
          return;
        }

        // Case 2: Email verification pending
        if (email && !token && !verified) {
          console.log('Email verification pending for:', email);
          setStatus('pending');
          setPendingEmail(email);
          sessionStorage.setItem('google_login_pending', 'true');
          sessionStorage.setItem('google_login_pending_email', email);
          
          if (window.opener) {
            try { 
              window.opener.postMessage({ type: 'GOOGLE_LOGIN_PENDING', email, message: 'Cần xác thực email trước khi đăng nhập' }, '*'); 
            } catch(e){}
            setTimeout(() => window.close(), 1000);
          }
          return;
        }

        // Case 3: Direct token from backend (already processed)
        if (token && userParam) {
          // Kiểm tra xem có phải từ email verify không (từ backend redirect)
          const fromEmail = searchParams.get('from_email') === 'true';
          
          try {
            const parsedUser = JSON.parse(decodeURIComponent(userParam));
            let userId = parsedUser.id || parsedUser._id;
            if (typeof userId === 'object') userId = String(userId);
            const user = { ...parsedUser, id: userId };
            const hydratedUser = await hydrateUserProfile(token, user);
            const finalUser = hydratedUser || user;

            const isVerifyEmailFlow = fromEmail === true || document.referrer.includes('/verify');

            if (!isVerifyEmailFlow) {
              // Popup Mode: Xử lý ngầm rồi đóng
              localStorage.setItem('google_auth_sync', JSON.stringify({ token, user: finalUser, timestamp: Date.now() }));
              if (window.opener) try { window.opener.postMessage({ type: 'GOOGLE_LOGIN_SUCCESS', payload: { token, user: finalUser } }, '*'); } catch(e) {}
              setTimeout(forceClose, 10);
              return; 
            }
            
            // Tab Mới: Hiện UI
            setStatus('success');
            setSuccessUser(finalUser);
            handleSuccessfulLogin(finalUser);
          } catch (parseError) { 
            console.error('Error parsing user data:', parseError);
            setStatus('error'); 
            setErrorMessage('Lỗi xử lý dữ liệu'); 
          }
        }

        // Case 4: Authorization code (need to call backend)
        if (code && !token) {
           setStatus('loading');
           try {
             const response = await axiosClient.get(`/api/auth/google/callback?code=${code}&state=${state || ''}`);
             const responseData = response.data as any;
             if (responseData && responseData.success === false) throw new Error(responseData.message);

             const { token: backendToken, user: backendUser } = responseData;
             if (backendToken && backendUser) {
               const frontendRole = normalizeRole(backendUser.role);
               const normalizedUser = { ...backendUser, role: frontendRole };
               localStorage.removeItem('auth_token');
               const hydratedUser = await hydrateUserProfile(backendToken, normalizedUser);
               const finalUser = hydratedUser || normalizedUser;

               const isVerifyEmailFlow = fromEmail === true || document.referrer.includes('/verify');

               if (!isVerifyEmailFlow) {
                  // Popup Mode: Xử lý ngầm rồi đóng
                  localStorage.setItem('google_auth_sync', JSON.stringify({ token: backendToken, user: finalUser, timestamp: Date.now() }));
                  if (window.opener) try { window.opener.postMessage({ type: 'GOOGLE_LOGIN_SUCCESS', payload: { token: backendToken, user: finalUser } }, '*'); } catch(e){}
                  setTimeout(forceClose, 10);
                  return;
               }
               setStatus('success');
               setSuccessUser(finalUser);
               handleSuccessfulLogin(finalUser);
             }
           } catch (apiError: any) { 
             console.error('Backend API error:', apiError);
             setStatus('error'); 
             setErrorMessage(apiError.response?.data?.message || 'Lỗi kết nối server'); 
           }
        }
      } catch (error: any) { 
        console.error('Google callback error:', error);
        setStatus('error'); 
        setErrorMessage(error.response?.data?.message || error.message || 'Lỗi không xác định'); 
      }
    };

    handleGoogleCallback();
  }, [searchParams, navigate, dispatch, openLoginModal, handleSuccessfulLogin]);

  // Block render UI for popup success or user cancelled
  const token = searchParams.get('token');
  const userParam = searchParams.get('user');
  const fromEmail = searchParams.get('from_email') === 'true';
  const error = searchParams.get('error');
  const isUserCancelled = error === 'access_denied' || error === 'user_cancelled';
  const isVerifyEmailFlow = fromEmail === true || (typeof document !== 'undefined' && document.referrer.includes('/verify'));
  const isPopupSuccess = token && userParam && !isVerifyEmailFlow;

  if (isUserCancelled || isPopupSuccess) {
    return <div style={{background: 'white', height: '100vh', width: '100%'}}></div>;
  }

  const isPopup = typeof window !== 'undefined' && !!window.opener;

  return (
    <>
      <div style={{
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        height: '100vh', fontFamily: 'Arial, sans-serif', backgroundColor: '#f5f5f5',
        position: isPopup ? 'fixed' : 'relative', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999
      }}>
        <div style={{ textAlign: 'center', padding: '40px', backgroundColor: 'white', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', maxWidth: '500px', width: '90%' }}>
          
          {status === 'loading' && (
            <>
              <div style={{ width: '50px', height: '50px', border: '5px solid #f3f3f3', borderTop: '5px solid #667eea', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 20px' }}></div>
              <p style={{ color: '#666', fontSize: '16px' }}>Đang xử lý đăng nhập Google...</p>
              <p style={{ color: '#999', fontSize: '12px' }}>Vui lòng không đóng cửa sổ này...</p>
            </>
          )}

          {status === 'pending' && (
            <>
              <div style={{ fontSize: '48px', color: '#2196f3', marginBottom: '20px' }}>✉️</div>
              <p style={{ color: '#2196f3', fontSize: '18px', fontWeight: 'bold' }}>Cần xác thực email</p>
              <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>Đã gửi email đến: <strong>{pendingEmail}</strong></p>
              <button onClick={() => isPopup ? window.close() : navigate('/')} style={{ background: '#2196f3', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer' }}>{isPopup ? 'Đóng' : 'Về trang chủ'}</button>
            </>
          )}

          {status === 'success' && (
            <>
              <div style={{ fontSize: '48px', color: '#4caf50', marginBottom: '20px' }}>✅</div>
              <p style={{ color: '#4caf50', fontSize: '18px', fontWeight: 'bold' }}>Đăng nhập thành công!</p>
            </>
          )}

          {status === 'error' && (
            <>
              <div style={{ fontSize: '48px', color: '#f44336', marginBottom: '20px' }}>✗</div>
              <p style={{ color: '#f44336', fontSize: '18px', fontWeight: 'bold' }}>Đăng nhập thất bại</p>
              <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>{errorMessage}</p>
              <button onClick={() => { if(window.opener) window.close(); navigate('/'); }} style={{ background: '#2196f3', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer' }}>Về trang chủ</button>
            </>
          )}
        </div>
      </div>
      <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      
      {!isPopup && (
        <SuccessPopup 
          isOpen={showSuccessPopup} 
          onClose={() => {
            setShowSuccessPopup(false);
            const role = successUser?.role;
            if (role === 'admin') {
              navigate('/admin/dashboard');
            } else {
              navigate('/');
            }
          }} 
          title={successUser?.role === 'admin' ? 'Đăng nhập admin thành công!' : 'Đăng nhập thành công!'}
          message={successUser?.role === 'admin' ? 'Bạn được chuyển đến Dashboard' : 'Chào mừng bạn quay trở lại EventHub'}
          autoCloseMs={1500} 
          user={successUser} 
        />
      )}
    </>
  );
};

export default GoogleCallbackPage;
