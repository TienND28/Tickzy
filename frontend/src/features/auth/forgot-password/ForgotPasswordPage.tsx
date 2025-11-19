import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { Link } from "react-router-dom";
import { authAPI } from "../../../configs/api.config";
import "./Forgot-password.scss";

const isValidEmail = (email: string): boolean => {
  // Kiểm tra format cơ bản: phải có @ và dấu chấm
  const basicEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!basicEmailRegex.test(email)) {
    return false;
  }

  // Tách phần domain (sau dấu @)
  const domain = email.split("@")[1];
  if (!domain) return false;

  // Các quy tắc kiểm tra domain
  const domainRules = {
    // Phải có ít nhất một dấu chấm
    hasDot: domain.includes("."),
    // Phần cuối (TLD) phải có ít nhất 2 ký tự
    validTLD: domain.split(".").pop()?.length! >= 2,
    // Không được có hai dấu chấm liên tiếp
    noConsecutiveDots: !domain.includes(".."),
    // Chỉ được chứa ký tự hợp lệ
    validChars: /^[a-zA-Z0-9.-]+$/.test(domain),
    // Không được bắt đầu hoặc kết thúc bằng dấu chấm hoặc gạch ngang
    validStartEnd:
      !domain.startsWith(".") &&
      !domain.endsWith(".") &&
      !domain.startsWith("-") &&
      !domain.endsWith("-"),
  };

  return Object.values(domainRules).every((rule) => rule);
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
  if (value.includes("@")) {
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
    .required("Email hoặc tên đăng nhập là bắt buộc")
    .test(
      "valid-email-or-username",
      "Email/tên đăng nhập không hợp lệ",
      (value) => {
        if (!value) return false;
        return isValidEmailOrUsername(value);
      }
    ),
  newPassword: yup
    .string()
    .min(6, "Mật khẩu phải có ít nhất 6 ký tự")
    .required("Mật khẩu mới là bắt buộc"),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("newPassword")], "Mật khẩu xác nhận không khớp")
    .required("Xác nhận mật khẩu là bắt buộc"),
  otp: yup.string().optional(),
});

interface ForgotPasswordPageProps {
  onSuccess?: () => void;
  onSwitchToLogin?: () => void;
  onSwitchToRegister?: () => void;
}

const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  onSuccess,
  onSwitchToLogin,
  onSwitchToRegister,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isOTPSent, setIsOTPSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [demoOTP, setDemoOTP] = useState("");

  // Custom Alert State
  const [customAlert, setCustomAlert] = useState<{
    show: boolean;
    message: string;
    type: "success" | "error" | "warning" | "info";
  }>({
    show: false,
    message: "",
    type: "info",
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
    watch,
  } = useForm<ResetPasswordFormData>({
    resolver: yupResolver(baseSchema) as any,
  });

  const emailOrUsernameValue = watch("emailOrUsername");
  const passwordValue = watch("newPassword");
  const confirmPasswordValue = watch("confirmPassword");

  // Custom Alert Function
  const showAlert = (
    message: string,
    type: "success" | "error" | "warning" | "info" = "info"
  ) => {
    setCustomAlert({ show: true, message, type });
    setTimeout(() => {
      setCustomAlert({ show: false, message: "", type: "info" });
    }, 4000);
  };

  // Countdown effect
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Real-time form validation (chỉ format, không check account exists)
  useEffect(() => {
    const newErrors: typeof validationErrors = {};

    // Email/Username validation
    if (emailOrUsernameValue !== undefined) {
      if (!emailOrUsernameValue) {
        newErrors.emailOrUsername = "Vui lòng nhập email hoặc tên đăng nhập";
      } else if (!isValidEmailOrUsername(emailOrUsernameValue)) {
        if (emailOrUsernameValue.includes("@")) {
          newErrors.emailOrUsername = "Email không hợp lệ";
        } else {
          newErrors.emailOrUsername = "Tên đăng nhập phải có ít nhất 3 ký tự";
        }
      }
    }

    // Password validation
    if (passwordValue !== undefined) {
      if (!passwordValue) {
        newErrors.newPassword = "Vui lòng nhập mật khẩu mới";
      } else if (passwordValue.length < 6) {
        newErrors.newPassword = "Mật khẩu phải có ít nhất 6 ký tự";
      }
    }

    // Confirm password validation
    if (confirmPasswordValue !== undefined) {
      if (!confirmPasswordValue) {
        newErrors.confirmPassword = "Vui lòng nhập xác nhận mật khẩu";
      } else if (passwordValue && confirmPasswordValue !== passwordValue) {
        newErrors.confirmPassword = "Mật khẩu xác nhận không khớp";
      }
    }

    setValidationErrors(newErrors);
  }, [emailOrUsernameValue, passwordValue, confirmPasswordValue]);

  // Gửi mã OTP với validation từng bước rõ ràng
  const handleSendOTP = async () => {
    const emailOrUsername = getValues("emailOrUsername");

    // Bước 1: Kiểm tra có nhập gì chưa
    if (!emailOrUsername || emailOrUsername.trim().length === 0) {
      showAlert("Vui lòng nhập email hoặc tên đăng nhập", "error");
      return;
    }

    // Bước 2: Kiểm tra format hợp lệ trước khi check tài khoản
    if (!isValidEmailOrUsername(emailOrUsername.trim())) {
      if (emailOrUsername.includes("@")) {
        showAlert(
          "Email không hợp lệ. Vui lòng kiểm tra lại định dạng email.",
          "error"
        );
      } else {
        showAlert("Tên đăng nhập phải có ít nhất 3 ký tự", "error");
      }
      return;
    }

    // Bước 3: Chỉ kiểm tra tài khoản tồn tại khi format đã hợp lệ
    try {
      const response = await authAPI.checkEmailExists(emailOrUsername.trim());
      if (!response.exists) {
        showAlert(
          "Tài khoản này không tồn tại trong hệ thống. Vui lòng kiểm tra lại.",
          "warning"
        );
        return;
      }
    } catch (error) {
      showAlert("Lỗi khi kiểm tra tài khoản", "error");
      return;
    }

    setIsLoading(true);

    try {
      const response = await authAPI.sendPasswordResetOTP(emailOrUsername);

      if (response.success) {
        setIsOTPSent(true);
        setDemoOTP(response.demoOTP || "");
        setCountdown(300); // 5 minutes
        console.log("🔑 Demo OTP:", response.demoOTP);
        showAlert("Mã OTP đã được gửi đến email của bạn!", "success");
      }
    } catch (error: any) {
      console.error("Error sending OTP:", error);
      showAlert(error.message || "Lỗi khi gửi OTP", "error");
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
      showAlert("Mật khẩu và xác nhận mật khẩu không khớp", "error");
      return;
    }

    if (!isOTPSent) {
      showAlert("Vui lòng gửi mã OTP trước", "warning");
      return;
    }

    if (!data.otp || data.otp.length !== 6) {
      showAlert("Vui lòng nhập mã OTP 6 chữ số", "error");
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
        showAlert(
          "Đổi mật khẩu thành công! Bạn có thể đăng nhập với mật khẩu mới.",
          "success"
        );
        if (onSwitchToLogin) {
          setTimeout(() => onSwitchToLogin(), 2000);
        }
      }
    } catch (error: any) {
      console.error("Error resetting password:", error);
      showAlert(error.message || "Có lỗi xảy ra khi đổi mật khẩu", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Main render with modal overlay support
  const renderContent = () => (
    <>
      {/* CỘT TRÁI: CUỐNG VÉ VIP */}
      <div className="ticket-frame-left">
        <div className="ticket-content">
          <h3>Khôi Phục</h3>
          <p>Đặt lại mật khẩu của bạn để tiếp tục khám phá thế giới sự kiện.</p>
        </div>
        <div className="ticket-barcode"></div>
      </div>

      {/* CỘT PHẢI: FORM TRẮNG */}
      <div className="ticket-form-right">
        {/* Nút đóng (modal-close) đã được định nghĩa trong SCSS của bạn */}
        <button className="modal-close" onClick={onSuccess} type="button">
          ×
        </button>
        <div className="brand-logo">
          <img src="/Logo.png" alt="Tickzy Logo" />
        </div>

        <div className="login-wrapper">
          <div className="login-header">
            <h1 className="subtitle">Đặt lại mật khẩu</h1>
          </div>

          {/* Custom Alert */}
          {customAlert.show && (
            <div className={`alert-${customAlert.type}`}>
              <span className="alert-message">{customAlert.message}</span>
            </div>
          )}

          {demoOTP && (
            <div className="demo-otp-notice">
              🧪 <strong>Demo:</strong> Mã OTP của bạn là:{" "}
              <code>{demoOTP}</code>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit as any)} className="login-form">
            {/* Email/Username Field */}
            <div className="form-group">
              <label htmlFor="emailOrUsername">Email hoặc Tên đăng nhập</label>
              <div className="input-wrapper">
                <input
                  id="emailOrUsername"
                  type="text"
                  placeholder="Nhập email hoặc tên đăng nhập"
                  {...register("emailOrUsername")}
                />
              </div>
              {errors.emailOrUsername && (
                <span className="error-message">
                  {errors.emailOrUsername.message}
                </span>
              )}
              {!errors.emailOrUsername &&
                validationErrors.emailOrUsername &&
                emailOrUsernameValue && (
                  <div className="realtime-error">
                    ⚠️ {validationErrors.emailOrUsername}
                  </div>
                )}
            </div>

            {/* Send OTP Button */}
            <button
              type="button"
              onClick={handleSendOTP}
              className={`otp-btn ${isOTPSent ? "sent" : ""} ${
                isLoading ? "loading" : ""
              }`}
              disabled={
                isLoading ||
                !emailOrUsernameValue ||
                emailOrUsernameValue.trim().length === 0 ||
                !isValidEmailOrUsername(emailOrUsernameValue?.trim() || "")
              }
            >
              {isLoading ? (
                <>
                  <div className="spinner"></div>
                  Đang gửi...
                </>
              ) : isOTPSent ? (
                "✓ Đã gửi OTP"
              ) : (
                "📤 Gửi mã OTP"
              )}
            </button>

            {/* Nhóm Mật khẩu và OTP - Chỉ hiện khi OTP đã gửi */}
            {isOTPSent && (
              <>
                {/* New Password Field */}
                <div className="form-group">
                  <label htmlFor="newPassword">Mật khẩu mới</label>
                  <div className="input-wrapper">
                    <input
                      id="newPassword"
                      type="password"
                      placeholder="••••••"
                      {...register("newPassword")}
                    />
                    {/* Icon mắt */}
                    <button type="button" className="toggle-password">
                      {/* Thêm icon mắt thực tế ở đây */}
                      👁
                    </button>
                  </div>
                  {errors.newPassword && (
                    <span className="error-message">
                      {errors.newPassword.message}
                    </span>
                  )}
                  {!errors.newPassword &&
                    validationErrors.newPassword &&
                    passwordValue && (
                      <div className="realtime-error">
                        ⚠️ {validationErrors.newPassword}
                      </div>
                    )}
                </div>

                {/* Confirm Password Field */}
                <div className="form-group">
                  <label htmlFor="confirmPassword">Xác nhận mật khẩu</label>
                  <div className="input-wrapper">
                    <input
                      id="confirmPassword"
                      type="password"
                      placeholder="••••••"
                      {...register("confirmPassword")}
                    />
                    {/* Icon mắt */}
                    <button type="button" className="toggle-password">
                      👁
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <span className="error-message">
                      {errors.confirmPassword.message}
                    </span>
                  )}
                  {!errors.confirmPassword &&
                    validationErrors.confirmPassword &&
                    confirmPasswordValue && (
                      <div className="realtime-error">
                        ⚠️ {validationErrors.confirmPassword}
                      </div>
                    )}
                </div>

                {/* OTP Field */}
                <div className="form-group otp-group">
                  <label htmlFor="otp">Mã OTP</label>
                  <div className="input-wrapper">
                    <input
                      id="otp"
                      type="text"
                      className="otp-input"
                      placeholder="000000"
                      maxLength={6}
                      {...register("otp")}
                    />
                  </div>
                  {errors.otp && (
                    <span className="error-message">{errors.otp.message}</span>
                  )}

                  <div className="countdown-info">
                    {countdown > 0 ? (
                      <span className="countdown-text">
                        Mã sẽ hết hạn sau:{" "}
                        <strong>
                          {Math.floor(countdown / 60)}:
                          {(countdown % 60).toString().padStart(2, "0")}
                        </strong>
                      </span>
                    ) : (
                      <span className="expired-text">Mã OTP đã hết hạn</span>
                    )}
                  </div>

                  <div className="resend-section">
                    <p>Không nhận được mã?</p>
                    <button
                      type="button"
                      className={`resend-btn ${
                        countdown > 0 ? "disabled" : ""
                      }`}
                      onClick={handleResendOTP}
                      disabled={countdown > 0 || isLoading}
                    >
                      {countdown > 0
                        ? `Gửi lại sau ${countdown}s`
                        : "Gửi lại mã OTP"}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="action-buttons-group">
                  <button
                    type="submit"
                    className={`btn-secondary submit-btn ${
                      isLoading ? "loading" : ""
                    }`} // Dùng btn-secondary cho nút màu xanh
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <div className="spinner"></div>
                        Đang xử lý...
                      </>
                    ) : (
                      "Đặt lại mật khẩu"
                    )}
                  </button>
                </div>
              </>
            )}

            {/* Footer links */}
            <div className="form-footer" style={{ marginTop: "20px" }}>
              {onSwitchToLogin ? (
                <button
                  type="button"
                  className="back-link"
                  onClick={onSwitchToLogin}
                >
                  ← Quay lại đăng nhập
                </button>
              ) : (
                <Link to="/login" className="back-link">
                  ← Quay lại đăng nhập
                </Link>
              )}

              <div className="help-text">
                <p>
                  Bạn chưa có tài khoản?{" "}
                  {onSwitchToRegister ? (
                    <button
                      type="button"
                      className="register-link"
                      onClick={onSwitchToRegister}
                    >
                      Đăng ký ngay
                    </button>
                  ) : (
                    <Link to="/register" className="register-link">
                      Đăng ký ngay
                    </Link>
                  )}
                </p>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );

  // Return modal overlay
  return (
    <div
      className="login-modal-overlay"
      // Giữ nguyên các thuộc tính chặn scroll của bạn
      onWheel={(e) => e.preventDefault()}
      onTouchMove={(e) => e.preventDefault()}
      onScroll={(e) => e.preventDefault()}
      style={{ touchAction: "none" }}
    >
      <div className="modal-content transparent-ticket-mode">
        {" "}
        {/* THÊM CLASS ĐẶC TRƯNG TICKET MODE */}
        {renderContent()}
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
