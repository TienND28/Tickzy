import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../../hooks/reduxHooks";
import { registerUser, setCredentials } from "../authSlice";
import { authAPI } from "../../../configs/api.config";
import { checkEmailExists, registerWithCredentials, registerWithMockData } from "../../../services/authService";
import { mockUsers } from "../../../mocks/users";
import SuccessPopup from "../../../components/successPopup/SuccessPopup";
import "./Register.scss";

const isValidEmail = (email: string): boolean => {
  // Kiểm tra format cơ bản: phải có @ và dấu chấm
  const basicEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!basicEmailRegex.test(email)) {
    return false;
  }

  // Tách phần domain (sau dấu @)
  const domain = email.split('@')[1];
  if (!domain) return false;

  // Các quy tắc kiểm tra domain
  const domainRules = {
    // Phải có ít nhất một dấu chấm
    hasDot: domain.includes('.'),
    // Phần cuối (TLD) phải có ít nhất 2 ký tự
    validTLD: domain.split('.').pop()?.length! >= 2,
    // Không được có hai dấu chấm liên tiếp
    noConsecutiveDots: !domain.includes('..'),
    // Chỉ được chứa ký tự hợp lệ
    validChars: /^[a-zA-Z0-9.-]+$/.test(domain),
    // Không được bắt đầu hoặc kết thúc bằng dấu chấm hoặc gạch ngang
    validStartEnd: !domain.startsWith('.') && !domain.endsWith('.') &&
      !domain.startsWith('-') && !domain.endsWith('-')
  };

  return Object.values(domainRules).every(rule => rule);
};

type RegisterForm = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  otp?: string;
};

const schema = yup.object({
  name: yup.string().required("Vui lòng nhập tên"),
  email: yup.string()
    .required("Bắt buộc")
    .test("valid-email", "Email không hợp lệ", (value) => {
      if (!value) return false;
      return isValidEmail(value);
    }),
  password: yup.string().min(6, "Mật khẩu tối thiểu 6 ký tự").required("Bắt buộc"),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("password")], "Mật khẩu không khớp")
    .required("Bắt buộc"),
  otp: yup.string().optional()
});

interface RegisterPageProps {
  onSuccess?: () => void;
  onSwitchToLogin?: () => void;
}

const RegisterPage: React.FC<RegisterPageProps> = ({
  onSuccess,
  onSwitchToLogin
}) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  
  // OTP States
  const [isOTPSent, setIsOTPSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [demoOTP, setDemoOTP] = useState('');
  const [emailConflict, setEmailConflict] = useState<string | null>(null);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successUser, setSuccessUser] = useState<any>(null);

  // Custom Alert State
  const [customAlert, setCustomAlert] = useState<{
    show: boolean;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  }>({
    show: false,
    message: '',
    type: 'info'
  });

  // Real-time validation states
  const [validationErrors, setValidationErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const { register, handleSubmit, formState: { errors }, getValues, watch } = useForm<RegisterForm>({
    resolver: yupResolver(schema) as any,
  });

  const emailValue = watch('email');
  const passwordValue = watch('password');
  const confirmPasswordValue = watch('confirmPassword');
  const nameValue = watch('name');

  // Custom Alert Function
  const showAlert = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setCustomAlert({ show: true, message, type });
    setTimeout(() => {
      setCustomAlert({ show: false, message: '', type: 'info' });
    }, 4000);
  };

  // Countdown effect
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Check email conflict when email changes
  useEffect(() => {
    const checkEmail = async () => {
      if (emailValue && emailValue.includes('@')) {
        try {
          // Dùng API thật để check email (không dùng mock authAPI)
          const emailCheck = await checkEmailExists(emailValue);
          
          if (emailCheck.exists) {
            if (emailCheck.hasGoogleId && !emailCheck.hasPassword) {
              // Case 1: Email đã đăng ký bằng Google → CHẶN register
              setEmailConflict('Email này đã được đăng ký bằng tài khoản Google. Vui lòng đăng nhập bằng Google hoặc sử dụng email khác.');
            } else if (emailCheck.hasPassword) {
              // Email đã đăng ký bằng password → CHẶN register
              setEmailConflict('Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.');
            } else {
              // Email đã tồn tại (không rõ loại) → CHẶN register
              setEmailConflict('Email này đã được sử dụng. Vui lòng chọn email khác hoặc đăng nhập.');
            }
          } else {
            setEmailConflict(null);
          }
        } catch (error) {
          // Nếu check fail, không set conflict (để backend validate)
          setEmailConflict(null);
        }
      } else {
        setEmailConflict(null);
      }
    };

    const debounceTimer = setTimeout(checkEmail, 500);
    return () => clearTimeout(debounceTimer);
  }, [emailValue]);

  // Real-time form validation
  useEffect(() => {
    const newErrors: typeof validationErrors = {};

    // Name validation
    if (nameValue !== undefined) {
      if (!nameValue || nameValue.trim().length === 0) {
        newErrors.name = 'Vui lòng nhập họ và tên';
      } else if (nameValue.trim().length < 2) {
        newErrors.name = 'Họ và tên phải có ít nhất 2 ký tự';
      }
    }

    // Email validation
    if (emailValue !== undefined) {
      if (!emailValue) {
        newErrors.email = 'Vui lòng nhập email';
      } else if (!isValidEmail(emailValue)) {
        newErrors.email = 'Email không hợp lệ';
      }
    }

    // Password validation
    if (passwordValue !== undefined) {
      if (!passwordValue) {
        newErrors.password = 'Vui lòng nhập mật khẩu';
      } else if (passwordValue.length < 6) {
        newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
      }
    }

    // Confirm password validation
    if (confirmPasswordValue !== undefined) {
      if (!confirmPasswordValue) {
        newErrors.confirmPassword = 'Vui lòng nhập xác nhận mật khẩu';
      } else if (passwordValue && confirmPasswordValue !== passwordValue) {
        newErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
      }
    }

    setValidationErrors(newErrors);
  }, [nameValue, emailValue, passwordValue, confirmPasswordValue]);

  // Send OTP for registration
  const handleSendOTP = async () => {
    const formData = getValues();

    // Validate email trước tiên
    if (!formData.email) {
      showAlert('Vui lòng nhập email', 'error');
      return;
    }

    // Kiểm tra format email
    if (errors.email || validationErrors.email || !isValidEmail(formData.email)) {
      showAlert('Email không hợp lệ. Vui lòng kiểm tra lại định dạng email.', 'error');
      return;
    }

    // Kiểm tra email đã tồn tại chưa TRƯỚC KHI gửi OTP
    // CASE 1: Login Google trước → logout → register với email đó → PHẢI CHẶN
    setIsLoading(true);
    try {
      const emailCheck = await checkEmailExists(formData.email);

      if (emailCheck.exists) {
        if (emailCheck.hasGoogleId && !emailCheck.hasPassword) {
          // CASE 1: Email đã đăng ký bằng Google → CHẶN register
          showAlert(
            'Email này đã được đăng ký bằng tài khoản Google. Vui lòng đăng nhập bằng Google hoặc sử dụng email khác.',
            'error'
          );
        } else if (emailCheck.hasPassword) {
          // Email đã đăng ký bằng password → CHẶN register
          showAlert(
            'Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.',
            'error'
          );
        } else {
          // Email đã tồn tại (không rõ loại) → CHẶN register để an toàn
          showAlert('Email này đã được sử dụng. Vui lòng chọn email khác hoặc đăng nhập.', 'error');
        }
        setIsLoading(false);
        return;
      }

    } catch (error) {
      console.error('Error checking email:', error);
      // Nếu check fail, vẫn cho phép tiếp tục (backend sẽ validate khi register)
      console.warn('⚠️ Email check failed, backend will validate during registration');
    }

    if (!formData.name || errors.name || validationErrors.name) {
      showAlert('Vui lòng nhập họ và tên hợp lệ', 'error');
      setIsLoading(false);
      return;
    }

    if (!formData.password || errors.password || validationErrors.password) {
      showAlert('Vui lòng nhập mật khẩu hợp lệ (tối thiểu 6 ký tự)', 'error');
      setIsLoading(false);
      return;
    }

    if (!formData.confirmPassword || errors.confirmPassword || validationErrors.confirmPassword) {
      showAlert('Vui lòng nhập xác nhận mật khẩu hợp lệ', 'error');
      setIsLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      showAlert('Mật khẩu và xác nhận mật khẩu không khớp', 'error');
      setIsLoading(false);
      return;
    }

    try {
      const response = await authAPI.sendRegistrationOTP(formData.email);

      if (response.success) {
        setIsOTPSent(true);
        setDemoOTP(response.demoOTP || '');
        setCountdown(300); // 5 minutes
        console.log('🔑 Demo OTP:', response.demoOTP);
        showAlert('Mã OTP đã được gửi đến email của bạn!', 'success');
      }
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      showAlert(error.message || 'Lỗi khi gửi OTP', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Resend OTP
  const handleResendOTP = async () => {
    if (countdown > 0) return;
    await handleSendOTP();
  };

  const onSubmit = async (data: RegisterForm) => {
    // Validation check for password confirmation
    if (data.password !== data.confirmPassword) {
      showAlert('Mật khẩu và xác nhận mật khẩu không khớp', 'error');
      return;
    }

    setIsLoading(true);

    try {
      // Kiểm tra email đã tồn tại TRƯỚC KHI gọi API register
      console.log('🔍 [RegisterPage] Checking email before registration:', data.email);
      
      try {
        const emailCheck = await checkEmailExists(data.email);
        
        if (emailCheck.exists) {
          if (emailCheck.hasGoogleId && !emailCheck.hasPassword) {
            // Email đã đăng ký bằng Google → CHẶN register
            showAlert(
              'Email này đã được đăng ký bằng tài khoản Google. Vui lòng đăng nhập bằng Google hoặc sử dụng email khác.', 
              'error'
            );
            setIsLoading(false);
            return;
          } else if (emailCheck.hasPassword) {
            // Email đã đăng ký bằng password → CHẶN register
            showAlert(
              'Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.', 
              'error'
            );
            setIsLoading(false);
            return;
          } else {
            // Email đã tồn tại (không rõ loại) → CHẶN register để an toàn
            showAlert(
              'Email này đã được sử dụng. Vui lòng chọn email khác hoặc đăng nhập.', 
              'error'
            );
            setIsLoading(false);
            return;
          }
        }
      } catch (emailCheckError) {
        console.warn('⚠️ [RegisterPage] Email check failed, proceeding with registration (backend will validate)');
        // Nếu check fail, vẫn tiếp tục (backend sẽ validate)
      }
      
      // Gọi API đăng ký trực tiếp - Backend sẽ tự động gửi verification email
      console.log('📝 [RegisterPage] Calling register API...');
      const resultAction: any = await dispatch(registerUser({
        name: data.name,
        email: data.email,
        password: data.password,
        useMock: false // Luôn dùng API thật, không dùng mock
      }));
      
      if (registerUser.fulfilled.match(resultAction)) {
        const user = resultAction.payload.user;
        const token = resultAction.payload.token;
        
        // Backend không trả về token khi register (cần verify email trước)
        if (!token) {
          // Lưu password tạm thời vào sessionStorage để tự động login sau khi verify email
          // Key: pending_login_password_${email} - sẽ được xóa sau khi login thành công
          const passwordKey = `pending_login_password_${data.email.toLowerCase()}`;
          sessionStorage.setItem(passwordKey, data.password);
          console.log('💾 [RegisterPage] Saved password temporarily for auto-login after email verification');
          
          // Lưu email vào sessionStorage để EmailVerificationPage có thể sử dụng
          sessionStorage.setItem('pending_verification_email', data.email);
          
          // Hiển thị thông báo chi tiết về việc verify email
          showAlert(
            "✅ Đăng ký thành công! Chúng tôi đã gửi email xác thực đến " + data.email + ". Vui lòng kiểm tra hộp thư và click vào link để xác thực tài khoản. Sau khi xác thực, bạn sẽ được tự động đăng nhập.", 
            'success'
          );
          
          // Đóng modal sau 5 giây để user đọc thông báo
          setTimeout(() => {
            if (onSuccess) {
              onSuccess();
            }
          }, 5000);
        } else {
          // Có token (từ mock hoặc trường hợp đặc biệt), auto login
          setSuccessUser(user);
          setShowSuccessPopup(true);
          showAlert("Đăng ký thành công!", 'success');
          
          setTimeout(() => {
            setShowSuccessPopup(false);
            if (onSuccess) {
              onSuccess();
            }
            
            // Lấy returnUrl và redirect về trang parent
            const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
            sessionStorage.removeItem('auth_return_url');
            
            console.log('✅ [RegisterPage] Register successful, redirecting to parent page:', returnUrl);
            
            navigate(returnUrl, { replace: true });
          }, 2000);
        }
      } else if (registerUser.rejected.match(resultAction)) {
        const errorMessage = (resultAction.payload as string) || "Đăng ký thất bại";
        
        // Kiểm tra nếu lỗi là "Email already exists" từ backend
        if (errorMessage.includes('Email already exists') || 
            errorMessage.includes('Email đã được') ||
            errorMessage.includes('already registered')) {
          showAlert(
            'Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.', 
            'error'
          );
        } else {
          showAlert(errorMessage, 'error');
        }
      }
    } catch (error: any) {
      console.error('Error:', error);
      
      // Kiểm tra nếu lỗi là "Email already exists" từ backend
      const errorMessage = error.message || 'Có lỗi xảy ra khi đăng ký';
      if (errorMessage.includes('Email already exists') || 
          errorMessage.includes('Email đã được') ||
          errorMessage.includes('already registered') ||
          error.response?.status === 409) {
        showAlert(
          'Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.', 
          'error'
        );
      } else {
        showAlert(errorMessage, 'error');
      }
    } finally {
      setIsLoading(false);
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
        <div className="register-page modal-mode">
          <div className="register-card modal-form-wrapper">
            <h2>Đăng ký tài khoản</h2>

            {/* Custom Alert */}
            {customAlert.show && (
              <div className={`custom-alert alert-${customAlert.type}`}>
                <span className="alert-message">{customAlert.message}</span>
                <button
                  className="alert-close"
                  onClick={() => setCustomAlert({ show: false, message: '', type: 'info' })}
                >
                  ×
                </button>
              </div>
            )}

            {/* Info message about email verification */}
            <div className="info-message" style={{ 
              padding: '12px', 
              backgroundColor: '#e3f2fd', 
              borderRadius: '4px', 
              marginBottom: '16px',
              fontSize: '14px',
              color: '#1976d2'
            }}>
              ℹ️ Sau khi đăng ký, bạn sẽ nhận được email xác thực. Vui lòng kiểm tra hộp thư và click vào link để kích hoạt tài khoản.
            </div>


            <form onSubmit={handleSubmit(onSubmit as any)}>
              {/* Name Field */}
              <div className="form-group">
                <label>Họ và tên</label>
                <input
                  {...register("name")}
                  placeholder="Nhập họ và tên"
                />
                {errors.name && <p className="err">{errors.name.message}</p>}
                {!errors.name && validationErrors.name && nameValue && (
                  <div className="realtime-error">
                    ⚠️ {validationErrors.name}
                  </div>
                )}
              </div>

              {/* Email Field with conflict detection */}
              <div className="form-group">
                <label>Email</label>
                <input
                  {...register("email")}
                  placeholder="Nhập email"
                  type="email"
                />
                {errors.email && <p className="err">{errors.email.message}</p>}
                {!errors.email && validationErrors.email && emailValue && (
                  <div className="realtime-error">
                    ⚠️ {validationErrors.email}
                  </div>
                )}
                {emailConflict && (
                  <div className="email-conflict-warning">
                    ⚠️ {emailConflict}
                  </div>
                )}
              </div>

              {/* Password Fields */}
              <div className="form-group">
                <label>Mật khẩu</label>
                <input
                  {...register("password")}
                  type="password"
                  placeholder="Nhập mật khẩu"
                />
                {errors.password && <p className="err">{errors.password.message}</p>}
                {!errors.password && validationErrors.password && passwordValue && (
                  <div className="realtime-error">
                    ⚠️ {validationErrors.password}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Xác nhận mật khẩu</label>
                <input
                  {...register("confirmPassword")}
                  type="password"
                  placeholder="Nhập lại mật khẩu"
                />
                {errors.confirmPassword && <p className="err">{errors.confirmPassword.message}</p>}
                {!errors.confirmPassword && validationErrors.confirmPassword && confirmPasswordValue && (
                  <div className="realtime-error">
                    ⚠️ {validationErrors.confirmPassword}
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <button 
                type="submit" 
                disabled={isLoading || !!emailConflict}
                className={isLoading ? 'loading' : ''}
              >
                {isLoading ? (
                  <>
                    <div className="spinner"></div>
                    Đang xử lý...
                  </>
                ) : (
                  "Đăng ký"
                )}
              </button>
            </form>

            <div className="form-footer">
              <p>Đã có tài khoản?
                <button
                  type="button"
                  className="login-link"
                  onClick={onSwitchToLogin}
                >
                  Đăng nhập ngay
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Success Popup */}
      <SuccessPopup
        isOpen={showSuccessPopup}
        onClose={() => {
          setShowSuccessPopup(false);
          if (onSuccess) {
            onSuccess();
          }
          
          // Lấy returnUrl và redirect về trang parent
          const returnUrl = sessionStorage.getItem('auth_return_url') || '/';
          sessionStorage.removeItem('auth_return_url');
          
          console.log('✅ [RegisterPage] Register successful, redirecting to parent page:', returnUrl);
          
          navigate(returnUrl, { replace: true });
        }}
        title="Đăng ký thành công!"
        message="Chào mừng bạn đến với EventHub"
        autoCloseMs={2000}
        user={successUser}
      />
    </div>
  );
};

export default RegisterPage;
