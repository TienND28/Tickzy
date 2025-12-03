import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import './DiscoverPage.scss';

// --- [NEW IMPORT] Service API ---
import eventService from '../../services/eventService';
import eventTypesService from '../../services/eventTypesService';
import locationService from '../../services/locationService';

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
  const [provinces, setProvinces] = useState<any[]>([]);
  const [allEvents, setAllEvents] = useState<any[]>([]); // Tất cả events từ API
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

  // 1.5. Fetch Provinces từ API
  useEffect(() => {
    locationService.getAllProvinces().then((data: any) => {
      if (data) {
        // Backend có thể trả về { data: [...], pagination: {...} } hoặc array trực tiếp
        let provincesList: any[] = [];
        if (Array.isArray(data)) {
          provincesList = data;
        } else if (data.data && Array.isArray(data.data)) {
          provincesList = data.data;
        } else if (data.provinces && Array.isArray(data.provinces)) {
          provincesList = data.provinces;
        }
        
        if (provincesList.length > 0) {
          setProvinces(provincesList);
        }
      }
    }).catch(err => {
      console.error('Error fetching provinces:', err);
      // Fallback: giữ danh sách cũ
      setProvinces([
        { _id: 'hcm', name: 'Hồ Chí Minh' },
        { _id: 'hn', name: 'Hà Nội' },
        { _id: 'dn', name: 'Đà Nẵng' }
      ]);
    });
  }, []);

  // 2. Fetch Events từ API khi filter thay đổi
  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      try {
        // Gọi API lấy tất cả events (không filter ở backend vì backend chưa hỗ trợ)
        const eventsData = await eventService.getPublicEvents({ limit: 100 });

        if (eventsData && eventsData.length > 0) {
            const now = new Date();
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
                    ? minPrice === 0 
                      ? "Miễn phí"
                      : `Từ ${(minPrice as number).toLocaleString("vi-VN")}₫`
                    : "Xem chi tiết";

                // Xác định event type dựa trên startTime và endTime
                let eventType: 'ongoing' | 'upcoming' | 'past' = 'upcoming';
                let isHot = false;
                
                if (e.startTime && e.endTime) {
                  const startTime = new Date(e.startTime);
                  const endTime = new Date(e.endTime);
                  
                  if (now >= startTime && now <= endTime) {
                    eventType = 'ongoing';
                  } else if (now < startTime) {
                    eventType = 'upcoming';
                    // Trending: sự kiện sắp diễn ra trong 7 ngày tới và có nhiều ticket types
                    const daysUntilStart = Math.floor((startTime.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                    if (daysUntilStart <= 7 && daysUntilStart >= 0) {
                      isHot = true;
                    }
                  } else {
                    eventType = 'past';
                  }
                }

                // Lấy thông tin location từ venue
                let locationName = "Chưa cập nhật";
                let provinceName = "";
                
                if (e.venue && typeof e.venue === 'object') {
                  locationName = e.venue.name || locationName;
                  if (e.venue.province) {
                    provinceName = typeof e.venue.province === 'object' 
                      ? e.venue.province.name 
                      : e.venue.province;
                  }
                } else if (typeof e.venue === 'string') {
                  locationName = e.venue;
                }

                // Format date
                const startTime = e.startTime ? new Date(e.startTime) : null;
                const dateText = startTime 
                  ? startTime.toLocaleDateString('vi-VN', { 
                      day: '2-digit', 
                      month: '2-digit', 
                      year: 'numeric' 
                    })
                  : (e.date || "Sắp tới");

                return {
                    id: e._id,
                    title: e.name || e.title,
                    subtitle: e.description ? e.description.substring(0, 50) + "..." : "",
                    date: dateText,
                    time: startTime ? startTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : "",
                    location: locationName,
                    province: provinceName,
                    price: priceText,
                    image: e.coverImage || e.imageUrl || "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=600&q=80",
                    category: typeof e.eventType === 'object' ? e.eventType?.name : "Sự kiện",
                    categoryId: typeof e.eventType === 'object' ? (e.eventType?._id || e.eventType?.id) : "",
                    isHot: isHot,
                    type: eventType,
                    startTime: e.startTime,
                    endTime: e.endTime,
                };
            });

            // Lưu tất cả events để filter sau
            setAllEvents(mappedEvents);
        } else {
            setAllEvents([]);
        }
      } catch (err) {
        console.error('Error fetching events:', err);
        setAllEvents([]);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []); // Chỉ fetch 1 lần khi mount

  // 3. Filter events khi filter thay đổi
  useEffect(() => {
    let filtered = [...allEvents];

    // Filter theo Category (EventType)
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(event => event.categoryId === selectedCategory);
    }

    // Filter theo Location (Province)
    if (selectedLocation !== 'all') {
      filtered = filtered.filter(event => {
        // So sánh province name
        if (event.province) {
          // Xử lý các tên tỉnh/thành phổ biến
          const normalizedProvince = event.province.toLowerCase().trim();
          const normalizedSelected = selectedLocation.toLowerCase().trim();
          
          // Mapping các tên phổ biến
          const provinceMapping: { [key: string]: string[] } = {
            'hồ chí minh': ['hồ chí minh', 'thành phố hồ chí minh', 'tp.hcm', 'tp hcm', 'sài gòn'],
            'hà nội': ['hà nội', 'thành phố hà nội', 'hn'],
            'đà nẵng': ['đà nẵng', 'thành phố đà nẵng', 'dn']
          };

          // Kiểm tra mapping
          for (const [key, aliases] of Object.entries(provinceMapping)) {
            if (aliases.includes(normalizedSelected) && aliases.includes(normalizedProvince)) {
              return true;
            }
          }

          // Kiểm tra trực tiếp
          return normalizedProvince === normalizedSelected || 
                 normalizedProvince.includes(normalizedSelected) ||
                 normalizedSelected.includes(normalizedProvince);
        }
        return false;
      });
    }

    // Filter theo Tab (Status)
    if (activeTab === 'ongoing') {
      filtered = filtered.filter(event => event.type === 'ongoing');
    } else if (activeTab === 'upcoming') {
      filtered = filtered.filter(event => event.type === 'upcoming');
    } else if (activeTab === 'trending') {
      filtered = filtered.filter(event => event.isHot && event.type === 'upcoming');
    }
    // 'all' tab: không filter, hiển thị tất cả

    setDisplayEvents(filtered);
  }, [allEvents, selectedCategory, selectedLocation, activeTab]);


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
                    {provinces.map((province: any) => (
                        <option key={province._id} value={province.name}>
                            {province.name}
                        </option>
                    ))}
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
            onClick={() => setActiveTab('ongoing')}
          >
            <span className="tab-icon">🔴</span>
            <span className="tab-label">Đang diễn ra</span>
            <span className="tab-count">
              {allEvents.filter(e => e.type === 'ongoing').length}
            </span>
          </button>
          <button 
            className={`discover-tab-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
            onClick={() => setActiveTab('upcoming')}
          >
            <span className="tab-icon">🎆</span>
            <span className="tab-label">Sắp diễn ra</span>
            <span className="tab-count">
              {allEvents.filter(e => e.type === 'upcoming').length}
            </span>
          </button>
          <button 
            className={`discover-tab-btn ${activeTab === 'trending' ? 'active hot-tab' : ''}`}
            onClick={() => setActiveTab('trending')}
          >
            <span className="tab-icon">🔥</span>
            <span className="tab-label">Đang hot</span>
            <span className="tab-count">
              {allEvents.filter(e => e.isHot && e.type === 'upcoming').length}
            </span>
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
                    <div className="event-price">{event.price}</div>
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