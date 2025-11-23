import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../../hooks/reduxHooks";
import { logout } from "../../../../features/auth/authSlice";
import { useLoginModal } from "../../../../contexts/LoginModalContext";
import "./Header.scss";

// --- 1. DỮ LIỆU MOCK ---
const RAW_MOCK_DATA: Record<string, any> = {
  "1": { title: "Hội nghị Khởi nghiệp Quốc gia 2025", slug: "1" },
  "2": { title: "Diễn đàn Doanh nghiệp 2025", slug: "2" },
  "3": { title: "Workshop React & TypeScript", slug: "3" },
  "4": { title: "Workshop UI/UX Design", slug: "4" },
  "5": { title: "Workshop Marketing Digital", slug: "5" },
  "6": { title: "Music Festival 2025", slug: "6" },
  "7": { title: "Jazz Night Concert", slug: "7" },
  "8": { title: "EDM Party Night", slug: "8" },
  "9": { title: "Giải Marathon Hà Nội", slug: "9" },
  "10": { title: "Giải Bóng đá Nghiệp dư", slug: "10" },
  "11": { title: "Tournament Bơi lội 2025", slug: "11" },
  "12": { title: "Triển lãm Nghệ thuật Đương đại", slug: "12" },
  "13": { title: "Show Thời trang 2025", slug: "13" },
  "14": { title: "Biểu diễn Nhạc kịch", slug: "14" },
  "15": { title: "Hội thảo AI & Machine Learning", slug: "15" },
  "16": { title: "Tech Summit 2025", slug: "16" },
  "17": { title: "Blockchain Conference", slug: "17" }
};

const SEARCHABLE_DATA = Object.entries(RAW_MOCK_DATA).map(([key, event]) => ({
  id: key,
  slug: key,
  name: event.title,
  date: event.date,
  type: 'event'
}));

const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const { openLoginModal } = useLoginModal();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  
  // --- STATE SEARCH ---
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]); 
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [isListening, setIsListening] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const savedHistory = localStorage.getItem('search_history');
    if (savedHistory) setSearchHistory(JSON.parse(savedHistory));
  }, []);

  const addToHistory = (keyword: string) => {
    if (!keyword) return;
    const newHistory = [keyword, ...searchHistory.filter(item => item !== keyword)].slice(0, 5);
    setSearchHistory(newHistory);
    localStorage.setItem('search_history', JSON.stringify(newHistory));
  };

  const removeHistoryItem = (e: React.MouseEvent, item: string) => {
    e.stopPropagation();
    const newHistory = searchHistory.filter(h => h !== item);
    setSearchHistory(newHistory);
    localStorage.setItem('search_history', JSON.stringify(newHistory));
  };

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as Element).closest('.user-menu-wrapper')) setIsAvatarMenuOpen(false);
    };
    if (isAvatarMenuOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isAvatarMenuOpen]);

// <<<<<<< HEAD
//   // --- HÀM MỚI: Xử lý logic tìm kiếm thông minh ---
//   const handleSearchAction = () => {
//     const trimmedQuery = searchQuery.trim();
//     if (!trimmedQuery) return;

//     const lowerCaseQuery = trimmedQuery.toLowerCase();

//     // Logic điều hướng tùy theo từ khóa
//     if (lowerCaseQuery === 'trang chủ' || lowerCaseQuery === 'home' || lowerCaseQuery === 'homepage'|| lowerCaseQuery === 'Sự kiện sắp diễn ra' || lowerCaseQuery === 'Top sự kiện đang hot' || lowerCaseQuery === 'sự kiện nổi bật') {
//       navigate('/');
//     } 
//     else if (lowerCaseQuery === 'sự kiện' || lowerCaseQuery === 'khám phá' || lowerCaseQuery === 'events' || lowerCaseQuery === 'discover') {
//       navigate('/discover');
//     } 
//     else {
//       // Mặc định: Tìm kiếm tại trang Discover
//       navigate(`/discover?search=${encodeURIComponent(trimmedQuery)}`);
//     }
//   };
//   // ------------------------------------------------

//   const handleLogout = (e: React.MouseEvent) => {
//     // QUAN TRỌNG: Prevent default và stop propagation NGAY LẬP TỨC
//     e.preventDefault();
//     e.stopPropagation();
//     e.nativeEvent.stopImmediatePropagation();
    
//     console.log('🚪 [Header] Logging out...', {
//       timestamp: new Date().toISOString()
//     });
    
//     // QUAN TRỌNG: Tạo một function logout độc lập, không phụ thuộc vào React
//     const performLogout = () => {
//       console.log('🔄 [Header] Performing logout cleanup...');
      
//       // Xóa tất cả localStorage liên quan đến auth
//       const keysToRemove = [
//         'auth_token',
//         'auth_user',
//         'google_login_pending_token',
//         'google_login_pending_user',
//         'google_login_pending_time',
//         'google_login_popup_active',
//         'google_login_popup_timestamp'
//       ];
      
//       keysToRemove.forEach(key => {
//         try {
//           localStorage.removeItem(key);
//           console.log(`✅ [Header] Removed localStorage: ${key}`);
//         } catch (err) {
//           console.error(`❌ [Header] Error removing ${key}:`, err);
//         }
//       });
      
//       // Xóa sessionStorage
//       try {
//         sessionStorage.removeItem('pending_google_email');
//         sessionStorage.setItem('is_logging_out', 'true');
//         console.log('✅ [Header] Removed sessionStorage and set logout flag');
//       } catch (err) {
//         console.error('❌ [Header] Error with sessionStorage:', err);
// =======
  useEffect(() => {
    const handleClickOutsideSearch = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);

      }
    };
    document.addEventListener("mousedown", handleClickOutsideSearch);
    return () => document.removeEventListener("mousedown", handleClickOutsideSearch);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchQuery.trim().toLowerCase();
      if (trimmed.length > 0) {
        const matchedEvents = SEARCHABLE_DATA.filter(e => 
          e.name.toLowerCase().includes(trimmed)
        );
        setSuggestions(matchedEvents);
        setShowDropdown(true);
      } else {
        setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchAction = (keyword?: string) => {
    const queryToSearch = keyword || searchQuery;
    const trimmedQuery = queryToSearch.trim();
    if (!trimmedQuery) return;
    
    addToHistory(trimmedQuery);
    setShowDropdown(false);
    navigate(`/discover?search=${encodeURIComponent(trimmedQuery)}`);
  };

  const handleLogout = (e: React.MouseEvent) => {
      e.preventDefault(); e.stopPropagation(); e.nativeEvent.stopImmediatePropagation();
      const performLogout = () => {
        ['auth_token', 'auth_user', 'google_login_pending_token'].forEach(k => localStorage.removeItem(k));
        try { dispatch(logout()); } catch (err) {}
        window.location.replace("/");
      };
      performLogout();
  };

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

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

        <nav className="desktop-nav">
          <Link to="/" className={`nav-link ${location.pathname === "/" ? "active" : ""}`}>Trang chủ</Link>
          <Link to="/discover" className={`nav-link ${location.pathname === "/discover" ? "active" : ""}`}>Khám phá</Link>
          <Link to="/news" className={`nav-link ${location.pathname === "/news" ? "active" : ""}`}>Tin tức</Link>
          <Link to="/contact" className={`nav-link ${location.pathname === "/contact" ? "active" : ""}`}>Liên hệ</Link>


          <div className="search-container" ref={searchRef}>
            <button className="search-icon" onClick={() => handleSearchAction()}>

              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /> <path d="m21 21-4.35-4.35" />
              </svg>
            </button>
            
            <input
              type="text"
              placeholder=""
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
// <<<<<<< HEAD
//               onKeyDown={(e) => {
//                 if (e.key === "Enter") {
//                   handleSearchAction(); // Cập nhật sự kiện Enter
//                 }
//               }}
//               className="search-input"
//             />
//             <button
//               className={`mic-button ${isListening ? 'listening' : ''}`}
//               onClick={() => {
//                 // Kiểm tra browser support
//                 if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
//                   const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
//                   const recognition = new SpeechRecognition();

//                   recognition.continuous = false;
//                   recognition.interimResults = false;
//                   recognition.lang = 'vi-VN'; // Tiếng Việt

//                   recognition.onstart = () => {
//                     setIsListening(true);
//                     console.log('Bắt đầu nghe...');
//                   };

//                   recognition.onresult = (event: any) => {
//                     const transcript = event.results[0][0].transcript;
//                     setSearchQuery(transcript);
//                     setIsListening(false);
//                     // Tự động tìm kiếm sau khi nói xong (nếu muốn)
//                     // handleSearchAction(); 
//                   };

//                   recognition.onerror = (event: any) => {
//                     console.error('Lỗi nhận diện giọng nói:', event.error);
//                     setIsListening(false);
//                   };

//                   recognition.onend = () => {
//                     setIsListening(false);
//                   };

//                   recognition.start();
//                 } else {
//                   alert('Trình duyệt của bạn không hỗ trợ nhận diện giọng nói');
//                 }
//               }}
//             >
// =======
              onFocus={() => setShowDropdown(true)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSearchAction(); }}
              className="search-input"
            />
            
            <button className={`mic-button ${isListening ? 'listening' : ''}`} onClick={() => {}}>

              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /> <path d="M19 10v2a7 7 0 0 1-14 0v-2" /> <line x1="12" y1="19" x2="12" y2="23" /> <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </button>

            {showDropdown && (
              <div className="search-dropdown">
                <ul>
                  {searchQuery.length > 0 ? (
                    suggestions.length > 0 ? (
                      suggestions.map((item) => (
                        <li 
                          key={item.id} 
                          onClick={() => {
                            addToHistory(item.name);
                            navigate(`/event/${item.slug}`);
                            setShowDropdown(false);
                            setSearchQuery('');
                          }}
                        >
                          <div className="suggestion-content">
                            <span className="icon-type">
                               <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <circle cx="11" cy="11" r="8" />
                                  <path d="m21 21-4.35-4.35" />
                               </svg>
                            </span>
                            <div>
                              <div className="suggestion-name">{item.name}</div>
                              <div className="suggestion-date">{item.date}</div>
                            </div>
                          </div>
                        </li>
                      ))
                    ) : (
                      <div className="no-result">Không tìm thấy kết quả</div>
                    )
                  ) : (
                    searchHistory.length > 0 ? (
                      <>
                        <div className="history-label">Tìm kiếm gần đây</div>
                        {searchHistory.map((hist, index) => (
                          <li 
                            key={index}
                            onClick={() => {
                              const match = SEARCHABLE_DATA.find(e => e.name.toLowerCase() === hist.toLowerCase());
                              if (match) {
                                navigate(`/event/${match.slug}`);
                              } else {
                                setSearchQuery(hist);
                                handleSearchAction(hist);
                              }
                              setShowDropdown(false);
                            }}
                          >
                            <div className="suggestion-content">
                              <span className="icon-type history-icon">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <circle cx="12" cy="12" r="10"></circle>
                                  <polyline points="12 6 12 12 16 14"></polyline>
                                </svg>
                              </span>
                              <div className="suggestion-name">{hist}</div>
                            </div>
                            <button className="remove-history-btn" onClick={(e) => removeHistoryItem(e, hist)}>✕</button>
                          </li>
                        ))}
                      </>
                    ) : null 
                  )}
                </ul>
              </div>
            )}
          </div>
        </nav>

        <div className="action-buttons">
             {/* Button Tạo sự kiện & Nâng cấp */}
             <button className="create-event-btn" onClick={() => user ? navigate('/dashboard/events/create') : openLoginModal()}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-icon"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Tạo sự kiện
             </button>
             <button className="upgrade-btn" onClick={() => navigate('/upgrade')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-icon"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/></svg> Nâng cấp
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

             {user ? (
                <div className="user-menu-wrapper">
                  <button 
                    className="login-btn user-btn" 
                    onClick={() => setIsAvatarMenuOpen(!isAvatarMenuOpen)}
                    // Thêm tooltip hiển thị email từ code mới
                    title={`${user?.fullName || user?.name || 'Người dùng'} (${user?.email || ''})`}
                  >
                    <span className="user-avatar-small">
                      {user?.avatar || user?.picture ? <img src={user?.avatar || user?.picture} alt="U" className="avatar-img"/> : <span className="avatar-letter">{(user?.fullName || 'U').charAt(0).toUpperCase()}</span>}
                    </span>
                    <span className="user-name-short">{(user?.fullName || user?.name || 'User').split(' ')[0]}</span>
                  </button>
                  {isAvatarMenuOpen && (
                    <div className="user-dropdown">
                      <div className="dropdown-menu">
                        {/* Giữ lại menu gốc như trong comment của HEAD */}
                        <div className="dropdown-item" onClick={() => { navigate("/dashboard"); setIsAvatarMenuOpen(false); }}><span>Tài khoản của tôi</span></div>
                        <div className="dropdown-item" onClick={() => { navigate("/setting"); setIsAvatarMenuOpen(false); }}><span>Cài đặt</span></div>
                        <div className="dropdown-item" onClick={() => { navigate("/wallet"); setIsAvatarMenuOpen(false); }}><span>Ví</span></div>
                        <div className="dropdown-divider"></div>
                        <div className="dropdown-item logout-item" onClick={handleLogout}><span>Đăng xuất</span></div>

                      </div>
                    </div>
                  )}
                </div>
             ) : (
                <button className="login-btn" onClick={() => openLoginModal()}>Đăng nhập</button>
             )}
        </div>

        <button className={`mobile-menu-toggle ${isMobileMenuOpen ? "active" : ""}`} onClick={toggleMobileMenu}>
           <span className="hamburger-box"><span className="hamburger-inner"></span></span>
        </button>
      </div>
      
      <nav className={`mobile-nav ${isMobileMenuOpen ? "active" : ""}`}>
         <div className="mobile-nav-content">
            <Link to="/" className={`mobile-nav-link ${location.pathname === "/" ? "active" : ""}`} onClick={() => setIsMobileMenuOpen(false)}><span className="mobile-icon">🏠</span><span>Trang chủ</span></Link>
            <Link to="/discover" className={`mobile-nav-link ${location.pathname === "/discover" ? "active" : ""}`} onClick={() => setIsMobileMenuOpen(false)}><span className="mobile-icon">🔍</span><span>Khám phá</span></Link>
            <Link to="/news" className={`mobile-nav-link ${location.pathname === "/news" ? "active" : ""}`} onClick={() => setIsMobileMenuOpen(false)}><span className="mobile-icon">📰</span><span>Tin tức</span></Link>
            <Link to="/contact" className={`mobile-nav-link ${location.pathname === "/contact" ? "active" : ""}`} onClick={() => setIsMobileMenuOpen(false)}><span className="mobile-icon">📞</span><span>Liên hệ</span></Link>
            {user ? (
              <>
                <Link to="/dashboard/events/create" className="mobile-nav-link" onClick={() => setIsMobileMenuOpen(false)}><span className="mobile-icon">➕</span><span>Tạo sự kiện</span></Link>
                <Link to="/dashboard" className="mobile-nav-link" onClick={() => setIsMobileMenuOpen(false)}><span className="mobile-icon">📊</span><span>Dashboard</span></Link>
                <button type="button" onClick={handleLogout} className="mobile-nav-link logout"><span className="mobile-icon">🚪</span><span>Đăng xuất</span></button>
              </>
            ) : (
              <>
                <button className="mobile-nav-link" onClick={() => { openLoginModal(); setIsMobileMenuOpen(false); }}><span className="mobile-icon">🔐</span><span>Đăng nhập</span></button>
                <Link to="/register" className="mobile-nav-link primary" onClick={() => setIsMobileMenuOpen(false)}><span className="mobile-icon">✨</span><span>Đăng ký ngay</span></Link>
              </>
            )}
         </div>
      </nav>
    </header>
  );
};

export default Header;