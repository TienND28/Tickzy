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
import axios from "axios"; 

const LOGO_URL = "/Logo.png";

// --- CẤU HÌNH API ---
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8000/api"; 

const forgotPasswordApi = {
  sendOtp: (email: string) => axios.post(`${API_URL}/auth/forgot-password/send-otp`, { email }),
  verifyOtp: (email: string, otp: string) => axios.post(`${API_URL}/auth/forgot-password/verify-otp`, { email, otp }),
  resetPassword: (email: string, resetToken: string, newPassword: string) => 
    axios.post(`${API_URL}/auth/forgot-password/reset-password`, { email, resetToken, newPassword }),
};
// --------------------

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

  // --- STATE QUÊN MẬT KHẨU ---
  const [isForgotView, setIsForgotView] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1); 
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotToken, setForgotToken] = useState(""); 
  const [newPassword, setNewPassword] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  // ---------------------------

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

  // --- LOGIC LOGIN ---
  const onSubmit = async (data: FormData) => {
    try {
      const resultAction = await dispatch(loginUser(data));
      if (loginUser.fulfilled.match(resultAction)) {
        const user = resultAction.payload.user;
        
        const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
        if (pendingTicket) {
          try {
            const ticketData = JSON.parse(pendingTicket);
            sessionStorage.removeItem('pending_ticket_purchase');
            sessionStorage.removeItem('auth_return_url');
            
            navigate("/checkout", { state: ticketData, replace: false });
            setTimeout(() => { if (onSuccess) onSuccess(); }, 100);
            return;
          } catch (error) {
            console.error(error);
          }
        }
        
        setSuccessUser(user);
        setShowSuccessPopup(true);
      }
    } catch (err) {
      console.error("Login error:", err);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessPopup(false);
    const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
    if (pendingTicket) {
      try {
        const ticketData = JSON.parse(pendingTicket);
        sessionStorage.removeItem('pending_ticket_purchase');
        sessionStorage.removeItem('auth_return_url');
        if (onSuccess) onSuccess();
        setTimeout(() => navigate("/checkout", { state: ticketData }), 100);
        return;
      } catch (error) {}
    }
    if (onSuccess) onSuccess();
    if (successUser?.role === 'admin') navigate("/admin/dashboard");
    else navigate("/");
  };

  // --- LOGIC FORGOT PASSWORD ---
  const handleForgotSendOtp = async () => {
    if (!forgotEmail) { setForgotError("Vui lòng nhập email"); return; }
    setForgotLoading(true);
    setForgotError("");
    try {
      await forgotPasswordApi.sendOtp(forgotEmail);
      setForgotStep(2); 
    } catch (err: any) {
      setForgotError(err.response?.data?.message || "Gửi OTP thất bại, kiểm tra lại email.");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleForgotVerifyOtp = async () => {
    if (!forgotOtp) { setForgotError("Vui lòng nhập mã OTP"); return; }
    setForgotLoading(true);
    setForgotError("");
    try {
      const res: any = await forgotPasswordApi.verifyOtp(forgotEmail, forgotOtp);
      const token = res.data?.data?.resetToken || res.data?.resetToken;
      if (!token) throw new Error("Server không trả về reset token.");
      setForgotToken(token); 
      setForgotStep(3); 
    } catch (err: any) {
      setForgotError(err.response?.data?.message || "Mã OTP không đúng hoặc đã hết hạn.");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleForgotResetPass = async () => {
    if (newPassword.length < 6) { setForgotError("Mật khẩu phải từ 6 ký tự"); return; }
    setForgotLoading(true);
    setForgotError("");
    try {
      await forgotPasswordApi.resetPassword(forgotEmail, forgotToken, newPassword);
      alert("Đổi mật khẩu thành công! Vui lòng đăng nhập lại.");
      setIsForgotView(false);
      setForgotStep(1);
      setForgotEmail("");
      setForgotOtp("");
      setNewPassword("");
    } catch (err: any) {
      setForgotError(err.response?.data?.message || "Đổi mật khẩu thất bại.");
    } finally {
      setForgotLoading(false);
    }
  };

  const switchToLogin = () => {
    setIsForgotView(false);
    setForgotError("");
    setForgotStep(1);
  }

  return (
    <>
      {!showSuccessPopup && (
        <div className="login-modal-overlay">
          <div className="modal-content transparent-ticket-mode">
            
            {/* CỘT TRÁI - THAY ĐỔI TEXT THEO TRẠNG THÁI */}
            <div className="ticket-frame-left">
                <div className="ticket-content">
                    {isForgotView ? (
                        // Giao diện text bên trái cho QUÊN MK (Giống ảnh 1)
                        <>
                            <h3>Khôi Phục</h3>
                            <p style={{fontSize: '0.9rem', lineHeight: '1.4'}}>
                                Gửi yêu cầu xác thực để chúng tôi hỗ trợ đặt lại mật khẩu trong hệ thống hiện tại.
                            </p>
                        </>
                    ) : (
                        // Giao diện text bên trái cho LOGIN
                        <>
                            <h3>Welcome<br/>Back</h3>
                            <p>Khám phá thế giới sự kiện</p>
                        </>
                    )}
                </div>
                <div className="ticket-barcode"></div>
            </div>

            {/* CỘT PHẢI - FORM */}
            <div className="ticket-form-right">
              <button className="modal-close" onClick={onSuccess} type="button">×</button>
              
              <div className="brand-logo">
                  <img src={LOGO_URL} alt="Tickzy" />
              </div>

              <div className="login-wrapper">
                
                {isForgotView ? (
                    // --- GIAO DIỆN QUÊN MẬT KHẨU (SỬA LẠI GIỐNG 100% ẢNH 1) ---
                    <div className="forgot-password-container">
                        <div className="login-header" style={{textAlign: 'left', marginBottom: '15px'}}>
                            <h3 style={{fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '10px', color: '#333'}}>
                                {forgotStep === 1 ? "Yêu cầu hỗ trợ khôi phục" : 
                                 forgotStep === 2 ? "Xác thực OTP" : "Đặt lại mật khẩu"}
                            </h3>
                            <p style={{fontSize: '0.9rem', color: '#666'}}>
                                {forgotStep === 1 && "Vui lòng nhập email để nhận mã xác thực."}
                                {forgotStep === 2 && `Mã xác thực đã được gửi tới ${forgotEmail}.`}
                                {forgotStep === 3 && "Nhập mật khẩu mới của bạn."}
                            </p>
                        </div>

                        <div className="login-form">
                            {/* INPUT BƯỚC 1: EMAIL */}
                            {forgotStep === 1 && (
                                <div className="form-group">
                                    <label style={{fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', color: '#888'}}>Email đã đăng ký</label>
                                    <div className="input-wrapper">
                                        <input 
                                            value={forgotEmail}
                                            onChange={(e) => setForgotEmail(e.target.value)}
                                            placeholder="user@example.com"
                                            style={{fontStyle: 'italic'}}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* INPUT BƯỚC 2: OTP */}
                            {forgotStep === 2 && (
                                <div className="form-group">
                                    <label style={{fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', color: '#888'}}>NHẬP MÃ OTP</label>
                                    <div className="input-wrapper">
                                        <input 
                                            value={forgotOtp}
                                            onChange={(e) => setForgotOtp(e.target.value)}
                                            placeholder="Nhập mã 6 số"
                                            style={{letterSpacing: '5px', textAlign: 'center', fontWeight: 'bold'}}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* INPUT BƯỚC 3: PASSWORD */}
                            {forgotStep === 3 && (
                                <div className="form-group">
                                    <label style={{fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', color: '#888'}}>MẬT KHẨU MỚI</label>
                                    <div className="input-wrapper">
                                        <input 
                                            type="password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="••••••"
                                        />
                                    </div>
                                </div>
                            )}

                            {forgotError && <div className="alert-error" style={{color: 'red', fontSize: '13px', margin: '10px 0'}}>⚠️ {forgotError}</div>}

                            {/* NÚT BẤM - STYLE GIỐNG ẢNH 1 */}
                            <div className="action-buttons-group" style={{marginTop: '20px'}}>
                                <button
                                    type="button"
                                    className="btn-primary" // Dùng class có sẵn để nó bo tròn và xanh như ảnh
                                    style={{width: '100%', borderRadius: '30px', fontWeight: '600'}}
                                    onClick={() => {
                                        if (forgotStep === 1) handleForgotSendOtp();
                                        else if (forgotStep === 2) handleForgotVerifyOtp();
                                        else handleForgotResetPass();
                                    }}
                                    disabled={forgotLoading}
                                >
                                    {forgotLoading ? "Đang xử lý..." : (
                                        <>
                                           ⚙️ {forgotStep === 1 ? "Gửi yêu cầu xác thực" : 
                                               forgotStep === 2 ? "Xác thực mã OTP" : "Xác nhận đổi mật khẩu"}
                                        </>
                                    )}
                                </button>
                            </div>

                            <hr style={{margin: '20px 0', border: 'none', borderTop: '1px solid #eee'}} />

                            {/* FOOTER - GIỐNG ẢNH 1 */}
                            <div className="form-options" style={{justifyContent: 'center', gap: '10px'}}>
                                <button 
                                    onClick={switchToLogin}
                                    style={{
                                        background: 'none', border: '1px solid #ccc', borderRadius: '5px', 
                                        padding: '8px 15px', cursor: 'pointer', fontSize: '0.9rem'
                                    }}
                                >
                                    Quay lại đăng nhập
                                </button>
                                <button 
                                    onClick={onSwitchToRegister}
                                    style={{
                                        background: '#f0ebff', border: 'none', borderRadius: '5px', 
                                        padding: '8px 15px', cursor: 'pointer', color: '#6200ee', fontWeight: '600', fontSize: '0.9rem'
                                    }}
                                >
                                    Tạo tài khoản mới
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    // --- FORM LOGIN CŨ (GIỮ NGUYÊN) ---
                    <>
                        <div className="login-header">
                            <p className="subtitle">Đăng nhập</p>
                        </div>

                        {showEmailVerifiedMessage && prefillEmail && (
                            <div className="alert-success">Email <strong>{prefillEmail}</strong> đã xác thực!</div>
                        )}

                        <form onSubmit={handleSubmit(onSubmit)} className="login-form">
                            <div className="form-group">
                                <label htmlFor="email">Địa chỉ Email</label>
                                <div className="input-wrapper">
                                    <input
                                        id="email"
                                        {...register("email")}
                                        placeholder="hello@reallygreatsite.com"
                                        className={errors.email ? "error" : ""}
                                    />
                                </div>
                                {errors.email && <p className="error-message">{errors.email.message}</p>}
                            </div>

                            <div className="form-group">
                                <label htmlFor="password">Mật khẩu</label>
                                <div className="input-wrapper password-wrapper">
                                    <input
                                        id="password"
                                        {...register("password")}
                                        type={showPassword ? "text" : "password"}
                                        placeholder="••••••"
                                        className={errors.password ? "error" : ""}
                                    />
                                    <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)}>
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                                {errors.password && <p className="error-message">{errors.password.message}</p>}
                            </div>

                            <div className="form-options">
                                <label className="remember-me">
                                    <input type="checkbox" />
                                    <span>Tôi đồng ý với các điều khoản và điều kiện</span>
                                </label>
                                <button type="button" className="forgot-password" onClick={() => setIsForgotView(true)}>
                                    Quên mật khẩu?
                                </button>
                            </div>

                            {auth.error && <div className="alert-error">⚠️ {auth.error}</div>}

                            <div className="action-buttons-group">
                                <button type="button" className="btn-secondary" onClick={onSwitchToRegister}>
                                    Đăng ký
                                </button>
                                <button type="submit" className="btn-primary" disabled={auth.status === "loading"}>
                                    {auth.status === "loading" ? "..." : "Đăng nhập"}
                                </button>
                            </div>

                            <div className="google-login-wrapper">
                                <GoogleLoginButton
                                    onSuccess={({ token, user }) => {
                                        dispatch(setCredentials({ token, user }));
                                        const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
                                        if (pendingTicket) {
                                            try {
                                                const ticketData = JSON.parse(pendingTicket);
                                                sessionStorage.removeItem('pending_ticket_purchase');
                                                sessionStorage.removeItem('auth_return_url');
                                                navigate("/checkout", { state: ticketData });
                                                setTimeout(() => { if (onSuccess) onSuccess(); }, 100);
                                                return;
                                            } catch (error) {}
                                        }
                                        setSuccessUser(user);
                                        setShowSuccessPopup(true);
                                    }}
                                    onError={(error) => {
                                        if (error.message !== 'USER_CANCELLED') alert("Đăng nhập Google thất bại!");
                                    }}
                                />
                            </div>
                        </form>
                    </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <SuccessPopup
        isOpen={showSuccessPopup}
        onClose={handleSuccessClose}
        title="Thành công!"
        message={successUser?.role === "admin" ? "Đến Dashboard..." : "Chào mừng trở lại!"}
        autoCloseMs={3000}
        user={successUser}
      />
    </>
  );
};

export default LoginPage;