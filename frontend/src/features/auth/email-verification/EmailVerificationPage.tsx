import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authAPI } from '../../../configs/api.config';
import './Email-verification.scss';

const EmailVerificationPage: React.FC = () => {
  const [verificationStatus, setVerificationStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [searchParams] = useSearchParams();
  
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setVerificationStatus('error');
        return;
      }

      try {
        const response = await authAPI.verifyEmail(token);
        
        if (response.success) {
          setVerificationStatus('success');
          console.log('Email verified successfully');
        } else {
          setVerificationStatus('error');
        }
      } catch (error) {
        console.error('Email verification failed:', error);
        setVerificationStatus('error');
      }
    };

    verifyEmail();
  }, [token]);

  if (verificationStatus === 'loading') {
    return (
      <div className="email-verification-page">
        <div className="verification-container">
          <div className="loading-content">
            <div className="spinner-large"></div>
            <h2>Đang xác thực email...</h2>
            <p>Vui lòng chờ trong giây lát</p>
          </div>
        </div>
      </div>
    );
  }

  if (verificationStatus === 'error') {
    return (
      <div className="email-verification-page">
        <div className="verification-container">
          <div className="error-content">
            <div className="error-icon">❌</div>
            <h1>Xác thực thất bại</h1>
            <p>Link xác thực email đã hết hạn hoặc không đúng.</p>
            <div className="error-actions">
              <Link to="/register" className="primary-btn">
                Đăng ký lại
              </Link>
              <Link to="/login" className="secondary-btn">
                Đăng nhập
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="email-verification-page">
      <div className="verification-container">
        <div className="header">
          <div className="logo">
            <span className="logo-icon">🎪</span>
            <span className="logo-text">EventHub</span>
          </div>
        </div>

        <div className="success-content">
          <div className="success-icon">
            <div className="icon-circle">
              ✅
            </div>
          </div>
          
          <h1 className="title">Xác thực email thành công!</h1>
          
          <p className="description">
            {email && (
              <>Email <strong>{email}</strong> đã được xác thực thành công.</>
            )}
            <br />
            Bạn có thể đăng nhập và sử dụng tất cả tính năng của EventHub.
          </p>

          <div className="success-features">
            <div className="feature-item">
              <span className="feature-icon">🎪</span>
              <span>Tạo và quản lý sự kiện</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🎫</span>
              <span>Mua và bán vé online</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">📊</span>
              <span>Theo dõi thống kê chi tiết</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🔔</span>
              <span>Nhận thông báo quan trọng</span>
            </div>
          </div>

          <div className="actions">
            <Link to="/login" className="primary-btn">
              Đăng nhập ngay
            </Link>
            <Link to="/" className="secondary-btn">
              Về trang chủ
            </Link>
          </div>
        </div>

        <div className="security-info">
          <div className="security-badge">
            <span className="security-icon">🔒</span>
            <div className="security-text">
              <strong>Tài khoản đã được kích hoạt</strong>
              <span>Bạn có thể sử dụng đầy đủ tính năng</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailVerificationPage;