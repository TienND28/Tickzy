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
  
  // State quản lý UI
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'pending'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successUser, setSuccessUser] = useState<any>(null);
  const [pendingEmail, setPendingEmail] = useState('');

  // --- HELPER: Ép đóng cửa sổ (Logic từ Code Mới) ---
  const forceClose = () => {
    try {
      console.log('🔒 Force closing popup...');
      window.opener = null;
      window.open('', '_self');
      window.close();
    } catch (e) { 
      console.log('Close blocked', e); 
    }
  };

  // --- HELPER: Xử lý redirect sau login (Logic từ Code Cũ + Mới) ---
  const handleSuccessfulLogin = useCallback((user: any) => {
    // 1. Kiểm tra vé đang mua dở
    const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
    if (pendingTicket) {
      try {
        const ticketData = JSON.parse(pendingTicket);
        sessionStorage.removeItem('pending_ticket_purchase');
        sessionStorage.removeItem('auth_return_url');
        
        navigate("/checkout", { state: ticketData, replace: true });
        return;
      } catch (error) {
        console.error('Error parsing pending ticket data:', error);
      }
    }
    
    // 2. Redirect thông thường
    const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
    sessionStorage.removeItem('auth_return_url');
    
    // Hiển thị popup chào mừng rồi mới redirect
    setSuccessUser(user);
    setShowSuccessPopup(true);
  }, [navigate]);

  // --- HELPER: Hydrate Profile (Logic từ Code Mới - An toàn cho Redux) ---
  const hydrateUserProfile = useCallback(async (token: string, fallbackUser?: any) => {
    if (!token) return fallbackUser ?? null;

    try {
      localStorage.setItem('auth_token', token);
      const profile: any = await getUserProfile();
      const safeFallback: any = fallbackUser || {};

      if (!profile && fallbackUser) {
        // Chỉ dispatch Redux nếu KHÔNG PHẢI là popup (để tránh conflict state giữa 2 tab)
        if (!window.opener && window.name !== 'google_login_popup') {
           dispatch(setCredentials({ token, user: fallbackUser }));
        }
        return fallbackUser;
      }

      const normalizedRole = normalizeRole(safeFallback.role || profile?.role);
      const hydratedUser = {
        ...safeFallback,
        ...profile,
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
      console.warn('⚠️ [GoogleCallback] Profile sync failed, using fallback');
      if (fallbackUser && !window.opener) {
        dispatch(setCredentials({ token, user: fallbackUser }));
      }
      return fallbackUser;
    }
  }, [dispatch]);

  // --- MAIN LOGIC EFFECT ---
  useEffect(() => {
    const handleGoogleCallback = async () => {
      try {
        console.log('🚀 GoogleCallbackPage processing...');
        
        // Lấy params
        const token = searchParams.get('token');
        const userParam = searchParams.get('user');
        const email = searchParams.get('email');
        const verified = searchParams.get('verified');
        const code = searchParams.get('code');
        const error = searchParams.get('error');
        const state = searchParams.get('state');
        const fromEmail = searchParams.get('from_email') === 'true';

        // 1. Xử lý lỗi
        if (error) {
           let errorMsg = 'Đăng nhập thất bại';
           if (error === 'access_denied' || error === 'user_cancelled') {
             errorMsg = 'Bạn đã hủy đăng nhập bằng Google';
           } else {
             errorMsg = `Lỗi: ${error}`;
           }
           
           setStatus('error');
           setErrorMessage(errorMsg);

           // Gửi tin nhắn lỗi cho Parent nếu là popup
           if (window.opener) {
             try { 
               window.opener.postMessage({ type: 'GOOGLE_LOGIN_ERROR', error: errorMsg }, '*'); 
               setTimeout(forceClose, 2000); // Đợi user đọc lỗi chút rồi đóng
             } catch(e){}
           }
           return;
        }

        // 2. Case: Verify Email Thành Công (Tự động login)
        if (verified === 'true' && email) {
           setStatus('success');
           // Auto redirect để bắt đầu flow login lại
           setTimeout(() => {
             window.location.href = '/api/auth/google/start';
           }, 1500);
           return;
        }

        // 3. Case: Pending Email (Cần xác thực)
        if (email && !token && !verified) {
           setStatus('pending');
           setPendingEmail(email);
           
           // Nếu là popup, báo cho parent biết
           if (window.opener) {
             try {
                window.opener.postMessage({ type: 'GOOGLE_LOGIN_PENDING', email }, '*');
             } catch(e){}
           }
           return;
        }

        // 4. Case: Có Token trực tiếp (Direct)
        if (token && userParam) {
          try {
            const parsedUser = JSON.parse(decodeURIComponent(userParam));
            let userId = parsedUser.id || parsedUser._id;
            if (typeof userId === 'object') userId = String(userId);
            
            const user = { ...parsedUser, id: userId };
            const hydratedUser = await hydrateUserProfile(token, user);
            const finalUser = hydratedUser || user;

            setStatus('success');
            setSuccessUser(finalUser);

            // [LOGIC QUAN TRỌNG TỪ CODE MỚI]
            // Kiểm tra xem có phải flow verify email không
            const isVerifyEmailFlow = fromEmail === true || document.referrer.includes('/verify');

            if (!isVerifyEmailFlow) {
              // ==> ĐÂY LÀ POPUP MODE
              console.log('✅ Treating as Popup Login');
              
              // 1. Sync LocalStorage (Fix quan trọng)
              localStorage.setItem('google_auth_sync', JSON.stringify({
                token, user: finalUser, timestamp: Date.now()
              }));
              
              // 2. PostMessage
              if (window.opener) {
                try {
                    window.opener.postMessage({
                        type: 'GOOGLE_LOGIN_SUCCESS',
                        payload: { token, user: finalUser }
                    }, '*');
                } catch(e) {}
              }
              
              // 3. Ép đóng sau 500ms để user kịp nhìn thấy tích xanh
              setTimeout(forceClose, 500);
              return; 
            }
            
            // ==> ĐÂY LÀ TAB MỚI (Verify Email Flow)
            handleSuccessfulLogin(finalUser);
            
          } catch (parseError) { 
            setStatus('error'); 
            setErrorMessage('Lỗi xử lý dữ liệu người dùng');
          }
        }

        // 5. Case: Auth Code (Cần gọi Backend đổi code lấy token)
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
               
               // Xóa token cũ
               localStorage.removeItem('auth_token');
               
               const hydratedUser = await hydrateUserProfile(backendToken, normalizedUser);
               const finalUser = hydratedUser || normalizedUser;
               
               setStatus('success');
               setSuccessUser(finalUser);

               // [LOGIC QUAN TRỌNG TỪ CODE MỚI]
               const isVerifyEmailFlow = fromEmail === true || document.referrer.includes('/verify');

               if (!isVerifyEmailFlow) {
                  // ==> POPUP MODE
                  localStorage.setItem('google_auth_sync', JSON.stringify({
                    token: backendToken, user: finalUser, timestamp: Date.now()
                  }));
                  
                  if (window.opener) {
                    try { 
                      window.opener.postMessage({ 
                        type: 'GOOGLE_LOGIN_SUCCESS', 
                        payload: { token: backendToken, user: finalUser } 
                      }, '*'); 
                    } catch(e){}
                  }
                  
                  setTimeout(forceClose, 500);
                  return;
               }

               // ==> NORMAL REDIRECT
               handleSuccessfulLogin(finalUser);
             }
           } catch (apiError: any) {
             setStatus('error');
             setErrorMessage(apiError.response?.data?.message || apiError.message || 'Lỗi kết nối đến server');
           }
        }

      } catch (error: any) {
        setStatus('error');
        setErrorMessage('Có lỗi không xác định xảy ra');
      }
    };

    handleGoogleCallback();
  }, [searchParams, navigate, dispatch, handleSuccessfulLogin, hydrateUserProfile]);

  // Kiểm tra popup để render giao diện phù hợp (Logic hiển thị từ Code Cũ)
  // Nhưng vẫn cho phép hiển thị nếu đang loading/success để user thấy phản hồi
  const isPopup = typeof window !== 'undefined' && !!window.opener;

  return (
    <>
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontFamily: 'Arial, sans-serif',
        backgroundColor: '#f5f5f5',
        // Đảm bảo đè lên mọi thứ nếu là popup
        position: isPopup ? 'fixed' : 'relative',
        top: 0, left: 0, right: 0, bottom: 0,
        zIndex: 9999
      }}>
        <div style={{ textAlign: 'center', padding: '40px', backgroundColor: 'white', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', maxWidth: '500px', width: '90%' }}>
          
          {/* TRẠNG THÁI LOADING */}
          {status === 'loading' && (
            <>
              <div style={{
                width: '50px', height: '50px',
                border: '5px solid #f3f3f3', borderTop: '5px solid #667eea',
                borderRadius: '50%', animation: 'spin 1s linear infinite',
                margin: '0 auto 20px'
              }}></div>
              <p style={{ color: '#666', fontSize: '16px' }}>Đang xử lý đăng nhập Google...</p>
              <p style={{ color: '#999', fontSize: '12px' }}>Vui lòng không đóng cửa sổ này...</p>
            </>
          )}

          {/* TRẠNG THÁI PENDING VERIFY EMAIL (Từ Code Cũ) */}
          {status === 'pending' && (
            <>
              <div style={{ fontSize: '48px', color: '#2196f3', marginBottom: '20px' }}>✉️</div>
              <p style={{ color: '#2196f3', fontSize: '18px', fontWeight: 'bold' }}>Cần xác thực email</p>
              <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>
                Chúng tôi đã gửi email xác thực đến:<br/>
                <strong>{pendingEmail}</strong>
              </p>
              <p style={{ color: '#666', fontSize: '12px', marginBottom: '20px' }}>
                Vui lòng kiểm tra email và nhấp vào link xác thực.
              </p>
              {/* Nút đóng thủ công cho popup */}
              <button
                onClick={() => isPopup ? window.close() : navigate('/')}
                style={{
                  background: '#2196f3', color: 'white', border: 'none',
                  padding: '10px 20px', borderRadius: '5px', cursor: 'pointer'
                }}
              >
                {isPopup ? 'Đóng cửa sổ' : 'Về trang chủ'}
              </button>
            </>
          )}

          {/* TRẠNG THÁI SUCCESS (Kết hợp UI Cũ + Nút Force Close của Mới) */}
          {status === 'success' && (
            <>
              <div style={{ fontSize: '48px', color: '#4caf50', marginBottom: '20px' }}>✅</div>
              <p style={{ color: '#4caf50', fontSize: '18px', fontWeight: 'bold' }}>Đăng nhập thành công!</p>
              <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>
                Cửa sổ này sẽ tự động đóng trong giây lát...
              </p>
              <div style={{
                width: '30px', height: '30px',
                border: '3px solid #f3f3f3', borderTop: '3px solid #4caf50',
                borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 20px'
              }}></div>
              
              {/* Nút Cứu Cánh (Từ Code Mới) - phòng khi auto close hỏng */}
              <button 
                  onClick={forceClose}
                  style={{
                    marginTop: 10, padding: '8px 16px', 
                    background: '#f5f5f5', border: '1px solid #ccc', borderRadius: 4, 
                    cursor: 'pointer', fontSize: '12px', color: '#666'
                  }}>
                  Đóng ngay lập tức
              </button>
            </>
          )}

          {/* TRẠNG THÁI ERROR (Từ Code Cũ) */}
          {status === 'error' && (
            <>
              <div style={{ fontSize: '48px', color: '#f44336', marginBottom: '20px' }}>✗</div>
              <p style={{ color: '#f44336', fontSize: '18px', fontWeight: 'bold' }}>Đăng nhập thất bại!</p>
              <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>{errorMessage}</p>
              
              <button
                onClick={() => isPopup ? window.close() : navigate('/', { replace: true })}
                style={{
                  background: '#2196f3', color: 'white', border: 'none',
                  padding: '10px 20px', borderRadius: '5px', cursor: 'pointer'
                }}
              >
                {isPopup ? 'Đóng cửa sổ' : 'Về trang chủ'}
              </button>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>

      {/* Success Popup chỉ dùng khi không phải là Popup Mode (để chuyển trang mượt mà) */}
      {!isPopup && (
        <SuccessPopup
          isOpen={showSuccessPopup}
          onClose={() => {
            setShowSuccessPopup(false);
            const role = successUser?.role;
            if (role === 'admin') navigate('/admin/dashboard');
            else navigate('/');
          }}
          title={successUser?.role === 'admin' ? 'Đăng nhập admin thành công!' : 'Đăng nhập thành công!'}
          message={successUser?.role === 'admin' ? 'Đang chuyển đến Dashboard...' : 'Chào mừng bạn quay trở lại EventHub'}
          autoCloseMs={1500}
          user={successUser}
        />
      )}
    </>
  );
};

export default GoogleCallbackPage;