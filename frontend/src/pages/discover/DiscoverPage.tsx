import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import './DiscoverPage.scss';

const DiscoverPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const initialCategory = searchParams.get('category') || 'all';
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [activeTab, setActiveTab] = useState<'all' | 'ongoing' | 'upcoming' | 'trending'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const categories = [
    { id: 'all', name: 'Tất cả', icon: '🌟' },
    { id: 'hoi-nghi', name: 'Hội nghị', icon: '🎤' },
    { id: 'workshop', name: 'Workshop', icon: '💡' },
    { id: 'am-nhac', name: 'Âm nhạc', icon: '🎵' },
    { id: 'the-thao', name: 'Thể thao', icon: '⚽' },
    { id: 'nghe-thuat', name: 'Nghệ thuật', icon: '🎨' },
    { id: 'cong-nghe', name: 'Công nghệ', icon: '💻' },
  ];

  // === DATA GỐC ĐẦY ĐỦ ===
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
    {
      id: 103,
      title: 'STARTUP PITCH COMPETITION',
      subtitle: 'WATCH LIVE',
      date: 'Đang diễn ra',
      time: '14:00 - 17:00',
      location: 'Hanoi Innovation Hub',
      price: 'Miễn phí',
      image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop',
      category: 'Hội nghị',
      categoryId: 'hoi-nghi',
      attendees: 500,
      liveViewers: 320,
      isLive: true,
      timeRemaining: 'Còn 1 giờ'
    },
    {
      id: 104,
      title: 'FOOD & WINE TASTING',
      subtitle: 'EXPERIENCE NOW',
      date: 'Đang diễn ra',
      time: '17:00 - 21:00',
      location: 'Saigon Exhibition Center',
      price: 'Từ 300.000₫',
      image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&h=400&fit=crop',
      category: 'Food',
      categoryId: 'all',
      attendees: 1200,
      liveViewers: 680,
      isLive: true,
      timeRemaining: 'Còn 4 giờ'
    }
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
    {
      id: 2,
      title: 'VIETNAM STARTUP SUMMIT 2025',
      subtitle: 'INNOVATION & TECHNOLOGY',
      date: '08.01.2026',
      time: '09:00',
      location: 'SECC, TP.HCM',
      price: 'Từ 500.000₫',
      image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop',
      category: 'Hội nghị',
      categoryId: 'hoi-nghi',
      ticketsLeft: 800,
      totalTickets: 2000,
      isHot: false
    },
    {
      id: 3,
      title: 'MONSOON MUSIC FESTIVAL',
      subtitle: 'ELECTRONIC DANCE MUSIC',
      date: '22.12.2025',
      time: '18:00',
      location: 'Landmark 81, TP.HCM',
      price: 'Từ 800.000₫',
      image: 'https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=400&fit=crop',
      category: 'Âm nhạc',
      categoryId: 'am-nhac',
      ticketsLeft: 2100,
      totalTickets: 3000,
      isHot: true
    },
    {
      id: 4,
      title: 'VIETNAM INTERNATIONAL FILM FESTIVAL',
      subtitle: 'CELEBRATING CINEMA',
      date: '05.02.2026',
      time: '19:30',
      location: 'Opera House, Hà Nội',
      price: 'Từ 300.000₫',
      image: 'https://images.unsplash.com/photo-1489599558718-f4b40f0dd2d6?w=600&h=400&fit=crop',
      category: 'Nghệ thuật',
      categoryId: 'nghe-thuat',
      ticketsLeft: 450,
      totalTickets: 800,
      isHot: false
    },
    {
      id: 5,
      title: 'SAIGON FOOD & WINE FESTIVAL',
      subtitle: 'CULINARY EXPERIENCE',
      date: '18.01.2026',
      time: '17:00',
      location: 'Saigon Exhibition Center',
      price: 'Từ 250.000₫',
      image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&h=400&fit=crop',
      category: 'Food',
      categoryId: 'all',
      ticketsLeft: 1800,
      totalTickets: 2500,
      isHot: true
    },
    {
      id: 6,
      title: 'VIETNAM COMIC CON 2025',
      subtitle: 'POP CULTURE CONVENTION',
      date: '28.12.2025',
      time: '10:00',
      location: 'SECC, TP.HCM',
      price: 'Từ 150.000₫',
      image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=400&fit=crop',
      category: 'Nghệ thuật',
      categoryId: 'nghe-thuat',
      ticketsLeft: 3200,
      totalTickets: 4000,
      isHot: false
    }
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
    {
      id: 202,
      rank: 2,
      title: 'MONSOON MUSIC FESTIVAL',
      subtitle: 'ELECTRONIC DANCE MUSIC',
      location: 'Landmark 81, TP.HCM',
      date: '22.12.2025',
      price: 'Từ 800.000₫',
      image: 'https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=400&fit=crop',
      soldPercentage: 70,
      viewCount: 98000,
      category: 'Âm nhạc',
      categoryId: 'am-nhac'
    },
    {
      id: 203,
      rank: 3,
      title: 'SAIGON FOOD & WINE FESTIVAL',
      subtitle: 'CULINARY EXPERIENCE',
      location: 'Saigon Exhibition Center',
      date: '18.01.2026',
      price: 'Từ 250.000₫',
      image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&h=400&fit=crop',
      soldPercentage: 72,
      viewCount: 87000,
      category: 'Food',
      categoryId: 'all',
    },
    {
      id: 204,
      rank: 4,
      title: 'VIETNAM STARTUP SUMMIT',
      subtitle: 'INNOVATION & TECHNOLOGY',
      location: 'SECC, TP.HCM',
      date: '08.01.2026',
      price: 'Từ 500.000₫',
      image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop',
      soldPercentage: 60,
      viewCount: 65000,
      category: 'Hội nghị',
      categoryId: 'hoi-nghi'
    },
    {
      id: 205,
      rank: 5,
      title: 'VIETNAM COMIC CON 2025',
      subtitle: 'POP CULTURE CONVENTION',
      location: 'SECC, TP.HCM',
      date: '28.12.2025',
      price: 'Từ 150.000₫',
      image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=400&fit=crop',
      soldPercentage: 80,
      viewCount: 92000,
      category: 'Nghệ thuật',
      categoryId: 'nghe-thuat'
    }
  ];

  const allDiscoverEvents = [
    ...ongoingEvents.map(e => ({ ...e, type: 'ongoing' as const })),
    ...upcomingEvents.map(e => ({ ...e, type: 'upcoming' as const })),
    ...hotEvents.map(e => ({ ...e, type: 'trending' as const }))
  ];

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategory(categoryId);
    if (categoryId === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', categoryId);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const getFilteredEvents = () => {
    let events: any[] = [];
    
    if (activeTab === 'ongoing') {
      events = ongoingEvents.map(e => ({ ...e, type: 'ongoing' as const }));
    } else if (activeTab === 'upcoming') {
      events = upcomingEvents.map(e => ({ ...e, type: 'upcoming' as const }));
    } else if (activeTab === 'trending') {
      events = hotEvents.map(e => ({ ...e, type: 'trending' as const }));
    } else {
      events = allDiscoverEvents;
    }
    
    if (selectedCategory !== 'all') {
      events = events.filter(event => event.categoryId === selectedCategory);
    }

    if (searchTerm) {
        const lowerTerm = searchTerm.toLowerCase();
        events = events.filter(event => 
            event.title.toLowerCase().includes(lowerTerm) || 
            event.location.toLowerCase().includes(lowerTerm)
        );
    }
    
    return events;
  };

  const filteredEvents = getFilteredEvents();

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
                <label>Tên sự kiện</label>
                <input 
                    type="text" 
                    placeholder="Tìm kiếm sự kiện..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="divider"></div>
            <div className="search-field">
                <label>Địa điểm</label>
                <select>
                    <option>Tất cả địa điểm</option>
                    <option>Hồ Chí Minh</option>
                    <option>Hà Nội</option>
                    <option>Đà Nẵng</option>
                </select>
            </div>
            <button className="search-btn">Tìm kiếm</button>
        </div>

        <div className="floating-categories">
            {categories.map((category) => (
                <div 
                    key={category.id}
                    className={`cat-card ${selectedCategory === category.id ? 'active' : ''}`}
                    onClick={() => handleCategoryChange(category.id)}
                >
                    <div className="cat-icon">{category.icon}</div>
                    <div className="cat-name">{category.name}</div>
                </div>
            ))}
        </div>
      </div>

      <div className="container">
        <div className="discover-tabs">
          <button 
            className={`discover-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            <span className="tab-label">Tất cả</span>
            <span className="tab-count">{
              selectedCategory === 'all' 
                ? allDiscoverEvents.length 
                : allDiscoverEvents.filter(e => e.categoryId === selectedCategory).length
            }</span>
          </button>
          <button 
            className={`discover-tab-btn ${activeTab === 'ongoing' ? 'active' : ''}`}
            onClick={() => setActiveTab('ongoing')}
          >
            <span className="tab-icon">🔴</span>
            <span className="tab-label">Đang diễn ra</span>
            <span className="tab-count">{
              selectedCategory === 'all'
                ? ongoingEvents.length
                : ongoingEvents.filter(e => e.categoryId === selectedCategory).length
            }</span>
          </button>
          <button 
            className={`discover-tab-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
            onClick={() => setActiveTab('upcoming')}
          >
            <span className="tab-icon">🎆</span>
            <span className="tab-label">Sắp diễn ra</span>
            <span className="tab-count">{
              selectedCategory === 'all'
                ? upcomingEvents.length
                : upcomingEvents.filter(e => e.categoryId === selectedCategory).length
            }</span>
          </button>
          <button 
            className={`discover-tab-btn ${activeTab === 'trending' ? 'active hot-tab' : ''}`}
            onClick={() => setActiveTab('trending')}
          >
            <span className="tab-icon">🔥</span>
            <span className="tab-label">Đang hot</span>
            <span className="tab-count">{
              selectedCategory === 'all'
                ? hotEvents.length
                : hotEvents.filter(e => e.categoryId === selectedCategory).length
            }</span>
          </button>
        </div>

        <div className="discover-events-grid">
          {filteredEvents.map((event) => (
            <div 
              key={event.id} 
              className={`discover-event-card ${event.type === 'ongoing' ? 'live' : ''} ${event.isHot ? 'hot' : ''}`}
              onClick={() => navigate(`/event/${event.id}`)}
            >
              <div className="event-image" style={{ backgroundImage: `url(${event.image})` }}>
                <div className="event-overlay"></div>
                {event.type === 'ongoing' && event.isLive && (
                  <div className="live-badge">
                    <span className="live-dot"></span>
                    <span>LIVE</span>
                  </div>
                )}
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

        {filteredEvents.length === 0 && (
          <div className="no-events">
            <div className="no-events-icon">🔍</div>
            <p className="no-events-text">Không tìm thấy sự kiện nào phù hợp</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DiscoverPage;