import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../../../configs/api.config';
import './forgot-password.scss';

interface ResetPasswordFormData {
  email: string;
  newPassword: string;
  confirmPassword: string;
  otp?: string;
}

// Base validation schema
const baseSchema = yup.object({
  email: yup
    .string()
    .email('Email không hợp lệ')
    .required('Email là bắt buộc'),
  newPassword: yup
    .string()
    .min(6, 'Mật khẩu phải có ít nhất 6 ký tự')
    .required('Mật khẩu mới là bắt buộc'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('newPassword')], 'Mật khẩu xác nhận không khớp')
    .required('Xác nhận mật khẩu là bắt buộc'),
  otp: yup.string().optional()
});

const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [isOTPSent, setIsOTPSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [demoOTP, setDemoOTP] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
    watch
  } = useForm<ResetPasswordFormData>({
    resolver: yupResolver(baseSchema) as any
  });

  const emailValue = watch('email');

  // Countdown effect
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Gửi mã OTP
  const handleSendOTP = async () => {
    const email = getValues('email');
    if (!email || errors.email) {
      alert('Vui lòng nhập email hợp lệ trước');
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await authAPI.sendPasswordResetOTP(email);
      
      if (response.success) {
        setIsOTPSent(true);
        setDemoOTP(response.demoOTP || '');
        setCountdown(300); // 5 minutes
        console.log('🔑 Demo OTP:', response.demoOTP);
        alert('Mã OTP đã được gửi đến email của bạn!');
      }
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      alert(error.message || 'Lỗi khi gửi OTP');
    } finally {
      setIsLoading(false);
    }
  };

  // Gửi lại OTP
  const handleResendOTP = async () => {
    if (countdown > 0) return;
    await handleSendOTP();
  };
  // Submit form để đổi mật khẩu
  const onSubmit = async (data: ResetPasswordFormData) => {
    if (!isOTPSent) {
      alert('Vui lòng gửi mã OTP trước');
      return;
    }

    if (!data.otp || data.otp.length !== 6) {
      alert('Vui lòng nhập mã OTP 6 chữ số');
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await authAPI.verifyOTPAndResetPassword(
        data.email,
        data.otp,
        data.newPassword,
        data.confirmPassword
      );
      
      if (response.success) {
        alert('Đổi mật khẩu thành công! Bạn có thể đăng nhập với mật khẩu mới.');
        navigate('/login');
      }
    } catch (error: any) {
      console.error('Error resetting password:', error);
      alert(error.message || 'Có lỗi xảy ra khi đổi mật khẩu');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="forgot-password-page">
      <div className="forgot-password-container">
        <div className="header">
          <div className="logo">
            <span className="logo-icon">🔑</span>
            <span className="logo-text">Đặt Lại Mật Khẩu</span>
          </div>
        </div>

        <div className="form-content">
          <div className="title-section">
            <h1 className="title">Khôi phục mật khẩu</h1>
            <div className="title-decoration">
              <div className="decoration-line"></div>
              <span className="decoration-icon">🔐</span>
              <div className="decoration-line"></div>
            </div>
          </div>
          
          <p className="subtitle">
            Nhập thông tin để đặt lại mật khẩu mới cho tài khoản của bạn
          </p>

          {demoOTP && (
            <div className="demo-otp-notice">
              🧪 <strong>Demo:</strong> Mã OTP của bạn là: <code>{demoOTP}</code>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit as any)} className="forgot-password-form">
            {/* Email Field */}
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                Email đã đăng ký <span className="required">*</span>
              </label>
              <div className="input-wrapper">
                <input
                  id="email"
                  type="email"
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  placeholder="Nhập email đã đăng ký"
                  {...register('email')}
                />
                <span className="input-icon">📧</span>
              </div>
              {errors.email && (
                <span className="error-message">{errors.email.message}</span>
              )}
            </div>

            {/* New Password Field */}
            <div className="form-group">
              <label htmlFor="newPassword" className="form-label">
                Mật khẩu mới <span className="required">*</span>
              </label>
              <div className="input-wrapper">
                <input
                  id="newPassword"
                  type="password"
                  className={`form-input ${errors.newPassword ? 'error' : ''}`}
                  placeholder="Nhập mật khẩu mới"
                  {...register('newPassword')}
                />
                <span className="input-icon">🔒</span>
              </div>
              {errors.newPassword && (
                <span className="error-message">{errors.newPassword.message}</span>
              )}
            </div>

            {/* Confirm Password Field */}
            <div className="form-group">
              <label htmlFor="confirmPassword" className="form-label">
                Xác nhận mật khẩu <span className="required">*</span>
              </label>
              <div className="input-wrapper">
                <input
                  id="confirmPassword"
                  type="password"
                  className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                  placeholder="Nhập lại mật khẩu mới"
                  {...register('confirmPassword')}
                />
                <span className="input-icon">�</span>
              </div>
              {errors.confirmPassword && (
                <span className="error-message">{errors.confirmPassword.message}</span>
              )}
            </div>

            {/* Send OTP Button */}
            <button 
              type="button"
              onClick={handleSendOTP}
              className={`otp-btn ${isOTPSent ? 'sent' : ''} ${isLoading ? 'loading' : ''}`}
              disabled={isLoading || !emailValue}
            >
              {isLoading ? (
                <>
                  <div className="spinner"></div>
                  Đang gửi...
                </>
              ) : isOTPSent ? (
                '✓ Đã gửi OTP'
              ) : (
                '📤 Gửi mã OTP'
              )}
            </button>

            {/* OTP Field - Only show after OTP is sent */}
            {isOTPSent && (
              <div className="form-group otp-group">
                <label htmlFor="otp" className="form-label">
                  Mã OTP <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <input
                    id="otp"
                    type="text"
                    className={`form-input otp-input ${errors.otp ? 'error' : ''}`}
                    placeholder="000000"
                    maxLength={6}
                    {...register('otp')}
                  />
                  <span className="input-icon">�</span>
                </div>
                {errors.otp && (
                  <span className="error-message">{errors.otp.message}</span>
                )}
                
                <div className="countdown-info">
                  {countdown > 0 ? (
                    <span className="countdown-text">
                      Mã sẽ hết hạn sau: <strong>{Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}</strong>
                    </span>
                  ) : (
                    <span className="expired-text">Mã OTP đã hết hạn</span>
                  )}
                </div>

                <div className="resend-section">
                  <p>Không nhận được mã?</p>
                  <button 
                    type="button" 
                    className={`resend-btn ${countdown > 0 ? 'disabled' : ''}`}
                    onClick={handleResendOTP}
                    disabled={countdown > 0 || isLoading}
                  >
                    {countdown > 0 ? `Gửi lại sau ${countdown}s` : 'Gửi lại mã OTP'}
                  </button>
                </div>
              </div>
            )}

            {/* Submit Button - Only show after OTP is sent */}
            {isOTPSent && (
              <button 
                type="submit" 
                className={`submit-btn ${isLoading ? 'loading' : ''}`}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <div className="spinner"></div>
                    Đang xử lý...
                  </>
                ) : (
                  'Đặt lại mật khẩu'
                )}
              </button>
            )}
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
              <span>Mã OTP có hiệu lực trong 5 phút</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;