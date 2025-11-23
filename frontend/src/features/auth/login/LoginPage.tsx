import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../hooks/reduxHooks";
import { loginUser, setCredentials } from "../authSlice";
import GoogleLoginButton from "../../../components/googleLoginButton/GoogleLoginButton";
import SuccessPopup from "../../../components/successPopup/SuccessPopup";
import { useAuthModal } from "../../../contexts/LoginModalContext";
import "./LoginPage.scss";
import { Eye, EyeOff } from "lucide-react";

const LOGO_URL = "/Logo.png"; 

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
    email: yup.string().required("Vui lòng nhập email"),
    password: yup.string().min(6, "Tối thiểu 6 ký tự").required("Vui lòng nhập mật khẩu"),
  })
  .required();

const LoginPage: React.FC<LoginPageProps> = ({
  onSuccess,
  onSwitchToRegister,
  onSwitchToForgotPassword,
}) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const auth = useAppSelector((s) => s.auth);
  const { prefillEmail } = useAuthModal();
  const [showPassword, setShowPassword] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successUser, setSuccessUser] = useState<any>(null);
  const [showEmailVerifiedMessage, setShowEmailVerifiedMessage] = useState(false);

  // 💥 ĐÃ XÓA: useEffect chặn scroll vì logic đã được chuyển lên AuthModalContent/Context
  
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<FormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      email: prefillEmail || "",
    },
  });

  useEffect(() => {
    if (prefillEmail) {
      setValue("email", prefillEmail);
      setShowEmailVerifiedMessage(true);
      setTimeout(() => setShowEmailVerifiedMessage(false), 5000);
    }
  }, [prefillEmail, setValue]);

  const onSubmit = async (data: FormData) => {
    try {
      const resultAction = await dispatch(loginUser(data));
      if (loginUser.fulfilled.match(resultAction)) {
        const user = resultAction.payload.user;
        console.log('✅ [LoginPage] Login successful, user:', user.email);
        
        // Kiểm tra pending ticket purchase ngay sau login thành công
        const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
        console.log('🎫 [LoginPage] Checking pending ticket after login:', pendingTicket);
        
        if (pendingTicket) {
          try {
            const ticketData = JSON.parse(pendingTicket);
            console.log('🎫 [LoginPage] Found pending ticket, data:', ticketData);
            
            sessionStorage.removeItem('pending_ticket_purchase');
            sessionStorage.removeItem('auth_return_url');
            
                            console.log('🚀 [LoginPage] Navigating to checkout immediately with ticket data');
            console.log('🚀 [LoginPage] Navigate params:', { path: "/checkout", state: ticketData });
            
            // Navigate ngay lập tức đến checkout, đóng modal sau
            navigate("/checkout", { 
              state: ticketData,
              replace: false // Đảm bảo có thể back
            });
            
            console.log('✅ [LoginPage] Navigate command executed');
            
            // Đóng modal sau khi navigate
            setTimeout(() => {
              if (onSuccess) {
                console.log('🔒 [LoginPage] Closing modal after navigate');
                onSuccess();
              }
            }, 100);
            return;
          } catch (error) {
            console.error('❌ [LoginPage] Error parsing pending ticket in onSubmit:', error);
          }
        }
        
        // Không có pending ticket -> hiển thị success popup bình thường
        console.log('📝 [LoginPage] No pending ticket, showing success popup');
        setSuccessUser(user);
        setShowSuccessPopup(true);
        return;
      }
    } catch (err) {
      console.error("Login error:", err);
    }
  };

  const handleSuccessClose = () => {
    console.log('🎯 [LoginPage] handleSuccessClose called');
    setShowSuccessPopup(false);
    
    // Kiểm tra xem có pending ticket purchase không TRƯỚC khi gọi onSuccess
    const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
    console.log('🎫 [LoginPage] Pending ticket data:', pendingTicket);
    
    if (pendingTicket) {
      try {
        const ticketData = JSON.parse(pendingTicket);
        console.log('🎫 [LoginPage] Parsed ticket data:', ticketData);
        
        sessionStorage.removeItem('pending_ticket_purchase');
        sessionStorage.removeItem('auth_return_url');
        
        // Gọi onSuccess để đóng modal trước khi navigate
        if (onSuccess) onSuccess();
        
        console.log('🚀 [LoginPage] Navigating to checkout with ticket data');
        // Chuyển đến trang checkout với thông tin vé đã lưu
        setTimeout(() => navigate("/checkout", { state: ticketData }), 100);
        return;
      } catch (error) {
        console.error('❌ [LoginPage] Error parsing pending ticket data:', error);
      }
    }
    
    // Không có pending ticket -> gọi onSuccess và redirect bình thường theo role
    if (onSuccess) onSuccess();
    
    const role = successUser?.role;
    console.log('👤 [LoginPage] No pending ticket, redirecting by role:', role);
    if (role === 'admin') {
      navigate("/admin/dashboard");
    } else {
      navigate("/");
    }
  };

  console.log('🎭 [LoginPage] Rendering LoginPage component');

  return (

    <>
      {!showSuccessPopup && (

    <div className="login-modal-overlay">
      <div className="modal-content transparent-ticket-mode">
        {/* CỘT TRÁI: CUỐNG VÉ SỰ KIỆN (VIP PASS STYLE) */}
        <div className="ticket-frame-left">
            <div className="ticket-content">
                <h3>Welcome<br/>Back</h3>
                <p>Khám phá thế giới sự kiện</p>
            </div>
            {/* Mã vạch trang trí */}
            <div className="ticket-barcode"></div>
        </div>

        {/* CỘT PHẢI: FORM TRẮNG */}
        <div className="ticket-form-right">
          <button className="modal-close" onClick={onSuccess} type="button">×</button>
          
          <div className="brand-logo">
              <img src={LOGO_URL} alt="Tickzy" />
          </div>

          <div className="login-wrapper">
                <div className="login-header">
                  <p className="subtitle">Đăng nhập</p>
                </div>

                {showEmailVerifiedMessage && prefillEmail && (
                  <div className="alert-success">
                    Email <strong>{prefillEmail}</strong> đã xác thực!
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="login-form">
                  <div className="form-group">
                    <label htmlFor="email">EMAIL ADDRESS</label>
                    <div className="input-wrapper">
                      <input
                        id="email"
                        {...register("email")}
                        placeholder="hello@reallygreatsite.com"
                        className={errors.email ? "error" : ""}
                      />
                    </div>
                    {errors.email && (
                      <p className="error-message">{errors.email.message}</p>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="password">PASSWORD</label>
                    <div className="input-wrapper password-wrapper">
                      <input
                        id="password"
                        {...register("password")}
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••"
                        className={errors.password ? "error" : ""}
                      />
                      <button
                        type="button"
                        className="toggle-password"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="error-message">{errors.password.message}</p>
                    )}
                  </div>

                  <div className="form-options">
                    <label className="remember-me">
                      <input type="checkbox" />
                      <span>I agree to the Terms & Conditions</span>
                    </label>
                    <button
                      type="button"
                      className="forgot-password"
                      onClick={onSwitchToForgotPassword}
                    >
                      Forgot?
                    </button>
                  </div>

                  {auth.error && (
                    <div className="alert-error">⚠️ {auth.error}</div>
                  )}

                  <div className="action-buttons-group">
                      <button
                          type="button" 
                          className="btn-secondary"
                          onClick={onSwitchToRegister}
                      >
                          Sign Up
                      </button>
                      <button
                          type="submit"
                          className="btn-primary"
                          disabled={auth.status === "loading"}
                      >
                          {auth.status === "loading" ? "..." : "Login"}
                      </button>
                  </div>

                  <div className="google-login-wrapper">
                    <GoogleLoginButton
                      onSuccess={({ token, user }) => {
                        dispatch(setCredentials({ token, user }));
                        console.log('✅ [LoginPage] Google login successful, user:', user.email);
                        
                        // Kiểm tra pending ticket purchase ngay sau Google login thành công
                        const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
                        console.log('🎫 [LoginPage] Checking pending ticket after Google login:', pendingTicket);
                        
                        if (pendingTicket) {
                          try {
                            const ticketData = JSON.parse(pendingTicket);
                            console.log('🎫 [LoginPage] Found pending ticket from Google login, data:', ticketData);
                            
                            sessionStorage.removeItem('pending_ticket_purchase');
                            sessionStorage.removeItem('auth_return_url');
                            
                            console.log('🚀 [LoginPage] Navigating to checkout from Google login with ticket data');
                            // Navigate ngay lập tức đến checkout
                            navigate("/checkout", { state: ticketData });
                            
                            // Đóng modal sau khi navigate
                            setTimeout(() => {
                              if (onSuccess) onSuccess();
                            }, 100);
                            return;
                          } catch (error) {
                            console.error('❌ [LoginPage] Error parsing pending ticket in Google login:', error);
                          }
                        }
                        
                        // Không có pending ticket -> hiển thị success popup bình thường
                        console.log('📝 [LoginPage] No pending ticket from Google login, showing success popup');
                        setSuccessUser(user);
                        setShowSuccessPopup(true);
                      }}
                      onError={(error) => {
                        console.error("Google login error:", error);
                        // Không hiển thị alert khi user tự cancel
                        if (error.message !== 'USER_CANCELLED') {
                          alert("Đăng nhập Google thất bại!");
                        }
                      }}
                    />
                  </div>
                </form>
<<<<<<< HEAD
=======
              </div>
            </div>
>>>>>>> 90dca7ea5664c8aeb5b5372aa2e37b79e5ac140d
          </div>
          </div>
          )}

          <SuccessPopup
              isOpen={showSuccessPopup}
              onClose={handleSuccessClose}
              title="Thành công!"
              message={successUser?.role === "admin" ? "Đến Dashboard..." : "Chào mừng trở lại!"}
<<<<<<< HEAD
              autoCloseMs={1500}
=======
          autoCloseMs={3000}
>>>>>>> 90dca7ea5664c8aeb5b5372aa2e37b79e5ac140d
              user={successUser}
          />
    </>
  );
};

export default LoginPage;