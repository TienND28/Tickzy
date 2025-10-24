import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import './AdminDashboard.scss';

const AdminDashboard: React.FC = () => {
  const { t } = useTranslation();
  const [timeFilter, setTimeFilter] = useState('7days');
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [ticketData, setTicketData] = useState<any[]>([]);

  // Mock data - in real app, this would come from API
  useEffect(() => {
    // Generate mock data based on time filter
    const generateMockData = () => {
      const now = new Date();
      const dataPoints = timeFilter === '7days' ? 7 : timeFilter === '30days' ? 30 : 365;
      const data = [];

      for (let i = dataPoints - 1; i >= 0; i--) {
        const date = new Date(now);
        if (timeFilter === '7days') {
          date.setDate(date.getDate() - i);
        } else if (timeFilter === '30days') {
          date.setDate(date.getDate() - i);
        } else {
          date.setMonth(date.getMonth() - i);
        }

        data.push({
          x: date.getTime(),
          y: Math.floor(Math.random() * 10000) + 1000,
          name: date.toLocaleDateString('vi-VN')
        });
      }

      return data;
    };

    setRevenueData(generateMockData());
    setTicketData(generateMockData().map(item => ({
      ...item,
      y: Math.floor(Math.random() * 500) + 50
    })));
  }, [timeFilter]);

  const revenueChartOptions: Highcharts.Options = {
    chart: {
      type: 'line',
      backgroundColor: 'transparent',
      height: 400
    },
    title: {
      text: t('dashboard.revenue') || 'Revenue',
      style: {
        fontSize: '18px',
        fontWeight: '600',
        color: '#374151'
      }
    },
    xAxis: {
      type: 'datetime',
      title: {
        text: 'Thời gian'
      },
      labels: {
        style: {
          color: '#6b7280'
        }
      }
    },
    yAxis: {
      title: {
        text: 'Doanh thu (VNĐ)'
      },
      labels: {
        style: {
          color: '#6b7280'
        },
        formatter: function() {
          return new Intl.NumberFormat('vi-VN').format(Number(this.value));
        }
      }
    },
    series: [{
      name: 'Doanh thu',
      type: 'line',
      data: revenueData,
      color: '#667eea',
      lineWidth: 3,
      marker: {
        radius: 4,
        fillColor: '#667eea'
      }
    }],
    tooltip: {
      formatter: function() {
        return `<b>${this.series.name}</b><br/>
                Thời gian: ${new Date(this.x).toLocaleDateString('vi-VN')}<br/>
                Doanh thu: ${new Intl.NumberFormat('vi-VN', {
                  style: 'currency',
                  currency: 'VND'
                }).format(Number(this.y))}`;
      }
    },
    legend: {
      enabled: false
    },
    credits: {
      enabled: false
    }
  };

  const ticketChartOptions: Highcharts.Options = {
    chart: {
      type: 'column',
      backgroundColor: 'transparent',
      height: 400
    },
    title: {
      text: t('dashboard.tickets') || 'Tickets',
      style: {
        fontSize: '18px',
        fontWeight: '600',
        color: '#374151'
      }
    },
    xAxis: {
      type: 'datetime',
      title: {
        text: 'Thời gian'
      },
      labels: {
        style: {
          color: '#6b7280'
        }
      }
    },
    yAxis: {
      title: {
        text: 'Số lượng vé'
      },
      labels: {
        style: {
          color: '#6b7280'
        }
      }
    },
    series: [{
      name: 'Vé bán được',
      type: 'column',
      data: ticketData,
      color: '#10b981',
      borderRadius: 4
    }],
    tooltip: {
      formatter: function() {
        return `<b>${this.series.name}</b><br/>
                Thời gian: ${new Date(this.x).toLocaleDateString('vi-VN')}<br/>
                Số lượng: ${this.y} vé`;
      }
    },
    legend: {
      enabled: false
    },
    credits: {
      enabled: false
    }
  };

  const statsCards = [
    {
      title: 'Tổng doanh thu',
      value: '125,450,000',
      currency: 'VNĐ',
      icon: '💰',
      color: '#10b981',
      change: '+12.5%'
    },
    {
      title: 'Số sự kiện',
      value: '24',
      icon: '🎪',
      color: '#667eea',
      change: '+3 mới'
    },
    {
      title: 'Vé đã bán',
      value: '1,234',
      icon: '🎫',
      color: '#f59e0b',
      change: '+8.2%'
    },
    {
      title: 'Người dùng hoạt động',
      value: '456',
      icon: '👥',
      color: '#ef4444',
      change: '+15.3%'
    }
  ];

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <div className="header-left">
          <h1 className="page-title">{t('dashboard.title')}</h1>
        </div>
        <div className="header-right">
          <div className="time-filter">
            <label>Lọc theo thời gian:</label>
            <select 
              value={timeFilter} 
              onChange={(e) => setTimeFilter(e.target.value)}
              className="filter-select"
            >
              <option value="7days">7 ngày qua</option>
              <option value="30days">30 ngày qua</option>
              <option value="1year">1 năm qua</option>
            </select>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        {statsCards.map((card, index) => (
          <div key={index} className="stat-card">
            <div className="card-header">
              <span className="card-icon" style={{ color: card.color }}>
                {card.icon}
              </span>
              <span className="card-change" style={{ color: card.color }}>
                {card.change}
              </span>
            </div>
            <div className="card-content">
              <h3 className="card-title">{card.title}</h3>
              <div className="card-value">
                <span className="value-number">{card.value}</span>
                {card.currency && <span className="value-currency">{card.currency}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="charts-section">
        <div className="chart-container">
          <HighchartsReact
            highcharts={Highcharts}
            options={revenueChartOptions}
          />
        </div>
        <div className="chart-container">
          <HighchartsReact
            highcharts={Highcharts}
            options={ticketChartOptions}
          />
        </div>
      </div>

      <div className="quick-actions">
        <h2>Thao tác nhanh</h2>
        <div className="actions-grid">
          <Link to="/admin/events" className="action-card">
            <span className="action-icon">🎪</span>
            <span className="action-title">Quản lý sự kiện</span>
            <span className="action-desc">Tạo và quản lý sự kiện</span>
          </Link>
          <Link to="/admin/users" className="action-card">
            <span className="action-icon">👥</span>
            <span className="action-title">Quản lý người dùng</span>
            <span className="action-desc">Xem và quản lý tài khoản</span>
          </Link>
          <Link to="/admin/notifications" className="action-card">
            <span className="action-icon">🔔</span>
            <span className="action-title">Gửi thông báo</span>
            <span className="action-desc">Thông báo đến người dùng</span>
          </Link>
          <Link to="/admin/settings" className="action-card">
            <span className="action-icon">⚙️</span>
            <span className="action-title">Cài đặt hệ thống</span>
            <span className="action-desc">Cấu hình và tùy chỉnh</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
