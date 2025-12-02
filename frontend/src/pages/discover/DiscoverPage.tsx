import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import './DiscoverPage.scss';

// --- [NEW IMPORT] Service API ---
import eventService from '../../services/eventService';
import eventTypesService from '../../services/eventTypesService';

const DiscoverPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const initialCategory = searchParams.get('category') || 'all';
  // State cho Category (Loại sự kiện)
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  // State cho Tab (Đang diễn ra, Sắp tới...)
  const [activeTab, setActiveTab] = useState<'all' | 'ongoing' | 'upcoming' | 'trending'>('all');
  
  // State cho địa điểm
  const [selectedLocation, setSelectedLocation] = useState('all');

  // --- DATA GỐC (GIỮ NGUYÊN LÀM MOCK) ---
  const mockCategories = [
    { id: 'all', name: 'Tất cả' },
    { id: 'hoi-nghi', name: 'Hội nghị' },
    { id: 'workshop', name: 'Workshop' },
    { id: 'am-nhac', name: 'Âm nhạc' },
    { id: 'the-thao', name: 'Thể thao' },
    { id: 'nghe-thuat', name: 'Nghệ thuật' },
    { id: 'cong-nghe', name: 'Công nghệ' },
  ];

  const ongoingEvents = [
    {
      id: 101,
      title: 'VIETNAM TECH CONFERENCE 2025',
      subtitle: 'LIVE NOW - JOIN US!',
      date: 'Đang diễn ra',
      time: '09:00 - 18:00',
      location: 'SECC, TP.HCM',
      price: 'Miễn phí',
      image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=600&h=400&fit=crop',
      category: 'Công nghệ',
      categoryId: 'cong-nghe',
      attendees: 2500,
      liveViewers: 1250,
      isLive: true,
      timeRemaining: 'Còn 3 giờ'
    },
    {
      id: 102,
      title: 'SAIGON JAZZ FESTIVAL',
      subtitle: 'LIVE PERFORMANCE',
      date: 'Đang diễn ra',
      time: '19:00 - 23:00',
      location: 'Landmark 81, TP.HCM',
      price: 'Từ 500.000₫',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=400&fit=crop',
      category: 'Âm nhạc',
      categoryId: 'am-nhac',
      attendees: 1800,
      liveViewers: 920,
      isLive: true,
      timeRemaining: 'Còn 2 giờ'
    },
    // ... dữ liệu mẫu khác ...
  ];

  const upcomingEvents = [
    {
      id: 1,
      title: 'BLACKPINK WORLD TOUR 2025',
      subtitle: 'BORN PINK FINALE IN VIETNAM',
      date: '15.12.2025',
      time: '20:00',
      location: 'Mỹ Đình Stadium, Hà Nội',
      price: 'Từ 1.500.000₫',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=400&fit=crop',
      category: 'Âm nhạc',
      categoryId: 'am-nhac',
      ticketsLeft: 1250,
      totalTickets: 5000,
      isHot: true
    },
    // ...
  ];

  const hotEvents = [
    {
      id: 201,
      rank: 1,
      title: 'BLACKPINK WORLD TOUR 2025',
      subtitle: 'BORN PINK FINALE',
      location: 'Mỹ Đình Stadium, Hà Nội',
      date: '15.12.2025',
      price: 'Từ 1.500.000₫',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=400&fit=crop',
      soldPercentage: 75,
      viewCount: 125000,
      category: 'Âm nhạc',
      categoryId: 'am-nhac'
    },
    // ...
  ];

  const allMockEvents = [
    ...ongoingEvents.map(e => ({ ...e, type: 'ongoing' as const })),
    ...upcomingEvents.map(e => ({ ...e, type: 'upcoming' as const })),
    ...hotEvents.map(e => ({ ...e, type: 'trending' as const }))
  ];

  // --- [NEW LOGIC] STATE CHO API ---
  const [categories, setCategories] = useState<any[]>(mockCategories);
  const [displayEvents, setDisplayEvents] = useState<any[]>([]); // Dùng để hiển thị
  const [loading, setLoading] = useState(false);

  // 1. Fetch Categories từ API
  useEffect(() => {
    eventTypesService.getAllEventTypes().then(data => {
      if (data && data.length > 0) {
        const mapped = data.map(c => ({ id: c._id || c.id, name: c.name }));
        setCategories([{ id: 'all', name: 'Tất cả' }, ...mapped]);
      }
    }).catch(err => console.error(err));
  }, []);

  // 2. Fetch Events từ API khi filter thay đổi
  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      try {
        // Chuẩn bị params
        const params: any = { limit: 20, sort: 'newest' };
        if (selectedCategory !== 'all') params.type = selectedCategory;

        // Gọi API
        const eventsData = await eventService.getPublicEvents(params);

        if (eventsData && eventsData.length > 0) {
            const mappedEvents = eventsData.map((e: any) => {
                let minPrice: number | null = null;

                if (Array.isArray(e.ticketTypes) && e.ticketTypes.length > 0) {
                    e.ticketTypes.forEach((t: any) => {
                        if (typeof t.price === "number") {
                            if (minPrice === null || t.price < minPrice) {
                                minPrice = t.price;
                            }
                        }
                    });
                }

                const priceText =
                  typeof minPrice === "number"
                    ? `${(minPrice as number).toLocaleString("vi-VN")}₫`
                    : "Xem chi tiết";

                return {
                    id: e._id,
                    title: e.name || e.title,
                    subtitle: e.description ? e.description.substring(0, 50) + "..." : "",
                    date: e.startTime ? new Date(e.startTime).toLocaleDateString('vi-VN') : e.date || "Sắp tới",
                    time: "",
                    location: typeof e.venue === 'object' ? e.venue?.name : (e.venue || "Chưa cập nhật"),
                    price: priceText,
                    image: e.coverImage || e.imageUrl || "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=600&q=80",
                    category: typeof e.eventType === 'object' ? e.eventType?.name : "Sự kiện",
                    categoryId: typeof e.eventType === 'object' ? (e.eventType?._id || e.eventType?.id) : "",
                    isHot: Math.random() < 0.2,
                    type: 'upcoming',
                };
            });

             // Filter Location ở Client (do API mẫu chưa filter location)
            let finalEvents = mappedEvents;
            if (selectedLocation !== 'all') {
                const searchLoc = selectedLocation === 'Hồ Chí Minh' ? 'TP.HCM' : selectedLocation;
                finalEvents = finalEvents.filter((ev: any) => 
                    ev.location && ev.location.includes(searchLoc)
                );
            }
            setDisplayEvents(finalEvents);
        } else {
            // Nếu API không trả về gì, dùng lại logic lọc trên Mock Data
            // Để user không thấy màn hình trống trơn
            setDisplayEvents(getFilteredMockEvents());
        }
      } catch (err) {
        // Lỗi thì fallback về mock data
        setDisplayEvents(getFilteredMockEvents());
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [selectedCategory, selectedLocation]); // Re-run khi filter đổi

  // Logic lọc cũ (dùng làm fallback)
  const getFilteredMockEvents = () => {
    let events: any[] = allMockEvents;
    
    // 1. Lọc theo Tab (Mock logic)
    if (activeTab === 'ongoing') {
        events = ongoingEvents.map(e => ({ ...e, type: 'ongoing' as const }));
    } else if (activeTab === 'upcoming') {
        events = upcomingEvents.map(e => ({ ...e, type: 'upcoming' as const }));
    } else if (activeTab === 'trending') {
        events = hotEvents.map(e => ({ ...e, type: 'trending' as const }));
    } 
    
    // 2. Lọc theo Category
    if (selectedCategory !== 'all') {
      events = events.filter(event => event.categoryId === selectedCategory);
    }

    // 3. Lọc theo Location
    if (selectedLocation !== 'all') {
        events = events.filter(event => {
            const searchLoc = selectedLocation === 'Hồ Chí Minh' ? 'TP.HCM' : selectedLocation;
            return event.location.includes(searchLoc);
        });
    }
    return events;
  };
  
  // ----------------------------------------------------

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategory(categoryId);
    if (categoryId === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', categoryId);
    }
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <div className="discover-page">
      <div className="discover-header">
        <div 
          className="header-background-image"
          style={{ backgroundImage: `url('/Discover.png')` }}
        ></div>
        <div className="header-overlay"></div>
        <div className="container">
          <h1 className="discover-title">
            <span className="title-word title-word-1">Khám</span>
            <span className="title-word title-word-2">phá</span>
            <span className="title-word title-word-3">sự</span>
            <span className="title-word title-word-4">kiện</span>
          </h1>
        </div>
      </div>

      <div className="search-and-filter-container container">
        <div className="fusion-search-box">
            <div className="search-field">
                <label>Loại sự kiện</label>
                <select 
                    value={selectedCategory}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                >
                    {categories.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
            </div>
            <div className="divider"></div>
            <div className="search-field">
                <label>Địa điểm</label>
                <select 
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                >
                    <option value="all">Tất cả địa điểm</option>
                    <option value="Hồ Chí Minh">Hồ Chí Minh</option>
                    <option value="Hà Nội">Hà Nội</option>
                    <option value="Đà Nẵng">Đà Nẵng</option>
                </select>
            </div>
            <button className="search-btn" onClick={() => {
                const element = document.querySelector('.discover-events-grid');
                if(element) element.scrollIntoView({ behavior: 'smooth' });
            }}>
                Tìm kiếm
            </button>
        </div>
      </div>

      <div className="container">
        <div className="discover-tabs">
          <button 
            className={`discover-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            <span className="tab-label">Tất cả</span>
            <span className="tab-count">{displayEvents.length}</span>
          </button>
          <button 
            className={`discover-tab-btn ${activeTab === 'ongoing' ? 'active' : ''}`}
            onClick={() => {
                setActiveTab('ongoing');
                // Note: Thực tế API cần param type='ongoing', ở đây mình chỉ giả lập chuyển tab
            }}
          >
            <span className="tab-icon">🔴</span>
            <span className="tab-label">Đang diễn ra</span>
          </button>
          <button 
            className={`discover-tab-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
            onClick={() => setActiveTab('upcoming')}
          >
            <span className="tab-icon">🎆</span>
            <span className="tab-label">Sắp diễn ra</span>
          </button>
          <button 
            className={`discover-tab-btn ${activeTab === 'trending' ? 'active hot-tab' : ''}`}
            onClick={() => setActiveTab('trending')}
          >
            <span className="tab-icon">🔥</span>
            <span className="tab-label">Đang hot</span>
          </button>
        </div>

        {loading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>Đang tải sự kiện...</div>
        ) : (
            <div className="discover-events-grid">
            {displayEvents.map((event: any) => (
                <div 
                key={event.id} 
                className={`discover-event-card ${event.type === 'ongoing' ? 'live' : ''} ${event.isHot ? 'hot' : ''}`}
                onClick={() => navigate(`/event/${event.id}`)}
                >
                <div className="event-image" style={{ backgroundImage: `url(${event.image})` }}>
                <div className="event-overlay"></div>
                {event.isHot && event.type !== 'ongoing' && (
                    <div className="hot-badge">🔥 HOT</div>
                )}
                </div>              
                <div className="event-info">
                    <div className="event-category">{event.category}</div>
                    <h3 className="event-title">{event.title}</h3>
                    <div className="event-meta">
                    <div className="event-location">📍 {event.location}</div>
                    <div className="event-date">📅 {event.date}</div>
                    </div>
                    <div className="event-price">Từ {event.price}</div>
                </div>
                </div>
            ))}
            </div>
        )}

        {!loading && displayEvents.length === 0 && (
          <div className="no-events">
            <div className="no-events-icon">🔍</div>
            <p className="no-events-text">Không tìm thấy sự kiện nào phù hợp với tiêu chí lọc</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DiscoverPage;