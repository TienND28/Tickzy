import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Star, Calendar, MapPin, ArrowRight } from 'lucide-react';
import { FiMoon, FiSun } from 'react-icons/fi';
import './EventReviewListPage.scss';

// Type assertion for React 19 compatibility
const IconMoon = FiMoon as React.ComponentType<{ className?: string }>;
const IconSun = FiSun as React.ComponentType<{ className?: string }>;

interface ReviewableEvent {
  id: string;
  title: string;
  date: string;
  venue: string;
  cover: string;
  organizer: {
    name: string;
    logo: string;
  };
  hasReviewed: boolean;
}

const EventReviewListPage: React.FC = () => {
  const navigate = useNavigate();
  // Mock data - khởi tạo ngay như trang "Vé của tôi"
  const [events] = useState<ReviewableEvent[]>([
    {
      id: 'EVT123',
      title: 'Lễ hội âm thanh Hà Nội 2025',
      date: '2025-03-15',
      venue: 'Nhà hát lớn Hà Nội',
      cover: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&h=600&fit=crop',
      organizer: {
        name: 'Công ty Tổ chức Sự kiện ABC',
        logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=200&h=200&fit=crop',
      },
      hasReviewed: false,
    },
    {
      id: 'EVT456',
      title: 'Workshop Công nghệ 2025',
      date: '2025-04-20',
      venue: 'Trung tâm Hội nghị Quốc gia',
      cover: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=1200&h=600&fit=crop',
      organizer: {
        name: 'Tech Events Vietnam',
        logo: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=200&h=200&fit=crop',
      },
      hasReviewed: true,
    },
    {
      id: 'EVT888',
      title: 'Tech Conference 2025',
      date: '2025-06-25',
      venue: 'Trung tâm Hội nghị Quốc tế',
      cover: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&h=600&fit=crop',
      organizer: {
        name: 'Global Tech Solutions',
        logo: 'https://images.unsplash.com/photo-1518770660439-463619088552?w=200&h=200&fit=crop',
      },
      hasReviewed: false,
    },
  ]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<string>('all');

  // Check for dark mode and sync with document
  useEffect(() => {
    const checkDarkMode = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      const isDark = theme === 'dark';
      setIsDarkMode(isDark);
    };

    // Check initial theme
    checkDarkMode();

    // Listen for theme changes from other components
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    return () => observer.disconnect();
  }, []);

  const toggleDarkMode = () => {
    const newTheme = isDarkMode ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    setIsDarkMode(!isDarkMode);
  };

  const handleReviewClick = (eventId: string) => {
    navigate(`/dashboard/review/${eventId}`);
  };

  // Filter events based on selected filter
  const filteredEvents = events.filter((event) => {
    if (reviewFilter === 'all') return true;
    if (reviewFilter === 'notReviewed') return !event.hasReviewed;
    if (reviewFilter === 'reviewed') return event.hasReviewed;
    return true;
  });

  const reviewFilters = [
    { id: 'all', label: 'Tất cả' },
    { id: 'notReviewed', label: 'Chưa đánh giá' },
    { id: 'reviewed', label: 'Đã đánh giá' },
  ];

  return (
    <div className="review-list-page">
      {/* Header Bar - giống Vé của tôi */}
      <div className="review-header-bar">
        <div className="header-left">
          <div className="header-icon-wrapper">
            <Sparkles size={24} className="header-icon" />
          </div>
          <div className="header-text">
            <h1 className="page-title">Gửi Feedback cho Tổ chức</h1>
            <p className="page-description">
              Chia sẻ ý kiến của bạn để giúp tổ chức cải thiện các sự kiện tới
            </p>
          </div>
        </div>
        <div className="header-actions">
          <button
            className="header-action-btn"
            onClick={toggleDarkMode}
            aria-label="Toggle dark mode"
          >
            {isDarkMode ? (
              <IconSun className="action-icon" />
            ) : (
              <IconMoon className="action-icon" />
            )}
          </button>
        </div>
      </div>

      {/* Review Filters */}
      <div className="review-filters">
        {reviewFilters.map((filter) => (
          <button
            key={filter.id}
            className={`review-filter-btn ${reviewFilter === filter.id ? 'active' : ''}`}
            onClick={() => setReviewFilter(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {filteredEvents.length === 0 ? (
        <div className="empty-state">
          <Sparkles size={64} />
          <h2>
            {reviewFilter === 'notReviewed'
              ? 'Chưa có sự kiện nào cần đánh giá'
              : reviewFilter === 'reviewed'
              ? 'Chưa có sự kiện nào đã đánh giá'
              : 'Chưa có sự kiện nào'}
          </h2>
          <p>Bạn sẽ thấy các sự kiện đã tham gia ở đây sau khi sự kiện kết thúc</p>
        </div>
      ) : (
        <div className="events-grid">
          {filteredEvents.map((event) => (
            <div
              key={event.id}
              className={`event-card ${event.hasReviewed ? 'reviewed' : ''}`}
              onClick={() => !event.hasReviewed && handleReviewClick(event.id)}
            >
              <div className="event-cover">
                <img src={event.cover} alt={event.title} />
                <div className="cover-overlay" />
                {event.hasReviewed && (
                  <div className="reviewed-badge">
                    <Star size={16} fill="currentColor" />
                    <span>Đã đánh giá</span>
                  </div>
                )}
              </div>
              <div className="event-content">
                <div className="organizer-info">
                  <img src={event.organizer.logo} alt={event.organizer.name} className="organizer-logo" />
                  <span className="organizer-name">{event.organizer.name}</span>
                </div>
                <h3 className="event-title">{event.title}</h3>
                <div className="event-meta">
                  <div className="meta-item">
                    <Calendar size={16} />
                    <span>{event.date}</span>
                  </div>
                  <div className="meta-item">
                    <MapPin size={16} />
                    <span>{event.venue}</span>
                  </div>
                </div>
                {!event.hasReviewed && (
                  <button className="review-btn">
                    <span>Đánh giá ngay</span>
                    <ArrowRight size={18} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EventReviewListPage;

