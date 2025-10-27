import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '../hooks/reduxHooks';
import '../styles/homepage.scss';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const role = (user as any)?.role;
  const isAdmin = role === 'admin';
  const [currentSlide, setCurrentSlide] = useState(0);
  const [trendingSlide, setTrendingSlide] = useState(0);
  const [forYouSlide, setForYouSlide] = useState(0);

  // Redirect admin to dashboard automatically
  useEffect(() => {
    if (isAdmin) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAdmin, navigate]);

  // Auto-slide carousel
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % 4);
    }, 5000);
    return () => clearInterval(interval);
  }, []);


  // Don't render homepage for admin
  if (isAdmin) {
    return null;
  }


  const features = [
    {
      icon: '📅',
      title: 'Quản lý Sự kiện',
      description: 'Tạo và quản lý các sự kiện của bạn một cách dễ dàng'
    },
    {
      icon: '🎟️',
      title: 'Đăng ký Tham gia',
      description: 'Đăng ký tham gia các sự kiện yêu thích chỉ với vài click'
    },
    {
      icon: '🔔',
      title: 'Thông báo',
      description: 'Nhận thông báo về các sự kiện sắp diễn ra'
    },
    {
      icon: '📊',
      title: 'Thống kê',
      description: 'Xem thống kê và báo cáo chi tiết về sự kiện'
    }
  ];

  const featuredEvents = [
    {
      id: 1,
      title: 'K-POP SUPER CONCERT 2025',
      subtitle: 'IN HO CHI MINH CITY',
      date: '18:00 / 22.11.2025',
      image: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&h=800&fit=crop',
      artists: [
        { name: 'XIUMIN', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop' },
        { name: 'CHEN', image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop' },
        { name: 'ĐỨC PHÚC', image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop' }
      ],
      groups: [
        { name: 'AR•C', image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=300&h=200&fit=crop' },
        { name: 'W', image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop' }
      ],
      sponsors: ['INB100', 'baebae', 'GREEN DUCK', 'RED ORBOUND', 'ZERO COMPANY', 'STARDUCE', 'GOLDEN', 'BELLA CELLA', 'MIDAM', 'NEW WORLD'],
      theme: 'dark'
    },
    {
      id: 2,
      title: 'Übermensch',
      subtitle: 'G-DRAGON 2025 WORLD TOUR IN HANOI',
      presentedBy: 'PRESENTED BY VPBank',
      date: 'NOV.08 SAT 2025',
      location: '8WONDER OCEAN CITY',
      presaleInfo: 'PRESALE OPEN OCT.07 | PUBLIC ON SALE OCT.09',
      partners: ['GALAXY', 'AEG', 'B-LIVE'],
      venue: 'VENUE | OCEAN CITY',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&h=800&fit=crop',
      theme: 'light'
    },
    {
      id: 3,
      title: 'TECH CONFERENCE 2025',
      subtitle: 'INNOVATION SUMMIT',
      date: '09:00 / 15.12.2025',
      image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&h=800&fit=crop',
      sponsors: ['MICROSOFT', 'GOOGLE', 'AMAZON', 'IBM', 'ORACLE'],
      theme: 'dark'
    },
    {
      id: 4,
      title: 'JAZZ FESTIVAL',
      subtitle: 'HO CHI MINH CITY',
      date: '19:00 / 10.12.2025',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&h=800&fit=crop',
      sponsors: ['VINHUNI', 'CULTURE', 'SOUL'],
      theme: 'light'
    }
  ];

  const totalSlides = featuredEvents.length;

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };


  // Trending Events Data
  const trendingEvents = [
    {
      id: 101,
      title: 'CONCERT',
      subtitle: 'Minh đoàn viên thôi',
      location: 'VINHOMES OCEAN PARK 3',
      date: '20.12.2025',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=800&fit=crop',
      sponsors: ['VINHOMES PRODUCTION', 'TECHCOMBANK', 'VISA'],
      theme: 'gold'
    },
    {
      id: 102,
      title: 'SYMPHONY OF STARS',
      subtitle: 'ARTIST LINEUP',
      location: 'VEC, HANOI',
      date: '09.12.2025',
      artists: ['aespa', 'ALICIA KEYS', 'DIMASH', 'HIEUTHUHAI', 'VAN MAI HUONG', 'MAYDAYS'],
      image: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=600&h=800&fit=crop',
      theme: 'blue'
    },
    {
      id: 103,
      title: 'Hà Nội',
      subtitle: '(OUTDOOR)',
      location: 'Hanoi',
      date: '21.12.2025',
      artists: ['VŨ', 'HIEUTHUHAI', 'BIGDADDY', 'VSTRA', '52WZ', 'MADHU', 'MINH TÚ & JANA', 'MAYDAYS'],
      image: 'https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=800&fit=crop',
      theme: 'colorful'
    },
    {
      id: 104,
      title: 'TÔI! Người VIỆT NAM',
      subtitle: 'CHƯƠNG TRÌNH GÂY QUỸ ỦNG HỘ ĐỒNG BÀO',
      location: 'NHÀ THI ĐẤU NGUYỄN DU',
      date: '29.10.2025',
      time: '20:30',
      image: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=600&h=800&fit=crop',
      theme: 'red'
    },
    {
      id: 105,
      title: 'EDM FESTIVAL',
      subtitle: 'ELECTRONIC DANCE',
      location: 'HO CHI MINH',
      date: '15.12.2025',
      image: 'https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=800&fit=crop',
      sponsors: ['LIFE', 'MUSIC'],
      theme: 'purple'
    },
    {
      id: 106,
      title: 'JAZZ NIGHT',
      subtitle: 'SMOOTH MELODIES',
      location: 'HANOI',
      date: '05.12.2025',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=800&fit=crop',
      theme: 'blue'
    },
    {
      id: 107,
      title: 'ROCK CONCERT',
      subtitle: 'EPIC SHOW',
      location: 'DA NANG',
      date: '10.12.2025',
      image: 'https://images.unsplash.com/photo-1546833999-b9f582aec259?w=600&h=800&fit=crop',
      theme: 'red'
    },
    {
      id: 108,
      title: 'POP STARS',
      subtitle: 'MEGA CONCERT',
      location: 'HO CHI MINH',
      date: '25.12.2025',
      image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&h=800&fit=crop',
      theme: 'colorful'
    }
  ];

  // Events For You Data
  const eventsForYou = [
    {
      id: 201,
      title: 'SKNT TRƯƠNG HÙNG MINH : NHÀ XÁC',
      price: '250.000',
      date: '31 tháng 10, 2025',
      image: 'https://images.unsplash.com/photo-1549852408-5be75c1b07a2?w=400&h=500&fit=crop'
    },
    {
      id: 202,
      title: 'TOUR ĐÊM VĂN MIẾU - VAN MIEU NIGHT TOUR',
      price: '0',
      date: '29 tháng 10, 2025',
      image: 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=400&h=500&fit=crop'
    },
    {
      id: 203,
      title: '[DẼ GARDEN] Moss Frame Workshop',
      price: '450.000',
      date: '26 tháng 10, 2025',
      image: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=400&h=500&fit=crop'
    },
    {
      id: 204,
      title: 'Hà Nội - Eifman Ballet World Tour in Vietnam - ANNA KARENINA',
      price: '700.000',
      date: '03 tháng 12, 2025',
      image: 'https://images.unsplash.com/photo-1547036967-23d11aacaee0?w=400&h=500&fit=crop'
    },
    {
      id: 205,
      title: 'Music Festival 2025',
      price: '800.000',
      date: '01 tháng 12, 2025',
      image: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=400&h=500&fit=crop'
    },
    {
      id: 206,
      title: 'Workshop AI & Machine Learning',
      price: '1.200.000',
      date: '08 tháng 12, 2025',
      image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=500&fit=crop'
    },
    {
      id: 207,
      title: 'Jazz Concert Night',
      price: '350.000',
      date: '12 tháng 12, 2025',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=500&fit=crop'
    },
    {
      id: 208,
      title: 'Tech Summit 2025',
      price: '2.000.000',
      date: '18 tháng 12, 2025',
      image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=400&h=500&fit=crop'
    },
    {
      id: 209,
      title: 'Đêm Nhạc Acoustic',
      price: '280.000',
      date: '22 tháng 12, 2025',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=500&fit=crop'
    },
    {
      id: 210,
      title: 'Blockchain Conference',
      price: '1.500.000',
      date: '28 tháng 12, 2025',
      image: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=400&h=500&fit=crop'
    }
  ];

  return (
    <div className="homepage">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-background">
          <div className="particle particle-1"></div>
          <div className="particle particle-2"></div>
          <div className="particle particle-3"></div>
        </div>
        <div className="hero-content">
          <div className="hero-badge">
            <span className="badge-icon">✨</span>
            <span>Nền tảng quản lý sự kiện hàng đầu</span>
          </div>
          <h1 className="hero-title">
            Chào mừng đến với
            <span className="gradient-text"> EventHub</span>
          </h1>
          <p className="hero-subtitle">
            Nơi kết nối mọi người thông qua những sự kiện tuyệt vời.
            <br />
            Khám phá, tham gia và tạo nên những trải nghiệm đáng nhớ!
          </p>
          <div className="hero-actions">
            {user ? (
              <>
                <button className="btn btn-primary" onClick={() => navigate('/events')}>
                  <span>Khám phá sự kiện</span>
                  <span className="btn-icon">→</span>
                </button>
                <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
                  <span>Dashboard</span>
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-primary" onClick={() => navigate('/register')}>
                  <span>Đăng ký ngay</span>
                  <span className="btn-icon">→</span>
                </button>
                <button className="btn btn-secondary" onClick={() => navigate('/login')}>
                  <span>Đăng nhập</span>
                </button>
              </>
            )}
          </div>
          <div className="hero-stats">
            <div className="stat-item">
              <div className="stat-number">1000+</div>
              <div className="stat-label">Sự kiện</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-number">5000+</div>
              <div className="stat-label">Người tham gia</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-number">50+</div>
              <div className="stat-label">Thành phố</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Tính năng nổi bật</h2>
            <p className="section-subtitle">
              Những tính năng giúp bạn quản lý và tham gia sự kiện dễ dàng hơn
            </p>
          </div>
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon">{feature.icon}</div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Events Carousel */}
      <section className="featured-carousel">
        <div className="carousel-container">
          <button className="carousel-arrow carousel-arrow-left" onClick={prevSlide}>
            ‹
          </button>
          
          <div className="carousel-wrapper">
            <div 
              className="carousel-track" 
              style={{ transform: `translateX(-${currentSlide * 50}%)` }}
            >
              {featuredEvents.map((event, index) => (
                <div key={`${event.id}-${index}`} className="featured-card">
                <div className={`event-card ${event.theme === 'dark' ? 'event-card-dark' : 'event-card-light'}`}>
                  <div className="event-card-background" style={{ backgroundImage: `url(${event.image})` }}></div>
                  <div className="event-card-overlay"></div>
                  <div className="event-card-content">
                    {event.presentedBy && (
                      <div className="event-presented">{event.presentedBy}</div>
                    )}
                    <h2 className="event-title">{event.title}</h2>
                    <div className="event-subtitle">{event.subtitle}</div>
                    <div className="event-date">{event.date}</div>
                    {event.location && <div className="event-location">{event.location}</div>}
                    {event.presaleInfo && <div className="event-presale">{event.presaleInfo}</div>}
                    
                    {event.artists && (
                      <div className="event-artists">
                        {event.artists.map((artist, idx) => (
                          <div key={idx} className="artist-item">
                            <img src={artist.image} alt={artist.name} className="artist-img" />
                            <div className="artist-name">{artist.name}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {event.groups && (
                      <div className="event-groups">
                        {event.groups.map((group, idx) => (
                          <div key={idx} className="group-item">
                            <img src={group.image} alt={group.name} className="group-img" />
                            <div className="group-name">{group.name}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {event.sponsors && (
                      <div className="event-sponsors">
                        <div className="sponsors-tags">
                          {event.sponsors.map((sponsor, idx) => (
                            <span key={idx} className="sponsor-tag">{sponsor}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {event.partners && (
                      <div className="event-partners">
                        <div className="partners-list">
                          {event.partners.map((partner, idx) => (
                            <span key={idx}>{partner}</span>
                          ))}
                        </div>
                        {event.venue && <div className="venue-info">{event.venue}</div>}
                      </div>
                    )}

                    <div className="event-actions">
                      <button className="cta-button" onClick={() => navigate('/events')}>
                        GET YOUR TICKET
                      </button>
                      <button className="detail-btn" onClick={() => navigate(`/event/${event.id}`)}>
                        Xem chi tiết
                      </button>
                    </div>
                  </div>
                </div>
                </div>
              ))}
            </div>
          </div>

          <button className="carousel-arrow carousel-arrow-right" onClick={nextSlide}>
            ›
          </button>

          <div className="carousel-dots">
            {Array.from({ length: totalSlides }).map((_, index) => (
              <button
                key={index}
                className={`dot ${index === currentSlide ? 'active' : ''}`}
                onClick={() => goToSlide(index)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Trending Events Section */}
      <section className="trending-events-section">
        <div className="container">
          <h2 className="trending-title">
            <span className="trending-icon">🔥</span>
            Sự kiện xu hướng
          </h2>
          
          <div className="trending-carousel">
            <div className="trending-track" style={{ transform: `translateX(-${trendingSlide * 25}%)` }}>
              {trendingEvents.map((event, index) => (
                <div key={event.id} className="trending-card" onClick={() => navigate(`/event/${event.id}`)}>
                  <div className="trending-number">{index + 1}</div>
                  <div className="trending-card-image" style={{ backgroundImage: `url(${event.image})` }}>
                    <div className="trending-card-overlay"></div>
                    <div className="trending-card-content">
                      {event.sponsors && (
                        <div className="trending-sponsors">
                          {event.sponsors.map((sponsor, idx) => (
                            <span key={idx} className="trending-sponsor">{sponsor}</span>
                          ))}
                        </div>
                      )}
                      <h3 className="trending-card-title">{event.title}</h3>
                      {event.subtitle && <p className="trending-card-subtitle">{event.subtitle}</p>}
                      <p className="trending-card-location">{event.location}</p>
                      <p className="trending-card-date">{event.date}</p>
                    </div>
          </div>
                </div>
              ))}
            </div>
            {trendingSlide < trendingEvents.length - 4 && (
              <button 
                className="trending-next-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setTrendingSlide((prev) => Math.min(prev + 1, trendingEvents.length - 4));
                }}
              >
                →
              </button>
            )}
            {trendingSlide > 0 && (
              <button 
                className="trending-prev-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setTrendingSlide((prev) => Math.max(0, prev - 1));
                }}
              >
                ←
              </button>
            )}
          </div>
                    </div>
      </section>

      {/* Events For You Section */}
      <section className="for-you-section">
        <div className="container">
          <h2 className="for-you-title">Dành cho bạn</h2>
          
          <div className="for-you-carousel">
            <div className="for-you-track" style={{ transform: `translateX(-${forYouSlide * 20}%)` }}>
              {eventsForYou.map((event) => (
                <div key={event.id} className="for-you-card" onClick={() => navigate(`/event/${event.id}`)}>
                  <div className="for-you-image" style={{ backgroundImage: `url(${event.image})` }}>
                    <div className="for-you-overlay"></div>
                    </div>
                  <div className="for-you-info">
                    <h3 className="for-you-title">{event.title}</h3>
                    <div className="for-you-price">Từ {event.price}₫</div>
                    <div className="for-you-date">
                      <span className="calendar-icon">📅</span>
                      <span>{event.date}</span>
                    </div>
                  </div>
                </div>
              ))}
              </div>
            {forYouSlide < eventsForYou.length - 5 && (
              <button 
                className="for-you-next-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setForYouSlide((prev) => Math.min(prev + 1, eventsForYou.length - 5));
                }}
              >
                →
              </button>
            )}
            {forYouSlide > 0 && (
              <button 
                className="for-you-prev-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setForYouSlide((prev) => Math.max(0, prev - 1));
                }}
              >
                ←
              </button>
            )}
          </div>
        </div>
      </section>

      {/* View All Events Section */}
      <section className="view-all-section">
        <div className="container">
          <div className="view-all-content">
            <h2 className="view-all-title">Xem tất cả sự kiện</h2>
            <p className="view-all-subtitle">
              Khám phá hàng ngàn sự kiện thú vị đang chờ đón bạn
            </p>
            <button 
              className="view-all-btn"
              onClick={() => {
                if (user) {
                  navigate('/events');
                } else {
                  navigate('/login');
                }
              }}
            >
              {user ? 'Khám phá ngay' : 'Đăng nhập để xem'}
              <span className="btn-arrow">→</span>
            </button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      {!user && (
        <section className="cta-section">
          <div className="cta-content">
            <h2 className="cta-title">Sẵn sàng bắt đầu?</h2>
            <p className="cta-subtitle">
              Tham gia cộng đồng của chúng tôi và khám phá những sự kiện tuyệt vời ngay hôm nay!
            </p>
            <div className="cta-actions">
              <button className="btn btn-primary btn-lg" onClick={() => navigate('/register')}>
                <span>Đăng ký miễn phí</span>
                <span className="btn-icon">✨</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default HomePage;
