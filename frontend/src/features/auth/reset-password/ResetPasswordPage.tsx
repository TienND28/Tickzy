import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authAPI } from '../../../configs/api.config';
import './Reset-password.scss';

// Validation schema
const resetPasswordSchema = yup.object({
  password: yup
    .string()
    .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
    .matches(/(?=.*[a-z])/, 'Mật khẩu phải có ít nhất 1 chữ thường')
    .matches(/(?=.*[A-Z])/, 'Mật khẩu phải có ít nhất 1 chữ hoa')
    .matches(/(?=.*\d)/, 'Mật khẩu phải có ít nhất 1 số')
    .matches(/(?=.*[@$!%*?&])/, 'Mật khẩu phải có ít nhất 1 ký tự đặc biệt')
    .required('Mật khẩu là bắt buộc'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Xác nhận mật khẩu không khớp')
    .required('Xác nhận mật khẩu là bắt buộc'),
});

interface ResetPasswordFormData {
  password: string;
  confirmPassword: string;
}

const ResetPasswordPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isValidToken, setIsValidToken] = useState<boolean | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<ResetPasswordFormData>({
    resolver: yupResolver(resetPasswordSchema),
  });

  const password = watch('password');

  useEffect(() => {
    // Verify token when component mounts
    const verifyToken = async () => {
      if (!token) {
        setIsValidToken(false);
        return;
      }

      try {
        const response = await authAPI.verifyResetToken(token);
        if (response.success) {
          setIsValidToken(true);
        } else {
          setIsValidToken(false);
        }
      } catch (error) {
        console.error('Token verification failed:', error);
        setIsValidToken(false);
      }
    };

    verifyToken();
  }, [token]);

  const onSubmit = async (data: ResetPasswordFormData) => {
    if (!token) return;
    
    setIsLoading(true);
    
    try {
      const response = await authAPI.resetPassword(token, data.password);
      
      if (response.success) {
        setIsSuccess(true);
        console.log('Password reset successful');
        
        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } else {
        throw new Error(response.message || 'Có lỗi xảy ra');
      }
    } catch (error: any) {
      console.error('Error resetting password:', error);
      alert(error.message || 'Có lỗi xảy ra. Vui lòng thử lại sau.');
    } finally {
      setIsLoading(false);
    }
  };

  const getPasswordStrength = (password: string) => {
    if (!password) return { strength: 0, label: '', color: '' };
    
    let score = 0;
    if (password.length >= 8) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[@$!%*?&]/.test(password)) score++;
    
    const levels = [
      { strength: 0, label: 'Rất yếu', color: '#ef4444' },
      { strength: 1, label: 'Yếu', color: '#f97316' },
      { strength: 2, label: 'Trung bình', color: '#eab308' },
      { strength: 3, label: 'Khá', color: '#84cc16' },
      { strength: 4, label: 'Mạnh', color: '#22c55e' },
      { strength: 5, label: 'Rất mạnh', color: '#10b981' },
    ];
    
    return levels[score];
  };

  // Loading state while verifying token
  if (isValidToken === null) {
    return (
      <div className="reset-password-page">
        <div className="reset-password-container">
          <div className="loading-content">
            <div className="spinner-large"></div>
            <h2>Đang xác thực...</h2>
            <p>Vui lòng chờ trong giây lát</p>
          </div>
        </div>
      </div>
    );
  }

  // Invalid token state
  if (!isValidToken) {
    return (
      <div className="reset-password-page">
        <div className="reset-password-container">
          <div className="error-content">
            <div className="error-icon">❌</div>
            <h1>Link không hợp lệ</h1>
            <p>Link đặt lại mật khẩu đã hết hạn hoặc không đúng.</p>
            <div className="error-actions">
              <Link to="/forgot-password" className="primary-btn">
                Gửi lại link đặt lại
              </Link>
              <Link to="/login" className="secondary-btn">
                Quay lại đăng nhập
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Success state
  if (isSuccess) {
    return (
      <div className="reset-password-page">
        <div className="reset-password-container">
          <div className="success-content">
            <div className="success-icon">
              <div className="icon-circle">
                ✅
              </div>
            </div>
            
            <h1 className="title">Đặt lại mật khẩu thành công!</h1>
            
            <p className="description">
              Mật khẩu của bạn đã được cập nhật. Bạn sẽ được chuyển đến trang đăng nhập sau 3 giây.
            </p>

            <div className="actions">
              <Link to="/login" className="primary-btn">
                Đăng nhập ngay
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const passwordStrength = getPasswordStrength(password || '');

  return (
    <div className="reset-password-page">
      <div className="reset-password-container">
        <div className="header">
          <div className="logo">
            <span className="logo-icon">🔐</span>
            <span className="logo-text">Đặt Lại Mật Khẩu</span>
          </div>
        </div>

        <div className="form-content">
          <div className="title-section">
            <h1 className="title">Tạo mật khẩu mới</h1>
            <div className="title-decoration">
              <div className="decoration-line"></div>
              <span className="decoration-icon">✨</span>
              <div className="decoration-line"></div>
            </div>
          </div>
          
          <p className="subtitle">
            {email ? (
              <>
                Vui lòng tạo mật khẩu mới cho tài khoản <br/>
                <strong className="email-highlight">{email}</strong>
              </>
            ) : (
              <>Tạo mật khẩu mới an toàn cho tài khoản của bạn</>
            )}
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="reset-password-form">
            <div className="form-group">
              <label htmlFor="password" className="form-label">
                Mật khẩu mới <span className="required">*</span>
              </label>
              <div className="input-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input ${errors.password ? 'error' : ''}`}
                  placeholder="Nhập mật khẩu mới"
                  {...register('password')}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              
              {password && (
                <div className="password-strength">
                  <div className="strength-bar">
                    <div 
                      className="strength-fill" 
                      style={{ 
                        width: `${(passwordStrength.strength / 5) * 100}%`,
                        backgroundColor: passwordStrength.color 
                      }}
                    ></div>
                  </div>
                  <span 
                    className="strength-label" 
                    style={{ color: passwordStrength.color }}
                  >
                    {passwordStrength.label}
                  </span>
                </div>
              )}
              
              {errors.password && (
                <span className="error-message">{errors.password.message}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword" className="form-label">
                Xác nhận mật khẩu <span className="required">*</span>
              </label>
              <div className="input-wrapper">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                  placeholder="Nhập lại mật khẩu mới"
                  {...register('confirmPassword')}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              {errors.confirmPassword && (
                <span className="error-message">{errors.confirmPassword.message}</span>
              )}
            </div>

            <div className="password-requirements">
              <h4>Yêu cầu mật khẩu:</h4>
              <ul>
                <li className={password && password.length >= 8 ? 'valid' : ''}>
                  Ít nhất 8 ký tự
                </li>
                <li className={password && /[a-z]/.test(password) ? 'valid' : ''}>
                  Có chữ thường (a-z)
                </li>
                <li className={password && /[A-Z]/.test(password) ? 'valid' : ''}>
                  Có chữ hoa (A-Z)
                </li>
                <li className={password && /\d/.test(password) ? 'valid' : ''}>
                  Có số (0-9)
                </li>
                <li className={password && /[@$!%*?&]/.test(password) ? 'valid' : ''}>
                  Có ký tự đặc biệt (@$!%*?&)
                </li>
              </ul>
            </div>

            <button 
              type="submit" 
              className={`submit-btn ${isLoading ? 'loading' : ''}`}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="spinner"></div>
                  Đang cập nhật...
                </>
              ) : (
                'Cập nhật mật khẩu'
              )}
            </button>
          </form>

          <div className="form-footer">
            <Link to="/login" className="back-link">
              ← Quay lại đăng nhập
            </Link>
          </div>
        </div>

        <div className="security-info">
          <div className="security-badge">
            <span className="security-icon">🔒</span>
            <div className="security-text">
              <strong>Bảo mật cao</strong>
              <span>Mật khẩu được mã hóa an toàn</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;