import React, { useState, useEffect } from 'react';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import './AdminDashboard.scss';

const AdminDashboard: React.FC = () => {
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
      height: 280
    },
    title: {
      text: 'Doanh thu từ tất cả sự kiện',
      style: {
        fontSize: '16px',
        fontWeight: '600',
        color: '#374151'
      }
    },
    xAxis: {
      type: 'datetime',
      title: {
        text: 'Thời gian',
        style: {
          color: '#374151'
        }
      },
      labels: {
        style: {
          color: '#6b7280'
        },
        formatter: function() {
          const date = new Date(this.value);
          const day = date.getDate();
          const month = date.toLocaleDateString('en-US', { month: 'short' });
          return `${month} ${day}`;
        }
      }
    },
    yAxis: {
      title: {
        text: 'Doanh thu',
        style: {
          color: '#374151'
        }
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
      backgroundColor: '#ffffff',
      borderColor: '#e5e7eb',
      style: {
        color: '#374151'
      },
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
      height: 280
    },
    title: {
      text: 'Vé bán được cho mỗi sự kiện',
      style: {
        fontSize: '16px',
        fontWeight: '600',
        color: '#374151'
      }
    },
    xAxis: {
      type: 'datetime',
      title: {
        text: 'Thời gian',
        style: {
          color: '#374151'
        }
      },
      labels: {
        style: {
          color: '#6b7280'
        },
        formatter: function() {
          const date = new Date(this.value);
          const day = date.getDate();
          const month = date.toLocaleDateString('en-US', { month: 'short' });
          return `${month} ${day}`;
        }
      }
    },
    yAxis: {
      title: {
        text: 'Số lượng vé',
        style: {
          color: '#374151'
        }
      },
      labels: {
        style: {
          color: '#6b7280'
        }
      }
    },
    plotOptions: {
      column: {
        borderRadius: 4,
        color: {
          linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
          stops: [
            [0, '#10b981'], // Xanh lá cây đậm ở trên
            [0.5, 'rgba(16, 185, 129, 0.6)'], // Giữa
            [1, 'rgba(16, 185, 129, 0.2)'] // Mờ/nhạt ở dưới
          ]
        },
        states: {
          hover: {
            brightness: 0.9
          }
        }
      }
    },
    series: [{
      name: 'Vé bán được',
      type: 'column',
      data: ticketData
    }],
    tooltip: {
      backgroundColor: '#ffffff',
      borderColor: '#e5e7eb',
      style: {
        color: '#374151'
      },
      formatter: function() {
        return `<b>${this.series.name}</b><br/>
                Thời gian: ${new Date(this.x).toLocaleDateString('vi-VN')}<br/>
                Số lượng vé: ${this.y}`;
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
      icon: '💲',
      color: '#10b981',
      change: '+12.5%'
    },
    {
      title: 'Tổng sự kiện',
      value: '24',
      icon: '🎯',
      color: '#667eea',
      change: '+3'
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
      icon: '👤',
      color: '#ef4444',
      change: '+15.3%'
    }
  ];

  return (
    <div className="admin-dashboard">
      <AdminPageHeader 
        title="Bảng điều khiển "
        showBackButton={false}
        rightContent={
          <div className="time-filter-dropdown">
            <select 
              value={timeFilter} 
              onChange={(e) => setTimeFilter(e.target.value)}
              className="btn btn-primary"
            >
              <option value="7days">7 ngày qua</option>
              <option value="30days">30 ngày qua</option>
              <option value="1year">1 năm qua</option>
            </select>
          </div>
        }
      />

      <div className="stats-grid">
        {statsCards.map((card, index) => (
          <div key={index} className="stat-card">
            <div className="card-header">
              <span className="card-icon">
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

    </div>
  );
};

export default AdminDashboard;
