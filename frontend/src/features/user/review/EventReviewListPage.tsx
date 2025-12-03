import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Calendar, MapPin, ArrowRight, Search, Loader2 } from 'lucide-react';
import { getOrdersByEventStatus } from '../../../services/orderService';
import { getEventById } from '../../../services/eventService';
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
  const [events, setEvents] = useState<ReviewableEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Load events from backend API
  useEffect(() => {
    const loadReviewableEvents = async () => {
      try {
        setLoading(true);
        setError(null);

        // Lấy tất cả sự kiện đã kết thúc (past events) và sự kiện có thể đánh giá (can-review)
        const [pastOrders, canReviewOrders] = await Promise.all([
          getOrdersByEventStatus('past'),
          getOrdersByEventStatus('can-review'),
        ]);

        // Tạo Set các eventIds chưa đánh giá (có trong can-review)
        const canReviewEventIds = new Set<string>();
        for (const order of canReviewOrders) {
          const event = (order as any).eventId;
          if (event && typeof event !== 'string') {
            const eventId = event._id?.toString() || event.id;
            if (eventId) {
              canReviewEventIds.add(eventId);
            }
          }
        }
        
        // Map orders thành ReviewableEvent và loại bỏ duplicate
        const eventMap = new Map<string, ReviewableEvent>();
        const eventIdsToFetch = new Set<string>();

        // Bước 1: Thu thập eventIds và tạo map cơ bản
        for (const order of pastOrders) {
          const event = (order as any).eventId;
          if (!event || typeof event === 'string') continue;

          const eventId = event._id?.toString() || event.id;
          if (!eventId) continue;

          // Skip nếu đã có trong map (tránh duplicate)
          if (eventMap.has(eventId)) continue;

          // Format date từ startTime
          let eventDate = '';
          if (event.startTime) {
            const startDate = new Date(event.startTime);
            eventDate = startDate.toISOString().split('T')[0]; // YYYY-MM-DD
          }

          // Format organizer
          // ✅ FIXED: Ưu tiên dùng nameOrganization và logoOrganization từ form
          let organizerName = 'Organizer';
          let organizerLogo = '';
          
          if (event.nameOrganization) {
            organizerName = event.nameOrganization;
            organizerLogo = event.logoOrganization || '';
          } else if (event.organizerId && typeof event.organizerId === 'object') {
            organizerName = event.organizerId.name || 'Organizer';
            organizerLogo = event.organizerId.avatar || '';
          }

          // Check if user has reviewed this event
          const hasReviewed = !canReviewEventIds.has(eventId);

          // Tạo event cơ bản, venue sẽ được cập nhật sau khi fetch chi tiết
          const reviewableEvent: ReviewableEvent = {
            id: eventId,
            title: event.name || 'Sự kiện',
            date: eventDate,
            venue: 'Đang tải...', // Tạm thời, sẽ cập nhật sau
            cover: event.coverImage || event.eventImage || '',
            organizer: {
              name: organizerName,
              logo: organizerLogo,
            },
            hasReviewed: hasReviewed,
          };

          eventMap.set(eventId, reviewableEvent);
          
          // Thêm vào danh sách cần fetch chi tiết
          eventIdsToFetch.add(eventId);
        }

        // Bước 2: Fetch chi tiết event để lấy venue đầy đủ
        const eventsWithFullDetails = await Promise.all(
          Array.from(eventIdsToFetch).map(async (eventId) => {
            try {
              // Gọi API để lấy chi tiết event đầy đủ (có venue populate đầy đủ)
              const fullEvent = await getEventById(eventId) as any;
              
              // Debug: Log để kiểm tra dữ liệu organizer
              console.log(`[EventReviewListPage] Event ${eventId} organizer info:`, {
                nameOrganization: fullEvent.nameOrganization,
                logoOrganization: fullEvent.logoOrganization,
                organizerId: fullEvent.organizerId,
                hasOrganizerId: !!fullEvent.organizerId,
                organizerIdType: typeof fullEvent.organizerId
              });
              
              // Format venue đầy đủ từ fullEvent
              let venue = 'Chưa có địa điểm';
              
              if (fullEvent.customVenue) {
                const parts: string[] = [];
                if (fullEvent.customVenue.street) parts.push(fullEvent.customVenue.street);
                if (fullEvent.customVenue.ward) {
                  const ward = typeof fullEvent.customVenue.ward === 'object' 
                    ? fullEvent.customVenue.ward.name 
                    : fullEvent.customVenue.ward;
                  if (ward) parts.push(ward);
                }
                if (fullEvent.customVenue.district) {
                  const district = typeof fullEvent.customVenue.district === 'object' 
                    ? fullEvent.customVenue.district.name 
                    : fullEvent.customVenue.district;
                  if (district) parts.push(district);
                }
                if (fullEvent.customVenue.province) {
                  const province = typeof fullEvent.customVenue.province === 'object' 
                    ? fullEvent.customVenue.province.name 
                    : fullEvent.customVenue.province;
                  if (province) parts.push(province);
                }
                if (parts.length > 0) {
                  venue = parts.join(', ');
                }
              } else if (fullEvent.venue && typeof fullEvent.venue === 'object') {
                // Venue đã được populate với province, district, ward
                const venueParts: string[] = [];
                if (fullEvent.venue.name) venueParts.push(fullEvent.venue.name);
                if (fullEvent.venue.street) venueParts.push(fullEvent.venue.street);
                if (fullEvent.venue.ward && typeof fullEvent.venue.ward === 'object' && fullEvent.venue.ward.name) {
                  venueParts.push(fullEvent.venue.ward.name);
                }
                if (fullEvent.venue.district && typeof fullEvent.venue.district === 'object' && fullEvent.venue.district.name) {
                  venueParts.push(fullEvent.venue.district.name);
                }
                if (fullEvent.venue.province && typeof fullEvent.venue.province === 'object' && fullEvent.venue.province.name) {
                  venueParts.push(fullEvent.venue.province.name);
                }
                if (venueParts.length > 0) {
                  venue = venueParts.join(', ');
                } else if (fullEvent.venue.name) {
                  venue = fullEvent.venue.name;
                }
              } else if (typeof fullEvent.venue === 'string') {
                venue = fullEvent.venue;
              }

              // Cập nhật venue trong event map
              const existingEvent = eventMap.get(eventId);
              if (existingEvent) {
                existingEvent.venue = venue;
                // Cập nhật cover nếu chưa có
                if (!existingEvent.cover && (fullEvent.coverImage || fullEvent.eventImage)) {
                  existingEvent.cover = fullEvent.coverImage || fullEvent.eventImage || '';
                }
                // ✅ FIXED: Luôn ưu tiên nameOrganization từ fullEvent (thông tin tổ chức đã điền trong form)
                // Nếu có nameOrganization thì dùng, nếu không thì dùng organizerId.name
                if (fullEvent.nameOrganization) {
                  existingEvent.organizer.name = fullEvent.nameOrganization;
                  existingEvent.organizer.logo = fullEvent.logoOrganization || '';
                } else if (fullEvent.organizerId && typeof fullEvent.organizerId === 'object') {
                  // Fallback: dùng thông tin từ organizerId (User)
                  existingEvent.organizer.name = fullEvent.organizerId.name || existingEvent.organizer.name;
                  existingEvent.organizer.logo = fullEvent.organizerId.avatar || existingEvent.organizer.logo;
                }
              }
              
              return existingEvent;
            } catch (err) {
              console.error(`Error fetching full event details for ${eventId}:`, err);
              // Nếu lỗi, giữ nguyên venue "Đang tải..." hoặc format từ dữ liệu cơ bản
              const existingEvent = eventMap.get(eventId);
              if (existingEvent) {
                // Thử format venue từ dữ liệu cơ bản nếu có
                const order = pastOrders.find((o: any) => {
                  const evt = (o as any).eventId;
                  return (evt?._id?.toString() || evt?.id) === eventId;
                });
                if (order) {
                  const event = (order as any).eventId;
                  if (event?.customVenue) {
                    const parts: string[] = [];
                    if (event.customVenue.street) parts.push(event.customVenue.street);
                    if (event.customVenue.ward) parts.push(event.customVenue.ward);
                    if (event.customVenue.district) parts.push(event.customVenue.district);
                    if (event.customVenue.province) parts.push(event.customVenue.province);
                    if (parts.length > 0) {
                      existingEvent.venue = parts.join(', ');
                    }
                  } else if (event?.venue && typeof event.venue === 'object' && event.venue.name) {
                    existingEvent.venue = event.venue.name;
                  }
                }
                if (existingEvent.venue === 'Đang tải...') {
                  existingEvent.venue = 'Chưa có địa điểm';
                }
              }
              return existingEvent;
            }
          })
        );

        // Convert map to array
        const eventsArray = Array.from(eventMap.values());
        setEvents(eventsArray);
      } catch (err: any) {
        console.error('Error loading reviewable events:', err);
        setError(err.message || 'Không thể tải danh sách sự kiện');
        setEvents([]);
      } finally {
        setLoading(false);
      }
    };

    loadReviewableEvents();
  }, []);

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

      {/* Loading State */}
      {loading && (
        <div className="loading-state">
          <Loader2 className="loading-spinner" size={48} />
          <p>Đang tải danh sách sự kiện...</p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="error-state">
          <p className="error-message">⚠️ {error}</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredEvents.length === 0 && (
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
      )}

      {/* Events Grid */}
      {!loading && !error && filteredEvents.length > 0 && (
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

