import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../hooks/reduxHooks";
import { loginWithMock, setCredentials } from "../authSlice";
import GoogleLoginButton from "../../../components/GoogleLoginButton/GoogleLoginButton";
import SuccessPopup from "../../../components/SuccessPopup/SuccessPopup";
import "./LoginPage.scss";

type FormData = {
  email: string;
  password: string;
};

interface LoginPageProps {
  onSuccess?: () => void;
  onSwitchToRegister?: () => void;
  onSwitchToForgotPassword?: () => void;
}

const schema = yup
  .object({
    email: yup.string().required("Bắt buộc"), // Bỏ email format validation
    password: yup.string().min(6, "Tối thiểu 6 ký tự").required("Bắt buộc"),
  })
  .required();

const LoginPage: React.FC<LoginPageProps> = ({ 
  onSuccess, 
  onSwitchToRegister, 
  onSwitchToForgotPassword 
}) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const auth = useAppSelector((s) => s.auth);
  const [showPassword, setShowPassword] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successUser, setSuccessUser] = useState<any>(null);

  // Prevent scroll events on modal overlay
  useEffect(() => {
    const preventDefault = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    };

    const modalOverlay = document.querySelector('.login-modal-overlay');
    if (modalOverlay) {
      modalOverlay.addEventListener('wheel', preventDefault, { passive: false });
      modalOverlay.addEventListener('touchmove', preventDefault, { passive: false });
      modalOverlay.addEventListener('scroll', preventDefault, { passive: false });
      
      return () => {
        modalOverlay.removeEventListener('wheel', preventDefault);
        modalOverlay.removeEventListener('touchmove', preventDefault);
        modalOverlay.removeEventListener('scroll', preventDefault);
      };
    }
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      // Sử dụng mock login
      const mockResultAction: any = await dispatch(loginWithMock(data));
      if (loginWithMock.fulfilled.match(mockResultAction)) {
        const user = mockResultAction.payload.user;
        setSuccessUser(user);
        setShowSuccessPopup(true);
        console.log('✅ Mock login successful for:', user.email, 'Role:', user.role);
      }
    } catch (err) {
      console.error('Mock login failed:', err);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessPopup(false);
    
    if (onSuccess) {
      onSuccess(); // Close modal
    }
    
    // Navigate after popup closes
    if (successUser?.role === 'admin') {
      navigate("/dashboard");
      } else if (successUser?.role === 'organizer') {
      navigate("/dashboard");
    } else {
      navigate("/home");
    }
  };

  // Modal content
  return (
    <div 
      className="login-modal-overlay"
      onWheel={(e) => e.preventDefault()}
      onTouchMove={(e) => e.preventDefault()}
      onScroll={(e) => e.preventDefault()}
      style={{ touchAction: 'none' }}
    >
      <div className="modal-content">
        <button 
          className="modal-close"
          onClick={onSuccess}
          type="button"
        >
          ×
        </button>
        <div className="login-page modal-mode">
          <div className="login-container">
            <div className="login-card modal-form-wrapper">
              <div className="login-header">
                <p className="subtitle">Đăng nhập</p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="login-form">
                <div className="form-group">
                  <label htmlFor="email">
                    Email
                  </label>
                  <div className="input-wrapper">
                    <input
                      id="email"
                      {...register("email")}
                      placeholder="Username hoặc user@gmail.com"
                      className={errors.email ? "error" : ""}
                    />
                  </div>
                  {errors.email && (
                    <p className="error-message">{errors.email.message}</p>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="password">
                    Mật khẩu
                  </label>
                  <div className="input-wrapper password-wrapper">
                    <input
                      id="password"
                      {...register("password")}
                      type={showPassword ? "text" : "password"}
                      placeholder="Nhập mật khẩu của bạn"
                      className={errors.password ? "error" : ""}
                    />
                    <button
                      type="button"
                      className="toggle-password"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? "👁️" : "👁️‍🗨️"}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="error-message">{errors.password.message}</p>
                  )}
                </div>

                <div className="form-options">
                  <label className="remember-me">
                    <input type="checkbox" />
                    <span>Ghi nhớ đăng nhập</span>
                  </label>
                  <button 
                    type="button"
                    className="forgot-password"
                    onClick={onSwitchToForgotPassword}
                  >
                    Quên mật khẩu?
                  </button>
                </div>

                {auth.error && (
                  <div className="alert-error">
                    <span className="alert-icon">⚠️</span>
                    {auth.error}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-submit"
                  disabled={auth.status === "loading"}
                >
                  {auth.status === "loading" ? (
                    <>
                      <span className="spinner"></span>
                      Đang đăng nhập...
                    </>
                  ) : (
                    <>
                      <span>Đăng nhập</span>
                      <span className="btn-icon">→</span>
                    </>
                  )}
                </button>

                <div className="divider">
                  <span>Hoặc</span>
                </div>

                <div className="google-login-wrapper">
                  <GoogleLoginButton
                    onSuccess={({ token, user }) => {
                      dispatch(setCredentials({ token, user }));
                      setSuccessUser(user);
                      setShowSuccessPopup(true);
                    }}
                    onError={(error) => {
                      console.error('Google login error:', error);
                      alert('Đăng nhập Google thất bại!');
                    }}
                  />
                </div>
              </form>

              <div className="login-footer">
                <p>
                  Chưa có tài khoản?{" "}
                  <button 
                    type="button"
                    className="register-link"
                    onClick={onSwitchToRegister}
                  >
                    Đăng ký ngay
                  </button>
                </p>
              </div>
            </div>
          </div>

          {/* Success Popup */}
          <SuccessPopup
            isOpen={showSuccessPopup}
            onClose={handleSuccessClose}
            title={successUser?.role === 'admin' ? 'Đăng nhập admin thành công!' : 'Đăng nhập thành công!'}
            message={successUser?.role === 'admin' ? 'Bạn được chuyển đến Dashboard' : 'Chào mừng bạn quay trở lại EventHub'}
            autoCloseMs={2000}
            user={successUser}
          />
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
