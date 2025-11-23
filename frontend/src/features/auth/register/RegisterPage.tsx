import React, { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useAppDispatch } from "../../../hooks/reduxHooks";
import { registerUser } from "../authSlice";
import { checkEmailExists } from "../../../services/authService";
import "./Register.scss";
// Thêm biểu tượng nếu cần (nhưng không dùng trong LoginPage nên không thêm ở đây)

const LOGO_URL = "/Logo.png"; 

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

  const emailCheckIdRef = useRef(0);

  
  const [isLoading, setIsLoading] = useState(false);
  const [emailConflict, setEmailConflict] = useState<string | null>(null);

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
  const emailFormatErrorMessage =
    errors.email?.message ||
    (validationErrors.email && emailValue ? validationErrors.email : undefined);

  // Custom Alert Function
  const showAlert = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setCustomAlert({ show: true, message, type });
    setTimeout(() => {
      setCustomAlert({ show: false, message: '', type: 'info' });
    }, 4000);
  };

  // Check email conflict when email changes
  // LƯU Ý: Chỉ hiển thị warning, không block submit form. Backend sẽ validate khi register.
  useEffect(() => {
    const emailToCheck = (emailValue || "").trim();
    if (!emailToCheck) {
      setEmailConflict(null);
      return;
    }

    if (!isValidEmail(emailToCheck)) {
      setEmailConflict(null);
      return;
    }

    const currentRequestId = ++emailCheckIdRef.current;

    const checkEmail = async () => {

      if (!emailValue) {
        setEmailConflict(null);
        return;
      }

      if (!isValidEmail(emailValue)) {
        // Không check DB nếu email chưa hợp lệ
        setEmailConflict(null);
        return;
      }

      try {
        // Dùng API thật để check email (không dùng mock authAPI)
        const emailCheck = await checkEmailExists(emailValue);

        if (emailCheck.exists) {
          if (emailCheck.hasGoogleId && !emailCheck.hasPassword) {
            // Case 1: Email đã đăng ký bằng Google → Hiển thị warning
            setEmailConflict('Email này đã được đăng ký bằng tài khoản Google. Vui lòng đăng nhập bằng Google hoặc sử dụng email khác.');
          } else if (emailCheck.hasPassword) {
            // Email đã đăng ký bằng password → Hiển thị warning
            setEmailConflict('Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.');
          } else {
            // Email đã tồn tại nhưng không rõ loại → Chỉ hiển thị warning, không block
            setEmailConflict('Email này có thể đã được sử dụng. Vui lòng kiểm tra lại.');

          }
        } else {
          setEmailConflict(null);
        }
      } catch (error) {

        setEmailConflict(null);
      }
    };

    const debounceTimer = setTimeout(checkEmail, 500);
    return () => {
      clearTimeout(debounceTimer);
    };
  }, [emailValue, getValues]);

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


  const onSubmit = async (data: RegisterForm) => {
    // Validation check for password confirmation
    if (data.password !== data.confirmPassword) {
      showAlert('Mật khẩu và xác nhận mật khẩu không khớp', 'error');
      return;
    }

    setIsLoading(true);

    try {
      // Kiểm tra email đã tồn tại TRƯỚC KHI gọi API register
      // LƯU Ý: Chỉ block khi CHẮC CHẮN email đã tồn tại (có password hoặc Google)
      // Nếu không chắc chắn, cho phép tiếp tục và để backend validate
      console.log('🔍 [RegisterPage] Final email check before registration:', data.email);

      if (!isValidEmail(data.email)) {
        showAlert('Email không hợp lệ. Vui lòng kiểm tra lại.', 'error');
        setIsLoading(false);
        return;
      }

      try {
        const finalEmailCheck = await checkEmailExists(data.email);

        // Chỉ block khi CHẮC CHẮN email đã tồn tại (có password hoặc Google)
        if (finalEmailCheck.exists && (finalEmailCheck.hasPassword || finalEmailCheck.hasGoogleId)) {
          if (finalEmailCheck.hasGoogleId && !finalEmailCheck.hasPassword) {
            // CASE 1: Email đã đăng ký bằng Google → CHẶN register
            showAlert(
              'Email này đã được đăng ký bằng tài khoản Google. Vui lòng đăng nhập bằng Google hoặc sử dụng email khác.', 
              'error'
            );
            setIsLoading(false);
            return;
          } else if (finalEmailCheck.hasPassword) {
            // Email đã đăng ký bằng password → CHẶN register
            showAlert(
              'Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.', 
              'error'
            );
            setIsLoading(false);
            return;
          }
        }
        // Nếu không chắc chắn (exists nhưng không có hasPassword/hasGoogleId), cho phép tiếp tục
        // Backend sẽ validate khi register
      } catch (emailCheckError) {
        console.warn('⚠️ [RegisterPage] Email check failed, proceeding with registration (backend will validate)');
        // Nếu check fail, vẫn tiếp tục (backend sẽ validate)
      }
      
      // Gọi API đăng ký trực tiếp - Backend sẽ tự động gửi verification email
      console.log('📝 [RegisterPage] Calling register API...');
      const resultAction: any = await dispatch(registerUser({
        name: data.name,
        email: data.email,
        password: data.password
      }));
      
      if (registerUser.fulfilled.match(resultAction)) {
        showAlert(
          "✅ Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản trước khi đăng nhập.",
          'success'
        );

        setTimeout(() => {
          if (onSwitchToLogin) {
            onSwitchToLogin();
          } else if (onSuccess) {
            onSuccess();
          }
        }, 2000);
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
      {/* ⚠️ Áp dụng lớp CSS 'transparent-ticket-mode' cho form đăng ký */}
      <div className="modal-content transparent-ticket-mode">
      
        {/* --- CỘT TRÁI: CUỐNG VÉ SỰ KIỆN (VIP PASS STYLE) --- */}
        <div className="ticket-frame-left">
            <div className="ticket-content">
                {/* Nội dung tương tự như LoginPage, có thể điều chỉnh cho phù hợp với Register */}
                <h3>Tham<br/>Gia Ngay</h3>
                <p>Khám phá thế giới sự kiện</p>
            </div>
            {/* Mã vạch trang trí */}
            <div className="ticket-barcode"></div>
        </div>

        {/* --- CỘT PHẢI: FORM TRẮNG --- */}
        <div className="ticket-form-right">
          
          {/* Nút Đóng */}
          <button className="modal-close" onClick={onSuccess} type="button">×</button>
          
          {/* Logo Brand */}
          <div className="brand-logo">
              <img src={LOGO_URL} alt="Logo" />
          </div>

          <div className="login-wrapper"> {/* Sử dụng lại lớp login-wrapper */}
                <div className="login-header">
                  <p className="subtitle">Đăng ký tài khoản</p> {/* Thay h2 bằng p.subtitle */}
                </div>

                {/* Custom Alert (Sử dụng các lớp CSS của LoginPage cho alert-success/alert-error) */}
                {customAlert.show && (
                  <div className={`alert-${customAlert.type === 'error' ? 'error' : 'success'}`}> 
                    <span className="alert-message">{customAlert.message}</span>
                  </div>
                )}
                
                {/* Info message about email verification (Đã ẩn vì dùng Custom Alert) */}
                {/* <div className="info-message">...</div> */}
                
                <form onSubmit={handleSubmit(onSubmit as any)} className="login-form"> {/* Sử dụng lại lớp login-form */}
                  
                  {/* Name Field */}
                  <div className="form-group">
                    <label htmlFor="name">HỌ VÀ TÊN</label> {/* Dùng uppercase như LoginPage */}
                    <div className="input-wrapper">
                      <input
                        id="name"
                        {...register("name")}
                        placeholder="Nhập họ và tên"
                        className={errors.name || validationErrors.name ? "error" : ""}
                      />
                    </div>
                    {/* Hiển thị lỗi đồng bộ với LoginPage: .error-message */}
                    {errors.name && <p className="error-message">{errors.name.message}</p>}
                    {!errors.name && validationErrors.name && nameValue && (
                      <div className="error-message realtime-error">
                        ⚠️ {validationErrors.name}
                      </div>
                    )}
                  </div>

                  {/* Email Field with conflict detection */}
                  <div className="form-group">
                    <label htmlFor="email">EMAIL ADDRESS</label>
                    <div className="input-wrapper">
                      <input
                        id="email"
                        {...register("email")}
                        placeholder="hello@reallygreatsite.com"
                        type="email"
                        className={errors.email || validationErrors.email || emailConflict ? "error" : ""}
                      />
                    </div>

                    {errors.email && <p className="error-message">{errors.email.message}</p>}
                    {!errors.email && validationErrors.email && emailValue && (
                      <div className="error-message realtime-error">
                        ⚠️ {validationErrors.email}
                      </div>
                    )}
                    {emailConflict && (
                      <div className="alert-error email-conflict-warning"> {/* Áp dụng alert-error */}

                        ⚠️ {emailConflict}
                      </div>
                    )}
                  </div>

                  {/* Password Fields */}
                  <div className="form-group">
                    <label htmlFor="password">MẬT KHẨU</label>
                    <div className="input-wrapper password-wrapper">
                      <input
                        id="password"
                        {...register("password")}
                        type="password"
                        placeholder="••••••"
                        className={errors.password || validationErrors.password ? "error" : ""}
                      />
                      {/* Thêm nút toggle password như LoginPage nếu cần (bạn đã bỏ qua ở đây) */}
                    </div>
                    {errors.password && <p className="error-message">{errors.password.message}</p>}
                    {!errors.password && validationErrors.password && passwordValue && (
                      <div className="error-message realtime-error">
                        ⚠️ {validationErrors.password}
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="confirmPassword">XÁC NHẬN MẬT KHẨU</label>
                    <div className="input-wrapper password-wrapper">
                      <input
                        id="confirmPassword"
                        {...register("confirmPassword")}
                        type="password"
                        placeholder="••••••"
                        className={errors.confirmPassword || validationErrors.confirmPassword ? "error" : ""}
                      />
                      {/* Thêm nút toggle password như LoginPage nếu cần (bạn đã bỏ qua ở đây) */}
                    </div>
                    {errors.confirmPassword && <p className="error-message">{errors.confirmPassword.message}</p>}
                    {!errors.confirmPassword && validationErrors.confirmPassword && confirmPasswordValue && (
                      <div className="error-message realtime-error">
                        ⚠️ {validationErrors.confirmPassword}
                      </div>
                    )}
                  </div>
                  
                  <div className="action-buttons-group" style={{ flexDirection: 'column', gap: '8px' }}>
                    <button 
                      type="submit" 
                      className="btn-secondary"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <div className="spinner"></div>
                          Đang xử lý...
                        </>
                      ) : (
                        'Tạo tài khoản'
                      )}
                    </button>
                    
                    <button
                        type="button"
                        className="btn-primary" 
                        onClick={onSwitchToLogin}
                    >
                        Bạn đã có tài khoản? Đăng nhập ngay
                    </button>
                  </div>

                  {/* Google Login (Tạm thời không dùng trong Register)
                  <div className="google-login-wrapper">...</div>
                  */}
                </form>
          </div>

        </div>
      </div>
    </div>
  );
};

export default RegisterPage;