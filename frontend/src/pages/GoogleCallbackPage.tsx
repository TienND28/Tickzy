import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

const GoogleCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const token = searchParams.get('token');
    const user = searchParams.get('user');
    const error = searchParams.get('error');

    if (token && user) {
      // Parse user data
      const userData = JSON.parse(decodeURIComponent(user));
      
      // Send message to parent window (if opened in popup)
      if (window.opener) {
        window.opener.postMessage({
          type: 'GOOGLE_LOGIN_SUCCESS',
          payload: { token, user: userData }
        }, window.location.origin);
        window.close();
      } else {
        // If not in popup, redirect normally
        localStorage.setItem('auth_token', token);
        localStorage.setItem('auth_user', JSON.stringify(userData));
        
        // Redirect based on role
        if (userData.role === 'admin') {
          navigate('/dashboard');
        } else {
          navigate('/home');
        }
      }
    } else if (error) {
      // Send error message
      if (window.opener) {
        window.opener.postMessage({
          type: 'GOOGLE_LOGIN_ERROR',
          error: error
        }, window.location.origin);
        window.close();
      } else {
        alert(`Đăng nhập thất bại: ${error}`);
        navigate('/login');
      }
    }
  }, [searchParams, navigate]);

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '5px solid #f3f3f3',
          borderTop: '5px solid #667eea',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          margin: '0 auto 20px'
        }}></div>
        <p style={{ color: '#666', fontSize: '16px' }}>Đang xử lý đăng nhập...</p>
      </div>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default GoogleCallbackPage;
