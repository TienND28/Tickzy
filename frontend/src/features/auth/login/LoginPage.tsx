import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useNavigate, Link } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../hooks/reduxHooks";
import { loginUser, loginWithGoogle } from "../authSlice";
import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
import "./login.scss";

type FormData = {
  email: string;
  password: string;
};

const schema = yup
  .object({
    email: yup.string().email("Email không hợp lệ").required("Bắt buộc"),
    password: yup.string().min(6, "Tối thiểu 6 ký tự").required("Bắt buộc"),
  })
  .required();

const LoginPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const auth = useAppSelector((s) => s.auth);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  });

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    try {
      if (credentialResponse.credential) {
        const resultAction: any = await dispatch(
          loginWithGoogle(credentialResponse.credential)
        );
        if (loginWithGoogle.fulfilled.match(resultAction)) {
          const userName = resultAction.payload.user?.name || "User";
          const userRole = resultAction.payload.user?.role as string | undefined;
          alert(`Đăng nhập Google thành công! Xin chào ${userName}`);
          
          // Admin goes to dashboard, others go to home
          if (userRole === 'admin') {
            navigate("/dashboard");
          } else {
            navigate("/home");
          }
        }
      }
    } catch (err) {
      console.error("Google login error:", err);
      alert("Đăng nhập Google thất bại!");
    }
  };

  const handleGoogleError = () => {
    alert("Đăng nhập Google thất bại!");
  };

  const onSubmit = async (data: FormData) => {
    try {
      const resultAction: any = await dispatch(loginUser(data));
      if (loginUser.fulfilled.match(resultAction)) {
        const userName = resultAction.payload.user?.name || "User";
        const userRole = resultAction.payload.user?.role as string | undefined;
        alert(`Đăng nhập thành công! Xin chào ${userName}`);
        
        // Admin goes to dashboard, others go to home
        if (userRole === 'admin') {
          navigate("/dashboard");
        } else {
          navigate("/home");
        }
      }
    } catch (err) {
      console.error(err);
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
                  placeholder="example@email.com"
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
              <a href="#" className="forgot-password">
                Quên mật khẩu?
              </a>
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
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                theme="filled_blue"
                size="large"
                text="signin_with"
                shape="rectangular"
                logo_alignment="left"
                width="100%"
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
    </div>
  );
};

export default LoginPage;
