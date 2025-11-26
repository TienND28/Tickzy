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

  // Helper function để xử lý redirect sau login thành công
  const handleSuccessfulLogin = useCallback((user: any) => {
    // Kiểm tra xem có pending ticket purchase không
    const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
    if (pendingTicket) {
      try {
        const ticketData = JSON.parse(pendingTicket);
        sessionStorage.removeItem('pending_ticket_purchase');
        sessionStorage.removeItem('auth_return_url');
        
        // Chuyển đến trang checkout với thông tin vé đã lưu
        navigate("/checkout", { state: ticketData, replace: true });
        return;
      } catch (error) {
        console.error('Error parsing pending ticket data:', error);
      }
    }
    
    // Không có pending ticket -> redirect bình thường
    const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
    sessionStorage.removeItem('auth_return_url');
    navigate(returnUrl, { replace: true });
  }, [navigate]);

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
        ...safeFallback,
        ...profile,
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

      dispatch(setCredentials({ token }));
      return null;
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
          let shouldShowModal = false;
          
          // Nếu user cancel (access_denied hoặc user_cancelled)
          if (error === 'access_denied' || error === 'user_cancelled') {
            console.log('User cancelled Google login');
            errorMsg = 'Bạn đã hủy đăng nhập bằng Google';
            shouldShowModal = true; // Mở login modal khi user cancel
          } else {
            // Các error khác (thực sự có lỗi)
            errorMsg = `Đăng nhập thất bại: ${error}`;
            shouldShowModal = true;
          }
          
          // Không set error status cho user cancel để không hiển thị trang error
          if (error !== 'access_denied' && error !== 'user_cancelled') {
            setStatus('error');
            setErrorMessage(errorMsg);
          }
          
          // Xử lý popup mode (nếu đang ở trong popup)
          if (window.opener && !window.opener.closed) {
            // Nếu user cancel, gửi message để parent biết user đã cancel
            if (error === 'access_denied' || error === 'user_cancelled') {
              console.log('User cancelled - sending cancel message to parent');
              try {
                window.opener.postMessage({
                  type: 'GOOGLE_LOGIN_CANCELLED',
                  error: errorMsg
                }, '*');
              } catch (err) {
                console.error('Error sending cancel message:', err);
              }
              setTimeout(() => window.close(), 100);
            } else {
              // Chỉ gửi message cho các lỗi thực sự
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
            }
          } else {
            // User cancel: về trang chủ và mở login modal
            sessionStorage.removeItem('auth_return_url');
            setTimeout(() => {
              navigate('/', { replace: true });
              // Mở login modal sau khi đã về trang chủ
              setTimeout(() => openLoginModal(), 200);
            }, 100);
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
          
          // Lưu flag để biết đây là Google login pending
          sessionStorage.setItem('google_login_pending', 'true');
          sessionStorage.setItem('google_login_pending_email', email);
          
          // Xử lý popup mode - gửi message về parent window để thông báo cần verify email
          if (window.opener && !window.opener.closed) {
            try {
              window.opener.postMessage({
                type: 'GOOGLE_LOGIN_PENDING',
                email: email,
                message: 'Cần xác thực email trước khi đăng nhập'
              }, '*');
              console.log('✅ Sent pending message to parent window');
              
              // Đóng popup sau khi gửi message
              setTimeout(() => {
                window.close();
              }, 1000);
            } catch (err) {
              console.error('Error sending pending message:', err);
            }
          }
          
          return;
        }

        // Case 3: Direct token from backend (already processed)
        if (token && userParam) {
          // Kiểm tra xem có phải từ email verify không (từ backend redirect)
          const fromEmail = searchParams.get('from_email') === 'true';
          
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
            
            const hydratedUser = await hydrateUserProfile(token, user);
            const finalUser = hydratedUser || user;

            console.log('✅ [GoogleCallback] User logged in successfully:', finalUser?.email);
            console.log('✅ [GoogleCallback] From email verify:', fromEmail);
            
            // Check if this is popup mode
            const isPopup = window.opener && !window.opener.closed;
            
            // Kiểm tra xem có phải tab mới từ email verify không
            // Detect bằng cách:
            // 1. Có flag `from_email=true` trong URL (từ backend redirect sau khi verify email)
            // 2. Không có window.opener (không phải popup)
            // 3. Hoặc referrer là từ backend verify email (fallback)
            const isNewTabFromEmail = !isPopup && (
              fromEmail === true ||
              document.referrer.includes('/api/email/verify') ||
              document.referrer.includes('/api/auth/verify-email') ||
              document.referrer.includes('localhost:8000')
            );
            
            console.log('🔍 [GoogleCallback] Is popup:', isPopup);
            console.log('🔍 [GoogleCallback] Is new tab from email:', isNewTabFromEmail);
            
            // Xử lý popup mode
            if (isPopup) {
              console.log('✅ [GoogleCallback] Popup mode - sending success message to parent');
              try {
                window.opener.postMessage({
                  type: 'GOOGLE_LOGIN_SUCCESS',
                  payload: { token, user: finalUser || user }
                }, '*');
                console.log('✅ [GoogleCallback] Message sent successfully, closing popup...');

                // Đóng popup ngay lập tức
                setTimeout(() => {
                  window.close();
                }, 100);
              } catch (error) {
                console.error('Error sending message to parent:', error);
                // Navigate based on role
                const role = finalUser?.role || user.role;
                let redirectPath = '/';
                if (role === 'admin') {
                  redirectPath = '/admin/dashboard';
                } else {
                  // User và Organizer về homepage sau khi Google login
                  redirectPath = '/';
                }
                setTimeout(() => navigate(redirectPath), 2000);
              }
            } else if (isNewTabFromEmail) {
              // Tab mới từ email verify - tự động login và redirect ngay, không hiển thị trang thành công
              console.log('✅ [GoogleCallback] New tab from email verify - auto-login and redirect immediately');
              
              // Gửi thông tin login qua BroadcastChannel để các tab khác nhận được (nếu có)
              try {
                const channel = new BroadcastChannel('google_login_channel');
                channel.postMessage({
                  type: 'GOOGLE_LOGIN_SUCCESS',
                  payload: { token, user: finalUser || user }
                });
                setTimeout(() => channel.close(), 100);
              } catch (error) {
                console.warn('⚠️ [GoogleCallback] BroadcastChannel not available:', error);
              }
              
              // Redirect với logic xử lý pending ticket
              console.log('✅ [GoogleCallback] New tab from email - redirecting with pending ticket check');
              handleSuccessfulLogin(finalUser || user);
            } else {
              // Same tab - redirect với logic xử lý pending ticket  
              console.log('✅ [GoogleCallback] Same tab mode - redirecting with pending ticket check');
              handleSuccessfulLogin(finalUser || user);
            }
            return;
          } catch (parseError) {
            console.error('Error parsing user data:', parseError);
            setStatus('error');
            setErrorMessage('Lỗi xử lý dữ liệu người dùng');
            
            // Lấy returnUrl và redirect về trang parent
            const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
            sessionStorage.removeItem('auth_return_url');
            setTimeout(() => navigate(returnUrl), 3000);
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
            // Lấy returnUrl và redirect về trang parent
            const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
            sessionStorage.removeItem('auth_return_url');
            
            openLoginModal();
            setTimeout(() => navigate(returnUrl), 500);
          }
          return;
        }

        // Gọi API backend để xử lý callback
        setStatus('loading');
        console.log('Calling backend with code:', code);

        try {
          const response = await axiosClient.get(`/api/auth/google/callback?code=${code}&state=${state || ''}`);
          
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

            // QUAN TRỌNG: Normalize role từ backend sang frontend
            const frontendRole = normalizeRole(backendUser.role);
            
            console.log('🔄 [GoogleCallback] Role mapping:', {
              backendRole: backendUser.role,
              frontendRole: frontendRole,
              userId: userId
            });

            // Normalize user object với role đã được normalize
            const normalizedUser = {
              ...backendUser,
              id: userId || backendUser.id || backendUser._id,
              role: frontendRole, // Sử dụng role đã được normalize
            };

            // Xóa localStorage cũ trước khi lưu mới
            localStorage.removeItem('auth_token');
            localStorage.removeItem('auth_user');

            const hydratedUser = await hydrateUserProfile(backendToken, normalizedUser);
            const finalUser = hydratedUser || normalizedUser;
            
            setStatus('success');

            // Debug user object
            console.log('User object from backend:', finalUser);
            
            // Handle popup or same tab
            const isPopup = window.opener && !window.opener.closed;
            
            // Kiểm tra xem có phải tab mới từ email verify không
            // Detect bằng cách kiểm tra referrer hoặc URL params
            const isNewTabFromEmail = !isPopup && (
              document.referrer.includes('/api/email/verify') ||
              document.referrer.includes('/api/auth/verify-email') ||
              document.referrer.includes('localhost:8000') ||
              searchParams.get('from_email') === 'true'
            );
            
            console.log('Is popup:', isPopup);
            console.log('Is new tab from email:', isNewTabFromEmail);
            console.log('Referrer:', document.referrer);
            
            if (isPopup) {
              console.log('✅ [GoogleCallback] Popup mode - sending success message');
            window.opener.postMessage({
                type: 'GOOGLE_LOGIN_SUCCESS',
                payload: { token: backendToken, user: finalUser }
              }, '*');
              setTimeout(() => window.close(), 100);
            } else if (isNewTabFromEmail) {
              // Tab mới từ email verify - tự động login và redirect ngay, không hiển thị trang thành công
              console.log('✅ [GoogleCallback] New tab from email verify - auto-login and redirect immediately');
              
              // Gửi thông tin login qua BroadcastChannel để các tab khác nhận được (nếu có)
              try {
                const channel = new BroadcastChannel('google_login_channel');
                channel.postMessage({
                  type: 'GOOGLE_LOGIN_SUCCESS',
                payload: { token: backendToken, user: finalUser }
                });
                setTimeout(() => channel.close(), 100);
              } catch (error) {
                console.warn('⚠️ [GoogleCallback] BroadcastChannel not available:', error);
              }
              
              // Redirect về homepage ngay lập tức, không hiển thị trang thành công
              const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
              sessionStorage.removeItem('auth_return_url');
              
              console.log('✅ [GoogleCallback] Redirecting to homepage immediately:', returnUrl);
              navigate(returnUrl, { replace: true });
            } else {
              // Same tab - lấy returnUrl và redirect về trang parent ngay
              const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
              sessionStorage.removeItem('auth_return_url');
              
              console.log('✅ [GoogleCallback] Same tab mode - redirecting to parent page:', returnUrl);
              
              // Redirect về trang parent ngay lập tức
              navigate(returnUrl, { replace: true });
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
          // Lỗi thực sự: về trang chủ và mở login modal  
          const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
          sessionStorage.removeItem('auth_return_url');
          
          setTimeout(() => {
            navigate(returnUrl, { replace: true });
            // Mở login modal để user thử lại
            setTimeout(() => openLoginModal(), 200);
          }, 100);
        }
      }
    };

    handleGoogleCallback();
  }, [searchParams, navigate, dispatch, openLoginModal, handleSuccessfulLogin]);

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

            {status === 'success' && (searchParams.get('verified') === 'true' || searchParams.get('from_email') === 'true') && (
              <>
                <div style={{ fontSize: '48px', color: '#4caf50', marginBottom: '20px' }}>✅</div>
                <p style={{ color: '#4caf50', fontSize: '18px', fontWeight: 'bold' }}>Đăng nhập thành công!</p>
                <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>
                  Tài khoản của bạn đã được đăng nhập thành công.<br/>
                  <strong>Tab này sẽ tự động đóng trong giây lát...</strong>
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
                  Nếu tab không tự động đóng, vui lòng đóng tab này và quay lại tab trước đó.
                </p>
              </>
            )}

            {status === 'error' && (
              <>
                <div style={{ fontSize: '48px', color: '#f44336', marginBottom: '20px' }}>✗</div>
                <p style={{ color: '#f44336', fontSize: '18px', fontWeight: 'bold' }}>Đăng nhập thất bại!</p>
                <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>{errorMessage}</p>
                {errorMessage.includes('hủy đăng nhập') ? (
                  <>
                    <button
                      onClick={() => navigate('/', { replace: true })}
                      style={{
                        background: '#2196f3',
                        color: 'white',
                        border: 'none',
                        padding: '10px 20px',
                        borderRadius: '5px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        marginBottom: '10px'
                      }}
                    >
                      Về trang chủ
                    </button>
                    <p style={{ color: '#999', fontSize: '12px' }}>Hoặc tab này sẽ tự động đóng trong giây lát...</p>
                  </>
                ) : (
                  <p style={{ color: '#999', fontSize: '12px' }}>Đang chuyển về trang đăng nhập...</p>
                )}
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
          // Navigate based on role
          // Frontend và backend đều dùng 'attendee', không cần normalize
          const role = successUser?.role;
          
          if (role === 'admin') {
            navigate('/admin/dashboard');
          } else {
            // User và Organizer về homepage sau khi Google login
            navigate('/');
          }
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
