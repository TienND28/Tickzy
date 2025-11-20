import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../../hooks/reduxHooks";
import { logout } from "../../../../features/auth/authSlice";
import { useLoginModal } from "../../../../contexts/LoginModalContext";
import "./Header.scss";

const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const { openLoginModal } = useLoginModal();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    // Calculate scroll progress
    const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrolled = window.scrollY;
    const progress = scrollHeight > 0 ? (scrolled / scrollHeight) * 100 : 0;
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.user-menu-wrapper')) {
        setIsAvatarMenuOpen(false);
      }
    };

    if (isAvatarMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isAvatarMenuOpen]);

  // --- HÀM MỚI: Xử lý logic tìm kiếm thông minh ---
  const handleSearchAction = () => {
    const trimmedQuery = searchQuery.trim();
    if (!trimmedQuery) return;

    const lowerCaseQuery = trimmedQuery.toLowerCase();

    // Logic điều hướng tùy theo từ khóa
    if (lowerCaseQuery === 'trang chủ' || lowerCaseQuery === 'home' || lowerCaseQuery === 'homepage'|| lowerCaseQuery === 'Sự kiện sắp diễn ra' || lowerCaseQuery === 'Top sự kiện đang hot' || lowerCaseQuery === 'sự kiện nổi bật') {
      navigate('/');
    } 
    else if (lowerCaseQuery === 'sự kiện' || lowerCaseQuery === 'khám phá' || lowerCaseQuery === 'events' || lowerCaseQuery === 'discover') {
      navigate('/discover');
    } 
    else {
      // Mặc định: Tìm kiếm tại trang Discover
      navigate(`/discover?search=${encodeURIComponent(trimmedQuery)}`);
    }
  };
  // ------------------------------------------------

  const handleLogout = (e: React.MouseEvent) => {
    // QUAN TRỌNG: Prevent default và stop propagation NGAY LẬP TỨC
    e.preventDefault();
    e.stopPropagation();
    e.nativeEvent.stopImmediatePropagation();
    
    console.log('🚪 [Header] Logging out...', {
      timestamp: new Date().toISOString()
    });
    
    // QUAN TRỌNG: Tạo một function logout độc lập, không phụ thuộc vào React
    const performLogout = () => {
      console.log('🔄 [Header] Performing logout cleanup...');
      
      // Xóa tất cả localStorage liên quan đến auth
      const keysToRemove = [
        'auth_token',
        'auth_user',
        'google_login_pending_token',
        'google_login_pending_user',
        'google_login_pending_time',
        'google_login_popup_active',
        'google_login_popup_timestamp'
      ];
      
      keysToRemove.forEach(key => {
        try {
          localStorage.removeItem(key);
          console.log(`✅ [Header] Removed localStorage: ${key}`);
        } catch (err) {
          console.error(`❌ [Header] Error removing ${key}:`, err);
        }
      });
      
      // Xóa sessionStorage
      try {
        sessionStorage.removeItem('pending_google_email');
        sessionStorage.setItem('is_logging_out', 'true');
        console.log('✅ [Header] Removed sessionStorage and set logout flag');
      } catch (err) {
        console.error('❌ [Header] Error with sessionStorage:', err);
      }
      
      // Clear Redux state (dispatch logout)
      try {
        dispatch(logout());
        console.log('✅ [Header] Dispatched logout action');
      } catch (err) {
        console.error('❌ [Header] Error dispatching logout:', err);
      }
      
      // QUAN TRỌNG: Dùng window.location.replace để redirect
      console.log('🔄 [Header] Redirecting to homepage...');
      window.location.replace("/");
    };
    
    // Gọi performLogout ngay lập tức
    performLogout();
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <header className={`event-header ${isScrolled ? "scrolled" : ""}`}>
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

          {/* Search Bar - ĐÃ CẬP NHẬT */}
          <div className="search-container">
            <button 
              className="search-icon"
              onClick={handleSearchAction} // Cập nhật sự kiện click
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
            </button>
            <input
              type="text"
              placeholder=""
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSearchAction(); // Cập nhật sự kiện Enter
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
                    // Tự động tìm kiếm sau khi nói xong (nếu muốn)
                    // handleSearchAction(); 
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
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </button>
          </div>
        </nav>

        {/* Action Buttons - Always show first two buttons */}
        <div className="action-buttons">
          <button 
            className="create-event-btn"
            onClick={() => {
              if (user) {
                navigate('/dashboard/events/create');
              } else {
                openLoginModal();
              }
            }}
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
            
            {/* Login Button or User Avatar */}
            {user ? (
              <div className="user-menu-wrapper">
                <button
                  className="login-btn user-btn"
                  onClick={() => setIsAvatarMenuOpen(!isAvatarMenuOpen)}
                  title={`${user?.fullName || user?.name || 'Người dùng'} (${user?.email || ''})`} // Tooltip hiện đầy đủ tên + email
                >
                  <span className="user-avatar-small">
                    {user?.avatar || user?.picture ? (
                      <img
                        src={user?.avatar || user?.picture || ''}
                        alt={user?.fullName || user?.name || user?.email || 'User'}
                        className="avatar-img"
                      />
                    ) : (
                      <span className="avatar-letter">
                        {(user?.fullName || user?.name || user?.email || 'U')
                          .charAt(0)
                          .toUpperCase()}
                      </span>
                    )}
                  </span>
                  <span className="user-name-short">
                    {(user?.fullName || user?.name || user?.email || 'User').split(' ')[0]}
                  </span>
                </button>

                {/* Dropdown Menu */}
                {isAvatarMenuOpen && (
                  <div className="user-dropdown">
                    <div className="dropdown-menu">
                      <div
                        className="dropdown-item"
                        onClick={() => {
                          navigate("/dashboard");
                          setIsAvatarMenuOpen(false);
                        }}
                      >
                        <span>Tài khoản của tôi</span>
                      </div>
                      <div
                        className="dropdown-item"
                        onClick={() => {
                          navigate("/dashboard/settings");
                          setIsAvatarMenuOpen(false);
                        }}
                      >
                        <span>Cài đặt</span>
                      </div>
                      <div
                        className="dropdown-item"
                        onClick={() => {
                          navigate("/wallet");
                          setIsAvatarMenuOpen(false);
                        }}
                      >
                        <span>Ví của tôi</span>
                      </div>
                      <div className="dropdown-divider"></div>
                      <div
                        className="dropdown-item logout-item"
                        onClick={handleLogout}
                        onMouseDown={(e) => {
                          // Prevent default ngay cả khi mousedown
                          e.preventDefault();
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleLogout(e as any);
                          }
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <span>Đăng xuất</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                className="login-btn"
                onClick={() => openLoginModal()}
              >
                Đăng nhập
              </button>
            )}
          </div>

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

          <Link
            to="/discover"
            className={`mobile-nav-link ${location.pathname === "/discover" ? "active" : ""}`}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <span className="mobile-icon">🔍</span>
            <span>Khám phá</span>
          </Link>

          <Link
            to="/news"
            className={`mobile-nav-link ${location.pathname === "/news" ? "active" : ""}`}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <span className="mobile-icon">📰</span>
            <span>Tin tức</span>
          </Link>

          <Link
            to="/contact"
            className={`mobile-nav-link ${location.pathname === "/contact" ? "active" : ""}`}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <span className="mobile-icon">📞</span>
            <span>Liên hệ</span>
          </Link>

          {user ? (
            <>
              <Link
                to={user ? "/dashboard/events/create" : "/create-event"}
                className={`mobile-nav-link ${location.pathname === "/dashboard/events/create" || location.pathname === "/create-event" ? "active" : ""}`}
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (!user) {
                    openLoginModal();
                  }
                }}
              >
                <span className="mobile-icon">➕</span>
                <span>Tạo sự kiện</span>
              </Link>
              <Link
                to="/dashboard"
                className={`mobile-nav-link ${location.pathname === "/dashboard" ? "active" : ""}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="mobile-icon">📊</span>
                <span>Dashboard</span>
              </Link>
              <button 
                type="button"
                onClick={handleLogout}
                onMouseDown={(e) => {
                  // Prevent default ngay cả khi mousedown
                  e.preventDefault();
                }}
                className="mobile-nav-link logout"
                style={{ cursor: 'pointer' }}
              >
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