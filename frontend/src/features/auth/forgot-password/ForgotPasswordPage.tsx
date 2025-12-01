import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
// 👇 Import đủ 3 hàm này từ authService
import { 
  sendForgotPasswordOtp, 
  verifyForgotPasswordOtp, 
  resetPasswordWithOtp 
} from "../../../services/authService";
import "./Forgot-password.scss";

interface ForgotPasswordPageProps {
  onSuccess?: () => void;
  onSwitchToLogin?: () => void;
  onSwitchToRegister?: () => void;
}

// Validation Schema
const emailSchema = yup.object({
  email: yup.string().required("Email là bắt buộc").email("Email không hợp lệ"),
});

const passwordSchema = yup.object({
  password: yup.string().required("Mật khẩu là bắt buộc").min(6, "Mật khẩu phải ít nhất 6 ký tự"),
});

const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  onSuccess,
  onSwitchToLogin,
  onSwitchToRegister,
}) => {
  // Quản lý các bước: 1 (Email) -> 2 (OTP) -> 3 (New Password)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [resetToken, setResetToken] = useState(""); // 👈 Biến quan trọng để lưu Token
  const [otpCode, setOtpCode] = useState("");

  const [alert, setAlert] = useState<{ show: boolean; message: string; type: "success" | "error" | "info" }>({
    show: false, message: "", type: "info",
  });

  // Form hooks
  const { register: registerEmail, handleSubmit: handleEmailSubmit, formState: { errors: emailErrors } } = useForm({ resolver: yupResolver(emailSchema) });
  const { register: registerPass, handleSubmit: handlePassSubmit, formState: { errors: passErrors } } = useForm({ resolver: yupResolver(passwordSchema) });

  const showAlert = (message: string, type: "success" | "error" | "info" = "info") => {
    setAlert({ show: true, message, type });
    // setTimeout(() => setAlert({ show: false, message: "", type: "info" }), 5000);
  };

  // BƯỚC 1: Gửi Email xin OTP
  const onSendEmail = async (data: any) => {
    setIsLoading(true);
    try {
      await sendForgotPasswordOtp(data.email);
      setUserEmail(data.email);
      setStep(2); // Chuyển sang bước nhập OTP
      showAlert("Đã gửi mã OTP! Vui lòng kiểm tra email.", "success");
    } catch (error: any) {
      showAlert(error.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  // BƯỚC 2: Xác thực OTP
  const onVerifyOtp = async () => {
    if (!otpCode) return showAlert("Vui lòng nhập mã OTP", "error");
    setIsLoading(true);
    try {
      // 👇 Gọi API verify và NHẬN VỀ TOKEN
      const response: any = await verifyForgotPasswordOtp(userEmail, otpCode);
      
      // 👇 QUAN TRỌNG: Lưu token lại để dùng cho bước sau
      if (response.data && response.data.resetToken) {
         setResetToken(response.data.resetToken);
         setStep(3); // Chuyển sang bước nhập mật khẩu mới
         showAlert("Xác thực thành công! Hãy nhập mật khẩu mới.", "success");
      } else {
         // Fallback nếu backend trả về cấu trúc khác (tuỳ backend bạn)
         // Nếu backend bạn không trả resetToken ở bước này mà gộp bước, thì cần xem lại logic backend.
         // Nhưng thường là sẽ trả về ở đây.
         showAlert("Xác thực xong, nhưng không tìm thấy token đổi mật khẩu.", "error");
      }
    } catch (error: any) {
      showAlert(error.message || "Mã OTP không đúng", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // BƯỚC 3: Đổi mật khẩu mới
  const onResetPassword = async (data: any) => {
    setIsLoading(true);
    try {
      // 👇 Gọi API Reset với đủ 3 món: Email, Token, Password mới
      await resetPasswordWithOtp(userEmail, resetToken, data.password);
      
      showAlert("Đổi mật khẩu thành công! Bạn có thể đăng nhập ngay.", "success");
      setTimeout(() => {
        if (onSwitchToLogin) onSwitchToLogin();
      }, 2000);
    } catch (error: any) {
      showAlert(error.message || "Đổi mật khẩu thất bại", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-modal-overlay">
      <div className="modal-content transparent-ticket-mode">
        <div className="ticket-frame-left">
          <div className="ticket-content">
            <h3>Khôi Phục</h3>
            <p>Gửi yêu cầu xác thực để chúng tôi hỗ trợ đặt lại mật khẩu.</p>
          </div>
          <div className="ticket-barcode"></div>
        </div>

        <div className="ticket-form-right">
          <button className="modal-close" onClick={onSuccess} type="button">×</button>
          <div className="brand-logo"><img src="/Logo.png" alt="Tickzy Logo" /></div>

          <div className="login-wrapper">
            <div className="login-header">
              <p className="subtitle">
                {step === 1 && "Nhập email tài khoản"}
                {step === 2 && "Nhập mã xác thực"}
                {step === 3 && "Đặt lại mật khẩu"}
              </p>
            </div>

            {alert.show && (
              <div className={`alert-${alert.type === "error" ? "error" : "success"}`}>
                <span className="alert-message">{alert.message}</span>
              </div>
            )}

            {/* --- BƯỚC 1: NHẬP EMAIL --- */}
            {step === 1 && (
              <form onSubmit={handleEmailSubmit(onSendEmail)} className="login-form">
                <div className="form-group">
                  <input type="email" placeholder="Email của bạn" {...registerEmail("email")} />
                  {emailErrors.email && <span className="error-message">{emailErrors.email.message as string}</span>}
                </div>
                <button type="submit" className={`otp-btn ${isLoading ? "loading" : ""}`} disabled={isLoading}>
                  {isLoading ? "Đang gửi..." : "Gửi mã xác thực"}
                </button>
              </form>
            )}

            {/* --- BƯỚC 2: NHẬP OTP --- */}
            {step === 2 && (
              <div className="login-form">
                <div className="form-group">
                  <input 
                    type="text" 
                    placeholder="Nhập mã OTP (6 số)" 
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    style={{ textAlign: "center", letterSpacing: "5px", fontWeight: "bold" }}
                  />
                </div>
                <button onClick={onVerifyOtp} className={`otp-btn ${isLoading ? "loading" : ""}`} disabled={isLoading}>
                  {isLoading ? "Đang kiểm tra..." : "Xác thực OTP"}
                </button>
                <div style={{marginTop: 10, textAlign: 'center'}}>
                    <small onClick={() => setStep(1)} style={{cursor: 'pointer', color: '#666'}}>Gửi lại mã?</small>
                </div>
              </div>
            )}

            {/* --- BƯỚC 3: ĐẶT PASSWORD MỚI --- */}
            {step === 3 && (
              <form onSubmit={handlePassSubmit(onResetPassword)} className="login-form">
                <div className="form-group">
                  <input type="password" placeholder="Mật khẩu mới" {...registerPass("password")} />
                  {passErrors.password && <span className="error-message">{passErrors.password.message as string}</span>}
                </div>
                <button type="submit" className={`otp-btn ${isLoading ? "loading" : ""}`} disabled={isLoading}>
                  {isLoading ? "Đang xử lý..." : "Xác nhận đổi mật khẩu"}
                </button>
              </form>
            )}

            <div className="form-footer" style={{ marginTop: "1.5rem" }}>
              <button type="button" className="btn-primary" onClick={onSwitchToLogin}>Quay lại đăng nhập</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;