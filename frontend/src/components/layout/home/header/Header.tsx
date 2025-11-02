import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../../hooks/reduxHooks";
import { logout } from "../../../../features/auth/authSlice";
import { useLoginModal } from "../../../../contexts/LoginModalContext";
import "./header.scss";

const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const { openLoginModal } = useLoginModal();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
      
      // Calculate scroll progress
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrolled = window.scrollY;
      const progress = scrollHeight > 0 ? (scrolled / scrollHeight) * 100 : 0;
      setScrollProgress(Math.min(100, Math.max(0, progress)));
    };
    
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
    setIsMobileMenuOpen(false);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <header className={`event-header ${isScrolled ? "scrolled" : ""}`}>
      {/* Scroll Progress Indicator */}
      <div className="scroll-progress">
        <div 
          className="scroll-progress-bar" 
          style={{ width: `${scrollProgress}%` }}
        ></div>
      </div>
      
      <div className="header-container">
        <Link to="/" className="logo">
          <div className="logo-wrapper">
            <img src="/Logo.png" alt="Tickzy Logo" className="footer-logo" />
            <div className="logo-text-container">
              <span className="logo-text">Tickzy</span>
              <p className="footer-slogan">Click là đi !</p>
            </div>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="desktop-nav">
          <Link
            to="/"
            className={`nav-link ${location.pathname === "/" ? "active" : ""}`}
          >
            Trang chủ
          </Link>

          <Link
            to="/discover"
            className={`nav-link ${location.pathname === "/discover" ? "active" : ""}`}
          >
            Khám phá
          </Link>

          <Link
            to="/news"
            className={`nav-link ${location.pathname === "/news" ? "active" : ""}`}
          >
            Tin tức
          </Link>

          <Link
            to="/contact"
            className={`nav-link ${location.pathname === "/contact" ? "active" : ""}`}
          >
            Liên hệ
          </Link>

          {/* Search Bar */}
          <div className="search-container">
            <button className="search-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.35-4.35"/>
              </svg>
            </button>
            <input
              type="text"
              placeholder=""
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchQuery.trim()) {
                  navigate(`/events?search=${encodeURIComponent(searchQuery)}`);
                }
              }}
              className="search-input"
            />
            <button 
              className={`mic-button ${isListening ? 'listening' : ''}`}
              onClick={() => {
                // Kiểm tra browser support
                if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
                  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
                  const recognition = new SpeechRecognition();
                  
                  recognition.continuous = false;
                  recognition.interimResults = false;
                  recognition.lang = 'vi-VN'; // Tiếng Việt
                  
                  recognition.onstart = () => {
                    setIsListening(true);
                    console.log('Bắt đầu nghe...');
                  };
                  
                  recognition.onresult = (event: any) => {
                    const transcript = event.results[0][0].transcript;
                    setSearchQuery(transcript);
                    setIsListening(false);
                  };
                  
                  recognition.onerror = (event: any) => {
                    console.error('Lỗi nhận diện giọng nói:', event.error);
                    setIsListening(false);
                  };
                  
                  recognition.onend = () => {
                    setIsListening(false);
                  };
                  
                  recognition.start();
                } else {
                  alert('Trình duyệt của bạn không hỗ trợ nhận diện giọng nói');
                }
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <line x1="12" y1="19" x2="12" y2="23"/>
                <line x1="8" y1="23" x2="16" y2="23"/>
              </svg>
            </button>
          </div>

          {/* Action Buttons */}
          {user ? (
            <div
              className="nav-dropdown user-menu"
              onMouseEnter={() => setIsAvatarMenuOpen(true)}
              onMouseLeave={() => setIsAvatarMenuOpen(false)}
            >
              <span 
                className="nav-link dropdown-trigger user-info"
                style={{ cursor: "pointer" }}
              >
                <span className="user-avatar">
                  {user.avatar || user.picture ? (
                    <img
                      src={user.avatar || user.picture}
                      alt={user.fullName || user.name || user.email}
                      className="avatar-image"
                      onError={(e) => {
                        const img = e.currentTarget;
                        const fallback = img.nextElementSibling as HTMLElement;
                        img.style.display = "none";
                        if (fallback) fallback.style.display = "flex";
                      }}
                    />
                  ) : (
                    <span className="avatar-inner">
                      {(user.fullName || user.name || user.email)
                        ?.charAt(0)
                        .toUpperCase()}
                    </span>
                  )}
                  <span className="status-dot"></span>
                </span>

                <span className="user-name">
                  {user.fullName || user.name || user.email}
                  <span className={`dropdown-arrow ${isAvatarMenuOpen ? "open" : ""}`}>
                    ▼
                  </span>
                </span>
              </span>

              {/* Dropdown menu */}
              <div 
                className={`dropdown-menu avatar-dropdown ${isAvatarMenuOpen ? "show" : ""}`}
                onClick={(e) => e.stopPropagation()}
              >
                <div 
                  className="dropdown-item" 
                  onClick={() => {
                    navigate("/dashboard");
                    setIsAvatarMenuOpen(false);
                  }}
                >
                  <span className="dropdown-icon">👤</span>
                  <span>Tài khoản của tôi</span>
                </div>
                <div className="dropdown-item" onClick={handleLogout}>
                  <span className="dropdown-icon">🚪</span>
                  <span>Đăng xuất</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="action-buttons">
              <button 
                className="create-event-btn"
                onClick={() => navigate('/create-event')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-icon">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Tạo sự kiện
              </button>
              <button 
                className="upgrade-btn"
                onClick={() => navigate('/upgrade')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-icon">
                  <polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/>
                </svg>
                Nâng cấp
              </button>
              <button 
                className="login-btn"
                onClick={openLoginModal}
              >
                Đăng nhập
              </button>
            </div>
          )}
        </nav>

        {/* Mobile Menu Toggle */}
        <button
          className={`mobile-menu-toggle ${isMobileMenuOpen ? "active" : ""}`}
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
        >
          <span className="hamburger-box">
            <span className="hamburger-inner"></span>
          </span>
        </button>
      </div>

      {/* Mobile Navigation */}
      <nav className={`mobile-nav ${isMobileMenuOpen ? "active" : ""}`}>
        <div className="mobile-nav-content">
          <Link
            to="/"
            className={`mobile-nav-link ${location.pathname === "/" ? "active" : ""}`}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <span className="mobile-icon">🏠</span>
            <span>Trang chủ</span>
          </Link>

          {user ? (
            <>
              <Link
                to="/events"
                className={`mobile-nav-link ${location.pathname === "/events" ? "active" : ""}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="mobile-icon">🎪</span>
                <span>Sự kiện</span>
              </Link>
              <Link
                to="/dashboard"
                className={`mobile-nav-link ${location.pathname === "/dashboard" ? "active" : ""}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="mobile-icon">📊</span>
                <span>Dashboard</span>
              </Link>
              <button onClick={handleLogout} className="mobile-nav-link logout">
                <span className="mobile-icon">🚪</span>
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <button
                className="mobile-nav-link"
                onClick={() => {
                  openLoginModal();
                  setIsMobileMenuOpen(false);
                }}
              >
                <span className="mobile-icon">🔐</span>
                <span>Đăng nhập</span>
              </button>
              <Link
                to="/register"
                className="mobile-nav-link primary"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="mobile-icon">✨</span>
                <span>Đăng ký ngay</span>
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Header;
