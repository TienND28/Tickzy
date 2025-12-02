import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../../hooks/reduxHooks";
import { logout } from "../../../../features/auth/authSlice";
import { useLoginModal } from "../../../../contexts/LoginModalContext";
import { getAllNotifications, Notification } from "../../../../services/notificationService";
import NotificationDetailModal from "../../../common/NotificationDetailModal";
import "./Header.scss";

// --- 1. DỮ LIỆU MOCK (GIỮ NGUYÊN) ---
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
  const [isNotificationMenuOpen, setIsNotificationMenuOpen] = useState(false);
  
  // --- STATE SEARCH ---
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]); 
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [isListening, setIsListening] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  // --- STATE NOTIFICATIONS ---
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [showAllNotifications, setShowAllNotifications] = useState(false);
  const [notificationPage, setNotificationPage] = useState(1);
  const [notificationTotal, setNotificationTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [viewedNotificationIds, setViewedNotificationIds] = useState<Set<string>>(new Set());
  const [notificationTab, setNotificationTab] = useState<'all' | 'unread'>('all');
  const [showPreviousNotifications, setShowPreviousNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(null);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // --- [NEW] Ref để lưu trữ instance của SpeechRecognition ---
  const recognitionRef = useRef<any>(null);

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
      if (!(e.target as Element).closest('.notification-menu-wrapper')) setIsNotificationMenuOpen(false);
    };
    if (isAvatarMenuOpen || isNotificationMenuOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isAvatarMenuOpen, isNotificationMenuOpen]);

  useEffect(() => {
    const handleClickOutsideSearch = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutsideSearch);
    return () => document.removeEventListener("mousedown", handleClickOutsideSearch);
  }, []);

  // Load viewed notification IDs from localStorage
  useEffect(() => {
    if (user && user.id) {
      const stored = localStorage.getItem(`viewed_notifications_${user.id}`);
      if (stored) {
        try {
          const ids = JSON.parse(stored);
          setViewedNotificationIds(new Set(ids));
        } catch (error) {
          console.error('Error parsing viewed notifications:', error);
        }
      }
    } else {
      setViewedNotificationIds(new Set());
    }
  }, [user]);

  // Fetch notifications when user is logged in
  useEffect(() => {
    if (user) {
      fetchNotifications(1, 10, false);
      // Refresh notifications every 30 seconds
      const interval = setInterval(() => {
        if (!showAllNotifications) {
          fetchNotifications(1, 10, false);
        }
      }, 30000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
      setShowAllNotifications(false);
      setNotificationPage(1);
      setNotificationTotal(0);
      setViewedNotificationIds(new Set());
    }
  }, [user]);

  const markNotificationsAsViewed = (notificationList: Notification[]) => {
    if (user && notificationList.length > 0 && isNotificationMenuOpen) {
      const newViewedIds = new Set(viewedNotificationIds);
      notificationList.forEach(notification => {
        newViewedIds.add(notification._id);
      });
      setViewedNotificationIds(newViewedIds);
      
      // Lưu vào localStorage
      if (user.id) {
        localStorage.setItem(
          `viewed_notifications_${user.id}`,
          JSON.stringify(Array.from(newViewedIds))
        );
      }
    }
  };

  const fetchNotifications = async (page: number = 1, limit: number = 10, append: boolean = false) => {
    if (!user) return;
    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setNotificationsLoading(true);
      }
      const response = await getAllNotifications({
        page,
        limit,
        status: 'active',
        sortField: 'createdAt',
        sortOrder: 'desc'
      });
      const newNotifications = response.data || [];
      
      if (append) {
        setNotifications(prev => [...prev, ...newNotifications]);
      } else {
        setNotifications(newNotifications);
      }
      setNotificationTotal(response.total || 0);
      setNotificationPage(page);
      
      // Đánh dấu thông báo đã xem nếu dropdown đang mở
      if (isNotificationMenuOpen && newNotifications.length > 0) {
        markNotificationsAsViewed(newNotifications);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      if (!append) {
        setNotifications([]);
      }
    } finally {
      setNotificationsLoading(false);
      setLoadingMore(false);
    }
  };

  const handleLoadMoreNotifications = async () => {
    if (!showPreviousNotifications) {
      // Lần đầu click - hiển thị thông báo trước đó
      setShowPreviousNotifications(true);
      // Load thêm thông báo để có đủ dữ liệu
      if (!showAllNotifications) {
        setShowAllNotifications(true);
        await fetchNotifications(1, 50, false);
      }
    } else if (!showAllNotifications) {
      // Đã hiển thị "Trước đó", giờ load tất cả
      setShowAllNotifications(true);
      await fetchNotifications(1, 50, false);
    } else {
      // Đã hiển thị tất cả, load thêm nếu còn
      const nextPage = notificationPage + 1;
      const totalPages = Math.ceil(notificationTotal / 50);
      if (nextPage <= totalPages) {
        await fetchNotifications(nextPage, 50, true);
      }
    }
  };

  // Hàm tính thời gian đã trôi qua
  const getTimeAgo = (date: Date): string => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) {
      return 'Vừa xong';
    }
    
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes} phút`;
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours} giờ`;
    }
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) {
      return `${diffInDays} ngày`;
    }
    
    return date.toLocaleDateString('vi-VN', {
      day: 'numeric',
      month: 'short'
    });
  };

  const handleNotificationDropdownOpen = () => {
    const wasOpen = isNotificationMenuOpen;
    const willBeOpen = !isNotificationMenuOpen;
    setIsNotificationMenuOpen(willBeOpen);
    
    if (!wasOpen && willBeOpen) {
      // Khi mở dropdown, đánh dấu tất cả thông báo hiện tại là đã xem
      if (user && notifications.length > 0) {
        const newViewedIds = new Set(viewedNotificationIds);
        notifications.forEach(notification => {
          newViewedIds.add(notification._id);
        });
        setViewedNotificationIds(newViewedIds);
        
        // Lưu vào localStorage
        if (user.id) {
          localStorage.setItem(
            `viewed_notifications_${user.id}`,
            JSON.stringify(Array.from(newViewedIds))
          );
        }
      }
      
      // Reset về 10 thông báo đầu tiên và ẩn phần "Trước đó"
      setShowAllNotifications(false);
      setShowPreviousNotifications(false);
      fetchNotifications(1, 10, false);
    }
  };

  // Tính số thông báo chưa đọc (chưa được xem)
  const unreadNotifications = notifications.filter(
    notification => !viewedNotificationIds.has(notification._id)
  );
  const unreadCount = unreadNotifications.length;

  // Phân loại thông báo
  const getFilteredNotifications = () => {
    const filtered = notificationTab === 'unread' ? unreadNotifications : notifications;
    
    // Phân loại theo thời gian
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const newNotifications = filtered.filter(n => {
      const createdAt = new Date(n.createdAt);
      return createdAt >= oneDayAgo;
    });
    
    const previousNotifications = filtered.filter(n => {
      const createdAt = new Date(n.createdAt);
      return createdAt < oneDayAgo;
    });
    
    return { newNotifications, previousNotifications };
  };

  const { newNotifications, previousNotifications } = getFilteredNotifications();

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

  // --- [NEW] TÍNH NĂNG TÌM KIẾM BẰNG GIỌNG NÓI ---
  const handleVoiceSearch = () => {
    // Nếu đang nghe thì dừng lại (toggle)
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    // Kiểm tra trình duyệt có hỗ trợ không
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Trình duyệt của bạn không hỗ trợ tìm kiếm bằng giọng nói.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.lang = 'vi-VN'; // Thiết lập ngôn ngữ tiếng Việt
    recognition.continuous = false; // Chỉ nghe 1 câu rồi dừng
    recognition.interimResults = false; // Không lấy kết quả tạm thời

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (transcript) {
        setSearchQuery(transcript); // Điền text vào ô input
        handleSearchAction(transcript); // Tự động tìm kiếm luôn (hoặc bỏ dòng này nếu muốn user tự ấn enter)
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Lỗi nhận diện giọng nói:", event.error);
      setIsListening(false);
    };

    recognition.start();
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
              placeholder={isListening ? "Đang nghe..." : ""} // Thay đổi placeholder khi đang nghe
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setShowDropdown(true)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSearchAction(); }}
              className={`search-input ${isListening ? "listening-mode" : ""}`}
            />
            
            {/* [UPDATED] Button Mic với logic handleVoiceSearch */}
            <button 
              className={`mic-button ${isListening ? 'listening' : ''}`} 
              onClick={handleVoiceSearch}
              title="Tìm kiếm bằng giọng nói"
            >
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

              {user && (
                <div className="notification-menu-wrapper" ref={notificationRef}>
                  <button 
                    className="notification-btn" 
                    onClick={handleNotificationDropdownOpen}
                    title="Thông báo"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                    {unreadCount > 0 && (
                      <span className="notification-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
                    )}
                  </button>
                  {isNotificationMenuOpen && (
                    <div className="notification-dropdown">
                      <div className="notification-header">
                        <h3>Thông báo</h3>
                        {notificationsLoading && <span className="loading-text">Đang tải...</span>}
                      </div>
                      
                      {/* Tabs */}
                      <div className="notification-tabs">
                        <button 
                          className={`notification-tab ${notificationTab === 'all' ? 'active' : ''}`}
                          onClick={() => setNotificationTab('all')}
                        >
                          Tất cả
                        </button>
                        <button 
                          className={`notification-tab ${notificationTab === 'unread' ? 'active' : ''}`}
                          onClick={() => setNotificationTab('unread')}
                        >
                          Chưa đọc
                        </button>
                      </div>

                      <div 
                        className="notification-list"
                        onWheel={(e) => {
                          // Ngăn scroll background khi scroll trong notification list
                          const element = e.currentTarget;
                          const { scrollTop, scrollHeight, clientHeight } = element;
                          const delta = e.deltaY;
                          
                          // Nếu scroll lên và đã ở đầu, hoặc scroll xuống và đã ở cuối
                          // thì ngăn event bubble lên parent (background)
                          if ((delta < 0 && scrollTop === 0) || 
                              (delta > 0 && scrollTop + clientHeight >= scrollHeight - 1)) {
                            e.stopPropagation();
                          }
                        }}
                      >
                        {newNotifications.length === 0 && (!showPreviousNotifications || previousNotifications.length === 0) && !notificationsLoading ? (
                          <div className="no-notifications">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                            </svg>
                            <p>Không có thông báo mới</p>
                          </div>
                        ) : (
                          <>
                            {/* Section Mới */}
                            {newNotifications.length > 0 && (
                              <div className="notification-section">
                                <div className="notification-section-header">
                                  <h4>Mới</h4>
                                </div>
                                {newNotifications.map((notification) => {
                                  const isUnread = !viewedNotificationIds.has(notification._id);
                                  return (
                                    <div 
                                      key={notification._id} 
                                      className="notification-item"
                                      onClick={() => {
                                        setSelectedNotificationId(notification._id);
                                        setSelectedNotification(notification);
                                        setIsDetailModalOpen(true);
                                        setIsNotificationMenuOpen(false);
                                      }}
                                    >
                                      <div className="notification-image">
                                        {notification.image ? (
                                          <img src={notification.image} alt={notification.title} />
                                        ) : (
                                          <div className="notification-image-placeholder">
                                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                                            </svg>
                                          </div>
                                        )}
                                      </div>
                                      <div className="notification-content">
                                        <p className="notification-text">
                                          {notification.title}
                                          {notification.content && notification.content !== notification.title && (
                                            <span className="notification-content-text"> {notification.content}</span>
                                          )}
                                        </p>
                                        <span className="notification-time">
                                          {getTimeAgo(new Date(notification.createdAt))}
                                        </span>
                                      </div>
                                      {isUnread && <div className="notification-unread-dot"></div>}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Section Trước đó - chỉ hiển thị khi bấm "Xem các thông báo trước đó" */}
                            {showPreviousNotifications && previousNotifications.length > 0 && (
                              <div className="notification-section">
                                <div className="notification-section-header">
                                  <h4>Trước đó</h4>
                                </div>
                                {previousNotifications.map((notification) => {
                                  const isUnread = !viewedNotificationIds.has(notification._id);
                                  return (
                                    <div 
                                      key={notification._id} 
                                      className="notification-item"
                                      onClick={() => {
                                        setSelectedNotificationId(notification._id);
                                        setSelectedNotification(notification);
                                        setIsDetailModalOpen(true);
                                        setIsNotificationMenuOpen(false);
                                      }}
                                    >
                                      <div className="notification-image">
                                        {notification.image ? (
                                          <img src={notification.image} alt={notification.title} />
                                        ) : (
                                          <div className="notification-image-placeholder">
                                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                                            </svg>
                                          </div>
                                        )}
                                      </div>
                                      <div className="notification-content">
                                        <p className="notification-text">
                                          {notification.title}
                                          {notification.content && notification.content !== notification.title && (
                                            <span className="notification-content-text"> {notification.content}</span>
                                          )}
                                        </p>
                                        <span className="notification-time">
                                          {getTimeAgo(new Date(notification.createdAt))}
                                        </span>
                                      </div>
                                      {isUnread && <div className="notification-unread-dot"></div>}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {loadingMore && (
                              <div className="loading-more">
                                <span>Đang tải thêm...</span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                      {(newNotifications.length > 0 || showPreviousNotifications) && (
                        <div className="notification-footer">
                          <button 
                            className="view-all-btn"
                            onClick={handleLoadMoreNotifications}
                            disabled={loadingMore || (showAllNotifications && notificationPage * 50 >= notificationTotal)}
                          >
                            {!showPreviousNotifications
                              ? 'Xem các thông báo trước đó'
                              : showAllNotifications 
                                ? (notificationPage * 50 >= notificationTotal ? 'Đã xem tất cả' : 'Xem thêm')
                                : 'Xem tất cả'
                            }
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {user ? (
                <div className="user-menu-wrapper">
                  <button 
                    className="login-btn user-btn" 
                    onClick={() => setIsAvatarMenuOpen(!isAvatarMenuOpen)}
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
                        <div className="dropdown-item" onClick={() => { navigate("/dashboard"); setIsAvatarMenuOpen(false); }}><span>Tài khoản của tôi</span></div>
                        <div className="dropdown-item" onClick={() => { navigate("/wallet"); setIsAvatarMenuOpen(false); }}><span>Ví của tôi</span></div>
                        <div className="dropdown-item" onClick={() => { navigate("/setting"); setIsAvatarMenuOpen(false); }}><span>Cài đặt</span></div>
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
                <div 
                  className="mobile-nav-link" 
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    navigate('/dashboard');
                  }}
                >
                  <span className="mobile-icon">🔔</span>
                  <span>Thông báo</span>
                  {unreadCount > 0 && (
                    <span className="mobile-notification-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
                  )}
                </div>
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

      {/* Notification Detail Modal */}
      <NotificationDetailModal
        notificationId={selectedNotificationId}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedNotificationId(null);
          setSelectedNotification(null);
        }}
        initialNotification={selectedNotification}
      />
    </header>
  );
};

export default Header;