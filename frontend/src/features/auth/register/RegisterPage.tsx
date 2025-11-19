import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../../hooks/reduxHooks";
import { registerUser } from "../authSlice";
import { authAPI } from "../../../configs/api.config";
import { checkEmailExists } from "../../../services/authService";
import SuccessPopup from "../../../components/successPopup/SuccessPopup";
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
  // LƯU Ý: Chỉ hiển thị warning, không block submit form. Backend sẽ validate khi register.
  useEffect(() => {
    const checkEmail = async () => {
      if (emailValue && emailValue.includes('@')) {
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
    // LƯU Ý: Chỉ block khi CHẮC CHẮN email đã tồn tại (có password hoặc Google)
    // Nếu không chắc chắn, cho phép tiếp tục và để backend validate
    setIsLoading(true);
    try {
      const emailCheck = await checkEmailExists(formData.email);

      // Chỉ block khi CHẮC CHẮN email đã tồn tại (có password hoặc Google)
      // Tránh false positive khi có lỗi network hoặc lỗi không xác định
      if (emailCheck.exists && (emailCheck.hasPassword || emailCheck.hasGoogleId)) {
        if (emailCheck.hasGoogleId && !emailCheck.hasPassword) {
          // CASE 1: Email đã đăng ký bằng Google → CHẶN register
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
        }
      }
      // Nếu không chắc chắn (exists nhưng không có hasPassword/hasGoogleId), cho phép tiếp tục
      // Backend sẽ validate khi register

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

    if (!isOTPSent) {
      // Kiểm tra email conflict trước khi gửi OTP
      // LƯU Ý: Chỉ block khi CHẮC CHẮN email đã tồn tại (có password hoặc Google)
      setIsLoading(true);
      try {
        const emailCheck = await checkEmailExists(data.email);

        // Chỉ block khi CHẮC CHẮN email đã tồn tại (có password hoặc Google)
        if (emailCheck.exists && (emailCheck.hasPassword || emailCheck.hasGoogleId)) {
          if (emailCheck.hasGoogleId && !emailCheck.hasPassword) {
            // CASE 1: Email đã đăng ký bằng Google → CHẶN register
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
          }
        }
        // Nếu không chắc chắn, cho phép tiếp tục (nhưng vẫn cần gửi OTP trước)

        // Email chưa tồn tại hoặc không chắc chắn, tiếp tục gửi OTP
        showAlert('Vui lòng gửi và xác thực mã OTP trước', 'warning');
        setIsLoading(false);
        return;

      } catch (error) {
        console.error('Error checking email:', error);
        // Nếu check fail, vẫn cho phép tiếp tục (backend sẽ validate khi register)
        showAlert('Vui lòng gửi và xác thực mã OTP trước', 'warning');
        setIsLoading(false);
        return;
      }
    }

    if (!data.otp || data.otp.length !== 6) {
      showAlert('Vui lòng nhập mã OTP 6 chữ số', 'error');
      return;
    }
    setIsLoading(true);

    try {
      // Kiểm tra email đã tồn tại TRƯỚC KHI gọi API register
      // LƯU Ý: Chỉ block khi CHẮC CHẮN email đã tồn tại (có password hoặc Google)
      // Nếu không chắc chắn, cho phép tiếp tục và để backend validate
      console.log('🔍 [RegisterPage] Final email check before registration:', data.email);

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
          // Có token từ mock data, auto login
          setSuccessUser(user);
          setShowSuccessPopup(true);
          showAlert("Đăng ký thành công!", 'success');

          // Auto close và navigate sau 2 giây
          setTimeout(() => {
            setShowSuccessPopup(false);
            if (onSuccess) {
              onSuccess();
            }
            // Navigate based on role
            // Frontend và backend đều dùng 'attendee', không cần normalize
            const role = user?.role;
            
            if (role === 'admin') {
              navigate("/admin/dashboard");
            } else {
              // User và Organizer về homepage sau khi đăng ký
              navigate("/");
            }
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
                
                {/* Demo OTP Notice */}
                {isOTPSent && demoOTP && (
                    <div className="demo-otp-notice">
                        🔑 Mã OTP (Demo): <code>{demoOTP}</code>
                    </div>
                )}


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
                  
                  {/* --- Nút Gửi OTP/Hoàn tất Đăng ký --- */}
                  <div className="action-buttons-group" style={{ flexDirection: 'column', gap: '8px' }}>
                    
                    {/* Send OTP Button - Chỉ hiển thị khi OTP chưa gửi */}
                    {!isOTPSent && (
                      <button
                        type="button"
                        onClick={handleSendOTP}
                        className={`btn-primary otp-btn ${isLoading ? 'loading' : ''}`} // Sử dụng btn-primary (màu chính)
                        // Logic disabled giữ nguyên
                        disabled={
                          isLoading ||
                          !nameValue || !emailValue || !passwordValue || !confirmPasswordValue ||
                          !!validationErrors.name || !!validationErrors.email ||
                          !!validationErrors.password || !!validationErrors.confirmPassword ||
                          !!errors.name || !!errors.email || !!errors.password || !!errors.confirmPassword
                        }
                      >
                        {isLoading ? (
                          <>
                            <div className="spinner"></div>
                            Đang gửi...
                          </>
                        ) : (
                          '📤 Gửi mã xác thực'
                        )}
                      </button>
                    )}
                  
                    {/* OTP Field - Chỉ hiển thị sau khi OTP đã gửi */}
                    {isOTPSent && (
                      <div className="otp-section">
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label htmlFor="otp">MÃ OTP XÁC THỰC</label>
                            <div className="input-wrapper">
                              <input
                                id="otp"
                                {...register("otp")}
                                placeholder="000000"
                                maxLength={6}
                                className="otp-input"
                              />
                            </div>
                            {errors.otp && <p className="error-message">{errors.otp.message}</p>}
                          </div>

                          <div className="countdown-info">
                            {countdown > 0 ? (
                              <span className="countdown-text">
                                Mã xác thực sẽ hết hạn sau: <strong>{Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}</strong>
                              </span>
                            ) : (
                              <span className="expired-text">Mã xác thực đã hết hạn</span>
                            )}
                          </div>

                          <div className="resend-section">
                            <button
                              type="button"
                              className={`forgot-password ${countdown > 0 ? 'disabled' : ''}`} // Dùng lại class forgot-password của LoginPage để tạo nút link
                              onClick={handleResendOTP}
                              disabled={countdown > 0 || isLoading}
                            >
                              Gửi lại mã xác thực
                            </button>
                          </div>
                      </div>
                    )}

                    {/* Submit Button - Chỉ hiển thị sau khi OTP đã gửi */}
                    {isOTPSent && (
                      <button 
                        type="submit" 
                        className="btn-secondary" // Sử dụng btn-secondary (màu đen) cho hành động chính
                        disabled={isLoading}
                      >
                        {isLoading ? "Đang xử lý..." : "Tạo tài khoản"}
                      </button>
                    )}
                    
                    {/* Nút Chuyển sang Đăng nhập - Luôn hiển thị (Dùng btn-primary cho hành động phụ) */}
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

          <SuccessPopup
            isOpen={showSuccessPopup}
            onClose={() => {
              setShowSuccessPopup(false);
              
              // Kiểm tra xem có pending ticket purchase không TRƯỚC khi gọi onSuccess
              const pendingTicket = sessionStorage.getItem('pending_ticket_purchase');
              console.log('🎫 [RegisterPage] Pending ticket data:', pendingTicket);
              
              if (pendingTicket) {
                try {
                  const ticketData = JSON.parse(pendingTicket);
                  console.log('🎫 [RegisterPage] Parsed ticket data:', ticketData);
                  
                  sessionStorage.removeItem('pending_ticket_purchase');
                  sessionStorage.removeItem('auth_return_url');
                  
                  // Gọi onSuccess để đóng modal trước khi navigate
                  if (onSuccess) {
                    onSuccess();
                  }
                  
                  console.log('🚀 [RegisterPage] Navigating to checkout with ticket data');
                  // Chuyển đến trang checkout với thông tin vé đã lưu
                  setTimeout(() => navigate("/checkout", { state: ticketData }), 100);
                  return;
                } catch (error) {
                  console.error('❌ [RegisterPage] Error parsing pending ticket data:', error);
                }
              }
              
              // Không có pending ticket -> gọi onSuccess và redirect bình thường theo role  
              if (onSuccess) {
                onSuccess();
              }
              
              const role = successUser?.role;
              console.log('👤 [RegisterPage] No pending ticket, redirecting by role:', role);
              
              if (role === 'admin') {
                navigate("/admin/dashboard");
              } else {
                navigate("/");
              }
            }}
            title="Tạo tài khoản thành công!"
            message="Chào mừng bạn đến với Tickzy"
            autoCloseMs={2000}
            user={successUser}
          />
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;