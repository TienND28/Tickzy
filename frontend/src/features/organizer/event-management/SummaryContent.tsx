import React, { useState, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { Event } from '../../../services/eventService';
import './SummaryContent.scss';

interface TicketSale {
  ticketType: string;
  price: number;
  sold: number;
  total: number;
  locked: number;
  salesRatio: number;
}

interface SummaryContentProps {
  eventData: Event | null;
}

const SummaryContent: React.FC<SummaryContentProps> = ({ eventData }) => {
  const [timeRange, setTimeRange] = useState<'24h' | '30d'>('30d');

  // Mock data - in real app, this would come from API
  const revenue = 0;
  const totalRevenue = 0;
  const ticketsSold = 0;
  const totalTickets = 10;
  const revenuePercentage = 0;
  const ticketsPercentage = 0;

  const ticketSales: TicketSale[] = [
    {
      ticketType: '123',
      price: 0,
      sold: 0,
      total: 10,
      locked: 0,
      salesRatio: 0
    }
  ];

  const formatCurrency = (amount: number) => {
    if (amount === 0) return '0đ';
    return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
  };

  // Get event date/time or use current date
  const eventDate = eventData?.date ? new Date(eventData.date) : new Date();
  const formattedDate = eventDate.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  const formattedTime = eventDate.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit'
  });

  // Calculate date labels based on event start and end dates
  // Show dates from 30 days before event start to 30 days after
  const dateLabels = useMemo(() => {
    const labels: string[] = [];
    const startDate = new Date(eventDate);
    startDate.setDate(startDate.getDate() - 30); // 30 days before event
    
    const endDate = new Date(eventDate);
    endDate.setDate(endDate.getDate() + 30); // 30 days after event start
    
    // Generate approximately 15-16 date labels (every 2 days)
    const currentLabelDate = new Date(startDate);
    const step = 2; // Every 2 days
    
    while (currentLabelDate <= endDate && labels.length < 16) {
      const day = currentLabelDate.getDate();
      const month = currentLabelDate.toLocaleDateString('vi-VN', { month: 'long' });
      const year = currentLabelDate.getFullYear().toString().slice(-2);
      
      labels.push(`${day} ${month} ${year}`);
      currentLabelDate.setDate(currentLabelDate.getDate() + step);
    }
    
    return labels;
  }, [eventDate]);

  const circumference = 2 * Math.PI * 40;

  return (
    <div className="summary-content">
      {/* Header with date/time and change showtime button */}
      <div className="summary-header">
        <div className="date-time">
          {formattedDate} - {formattedTime}
        </div>
        <button className="change-showtime-btn">
          <span>Đổi suất diễn</span>
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Title Section */}
      <div className="title-section">
        <h2 className="main-title">Doanh thu</h2>
      </div>

      {/* Overview Section */}
      <div className="overview-section">
        <h3 className="overview-title">Tổng quan</h3>
        <div className="overview-cards">
          <div className="overview-card">
            <div className="card-header">
              <h3 className="card-title">Doanh thu</h3>
            </div>
            <div className="card-body">
              <div className="card-info">
                <div className="card-value">{formatCurrency(revenue)}</div>
                <div className="card-total">Tổng: {formatCurrency(totalRevenue)}</div>
              </div>
              <div className="circular-progress">
                <svg className="progress-ring" width="100" height="100">
                  <circle
                    className="progress-ring-bg"
                    stroke="#2a2a2a"
                    strokeWidth="8"
                    fill="transparent"
                    r="40"
                    cx="50"
                    cy="50"
                  />
                  <circle
                    className="progress-ring-circle"
                    stroke="#fbbf24"
                    strokeWidth="8"
                    fill="transparent"
                    r="40"
                    cx="50"
                    cy="50"
                    style={{
                      strokeDasharray: circumference,
                      strokeDashoffset: circumference * (1 - revenuePercentage / 100)
                    }}
                  />
                </svg>
                <div className="progress-text">{revenuePercentage}%</div>
              </div>
            </div>
          </div>

          <div className="overview-card">
            <div className="card-header">
              <h3 className="card-title">Số vé đã bán</h3>
            </div>
            <div className="card-body">
              <div className="card-info">
                <div className="card-value">{ticketsSold} vé</div>
                <div className="card-total">Tổng: {totalTickets} vé</div>
              </div>
              <div className="circular-progress">
                <svg className="progress-ring" width="100" height="100">
                  <circle
                    className="progress-ring-bg"
                    stroke="#2a2a2a"
                    strokeWidth="8"
                    fill="transparent"
                    r="40"
                    cx="50"
                    cy="50"
                  />
                  <circle
                    className="progress-ring-circle"
                    stroke="#fbbf24"
                    strokeWidth="8"
                    fill="transparent"
                    r="40"
                    cx="50"
                    cy="50"
                    style={{
                      strokeDasharray: circumference,
                      strokeDashoffset: circumference * (1 - ticketsPercentage / 100)
                    }}
                  />
                </svg>
                <div className="progress-text">{ticketsPercentage}%</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Graph Section */}
      <div className="chart-section">
        <div className="chart-header">
          <div className="chart-legend">
            <div className="legend-item">
              <span className="legend-dot revenue"></span>
              <span>Doanh thu</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot tickets"></span>
              <span>Số vé bán</span>
            </div>
          </div>
          <div className="time-range-selector">
            <button
              className={`time-btn ${timeRange === '24h' ? 'active' : ''}`}
              onClick={() => setTimeRange('24h')}
            >
              24 giờ
            </button>
            <button
              className={`time-btn ${timeRange === '30d' ? 'active' : ''}`}
              onClick={() => setTimeRange('30d')}
            >
              30 ngày
            </button>
          </div>
        </div>

        <div className="chart-container">
          <div className="chart-y-axis revenue-axis">
            <span className="axis-label">Doanh thu</span>
            <div className="axis-values">
              {[5, 4, 3, 2, 1, 0].map((val, index) => (
                <span key={index}>{val}</span>
              ))}
            </div>
          </div>
          <div className="chart-main">
            <div className="chart-grid"></div>
            <div className="chart-lines">
              <div className="chart-line revenue-line"></div>
              <div className="chart-line tickets-line"></div>
            </div>
            <div className="chart-x-axis">
              {dateLabels.map((label, index) => (
                <span key={index}>{label}</span>
              ))}
            </div>
          </div>
          <div className="chart-y-axis tickets-axis">
            <span className="axis-label">Số vé bán</span>
            <div className="axis-values">
              {[5, 4, 3, 2, 1, 0].map((val, index) => (
                <span key={index}>{val}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Details Section */}
      <div className="details-section">
        <h2 className="details-title">Chi tiết</h2>
        <h3 className="details-subtitle">Vé đã bán</h3>
        <div className="details-table-wrapper">
          <table className="details-table">
            <thead>
              <tr>
                <th>Loại vé</th>
                <th>Giá bán</th>
                <th>Đã bán</th>
                <th>Bị khoá</th>
                <th>Tỉ lệ bán</th>
              </tr>
            </thead>
            <tbody>
              {ticketSales.map((sale, index) => (
                <tr key={index}>
                  <td>{sale.ticketType}</td>
                  <td>{formatCurrency(sale.price)}</td>
                  <td>{sale.sold}/{sale.total}</td>
                  <td>{sale.locked}</td>
                  <td>
                    <div className="sales-ratio-wrapper">
                      <div className="sales-ratio-bar">
                        <div
                          className="sales-ratio-fill"
                          style={{ width: `${sale.salesRatio}%` }}
                        ></div>
                      </div>
                      <span className="sales-ratio-text">{sale.salesRatio}%</span>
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

export default SummaryContent;
