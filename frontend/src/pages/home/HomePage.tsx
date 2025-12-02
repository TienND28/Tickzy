import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAppSelector } from "../../hooks/reduxHooks";
import { useLoginModal } from "../../contexts/LoginModalContext";
import "./Homepage.scss";
import { useRole } from "../../hooks/useRole";

// --- [NEW IMPORT] Service API ---
import eventService from '../../services/eventService';
import eventTypesService from '../../services/eventTypesService';
import venueService, { Venue as VenueModel } from '../../services/venueService';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAppSelector((s) => s.auth.user);
  const { openLoginModal } = useLoginModal();
  const role = (user as any)?.role;
  const { isOrganizer } = useRole();
  const isAdmin = role === "admin";
  const [currentSlide, setCurrentSlide] = useState(0); 
  const [forYouSlide, setForYouSlide] = useState(0);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [showVerificationNotification, setShowVerificationNotification] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);

  // Handle auto-login after email verification
  useEffect(() => {
    const emailVerified = searchParams.get('email_verified');
    const autoLogin = searchParams.get('auto_login');
    
    if (emailVerified === 'true' || autoLogin === 'true') {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('email_verified');
      newParams.delete('auto_login');
      setSearchParams(newParams, { replace: true });
    }
    
    if (emailVerified === 'true' && !user) {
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
      setShowVerificationNotification(true);
      setTimeout(() => {
        setShowVerificationNotification(false);
        setVerifiedEmail(null);
      }, 5000);
    }
  }, [searchParams, setSearchParams, openLoginModal, user]);

  // Redirect admin
  useEffect(() => {
    if (isAdmin) {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [isAdmin, navigate]);

  // --- DATA GỐC (GIỮ NGUYÊN ĐỂ LÀM MOCK/FALLBACK) ---
  const mockUpcomingEvents = [
    {
      id: 1,
      title: "BLACKPINK WORLD TOUR 2025",
      subtitle: "BORN PINK FINALE IN VIETNAM",
      date: "15.12.2025",
      time: "20:00",
      location: "Mỹ Đình Stadium, Hà Nội",
      price: "Từ 1.500.000₫",
      image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=400&fit=crop",
      category: "K-Pop",
      ticketsLeft: 1250,
      totalTickets: 5000,
      isHot: true,
      topComment: {
        user: "Bảo Hân",
        avatar: "https://ui-avatars.com/api/?name=Bao+Han&background=random",
        text: "Săn vé đợt này căng cực! Mọi người nhớ canh đúng giờ nhé 🔥",
        rating: 5
      }
    },
    {
      id: 2,
      title: "VIETNAM STARTUP SUMMIT 2025",
      subtitle: "INNOVATION & TECHNOLOGY",
      date: "08.01.2026",
      time: "09:00",
      location: "SECC, TP.HCM",
      price: "Từ 500.000₫",
      image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop",
      category: "Business",
      ticketsLeft: 800,
      totalTickets: 2000,
      isHot: false,
      topComment: {
        user: "Tuấn Dev",
        avatar: "https://ui-avatars.com/api/?name=Tuan+Dev&background=0D8ABC&color=fff",
        text: "Năm ngoái đi networking được bao nhiêu partner xịn.",
        rating: 4
      }
    },
    {
        id: 3,
        title: "MONSOON MUSIC FESTIVAL",
        subtitle: "ELECTRONIC DANCE MUSIC",
        date: "22.12.2025",
        time: "18:00",
        location: "Landmark 81, TP.HCM",
        price: "Từ 800.000₫",
        image: "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=400&fit=crop",
        category: "EDM",
        ticketsLeft: 2100,
        totalTickets: 3000,
        isHot: true,
        topComment: {
          user: "DJ Link",
          avatar: "https://ui-avatars.com/api/?name=DJ+Link&background=random",
          text: "Line-up năm nay cháy quá, không đi hơi phí 🎵",
          rating: 5
        }
      },
      {
        id: 4,
        title: "VIETNAM INTERNATIONAL FILM FESTIVAL",
        subtitle: "CELEBRATING CINEMA",
        date: "05.02.2026",
        time: "19:30",
        location: "Opera House, Hà Nội",
        price: "Từ 300.000₫",
        image: "https://images.unsplash.com/photo-1489599558718-f4b40f0dd2d6?w=600&h=400&fit=crop",
        category: "Film",
        ticketsLeft: 450,
        totalTickets: 800,
        isHot: false,
        topComment: {
          user: "Cinephile VN",
          avatar: "https://ui-avatars.com/api/?name=Cine+VN&background=random",
          text: "Hóng phim indie Việt Nam năm nay quá.",
          rating: 5
        }
      },
      {
        id: 5,
        title: "SAIGON FOOD & WINE FESTIVAL",
        subtitle: "CULINARY EXPERIENCE",
        date: "18.01.2026",
        time: "17:00",
        location: "Saigon Exhibition Center",
        price: "Từ 250.000₫",
        image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&h=400&fit=crop",
        category: "Food",
        ticketsLeft: 1800,
        totalTickets: 2500,
        isHot: true,
        topComment: {
          user: "Food Reviewer",
          avatar: "https://ui-avatars.com/api/?name=Food+Rev&background=random",
          text: "Vé rẻ mà được thử nhiều món ngon, duyệt! 😋",
          rating: 4
        }
      },
      {
        id: 6,
        title: "VIETNAM COMIC CON 2025",
        subtitle: "POP CULTURE CONVENTION",
        date: "28.12.2025",
        time: "10:00",
        location: "SECC, TP.HCM",
        price: "Từ 150.000₫",
        image: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=400&fit=crop",
        category: "Entertainment",
        ticketsLeft: 3200,
        totalTickets: 4000,
        isHot: false,
        topComment: {
          user: "Otaku Boy",
          avatar: "https://ui-avatars.com/api/?name=Otaku&background=random",
          text: "Có ai cosplay Genshin Impact không, đi chung cho vui!",
          rating: 5
        }
      },
  ];

  const hotEvents = [
    {
      id: 1,
      rank: 1,
      title: "BLACKPINK WORLD TOUR 2025",
      subtitle: "BORN PINK FINALE",
      location: "Mỹ Đình Stadium, Hà Nội",
      date: "15.12.2025",
      price: "Từ 1.500.000₫",
      image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=400&fit=crop",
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
      image: "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=400&fit=crop",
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
      image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&h=400&fit=crop",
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
      image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop",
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
      image: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=400&fit=crop",
      soldPercentage: 80,
      viewCount: 92000,
      category: "Entertainment",
    },
  ];

  type ExperienceVenue = {
    id: string | number;
    name: string;
    location: string;
    capacity: string;
    image: string;
    eventCount: number;
    rating: number;
    description: string;
    featuredReview: {
      user: string;
      content: string;
    };
  };

  const mockExperienceVenues: ExperienceVenue[] = [
    {
      id: 1,
      name: "Mỹ Đình National Stadium",
      location: "Hà Nội",
      capacity: "40,000 chỗ ngồi",
      image: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=600&h=400&fit=crop",
      eventCount: 25,
      rating: 4.8,
      description: "Sân vận động quốc gia lớn nhất Việt Nam",
      featuredReview: {
        user: "Minh Cầu Thủ",
        content: "Không khí ở đây cực nhiệt, âm thanh vang dội!"
      }
    },
    {
      id: 2,
      name: "Saigon Exhibition Center",
      location: "TP. Hồ Chí Minh",
      capacity: "15,000 chỗ ngồi",
      image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop",
      eventCount: 42,
      rating: 4.6,
      description: "Trung tâm triển lãm và hội nghị hiện đại",
      featuredReview: {
        user: "Lan Event",
        content: "Cơ sở vật chất hiện đại, máy lạnh mát rượi."
      }
    },
    {
      id: 3,
      name: "Landmark 81 SkyBar",
      location: "TP. Hồ Chí Minh",
      capacity: "2,000 chỗ ngồi",
      image: "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=400&fit=crop",
      eventCount: 18,
      rating: 4.9,
      description: "Không gian sự kiện cao cấp với view toàn thành phố",
      featuredReview: {
        user: "Rich Kid",
        content: "View đẹp xuất sắc, ngắm pháo hoa thì hết bài."
      }
    },
    {
      id: 4,
      name: "Hanoi Opera House",
      location: "Hà Nội",
      capacity: "900 chỗ ngồi",
      image: "https://images.unsplash.com/photo-1489599558718-f4b40f0dd2d6?w=600&h=400&fit=crop",
      eventCount: 35,
      rating: 4.7,
      description: "Nhà hát Opera lịch sử với kiến trúc Pháp cổ điển",
      featuredReview: {
        user: "Giáo Sư Nhạc",
        content: "Kiến trúc cổ điển tuyệt đẹp, acoustics rất tốt."
      }
    },
  ];

  const mockDiscoverCategories = [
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

  // --- [NEW LOGIC] API INTEGRATION & DATA MAPPING ---
  // Khởi tạo state bằng dữ liệu Mock, sau đó sẽ update bằng API
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>(mockUpcomingEvents);
  const [discoverCategories, setDiscoverCategories] = useState<any[]>(mockDiscoverCategories);
  const [experienceVenues, setExperienceVenues] = useState<ExperienceVenue[]>(mockExperienceVenues);

  useEffect(() => {
    const fetchHomeData = async () => {
        try {
            // 1. Get Categories
            const cats = await eventTypesService.getAllEventTypes();
            if (cats && cats.length > 0) {
                const mappedCats = cats.map(c => ({
                    id: c._id || c.id,
                    name: c.name,
                    icon: c.icon || getIconForCategory(c.name), // Helper function below or default
                    image: c.image || "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=600&q=80",
                    eventCount: Math.floor(Math.random() * 100) + 10 // Fake count
                }));
                setDiscoverCategories(mappedCats);
            }

            // 2. Get Upcoming Events (Public)
const events = await eventService.getPublicEvents({ limit: 8, sort: 'newest' });
            if (events && events.length > 0) {
                const mappedEvents = events.map((e: any) => {
                    // Tính giá rẻ nhất từ ticketTypes (nếu backend trả về)
                    let cheapestTicketPrice: number | null = null;
                    let cheapestTicketTypeName: string | null = null;
                    let cheapestTicketIndex: number | null = null;

                    if (Array.isArray(e.ticketTypes) && e.ticketTypes.length > 0) {
                        e.ticketTypes.forEach((t: any, index: number) => {
                            if (typeof t.price === "number") {
                                if (cheapestTicketPrice === null || t.price < cheapestTicketPrice) {
                                    cheapestTicketPrice = t.price;
                                    cheapestTicketTypeName = t.name || "VÉ TIÊU CHUẨN";
                                    cheapestTicketIndex = index;
                                }
                            }
                        });
                    }

                    const priceText =
                      typeof cheapestTicketPrice === "number"
                        ? `Từ ${(cheapestTicketPrice as number).toLocaleString("vi-VN")}₫`
                        : "Liên hệ";

                    return {
                        id: e._id,
                        title: e.name || e.title,
                        subtitle: e.description ? e.description.substring(0, 40) + "..." : "Sự kiện hấp dẫn",
                        date: e.startTime ? new Date(e.startTime).toLocaleDateString('vi-VN') : e.date || "Sắp diễn ra",
                        time: e.startTime ? new Date(e.startTime).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) : "00:00",
                        location: typeof e.venue === 'object' ? e.venue?.name : (e.venue || "Chưa cập nhật"),
                        price: priceText,
                        image: e.coverImage || e.imageUrl || "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=600&q=80",
                        category: typeof e.eventType === 'object' ? e.eventType?.name : "Sự kiện",
                        ticketsLeft: 100, 
                        totalTickets: 200, 
                        isHot: Math.random() < 0.3,
                        topComment: null,

                        // Lưu toàn bộ ticketTypes để Checkout dùng trực tiếp từ DB
                        originalTicketTypes: Array.isArray(e.ticketTypes) ? e.ticketTypes : [],

                        // Thông tin phụ trợ để dùng khi điều hướng sang Checkout
                        cheapestTicketPrice,
                        cheapestTicketTypeName,
                        cheapestTicketIndex,
                    };
                });
                setUpcomingEvents(mappedEvents);
            }

            // 3. Get featured venues
            const venuesResponse = await venueService.getAllVenues();
            if (venuesResponse && venuesResponse.length > 0) {
                const mappedVenues: ExperienceVenue[] = venuesResponse.slice(0, mockExperienceVenues.length).map((venue: VenueModel, index) => {
                    const fallback = mockExperienceVenues[index % mockExperienceVenues.length];
                    const provinceName = typeof venue.province === 'object' ? venue.province.name : '';
                    const districtName = typeof venue.district === 'object' ? venue.district.name : '';
                    const wardName = typeof venue.ward === 'object' ? venue.ward.name : '';
                    const address = [venue.street, wardName, districtName, provinceName].filter(Boolean).join(', ');
                    
                    return {
                        ...fallback,
                        id: venue._id || venue.id || fallback.id,
                        name: venue.name || fallback.name,
                        location: address || fallback.location,
                        capacity: fallback.capacity,
                        description: venue.street || fallback.description,
                        featuredReview: fallback.featuredReview,
                    };
                });
                setExperienceVenues(mappedVenues);
            }
        } catch (error) {
            console.error("Home data fetch failed, using mock data", error);
        }
    };
    fetchHomeData();
  }, []);

  // Helper để random icon nếu API thiếu
  const getIconForCategory = (name: string) => {
      const n = name.toLowerCase();
      if(n.includes('nhạc')) return "🎵";
      if(n.includes('thể thao')) return "⚽";
      if(n.includes('nghệ thuật')) return "🎨";
      if(n.includes('công nghệ')) return "💻";
      return "✨";
  };
  // ----------------------------------------------------

  // Navigation functions
  if (isAdmin) return null;

  const nextUpcomingSlide = () => {
    const maxSlide = Math.ceil(upcomingEvents.length / 3) - 1;
    setCurrentSlide((prev) => (prev < maxSlide ? prev + 1 : prev));
  };

  const prevUpcomingSlide = () => {
    setCurrentSlide((prev) => (prev > 0 ? prev - 1 : prev));
  };

  const nextVenueSlide = () => {
    const maxSlide = Math.ceil(experienceVenues.length / 2) - 1;
    setForYouSlide((prev) => (prev < maxSlide ? prev + 1 : prev));
  };

  const prevVenueSlide = () => {
    setForYouSlide((prev) => (prev > 0 ? prev - 1 : prev));
  };

  const isUpcomingPrevDisabled = currentSlide === 0;
  // Fix logic disable button next khi số lượng item ít
  const isUpcomingNextDisabled = currentSlide >= Math.ceil(upcomingEvents.length / 3) - 1 || upcomingEvents.length <= 3;
  const isVenuePrevDisabled = forYouSlide === 0;
  const isVenueNextDisabled = forYouSlide >= Math.ceil(experienceVenues.length / 2) - 1;

  const handleOpenLoginModal = () => {
    openLoginModal();
  };

  return (
    <div className="homepage">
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
              setVideoLoaded(true);
              setVideoError(null);
            }}
            onError={(e) => {
              const error = (e.target as HTMLVideoElement)?.error;
              if (error) {
                setVideoError(`Video error: ${error.message || "Failed to load video"}`);
              }
            }}
            onCanPlay={() => {
              setVideoLoaded(true);
            }}
          >
            <source
              src="https://res.cloudinary.com/dss5bmgcf/video/upload/v1762952736/hero_knusjw.mp4"
              type="video/mp4"
            />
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
                <button className="btn btn-primary" onClick={() => navigate("/discover")}>
                  <span>Khám phá sự kiện</span>
                  <span className="btn-icon">→</span>
                </button>
                <button className="btn btn-secondary" onClick={() => navigate("/dashboard")}>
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

      {/* Upcoming Events Section */}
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
                            width: `${(event.ticketsLeft / event.totalTickets) * 100}%`,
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

                    {/* --- COMMENT SNIPPET (CHECK NULL CHO API DATA) --- */}
                    {event.topComment && (
                      <div className="event-social-proof">
                        <div className="comment-bubble">
                          <div className="comment-header">
                            <img src={event.topComment.avatar} alt={event.topComment.user} className="user-avatar" />
                            <div className="user-info">
                              <span className="user-name">{event.topComment.user}</span>
                              <span className="rating">{"★".repeat(event.topComment.rating)}</span>
                            </div>
                          </div>
                          <p className="comment-text">"{event.topComment.text}"</p>
                        </div>
                      </div>
                    )}

                    <button 
                      className={`buy-ticket-btn ${isOrganizer ? 'disabled' : ''}`}
                      disabled={isOrganizer}
                      aria-disabled={isOrganizer}
                      title={isOrganizer ? 'Tài khoản organizer không thể mua vé' : ''}
                      onClick={(e) => {
                        if (isOrganizer) { e.stopPropagation(); return; }
                  
                        e.stopPropagation(); 
                      
                        const rawTicketTypes: any[] = Array.isArray((event as any).originalTicketTypes)
                          ? (event as any).originalTicketTypes
                          : [];

                        const mappedTicketOptions = rawTicketTypes.map((t: any, index: number) => ({
                          name: t.name || "VÉ TIÊU CHUẨN",
                          price: typeof t.price === "number" ? t.price : 0,
                          availableQuantity: typeof t.quantity === "number" ? t.quantity : 0,
                          maxPerPerson: 4,
                          backendIndex: index,
                        }));

                        const defaultTicketIndex =
                          typeof (event as any).cheapestTicketIndex === "number"
                            ? (event as any).cheapestTicketIndex
                            : 0;

                        const defaultTicket =
                          mappedTicketOptions[defaultTicketIndex] || mappedTicketOptions[0] || {
                            name: "VÉ TIÊU CHUẨN",
                            price: 300000,
                            availableQuantity: 0,
                            maxPerPerson: 4,
                            backendIndex: 0,
                          };

                        const ticketInfo = {
                          eventInfo: {
                            id: event.id,
                            title: event.title,
                            date: event.date,
                            location: event.location,
                            address: event.location,
                            poster: event.image
                          },
                          ticketInfo: {
                            type: defaultTicket.name,
                            price: defaultTicket.price || 300000,
                            quantity: 1
                          },
                          ticketTypeIndex: defaultTicket.backendIndex,
                          ticketOptions: mappedTicketOptions.length > 0 ? mappedTicketOptions : undefined,
                        };

                        if (user) {
                          navigate("/checkout", { state: ticketInfo });
                        } else {
                          sessionStorage.setItem('pending_ticket_purchase', JSON.stringify(ticketInfo));
                          sessionStorage.setItem('auth_return_url', '/checkout');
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

      {/* Leaderboard Section */}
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

          <div className="leaderboard-list">
            {hotEvents.slice(0, 5).map((event, index) => (
              <div
                key={event.id}
                className="leaderboard-row"
                onClick={() => navigate(`/event/${event.id}`)}
              >
                <div className="leaderboard-rank">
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
                
                <button
                  className={`leaderboard-btn ${isOrganizer ? 'disabled' : ''}`}
                  disabled={isOrganizer}
                  aria-disabled={isOrganizer}
                  title={isOrganizer ? 'Tài khoản organizer không thể mua vé' : ''}
                >
                  <span>Mua vé</span>
                  <span className="btn-arrow">→</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* Experience Venues Section */}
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

                    {venue.featuredReview && (
                      <div className="venue-review-snippet">
                        <div className="review-icon">💬</div>
                        <div className="review-content">
                          <span className="review-user"><strong>{venue.featuredReview.user}:</strong></span>
                          <span className="review-text"> {venue.featuredReview.content}</span>
                        </div>
                      </div>
                    )}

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

      {/* Category Section */}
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

// --- CSS Injection: Animation + Social Proof Styles ---
const style = document.createElement('style');
style.textContent = `
  @keyframes slideInFromRight {
    0% { transform: translateX(100%); opacity: 0; }
    100% { transform: translateX(0); opacity: 1; }
  }

  /* --- CSS cho phần Comment (Social Proof) --- */
  .event-social-proof {
    margin-top: 12px;
    margin-bottom: 12px;
  }
  
  .comment-bubble {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: 12px;
    padding: 10px;
    backdrop-filter: blur(4px);
  }

  .comment-header {
    display: flex;
    align-items: center;
    margin-bottom: 6px;
  }

  .comment-header .user-avatar {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    margin-right: 8px;
    border: 1px solid #fff;
  }

  .comment-header .user-info {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }

  .comment-header .user-name {
    font-size: 0.85rem;
    font-weight: 600;
    color: #fff;
  }

  .comment-header .rating {
    font-size: 0.7rem;
    color: #ffd700;
  }

  .comment-text {
    font-size: 0.8rem;
    color: #eee;
    font-style: italic;
    line-height: 1.3;
    margin: 0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* --- CSS cho phần Venue Review --- */
  .venue-review-snippet {
    display: flex;
    gap: 10px;
    margin-top: 12px;
    margin-bottom: 15px;
    padding: 10px 12px;
    background-color: rgba(0, 0, 0, 0.03); /* Nền xám rất nhạt cho dễ đọc */
    border-radius: 8px;
    border-left: 3px solid #6c5ce7; /* Màu tím/xanh thương hiệu */
  }

  .review-icon {
    font-size: 1.2rem;
  }

  .review-content {
    font-size: 0.85rem;
    line-height: 1.4;
    color: #555;
  }

  .review-user {
    color: #2d3436;
  }
`;
if (!document.head.querySelector('style[data-notification-animation]')) {
  style.setAttribute('data-notification-animation', 'true');
  document.head.appendChild(style);
}

export default HomePage;