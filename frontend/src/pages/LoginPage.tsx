import React, { useEffect } from 'react';
import './login.scss';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useAppDispatch, useAppSelector } from '../hooks/reduxHooks';
import { login as loginThunk, setCredentials, clearError as clearErrorAction } from '../features/auth/authSlice';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';

type LoginForm = { email: string; password: string };

const schema = yup.object({
  email: yup.string().email('Email không hợp lệ').required('Bắt buộc'),
  password: yup.string().min(4, 'Mật khẩu ít nhất 4 ký tự').required('Bắt buộc'),
});

const LoginPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { token, loading, error } = useAppSelector((s) => s.auth);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: yupResolver(schema),
  });

  useEffect(() => {
    if (token) navigate('/');
    return () => {
      dispatch(clearErrorAction());
    };
  }, [token, navigate, dispatch]);

  const onSubmit = (data: LoginForm) => {
    // nếu bạn có thunk login -> gọi dispatch(loginThunk(...))
    // ở đây mình mock call: sẽ dispatch setCredentials giả lập
    dispatch(loginThunk({ email: data.email, password: data.password }) as any);
  };

  // Google success handler
  const handleGoogleSuccess = async (res: CredentialResponse | undefined) => {
    try {
      const cred = res?.credential;
      if (!cred) throw new Error('Không nhận được credential từ Google');

      // gửi idToken lên backend: axiosClient.post('/auth/google', { token: cred })
      // nếu backend chưa có, decode token để lấy thông tin hiển thị tạm
      const decoded: any = jwtDecode(cred);
      const user = { id: decoded.sub || decoded.email, email: decoded.email, name: decoded.name || decoded.email };
      // simulate success:
      dispatch(setCredentials({ token: cred, user }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleGoogleError = () => {
    console.warn('Google login failed');
  };

  return (
    <div className="login-page">
      <div className="overlay" />

      <div className="login-wrap">
        <div className="left-panel">
          <h1 className="brand"> {/* leave empty for your custom title */}
            <span className="big">Light Up Your Night</span>
          </h1>
          <p className="lead">Đăng nhập để tham gia những trải nghiệm âm nhạc rực rỡ</p>
        </div>

        <div className="card">
          <h2>Đăng nhập</h2>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <label>Email</label>
            <input {...register('email')} />
            <div className="err">{errors.email?.message}</div>

            <label>Mật khẩu</label>
            <input {...register('password')} type="password" />
            <div className="err">{errors.password?.message}</div>

            {error && <div className="server-err">{error}</div>}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Đang xử lý...' : 'Đăng nhập'}
            </button>

            <div className="sep">Hoặc</div>

            <div className="google-btn-wrap">
              <GoogleLogin
                onSuccess={(res) => handleGoogleSuccess(res)}
                onError={handleGoogleError}
                useOneTap
                width="100%"
              />
            </div>

          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
