import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { useAppDispatch } from '../../../hooks/reduxHooks';
import { loginUser } from '../authSlice';
import { verifyEmail } from '../../../services/emailService';
import './Email-verification.scss';

interface DecodedToken {
  userId: string;
  purpose: string;
  iat?: number;
  exp?: number;
}

const EmailVerificationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  useEffect(() => {
    const handleEmailVerification = async () => {
      // Lưu returnUrl nếu chưa có (trang parent trước khi redirect)
      const currentReturnUrl = sessionStorage.getItem('auth_return_url');
      if (!currentReturnUrl) {
        // Lấy từ referrer hoặc mặc định là trang chủ
        const referrer = document.referrer;
        const returnUrl = referrer && referrer.includes(window.location.origin) 
          ? new URL(referrer).pathname + new URL(referrer).search
          : '/';
        sessionStorage.setItem('auth_return_url', returnUrl);
        console.log('💾 [EmailVerification] Saved return URL:', returnUrl);
      }
      
      // Kiểm tra xem đã verify thành công chưa (từ backend redirect)
      const verified = searchParams.get('verified');
      const verifiedEmail = searchParams.get('email');
      
      if (verified === 'true' && token) {
        // Backend đã verify thành công và redirect về đây
        console.log('✅ [EmailVerification] Email already verified by backend:', verifiedEmail);
        
        // Decode token để lấy userId và email
        let userEmail = verifiedEmail || email || null;
        let userId = null;
        
        try {
          const decoded = jwtDecode<DecodedToken>(token);
          userId = decoded.userId;
          console.log('🔍 [EmailVerification] Decoded token - userId:', userId);
          
          // Nếu không có email từ URL params, thử lấy từ token
          if (!userEmail) {
            // Có thể token có email field
            if ((decoded as any).email) {
              userEmail = (decoded as any).email;
              console.log('🔍 [EmailVerification] Got email from token:', userEmail);
            }
          }
        } catch (decodeError) {
          console.error('❌ [EmailVerification] Error decoding token:', decodeError);
        }
        
        console.log('📧 [EmailVerification] Final email to save:', userEmail);
        
        // Fallback: Nếu vẫn không có email, thử lấy từ sessionStorage
        if (!userEmail) {
          const savedEmail = sessionStorage.getItem('pending_verification_email') || 
                           sessionStorage.getItem('google_login_pending_email') ||
                           sessionStorage.getItem('verified_email');
          if (savedEmail) {
            userEmail = savedEmail;
            console.log('🔄 [EmailVerification] Using fallback email from sessionStorage:', userEmail);
          }
        }
        
        // Kiểm tra xem có phải verify email từ Google login không
        // Detect từ:
        // 1. Query param `source=google` từ backend redirect
        // 2. sessionStorage (nếu cùng tab)
        const source = searchParams.get('source');
        const isGoogleLogin = source === 'google' || sessionStorage.getItem('google_login_pending') === 'true';
        
        if (isGoogleLogin) {
          // Nếu là từ Google login, tự động trigger Google login lại để hoàn tất flow
          console.log('✅ [EmailVerification] Email verified from Google login, auto-triggering Google login...');
          sessionStorage.removeItem('google_login_pending');
          sessionStorage.removeItem('google_login_pending_email');
          
          // Redirect về Google login để hoàn tất flow
          // Backend sẽ tự động login vào user đã verify nếu user có googleId
          window.location.href = `${window.location.protocol}//${window.location.hostname}:8000/api/auth/google/start`;
          return;
        }
        
        // Nếu không phải từ Google login, xử lý như bình thường
        sessionStorage.setItem('email_verified', 'true');
        if (userId) {
          sessionStorage.setItem('verified_userId', userId);
          console.log('💾 [EmailVerification] Saved userId to sessionStorage:', userId);
        }
        if (userEmail) {
          sessionStorage.setItem('verified_email', userEmail);
          console.log('💾 [EmailVerification] Saved email to sessionStorage:', userEmail);
        }
        
        // Kiểm tra xem có password tạm thời trong sessionStorage không (từ register)
        const passwordKey = `pending_login_password_${userEmail?.toLowerCase()}`;
        const savedPassword = sessionStorage.getItem(passwordKey);
        
        if (savedPassword && userEmail) {
          // Có password tạm thời - tự động login
          console.log('🔐 [EmailVerification] Found saved password, attempting auto-login...');
          
          try {
            // Gọi login API với email và password đã lưu
            const loginResult = await dispatch(loginUser({
              email: userEmail,
              password: savedPassword
            }));
            
            if (loginUser.fulfilled.match(loginResult)) {
              // Login thành công - xóa password khỏi sessionStorage
              sessionStorage.removeItem(passwordKey);
              sessionStorage.removeItem('pending_verification_email');
              console.log('✅ [EmailVerification] Auto-login successful!');
              
              // Lấy returnUrl và redirect về trang parent
              let returnUrl = sessionStorage.getItem('auth_return_url') || '/';
              sessionStorage.removeItem('auth_return_url');
              
              // Redirect về homepage với thông tin đã login
              navigate(returnUrl, { replace: true });
              return;
            } else {
              // Login thất bại - xóa password và redirect về homepage với login modal
              console.warn('⚠️ [EmailVerification] Auto-login failed, redirecting to login modal');
              sessionStorage.removeItem(passwordKey);
              sessionStorage.removeItem('pending_verification_email');
              
              let returnUrl = sessionStorage.getItem('auth_return_url') || '/';
              sessionStorage.removeItem('auth_return_url');
              
              navigate(`${returnUrl}?email_verified=true&auto_login=true`, { replace: true });
              return;
            }
          } catch (loginError) {
            console.error('❌ [EmailVerification] Auto-login error:', loginError);
            // Xóa password và redirect về homepage với login modal
            sessionStorage.removeItem(passwordKey);
            sessionStorage.removeItem('pending_verification_email');
            
            let returnUrl = sessionStorage.getItem('auth_return_url') || '/';
            sessionStorage.removeItem('auth_return_url');
            
            navigate(`${returnUrl}?email_verified=true&auto_login=true`, { replace: true });
            return;
          }
        } else {
          // Không có password tạm thời - redirect về homepage với login modal
          console.log('ℹ️ [EmailVerification] No saved password found, redirecting to login modal');
          
          // Lấy returnUrl và redirect về trang parent
          // Nếu không có returnUrl (tab mới từ email), redirect về homepage
          let returnUrl = sessionStorage.getItem('auth_return_url') || '/';
          
          // Đảm bảo returnUrl là trang chủ để auto-login hoạt động đúng
          if (returnUrl !== '/') {
            console.log('🔄 [EmailVerification] Forcing returnUrl to homepage for auto-login');
            returnUrl = '/';
          }
          
          sessionStorage.removeItem('auth_return_url');
          
          console.log('✅ [EmailVerification] Email verified by backend, redirecting to homepage with auto-login:', returnUrl);
          
          // Redirect về homepage với thông tin verify thành công - FORCE auto_login=true
          navigate(`${returnUrl}?email_verified=true&auto_login=true`, { replace: true });
          return;
        }
      }
      
      // Nếu chưa verify, gọi API verify
      if (!token) {
        console.error('❌ [EmailVerification] No token found in URL');
        navigate('/?error=no_token&message=' + encodeURIComponent('No verification token found'), { replace: true });
        return;
      }

      console.log('🔄 [EmailVerification] Verifying email with token...');
      
      try {
        // Gọi API verify email - đúng endpoint: /api/email/verify/:token
        const verifyResult = await verifyEmail(token);
          
        if (verifyResult.status) {
          console.log('✅ [EmailVerification] Email verified successfully');
          
          // Decode token để lấy userId và email
          let userEmail = email || null;
          let userId = null;
          
          try {
            const decoded = jwtDecode<DecodedToken>(token);
            userId = decoded.userId;
            console.log('🔍 [EmailVerification] Decoded token - userId:', userId);
            
            // Nếu không có email từ URL params, thử lấy từ token
            if (!userEmail) {
              // Có thể token có email field
              if ((decoded as any).email) {
                userEmail = (decoded as any).email;
                console.log('🔍 [EmailVerification] Got email from token:', userEmail);
              }
            }
          } catch (decodeError) {
            console.error('❌ [EmailVerification] Error decoding token:', decodeError);
          }
          
          console.log('📧 [EmailVerification] Final email to save:', userEmail);
          
          // Fallback: Nếu vẫn không có email, thử lấy từ sessionStorage
          if (!userEmail) {
            const savedEmail = sessionStorage.getItem('pending_verification_email') || 
                             sessionStorage.getItem('google_login_pending_email') ||
                             sessionStorage.getItem('verified_email');
            if (savedEmail) {
              userEmail = savedEmail;
              console.log('🔄 [EmailVerification] Using fallback email from sessionStorage:', userEmail);
            }
          }
          
          // Kiểm tra xem có phải verify email từ Google login không
          // Detect từ:
          // 1. Query param `source=google` từ backend redirect (nếu có)
          // 2. sessionStorage (nếu cùng tab)
          const source = searchParams.get('source');
          const isGoogleLogin = source === 'google' || sessionStorage.getItem('google_login_pending') === 'true';
          
          if (isGoogleLogin) {
            // Nếu là từ Google login, tự động trigger Google login lại để hoàn tất flow
            console.log('✅ [EmailVerification] Email verified from Google login, auto-triggering Google login...');
            sessionStorage.removeItem('google_login_pending');
            sessionStorage.removeItem('google_login_pending_email');
            
            // Redirect về Google login để hoàn tất flow
            // Backend sẽ tự động login vào user đã verify nếu user có googleId
            window.location.href = `${window.location.protocol}//${window.location.hostname}:8000/api/auth/google/start`;
            return;
          }
          
          // Nếu không phải từ Google login, xử lý như bình thường
          sessionStorage.setItem('email_verified', 'true');
          if (userId) {
            sessionStorage.setItem('verified_userId', userId);
            console.log('💾 [EmailVerification] Saved userId to sessionStorage:', userId);
          }
          if (userEmail) {
            sessionStorage.setItem('verified_email', userEmail);
            console.log('💾 [EmailVerification] Saved email to sessionStorage:', userEmail);
          }
          
          // Kiểm tra xem có password tạm thời trong sessionStorage không (từ register)
          const passwordKey = `pending_login_password_${userEmail?.toLowerCase()}`;
          const savedPassword = sessionStorage.getItem(passwordKey);
          
          if (savedPassword && userEmail) {
            // Có password tạm thời - tự động login
            console.log('🔐 [EmailVerification] Found saved password, attempting auto-login...');
            
            try {
              // Gọi login API với email và password đã lưu
              const loginResult = await dispatch(loginUser({
                email: userEmail,
                password: savedPassword
              }));
              
              if (loginUser.fulfilled.match(loginResult)) {
                // Login thành công - xóa password khỏi sessionStorage
                sessionStorage.removeItem(passwordKey);
                sessionStorage.removeItem('pending_verification_email');
                console.log('✅ [EmailVerification] Auto-login successful!');
                
                // Lấy returnUrl và redirect về trang parent
                let returnUrl = sessionStorage.getItem('auth_return_url') || '/';
                sessionStorage.removeItem('auth_return_url');
                
                // Redirect về homepage với thông tin đã login
                navigate(returnUrl, { replace: true });
                return;
              } else {
                // Login thất bại - xóa password và redirect về homepage với login modal
                console.warn('⚠️ [EmailVerification] Auto-login failed, redirecting to login modal');
                sessionStorage.removeItem(passwordKey);
                sessionStorage.removeItem('pending_verification_email');
                
                let returnUrl = sessionStorage.getItem('auth_return_url') || '/';
                sessionStorage.removeItem('auth_return_url');
                
                navigate(`${returnUrl}?email_verified=true&auto_login=true`, { replace: true });
                return;
              }
            } catch (loginError) {
              console.error('❌ [EmailVerification] Auto-login error:', loginError);
              // Xóa password và redirect về homepage với login modal
              sessionStorage.removeItem(passwordKey);
              sessionStorage.removeItem('pending_verification_email');
              
              let returnUrl = sessionStorage.getItem('auth_return_url') || '/';
              sessionStorage.removeItem('auth_return_url');
              
              navigate(`${returnUrl}?email_verified=true&auto_login=true`, { replace: true });
              return;
            }
          } else {
            // Không có password tạm thời - redirect về homepage với login modal
            console.log('ℹ️ [EmailVerification] No saved password found, redirecting to login modal');
            
            // Lấy returnUrl và redirect về trang parent
            // Nếu không có returnUrl (tab mới từ email), redirect về homepage
            let returnUrl = sessionStorage.getItem('auth_return_url') || '/';
            
            // Đảm bảo returnUrl là trang chủ để auto-login hoạt động đúng
            if (returnUrl !== '/') {
              console.log('🔄 [EmailVerification] Forcing returnUrl to homepage for auto-login');
              returnUrl = '/';
            }
            
            sessionStorage.removeItem('auth_return_url');
            
            console.log('✅ [EmailVerification] Email verified by API, redirecting to homepage with auto-login:', returnUrl);
            
            // Redirect về homepage với thông tin verify thành công - FORCE auto_login=true
            navigate(`${returnUrl}?email_verified=true&auto_login=true`, { replace: true });
          }
        } else {
          console.error('❌ [EmailVerification] Verification failed:', verifyResult.message);
          navigate('/?error=verification_failed&message=' + encodeURIComponent(verifyResult.message || 'Verification failed'), { replace: true });
        }
      } catch (error: any) {
        console.error('❌ [EmailVerification] API error:', error);
        const errorMessage = error.message || 'Network error';
        navigate('/?error=verification_failed&message=' + encodeURIComponent(errorMessage), { replace: true });
      }
    };

    handleEmailVerification();
  }, [token, email, navigate, dispatch, searchParams]);

  // Hiển thị loading khi đang redirect
  return (
    <div className="email-verification-page">
      <div className="verification-container">
        <div className="loading-content">
          <div className="spinner-large"></div>
          <h2>Đang xử lý...</h2>
          <p>Vui lòng chờ trong giây lát</p>
        </div>
      </div>
    </div>
  );
};

export default EmailVerificationPage;