import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import './Email-verification.scss';

const EmailVerificationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  useEffect(() => {
    const handleEmailVerification = async () => {
      if (token) {
        console.log('🔄 [EmailVerification] Verifying email with token...');
        
        try {
          // Call verify email API
          const response = await fetch(`/api/auth/verify-email?token=${token}`, {
            method: 'GET',
            credentials: 'include'
          });
          
          const data = await response.json();
          
          if (data.status && data.message === "Email verified successfully") {
            console.log('✅ [EmailVerification] Email verified successfully');
            // Redirect to callback page với verified=true để trigger login flow
            navigate(`/auth/google/callback?verified=true&email=${email || 'verified'}`, { replace: true });
          } else if (data.message === "Email is already verified") {
            console.log('✅ [EmailVerification] Email already verified');
            // Redirect to callback page với verified=true
            navigate(`/auth/google/callback?verified=true&email=${email || 'verified'}`, { replace: true });
          } else {
            console.error('❌ [EmailVerification] Verification failed:', data.message);
            navigate(`/auth/google/callback?error=verification_failed&message=${encodeURIComponent(data.message || 'Verification failed')}`, { replace: true });
          }
        } catch (error) {
          console.error('❌ [EmailVerification] API error:', error);
          navigate(`/auth/google/callback?error=verification_failed&message=${encodeURIComponent('Network error')}`, { replace: true });
        }
      } else {
        console.error('❌ [EmailVerification] No token found in URL');
        navigate(`/auth/google/callback?error=no_token&message=${encodeURIComponent('No verification token found')}`, { replace: true });
      }
    };

    handleEmailVerification();
  }, [token, email, navigate]);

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