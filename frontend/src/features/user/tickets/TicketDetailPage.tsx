import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { MapPin, Mail, Phone, Calendar, Clock, X, XCircle } from "lucide-react";
import "./TicketDetailPage.scss";
import "./MyTicketsPage.scss";

// Try to import QRCode from react-qrcode-logo
let QRCode: any = null;
try {
  QRCode = require("react-qrcode-logo").QRCode;
} catch (e) {
  console.warn("react-qrcode-logo not installed. Please run: npm install react-qrcode-logo");
}

const TicketDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // 🧩 Mock data (3 vé mẫu)
  const tickets = [
    {
      id: "TK001",
      eventName: "Lễ hội âm nhạc Hà Nội 2025",
      date: "15/03/2025",
      time: "19:00",
      location: "Nhà hát lớn Hà Nội",
      seat: "Khu A - Hàng 3 - Ghế 12",
      ticketType: "VIP",
      quantity: 2,
      total: "800.000 đ",
      bookingDate: "10/02/2025",
      organizer: {
        name: "Công ty Tổ chức Sự kiện Tickzy",
        email: "support@tickzy.vn",
        phone: "0988 999 888",
      },
    },
    {
      id: "TK002",
      eventName: "Workshop Marketing Digital",
      date: "22/03/2025",
      time: "14:00",
      location: "Trung tâm Hội nghị Quốc gia",
      seat: "Phòng A1",
      ticketType: "Standard",
      quantity: 1,
      total: "500.000 đ",
      bookingDate: "12/02/2025",
      organizer: {
        name: "Công ty Đào tạo Tickzy",
        email: "contact@tickzy.vn",
        phone: "0909 555 333",
      },
    },
    {
      id: "TK003",
      eventName: "Cuộc thi Startup Innovation",
      date: "05/04/2025",
      time: "09:00",
      location: "Khu công nghệ cao Hòa Lạc",
      seat: "Ghế 03 - Dãy B",
      ticketType: "Premium",
      quantity: 3,
      total: "1.500.000 đ",
      bookingDate: "15/02/2025",
      organizer: {
        name: "Ban tổ chức Innovation Hub",
        email: "innovation@tickzy.vn",
        phone: "0977 222 111",
      },
    },
  ];

  const ticket = tickets.find((t) => t.id.toLowerCase() === id?.toLowerCase());

  if (!ticket) {
    return (
      <div className="ticket-details-empty">
        <p>Không tìm thấy vé.</p>
        <button onClick={() => navigate("/dashboard/tickets")}>← Quay lại</button>
      </div>
    );
  }

  return (
    <div className="ticket-details-page">
      {/* Sidebar vé khác */}
      <div className="ticket-sidebar">
        <h3>🎫 Vé của tôi</h3>
        <div className="ticket-sidebar-list">
          {tickets.map((t) => (
            <div
              key={t.id}
              className={`ticket-sidebar-item ${t.id === ticket.id ? "active" : ""}`}
              onClick={() => navigate(`/dashboard/tickets/${t.id}`)}
            >
              <span className="ticket-code">{t.id}</span>
              <p>{t.eventName}</p>
              <small>{t.date}</small>
            </div>
          ))}
        </div>
      </div>

      {/* Cột trái */}
      <div className="ticket-info-left">
        <h1>{ticket.eventName}</h1>
        <p className="date-time">
          <strong>Ngày:</strong> {ticket.date} — <strong>Giờ:</strong> {ticket.time}
        </p>

        <div className="location-box">
          <MapPin size={18} />
          <span>{ticket.location}</span>
        </div>

        <div className="ticket-extra">
          <p><strong>Ghế:</strong> {ticket.seat}</p>
          <p><strong>Loại vé:</strong> {ticket.ticketType}</p>
          <p><strong>Số lượng:</strong> {ticket.quantity} vé</p>
          <p><strong>Tổng tiền:</strong> {ticket.total}</p>
          <p><strong>Ngày đặt:</strong> {ticket.bookingDate}</p>
        </div>

        <h3 className="section-title">📍 Vị trí sự kiện</h3>
        {/* 🗺️ Map hiển thị chính xác */}
        <div className="map-container">
          {ticket.location === "Nhà hát lớn Hà Nội" && (
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3723.891878933191!2d105.85242647465062!3d21.02493998061915!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135ab994c5b4b67%3A0xd6376ce9f6fa0b6e!2zTmjDoCBow6F0IEzGsOG7nW5nIEjDoCBO4buZaQ!5e0!3m2!1svi!2s!4v1731219600000!5m2!1svi!2s"
              width="100%"
              height="250"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              title="Nhà hát lớn Hà Nội"
            ></iframe>
          )}

          {ticket.location === "Trung tâm Hội nghị Quốc gia" && (
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3723.527367880023!2d105.78944557465089!3d21.007042280621706!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135abaf93b266ed%3A0x68f6f99e538bde31!2zVHJ1bmcgdMOibSBI4buVaIBOZ2jhu4cgUXXhuq1jIEdpYSBUcmFuZyBExqFuZw!5e0!3m2!1svi!2s!4v1731219800000!5m2!1svi!2s"
              width="100%"
              height="250"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              title="Trung tâm Hội nghị Quốc gia"
            ></iframe>
          )}

          {ticket.location === "Khu công nghệ cao Hòa Lạc" && (
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3722.3495142960623!2d105.52627327465232!3d21.03752798061693!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31346f14cf33d42f%3A0x3770cf69e282cffe!2zS2h1IGNvbmcgbsaw4bubYyBoYW8gSMOyYSBMw6Jj!5e0!3m2!1svi!2s!4v1731220000000!5m2!1svi!2s"
              width="100%"
              height="250"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              title="Khu công nghệ cao Hòa Lạc"
            ></iframe>
          )}
        </div>


        <h3 className="section-title">⚠️ Lưu ý khi tham gia</h3>
        <ul className="note-list">
          <li>Không chia sẻ mã QR cho người khác.</li>
          <li>Giữ vé cẩn thận — mất vé sẽ không được cấp lại.</li>
          <li>Đến trước giờ diễn ít nhất 30 phút để check-in.</li>
          <li>Vé chỉ có giá trị sử dụng 1 lần cho 1 người.</li>
        </ul>

        <h3 className="section-title">👤 Thông tin nhà tổ chức</h3>
        <div className="organizer-info">
          <p><strong>{ticket.organizer.name}</strong></p>
          <p><Mail size={16} /> {ticket.organizer.email}</p>
          <p><Phone size={16} /> {ticket.organizer.phone}</p>
        </div>
      </div>

      {/* Cột phải: Vé hiển thị */}
      <div className="ticket-info-right">
        <div className="ticket-card">
          <div className="ticket-header">
            🎟️ <span>Tickzy</span>
          </div>
          <h2>{ticket.eventName}</h2>

          <div className="ticket-detail">
            <p><strong>Ngày:</strong> {ticket.date}</p>
            <p><strong>Giờ:</strong> {ticket.time}</p>
            <p><strong>Địa điểm:</strong> {ticket.location}</p>
            <p><strong>Loại vé:</strong> {ticket.ticketType}</p>
            <p><strong>Số lượng:</strong> {ticket.quantity}</p>
            <p><strong>Tổng tiền:</strong> {ticket.total}</p>
            <p><strong>Ngày đặt:</strong> {ticket.bookingDate}</p>
          </div>

          <div className="qr-section">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${ticket.id}`}
              alt="QR Code"
            />
            <p className="ticket-id">Mã vé: {ticket.id}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketDetailPage;

// ============================================
// Ticket Detail Modals Component
// ============================================

export interface Ticket {
  id: string;
  eventName: string;
  eventDate: string;
  eventTime: string; // Giờ bắt đầu sự kiện (HH:mm)
  eventEndTime?: string; // ✅ FIXED: Giờ kết thúc sự kiện (HH:mm)
  eventStartDateTime?: string; // ✅ FIXED: Ngày giờ bắt đầu đầy đủ (dd/MM/yyyy HH:mm)
  eventEndDateTime?: string; // ✅ FIXED: Ngày giờ kết thúc đầy đủ (dd/MM/yyyy HH:mm)
  location: string;
  quantity: number;
  totalPrice: number;
  status: "processing" | "success" | "cancelled";
  orderDate: string;
  ticketType: string;
  endDate?: string;
  endTime?: string; // ✅ FIXED: Thời gian kết thúc sự kiện (ISO string) - để parse nếu eventEndTime không có
  hasReviewed?: boolean;
  eventId?: string;
}

interface TicketDetailModalsProps {
  showDetailModal: boolean;
  selectedTicket: Ticket | null;
  showCancelModal: boolean;
  ticketToCancel: Ticket | null;
  onCloseDetailModal: () => void;
  onCloseCancelModal: () => void;
  onConfirmCancel: () => void;
  getStatusInfo: (status: string) => {
    label: string;
    dotClass: string;
    badgeClass: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  };
}

export const TicketDetailModals: React.FC<TicketDetailModalsProps> = ({
  showDetailModal,
  selectedTicket,
  showCancelModal,
  ticketToCancel,
  onCloseDetailModal,
  onCloseCancelModal,
  onConfirmCancel,
  getStatusInfo,
}) => {
  // ✅ FIXED: Debug log để kiểm tra eventEndTime
  if (showDetailModal && selectedTicket) {
    console.log('[TicketDetailModals] Selected ticket:', {
      eventTime: selectedTicket.eventTime,
      eventEndTime: selectedTicket.eventEndTime,
      endTime: selectedTicket.endTime,
      hasEventEndTime: !!selectedTicket.eventEndTime
    });
  }

  return (
    <>
      {/* Luxury Detail Modal - Dark Mode with Gold Accents */}
      {showDetailModal && selectedTicket && (
        <div className="luxury-modal-overlay" onClick={onCloseDetailModal}>
          <div className="luxury-modal-content" onClick={(e) => e.stopPropagation()}>
            {/* Close Button */}
            <button className="luxury-modal-close" onClick={onCloseDetailModal}>
              <X size={24} />
            </button>

            {/* Two Column Layout */}
            <div className="luxury-modal-body">
              {/* Left Column - Event Information */}
              <div className="luxury-column luxury-column-left">
                <div className="luxury-event-info">
                  <h2 className="luxury-event-name">{selectedTicket.eventName}</h2>
                  
                  <div className="luxury-info-group">
                    {/* ✅ FIXED: Hiển thị ngày giờ bắt đầu đầy đủ */}
                    <div className="luxury-info-item">
                      <div className="luxury-icon-wrapper">
                        <Calendar size={20} />
                      </div>
                      <div className="luxury-info-content">
                        <span className="luxury-info-label">Bắt đầu</span>
                        <span className="luxury-info-value">
                          {selectedTicket.eventStartDateTime || `${selectedTicket.eventDate} ${selectedTicket.eventTime}`}
                        </span>
                      </div>
                    </div>

                    {/* ✅ FIXED: Hiển thị ngày giờ kết thúc đầy đủ */}
                    <div className="luxury-info-item">
                      <div className="luxury-icon-wrapper">
                        <Clock size={20} />
                      </div>
                      <div className="luxury-info-content">
                        <span className="luxury-info-label">Kết thúc</span>
                        <span className="luxury-info-value">
                          {(() => {
                            // ✅ FIXED: Ưu tiên eventEndDateTime, sau đó eventEndTime, cuối cùng parse từ endTime
                            if (selectedTicket.eventEndDateTime) {
                              return selectedTicket.eventEndDateTime;
                            }
                            let endTimeDisplay = selectedTicket.eventEndTime;
                            if (!endTimeDisplay && selectedTicket.endTime) {
                              try {
                                const endTimeDate = new Date(selectedTicket.endTime);
                                endTimeDisplay = `${endTimeDate.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })} ${endTimeDate.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
                              } catch (e) {
                                console.error('[TicketDetailModals] Error parsing endTime:', e);
                              }
                            }
                            if (endTimeDisplay && !endTimeDisplay.includes('/')) {
                              // Nếu chỉ có giờ, thêm ngày từ eventDate
                              return `${selectedTicket.eventDate} ${endTimeDisplay}`;
                            }
                            return endTimeDisplay || "Chưa có thông tin";
                          })()}
                        </span>
                      </div>
                    </div>

                    <div className="luxury-info-item">
                      <div className="luxury-icon-wrapper">
                        <MapPin size={20} />
                      </div>
                      <div className="luxury-info-content">
                        <span className="luxury-info-label">Địa điểm</span>
                        <span className="luxury-info-value">{selectedTicket.location}</span>
                      </div>
                    </div>
                  </div>

                  {/* Additional Info Section */}
                  <div className="luxury-additional-info">
                    <div className="luxury-detail-row">
                      <span className="luxury-detail-label">TRẠNG THÁI:</span>
                      <span className={`luxury-detail-value luxury-status-text luxury-status-${selectedTicket.status}`}>
                        {getStatusInfo(selectedTicket.status).label}
                      </span>
                    </div>

                    <div className="luxury-detail-row">
                      <span className="luxury-detail-label">NGÀY ĐẶT:</span>
                      <span className="luxury-detail-value">{selectedTicket.orderDate}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column - Ticket Details & QR */}
              <div className="luxury-column luxury-column-right">
                <div className="luxury-ticket-details">
                  {/* ✅ FIXED: Hiển thị nhiều QR codes nếu quantity > 1 */}
                  {selectedTicket.quantity > 1 ? (
                    <div className="luxury-multiple-tickets">
                      <div className="luxury-tickets-header">
                        <h3 className="luxury-tickets-title">Danh sách vé ({selectedTicket.quantity} vé)</h3>
                      </div>
                      <div className="luxury-tickets-list">
                        {Array.from({ length: selectedTicket.quantity }, (_, index) => {
                          // Tạo ticket ID cho từng vé: baseId-1, baseId-2, ...
                          const ticketId = selectedTicket.quantity > 1 
                            ? `${selectedTicket.id}-${index + 1}` 
                            : selectedTicket.id;
                          
                          return (
                            <div key={index} className="luxury-ticket-item">
                              <div className="luxury-qr-section">
                                <div className="luxury-qr-wrapper">
                                  {QRCode ? (
                                    <QRCode
                                      value={`${window.location.origin}/verify?ticket=${ticketId}`}
                                      size={140}
                                      qrStyle="dots"
                                      eyeRadius={8}
                                      fgColor="#000000"
                                      bgColor="transparent"
                                    />
                                  ) : (
                                    <div className="luxury-qr-fallback">
                                      <svg width="140" height="140" viewBox="0 0 100 100" fill="none">
                                        <rect x="10" y="10" width="10" height="10" fill="#1a1a1a"/>
                                        <rect x="25" y="10" width="5" height="5" fill="#1a1a1a"/>
                                        <rect x="35" y="10" width="10" height="10" fill="#1a1a1a"/>
                                        <rect x="10" y="25" width="5" height="5" fill="#1a1a1a"/>
                                        <rect x="20" y="25" width="10" height="10" fill="#1a1a1a"/>
                                        <rect x="35" y="25" width="5" height="5" fill="#1a1a1a"/>
                                        <rect x="10" y="35" width="10" height="10" fill="#1a1a1a"/>
                                        <rect x="25" y="35" width="5" height="5" fill="#1a1a1a"/>
                                        <rect x="35" y="35" width="10" height="10" fill="#1a1a1a"/>
                                      </svg>
                                    </div>
                                  )}
                                </div>
                                <div className="luxury-ticket-id">Vé {index + 1}: {ticketId}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Nếu chỉ có 1 vé, hiển thị như cũ */
                    <div className="luxury-qr-section">
                      <div className="luxury-qr-wrapper">
                        {QRCode ? (
                          <QRCode
                            value={`${window.location.origin}/verify?ticket=${selectedTicket.id}`}
                            size={160}
                            qrStyle="dots"
                            eyeRadius={8}
                            fgColor="#000000"
                            bgColor="transparent"
                          />
                        ) : (
                          <div className="luxury-qr-fallback">
                            <svg width="160" height="160" viewBox="0 0 100 100" fill="none">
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
                          </div>
                        )}
                      </div>
                      <div className="luxury-ticket-id">{selectedTicket.id}</div>
                    </div>
                  )}

                  {/* Ticket Details Section */}
                  <div className="luxury-details-section">
                    <div className="luxury-detail-row">
                      <span className="luxury-detail-label">LOẠI VÉ:</span>
                      <span className="luxury-detail-value luxury-gold">{selectedTicket.ticketType}</span>
                    </div>

                    <div className="luxury-detail-row">
                      <span className="luxury-detail-label">TỔNG TIỀN:</span>
                      <span className="luxury-detail-value luxury-gold">
                        {selectedTicket.totalPrice.toLocaleString("vi-VN")} đ
                      </span>
                    </div>

                    <div className="luxury-detail-row">
                      <span className="luxury-detail-label">SỐ LƯỢNG:</span>
                      <span className="luxury-detail-value">{selectedTicket.quantity} vé</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal - Luxury Dark Mode */}
      {showCancelModal && ticketToCancel && (
        <div className="luxury-modal-overlay" onClick={onCloseCancelModal}>
          <div className="luxury-cancel-modal-content" onClick={(e) => e.stopPropagation()}>
            {/* Close Button */}
            <button className="luxury-modal-close" onClick={onCloseCancelModal}>
              <X size={24} />
            </button>

            {/* Modal Header */}
            <div className="luxury-cancel-header">
              <h2 className="luxury-cancel-title">Xác Nhận Hủy Vé</h2>
            </div>

            {/* Modal Body */}
            <div className="luxury-cancel-body">
              {/* Main Question */}
              <p className="luxury-cancel-question">
                Bạn chắc chắn muốn hủy vé <strong>{ticketToCancel.eventName}</strong> (Mã vé <strong>{ticketToCancel.id}</strong>) không?
              </p>

              {/* Warning Message */}
              <div className="luxury-cancel-warning">
                <XCircle size={20} className="warning-icon" />
                <span className="warning-text">
                  Quyết định này không thể hoàn tác và vé sẽ chuyển sang trạng thái Đã Hủy.
                </span>
              </div>
            </div>

            {/* Modal Footer - Action Buttons */}
            <div className="luxury-cancel-footer">
              <button 
                className="luxury-cancel-btn luxury-keep-btn"
                onClick={onCloseCancelModal}
              >
                Giữ Vé
              </button>
              <button 
                className="luxury-cancel-btn luxury-confirm-cancel-btn"
                onClick={onConfirmCancel}
              >
                <XCircle size={18} />
                Hủy Bỏ Vé
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

