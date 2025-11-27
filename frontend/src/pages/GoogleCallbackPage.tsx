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

  // --- HELPER: Redirect ---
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
      localStorage.setItem('auth_token', token);
      const profile: any = await getUserProfile();
      const safeFallback: any = fallbackUser || {};
      const normalizedRole = normalizeRole(safeFallback.role || profile?.role);
      
      const hydratedUser = {
        ...safeFallback, ...profile,
        id: profile?.id || profile?._id || safeFallback.id,
        role: normalizedRole,
        avatar: profile?.avatar || safeFallback.avatar || safeFallback.picture || null,
        picture: profile?.avatar || profile?.picture || safeFallback.picture || safeFallback.avatar || null,
      };

      if (!window.opener && window.name !== 'google_login_popup') {
        dispatch(setCredentials({ token, user: hydratedUser }));
      }
      return hydratedUser;
    } catch (profileError) {
      if (fallbackUser && !window.opener) dispatch(setCredentials({ token, user: fallbackUser }));
      return fallbackUser;
    }
  }, [dispatch]);

  // --- MAIN LOGIC ---
  useEffect(() => {
    const handleGoogleCallback = async () => {
      try {
        const token = searchParams.get('token');
        const userParam = searchParams.get('user');
        const email = searchParams.get('email');
        const verified = searchParams.get('verified');
        const code = searchParams.get('code');
        const error = searchParams.get('error');
        const state = searchParams.get('state');
        const fromEmail = searchParams.get('from_email') === 'true';

        // -----------------------------------------------------------
        // 1. XỬ LÝ LỖI (SỬA LẠI: Đóng bất chấp)
        // -----------------------------------------------------------
        if (error) {
           const isUserCancelled = error === 'access_denied' || error === 'user_cancelled';
           
           if (isUserCancelled) {
             console.log('User cancelled -> Closing popup immediately');
             // Cố gắng báo tin nếu còn kết nối
             if (window.opener) {
               try { 
                 window.opener.postMessage({ 
                   type: 'GOOGLE_LOGIN_CANCELLED', 
                   shouldOpenLogin: true,
                   error: 'User cancelled' 
                 }, '*'); 
               } catch(e){}
             }
             
             // [QUAN TRỌNG] Đóng ngay lập tức, không cần check window.opener
             forceClose(); 
             return;
           }

           // Chỉ hiện lỗi nếu KHÔNG PHẢI là do user hủy
           setStatus('error');
           setErrorMessage(`Lỗi: ${error}`);
           return;
        }

        // 2. Các case thành công/pending giữ nguyên...
        if (verified === 'true' && email) {
           setStatus('success');
           setTimeout(() => { window.location.href = '/api/auth/google/start'; }, 1000);
           return;
        }

        if (email && !token && !verified) {
           setStatus('pending');
           setPendingEmail(email);
           if (window.opener) try { window.opener.postMessage({ type: 'GOOGLE_LOGIN_PENDING', email }, '*'); } catch(e){}
           return;
        }

        if (token && userParam) {
          try {
            const parsedUser = JSON.parse(decodeURIComponent(userParam));
            let userId = parsedUser.id || parsedUser._id;
            if (typeof userId === 'object') userId = String(userId);
            const user = { ...parsedUser, id: userId };
            const hydratedUser = await hydrateUserProfile(token, user);
            const finalUser = hydratedUser || user;

            const isVerifyEmailFlow = fromEmail === true || document.referrer.includes('/verify');

            if (!isVerifyEmailFlow) {
              localStorage.setItem('google_auth_sync', JSON.stringify({ token, user: finalUser, timestamp: Date.now() }));
              if (window.opener) try { window.opener.postMessage({ type: 'GOOGLE_LOGIN_SUCCESS', payload: { token, user: finalUser } }, '*'); } catch(e) {}
              setTimeout(forceClose, 10);
              return; 
            }
            
            setStatus('success');
            setSuccessUser(finalUser);
            handleSuccessfulLogin(finalUser);
          } catch (parseError) { setStatus('error'); setErrorMessage('Lỗi xử lý dữ liệu'); }
        }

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
                  localStorage.setItem('google_auth_sync', JSON.stringify({ token: backendToken, user: finalUser, timestamp: Date.now() }));
                  if (window.opener) try { window.opener.postMessage({ type: 'GOOGLE_LOGIN_SUCCESS', payload: { token: backendToken, user: finalUser } }, '*'); } catch(e){}
                  setTimeout(forceClose, 10);
                  return;
               }
               setStatus('success');
               setSuccessUser(finalUser);
               handleSuccessfulLogin(finalUser);
             }
           } catch (apiError: any) { setStatus('error'); setErrorMessage(apiError.response?.data?.message || 'Lỗi kết nối server'); }
        }
      } catch (error: any) { setStatus('error'); setErrorMessage('Lỗi không xác định'); }
    };

    handleGoogleCallback();
  }, [searchParams, navigate, dispatch, handleSuccessfulLogin, hydrateUserProfile]);

  // [QUAN TRỌNG] Chặn render UI nếu phát hiện lỗi access_denied ngay từ searchParams
  // Điều này ngăn chặn việc "nháy" màn hình đỏ trước khi window.close() kịp chạy
  const currentError = searchParams.get('error');
  if (currentError === 'access_denied' || currentError === 'user_cancelled') {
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
              <p style={{ color: '#666', fontSize: '16px' }}>Đang xử lý...</p>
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
              <p style={{ color: '#4caf50', fontSize: '18px', fontWeight: 'bold' }}>Thành công!</p>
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
        <SuccessPopup isOpen={showSuccessPopup} onClose={() => { setShowSuccessPopup(false); navigate('/'); }} title="Đăng nhập thành công!" message="Chào mừng bạn quay lại" autoCloseMs={1500} user={successUser} />
      )}
    </>
  );
};

export default GoogleCallbackPage;