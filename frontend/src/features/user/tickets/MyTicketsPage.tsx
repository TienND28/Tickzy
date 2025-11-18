import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Star, Download, Printer } from "lucide-react";
import "./MyTicketsPage.scss";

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
}

const MyTicketsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [statusFilter, setStatusFilter] = useState<string>("processing");
  const [timeFilter, setTimeFilter] = useState<string>("upcoming");

  // Nhận filter từ navigation state
  useEffect(() => {
    if (location.state?.filter) {
      setStatusFilter(location.state.filter);
    }
  }, [location.state]);

  // Lấy vé từ localStorage hoặc dùng mock data
  const getTicketsFromStorage = (): Ticket[] => {
    const ticketsStr = localStorage.getItem("user_tickets");
    if (ticketsStr) {
      try {
        const tickets = JSON.parse(ticketsStr);
        // Chuyển tất cả vé có status "success" thành "processing" và lưu lại
        const updatedTickets = tickets.map((ticket: Ticket) => ({
          ...ticket,
          status: ticket.status === "success" ? "processing" : ticket.status
        }));
        
        // Kiểm tra xem có vé nào được thay đổi không
        const hasChanges = tickets.some((t: Ticket, i: number) => t.status !== updatedTickets[i].status);
        if (hasChanges) {
          // Lưu lại vé đã được cập nhật
          localStorage.setItem("user_tickets", JSON.stringify(updatedTickets));
        }
        
        return updatedTickets;
      } catch (e) {
        console.error("Error parsing tickets from localStorage:", e);
        return [];
      }
    }
    return [];
  };

  // Mock data mặc định (chỉ dùng khi chưa có vé trong localStorage)
  const defaultMockTickets: Ticket[] = [
    {
      id: "TK001",
      eventName: "Lễ hội âm nhạc Hà Nội 2025",
      eventDate: "15/03/2025",
      eventTime: "19:00",
      location: "Nhà hát lớn Hà Nội",
      quantity: 2,
      totalPrice: 800000,
      status: "processing",
      orderDate: "10/02/2025",
      ticketType: "VIP",
      endDate: "2025-03-15", // Đã kết thúc
      hasReviewed: false, // Chưa đánh giá
    },
    {
      id: "TK002",
      eventName: "Workshop Marketing Digital",
      eventDate: "22/02/2025",
      eventTime: "14:00",
      location: "Trung tâm Hội nghị Quốc gia",
      quantity: 1,
      totalPrice: 500000,
      status: "processing",
      orderDate: "12/02/2025",
      ticketType: "Standard",
      endDate: "2025-02-22", // Đã kết thúc
      hasReviewed: true, // Đã đánh giá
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
    },
  ];

  // State để lưu danh sách vé
  const [allTickets, setAllTickets] = useState<Ticket[]>(() => {
    const storageTickets = getTicketsFromStorage();
    return storageTickets.length > 0 ? storageTickets : defaultMockTickets;
  });

  // Cập nhật danh sách vé khi component mount hoặc khi có thay đổi
  useEffect(() => {
    const updateTickets = () => {
      const storageTickets = getTicketsFromStorage();
      // Luôn ưu tiên vé từ localStorage, nếu không có thì dùng mock data
      setAllTickets(storageTickets.length > 0 ? storageTickets : defaultMockTickets);
    };

    // Kiểm tra lại mỗi giây để cập nhật khi có vé mới
    const interval = setInterval(updateTickets, 1000);
    
    // Lắng nghe sự kiện storage để cập nhật khi có thay đổi từ tab khác
    window.addEventListener("storage", updateTickets);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", updateTickets);
    };
  }, []);

  // Check if event has ended
  const isEventEnded = (endDate?: string): boolean => {
    if (!endDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const eventEnd = new Date(endDate);
    eventEnd.setHours(0, 0, 0, 0);
    return eventEnd < today;
  };

  const handleReviewClick = (ticket: Ticket) => {
    navigate("/dashboard/review");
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

  // Filter tickets based on status
  const filteredTickets = allTickets.filter((ticket) => {
    if (statusFilter === "all") return true;
    return ticket.status === statusFilter;
  });

  // Lấy vé cho bảng (khi ở mục "Đang xử lý") - chỉ lấy vé processing
  const tableTickets = allTickets.filter(t => t.status === "processing");

  const hasTickets = filteredTickets.length > 0;
  const hasTableTickets = tableTickets.length > 0;

  return (
    <div className="my-tickets-page">
      <h1 className="page-title">Vé của tôi</h1>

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

      {/* Tickets Table - Hiển thị bảng khi ở mục "Đang xử lý" */}
      {statusFilter === "processing" && (
        <>
          {hasTableTickets ? (
            <div className="tickets-table-container">
              <table className="tickets-table">
                <thead>
                  <tr>
                    <th>Mã vé</th>
                    <th>Tên sự kiện</th>
                    <th>Loại vé</th>
                    <th>Số lượng</th>
                    <th>Tổng tiền</th>
                    <th>Ngày đặt</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {tableTickets.map((ticket) => (
                    <tr key={ticket.id}>
                      <td className="ticket-id">{ticket.id}</td>
                      <td className="event-name">{ticket.eventName}</td>
                      <td className="ticket-type">{ticket.ticketType}</td>
                      <td className="quantity">{ticket.quantity} vé</td>
                      <td className="total-price">
                        {ticket.totalPrice.toLocaleString("vi-VN")} ₫
                      </td>
                      <td className="order-date">{ticket.orderDate}</td>
                      <td>
                        <span className={`status-badge ${ticket.status}`}>
                          {ticket.status === "success"
                            ? "Thành công"
                            : ticket.status === "processing"
                            ? "Đang xử lý"
                            : "Đã hủy"}
                        </span>
                      </td>
                      <td className="actions">
                        <button className="action-btn download" title="Tải vé">
                          <Download size={16} />
                        </button>
                        <button className="action-btn print" title="In vé">
                          <Printer size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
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
        </>
      )}

      {/* Tickets List - Hiển thị card cho các mục khác */}
      {statusFilter !== "processing" && hasTickets && (
        <div className="tickets-list">
          {filteredTickets.map((ticket) => (
            <div key={ticket.id} className="ticket-card">
              <div className="ticket-card-header">
                <div className="ticket-status">
                  <span className={`status-dot ${ticket.status}`}></span>
                  <span className="status-text">
                    {ticket.status === "success" ? "Thành công" : 
                     ticket.status === "processing" ? "Đang xử lý" : "Đã hủy"}
                  </span>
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
                        <span className="logo-text">🎫</span>
                        <span className="logo-brand">Tickzy</span>
                      </div>
                      <h3 className="event-name-small">{ticket.eventName}</h3>
                      <div className="ticket-details-grid">
                        <div className="ticket-detail-item">
                          <span className="detail-label">Ngày</span>
                          <span className="detail-value">{ticket.eventDate}</span>
                        </div>
                        <div className="ticket-detail-item">
                          <span className="detail-label">Giờ</span>
                          <span className="detail-value">{ticket.eventTime}</span>
                        </div>
                        <div className="ticket-detail-item full-width">
                          <span className="detail-label">Địa điểm</span>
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
                        <svg width="100" height="100" viewBox="0 0 100 100" fill="none">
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
                      <div className="qr-label">QR Code</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="ticket-card-footer">
                {ticket.status === "success" && isEventEnded(ticket.endDate) && !ticket.hasReviewed && (
                  <button 
                    className="ticket-action-btn review-btn"
                    onClick={() => handleReviewClick(ticket)}
                  >
                    <Star size={18} />
                    Đánh giá ngay
                  </button>
                )}
                {ticket.status !== "cancelled" && (
                  <button className="ticket-action-btn cancel">Hủy đơn</button>
                )}
                  <button
                  className="ticket-action-btn view"
                  onClick={() => navigate(`/dashboard/tickets/${ticket.id}`)}>
                  Xem chi tiết
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State - Hiển thị khi không có vé nào cả (trừ mục "Đang xử lý" vì đã có empty state riêng) */}
      {statusFilter !== "processing" && allTickets.length === 0 && (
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
    </div>
  );
};

export default MyTicketsPage;

