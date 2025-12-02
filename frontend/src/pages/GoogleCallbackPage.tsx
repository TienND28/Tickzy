import React, { useLayoutEffect, useState, useCallback } from 'react';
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
  
  // State quản lý UI cho Tab Mới
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showSuccessUI, setShowSuccessUI] = useState(false);
  const [successUser, setSuccessUser] = useState<any>(null);

  // --- HELPER: Ép đóng cửa sổ ---
  const forceClose = () => {
    try {
      window.opener = null;
      window.open('', '_self');
      window.close();
    } catch (e) { console.log('Close blocked', e); }
  };

  // --- HELPER: Logic Login thành công cho Tab Mới ---
  const handleTabRedirect = useCallback((user: any) => {
     setShowSuccessUI(true);
     setSuccessUser(user);
     setTimeout(() => {
        const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
        sessionStorage.removeItem('auth_return_url');
        navigate(returnUrl, { replace: true });
     }, 1500);
  }, [navigate]);

  // --- HELPER: Hydrate Profile ---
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

  // --- MAIN LOGIC (Dùng useLayoutEffect để chạy sớm nhất có thể) ---
  useLayoutEffect(() => {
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

        // 1. XỬ LÝ LỖI (SỬA LẠI LOGIC CHẶN HIỆN LOGIN FORM)
        if (error) {
           const isUserCancelled = error === 'access_denied' || error === 'user_cancelled';
           
           // Logic check: Nếu là popup (có opener HOẶC kích thước cửa sổ nhỏ)
           // Kích thước < 600px width thường là popup login
           const isLikelyPopup = window.opener || window.innerWidth < 800;

           if (isLikelyPopup) {
             // Gửi tin nhắn nếu còn kết nối
             if (window.opener) {
               try { 
                 window.opener.postMessage({ 
                   type: isUserCancelled ? 'GOOGLE_LOGIN_CANCELLED' : 'GOOGLE_LOGIN_ERROR', 
                   shouldOpenLogin: true, 
                   error: isUserCancelled ? 'User cancelled' : error 
                 }, '*'); 
               } catch(e){}
             }
             
             // QUAN TRỌNG: Đóng ngay lập tức, không bao giờ redirect về Home
             forceClose(); 
             return;
           }

           // Chỉ hiện lỗi nếu là Tab Lớn (Full tab)
           setIsError(true);
           setErrorMessage(isUserCancelled ? 'Bạn đã hủy đăng nhập' : `Lỗi: ${error}`);
           return;
        }

        // 2. Case: Verify Email Thành Công
        if (verified === 'true' && email) {
           setTimeout(() => { window.location.href = '/api/auth/google/start'; }, 500);
           return;
        }

        // 3. Case: Pending Email
        if (email && !token && !verified) {
           setIsError(true); // Hiện UI thông báo
           setErrorMessage(`Vui lòng kiểm tra email: ${email}`);
           if (window.opener) try { window.opener.postMessage({ type: 'GOOGLE_LOGIN_PENDING', email }, '*'); } catch(e){}
           return;
        }

        // 4. Case: Có Token (Direct)
        if (token && userParam) {
          try {
            const parsedUser = JSON.parse(decodeURIComponent(userParam));
            const userId = (typeof parsedUser.id === 'object' ? String(parsedUser.id) : parsedUser.id) || parsedUser._id;
            const user = { ...parsedUser, id: userId };
            
            const hydratedUser = await hydrateUserProfile(token, user);
            const finalUser = hydratedUser || user;

            const isVerifyEmailFlow = fromEmail === true || document.referrer.includes('/verify');

            if (!isVerifyEmailFlow) {
              // ==> POPUP MODE
              localStorage.setItem('google_auth_sync', JSON.stringify({ token, user: finalUser, timestamp: Date.now() }));
              if (window.opener) try { window.opener.postMessage({ type: 'GOOGLE_LOGIN_SUCCESS', payload: { token, user: finalUser } }, '*'); } catch(e) {}
              
              forceClose();
              return; 
            }
            
            // ==> TAB MỚI
            handleTabRedirect(finalUser);
          } catch (parseError) { setIsError(true); setErrorMessage('Lỗi xử lý dữ liệu'); }
        }

        // 5. Case: Auth Code
        if (code && !token) {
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
                  // ==> POPUP MODE
                  localStorage.setItem('google_auth_sync', JSON.stringify({ token: backendToken, user: finalUser, timestamp: Date.now() }));
                  if (window.opener) try { window.opener.postMessage({ type: 'GOOGLE_LOGIN_SUCCESS', payload: { token: backendToken, user: finalUser } }, '*'); } catch(e){}
                  
                  forceClose();
                  return;
               }
               // ==> TAB MỚI
               handleTabRedirect(finalUser);
             }
           } catch (apiError: any) { setIsError(true); setErrorMessage(apiError.response?.data?.message || 'Lỗi kết nối server'); }
        }
      } catch (error: any) { setIsError(true); setErrorMessage('Lỗi không xác định'); }
    };

    handleGoogleCallback();
  }, [searchParams, navigate, dispatch, handleTabRedirect, hydrateUserProfile]);

  // =========================================================================
  // GIAO DIỆN (RENDER)
  // =========================================================================

  const errorParam = searchParams.get('error');
  
  // Logic phát hiện Popup mạnh mẽ hơn:
  // 1. Có window.opener
  // 2. HOẶC chiều rộng cửa sổ nhỏ hơn 800px (Popup login thường khoảng 500-600px)
  const isLikelyPopup = (typeof window !== 'undefined' && (!!window.opener || window.innerWidth < 800));

  // Chặn UI tuyệt đối cho Popup (Trừ khi cần báo check mail hoặc lỗi hệ thống)
  // Nếu là Cancel -> Tuyệt đối không render gì cả
  if (errorParam === 'access_denied' || errorParam === 'user_cancelled') {
      return null;
  }

  // Nếu là Popup và không có lỗi cụ thể (đang loading hoặc success ngầm) -> Render Null
  if (isLikelyPopup && !isError && !errorParam) {
      return null; 
  }

  return (
    <>
      <div style={{
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        height: '100vh', fontFamily: 'Arial, sans-serif', backgroundColor: '#f5f5f5'
      }}>
        <div style={{ textAlign: 'center', padding: '40px', backgroundColor: 'white', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', maxWidth: '500px', width: '90%' }}>
          
          {isError ? (
             <>
               <div style={{ fontSize: '48px', color: '#f44336', marginBottom: '20px' }}>✗</div>
               <p style={{ color: '#f44336', fontSize: '18px', fontWeight: 'bold' }}>Thông báo</p>
               <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>{errorMessage}</p>
               
               {/* Nút đóng thông minh: Nếu là popup thì đóng window, nếu tab thường thì về home */}
               <button 
                 onClick={() => { isLikelyPopup ? forceClose() : navigate('/'); }} 
                 style={{ background: '#2196f3', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer' }}
               >
                 {isLikelyPopup ? 'Đóng cửa sổ này' : 'Về trang chủ'}
               </button>
             </>
          ) : (
             <>
                <div style={{ width: '50px', height: '50px', border: '5px solid #f3f3f3', borderTop: '5px solid #667eea', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 20px' }}></div>
                <p style={{ color: '#666' }}>Đang xử lý...</p>
             </>
          )}

        </div>
      </div>
      <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      
      {!isLikelyPopup && (
        <SuccessPopup isOpen={showSuccessUI} onClose={() => { setShowSuccessUI(false); navigate('/'); }} title="Đăng nhập thành công!" message="Chào mừng bạn quay lại" autoCloseMs={1500} user={successUser} />
      )}
    </>
  );
};

export default GoogleCallbackPage;