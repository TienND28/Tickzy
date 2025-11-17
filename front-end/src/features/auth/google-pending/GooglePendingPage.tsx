import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../../../hooks/reduxHooks';
import { setCredentials } from '../../../features/auth/authSlice';
import { authAPI } from '../../../configs/api.config';
import { API_ENDPOINTS } from '../../../configs/api.config';
import axiosClient from '../../../api/axiosClient';
import './Google-pending.scss';

const GooglePendingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const email = searchParams.get('email');
  const token = searchParams.get('token');
  const error = searchParams.get('error');
  const errorMessageParam = searchParams.get('message');
  const [status, setStatus] = useState<'waiting' | 'verifying' | 'auto-login' | 'error'>('waiting');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Kiểm tra xem có phải đang mở trong popup không
  const isPopup = typeof window !== 'undefined' && !!window.opener && !window.opener.closed;

  // Xử lý error từ backend (khi verify thất bại và backend redirect về đây)
  useEffect(() => {
    if (error && errorMessageParam) {
      setStatus('error');
      setErrorMessage(decodeURIComponent(errorMessageParam));
      console.error('❌ [GooglePending] Error from backend:', error, errorMessageParam);
    }
  }, [error, errorMessageParam]);

  // Lưu email vào sessionStorage khi vào trang pending (từ Google login)
  useEffect(() => {
    if (email && !token) {
      // Đây là lần đầu vào trang pending (từ Google login), lưu email
      sessionStorage.setItem('pending_google_email', email);
      
      // ✅ QUAN TRỌNG: Luôn đảm bảo flag tồn tại khi vào GooglePendingPage
      // Điều này đảm bảo tab mới (từ verify email) có thể check flag
      // Không cần check isPopup vì flag cần tồn tại cho cả 2 trường hợp:
      // 1. Popup đang mở (isPopup: true)
      // 2. Popup đã đóng nhưng flag vẫn cần để tab mới check
      const hasPopupFlag = localStorage.getItem('google_login_popup_active') === 'true';
      if (!hasPopupFlag) {
        // Flag không có, tạo mới (có thể do redirect từ backend làm mất context)
        localStorage.setItem('google_login_popup_active', 'true');
        localStorage.setItem('google_login_popup_timestamp', Date.now().toString());
        console.log('💾 [GooglePending] Created popup flag in localStorage');
      } else {
        // Flag đã có, cập nhật timestamp để refresh thời gian
        localStorage.setItem('google_login_popup_timestamp', Date.now().toString());
        console.log('💾 [GooglePending] Updated popup flag timestamp');
      }
      
      console.log('💾 [GooglePending] Saved email to sessionStorage:', email);
      console.log('💾 [GooglePending] Popup flag exists: true, isPopup:', isPopup);
    }
  }, [email, token, isPopup]);

  // Tự động verify email nếu có token trong URL (từ email link)
  useEffect(() => {
    const verifyEmailIfTokenExists = async () => {
      if (!token) {
        // Không có token, hiển thị trang chờ bình thường
        setStatus('waiting');
        return;
      }

      // Có token, tự động verify email
      setStatus('verifying');
      console.log('🔐 [GooglePending] Token found, auto-verifying email...');

      try {
        // Thay vì gọi API từ frontend, redirect trực tiếp đến backend API
        // Backend sẽ verify email và redirect về /auth/google/callback với token (auto-login)
        console.log('🔄 [GooglePending] Redirecting to backend API for verification...');
        console.log('🔍 [GooglePending] Is popup:', isPopup);
        setStatus('auto-login');
        
        // Redirect đến backend API verify email
        // Backend sẽ verify và redirect về /auth/google/callback với token
        // GoogleCallbackPage sẽ gửi postMessage về parent window nếu là popup
        window.location.href = `${API_ENDPOINTS.AUTH.VERIFY_EMAIL}?token=${encodeURIComponent(token)}`;
        
        // Code này sẽ không chạy vì window.location đã thay đổi
        return;
      } catch (error: any) {
        console.error('❌ [GooglePending] Error:', error);
        setStatus('error');
        setErrorMessage(error.message || 'Không thể xác thực email. Vui lòng thử lại.');
        
        // Nếu là popup và có lỗi, gửi message về parent
        if (isPopup) {
          try {
            window.opener?.postMessage({
              type: 'GOOGLE_LOGIN_ERROR',
              error: error.message || 'Không thể xác thực email'
            }, '*');
            setTimeout(() => window.close(), 1000);
          } catch (err) {
            console.error('Error sending error message:', err);
          }
        }
      }
    };

    verifyEmailIfTokenExists();
  }, [token]);

  // Hiển thị loading khi đang verify
  if (status === 'verifying') {
    return (
      <div className="google-pending-page">
        <div className="pending-container">
          <div className="loading-content" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
            <div className="spinner-large" style={{
              width: '48px',
              height: '48px',
              border: '4px solid #e5e7eb',
              borderTop: '4px solid #667eea',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1.5rem'
            }}></div>
            <h2 style={{ color: '#374151', marginBottom: '0.5rem' }}>Đang xác thực email...</h2>
            <p style={{ color: '#6b7280' }}>Vui lòng chờ trong giây lát</p>
          </div>
        </div>
        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // Hiển thị loading khi đang auto-login
  if (status === 'auto-login') {
    return (
      <div className="google-pending-page">
        <div className="pending-container">
          <div className="loading-content" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
            <div className="spinner-large" style={{
              width: '48px',
              height: '48px',
              border: '4px solid #e5e7eb',
              borderTop: '4px solid #667eea',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1.5rem'
            }}></div>
            <h2 style={{ color: '#374151', marginBottom: '0.5rem' }}>Email đã được xác thực thành công!</h2>
            <p style={{ color: '#6b7280' }}>Đang tự động đăng nhập...</p>
          </div>
        </div>
        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // Hiển thị error nếu có lỗi
  if (status === 'error') {
    return (
      <div className="google-pending-page">
        <div className="pending-container">
          <div className="error-content" style={{ textAlign: 'center', padding: '2.5rem 2rem' }}>
            <div className="error-icon" style={{ fontSize: '4rem', marginBottom: '1rem' }}>❌</div>
            <h1 style={{ color: '#dc2626', marginBottom: '1rem' }}>Xác thực thất bại</h1>
            <p style={{ color: '#6b7280', marginBottom: '2rem' }}>{errorMessage}</p>
            <div className="error-actions" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Link to="/login" className="primary-btn" style={{ padding: '0.875rem 1.5rem', borderRadius: '8px', textDecoration: 'none', fontWeight: '600', textAlign: 'center', background: '#667eea', color: 'white' }}>
                Đăng nhập
              </Link>
              <Link to="/" className="secondary-btn" style={{ padding: '0.875rem 1.5rem', borderRadius: '8px', textDecoration: 'none', fontWeight: '600', textAlign: 'center', background: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' }}>
                Về trang chủ
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Hiển thị trang chờ bình thường (không có token)
  return (
    <div className="google-pending-page">
      <div className="pending-container">
        <div className="header">
          <div className="logo">
            <span className="logo-icon">🎪</span>
            <span className="logo-text">EventHub</span>
          </div>
        </div>

        <div className="pending-content">
          <div className="pending-icon">
            <div className="icon-circle">
              📧
            </div>
          </div>
          
          <h1 className="title">Vui lòng xác thực email của bạn</h1>
          
          <p className="description">
            {email && (
              <>Chúng tôi đã gửi email xác thực đến <strong>{email}</strong>.</>
            )}
            {!email && (
              <>Chúng tôi đã gửi email xác thực đến địa chỉ email của bạn.</>
            )}
            <br />
            Vui lòng kiểm tra hộp thư và nhấp vào link xác thực để kích hoạt tài khoản.
          </p>

          <div className="info-box">
            <div className="info-item">
              <span className="info-icon">📬</span>
              <div className="info-text">
                <strong>Kiểm tra hộp thư đến</strong>
                <span>Email có thể mất vài phút để đến</span>
              </div>
            </div>
            <div className="info-item">
              <span className="info-icon">📁</span>
              <div className="info-text">
                <strong>Kiểm tra thư mục spam</strong>
                <span>Email có thể bị chuyển vào thư mục spam</span>
              </div>
            </div>
            <div className="info-item">
              <span className="info-icon">⏰</span>
              <div className="info-text">
                <strong>Link có hiệu lực 24 giờ</strong>
                <span>Vui lòng xác thực trong vòng 24 giờ</span>
              </div>
            </div>
          </div>

          <div className="actions">
            <button
              onClick={() => {
                // Redirect đến Google login
                window.location.href = API_ENDPOINTS.AUTH.GOOGLE_START;
              }}
              className="primary-btn"
              style={{ textDecoration: 'none', border: 'none', cursor: 'pointer', width: '100%' }}
            >
              Đã xác thực, đăng nhập ngay
            </button>
            <Link to="/" className="secondary-btn">
              Về trang chủ
            </Link>
          </div>

          <div className="help-text">
            <p>Chưa nhận được email? Vui lòng kiểm tra lại địa chỉ email hoặc liên hệ hỗ trợ.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GooglePendingPage;

