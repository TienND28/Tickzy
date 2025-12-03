import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../../hooks/reduxHooks";
import { logout } from "../../../../features/auth/authSlice";
import { useLoginModal } from "../../../../contexts/LoginModalContext";
import { getAllNotifications, Notification } from "../../../../services/notificationService";
import NotificationDetailModal from "../../../common/NotificationDetailModal";
import "./Header.scss";

// --- Import Service API ---
import eventService from "../../../../services/eventService"; 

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

  // --- Ref cho Voice Search ---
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
      if (!(e.target as Element).closest('.mobile-menu-toggle') && !(e.target as Element).closest('.mobile-nav')) {
        setIsMobileMenuOpen(false);
      }
    };
    if (isAvatarMenuOpen || isNotificationMenuOpen || isMobileMenuOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isAvatarMenuOpen, isNotificationMenuOpen, isMobileMenuOpen]);

  useEffect(() => {
    const handleClickOutsideSearch = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutsideSearch);
    return () => document.removeEventListener("mousedown", handleClickOutsideSearch);
  }, []);

  // Load viewed notification IDs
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

  // Fetch notifications
  useEffect(() => {
    if (user) {
      fetchNotifications(1, 10, false);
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
      setShowPreviousNotifications(true);
      if (!showAllNotifications) {
        setShowAllNotifications(true);
        await fetchNotifications(1, 50, false);
      }
    } else if (!showAllNotifications) {
      setShowAllNotifications(true);
      await fetchNotifications(1, 50, false);
    } else {
      const nextPage = notificationPage + 1;
      const totalPages = Math.ceil(notificationTotal / 50);
      if (nextPage <= totalPages) {
        await fetchNotifications(nextPage, 50, true);
      }
    }
  };

  const getTimeAgo = (date: Date): string => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Vừa xong';
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes} phút`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} giờ`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays} ngày`;
    return date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'short' });
  };

  const handleNotificationDropdownOpen = () => {
    const wasOpen = isNotificationMenuOpen;
    const willBeOpen = !isNotificationMenuOpen;
    setIsNotificationMenuOpen(willBeOpen);
    
    if (!wasOpen && willBeOpen) {
      if (user && notifications.length > 0) {
        const newViewedIds = new Set(viewedNotificationIds);
        notifications.forEach(notification => {
          newViewedIds.add(notification._id);
        });
        setViewedNotificationIds(newViewedIds);
        if (user.id) {
          localStorage.setItem(
            `viewed_notifications_${user.id}`,
            JSON.stringify(Array.from(newViewedIds))
          );
        }
      }
      setShowAllNotifications(false);
      setShowPreviousNotifications(false);
      fetchNotifications(1, 10, false);
    }
  };

  const unreadNotifications = notifications.filter(
    notification => !viewedNotificationIds.has(notification._id)
  );
  const unreadCount = unreadNotifications.length;

  const getFilteredNotifications = () => {
    const filtered = notificationTab === 'unread' ? unreadNotifications : notifications;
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

  // --- [UPDATED] XỬ LÝ TÌM KIẾM VỚI API (Client-side Filtering) ---
  useEffect(() => {
    const timer = setTimeout(async () => {
      const trimmed = searchQuery.trim().toLowerCase();
      
      if (trimmed.length > 0) {
        try {
          // Lấy 50 events mới nhất về để tự lọc
          const apiResponse = await eventService.getPublicEvents({ 
            limit: 50
          } as any);

          let eventsFromApi: any[] = [];
          
          if (Array.isArray(apiResponse)) {
            eventsFromApi = apiResponse;
          } 
          else if (apiResponse && (apiResponse as any).data) {
            eventsFromApi = (apiResponse as any).data;
          }

          if (eventsFromApi.length > 0) {
             // 1. Tự lọc (filter) tại Frontend
             const filteredEvents = eventsFromApi.filter((e: any) => {
                const name = (e.name || e.title || "").toLowerCase();
                return name.includes(trimmed); 
             });

             // 2. Map sang format hiển thị và lấy 5 cái đầu
             const mappedEvents = filteredEvents.slice(0, 5).map((e: any) => ({
                id: e._id,
                slug: e._id, 
                name: e.name || e.title,
                // date: e.startTime ? new Date(e.startTime).toLocaleDateString('vi-VN') : '', // Không cần date nữa
                type: 'event'
             }));
             
             setSuggestions(mappedEvents);
             setShowDropdown(true);
          } else {
             setSuggestions([]);
          }
        } catch (error) {
           console.error("Lỗi tìm kiếm gợi ý:", error);
           setSuggestions([]);
        }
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

  // --- TÍNH NĂNG TÌM KIẾM BẰNG GIỌNG NÓI ---
  const handleVoiceSearch = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Trình duyệt của bạn không hỗ trợ tìm kiếm bằng giọng nói.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.lang = 'vi-VN'; 
    recognition.continuous = false; 
    recognition.interimResults = false; 

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (transcript) {
        setSearchQuery(transcript);
        handleSearchAction(transcript);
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
              placeholder={isListening ? "Đang nghe..." : ""} 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setShowDropdown(true)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSearchAction(); }}
              className={`search-input ${isListening ? "listening-mode" : ""}`}
            />
            
            <button 
              className={`mic-button ${isListening ? 'listening' : ''}`} 
              onClick={handleVoiceSearch}
              title="Tìm kiếm bằng giọng nói"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /> <path d="M19 10v2a7 7 0 0 1-14 0v-2" /> <line x1="12" y1="19" x2="12" y2="23" /> <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </button>

            {showDropdown && (searchQuery.length > 0 || searchHistory.length > 0) && (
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
                              {/* [UPDATED] Đã xoá hiển thị ngày tháng và icon lịch */}
                              {/* {item.date && <div className="suggestion-date">{item.date}</div>} */}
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
                              setSearchQuery(hist);
                              handleSearchAction(hist);
                              setShowDropdown(false);
                            }}
                          >
                            <div className="suggestion-content">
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
                          const element = e.currentTarget;
                          const { scrollTop, scrollHeight, clientHeight } = element;
                          const delta = e.deltaY;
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
                                              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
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
                                              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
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
            <Link to="/" className={`mobile-nav-link ${location.pathname === "/" ? "active" : ""}`} onClick={() => setIsMobileMenuOpen(false)}>
              <span>Trang chủ</span>
            </Link>
            <Link to="/discover" className={`mobile-nav-link ${location.pathname === "/discover" ? "active" : ""}`} onClick={() => setIsMobileMenuOpen(false)}>
              <span>Khám phá</span>
            </Link>
            <Link to="/news" className={`mobile-nav-link ${location.pathname === "/news" ? "active" : ""}`} onClick={() => setIsMobileMenuOpen(false)}>
              <span>Tin tức</span>
            </Link>
            <Link to="/contact" className={`mobile-nav-link ${location.pathname === "/contact" ? "active" : ""}`} onClick={() => setIsMobileMenuOpen(false)}>
              <span>Liên hệ</span>
            </Link>
            {user ? (
              <>
                <Link to="/dashboard/events/create" className="mobile-nav-link create-event-item" onClick={() => setIsMobileMenuOpen(false)}>
                  <span>Tạo sự kiện</span>
                </Link>
                <Link to="/dashboard/subscription" className="mobile-nav-link upgrade-item" onClick={() => setIsMobileMenuOpen(false)}>
                  <span>Nâng cấp</span>
                </Link>
                <button className="mobile-nav-link login-btn" onClick={() => { openLoginModal(); setIsMobileMenuOpen(false); }}>
                  <span>Đăng nhập</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/dashboard/events/create" className="mobile-nav-link create-event-item" onClick={() => setIsMobileMenuOpen(false)}>
                  <span>Tạo sự kiện</span>
                </Link>
                <Link to="/dashboard/subscription" className="mobile-nav-link upgrade-item" onClick={() => setIsMobileMenuOpen(false)}>
                  <span>Nâng cấp</span>
                </Link>
                <button className="mobile-nav-link login-btn" onClick={() => { openLoginModal(); setIsMobileMenuOpen(false); }}>
                  <span>Đăng nhập</span>
                </button>
              </>
            )}
         </div>
      </nav>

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