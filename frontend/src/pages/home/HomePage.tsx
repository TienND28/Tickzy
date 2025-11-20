import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAppSelector } from "../../hooks/reduxHooks";
import { useLoginModal } from "../../contexts/LoginModalContext";
import "./Homepage.scss";

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAppSelector((s) => s.auth.user);
  const { openLoginModal } = useLoginModal();
  const role = (user as any)?.role;
  const isAdmin = role === "admin";
  const [currentSlide, setCurrentSlide] = useState(0); // Vẫn giữ cho carousel Sắp diễn ra
  const [trendingSlide, setTrendingSlide] = useState(0); // Bỏ, không dùng
  const [forYouSlide, setForYouSlide] = useState(0);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [showVerificationNotification, setShowVerificationNotification] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);

  // Handle auto-login after email verification
  useEffect(() => {
    const emailVerified = searchParams.get('email_verified');
    const autoLogin = searchParams.get('auto_login');
    
    console.log('🔍 [HomePage] URL params check:', {
      emailVerified,
      autoLogin,
      hasUser: !!user,
      fullURL: window.location.href
    });
    
    // Clean up URL params regardless of user state
    if (emailVerified === 'true' || autoLogin === 'true') {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('email_verified');
      newParams.delete('auto_login');
      setSearchParams(newParams, { replace: true });
    }
    
    if (emailVerified === 'true' && !user) {
      console.log('✅ [HomePage] Email verified - prompting user to login manually');
      const savedEmail = sessionStorage.getItem('verified_email');
      if (savedEmail) {
        setVerifiedEmail(savedEmail);
      }
      setShowVerificationNotification(true);
      
      setTimeout(() => {
        setShowVerificationNotification(false);
        setVerifiedEmail(null);
      }, 10000);
    } else if (emailVerified === 'true' && user) {
      console.log('✅ [HomePage] Email verified and user is already logged in (auto-login successful)');
      
      // Show success notification for auto-logged in users
      setShowVerificationNotification(true);
      setTimeout(() => {
        setShowVerificationNotification(false);
        setVerifiedEmail(null);
      }, 5000);
    } else if (emailVerified === 'true' || autoLogin === 'true') {
      console.log('⚠️ [HomePage] URL params detected but conditions not met:', {
        emailVerified,
        autoLogin,
        user: !!user
      });
    }
  }, [searchParams, setSearchParams, openLoginModal, user]);

  // Redirect admin to admin dashboard automatically
  useEffect(() => {
    if (isAdmin) {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [isAdmin, navigate]);

  // Don't render homepage for admin
  if (isAdmin) {
    return null;
  }

  // Upcoming Events Data
  const upcomingEvents = [
    {
      id: 1,
      title: "BLACKPINK WORLD TOUR 2025",
      subtitle: "BORN PINK FINALE IN VIETNAM",
      date: "15.12.2025",
      time: "20:00",
      location: "Mỹ Đình Stadium, Hà Nội",
      price: "Từ 1.500.000₫",
      image:
        "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=400&fit=crop",
      category: "K-Pop",
      ticketsLeft: 1250,
      totalTickets: 5000,
      isHot: true,
    },
    {
      id: 2,
      title: "VIETNAM STARTUP SUMMIT 2025",
      subtitle: "INNOVATION & TECHNOLOGY",
      date: "08.01.2026",
      time: "09:00",
      location: "SECC, TP.HCM",
      price: "Từ 500.000₫",
      image:
        "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop",
      category: "Business",
      ticketsLeft: 800,
      totalTickets: 2000,
      isHot: false,
    },
    {
      id: 3,
      title: "MONSOON MUSIC FESTIVAL",
      subtitle: "ELECTRONIC DANCE MUSIC",
      date: "22.12.2025",
      time: "18:00",
      location: "Landmark 81, TP.HCM",
      price: "Từ 800.000₫",
      image:
        "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=400&fit=crop",
      category: "EDM",
      ticketsLeft: 2100,
      totalTickets: 3000,
      isHot: true,
    },
    {
      id: 4,
      title: "VIETNAM INTERNATIONAL FILM FESTIVAL",
      subtitle: "CELEBRATING CINEMA",
      date: "05.02.2026",
      time: "19:30",
      location: "Opera House, Hà Nội",
      price: "Từ 300.000₫",
      image:
        "https://images.unsplash.com/photo-1489599558718-f4b40f0dd2d6?w=600&h=400&fit=crop",
      category: "Film",
      ticketsLeft: 450,
      totalTickets: 800,
      isHot: false,
    },
    {
      id: 5,
      title: "SAIGON FOOD & WINE FESTIVAL",
      subtitle: "CULINARY EXPERIENCE",
      date: "18.01.2026",
      time: "17:00",
      location: "Saigon Exhibition Center",
      price: "Từ 250.000₫",
      image:
        "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&h=400&fit=crop",
      category: "Food",
      ticketsLeft: 1800,
      totalTickets: 2500,
      isHot: true,
    },
    {
      id: 6,
      title: "VIETNAM COMIC CON 2025",
      subtitle: "POP CULTURE CONVENTION",
      date: "28.12.2025",
      time: "10:00",
      location: "SECC, TP.HCM",
      price: "Từ 150.000₫",
      image:
        "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=400&fit=crop",
      category: "Entertainment",
      ticketsLeft: 3200,
      totalTickets: 4000,
      isHot: false,
    },
  ];

  // Hot Trending Events Data
  const hotEvents = [
    {
      id: 1,
      rank: 1,
      title: "BLACKPINK WORLD TOUR 2025",
      subtitle: "BORN PINK FINALE",
      location: "Mỹ Đình Stadium, Hà Nội",
      date: "15.12.2025",
      price: "Từ 1.500.000₫",
      image:
        "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=400&fit=crop",
      soldPercentage: 75,
      viewCount: 125000,
      category: "K-Pop",
    },
    {
      id: 2,
      rank: 2,
      title: "MONSOON MUSIC FESTIVAL",
      subtitle: "ELECTRONIC DANCE MUSIC",
      location: "Landmark 81, TP.HCM",
      date: "22.12.2025",
      price: "Từ 800.000₫",
      image:
        "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=400&fit=crop",
      soldPercentage: 70,
      viewCount: 98000,
      category: "EDM",
    },
    {
      id: 3,
      rank: 3,
      title: "SAIGON FOOD & WINE FESTIVAL",
      subtitle: "CULINARY EXPERIENCE",
      location: "Saigon Exhibition Center",
      date: "18.01.2026",
      price: "Từ 250.000₫",
      image:
        "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&h=400&fit=crop",
      soldPercentage: 72,
      viewCount: 87000,
      category: "Food",
    },
    {
      id: 4,
      rank: 4,
      title: "VIETNAM STARTUP SUMMIT",
      subtitle: "INNOVATION & TECHNOLOGY",
      location: "SECC, TP.HCM",
      date: "08.01.2026",
      price: "Từ 500.000₫",
      image:
        "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop",
      soldPercentage: 60,
      viewCount: 65000,
      category: "Business",
    },
    {
      id: 5,
      rank: 5,
      title: "VIETNAM COMIC CON 2025",
      subtitle: "POP CULTURE CONVENTION",
      location: "SECC, TP.HCM",
      date: "28.12.2025",
      price: "Từ 150.000₫",
      image:
        "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=400&fit=crop",
      soldPercentage: 80,
      viewCount: 92000,
      category: "Entertainment",
    },
  ];

  // Experience Venues Data
  const experienceVenues = [
    {
      id: 1,
      name: "Mỹ Đình National Stadium",
      location: "Hà Nội",
      capacity: "40,000 chỗ ngồi",
      image:
        "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=600&h=400&fit=crop",
      eventCount: 25,
      rating: 4.8,
      description: "Sân vận động quốc gia lớn nhất Việt Nam",
    },
    {
      id: 2,
      name: "Saigon Exhibition Center",
      location: "TP. Hồ Chí Minh",
      capacity: "15,000 chỗ ngồi",
      image:
        "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop",
      eventCount: 42,
      rating: 4.6,
      description: "Trung tâm triển lãm và hội nghị hiện đại",
    },
    {
      id: 3,
      name: "Landmark 81 SkyBar",
      location: "TP. Hồ Chí Minh",
      capacity: "2,000 chỗ ngồi",
      image:
        "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=400&fit=crop",
      eventCount: 18,
      rating: 4.9,
      description: "Không gian sự kiện cao cấp với view toàn thành phố",
    },
    {
      id: 4,
      name: "Hanoi Opera House",
      location: "Hà Nội",
      capacity: "900 chỗ ngồi",
      image:
        "https://images.unsplash.com/photo-1489599558718-f4b40f0dd2d6?w=600&h=400&fit=crop",
      eventCount: 35,
      rating: 4.7,
      description: "Nhà hát Opera lịch sử với kiến trúc Pháp cổ điển",
    },
  ];

  // *** ĐÃ SỬA LỖI LOGIC ***
  // Discover by Category Data
  const discoverCategories = [
    {
      id: "am-nhac",
      name: "Âm nhạc",
      icon: "🎵",
      image: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&h=400&fit=crop",
      eventCount: 120,
    },
    {
      id: "the-thao",
      name: "Thể thao",
      icon: "⚽",
      image: "https://images.unsplash.com/photo-1541250628373-818f97e6d4d2?w=600&h=400&fit=crop",
      eventCount: 45,
    },
    {
      id: "workshop",
      name: "Workshop",
      icon: "📚",
      image: "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=600&h=400&fit=crop",
      eventCount: 88,
    },
    {
      id: "nghe-thuat",
      name: "Triển lãm",
      icon: "🎨",
      image: "https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?w=600&h=400&fit=crop",
      eventCount: 30,
    },
    {
      id: "cong-nghe",
      name: "Công nghệ",
      icon: "💻",
      image: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&h=400&fit=crop",
      eventCount: 50,
    },
  ];

  // Navigation functions with boundary checking
  const nextUpcomingSlide = () => {
    const maxSlide = Math.ceil(upcomingEvents.length / 3) - 1;
    setCurrentSlide((prev) => (prev < maxSlide ? prev + 1 : prev));
  };

  const prevUpcomingSlide = () => {
    setCurrentSlide((prev) => (prev > 0 ? prev - 1 : prev));
  };

  // Bỏ next/prev Trending
  
  const nextVenueSlide = () => {
    const maxSlide = Math.ceil(experienceVenues.length / 2) - 1;
    setForYouSlide((prev) => (prev < maxSlide ? prev + 1 : prev));
  };

  const prevVenueSlide = () => {
    setForYouSlide((prev) => (prev > 0 ? prev - 1 : prev));
  };

  // Helper functions to check if buttons should be disabled
  const isUpcomingPrevDisabled = currentSlide === 0;
  const isUpcomingNextDisabled =
    currentSlide >= Math.ceil(upcomingEvents.length / 3) - 1;

  // Bỏ isTrending...
  
  const isVenuePrevDisabled = forYouSlide === 0;
  const isVenueNextDisabled =
    forYouSlide >= Math.ceil(experienceVenues.length / 2) - 1;

  // Wrapper functions for onClick handlers to fix TypeScript errors
  const handleOpenLoginModal = () => {
    openLoginModal();
  };

  return (
    <div className="homepage">
      {/* Email Verification Success Notification */}
      {showVerificationNotification && (
        <div 
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            backgroundColor: '#d4edda',
            border: '1px solid #c3e6cb',
            borderRadius: '8px',
            padding: '16px 20px',
            color: '#155724',
            fontSize: '16px',
            fontWeight: '500',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 9999,
            maxWidth: '400px',
            animation: 'slideInFromRight 0.3s ease-out'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '24px' }}>✅</span>
            <div>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                Email đã được xác thực thành công!
              </div>
              <div style={{ fontSize: '14px', color: '#0f5132' }}>
                {!user
                  ? 'Vui lòng quay lại màn hình và tự đăng nhập để tiếp tục sử dụng.'
                  : 'Bạn đã được tự động đăng nhập! Chào mừng bạn trở lại!'}
              </div>
              {!user && (
                <button
                  style={{
                    marginTop: '8px',
                    background: '#0f5132',
                    color: '#fff',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                  }}
                  onClick={() => openLoginModal(verifiedEmail || undefined)}
                >
                  Đăng nhập ngay
                </button>
              )}
              {verifiedEmail && !user && (
                <div
                  style={{ marginTop: '6px', fontSize: '12px', color: '#065f46' }}
                >
                  Email đã xác thực: <strong>{verifiedEmail}</strong>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Hero Section (GIỮ NGUYÊN) */}
      <section className="hero-section">
        {/* Hero media: Local video */}
        <div className="hero-media">
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            className="hero-video-frame"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              pointerEvents: "none",
              backgroundColor: "#000",
              opacity: videoLoaded ? 1 : 0,
              transition: "opacity 0.5s ease-in-out",
            }}
            onLoadedData={() => {
              console.log("✅ Video loaded successfully");
              setVideoLoaded(true);
              setVideoError(null);
            }}
            onError={(e) => {
              console.error("❌ Video error:", e);
              const error = (e.target as HTMLVideoElement)?.error;
              if (error) {
                console.error("Video error code:", error.code);
                console.error("Video error message:", error.message);
                setVideoError(
                  `Video error: ${error.message || "Failed to load video"}`
                );
              } else {
                setVideoError(
                  "Failed to load video. Please check if the file exists at /videos/hero-video.mp4"
                );
              }
            }}
            onCanPlay={() => {
              console.log("✅ Video can play");
              setVideoLoaded(true);
            }}
          >
            <source
              src="https://res.cloudinary.com/dss5bmgcf/video/upload/v1762952736/hero_knusjw.mp4"
              type="video/mp4"
            />
            {/* Fallback nếu trình duyệt không hỗ trợ video */}
            Your browser does not support the video tag.
          </video>
        </div>

        <div className="hero-content">
          <div className="hero-badge">
            <span className="badge-icon">✨</span>
            <span>Nền tảng quản lý sự kiện hàng đầu</span>
          </div>
          <h1 className="hero-title">Chào mừng đến với Tickzy</h1>
          <p className="hero-subtitle">
            Nơi kết nối mọi người thông qua những sự kiện tuyệt vời.
            <br />
            Khám phá, tham gia và tạo nên những trải nghiệm đáng nhớ!
          </p>
          <div className="hero-actions">
            {user ? (
              <>
                <button
                  className="btn btn-primary"
                  onClick={() => navigate("/discover")}
                >
                  <span>Khám phá sự kiện</span>
                  <span className="btn-icon">→</span>
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => navigate("/dashboard")}
                >
                  <span>Dashboard</span>
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-primary" onClick={handleOpenLoginModal}>
                  <span>Đăng ký ngay</span>
                  <span className="btn-icon">→</span>
                </button>
                <button className="btn btn-secondary" onClick={handleOpenLoginModal}>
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

      {/* Upcoming Events Section (GIỮ NGUYÊN) */}
      <section className="upcoming-events-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">
              <span className="title-icon">🎆</span>
              Sự kiện sắp diễn ra
            </h2>
            <p className="section-subtitle">
              Không bỏ lỡ những sự kiện hấp dẫn sắp tới - Đặt vé ngay hôm nay!
            </p>
          </div>

          <div className="upcoming-carousel">
            <div
              className="upcoming-track"
              style={{ transform: `translateX(-${currentSlide * 33.333}%)` }}
            >
              {upcomingEvents.map((event) => (
                <div
                  key={event.id}
                  className="upcoming-card"
                  onClick={() => navigate(`/event/${event.id}`)}
                >
                  <div
                    className="upcoming-image"
                    style={{ backgroundImage: `url(${event.image})` }}
                  >
                    <div className="upcoming-overlay"></div>
                    {event.isHot && <div className="hot-badge">🔥 HOT</div>}
                    <div className="ticket-status">
                      <div className="tickets-left">
                        {event.ticketsLeft.toLocaleString()} vé còn lại
                      </div>
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${
                              (event.ticketsLeft / event.totalTickets) * 100
                            }%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  <div className="upcoming-content">
                    <div className="event-category">{event.category}</div>
                    <h3 className="event-title">{event.title}</h3>
                    <p className="event-subtitle">{event.subtitle}</p>

                    <div className="event-details">
                      <div className="detail-item">
                        <span className="detail-icon">📅</span>
                        <span>
                          {event.date} - {event.time}
                        </span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon">📍</span>
                        <span>{event.location}</span>
                      </div>
                      <div className="detail-item price">
                        <span className="detail-icon">🎫</span>
                        <span>{event.price}</span>
                      </div>
                    </div>

                    <button 
                      className="buy-ticket-btn"
                      onClick={(e) => {
                        e.stopPropagation(); // Ngăn event bubbling lên div cha
                        
                        // Tạo thông tin vé để lưu
                        const ticketInfo = {
                          eventInfo: {
                            id: event.id,
                            title: event.title,
                            date: event.date,
                            location: event.location,
                            address: event.location, // HomePage không có address riêng
                            poster: event.image
                          },
                          ticketInfo: {
                            type: "VÉ TIÊU CHUẨN",
                            price: typeof event.price === "string" 
                              ? parseInt(event.price.replace(/\./g, "").replace(/[^\d]/g, "")) || 300000
                              : 300000,
                            quantity: 1
                          }
                        };

                        if (user) {
                          // Đã login -> Chuyển thẳng đến trang thanh toán
                          navigate("/checkout", { state: ticketInfo });
                        } else {
                          // Chưa login -> Lưu thông tin vé và mở login modal
                          console.log('💾 [HomePage] Saving ticket to sessionStorage:', ticketInfo);
                          sessionStorage.setItem('pending_ticket_purchase', JSON.stringify(ticketInfo));
                          sessionStorage.setItem('auth_return_url', '/checkout');
                          
                          // Verify data was saved
                          const saved = sessionStorage.getItem('pending_ticket_purchase');
                          console.log('✅ [HomePage] Verified saved data:', saved);
                          
                          openLoginModal();
                        }
                      }}
                    >
                      <span>Mua vé ngay</span>
                      <span className="btn-arrow">→</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              className="nav-btn nav-prev"
              onClick={prevUpcomingSlide}
              aria-label="Previous events"
              disabled={isUpcomingPrevDisabled}
            >
              ‹
            </button>
            <button
              className="nav-btn nav-next"
              onClick={nextUpcomingSlide}
              aria-label="Next events"
              disabled={isUpcomingNextDisabled}
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* ========= PHƯƠNG ÁN 3: LEADERBOARD ========= */}
      <section className="leaderboard-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">
              <span className="title-icon">🔥</span>
              Top sự kiện đang hot
            </h2>
            <p className="section-subtitle">
              Những sự kiện đang được quan tâm nhất hiện tại
            </p>
          </div>

          {/* Bảng xếp hạng Mới */}
          <div className="leaderboard-list">
            {hotEvents.slice(0, 5).map((event, index) => ( // Chỉ lấy top 5
              <div
                key={event.id}
                className="leaderboard-row"
                onClick={() => navigate(`/event/${event.id}`)}
              >
                <div className="leaderboard-rank">
                  {/* Thêm huy chương cho top 3 */}
                  {index === 0 && <span className="rank-medal gold">🥇</span>}
                  {index === 1 && <span className="rank-medal silver">🥈</span>}
                  {index === 2 && <span className="rank-medal bronze">🥉</span>}
                  {index > 2 && <span className="rank-number">{index + 1}</span>}
                </div>
                
                <div 
                  className="leaderboard-image" 
                  style={{ backgroundImage: `url(${event.image})` }}
                ></div>
                
                <div className="leaderboard-details">
                  <h3 className="leaderboard-title">{event.title}</h3>
                  <p className="leaderboard-location">📍 {event.location}</p>
                </div>
                
                <div className="leaderboard-stats">
                  <span className="stat-views">👁️ {event.viewCount.toLocaleString()}</span>
                  <span className="stat-sold">🎫 {event.soldPercentage}% đã bán</span>
                </div>
                
                <button className="leaderboard-btn">
                  <span>Mua vé</span>
                  <span className="btn-arrow">→</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* ========= HẾT PHƯƠNG ÁN 3 ========= */}


      {/* Experience Venues Section (GIỮ NGUYÊN) */}
      <section className="venues-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">
              <span className="title-icon">🏢</span>
              Địa điểm trải nghiệm thú vị
            </h2>
            <p className="section-subtitle">
              Khám phá những địa điểm tổ chức sự kiện đẳng cấp nhất
            </p>
          </div>

          <div className="venues-carousel">
            <div
              className="venues-track"
              style={{ transform: `translateX(-${forYouSlide * 50}%)` }}
            >
              {experienceVenues.map((venue) => (
                <div
                  key={venue.id}
                  className="venue-card"
                  onClick={() => navigate(`/venues/${venue.id}`)}
                >
                  <div
                    className="venue-image"
                    style={{ backgroundImage: `url(${venue.image})` }}
                  >
                    <div className="venue-overlay"></div>
                    <div className="venue-stats">
                      <div className="stat-badge">
                        <span className="stat-icon">⭐</span>
                        <span>{venue.rating}</span>
                      </div>
                      <div className="stat-badge">
                        <span className="stat-icon">🎭</span>
                        <span>{venue.eventCount} sự kiện</span>
                      </div>
                    </div>
                  </div>

                  <div className="venue-content">
                    <h3 className="venue-name">{venue.name}</h3>
                    <div className="venue-location">
                      <span className="location-icon">📍</span>
                      <span>{venue.location}</span>
                    </div>
                    <div className="venue-capacity">
                      <span className="capacity-icon">👥</span>
                      <span>{venue.capacity}</span>
                    </div>
                    <p className="venue-description">{venue.description}</p>

                    <button className="explore-btn">
                      <span>Khám phá địa điểm</span>
                      <span className="btn-arrow">→</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              className="nav-btn nav-prev"
              onClick={prevVenueSlide}
              aria-label="Previous venues"
              disabled={isVenuePrevDisabled}
            >
              ‹
            </button>
            <button
              className="nav-btn nav-next"
              onClick={nextVenueSlide}
              aria-label="Next venues"
              disabled={isVenueNextDisabled}
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* Category Section (GIỮ NGUYÊN) */}
      <section className="category-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">
              <span className="title-icon">🧭</span>
              Khám phá theo danh mục
            </h2>
            <p className="section-subtitle">
              Tìm kiếm sự kiện hoàn hảo theo sở thích của bạn
            </p>
          </div>

          <div className="category-grid">
            {discoverCategories.map((category) => (
              <div
                key={category.id}
                className="category-card"
                // *** ĐÃ SỬA LỖI LOGIC ***
                onClick={() => navigate(`/discover?category=${category.id}`)}
              >
                <div
                  className="category-image"
                  style={{ backgroundImage: `url(${category.image})` }}
                >
                  <div className="category-overlay"></div>
                  <div className="category-icon">{category.icon}</div>
                  <h3 className="category-name">{category.name}</h3>
                </div>
                <div className="category-content">
                  <p className="category-count">
                    {category.eventCount}+ sự kiện đang chờ bạn
                  </p>
                  <div className="category-action">
                    <span>Xem ngay</span>
                    <span className="btn-arrow">→</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section (GIỮ NGUYÊN) */}
      {!user && (
        <section className="cta-section">
          <div className="cta-content">
            <h2 className="cta-title">Khám phá cùng Tickzy</h2>
            <p className="cta-subtitle">
              Tham gia cộng đồng của chúng tôi và khám phá những sự kiện tuyệt
              vời ngay hôm nay!
            </p>
            <div className="cta-actions">
              <button
                className="btn btn-primary btn-lg"
                onClick={handleOpenLoginModal}
              >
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

// Add CSS animation for notification
const style = document.createElement('style');
style.textContent = `
  @keyframes slideInFromRight {
    0% {
      transform: translateX(100%);
      opacity: 0;
    }
    100% {
      transform: translateX(0);
      opacity: 1;
    }
  }
`;
if (!document.head.querySelector('style[data-notification-animation]')) {
  style.setAttribute('data-notification-animation', 'true');
  document.head.appendChild(style);
}

export default HomePage;