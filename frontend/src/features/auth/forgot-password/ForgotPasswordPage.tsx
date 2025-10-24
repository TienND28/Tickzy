import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Link } from 'react-router-dom';
import { authAPI } from '../../../configs/api.config';
import './forgot-password.scss';

// Validation schema
const forgotPasswordSchema = yup.object({
  email: yup
    .string()
    .email('Email không hợp lệ')
    .required('Email là bắt buộc'),
});

interface ForgotPasswordFormData {
  email: string;
}

const ForgotPasswordPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<ForgotPasswordFormData>({
    resolver: yupResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setIsLoading(true);
    
    try {
      const response = await authAPI.forgotPassword(data.email);
      
      if (response.success) {
        setEmailSent(true);
        startCountdown();
        console.log('Password reset email sent to:', data.email);
      } else {
        throw new Error(response.message || 'Có lỗi xảy ra');
      }
    } catch (error: any) {
      console.error('Error sending reset email:', error);
      alert(error.message || 'Có lỗi xảy ra. Vui lòng thử lại sau.');
    } finally {
      setIsLoading(false);
    }
  };

  const startCountdown = () => {
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleResendEmail = () => {
    if (countdown === 0) {
      const email = getValues('email');
      onSubmit({ email });
    }
  };

  if (emailSent) {
    return (
      <div className="forgot-password-page">
        <div className="forgot-password-container">
          <div className="header">
            <div className="logo">
              <span className="logo-icon">🎪</span>
              <span className="logo-text">EventHub</span>
            </div>
          </div>

          <div className="success-content">
            <div className="success-icon">
              <div className="icon-circle">
                ✉️
              </div>
            </div>
            
            <h1 className="title">Kiểm tra email của bạn</h1>
            
            <p className="description">
              Chúng tôi đã gửi link đặt lại mật khẩu đến email:
              <strong> {getValues('email')}</strong>
            </p>

            <div className="email-instructions">
              <div className="instruction-item">
                <span className="step-number">1</span>
                <span>Kiểm tra hộp thư đến và thư mục spam</span>
              </div>
              <div className="instruction-item">
                <span className="step-number">2</span>
                <span>Nhấp vào link trong email để đặt lại mật khẩu</span>
              </div>
              <div className="instruction-item">
                <span className="step-number">3</span>
                <span>Tạo mật khẩu mới và đăng nhập</span>
              </div>
            </div>

            <div className="resend-section">
              <p>Không nhận được email?</p>
              <button 
                type="button" 
                className={`resend-btn ${countdown > 0 ? 'disabled' : ''}`}
                onClick={handleResendEmail}
                disabled={countdown > 0}
              >
                {countdown > 0 ? `Gửi lại sau ${countdown}s` : 'Gửi lại email'}
              </button>
            </div>

            <div className="actions">
              <Link to="/login" className="back-to-login">
                ← Quay lại đăng nhập
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="forgot-password-page">
      <div className="forgot-password-container">
        <div className="header">
          <div className="logo">
            <span className="logo-icon">🔑</span>
            <span className="logo-text">Quên Mật Khẩu</span>
          </div>
        </div>

        <div className="form-content">
          <div className="title-section">
            <h1 className="title">Khôi phục tài khoản</h1>
            <div className="title-decoration">
              <div className="decoration-line"></div>
              <span className="decoration-icon">💫</span>
              <div className="decoration-line"></div>
            </div>
          </div>
          
          <p className="subtitle">
            Đừng lo lắng! Chỉ cần nhập email của bạn và chúng tôi sẽ gửi <br/>
            <strong className="highlight-text">link khôi phục mật khẩu</strong> ngay lập tức.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="forgot-password-form">
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                Email <span className="required">*</span>
              </label>
              <div className="input-wrapper">
                <input
                  id="email"
                  type="email"
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  placeholder="Nhập email của bạn"
                  {...register('email')}
                />
                <span className="input-icon">📧</span>
              </div>
              {errors.email && (
                <span className="error-message">{errors.email.message}</span>
              )}
            </div>

            <button 
              type="submit" 
              className={`submit-btn ${isLoading ? 'loading' : ''}`}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="spinner"></div>
                  Đang gửi...
                </>
              ) : (
                'Gửi link đặt lại mật khẩu'
              )}
            </button>
          </form>

          <div className="form-footer">
            <Link to="/login" className="back-link">
              ← Quay lại đăng nhập
            </Link>
            
            <div className="help-text">
              <p>Bạn chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link></p>
            </div>
          </div>
        </div>

        <div className="security-info">
          <div className="security-badge">
            <span className="security-icon">🔒</span>
            <div className="security-text">
              <strong>Bảo mật cao</strong>
              <span>Link đặt lại chỉ có hiệu lực trong 15 phút</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;