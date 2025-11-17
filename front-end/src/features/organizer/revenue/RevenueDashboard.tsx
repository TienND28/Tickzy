import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import './RevenueDashboard.scss';

interface TicketSale {
  ticketType: string;
  price: number;
  sold: number;
  total: number;
  locked: number;
  salesRatio: number;
}

const RevenueDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { eventId } = useParams();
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

  return (
    <div className="revenue-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="dashboard-title">Doanh thu</h1>
        <button className="change-showtime-btn">
          <RefreshCw size={18} />
          <span>Đổi suất diễn</span>
        </button>
      </div>

      {/* Showtime Info */}
      <div className="showtime-info">
        05 Tháng 11, 2025 - 11:05
      </div>

      {/* Overview Cards */}
      <div className="overview-section">
        <div className="overview-cards">
          <div className="overview-card">
            <h3 className="card-title">Doanh thu</h3>
            <div className="card-value">{formatCurrency(revenue)}</div>
            <div className="card-total">Tổng: {formatCurrency(totalRevenue)}</div>
            <div className="circular-progress">
              <svg className="progress-ring" width="100" height="100">
                <circle
                  className="progress-ring-circle"
                  stroke="#fbbf24"
                  strokeWidth="8"
                  fill="transparent"
                  r="40"
                  cx="50"
                  cy="50"
                  style={{
                    strokeDasharray: `${2 * Math.PI * 40}`,
                    strokeDashoffset: `${2 * Math.PI * 40 * (1 - revenuePercentage / 100)}`
                  }}
                />
              </svg>
              <div className="progress-text">{revenuePercentage}%</div>
            </div>
          </div>

          <div className="overview-card">
            <h3 className="card-title">Số vé đã bán</h3>
            <div className="card-value">{ticketsSold} vé</div>
            <div className="card-total">Tổng: {totalTickets} vé</div>
            <div className="circular-progress">
              <svg className="progress-ring" width="100" height="100">
                <circle
                  className="progress-ring-circle"
                  stroke="#fbbf24"
                  strokeWidth="8"
                  fill="transparent"
                  r="40"
                  cx="50"
                  cy="50"
                  style={{
                    strokeDasharray: `${2 * Math.PI * 40}`,
                    strokeDashoffset: `${2 * Math.PI * 40 * (1 - ticketsPercentage / 100)}`
                  }}
                />
              </svg>
              <div className="progress-text">{ticketsPercentage}%</div>
            </div>
          </div>
        </div>

        <div className="overview-legend">
          <div className="legend-item">
            <span className="legend-dot revenue"></span>
            <span>Doanh thu</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot tickets"></span>
            <span>Số vé bán</span>
          </div>
        </div>

        <div className="time-range-buttons">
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

      {/* Graph Section */}
      <div className="graph-section">
        <div className="graph-container">
          <div className="graph-y-axis revenue-axis">
            <span>Doanh thu</span>
            <div className="axis-values">
              {[5, 4, 3, 2, 1, 0].map(val => (
                <span key={val}>{val}</span>
              ))}
            </div>
          </div>
          <div className="graph-content">
            <div className="graph-x-axis">
              <span>7 tháng 10 25</span>
              <span>4 tháng 11 25</span>
            </div>
            {/* Graph lines would go here - simplified for now */}
            <div className="graph-lines">
              <div className="graph-line revenue-line"></div>
              <div className="graph-line tickets-line"></div>
            </div>
          </div>
          <div className="graph-y-axis tickets-axis">
            <span>Số vé bán</span>
            <div className="axis-values">
              {[5, 4, 3, 2, 1, 0].map(val => (
                <span key={val}>{val}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Details Section */}
      <div className="details-section">
        <h2 className="details-title">Chi tiết</h2>
        <h3 className="details-subtitle">Vé đã bán</h3>
        <div className="details-table-container">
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
                    <div className="sales-ratio-container">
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

export default RevenueDashboard;

