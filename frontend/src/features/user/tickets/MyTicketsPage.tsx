import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Ticket as TicketIcon, Calendar, Clock, MapPin, CheckCircle2, Loader2, Star, Eye, XCircle } from "lucide-react";
import { TicketDetailModals } from "./TicketDetailPage";
import orderService, { BackendTicket } from "../../../services/orderService";
import "./MyTicketsPage.scss";

// Try to import QRCode from react-qrcode-logo
let QRCode: any = null;
try {
  QRCode = require("react-qrcode-logo").QRCode;
} catch (e) {
  console.warn("react-qrcode-logo not installed. Please run: npm install react-qrcode-logo");
}

// Type assertion for React 19 compatibility
const IconTicket = TicketIcon as React.ComponentType<{ className?: string; size?: number }>;

interface Ticket {
  id: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  location: string;
  quantity: number;
  totalPrice: number;
  status: "processing" | "success" | "cancelled";
  orderDate: string;
  ticketType: string;
  endDate?: string; // Ngày kết thúc sự kiện
  hasReviewed?: boolean; // Đã đánh giá chưa
  eventId?: string; // ID của sự kiện để điều hướng đến trang đánh giá
}

const MyTicketsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [timeFilter, setTimeFilter] = useState<string>("upcoming");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [ticketToCancel, setTicketToCancel] = useState<Ticket | null>(null);
  const [isLoadingTickets, setIsLoadingTickets] = useState<boolean>(true);
  const [ticketError, setTicketError] = useState<string | null>(null);

  // Nhận filter từ navigation state
  useEffect(() => {
    if (location.state?.filter) {
      const newFilter = location.state.filter === "processing" ? "all" : location.state.filter;
      setStatusFilter(newFilter);
    }
  }, [location.state]);

  // Lấy vé từ localStorage hoặc dùng mock data
  const getTicketsFromStorage = (): Ticket[] => {
    const ticketsStr = localStorage.getItem("user_tickets");
    if (ticketsStr) {
      try {
        const tickets = JSON.parse(ticketsStr);
        return tickets;
      } catch (e) {
        console.error("Error parsing tickets from localStorage:", e);
        return [];
      }
    }
    return [];
  };

  // Mock data mặc định
  const defaultMockTickets: Ticket[] = [
    {
      id: "TK001",
      eventName: "Lễ hội âm nhạc Hà Nội 2025",
      eventDate: "15/03/2025",
      eventTime: "19:00",
      location: "Nhà hát lớn Hà Nội",
      quantity: 2,
      totalPrice: 800000,
      status: "success",
      orderDate: "10/02/2025",
      ticketType: "VIP",
      endDate: "2025-03-15",
      hasReviewed: false,
      eventId: "EVT123",
    },
    {
      id: "TK002",
      eventName: "Workshop Marketing Digital",
      eventDate: "22/02/2025",
      eventTime: "14:00",
      location: "Trung tâm Hội nghị Quốc gia",
      quantity: 1,
      totalPrice: 500000,
      status: "success",
      orderDate: "12/02/2025",
      ticketType: "Standard",
      endDate: "2025-02-22",
      hasReviewed: true,
      eventId: "EVT456",
    },
    {
      id: "TK003",
      eventName: "Cuộc thi Startup Innovation",
      eventDate: "05/04/2025",
      eventTime: "09:00",
      location: "Khu công nghệ cao Hòa Lạc",
      quantity: 3,
      totalPrice: 1200000,
      status: "processing",
      orderDate: "15/02/2025",
      ticketType: "Premium",
      endDate: "2025-04-05", 
      hasReviewed: false,
      eventId: "EVT789", 
    },
    {
      id: "TK004",
      eventName: "Concert Pop Music Festival 2025",
      eventDate: "20/12/2025",
      eventTime: "18:00",
      location: "Sân vận động Quốc gia Mỹ Đình",
      quantity: 2,
      totalPrice: 1500000,
      status: "success",
      orderDate: "01/03/2025",
      ticketType: "VIP",
      endDate: "2025-12-20", 
      hasReviewed: false, 
      eventId: "EVT999", 
    },
    {
      id: "TK005",
      eventName: "Tech Conference 2025",
      eventDate: "25/06/2025",
      eventTime: "09:00",
      location: "Trung tâm Hội nghị Quốc tế",
      quantity: 1,
      totalPrice: 2000000,
      status: "success",
      orderDate: "15/03/2025",
      ticketType: "Premium",
      endDate: "2025-06-25", 
      hasReviewed: false,
      eventId: "EVT888", 
    },
  ];

  // Map backend ticket format to frontend ticket format
  const mapBackendTicketToFrontend = (backendTicket: BackendTicket): Ticket => {
    const event = backendTicket.event;
    const startTime = event.startTime ? new Date(event.startTime) : null;
    const endTime = event.endTime ? new Date(event.endTime) : null;
    
    // Format date
    const eventDate = startTime 
      ? startTime.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })
      : "Chưa có thông tin";
    
    // Format time
    const eventTime = startTime 
      ? startTime.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
      : "00:00";
    
    // Format location
    let location = "Chưa có địa điểm";
    if (event.customVenue) {
      const { street, ward, district, province } = event.customVenue;
      const parts = [street, ward, district, province].filter(Boolean);
      if (parts.length > 0) {
        location = parts.join(", ");
      }
    } else if (event.venue && typeof event.venue === "object" && event.venue.name) {
      location = event.venue.name;
    } else if (typeof event.venue === "string") {
      location = event.venue;
    }
    
    // Map status: backend "valid" | "expired" | "used" → frontend "success" (vì đã thanh toán thành công)
    const frontendStatus: "processing" | "success" | "cancelled" = "success";
    
    // Format order date
    const orderDate = backendTicket.purchasedAt 
      ? new Date(backendTicket.purchasedAt).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })
      : new Date().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
    
    // Format endDate for filter
    const endDate = endTime ? endTime.toISOString().split("T")[0] : undefined;
    
    return {
      id: backendTicket.ticketCode || backendTicket.ticketId,
      eventName: event.name || "Sự kiện",
      eventDate,
      eventTime,
      location,
      quantity: backendTicket.quantity,
      totalPrice: backendTicket.totalAmount,
      status: frontendStatus,
      orderDate,
      ticketType: backendTicket.ticketTypeName,
      endDate,
      hasReviewed: false, // TODO: Check from feedback API if needed
      eventId: event.id,
    };
  };

  // Load tickets from backend API
  useEffect(() => {
    const loadTicketsFromAPI = async () => {
      setIsLoadingTickets(true);
      setTicketError(null);
      
      try {
        const backendTickets = await orderService.getMyTickets();
        
        if (backendTickets && backendTickets.length > 0) {
          // Group tickets by orderId (vì mỗi order có thể có nhiều tickets nếu quantity > 1)
          // Nhưng backend đã tách ra từng ticket rồi, nên ta chỉ cần map
          const mappedTickets = backendTickets.map(mapBackendTicketToFrontend);
          
          // Remove duplicates (nếu có cùng ticketCode)
          const uniqueTickets = Array.from(
            new Map(mappedTickets.map(t => [t.id, t])).values()
          );
          
          setTickets(uniqueTickets);
        } else {
          // Nếu không có vé từ API, fallback về localStorage hoặc mock data
          const storageTickets = getTicketsFromStorage();
          if (storageTickets.length > 0) {
            setTickets(storageTickets);
          } else {
            setTickets([]);
          }
        }
      } catch (error: any) {
        console.error("[MyTicketsPage] Failed to load tickets from API:", error);
        setTicketError(error.message || "Không thể tải danh sách vé");
        
        // Fallback về localStorage nếu API fail
        const storageTickets = getTicketsFromStorage();
        if (storageTickets.length > 0) {
          setTickets(storageTickets);
        } else {
          setTickets([]);
        }
      } finally {
        setIsLoadingTickets(false);
      }
    };
    
    loadTicketsFromAPI();
  }, []);


  const getStatusInfo = (status: string) => {
    switch (status) {
      case "processing":
        return {
          label: "Đang xử lý",
          dotClass: "processing",
          badgeClass: "status-badge-processing",
          icon: Loader2
        };
      case "success":
        return {
          label: "Đã xác nhận",
          dotClass: "success",
          badgeClass: "status-badge-success",
          icon: CheckCircle2
        };
      case "cancelled":
        return {
          label: "Đã hủy",
          dotClass: "cancelled",
          badgeClass: "status-badge-cancelled",
          icon: XCircle
        };
      default:
        return {
          label: "Đang xử lý",
          dotClass: "processing",
          badgeClass: "status-badge-processing",
          icon: Loader2
        };
    }
  };

  const statusFilters = [
    { id: "all", label: "Tất cả" },
    { id: "success", label: "Thành công" },
    { id: "cancelled", label: "Đã hủy" },
  ];

  const timeFilters = [
    { id: "upcoming", label: "Sắp diễn ra" },
    { id: "finished", label: "Đã kết thúc" },
  ];

  const handleBuyTickets = () => {
    navigate("/events");
  };

  // Check if event has ended
  const isEventEnded = (endDate?: string): boolean => {
    if (!endDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const eventEndDate = new Date(endDate);
    eventEndDate.setHours(0, 0, 0, 0);
    return eventEndDate < today;
  };

  // Handle review click
  const handleReviewClick = (eventId: string) => {
    navigate(`/dashboard/review/${eventId}`);
  };

  // Handle detail click
  const handleDetailClick = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setShowDetailModal(true);
  };

  // Handle close detail modal
  const handleCloseDetailModal = () => {
    setShowDetailModal(false);
    setSelectedTicket(null);
  };

  // Handle cancel click
  const handleCancelClick = (ticket: Ticket) => {
    setTicketToCancel(ticket);
    setShowCancelModal(true);
  };

  // Handle close cancel modal
  const handleCloseCancelModal = () => {
    setShowCancelModal(false);
    setTicketToCancel(null);
  };

  // Handle confirm cancel
  const handleConfirmCancel = () => {
    if (ticketToCancel) {
      setTickets(prevTickets =>
        prevTickets.map(ticket =>
          ticket.id === ticketToCancel.id
            ? { ...ticket, status: "cancelled" as const }
            : ticket
        )
      );
      
      const updatedTickets = tickets.map(ticket =>
        ticket.id === ticketToCancel.id
          ? { ...ticket, status: "cancelled" as const }
          : ticket
      );
      localStorage.setItem("user_tickets", JSON.stringify(updatedTickets));
      
      setShowCancelModal(false);
      setTicketToCancel(null);
    }
  };


  // Filter tickets based on status and time
  const filteredTickets = tickets.filter((ticket) => {
    let statusMatch = false;

    if (statusFilter === "all") {
        statusMatch = ticket.status !== "cancelled";
    } else if (statusFilter === "success") {
        statusMatch = ticket.status === "success" || ticket.status === "cancelled";
    } else {
        statusMatch = ticket.status === statusFilter;
    }

    if (!statusMatch) return false;

    // [CẬP NHẬT LOGIC]: Chỉ áp dụng filter thời gian khi ở tab "Thành công"
    // Tab "Tất cả" sẽ hiển thị hết (gộp chung)
    if (statusFilter === "success") {
      const eventEnded = isEventEnded(ticket.endDate);
      if (timeFilter === "upcoming" && eventEnded) return false;
      if (timeFilter === "finished" && !eventEnded) return false;
      
      if (timeFilter === "finished" && ticket.status === "processing") return false;
    }

    return true;
  });

  // [LOGIC MỚI]: Sắp xếp vé
  // Nếu đang ở tab "Tất cả": Vé sắp diễn ra (endDate >= now) lên đầu, Vé đã kết thúc xuống cuối
  const sortedTickets = [...filteredTickets].sort((a, b) => {
    if (statusFilter === 'all') {
        const endedA = isEventEnded(a.endDate);
        const endedB = isEventEnded(b.endDate);
        
        // Nếu cùng trạng thái (cùng sắp diễn ra hoặc cùng đã qua) -> giữ nguyên thứ tự hoặc sort theo ngày (tùy chọn)
        if (endedA === endedB) return 0;
        
        // Nếu A chưa qua, B đã qua -> A lên trước (-1)
        // Nếu A đã qua, B chưa qua -> B lên trước (1)
        return endedA ? 1 : -1;
    }
    return 0; // Các tab khác giữ nguyên thứ tự mặc định
  });

  const hasTickets = sortedTickets.length > 0;

  return (
    <div className="my-tickets-page">
      {/* Tickets Header Bar */}
      <div className="tickets-header-bar">
        {/* LEFT SIDE: Icon + Title + Subtitle */}
        <div className="header-left">
          <div className="header-icon-wrapper">
            <IconTicket className="header-icon" size={24} />
          </div>
          <div className="header-text">
            <h1 className="page-title">Vé của tôi</h1>
            <p className="page-description">
              Quản lý và xem thông tin các vé sự kiện của bạn
            </p>
          </div>
        </div>
      </div>

      {/* Status Filters */}
      <div className="status-filters">
        {statusFilters.map((filter) => (
          <button
            key={filter.id}
            className={`status-filter-btn ${statusFilter === filter.id ? "active" : ""}`}
            onClick={() => setStatusFilter(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Time Filters - [CẬP NHẬT] Chỉ hiện khi statusFilter là "success" */}
      {statusFilter === "success" && (
        <div className="time-filters">
          {timeFilters.map((filter) => (
            <button
              key={filter.id}
              className={`time-filter-btn ${timeFilter === filter.id ? "active" : ""}`}
              onClick={() => setTimeFilter(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      )}

      {/* Loading State */}
      {isLoadingTickets && (
        <div className="loading-state">
          <Loader2 className="loading-spinner" size={48} />
          <p>Đang tải danh sách vé...</p>
        </div>
      )}

      {/* Error State */}
      {!isLoadingTickets && ticketError && (
        <div className="error-state">
          <p className="error-message">⚠️ {ticketError}</p>
          <p className="error-hint">Đang sử dụng dữ liệu từ bộ nhớ cục bộ (nếu có).</p>
        </div>
      )}

      {/* Tickets List - Sử dụng sortedTickets để render */}
      {!isLoadingTickets && hasTickets && (
        <div className="tickets-list">
          {sortedTickets.map((ticket) => {
            const displayStatus = (statusFilter === "success" && ticket.status === "cancelled") 
                ? "success" 
                : ticket.status;

            const statusInfo = getStatusInfo(displayStatus);
            const StatusIcon = statusInfo.icon;
            
            return (
            <div key={ticket.id} className="ticket-item">
              <div className="ticket-visual">
                  <div className={`ticket-status ${statusInfo.badgeClass}`}>
                    <StatusIcon size={16} className="status-icon" />
                    <span className="status-text">{statusInfo.label}</span>
                  </div>
                  <div className="ticket-main-left">
                    <div className="ticket-content">
                      <h3 className="event-name-small">{ticket.eventName.toUpperCase()}</h3>
                      <div className="ticket-details-grid">
                        <div className="ticket-detail-item">
                          <div className="detail-icon-wrapper">
                            <Calendar size={16} className="detail-icon" />
                          </div>
                          <span className="detail-value">{ticket.eventDate}</span>
                        </div>
                        <div className="ticket-detail-item">
                          <div className="detail-icon-wrapper">
                            <Clock size={16} className="detail-icon" />
                          </div>
                          <span className="detail-value">{ticket.eventTime}</span>
                        </div>
                        <div className="ticket-detail-item">
                          <div className="detail-icon-wrapper">
                            <MapPin size={16} className="detail-icon" />
                          </div>
                          <span className="detail-value location">{ticket.location}</span>
                        </div>

                      </div>
                      <div className="ticket-meta-info">
                        <div className="meta-row">
                          <span className="meta-label">Loại vé:</span>
                          <span className="meta-value ticket-type-badge">{ticket.ticketType}</span>
                        </div>
                        <div className="meta-row">
                          <span className="meta-label">Số lượng:</span>
                          <span className="meta-value">{ticket.quantity} vé</span>
                        </div>
                        <div className="meta-row">
                          <span className="meta-label">Tổng tiền:</span>
                          <span className="meta-value price">{ticket.totalPrice.toLocaleString("vi-VN")} đ</span>
                        </div>
                        <div className="meta-row">
                          <span className="meta-label">Ngày đặt:</span>
                          <span className="meta-value">{ticket.orderDate}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="ticket-stub-right">
                    <div className="ticket-perforation">
                      <div className="perforation-dots"></div>
                    </div>
                    <div className="stub-content">
                      <div className="ticket-qr">
                        {QRCode ? (
                          <QRCode
                            value={`${window.location.origin}/verify?ticket=${ticket.id}`}
                            size={200}
                            qrStyle="dots"
                            eyeRadius={10}
                            fgColor="#000000"
                            bgColor="transparent"
                          />
                        ) : (
                          <svg width="250" height="250" viewBox="0 0 100 100" fill="none">
                            <rect x="10" y="10" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="25" y="10" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="35" y="10" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="10" y="25" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="20" y="25" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="35" y="25" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="10" y="35" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="25" y="35" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="35" y="35" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="50" y="10" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="60" y="10" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="75" y="10" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="50" y="25" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="65" y="25" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="75" y="25" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="50" y="35" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="60" y="35" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="75" y="35" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="10" y="50" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="20" y="50" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="35" y="50" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="10" y="65" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="25" y="65" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="35" y="65" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="10" y="75" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="20" y="75" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="35" y="75" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="50" y="50" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="65" y="50" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="75" y="50" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="50" y="65" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="60" y="65" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="75" y="65" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="50" y="75" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="65" y="75" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="75" y="75" width="5" height="5" fill="#1a1a1a"/>
                          </svg>
                        )}
                      </div>
                      <div className="ticket-id-display">
                        ID : {ticket.id}
                      </div>
                    </div>
                  </div>
                </div>

              <div className="ticket-card-footer">
                <button 
                  className="ticket-action-btn detail-btn"
                  onClick={() => handleDetailClick(ticket)}
                >
                  <Eye size={16} />
                  Chi tiết
                </button>
                {displayStatus !== "cancelled" && 
                 (displayStatus === "processing" || !isEventEnded(ticket.endDate)) && (
                  <button 
                    className="ticket-action-btn cancel"
                    onClick={() => handleCancelClick(ticket)}
                  >
                    <XCircle size={16} />
                    Hủy đơn
                  </button>
                )}
                {displayStatus === "success" && 
                 isEventEnded(ticket.endDate) && 
                 !ticket.hasReviewed && 
                 ticket.eventId && (
                  <button 
                    className="ticket-action-btn review-btn"
                    onClick={() => handleReviewClick(ticket.eventId!)}
                  >
                    <Star size={16} />
                    Đánh giá
                  </button>
                )}
              </div>
            </div>
          );
          })}
        </div>
      )}

      {/* Empty State */}
      {sortedTickets.length === 0 && (
        <div className="empty-state">
        <div className="empty-state-illustration">
          <svg
            width="300"
            height="300"
            viewBox="0 0 300 300"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="sunsetGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF6B35" />
                <stop offset="50%" stopColor="#FF8C61" />
                <stop offset="70%" stopColor="#FFB99D" />
                <stop offset="100%" stopColor="#FFE4CC" />
              </linearGradient>
              <linearGradient id="sunGradient" x1="0.5" y1="0" x2="0.5" y2="1">
                <stop offset="0%" stopColor="#FFD700" />
                <stop offset="100%" stopColor="#FFA500" />
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>
            <circle cx="150" cy="150" r="150" fill="url(#sunsetGradient)" />
            <circle cx="150" cy="210" r="50" fill="url(#sunGradient)" filter="url(#glow)" opacity="0.9" />
            <ellipse cx="150" cy="240" rx="50" ry="18" fill="#FFA500" opacity="0.5" />
            <g transform="translate(150, 120)">
              <rect x="-35" y="-20" width="70" height="40" rx="6" fill="#FFFFFF" opacity="0.95" />
              <rect x="-35" y="-20" width="70" height="40" rx="6" fill="none" stroke="#667eea" strokeWidth="2" />
              <line x1="0" y1="-20" x2="0" y2="20" stroke="#667eea" strokeWidth="2" strokeDasharray="4 4" />
              <circle cx="-20" cy="0" r="6" fill="#667eea" />
              <rect x="-10" y="-8" width="25" height="3" rx="1.5" fill="#764ba2" />
              <rect x="-10" y="-2" width="20" height="2" rx="1" fill="#c4b5fd" />
              <rect x="-10" y="2" width="15" height="2" rx="1" fill="#c4b5fd" />
              <rect x="10" y="-8" width="18" height="18" rx="2" fill="#f3f4f6" />
              <rect x="12" y="-6" width="3" height="3" fill="#667eea" />
              <rect x="17" y="-6" width="2" height="2" fill="#764ba2" />
              <rect x="21" y="-6" width="3" height="3" fill="#667eea" />
              <rect x="12" y="-2" width="2" height="2" fill="#764ba2" />
              <rect x="16" y="-2" width="4" height="4" fill="#667eea" />
              <rect x="22" y="-2" width="2" height="2" fill="#764ba2" />
              <rect x="12" y="2" width="3" height="3" fill="#667eea" />
              <rect x="17" y="2" width="2" height="2" fill="#764ba2" />
              <rect x="21" y="2" width="3" height="3" fill="#667eea" />
              <rect x="12" y="6" width="2" height="2" fill="#764ba2" />
              <rect x="16" y="6" width="4" height="4" fill="#667eea" />
              <rect x="22" y="6" width="2" height="2" fill="#764ba2" />
              <rect x="12" y="10" width="3" height="3" fill="#667eea" />
              <rect x="17" y="10" width="2" height="2" fill="#764ba2" />
              <rect x="21" y="10" width="3" height="3" fill="#667eea" />
            </g>
            <circle cx="80" cy="100" r="4" fill="#FFFFFF" opacity="0.6" />
            <circle cx="220" cy="90" r="3" fill="#FFFFFF" opacity="0.5" />
            <circle cx="90" cy="250" r="5" fill="#FFFFFF" opacity="0.4" />
            <circle cx="210" cy="260" r="3.5" fill="#FFFFFF" opacity="0.5" />
            <circle cx="260" cy="150" r="4" fill="#FFFFFF" opacity="0.45" />
            <path d="M0 250 Q75 245 150 250 T300 250 L300 300 L0 300 Z" fill="#FFB99D" opacity="0.3" />
            <path d="M0 260 Q75 255 150 260 T300 260 L300 300 L0 300 Z" fill="#FF8C61" opacity="0.2" />
          </svg>
        </div>
        <p className="empty-state-message">Bạn chưa có vé nào</p>
        <button className="buy-tickets-btn" onClick={handleBuyTickets}>
          Mua vé ngay
        </button>
        </div>
      )}

      {/* Ticket Detail Modals Component */}
      <TicketDetailModals
        showDetailModal={showDetailModal}
        selectedTicket={selectedTicket}
        showCancelModal={showCancelModal}
        ticketToCancel={ticketToCancel}
        onCloseDetailModal={handleCloseDetailModal}
        onCloseCancelModal={handleCloseCancelModal}
        onConfirmCancel={handleConfirmCancel}
        getStatusInfo={getStatusInfo}
      />

    </div>
  );
};

export default MyTicketsPage;