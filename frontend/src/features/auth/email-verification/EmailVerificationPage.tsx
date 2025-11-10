import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import './Email-verification.scss';

const EmailVerificationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  useEffect(() => {
    // Nếu có token, redirect về GooglePendingPage để xử lý verify và auto-login
    // GooglePendingPage sẽ tự động verify email và tự động login
    if (token) {
      console.log('🔄 [EmailVerification] Redirecting to GooglePendingPage with token...');
      // Redirect về GooglePendingPage với token và email
      const params = new URLSearchParams();
      params.set('token', token);
      if (email) {
        params.set('email', email);
      }
      navigate(`/auth/google/pending?${params.toString()}`, { replace: true });
    } else {
      // Không có token, hiển thị error
      console.error('❌ [EmailVerification] No token found in URL');
    }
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