import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { sendVerificationEmail } from "../../../services/emailService";
import "./Forgot-password.scss";

interface ForgotPasswordPageProps {
  onSuccess?: () => void;
  onSwitchToLogin?: () => void;
  onSwitchToRegister?: () => void;
}

type ForgotPasswordForm = {
  email: string;
};

const schema = yup.object({
  email: yup.string().required("Email là bắt buộc").email("Email không hợp lệ"),
});

const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  onSuccess,
  onSwitchToLogin,
  onSwitchToRegister,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [alert, setAlert] = useState<{
    show: boolean;
    message: string;
    type: "success" | "error" | "info";
  }>({
    show: false,
    message: "",
    type: "info",
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ForgotPasswordForm>({
    resolver: yupResolver(schema),
  });

  const showAlert = (
    message: string,
    type: "success" | "error" | "info" = "info"
  ) => {
    setAlert({ show: true, message, type });
    setTimeout(() => setAlert({ show: false, message: "", type: "info" }), 3500);
  };

  const onSubmit = async ({ email }: ForgotPasswordForm) => {
    setIsLoading(true);
    try {
      await sendVerificationEmail(email.trim());
      showAlert(
        "Chúng tôi đã gửi lại email xác thực. Sau khi xác thực tài khoản, đội ngũ hỗ trợ sẽ giúp đặt lại mật khẩu.",
        "success"
      );
      reset();
    } catch (error: any) {
      showAlert(
        error.message || "Không thể gửi email xác thực. Vui lòng thử lại sau.",
        "error"
      );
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
            <p>
              Gửi yêu cầu xác thực để chúng tôi hỗ trợ đặt lại mật khẩu trong hệ thống hiện tại.
            </p>
          </div>
          <div className="ticket-barcode"></div>
        </div>

        <div className="ticket-form-right">
          <button className="modal-close" onClick={onSuccess} type="button">
            ×
          </button>
          <div className="brand-logo">
            <img src="/Logo.png" alt="Tickzy Logo" />
          </div>

          <div className="login-wrapper">
            <div className="login-header">
              <p className="subtitle">Yêu cầu hỗ trợ khôi phục</p>
            </div>

            {alert.show && (
              <div className={`alert-${alert.type === "error" ? "error" : "success"}`}>
                <span className="alert-message">{alert.message}</span>
              </div>
            )}

            <div className="info-message">
              <p>
                Backend chưa hỗ trợ API đặt lại mật khẩu tự động. Vui lòng gửi email xác thực, sau đó đội ngũ hỗ trợ sẽ xử lý yêu cầu của bạn thủ công.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="login-form">
              <div className="form-group">
                <label htmlFor="email">Email đã đăng ký</label>
                <div className="input-wrapper">
                  <input
                    id="email"
                    type="email"
                    placeholder="user@example.com"
                    {...register("email")}
                  />
                </div>
                {errors.email && (
                  <span className="error-message">{errors.email.message}</span>
                )}
              </div>

              <button
                type="submit"
                className={`otp-btn ${isLoading ? "loading" : ""}`}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <div className="spinner"></div>
                    Đang gửi...
                  </>
                ) : (
                  "📧 Gửi yêu cầu xác thực"
                )}
              </button>
            </form>

            <div className="form-footer" style={{ marginTop: "1.5rem" }}>
              <button type="button" className="btn-primary" onClick={onSwitchToLogin}>
                Quay lại đăng nhập
              </button>
              <button type="button" className="btn-secondary" onClick={onSwitchToRegister}>
                Tạo tài khoản mới
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
