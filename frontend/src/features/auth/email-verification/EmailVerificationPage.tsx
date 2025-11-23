import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { verifyEmail } from '../../../services/emailService';
import './Email-verification.scss';

const EmailVerificationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  const verified = searchParams.get('verified');
  const emailParam = searchParams.get('email');

  useEffect(() => {
    const redirectWithStatus = (status: 'success' | 'error', message?: string) => {
      const params = new URLSearchParams();
      if (status === 'success') {
        params.set('email_verified', 'true');
      } else {
        params.set('email_verified', 'false');
        if (message) {
          params.set('error', message);
<<<<<<< HEAD
        }
      }
=======
            }
          }
>>>>>>> 90dca7ea5664c8aeb5b5372aa2e37b79e5ac140d
      navigate(`/?${params.toString()}`, { replace: true });
    };

    const verify = async () => {
      if (emailParam) {
        sessionStorage.setItem('verified_email', emailParam);
<<<<<<< HEAD
      }
=======
          }
>>>>>>> 90dca7ea5664c8aeb5b5372aa2e37b79e5ac140d

      try {
        if (verified === 'true') {
          redirectWithStatus('success');
          return;
        }
<<<<<<< HEAD

=======
        
>>>>>>> 90dca7ea5664c8aeb5b5372aa2e37b79e5ac140d
        if (!token) {
          redirectWithStatus('error', 'Thiếu mã xác thực email');
          return;
        }

        const result = await verifyEmail(token);
        if (result.status) {
          redirectWithStatus('success');
        } else {
          redirectWithStatus('error', result.message || 'Xác thực thất bại');
        }
      } catch (error: any) {
        redirectWithStatus('error', error.message || 'Không thể xác thực email');
      }
    };

    verify();
  }, [verified, token, emailParam, navigate]);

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