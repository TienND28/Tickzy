import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Ticket as TicketIcon, Calendar, Clock, MapPin, X, Eye, XCircle, CheckCircle2, Loader2, Star } from "lucide-react";
import { FiMoon, FiSun } from "react-icons/fi";
import "./MyTicketsPage.scss";

// Type assertion for React 19 compatibility
const IconMoon = FiMoon as React.ComponentType<{ className?: string }>;
const IconSun = FiSun as React.ComponentType<{ className?: string }>;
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
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [timeFilter, setTimeFilter] = useState<string>("upcoming");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [ticketToCancel, setTicketToCancel] = useState<Ticket | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);

  // Check for dark mode and sync with document
  useEffect(() => {
    const checkDarkMode = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      const isDark = theme === 'dark';
      setIsDarkMode(isDark);
    };

    // Check initial theme
    checkDarkMode();

    // Listen for theme changes from other components
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    return () => observer.disconnect();
  }, []);

  // Initialize tickets state
  useEffect(() => {
    // Mock data cho vé đang xử lý
    const initialTickets: Ticket[] = [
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
        endDate: "2025-03-15", // Đã kết thúc
        hasReviewed: false, // Chưa đánh giá
        eventId: "EVT123", // ID sự kiện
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
        endDate: "2025-02-22", // Đã kết thúc
        hasReviewed: true, // Đã đánh giá
        eventId: "EVT456", // ID sự kiện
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
        endDate: "2025-04-05", // Chưa kết thúc
        hasReviewed: false,
        eventId: "EVT789", // ID sự kiện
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
        endDate: "2025-12-20", // Sắp diễn ra - chưa kết thúc (ngày xa trong tương lai)
        hasReviewed: false, // Chưa thể đánh giá vì chưa kết thúc
        eventId: "EVT999", // ID sự kiện
      },
    ];
    setTickets(initialTickets);
  }, []);

  const handleViewDetails = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setShowDetailsModal(true);
  };

  const handleCloseDetailsModal = () => {
    setShowDetailsModal(false);
    setSelectedTicket(null);
  };

  const handleCancelClick = (ticket: Ticket) => {
    setTicketToCancel(ticket);
    setShowCancelConfirm(true);
  };

  const handleConfirmCancel = () => {
    if (ticketToCancel) {
      // Update ticket status to cancelled
      setTickets(prevTickets =>
        prevTickets.map(ticket =>
          ticket.id === ticketToCancel.id
            ? { ...ticket, status: "cancelled" as const }
            : ticket
        )
      );
      setShowCancelConfirm(false);
      setTicketToCancel(null);
    }
  };

  const handleCloseCancelConfirm = () => {
    setShowCancelConfirm(false);
    setTicketToCancel(null);
  };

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
    { id: "processing", label: "Đang xử lý" },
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

  // Filter tickets based on status and time
  const filteredTickets = tickets.filter((ticket) => {
    // Filter by status
    const statusMatch = statusFilter === "all" || ticket.status === statusFilter;
    if (!statusMatch) return false;

    // Filter by time (only apply when statusFilter is "all" or "success")
    // Note: timeFilter chỉ hiển thị khi statusFilter là "all" hoặc "success"
    if (statusFilter === "all" || statusFilter === "success") {
      const eventEnded = isEventEnded(ticket.endDate);
      if (timeFilter === "upcoming" && eventEnded) return false;
      if (timeFilter === "finished" && !eventEnded) return false;
    }
    // Nếu statusFilter là "processing" hoặc "cancelled", không áp dụng timeFilter
    // (timeFilter chỉ hiển thị khi statusFilter là "all" hoặc "success")

    return true;
  });

  const hasTickets = filteredTickets.length > 0;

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

        {/* RIGHT SIDE: Action Buttons */}
        <div className="header-actions">
          <button 
            type="button" 
            className="header-action-btn"
            title={isDarkMode ? "Chế độ sáng" : "Chế độ tối"}
            onClick={() => {
              setIsDarkMode(!isDarkMode);
              document.documentElement.setAttribute('data-theme', !isDarkMode ? 'dark' : 'light');
            }}
          >
            {isDarkMode ? (
              <IconSun className="action-icon" />
            ) : (
              <IconMoon className="action-icon" />
            )}
          </button>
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

      {/* Time Filters - Only show for "Tất cả" and "Thành công" */}
      {(statusFilter === "all" || statusFilter === "success") && (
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

      {/* Tickets List */}
      {hasTickets && (
        <div className="tickets-list">
          {filteredTickets.map((ticket) => {
            const statusInfo = getStatusInfo(ticket.status);
            const StatusIcon = statusInfo.icon;
            return (
            <div key={ticket.id} className="ticket-card">
              <div className="ticket-card-header">
                <div className={`ticket-status ${statusInfo.badgeClass}`}>
                  <StatusIcon size={16} className="status-icon" />
                  <span className="status-text">{statusInfo.label}</span>
                </div>
                <div className="ticket-id">Mã vé: {ticket.id}</div>
              </div>

              <div className="ticket-card-body">
                {/* Movie Ticket Design - All info on ticket */}
                <div className="ticket-visual">
                  <div className="ticket-left">
                    <div className="ticket-perforation">
                      <div className="perforation-dots"></div>
                    </div>
                    <div className="ticket-content">
                      <div className="ticket-logo">
                        <IconTicket size={20} className="logo-icon" />
                        <span className="logo-brand">Tickzy</span>
                      </div>
                      <h3 className="event-name-small">{ticket.eventName}</h3>
                      <div className="ticket-details-grid">
                        <div className="ticket-detail-item">
                          <div className="detail-label-wrapper">
                            <Calendar size={14} className="detail-icon" />
                            <span className="detail-label">Ngày</span>
                          </div>
                          <span className="detail-value">{ticket.eventDate}</span>
                        </div>
                        <div className="ticket-detail-item">
                          <div className="detail-label-wrapper">
                            <Clock size={14} className="detail-icon" />
                            <span className="detail-label">Giờ</span>
                          </div>
                          <span className="detail-value">{ticket.eventTime}</span>
                        </div>
                        <div className="ticket-detail-item full-width">
                          <div className="detail-label-wrapper">
                            <MapPin size={14} className="detail-icon" />
                            <span className="detail-label">Địa điểm</span>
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
                  <div className="ticket-right">
                    <div className="ticket-stub">
                      <div className="ticket-qr">
                        <svg width="120" height="120" viewBox="0 0 100 100" fill="none">
                          <rect width="100" height="100" fill="#f3f4f6" rx="6"/>
                          {/* QR Code pattern */}
                          <rect x="10" y="10" width="10" height="10" fill="#667eea"/>
                          <rect x="25" y="10" width="5" height="5" fill="#764ba2"/>
                          <rect x="35" y="10" width="10" height="10" fill="#667eea"/>
                          <rect x="10" y="25" width="5" height="5" fill="#764ba2"/>
                          <rect x="20" y="25" width="10" height="10" fill="#667eea"/>
                          <rect x="35" y="25" width="5" height="5" fill="#764ba2"/>
                          <rect x="10" y="35" width="10" height="10" fill="#667eea"/>
                          <rect x="25" y="35" width="5" height="5" fill="#764ba2"/>
                          <rect x="35" y="35" width="10" height="10" fill="#667eea"/>
                          <rect x="50" y="10" width="5" height="5" fill="#667eea"/>
                          <rect x="60" y="10" width="10" height="10" fill="#764ba2"/>
                          <rect x="75" y="10" width="5" height="5" fill="#667eea"/>
                          <rect x="50" y="25" width="10" height="10" fill="#764ba2"/>
                          <rect x="65" y="25" width="5" height="5" fill="#667eea"/>
                          <rect x="75" y="25" width="5" height="5" fill="#764ba2"/>
                          <rect x="50" y="35" width="5" height="5" fill="#667eea"/>
                          <rect x="60" y="35" width="10" height="10" fill="#764ba2"/>
                          <rect x="75" y="35" width="5" height="5" fill="#667eea"/>
                          <rect x="10" y="50" width="5" height="5" fill="#667eea"/>
                          <rect x="20" y="50" width="10" height="10" fill="#764ba2"/>
                          <rect x="35" y="50" width="5" height="5" fill="#667eea"/>
                          <rect x="10" y="65" width="10" height="10" fill="#764ba2"/>
                          <rect x="25" y="65" width="5" height="5" fill="#667eea"/>
                          <rect x="35" y="65" width="10" height="10" fill="#764ba2"/>
                          <rect x="10" y="75" width="5" height="5" fill="#667eea"/>
                          <rect x="20" y="75" width="10" height="10" fill="#764ba2"/>
                          <rect x="35" y="75" width="5" height="5" fill="#667eea"/>
                          <rect x="50" y="50" width="10" height="10" fill="#764ba2"/>
                          <rect x="65" y="50" width="5" height="5" fill="#667eea"/>
                          <rect x="75" y="50" width="5" height="5" fill="#764ba2"/>
                          <rect x="50" y="65" width="5" height="5" fill="#667eea"/>
                          <rect x="60" y="65" width="10" height="10" fill="#764ba2"/>
                          <rect x="75" y="65" width="5" height="5" fill="#667eea"/>
                          <rect x="50" y="75" width="10" height="10" fill="#764ba2"/>
                          <rect x="65" y="75" width="5" height="5" fill="#667eea"/>
                          <rect x="75" y="75" width="5" height="5" fill="#667eea"/>
                        </svg>
                      </div>
                      <div className="ticket-number">{ticket.id}</div>
                      <div className="qr-label">QR CODE</div>
                      <div className="scan-hint">Scan me</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="ticket-card-footer">
                {/* Show cancel button if:
                    - Status is "processing" (Đang xử lý) - LUÔN có thể hủy đơn
                    - Status is "success" (Thành công) - chỉ có thể hủy khi sự kiện CHƯA kết thúc
                    - Status is NOT "cancelled"
                */}
                {ticket.status !== "cancelled" && 
                 (ticket.status === "processing" || !isEventEnded(ticket.endDate)) && (
                  <button 
                    className="ticket-action-btn cancel"
                    onClick={() => handleCancelClick(ticket)}
                  >
                    <XCircle size={16} />
                    Hủy đơn
                  </button>
                )}
                {/* Show review button only if:
                    - Status is success
                    - Event has ended (sau khi sự kiện kết thúc mới được đánh giá)
                    - Not reviewed yet
                    - Has eventId
                */}
                {ticket.status === "success" && 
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
                <button 
                  className="ticket-action-btn view"
                  onClick={() => handleViewDetails(ticket)}
                >
                  <Eye size={16} />
                  Xem chi tiết
                </button>
              </div>
            </div>
          );
          })}
        </div>
      )}

      {/* Empty State */}
      {!hasTickets && (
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
              {/* Gradient definitions */}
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

            {/* Background circle with sunset gradient */}
            <circle cx="150" cy="150" r="150" fill="url(#sunsetGradient)" />
            
            {/* Sun */}
            <circle cx="150" cy="210" r="50" fill="url(#sunGradient)" filter="url(#glow)" opacity="0.9" />
            
            {/* Sun reflection in water */}
            <ellipse cx="150" cy="240" rx="50" ry="18" fill="#FFA500" opacity="0.5" />
            
            {/* Floating ticket icon */}
            <g transform="translate(150, 120)">
              {/* Main ticket */}
              <rect x="-35" y="-20" width="70" height="40" rx="6" fill="#FFFFFF" opacity="0.95" />
              <rect x="-35" y="-20" width="70" height="40" rx="6" fill="none" stroke="#667eea" strokeWidth="2" />
              
              {/* Perforated line */}
              <line x1="0" y1="-20" x2="0" y2="20" stroke="#667eea" strokeWidth="2" strokeDasharray="4 4" />
              
              {/* Ticket details */}
              <circle cx="-20" cy="0" r="6" fill="#667eea" />
              <rect x="-10" y="-8" width="25" height="3" rx="1.5" fill="#764ba2" />
              <rect x="-10" y="-2" width="20" height="2" rx="1" fill="#c4b5fd" />
              <rect x="-10" y="2" width="15" height="2" rx="1" fill="#c4b5fd" />
              
              {/* QR code placeholder */}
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
            
            {/* Decorative elements - floating particles */}
            <circle cx="80" cy="100" r="4" fill="#FFFFFF" opacity="0.6" />
            <circle cx="220" cy="90" r="3" fill="#FFFFFF" opacity="0.5" />
            <circle cx="90" cy="250" r="5" fill="#FFFFFF" opacity="0.4" />
            <circle cx="210" cy="260" r="3.5" fill="#FFFFFF" opacity="0.5" />
            <circle cx="260" cy="150" r="4" fill="#FFFFFF" opacity="0.45" />
            
            {/* Water waves */}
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

      {/* Ticket Details Modal */}
      {showDetailsModal && selectedTicket && (
        <div className="modal-overlay" onClick={handleCloseDetailsModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Chi tiết vé</h2>
              <button className="modal-close-btn" onClick={handleCloseDetailsModal}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-section">
                <h3 className="detail-section-title">Thông tin sự kiện</h3>
                <div className="detail-info-grid">
                  <div className="detail-info-item">
                    <span className="detail-info-label">
                      <Calendar size={16} className="info-icon" />
                      Tên sự kiện:
                    </span>
                    <span className="detail-info-value">{selectedTicket.eventName}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">
                      <Calendar size={16} className="info-icon" />
                      Ngày:
                    </span>
                    <span className="detail-info-value">{selectedTicket.eventDate}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">
                      <Clock size={16} className="info-icon" />
                      Giờ:
                    </span>
                    <span className="detail-info-value">{selectedTicket.eventTime}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">
                      <MapPin size={16} className="info-icon" />
                      Địa điểm:
                    </span>
                    <span className="detail-info-value">{selectedTicket.location}</span>
                  </div>
                </div>
              </div>
              <div className="detail-section">
                <h3 className="detail-section-title">Thông tin vé</h3>
                <div className="detail-info-grid">
                  <div className="detail-info-item">
                    <span className="detail-info-label">Mã vé:</span>
                    <span className="detail-info-value ticket-code">{selectedTicket.id}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">Loại vé:</span>
                    <span className="detail-info-value ticket-type-tag">{selectedTicket.ticketType}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">Số lượng:</span>
                    <span className="detail-info-value">{selectedTicket.quantity} vé</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">Tổng tiền:</span>
                    <span className="detail-info-value price-highlight">
                      {selectedTicket.totalPrice.toLocaleString("vi-VN")} đ
                    </span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">Ngày đặt:</span>
                    <span className="detail-info-value">{selectedTicket.orderDate}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">Trạng thái:</span>
                    <span className={`detail-info-value ${getStatusInfo(selectedTicket.status).badgeClass}`}>
                      {getStatusInfo(selectedTicket.status).label}
                    </span>
                  </div>
                </div>
              </div>
              <div className="detail-section qr-section">
                <h3 className="detail-section-title">Mã QR</h3>
                <div className="qr-display">
                  <div className="ticket-qr-large">
                    <svg width="200" height="200" viewBox="0 0 100 100" fill="none">
                      <rect width="100" height="100" fill="#f3f4f6" rx="8"/>
                      {/* QR Code pattern */}
                      <rect x="10" y="10" width="10" height="10" fill="#667eea"/>
                      <rect x="25" y="10" width="5" height="5" fill="#764ba2"/>
                      <rect x="35" y="10" width="10" height="10" fill="#667eea"/>
                      <rect x="10" y="25" width="5" height="5" fill="#764ba2"/>
                      <rect x="20" y="25" width="10" height="10" fill="#667eea"/>
                      <rect x="35" y="25" width="5" height="5" fill="#764ba2"/>
                      <rect x="10" y="35" width="10" height="10" fill="#667eea"/>
                      <rect x="25" y="35" width="5" height="5" fill="#764ba2"/>
                      <rect x="35" y="35" width="10" height="10" fill="#667eea"/>
                      <rect x="50" y="10" width="5" height="5" fill="#667eea"/>
                      <rect x="60" y="10" width="10" height="10" fill="#764ba2"/>
                      <rect x="75" y="10" width="5" height="5" fill="#667eea"/>
                      <rect x="50" y="25" width="10" height="10" fill="#764ba2"/>
                      <rect x="65" y="25" width="5" height="5" fill="#667eea"/>
                      <rect x="75" y="25" width="5" height="5" fill="#764ba2"/>
                      <rect x="50" y="35" width="5" height="5" fill="#667eea"/>
                      <rect x="60" y="35" width="10" height="10" fill="#764ba2"/>
                      <rect x="75" y="35" width="5" height="5" fill="#667eea"/>
                      <rect x="10" y="50" width="5" height="5" fill="#667eea"/>
                      <rect x="20" y="50" width="10" height="10" fill="#764ba2"/>
                      <rect x="35" y="50" width="5" height="5" fill="#667eea"/>
                      <rect x="10" y="65" width="10" height="10" fill="#764ba2"/>
                      <rect x="25" y="65" width="5" height="5" fill="#667eea"/>
                      <rect x="35" y="65" width="10" height="10" fill="#764ba2"/>
                      <rect x="10" y="75" width="5" height="5" fill="#667eea"/>
                      <rect x="20" y="75" width="10" height="10" fill="#764ba2"/>
                      <rect x="35" y="75" width="5" height="5" fill="#667eea"/>
                      <rect x="50" y="50" width="10" height="10" fill="#764ba2"/>
                      <rect x="65" y="50" width="5" height="5" fill="#667eea"/>
                      <rect x="75" y="50" width="5" height="5" fill="#764ba2"/>
                      <rect x="50" y="65" width="5" height="5" fill="#667eea"/>
                      <rect x="60" y="65" width="10" height="10" fill="#764ba2"/>
                      <rect x="75" y="65" width="5" height="5" fill="#667eea"/>
                      <rect x="50" y="75" width="10" height="10" fill="#764ba2"/>
                      <rect x="65" y="75" width="5" height="5" fill="#667eea"/>
                      <rect x="75" y="75" width="5" height="5" fill="#667eea"/>
                    </svg>
                  </div>
                  <div className="qr-info">
                    <div className="qr-code-label">Mã vé: {selectedTicket.id}</div>
                    <div className="qr-hint">Quét mã QR để vào sự kiện</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelConfirm && ticketToCancel && (
        <div className="modal-overlay" onClick={handleCloseCancelConfirm}>
          <div className="modal-content cancel-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Xác nhận hủy đơn</h2>
              <button className="modal-close-btn" onClick={handleCloseCancelConfirm}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <div className="cancel-warning">
                <XCircle size={48} className="warning-icon" />
                <p className="warning-text">
                  Bạn có chắc chắn muốn hủy đơn vé <strong>{ticketToCancel.id}</strong> cho sự kiện <strong>{ticketToCancel.eventName}</strong>?
                </p>
                <p className="warning-subtext">
                  Hành động này không thể hoàn tác. Số tiền sẽ được hoàn lại trong vòng 3-5 ngày làm việc.
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="modal-btn secondary" onClick={handleCloseCancelConfirm}>
                Không, giữ lại
              </button>
              <button className="modal-btn danger" onClick={handleConfirmCancel}>
                <XCircle size={18} />
                Có, hủy đơn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyTicketsPage;

