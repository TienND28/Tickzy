import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../../../configs/api.config';
import './forgot-password.scss';

const isValidEmail = (email: string): boolean => {
  // Kiểm tra format cơ bản: phải có @ và dấu chấm
  const basicEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!basicEmailRegex.test(email)) {
    return false;
  }
  
  // Tách phần domain (sau dấu @)
  const domain = email.split('@')[1];
  if (!domain) return false;
  
  // Các quy tắc kiểm tra domain
  const domainRules = {
    // Phải có ít nhất một dấu chấm
    hasDot: domain.includes('.'),
    // Phần cuối (TLD) phải có ít nhất 2 ký tự
    validTLD: domain.split('.').pop()?.length! >= 2,
    // Không được có hai dấu chấm liên tiếp
    noConsecutiveDots: !domain.includes('..'),
    // Chỉ được chứa ký tự hợp lệ
    validChars: /^[a-zA-Z0-9.-]+$/.test(domain),
    // Không được bắt đầu hoặc kết thúc bằng dấu chấm hoặc gạch ngang
    validStartEnd: !domain.startsWith('.') && !domain.endsWith('.') && 
                   !domain.startsWith('-') && !domain.endsWith('-')
  };
  
  return Object.values(domainRules).every(rule => rule);
};

interface ResetPasswordFormData {
  emailOrUsername: string; // Chấp nhận cả email và username
  newPassword: string;
  confirmPassword: string;
  otp?: string;
}

// Validation function for email or username
const isValidEmailOrUsername = (value: string): boolean => {
  if (!value) return false;
  
  // Nếu chứa @ thì phải là email hợp lệ
  if (value.includes('@')) {
    return isValidEmail(value);
  }
  
  // Nếu không có @ thì coi như username (admin, organize, user, etc.)
  // Username phải có ít nhất 3 ký tự
  return value.length >= 3;
};

// Base validation schema
const baseSchema = yup.object({
  emailOrUsername: yup
    .string()
    .required('Email hoặc tên đăng nhập là bắt buộc')
    .test('valid-email-or-username', 'Email/tên đăng nhập không hợp lệ', (value) => {
      if (!value) return false;
      return isValidEmailOrUsername(value);
    }),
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
  const [accountNotFound, setAccountNotFound] = useState<string | null>(null);
  
  // Custom Alert State
  const [customAlert, setCustomAlert] = useState<{
    show: boolean;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  }>({
    show: false,
    message: '',
    type: 'info'
  });
  
  // Real-time validation states
  const [validationErrors, setValidationErrors] = useState<{
    emailOrUsername?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
    watch
  } = useForm<ResetPasswordFormData>({
    resolver: yupResolver(baseSchema) as any
  });

  const emailOrUsernameValue = watch('emailOrUsername');
  const passwordValue = watch('newPassword');
  const confirmPasswordValue = watch('confirmPassword');

  // Custom Alert Function
  const showAlert = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setCustomAlert({ show: true, message, type });
    setTimeout(() => {
      setCustomAlert({ show: false, message: '', type: 'info' });
    }, 4000);
  };

  // Countdown effect
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Real-time form validation
  useEffect(() => {
    const newErrors: typeof validationErrors = {};

    // Email/Username validation
    if (emailOrUsernameValue !== undefined) {
      if (!emailOrUsernameValue) {
        newErrors.emailOrUsername = 'Vui lòng nhập email hoặc tên đăng nhập';
      } else if (!isValidEmailOrUsername(emailOrUsernameValue)) {
        newErrors.emailOrUsername = 'Email/tên đăng nhập không hợp lệ';
      }
    }

    // Password validation
    if (passwordValue !== undefined) {
      if (!passwordValue) {
        newErrors.newPassword = 'Vui lòng nhập mật khẩu mới';
      } else if (passwordValue.length < 6) {
        newErrors.newPassword = 'Mật khẩu phải có ít nhất 6 ký tự';
      }
    }

    // Confirm password validation
    if (confirmPasswordValue !== undefined) {
      if (!confirmPasswordValue) {
        newErrors.confirmPassword = 'Vui lòng nhập xác nhận mật khẩu';
      } else if (passwordValue && confirmPasswordValue !== passwordValue) {
        newErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
      }
    }

    setValidationErrors(newErrors);
  }, [emailOrUsernameValue, passwordValue, confirmPasswordValue]);

  // Check if account exists when emailOrUsername changes
  useEffect(() => {
    const checkAccount = async () => {
      if (emailOrUsernameValue && emailOrUsernameValue.length >= 3) {
        try {
          const response = await authAPI.checkEmailExists(emailOrUsernameValue);
          if (!response.exists) {
            setAccountNotFound('Tài khoản này không tồn tại trong hệ thống');
          } else {
            setAccountNotFound(null);
          }
        } catch (error) {
          // Ignore error for now
        }
      }
    };

    const debounceTimer = setTimeout(checkAccount, 500);
    return () => clearTimeout(debounceTimer);
  }, [emailOrUsernameValue]);

  // Gửi mã OTP
  const handleSendOTP = async () => {
    const emailOrUsername = getValues('emailOrUsername');
    
    // Validation tách biệt cho từng case
    if (!emailOrUsername) {
      showAlert('Vui lòng nhập email hoặc tên đăng nhập', 'error');
      return;
    }
    
    // Kiểm tra format
    if (errors.emailOrUsername || validationErrors.emailOrUsername || !isValidEmailOrUsername(emailOrUsername)) {
      showAlert('Email/tên đăng nhập không hợp lệ', 'error');
      return;
    }
    
    // Kiểm tra tài khoản có tồn tại
    if (accountNotFound) {
      showAlert('Tài khoản này không tồn tại trong hệ thống', 'warning');
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await authAPI.sendPasswordResetOTP(emailOrUsername);
      
      if (response.success) {
        setIsOTPSent(true);
        setDemoOTP(response.demoOTP || '');
        setCountdown(300); // 5 minutes
        console.log('🔑 Demo OTP:', response.demoOTP);
        showAlert('Mã OTP đã được gửi đến email của bạn!', 'success');
      }
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      showAlert(error.message || 'Lỗi khi gửi OTP', 'error');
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
    // Validation mật khẩu
    if (data.newPassword !== data.confirmPassword) {
      showAlert('Mật khẩu và xác nhận mật khẩu không khớp', 'error');
      return;
    }

    if (!isOTPSent) {
      showAlert('Vui lòng gửi mã OTP trước', 'warning');
      return;
    }

    if (!data.otp || data.otp.length !== 6) {
      showAlert('Vui lòng nhập mã OTP 6 chữ số', 'error');
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await authAPI.verifyOTPAndResetPassword(
        data.emailOrUsername, // Sử dụng emailOrUsername thay vì email
        data.otp,
        data.newPassword,
        data.confirmPassword
      );
      
      if (response.success) {
        showAlert('Đổi mật khẩu thành công! Bạn có thể đăng nhập với mật khẩu mới.', 'success');
        setTimeout(() => navigate('/login'), 2000);
      }
    } catch (error: any) {
      console.error('Error resetting password:', error);
      showAlert(error.message || 'Có lỗi xảy ra khi đổi mật khẩu', 'error');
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

          {/* Custom Alert */}
          {customAlert.show && (
            <div className={`custom-alert alert-${customAlert.type}`}>
              <span className="alert-message">{customAlert.message}</span>
              <button 
                className="alert-close" 
                onClick={() => setCustomAlert({ show: false, message: '', type: 'info' })}
              >
                ×
              </button>
            </div>
          )}

          {demoOTP && (
            <div className="demo-otp-notice">
              🧪 <strong>Demo:</strong> Mã OTP của bạn là: <code>{demoOTP}</code>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit as any)} className="forgot-password-form">
            {/* Email/Username Field */}
            <div className="form-group">
              <label htmlFor="emailOrUsername" className="form-label">
                Email hoặc tên đăng nhập <span className="required">*</span>
              </label>
              <div className="input-wrapper">
                <input
                  id="emailOrUsername"
                  type="text"
                  className={`form-input ${errors.emailOrUsername ? 'error' : ''}`}
                  placeholder="Nhập email hoặc tên đăng nhập (admin, organize, user...)"
                  {...register('emailOrUsername')}
                />
                <span className="input-icon">�</span>
              </div>
              {errors.emailOrUsername && (
                <span className="error-message">{errors.emailOrUsername.message}</span>
              )}
              {!errors.emailOrUsername && validationErrors.emailOrUsername && emailOrUsernameValue && (
                <div className="realtime-error">
                  ⚠️ {validationErrors.emailOrUsername}
                </div>
              )}
              {accountNotFound && (
                <div className="account-not-found-warning">
                  ⚠️ {accountNotFound}
                </div>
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
              {!errors.newPassword && validationErrors.newPassword && passwordValue && (
                <div className="realtime-error">
                  ⚠️ {validationErrors.newPassword}
                </div>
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
                <span className="input-icon">🔐</span>
              </div>
              {errors.confirmPassword && (
                <span className="error-message">{errors.confirmPassword.message}</span>
              )}
              {!errors.confirmPassword && validationErrors.confirmPassword && confirmPasswordValue && (
                <div className="realtime-error">
                  ⚠️ {validationErrors.confirmPassword}
                </div>
              )}
            </div>

            {/* Send OTP Button */}
            <button 
              type="button"
              onClick={handleSendOTP}
              className={`otp-btn ${isOTPSent ? 'sent' : ''} ${isLoading ? 'loading' : ''}`}
              disabled={
                isLoading || 
                !emailOrUsernameValue || 
                !!accountNotFound ||
                !!validationErrors.emailOrUsername ||
                !!errors.emailOrUsername
              }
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