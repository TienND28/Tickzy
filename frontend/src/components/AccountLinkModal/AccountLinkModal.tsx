import React, { useState } from 'react';
import './AccountLinkModal.scss';

interface AccountLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  googleCredential: string;
  onConfirm: (password: string) => void;
  isLoading?: boolean;
  error?: string;
}

const AccountLinkModal: React.FC<AccountLinkModalProps> = ({
  isOpen,
  onClose,
  email,
  googleCredential,
  onConfirm,
  isLoading = false,
  error
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim()) {
      onConfirm(password);
    }
  };

  return (
    <div className="account-link-modal-overlay">
      <div className="account-link-modal">
        <div className="modal-header">
          <h3>Liên kết tài khoản</h3>
          <button 
            className="close-btn"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>

        <div className="modal-body">
          <div className="info-section">
            <div className="icon">🔗</div>
            <h4>Tài khoản đã tồn tại</h4>
            <p>
              Email <strong>{email}</strong> đã được đăng ký trước đó. 
              Để liên kết với Google, vui lòng nhập mật khẩu hiện tại.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="link-form">
            <div className="form-group">
              <label htmlFor="password">Mật khẩu hiện tại</label>
              <div className="password-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu của bạn"
                  required
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "👁️" : "👁️‍🗨️"}
                </button>
              </div>
            </div>

            {error && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                {error}
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={onClose}
                disabled={isLoading}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="btn-confirm"
                disabled={isLoading || !password.trim()}
              >
                {isLoading ? (
                  <>
                    <span className="spinner"></span>
                    Đang liên kết...
                  </>
                ) : (
                  'Liên kết tài khoản'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AccountLinkModal;