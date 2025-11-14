import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../hooks/reduxHooks";
import { loginUser, loginWithMock, setCredentials } from "../authSlice";
import { mockUsers } from "../../../mocks/users";
import GoogleLoginButton from "../../../components/googleLoginButton/GoogleLoginButton";
import SuccessPopup from "../../../components/successPopup/SuccessPopup";
import { useAuthModal } from "../../../contexts/LoginModalContext";
import "./LoginPage.scss";
import { Eye, EyeOff } from "lucide-react";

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
  onSwitchToForgotPassword,
}) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const auth = useAppSelector((s) => s.auth);
  const { prefillEmail } = useAuthModal();
  const [showPassword, setShowPassword] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successUser, setSuccessUser] = useState<any>(null);
  const [showEmailVerifiedMessage, setShowEmailVerifiedMessage] =
    useState(false);

  // Prevent scroll events on modal overlay
  useEffect(() => {
    const preventDefault = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    };

    const modalOverlay = document.querySelector(".login-modal-overlay");
    if (modalOverlay) {
      modalOverlay.addEventListener("wheel", preventDefault, {
        passive: false,
      });
      modalOverlay.addEventListener("touchmove", preventDefault, {
        passive: false,
      });
      modalOverlay.addEventListener("scroll", preventDefault, {
        passive: false,
      });

      return () => {
        modalOverlay.removeEventListener("wheel", preventDefault);
        modalOverlay.removeEventListener("touchmove", preventDefault);
        modalOverlay.removeEventListener("scroll", preventDefault);
      };
    }
  }, []);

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

  // Set email value when prefillEmail changes (from email verification)
  useEffect(() => {
    if (prefillEmail) {
      setValue("email", prefillEmail);
      setShowEmailVerifiedMessage(true);
      // Hide message after 5 seconds
      setTimeout(() => {
        setShowEmailVerifiedMessage(false);
      }, 5000);
    }
  }, [prefillEmail, setValue]);

  const onSubmit = async (data: FormData) => {
    try {
      let resultAction: any;

      // LUÔN ưu tiên dùng API thật trước - để có token hợp lệ từ backend
      // Mock data chỉ dùng khi API hoàn toàn không khả dụng (server down)
      console.log("🔄 Attempting login with API first...");

      try {
        // Thử login bằng API thật trước
        resultAction = await dispatch(loginUser(data));

        if (loginUser.fulfilled.match(resultAction)) {
          // API login thành công - có token thật từ backend
          console.log(
            "✅ API login successful - using real token from backend"
          );
          const user = resultAction.payload.user;
          const token = resultAction.payload.token;

          console.log("✅ Login successful for:", user.email);
          console.log("✅ User role:", user.role);
          console.log("✅ Token exists:", !!token);
          console.log(
            "✅ Token preview:",
            token ? `${token.substring(0, 30)}...` : "NO TOKEN"
          );
          console.log("✅ Full user object:", JSON.stringify(user, null, 2));

          // Verify token và user được lưu trong Redux state
          console.log("✅ Redux state updated with token and user");

          setSuccessUser(user);
          setShowSuccessPopup(true);
          return;
        }

        // API login failed - kiểm tra lỗi
        const errorMessage = (resultAction.payload as string) || "";
        console.warn("⚠️ API login failed:", errorMessage);

        // Kiểm tra nếu là lỗi session limit
        if (errorMessage.includes("active session")) {
          console.warn(
            "⚠️ Session limit reached. User needs to logout from other device/session."
          );
          // Error message đã được set trong Redux state, sẽ hiển thị trong UI
          return; // Không fallback sang mock
        }

        // Chỉ fallback sang mock nếu là lỗi server (500+) hoặc network error
        // KHÔNG fallback nếu là lỗi authentication (401/403) - user cần đăng ký/login đúng
        if (
          errorMessage.includes("network") ||
          errorMessage.includes("timeout") ||
          errorMessage.includes("ECONNREFUSED")
        ) {
          console.warn(
            "⚠️ Network/server error - falling back to mock data for UI testing only"
          );
          console.warn(
            "⚠️ NOTE: Mock token will NOT work with admin API - you need real token"
          );

          // Kiểm tra nếu là mock account
          const mockUser = mockUsers.find(
            (u) =>
              u.email.toLowerCase() === data.email.toLowerCase() &&
              u.password === data.password
          );

          if (mockUser) {
            resultAction = await dispatch(loginWithMock(data));
            if (loginWithMock.fulfilled.match(resultAction)) {
              const user = resultAction.payload.user;
              setSuccessUser(user);
              setShowSuccessPopup(true);
              console.warn(
                "⚠️ Using mock login - Admin panel will NOT work with mock token!"
              );
              console.warn(
                "⚠️ Please create admin account in database and login with real API"
              );
              return;
            }
          }
        }

        // Nếu không phải network error, hiển thị lỗi từ API
        console.error("❌ Login failed:", errorMessage);
        // Error sẽ được hiển thị tự động qua auth.error trong Redux state
      } catch (apiError: any) {
        // Network error hoặc server down
        console.error("❌ API login error:", apiError);

        // Chỉ fallback nếu thực sự là network/server error
        if (!apiError.response || apiError.response.status >= 500) {
          console.warn(
            "⚠️ Server error - falling back to mock data for UI testing only"
          );

          const mockUser = mockUsers.find(
            (u) =>
              u.email.toLowerCase() === data.email.toLowerCase() &&
              u.password === data.password
          );

          if (mockUser) {
            resultAction = await dispatch(loginWithMock(data));
            if (loginWithMock.fulfilled.match(resultAction)) {
              const user = resultAction.payload.user;
              setSuccessUser(user);
              setShowSuccessPopup(true);
              console.warn("⚠️ Using mock login - Admin panel will NOT work!");
              return;
            }
          }
        } else {
          // Nếu là lỗi authentication (400, 401, 403), error đã được set trong Redux state
          console.error(
            "❌ Authentication error:",
            apiError.response?.data?.message || apiError.message
          );
        }
      }

      // Nếu đến đây mà chưa login thành công, error đã được set trong Redux state
      if (
        resultAction &&
        (loginUser.rejected.match(resultAction) ||
          loginWithMock.rejected.match(resultAction))
      ) {
        console.error("❌ Login failed:", resultAction.payload);
      }
    } catch (err) {
      console.error("Login error:", err);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessPopup(false);

    if (onSuccess) {
      onSuccess(); // Close modal
    }

    // Lấy returnUrl và redirect về trang parent
    const returnUrl = sessionStorage.getItem("auth_return_url") || "/";
    sessionStorage.removeItem("auth_return_url");

    console.log(
      "✅ [LoginPage] Login successful, redirecting to parent page:",
      returnUrl
    );

    // Navigate về trang parent
    navigate(returnUrl, { replace: true });
  };

  // Modal content
  return (
    <div
      className="login-modal-overlay"
      onWheel={(e) => e.preventDefault()}
      onTouchMove={(e) => e.preventDefault()}
      onScroll={(e) => e.preventDefault()}
      style={{ touchAction: "none" }}
    >
      <div className="modal-content">
        <button className="modal-close" onClick={onSuccess} type="button">
          ×
        </button>
        <div className="login-page modal-mode">
          <div className="login-container">
            <div className="login-card modal-form-wrapper">
              <div className="login-header">
                <p className="subtitle">Đăng nhập</p>
              </div>

              {/* Success message after email verification */}
              {showEmailVerifiedMessage && prefillEmail && (
                <div
                  className="email-verified-message"
                  style={{
                    padding: "12px",
                    backgroundColor: "#d4edda",
                    border: "1px solid #c3e6cb",
                    borderRadius: "4px",
                    marginBottom: "16px",
                    color: "#155724",
                    fontSize: "14px",
                  }}
                >
                  ✅ Email <strong>{prefillEmail}</strong> đã được xác thực
                  thành công! Vui lòng nhập mật khẩu để đăng nhập.
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="login-form">
                <div className="form-group">
                  <label htmlFor="email">Email</label>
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
                  <label htmlFor="password">Mật khẩu</label>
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
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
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
                      console.error("Google login error:", error);
                      alert("Đăng nhập Google thất bại!");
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
            title={
              successUser?.role === "admin"
                ? "Đăng nhập admin thành công!"
                : "Đăng nhập thành công!"
            }
            message={
              successUser?.role === "admin"
                ? "Bạn được chuyển đến Dashboard"
                : "Chào mừng bạn quay trở lại EventHub"
            }
            autoCloseMs={2000}
            user={successUser}
          />
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
