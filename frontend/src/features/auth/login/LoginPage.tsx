import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { Link, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../hooks/reduxHooks";
import { loginUser, setCredentials } from "../authSlice";
import GoogleLoginButton from "../../../components/GoogleLoginButton/GoogleLoginButton";
import SuccessPopup from "../../../components/SuccessPopup/SuccessPopup";
import "./login.scss";

type FormData = {
  email: string;
  password: string;
};

const schema = yup
  .object({
    email: yup.string().required("Bắt buộc"), // Bỏ email format validation
    password: yup.string().min(6, "Tối thiểu 6 ký tự").required("Bắt buộc"),
  })
  .required();

const LoginPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const auth = useAppSelector((s) => s.auth);
  const [showPassword, setShowPassword] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successUser, setSuccessUser] = useState<any>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      const resultAction: any = await dispatch(loginUser(data));
      if (loginUser.fulfilled.match(resultAction)) {
        const user = resultAction.payload.user;
        setSuccessUser(user);
        setShowSuccessPopup(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessPopup(false);
    
    // Navigate after popup closes
    if (successUser?.role === 'admin') {
      navigate("/dashboard");
      } else if (successUser?.role === 'organizer') {
      navigate("/organizer");
    } else {
      navigate("/home");
    }
  };

  return (
    <div className="login-page">
      <div className="animated-bg">
        <div className="shape shape-1"></div>
        <div className="shape shape-2"></div>
        <div className="shape shape-3"></div>
      </div>

      <div className="confetti-container">
        {Array.from({ length: 50 }).map((_, i) => (
          <div
            key={i}
            className="confetti"
            style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${3 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <div className="logo-container">
              <span className="logo-icon">🎉</span>
              <h1 className="logo">EventHub</h1>
            </div>
            <p className="subtitle">Quản lý sự kiện chuyên nghiệp</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="login-form">
            <div className="form-group">
              <label htmlFor="email">
                <span className="label-icon">📧</span>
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
                <span className="label-icon">🔒</span>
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
              <Link to="/forgot-password" className="forgot-password">
                Quên mật khẩu?
              </Link>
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
                  // Google onSuccess: parent stores credentials and shows the admin-styled SuccessPopup
                  dispatch(setCredentials({ token, user }));
                  
                  // Show success popup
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
              <Link to="/register" className="register-link">
                Đăng ký ngay
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Success Popup - use admin wording when role is admin */}
      <SuccessPopup
        isOpen={showSuccessPopup}
        onClose={handleSuccessClose}
        title={successUser?.role === 'admin' ? 'Đăng nhập admin thành công!' : 'Đăng nhập thành công!'}
        message={successUser?.role === 'admin' ? 'Bạn được chuyển đến Dashboard' : 'Chào mừng bạn quay trở lại EventHub'}
        autoCloseMs={2000}
        user={successUser}
      />
    </div>
  );
};

export default LoginPage;
