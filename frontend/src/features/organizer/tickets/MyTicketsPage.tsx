import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MyTicketsPage.scss";

const MyTicketsPage: React.FC = () => {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [timeFilter, setTimeFilter] = useState<string>("upcoming");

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

      {/* Empty State */}
      <div className="empty-state">
        <div className="empty-state-illustration">
          <svg
            width="200"
            height="200"
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Sun */}
            <circle cx="100" cy="140" r="40" fill="#FFD700" />
            {/* Sun reflection */}
            <ellipse cx="100" cy="160" rx="40" ry="15" fill="#FFA500" opacity="0.6" />
            
            {/* Character - yellow blob */}
            <ellipse cx="100" cy="100" rx="35" ry="45" fill="#FFD700" />
            {/* Character shadow */}
            <ellipse cx="100" cy="145" rx="25" ry="8" fill="#8B4513" opacity="0.4" />
            
            {/* Character backpack */}
            <ellipse cx="85" cy="110" rx="8" ry="12" fill="#FFFFFF" />
            
            {/* Arms */}
            <ellipse cx="65" cy="105" rx="10" ry="8" fill="#FFD700" />
            <ellipse cx="135" cy="105" rx="10" ry="8" fill="#FFD700" />
            
            {/* Legs */}
            <ellipse cx="85" cy="135" rx="8" ry="12" fill="#FFD700" />
            <ellipse cx="115" cy="135" rx="8" ry="12" fill="#FFD700" />
            
            {/* Sky gradient background */}
            <defs>
              <linearGradient id="skyGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF6B35" />
                <stop offset="100%" stopColor="#FF8C42" />
              </linearGradient>
            </defs>
            <rect width="200" height="160" fill="url(#skyGradient)" />
            
            {/* Water */}
            <ellipse cx="100" cy="160" rx="100" ry="40" fill="#FF6B35" opacity="0.7" />
            
            {/* Sand */}
            <ellipse cx="100" cy="180" rx="100" ry="20" fill="#DEB887" />
          </svg>
        </div>
        <p className="empty-state-message">Bạn chưa có vé nào</p>
        <button className="buy-tickets-btn" onClick={handleBuyTickets}>
          Mua vé ngay
        </button>
      </div>
    </div>
  );
};

export default MyTicketsPage;

