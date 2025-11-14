import React from 'react';
import { Star, RefreshCw, Users, LogOut } from 'lucide-react';
import './CheckIn.scss';

interface CheckInData {
  ticketType: string;
  price: number;
  checkedIn: number;
  total: number;
  checkInRate: number;
}

const CheckIn: React.FC = () => {
  // Mock data - will be replaced with API data
  const checkedInTickets = 0;
  const totalSoldTickets = 0;
  const inEvent = 0;
  const leftEvent = 0;
  const checkInPercentage = 0;

  const checkInData: CheckInData[] = [
    {
      ticketType: '123',
      price: 0,
      checkedIn: 0,
      total: 0,
      checkInRate: 0
    }
  ];

  // Get current date and time
  const getCurrentDateTime = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
    const timeStr = now.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    });
    return `${dateStr} - ${timeStr}`;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
  };

  // Calculate progress circle
  const circumference = 2 * Math.PI * 40; // radius = 40
  const strokeDashoffset = circumference * (1 - checkInPercentage / 100);

  return (
    <div className="check-in-page">
      {/* Top Bar */}
      <div className="check-in-top-bar">
        <div className="top-bar-left">
          <Star size={18} />
          <span className="date-time">{getCurrentDateTime()}</span>
        </div>
        <button className="change-showtime-btn">
          <RefreshCw size={18} />
          <span>Đổi suất diễn</span>
        </button>
      </div>

      {/* Title */}
      <h1 className="check-in-title">Check-in</h1>

      {/* Overview Section */}
      <div className="check-in-overview">
        <h2 className="section-title">Tổng quan</h2>
        
        <div className="overview-content">
          {/* Left Card */}
          <div className="overview-card left-card">
            <div className="card-label">Đã check-in</div>
            <div className="card-value">{checkedInTickets} vé</div>
            <div className="card-subtext">Đã bán {totalSoldTickets} vé</div>
          </div>

          {/* Middle - Circular Progress */}
          <div className="overview-progress">
            <div className="circular-progress-container">
              <svg className="progress-ring" width="120" height="120">
                <circle
                  className="progress-ring-background"
                  stroke="#2a2a2a"
                  strokeWidth="10"
                  fill="transparent"
                  r="40"
                  cx="60"
                  cy="60"
                />
                <circle
                  className="progress-ring-circle"
                  stroke="#fbbf24"
                  strokeWidth="10"
                  fill="transparent"
                  r="40"
                  cx="60"
                  cy="60"
                  style={{
                    strokeDasharray: circumference,
                    strokeDashoffset: strokeDashoffset,
                    transform: 'rotate(-90deg)',
                    transformOrigin: '60px 60px'
                  }}
                />
              </svg>
              <div className="progress-text">{checkInPercentage}%</div>
            </div>
          </div>

          {/* Right Cards */}
          <div className="overview-right-cards">
            <div className="overview-card right-card">
              <Users size={24} className="card-icon blue-icon" />
              <div className="card-content">
                <div className="card-label">Trong sự kiện</div>
                <div className="card-value">{inEvent}</div>
              </div>
            </div>
            <div className="overview-card right-card">
              <LogOut size={24} className="card-icon red-icon" />
              <div className="card-content">
                <div className="card-label">Đã ra ngoài</div>
                <div className="card-value">{leftEvent}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Details Section */}
      <div className="check-in-details">
        <h2 className="section-title">Chi tiết</h2>
        
        <div className="details-table-container">
          <table className="details-table">
            <thead>
              <tr>
                <th>Loại vé</th>
                <th>Giá bán</th>
                <th>Đã check-in</th>
                <th>Tỉ lệ check-in</th>
              </tr>
            </thead>
            <tbody>
              {checkInData.map((item, index) => (
                <tr key={index}>
                  <td>{item.ticketType}</td>
                  <td>{formatCurrency(item.price)}</td>
                  <td>{item.checkedIn}/{item.total}</td>
                  <td>
                    <div className="check-in-rate-container">
                      <div className="check-in-rate-bar">
                        <div
                          className="check-in-rate-fill"
                          style={{ width: `${item.checkInRate}%` }}
                        ></div>
                      </div>
                      <span className="check-in-rate-text">{item.checkInRate}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CheckIn;


