import React, { useEffect, useRef, useState } from 'react';
import './SuccessPopup.scss';

interface SuccessPopupProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  user?: {
    fullName?: string;
    name?: string;
    email?: string;
    avatar?: string;
    picture?: string;
  };
  autoCloseMs?: number;
}

const SuccessPopup: React.FC<SuccessPopupProps> = ({ 
  isOpen, 
  onClose, 
  title, 
  message, 
  user 
  , autoCloseMs
}) => {
  // internal closing state for smooth transition
  const [isClosing, setIsClosing] = useState(false);
  const autoCloseTimer = useRef<number | null>(null);
  const animTimer = useRef<number | null>(null);

  // auto-close effect: schedule closeWithAnimation after autoCloseMs
  useEffect(() => {
    if (!isOpen || !autoCloseMs) return;
    autoCloseTimer.current = window.setTimeout(() => {
      // start closing animation then call onClose after animation
      setIsClosing(true);
      animTimer.current = window.setTimeout(() => onClose(), 300);
    }, autoCloseMs);

    return () => {
      if (autoCloseTimer.current) clearTimeout(autoCloseTimer.current);
      if (animTimer.current) clearTimeout(animTimer.current);
    };
  }, [isOpen, autoCloseMs, onClose]);

  if (!isOpen) return null;

  const closeWithAnimation = () => {
    // if already closing, ignore
    if (isClosing) return;
    setIsClosing(true);
    if (autoCloseTimer.current) {
      clearTimeout(autoCloseTimer.current);
      autoCloseTimer.current = null;
    }
    // call parent onClose after animation (300ms)
    animTimer.current = window.setTimeout(() => onClose(), 300);
  };

  const userName = user?.fullName || user?.name || user?.email || 'User';
  const userAvatar = user?.avatar || user?.picture;

  return (
    <div className={`success-popup-overlay ${isClosing ? 'closing' : ''}`} onClick={closeWithAnimation}>
      <div className={`success-popup ${isClosing ? 'closing' : ''}`} onClick={e => e.stopPropagation()}>
        <div className="success-popup-header">
          <div className="success-icon">
            <div className="check-mark">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <path d="M20 6L9 17l-5-5"/>
              </svg>
            </div>
          </div>
          <button className="close-button" onClick={closeWithAnimation}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="success-popup-content">
          <h2 className="success-title">{title}</h2>
          <p className="success-message">{message}</p>
          
          {user && (
            <div className="user-welcome">
              <div className="user-avatar-welcome">
                {userAvatar ? (
                  <img 
                    src={userAvatar} 
                    alt={userName}
                    className="avatar-img"
                  />
                ) : (
                  <span className="avatar-text">
                    {userName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="user-info-welcome">
                <h3>Xin chào, {userName}!</h3>
                <p>Chào mừng bạn đến với EventHub</p>
              </div>
            </div>
          )}
        </div>

        <div className="success-popup-footer">
          <button className="continue-button" onClick={onClose}>
            <span>Tiếp tục</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuccessPopup;