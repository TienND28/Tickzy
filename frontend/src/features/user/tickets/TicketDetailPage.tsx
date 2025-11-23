import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { MapPin, Mail, Phone } from "lucide-react";
import "./TicketDetailPage.scss";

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

