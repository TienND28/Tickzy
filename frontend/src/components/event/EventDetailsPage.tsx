import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useRole } from "../../hooks/useRole";
import { useAppSelector } from "../../hooks/reduxHooks";
import { useAuthModal } from "../../contexts/LoginModalContext";
import eventService from "../../services/eventService";
import "./EventDetailsPage.scss";

// --- MOCK DATA (FALLBACK) ---
const eventDetailsData: { [key: string]: any } = {
  "1": {
    title: "Hội nghị Khởi nghiệp Quốc gia 2025",
    date: "08:00 - 17:00, 15 Tháng 11, 2025",
    location: "Trung tâm Hội nghị Quốc gia",
    address: "Đại Lộ Thăng Long, Phường Mễ Trì, Quận Nam Từ Liêm, Hà Nội",
    price: "1.500.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&h=800&fit=crop",
    speakers: [{ name: "Phạm Minh Chính", role: "Thủ tướng" }, { name: "Nguyễn Minh Quang", role: "Bộ trưởng" }, { name: "Nguyễn Văn An", role: "Chủ tịch Startup" }],
    topics: ["Khởi nghiệp", "Đổi mới sáng tạo", "Kinh doanh số", "Công nghệ 4.0"],
    sponsors: ["VCCI", "Bộ Kế hoạch Đầu tư", "TECHCOMBANK", "VPBank"]
  },
  "2": {
    title: "Diễn đàn Doanh nghiệp 2025",
    date: "09:00 - 18:00, 10 Tháng 12, 2025",
    location: "Thành phố Hồ Chí Minh",
    address: "Lầu 12, Tòa nhà VietinBank, 91 Pasteur, Quận 1, TP.HCM",
    price: "2.000.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=1200&h=800&fit=crop",
    speakers: [{ name: "Đỗ Văn Phúc", role: "CEO FPT" }, { name: "Lê Thành Tâm", role: "Chủ tịch VINGROUP" }],
    sponsors: ["FPT", "VINGROUP", "SAMSUNG"]
  },
  "3": {
    title: "Workshop React & TypeScript",
    date: "09:00 - 17:00, 20 Tháng 11, 2025",
    location: "TP.HCM",
    address: "FPT Software, Công viên Phần mềm Quang Trung, Quận 12, TP.HCM",
    price: "500.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&h=800&fit=crop",
    speakers: [{ name: "Nguyễn Văn A", role: "Senior Developer" }, { name: "Trần Thị B", role: "Tech Lead" }],
    sponsors: ["FPT", "GOOGLE", "MICROSOFT"]
  },
  "4": {
    title: "Workshop UI/UX Design",
    date: "09:00 - 17:00, 28 Tháng 11, 2025",
    location: "Đà Nẵng",
    address: "Đại học Duy Tân, 254 Nguyễn Văn Linh, Quận Thanh Khê, Đà Nẵng",
    price: "650.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&h=800&fit=crop",
    speakers: [{ name: "Lê Văn C", role: "Design Director" }],
    sponsors: ["ADOBE", "FIGMA", "SKETCH"]
  },
  "5": {
    title: "Workshop Marketing Digital",
    date: "09:00 - 17:00, 05 Tháng 12, 2025",
    location: "Hà Nội",
    address: "Văn phòng Facebook Vietnam, 10 Phạm Ngũ Lão, Quận Hoàn Kiếm, Hà Nội",
    price: "750.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=1200&h=800&fit=crop",
    speakers: [{ name: "Phạm Thị D", role: "CMO" }],
    sponsors: ["FACEBOOK", "GOOGLE", "TIKTOK"]
  },
  "6": {
    title: "Music Festival 2025",
    date: "18:00 - 23:00, 01 Tháng 12, 2025",
    location: "Đà Nẵng",
    address: "Công viên Biển Đông, Quận Sơn Trà, Đà Nẵng",
    price: "800.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1501281668745-f7f57e1463d9?w=1200&h=800&fit=crop",
    speakers: [{ name: "Sơn Tùng M-TP", role: "Ca sĩ" }, { name: "Đen Vâu", role: "Rapper" }],
    sponsors: ["ZING", "VIETTEL", "PEPSI"]
  },
  "7": {
    title: "Jazz Night Concert",
    date: "19:00 - 22:00, 18 Tháng 11, 2025",
    location: "TP.HCM",
    address: "Phòng trà Sax n' Art, 28 Lê Lợi, Quận 1, TP.HCM",
    price: "400.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&h=800&fit=crop",
    speakers: [{ name: "Hoài Linh", role: "Nghệ sĩ Jazz" }],
    sponsors: ["ZING", "MOBILE WORLD"]
  },
  "8": {
    title: "EDM Party Night",
    date: "20:00 - 02:00, 08 Tháng 12, 2025",
    location: "Hà Nội",
    address: "Club Octagon, 28 Chùa Láng, Quận Đống Đa, Hà Nội",
    price: "600.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=1200&h=800&fit=crop",
    speakers: [{ name: "DJ Snake", role: "DJ Quốc tế" }],
    sponsors: ["HEINEKEN", "RED BULL"]
  },
  "9": {
    title: "Giải Marathon Hà Nội",
    date: "06:00 - 11:00, 15 Tháng 12, 2025",
    location: "Hà Nội",
    address: "Quảng trường Ba Đình, Hà Nội",
    price: "300.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&h=800&fit=crop",
    speakers: [{ name: "Văn Trọng", role: "VĐV quốc gia" }],
    sponsors: ["NIKE", "WATER AQUAFINA"]
  },
  "10": {
    title: "Giải Bóng đá Nghiệp dư",
    date: "14:00 - 17:00, 22 Tháng 11, 2025",
    location: "TP.HCM",
    address: "Sân vận động Thống Nhất, 138 Điện Biên Phủ, Quận Bình Thạnh, TP.HCM",
    price: "Miễn phí",
    currency: "",
    poster: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=1200&h=800&fit=crop",
    speakers: [],
    sponsors: ["LOTTE", "VIETCOMBANK"]
  },
  "11": {
    title: "Tournament Bơi lội 2025",
    date: "08:00 - 17:00, 12 Tháng 12, 2025",
    location: "Đà Nẵng",
    address: "Trung tâm Thể thao Tuyên Sơn, Đà Nẵng",
    price: "200.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&h=800&fit=crop",
    speakers: [{ name: "Nguyễn Thị Ánh Viên", role: "Kình ngư quốc gia" }],
    sponsors: ["SPEEDO", "VINAMILK"]
  },
  "12": {
    title: "Triển lãm Nghệ thuật Đương đại",
    date: "09:00 - 18:00, 25 Tháng 11, 2025",
    location: "Hà Nội",
    address: "Bảo tàng Mỹ thuật Việt Nam, 66 Nguyễn Thái Học, Quận Ba Đình, Hà Nội",
    price: "350.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1549490349-8643362247b5?w=1200&h=800&fit=crop",
    speakers: [{ name: "Trần Thị E", role: "Nghệ sĩ" }],
    sponsors: ["SAMSUNG", "LOTTE"]
  },
  "13": {
    title: "Show Thời trang 2025",
    date: "19:00 - 22:00, 20 Tháng 12, 2025",
    location: "TP.HCM",
    address: "Gem Center, 8 Nguyễn Bỉnh Khiêm, Quận 1, TP.HCM",
    price: "1.200.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1519162808019-7de1683fa2ad?w=1200&h=800&fit=crop",
    speakers: [{ name: "Nguyễn Công Trí", role: "Nhà thiết kế" }],
    sponsors: ["GUCCI", "CHANEL"]
  },
  "14": {
    title: "Biểu diễn Nhạc kịch",
    date: "19:30 - 22:00, 30 Tháng 11, 2025",
    location: "Hà Nội",
    address: "Nhà hát Lớn Hà Nội, Số 1 Tràng Tiền, Quận Hoàn Kiếm, Hà Nội",
    price: "550.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1200&h=800&fit=crop",
    speakers: [{ name: "NSND Lan Hương", role: "Nghệ sĩ" }],
    sponsors: ["VINHOMES", "RUSSIA"]
  },
  "15": {
    title: "Hội thảo AI & Machine Learning",
    date: "09:00 - 17:00, 03 Tháng 12, 2025",
    location: "TP.HCM",
    address: "Dreamplex, 21 Nguyễn Trung Ngạn, Quận 1, TP.HCM",
    price: "1.800.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&h=800&fit=crop",
    speakers: [{ name: "Nguyễn Đức Thái", role: "AI Researcher" }],
    sponsors: ["GOOGLE AI", "MICROSOFT", "IBM"]
  },
  "16": {
    title: "Tech Summit 2025",
    date: "09:00 - 18:00, 18 Tháng 12, 2025",
    location: "Hà Nội",
    address: "Trung tâm Hội nghị Quốc gia, Hà Nội",
    price: "2.500.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1511578314322-379afb476865?w=1200&h=800&fit=crop",
    speakers: [{ name: "Bill Gates", role: "Microsoft" }, { name: "Tim Cook", role: "Apple" }],
    sponsors: ["MICROSOFT", "APPLE", "GOOGLE"]
  },
  "17": {
    title: "Blockchain Conference",
    date: "09:00 - 18:00, 25 Tháng 12, 2025",
    location: "TP.HCM",
    address: "Convention Center, TP.HCM",
    price: "2.200.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=1200&h=800&fit=crop",
    speakers: [{ name: "Vitalik Buterin", role: "Ethereum Founder" }],
    sponsors: ["BINANCE", "COINBASE", "CRYPTO.COM"]
  },
  "101": {
    title: "CONCERT",
    subtitle: "Minh đoàn viên thôi",
    date: "20:00 - 22:00, 20 Tháng 12, 2025",
    location: "VINHOMES OCEAN PARK 3",
    address: "Khu đô thị Vinhomes Ocean Park, Gia Lâm, Hà Nội",
    price: "800.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1501281668745-f7f57e1463d9?w=1200&h=800&fit=crop",
    speakers: [{ name: "ĐỨC PHÚC", role: "Ca sĩ" }],
    sponsors: ["VINHOMES PRODUCTION", "TECHCOMBANK", "VISA"]
  },
  "102": {
    title: "SYMPHONY OF STARS",
    subtitle: "ARTIST LINEUP",
    date: "19:00 - 22:00, 09 Tháng 12, 2025",
    location: "VEC, HANOI",
    address: "Sân vận động Cung Điền kinh trong nhà Hà Nội, Hà Nội",
    price: "1.200.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&h=800&fit=crop",
    speakers: [{ name: "aespa", role: "K-Pop" }, { name: "DIMASH", role: "Ca sĩ" }],
    sponsors: ["SAMSUNG", "APPLE"]
  },
  "103": {
    title: "Hà Nội OUTDOOR",
    date: "18:00 - 22:00, 21 Tháng 12, 2025",
    location: "Hanoi",
    address: "Công viên Thống Nhất, Hà Nội",
    price: "500.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=1200&h=800&fit=crop",
    speakers: [{ name: "VŨ", role: "Rapper" }, { name: "HIEUTHUHAI", role: "Rapper" }],
    sponsors: ["PEPSI", "RED BULL"]
  },
  "104": {
    title: "TÔI! Người VIỆT NAM",
    subtitle: "CHƯƠNG TRÌNH GÂY QUỸ ỦNG HỘ ĐỒNG BÀO",
    date: "20:30 - 23:00, 29 Tháng 10, 2025",
    location: "NHÀ THI ĐẤU NGUYỄN DU",
    address: "Nhà thi đấu Nguyễn Du, TP.HCM",
    price: "600.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=1200&h=800&fit=crop",
    speakers: [{ name: "Nhóm nghệ sĩ", role: "Biểu diễn" }],
    sponsors: ["NHÂN ÁI"]
  },
  "105": {
    title: "EDM FESTIVAL",
    subtitle: "ELECTRONIC DANCE MUSIC",
    date: "20:00 - 02:00, 15 Tháng 12, 2025",
    location: "HO CHI MINH",
    address: "Club Lush, Quận 1, TP.HCM",
    price: "900.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=1200&h=800&fit=crop",
    speakers: [{ name: "DJ Snake", role: "DJ" }],
    sponsors: ["HEINEKEN", "SPOTIFY"]
  },
  "106": {
    title: "JAZZ NIGHT",
    subtitle: "SMOOTH MELODIES",
    date: "19:30 - 22:30, 05 Tháng 12, 2025",
    location: "HANOI",
    address: "L'Espace, 24 Tràng Tiền, Hà Nội",
    price: "400.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&h=800&fit=crop",
    speakers: [{ name: "Quang Linh", role: "Nghệ sĩ Jazz" }],
    sponsors: ["WINE"]
  },
  "107": {
    title: "ROCK CONCERT",
    subtitle: "EPIC SHOW",
    date: "19:00 - 22:00, 10 Tháng 12, 2025",
    location: "DA NANG",
    address: "Sân vận động Chi Lăng, Đà Nẵng",
    price: "500.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1546833999-b9f582aec259?w=1200&h=800&fit=crop",
    speakers: [{ name: "Rock Band", role: "Nhạc sĩ" }],
    sponsors: ["GUITAR CENTER"]
  },
  "108": {
    title: "POP STARS",
    subtitle: "MEGA CONCERT",
    date: "19:00 - 22:30, 25 Tháng 12, 2025",
    location: "HO CHI MINH",
    address: "Sân vận động Quân khu 7, TP.HCM",
    price: "1.500.000",
    currency: "₫",
    poster: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1200&h=800&fit=crop",
    speakers: [{ name: "Sơn Tùng M-TP", role: "Ca sĩ" }, { name: "Mỹ Tâm", role: "Ca sĩ" }],
    sponsors: ["VINGROUP", "VINFAST"]
  }
};

const defaultEventData = {
  title: "Sự kiện",
  date: "09:00 - 18:00",
  location: "Địa điểm",
  address: "Địa chỉ sự kiện",
  price: "0",
  currency: "₫",
  poster: "https://images.unsplash.com/photo-1501281668745-f7f57e1463d9?w=1200&h=800&fit=crop",
  speakers: [],
  topics: [],
  sponsors: [],
  ticketTypes: [],
};

// Interface cho comment
interface CommentType {
  id: number;
  username: string;
  avatar: string;
  rating: number;
  content: string;
  date: string;
}

const EventDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const { openLoginModal } = useAuthModal();
  const { isOrganizer } = useRole();

  const [apiEventData, setApiEventData] = useState<any | null>(null);
  const [loadingEvent, setLoadingEvent] = useState<boolean>(false);
  const [eventError, setEventError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvent = async () => {
      if (!id) return;
      try {
        setLoadingEvent(true);
        setEventError(null);
        const event = await eventService.getEventById(id);

        // Map dữ liệu backend -> view model hiện tại
        const ticketTypesWithIndex =
          Array.isArray((event as any).ticketTypes) && (event as any).ticketTypes.length > 0
            ? (event as any).ticketTypes.map((t: any, index: number) => ({
                ...t,
                index,
              }))
            : [];

        let minPrice: number | null = null;
        if (ticketTypesWithIndex.length > 0) {
          ticketTypesWithIndex.forEach((t: any) => {
            if (typeof t.price === "number") {
              if (minPrice === null || t.price < minPrice) {
                minPrice = t.price;
              }
            }
          });
        }

        const startTime = (event as any).startTime ? new Date((event as any).startTime) : null;
        const endTime = (event as any).endTime ? new Date((event as any).endTime) : null;
        const formattedDate =
          startTime && endTime
            ? `${startTime.toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })} - ${endTime.toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })}, ${startTime.toLocaleDateString("vi-VN")}`
            : "09:00 - 18:00";

        let locationName = "Địa điểm";
        let address = "Địa chỉ sự kiện";
        const evt: any = event as any;
        if (evt.customVenue) {
          const custom = evt.customVenue;
          locationName = custom.street || locationName;
          address = [
            custom.street,
            custom.ward,
            custom.district,
            custom.province,
            custom.country,
          ]
            .filter(Boolean)
            .join(", ");
        } else if (typeof evt.venue === "object" && evt.venue) {
          locationName = evt.venue.name || locationName;
          address = evt.venue.address || address;
        }

        const mapped = {
          ...defaultEventData,
          title: (event as any).name || (event as any).title || defaultEventData.title,
          date: formattedDate,
          location: locationName,
          address,
          price: minPrice !== null ? String(minPrice) : defaultEventData.price,
          currency: "₫",
          poster:
            (event as any).coverImage ||
            (event as any).eventImage ||
            defaultEventData.poster,
          ticketTypes: ticketTypesWithIndex,
        };

        setApiEventData(mapped);
      } catch (error: any) {
        console.error("[EventDetailsPage] Failed to fetch event", error);
        setEventError(error.message || "Không thể tải thông tin sự kiện");
      } finally {
        setLoadingEvent(false);
      }
    };

    fetchEvent();
  }, [id]);

  const eventData = apiEventData || eventDetailsData[id || ""] || defaultEventData;

  // --- HELPER: Lấy avatar an toàn ---
  const getAvatarUrl = (currentUser: any) => {
    if (currentUser && currentUser.avatar) return currentUser.avatar;
    // Dùng link icon PNG ổn định
    return "https://cdn-icons-png.flaticon.com/512/1077/1077114.png"; 
  };

  // 1. Danh sách comment ban đầu
  const [comments, setComments] = useState<CommentType[]>([
    {
      id: 1,
      username: "Lê Thị Hạnh Phúc",
      avatar: "https://ui-avatars.com/api/?name=Le+Thi+Hanh+Phuc&background=random&color=fff",
      rating: 5,
      content: "Sự kiện tổ chức rất chuyên nghiệp, mình rất ấn tượng với khâu tiếp đón và chất lượng diễn giả. Sẽ ủng hộ Tickzy trong các sự kiện tới!",
      date: "2 ngày trước",
    },
  ]);

  const [newCommentContent, setNewCommentContent] = useState("");
  const [newRating, setNewRating] = useState(0); 
  const [hoverRating, setHoverRating] = useState(0); 

  // ✅ FIXED: Tìm ticket type có giá thấp nhất để hiển thị "Giá từ"
  const getCheapestTicketType = () => {
    if (!Array.isArray((eventData as any).ticketTypes) || (eventData as any).ticketTypes.length === 0) {
      return null;
    }
    
    let cheapest = (eventData as any).ticketTypes[0];
    (eventData as any).ticketTypes.forEach((t: any) => {
      if (typeof t.price === "number" && (typeof cheapest.price !== "number" || t.price < cheapest.price)) {
        cheapest = t;
      }
    });
    
    return cheapest;
  };

  const cheapestTicketType = getCheapestTicketType();

  const handleSubmitComment = () => {
    // --- BẮT BUỘC ĐĂNG NHẬP MỚI ĐƯỢC COMMENT ---
    if (!user) {
        openLoginModal(); 
        return;
    }
    
    if (!newCommentContent.trim()) return;
    
    if (newRating === 0) {
      alert("Vui lòng chọn số sao đánh giá!");
      return;
    }

    const newComment: CommentType = {
      id: Date.now(),
      // FIX LỖI TS2339: Bỏ user.username đi, chỉ lấy name hoặc fullName
      username: user.name || user.fullName || "Người dùng",
      avatar: getAvatarUrl(user),
      rating: newRating,
      content: newCommentContent,
      date: "Vừa xong",
    };

    setComments([...comments, newComment]);
    setNewCommentContent("");
    setNewRating(0);
    setHoverRating(0);
  };

  if (loadingEvent) {
    return (
      <div className="event-details-page">
        <div className="container" style={{ padding: "4rem 2rem", textAlign: "center" }}>
          <div>Đang tải thông tin sự kiện...</div>
        </div>
      </div>
    );
  }

  if (eventError && !eventData._id) {
    return (
      <div className="event-details-page">
        <div className="container" style={{ padding: "4rem 2rem", textAlign: "center" }}>
          <div style={{ color: "#ff4444" }}>{eventError}</div>
          <button onClick={() => navigate("/discover")} style={{ marginTop: "1rem", padding: "0.5rem 1rem" }}>
            Quay lại trang Khám phá
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="event-details-page">
      <section className="event-header-section">
        <div className="container">
          <div className="event-header-grid">
            <div className="event-details-panel">
              <h1 className="event-title">Sự kiện</h1>
              
              <div className="event-info">
                <div className="info-item">
                  <span className="info-icon">📅</span>
                  <span className="info-text">{eventData.date}</span>
                </div>
                
                <div className="info-item">
                  <span className="info-icon">📍</span>
                  <div className="info-location">
                    <div className="location-name">Địa điểm</div>
                    <div className="location-address">{eventData.address}</div>
                  </div>
                </div>
                {!isOrganizer && (
                  <div className="info-item price-info">
                    <div className="price-label">Giá từ</div>
                    <div className="price-value">
                      {(() => {
                        // ✅ FIXED: Hiển thị giá vé thấp nhất
                        if (cheapestTicketType && typeof cheapestTicketType.price === "number") {
                          return `${cheapestTicketType.price.toLocaleString("vi-VN")} ${eventData.currency}`;
                        }
                        // Fallback: dùng eventData.price (đã được tính minPrice từ API)
                        return `${eventData.price} ${eventData.currency}`;
                      })()}
                    </div>
                    <span className="price-arrow">→</span>
                  </div>
                )}
              </div>

              {!isOrganizer && (
                <button 
                  className="buy-ticket-btn" 
                  onClick={() => {
                  // ✅ FIXED: Chọn ticket type có giá thấp nhất (thay vì ticket đầu tiên)
                  const ticketTypes = Array.isArray((eventData as any).ticketTypes) 
                    ? (eventData as any).ticketTypes 
                    : [];
                  
                  let baseTicket = null;
                  if (ticketTypes.length > 0) {
                    // Tìm ticket type có giá thấp nhất
                    baseTicket = ticketTypes.reduce((cheapest: any, current: any) => {
                      const currentPrice = typeof current.price === "number" ? current.price : Infinity;
                      const cheapestPrice = typeof cheapest.price === "number" ? cheapest.price : Infinity;
                      return currentPrice < cheapestPrice ? current : cheapest;
                    });
                  }

                  const priceNumber =
                    baseTicket && typeof baseTicket.price === "number"
                      ? baseTicket.price
                      : (typeof eventData.price === "string" 
                          ? parseInt(eventData.price.replace(/\./g, "").replace(/[^\d]/g, "")) || 300000
                          : eventData.price || 300000);

                  // ✅ FIXED: Lấy index của ticket type có giá thấp nhất
                  const ticketTypeIndex =
                    baseTicket && typeof baseTicket.index === "number" ? baseTicket.index : 0;

                  // ✅ FIXED: Map ticketOptions với backendIndex đúng (dựa trên index trong array)
                  const ticketOptions =
                    Array.isArray((eventData as any).ticketTypes) &&
                    (eventData as any).ticketTypes.length > 0
                      ? (eventData as any).ticketTypes.map((t: any, index: number) => ({
                          name: t.name,
                          price: typeof t.price === "number" ? t.price : 0,
                          availableQuantity: typeof t.quantity === "number" ? t.quantity : 0,
                          maxPerPerson: typeof t.maxPerPerson === "number" ? t.maxPerPerson : 4,
                          // ✅ QUAN TRỌNG: backendIndex phải là index trong array (0, 1, 2...) để khớp với backend
                          // Nếu t.index đã có (từ ticketTypesWithIndex), dùng nó, nếu không dùng index từ map
                          backendIndex: typeof t.index === "number" ? t.index : index,
                        }))
                      : undefined;

                  const ticketInfo = {
                    eventInfo: {
                      id: id || "",
                      title: eventData.title,
                      date: eventData.date,
                      location: eventData.location,
                      address: eventData.address,
                      poster: eventData.poster
                    },
                    ticketInfo: {
                      // ✅ FIXED: Dùng tên của ticket type có giá thấp nhất
                      type: baseTicket?.name || (ticketTypes.length > 0 ? ticketTypes[0].name : "VÉ TIÊU CHUẨN"),
                      price: priceNumber,
                      quantity: 1
                    },
                    ticketTypeIndex,
                    ticketOptions,
                  };

                  console.log('🎫 [EventDetailsPage] Buy ticket clicked, user:', !!user);
                  console.log('🎫 [EventDetailsPage] Ticket info:', ticketInfo);
                  
                  if (user) {
                    console.log('✅ [EventDetailsPage] User logged in, navigating to checkout');
                    navigate("/checkout", { state: ticketInfo });
                  } else {
                    console.log('🔒 [EventDetailsPage] User not logged in, saving ticket and opening modal');
                    sessionStorage.setItem('pending_ticket_purchase', JSON.stringify(ticketInfo));
                    sessionStorage.setItem('auth_return_url', '/checkout');
                    console.log('💾 [EventDetailsPage] Saved to sessionStorage:', {
                      pendingTicket: sessionStorage.getItem('pending_ticket_purchase'),
                      returnUrl: sessionStorage.getItem('auth_return_url')
                    });
                    openLoginModal();
                  }
                    }}
                >
                  <span>Mua vé ngay</span>
                  <span className="btn-arrow">→</span>
                </button>
              )}
            </div>

            <div className="event-poster-panel">
              <div className="poster-background" style={{ backgroundImage: `url(${eventData.poster})` }}></div>
              <div className="poster-overlay"></div>
              <div className="poster-content">
                <div className="poster-title-group">
                  <h2 className="poster-title">SỰ KIỆN</h2>
                  <div className="poster-date">{eventData.date}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="event-footer-section">
        <div className="container">
          <div className="footer-grid">
            <div className="terms-panel">
              <div className="section-header">
                <h3 className="section-title">{eventData.title || "Sự kiện"}</h3>
                <h4 className="section-subtitle">GIỚI THIỆU SỰ KIỆN</h4>
              </div>

              <div className="terms-content">
                {eventData.description ? (
                  <div className="term-item">
                    <p style={{ fontSize: "1rem", lineHeight: "1.6", color: "#333", whiteSpace: "pre-wrap" }}>
                      {eventData.description}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="term-item">
                      <h5 className="term-number">1. Quy định chung</h5>
                      <ul className="term-list">
                        <li>Vị trí ghế ngồi sẽ do Ban Tổ Chức phân bổ, mua nhiều vé liền nhau sẽ được sắp xếp chỗ ngồi cạnh nhau</li>
                        <li>Mỗi tài khoản được phép mua tối đa <strong>04 vé/sự kiện</strong></li>
                        <li>Khuyến cáo khách hàng chỉ mua vé thông qua các kênh chính thức của Tickzy</li>
                      </ul>
                    </div>

                    <div className="term-item">
                      <h5 className="term-number">2. Quy định về độ tuổi</h5>
                      <ul className="term-list">
                        <li>Chương trình <strong>không phù hợp</strong> dành cho trẻ em dưới 7 tuổi</li>
                        <li>Người chưa đủ 16 tuổi cần có người giám hộ đi kèm</li>
                      </ul>
                    </div>

                    <div className="term-item">
                      <h5 className="term-number">3. Quy định về vé và sử dụng vé</h5>
                      <ul className="term-list">
                        <li>Vé đã mua <strong>không thể hoàn tiền, đổi vé</strong></li>
                        <li><strong>Không được phép</strong> bán lại vé</li>
                      </ul>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="ad-panel">
              <div className="ad-content">
                <h3 className="ad-title">MUA VÉ THẢ GA<br />+ TÍCH ĐIỂM CỰC ĐÃ</h3>
                <div className="ad-points">
                  <span className="points-value">Tích 20%</span>
                  <div className="points-logo">$</div>
                </div>
                <div className="ad-character">
                  <img className="character-icon" src="/logoPoints.png" alt="Logo Points" />
                </div>
                <button className="ad-button">SĂN VÉ NGAY</button>
                <p className="ad-disclaimer">Chương trình áp dụng cho các vé do chính Tickzy phát hành</p>
              </div>
            </div>
          </div>

          {/* --- PHẦN BÌNH LUẬN & ĐÁNH GIÁ (GRID 2 CỘT) --- */}
          <div className="comments-section-wrapper">
            
            {/* CỘT TRÁI */}
            <div className="comments-left-column">
              <h3 className="comments-heading">Đánh giá sự kiện ({comments.length})</h3>

              {/* Form nhập comment */}
              <div className="comment-input-area">
                <div className="user-input-row">
                  <img 
                    className="current-user-avatar"
                    src={getAvatarUrl(user)} 
                    alt="User Avatar"
                    onError={(e) => {
                        e.currentTarget.src = "https://cdn-icons-png.flaticon.com/512/1077/1077114.png";
                    }}
                  />
                  <div className="input-wrapper">
                    <div className="rating-select-mini">
                      <span className="label">Chấm điểm:</span>
                      <div className="stars">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span 
                            key={star} 
                            className={star <= (hoverRating || newRating) ? "star filled" : "star"}
                            onClick={() => setNewRating(star)}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                      {newRating > 0 && <span className="rating-text">({newRating}/5)</span>}
                    </div>
                    
                    <textarea 
                      className="comment-textarea"
                      placeholder={user ? "Viết cảm nhận của bạn..." : "Đăng nhập để viết đánh giá..."}
                      value={newCommentContent}
                      onChange={(e) => setNewCommentContent(e.target.value)}
                      rows={3}
                    />
                  </div>
                </div>
                
                <div className="comment-submit-action">
                  <button className="submit-btn" onClick={handleSubmitComment}>
                      {user ? "Gửi đánh giá" : "Đăng nhập để gửi"}
                  </button>
                </div>
              </div>

              {/* Danh sách comment */}
              <div className="comments-list">
                {comments.map((comment) => (
                  <div key={comment.id} className="comment-item">
                    <div className="comment-avatar">
                      <img src={comment.avatar} alt={comment.username} />
                    </div>
                    <div className="comment-content-block">
                      <div className="comment-header">
                        <span className="username">{comment.username}</span>
                        <div className="stars-mini">
                           {[1, 2, 3, 4, 5].map(s => (
                             <span key={s} className={s <= comment.rating ? "s-filled" : "s-empty"}>★</span>
                           ))}
                        </div>
                        <span className="date">• {comment.date}</span>
                      </div>
                      <p className="comment-text">{comment.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CỘT PHẢI: BẢNG ĐIỂM */}
            <div className="rating-summary-panel">
              <h4 className="summary-title">Tổng quan đánh giá</h4>
              
              <div className="overall-score-box">
                <div className="big-score">4.8</div>
                <div className="stars-overall">★★★★★</div>
                <div className="total-reviews">({comments.length + 120} đánh giá)</div>
              </div>

              <div className="rating-breakdown">
                <div className="breakdown-item">
                  <div className="label-row">
                    <span>Sự chuyên nghiệp</span>
                    <span className="percent">92%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="fill" style={{ width: "92%", background: "linear-gradient(90deg, #4facfe 0%, #00f2fe 100%)" }}></div>
                  </div>
                </div>

                <div className="breakdown-item">
                  <div className="label-row">
                    <span>Trải nghiệm sự kiện</span>
                    <span className="percent">85%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="fill" style={{ width: "85%", background: "linear-gradient(90deg, #43e97b 0%, #38f9d7 100%)" }}></div>
                  </div>
                </div>

                <div className="breakdown-item">
                  <div className="label-row">
                    <span>Âm thanh / Ánh sáng</span>
                    <span className="percent">78%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="fill" style={{ width: "78%", background: "linear-gradient(90deg, #fa709a 0%, #fee140 100%)" }}></div>
                  </div>
                </div>

                <div className="breakdown-item">
                  <div className="label-row">
                    <span>Quy trình Check-in</span>
                    <span className="percent">65%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="fill" style={{ width: "65%", background: "linear-gradient(90deg, #f77062 0%, #fe5196 100%)" }}></div>
                  </div>
                </div>
              </div>
            </div>

          </div>
          
        </div>
      </section>
    </div>
  );
};

export default EventDetailsPage;