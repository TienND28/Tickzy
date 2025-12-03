import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Calendar, MapPin, ArrowRight, Search } from 'lucide-react';
import './EventReviewListPage.scss';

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
  const [reviewFilter, setReviewFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const handleReviewClick = (eventId: string) => {
    navigate(`/dashboard/review/${eventId}`);
  };

  // Filter events based on selected filter and search term
  const filteredEvents = events.filter((event) => {
    // Filter by review status
    const matchesFilter = 
      reviewFilter === 'all' || 
      (reviewFilter === 'notReviewed' && !event.hasReviewed) ||
      (reviewFilter === 'reviewed' && event.hasReviewed);
    
    // Filter by search term
    const matchesSearch = searchTerm === '' || 
      event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.organizer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.venue.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesFilter && matchesSearch;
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
            <Star size={24} className="header-icon" />
          </div>
          <div className="header-text">
            <h1 className="page-title">Quản lý đánh giá</h1>
            <p className="page-description">
              Chia sẻ ý kiến của bạn với nhà tổ chức để giúp họ cải thiện chất lượng sự kiện
            </p>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-filter-wrapper">
        <div className="search-box">
          <span className="search-icon">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Tìm kiếm sự kiện..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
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
          <Star size={64} />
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
              {event.hasReviewed && (
                <div className="reviewed-badge">
                  <Star size={16} fill="currentColor" />
                  <span>Đã đánh giá</span>
                </div>
              )}
              <div className="event-content">
                <div className="organizer-info">
                  <div className="logo-container">
                    {event.organizer.logo && (
                      <img 
                        src={event.organizer.logo} 
                        alt={event.organizer.name} 
                        className="organizer-logo"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          const container = target.parentElement;
                          if (container) {
                            const placeholder = container.querySelector('.organizer-logo-placeholder') as HTMLElement;
                            if (placeholder) {
                              placeholder.style.display = 'flex';
                            }
                          }
                        }}
                      />
                    )}
                    <div 
                      className="organizer-logo-placeholder"
                      style={{ display: event.organizer.logo ? 'none' : 'flex' }}
                    >
                      {event.organizer.name.charAt(0).toUpperCase()}
                    </div>
                  </div>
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

