import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '../hooks/reduxHooks';
import '../styles/homepage.scss';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const role = (user as any)?.role;
  const isAdmin = role === 'admin';

  // Redirect admin to dashboard automatically
  useEffect(() => {
    if (isAdmin) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAdmin, navigate]);

  // Don't render homepage for admin
  if (isAdmin) {
    return null;
  }

  const upcomingEvents = [
    {
      id: 1,
      title: 'Hội thảo Công nghệ 2025',
      date: '2025-11-15',
      location: 'Hà Nội',
      image: '🚀',
      attendees: 150,
      category: 'Công nghệ'
    },
    {
      id: 2,
      title: 'Workshop React & TypeScript',
      date: '2025-11-20',
      location: 'TP.HCM',
      image: '⚛️',
      attendees: 80,
      category: 'Lập trình'
    },
    {
      id: 3,
      title: 'Music Festival 2025',
      date: '2025-12-01',
      location: 'Đà Nẵng',
      image: '🎵',
      attendees: 500,
      category: 'Âm nhạc'
    },
    {
      id: 4,
      title: 'Triển lãm Nghệ thuật',
      date: '2025-11-25',
      location: 'Hà Nội',
      image: '🎨',
      attendees: 200,
      category: 'Nghệ thuật'
    }
  ];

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

      {/* Upcoming Events Section */}
      <section className="events-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Sự kiện sắp diễn ra</h2>
            <p className="section-subtitle">
              Khám phá các sự kiện thú vị đang chờ đón bạn
            </p>
          </div>
          <div className="events-grid">
            {upcomingEvents.map((event) => (
              <div key={event.id} className="event-card">
                <div className="event-image">
                  <span className="event-emoji">{event.image}</span>
                  <div className="event-category">{event.category}</div>
                </div>
                <div className="event-content">
                  <h3 className="event-title">{event.title}</h3>
                  <div className="event-info">
                    <div className="info-item">
                      <span className="info-icon">📅</span>
                      <span>{new Date(event.date).toLocaleDateString('vi-VN')}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-icon">📍</span>
                      <span>{event.location}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-icon">👥</span>
                      <span>{event.attendees} người tham gia</span>
                    </div>
                  </div>
                  <button className="event-button">
                    <span>Xem chi tiết</span>
                    <span className="btn-icon">→</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="section-footer">
            <button className="btn btn-outline" onClick={() => navigate(user ? '/events' : '/login')}>
              Xem tất cả sự kiện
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
                <span className="btn-icon">🎉</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default HomePage;
