import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Event } from '../../../services/eventService';
import './AnalysisContent.scss';

interface AnalysisContentProps {
  eventData: Event | null;
}

const AnalysisContent: React.FC<AnalysisContentProps> = ({ eventData }) => {
  const navigate = useNavigate();

  // Mock data - in real app, this would come from API
  const rating = 4.8;
  const totalRatings = 1234;
  const totalViews = 5678;
  const totalRegistrations = 3456;
  const totalInterests = 12345;

  // Interaction data for donut chart
  const interactions = [
    { label: 'Lượt xem', value: 45, color: '#10b981' },
    { label: 'Lượt đăng ký', value: 15, color: '#3b82f6' },
    { label: 'Lượt quan tâm', value: 25, color: '#f59e0b' },
    { label: 'Lượt chia sẻ', value: 5, color: '#ef4444' },
    { label: 'Lượt bình luận', value: 10, color: '#8b5cf6' },
  ];

  const totalInteraction = interactions.reduce((sum, item) => sum + item.value, 0);

  // Time-based data for bar chart (mock data)
  const timeData = [
    { label: 'Tháng 1', value: 1200 },
    { label: 'Tháng 2', value: 1900 },
    { label: 'Tháng 3', value: 3000 },
    { label: 'Tháng 4', value: 2500 },
    { label: 'Tháng 5', value: 2800 },
    { label: 'Tháng 6', value: 3200 },
  ];

  const maxValue = Math.max(...timeData.map(d => d.value));


  return (
    <div className="analysis-content">
      {/* Header */}
      <div className="analysis-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="analysis-title">Phân tích sự kiện</h1>
      </div>

      {/* Statistics Section */}
      <div className="statistics-section">
        <h2 className="section-title">Thống kê</h2>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">⭐</div>
            <div className="stat-info">
              <div className="stat-label">Đánh giá</div>
              <div className="stat-value">
                {rating} <span className="stat-unit">({totalRatings.toLocaleString('vi-VN')} lượt đánh giá)</span>
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">👁️</div>
            <div className="stat-info">
              <div className="stat-label">Tổng lượt xem</div>
              <div className="stat-value">{totalViews.toLocaleString('vi-VN')}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">📝</div>
            <div className="stat-info">
              <div className="stat-label">Tổng lượt đăng ký</div>
              <div className="stat-value">{totalRegistrations.toLocaleString('vi-VN')}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">❤️</div>
            <div className="stat-info">
              <div className="stat-label">Tổng lượt quan tâm</div>
              <div className="stat-value">{totalInterests.toLocaleString('vi-VN')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactions Section */}
      <div className="interactions-section">
        <h2 className="section-title">Lượt tương tác</h2>
        <div className="interactions-content">
          <div className="donut-chart-container">
            <svg className="donut-chart" width="200" height="200" viewBox="0 0 200 200">
              <circle
                className="donut-ring-bg"
                cx="100"
                cy="100"
                r="80"
                fill="transparent"
                stroke="#2a2a2a"
                strokeWidth="30"
              />
              {interactions.map((item, index) => {
                const circumference = 2 * Math.PI * 80;
                let offset = 0;
                for (let i = 0; i < index; i++) {
                  offset += circumference * (interactions[i].value / totalInteraction);
                }
                const dashArray = circumference * (item.value / totalInteraction);
                
                return (
                  <circle
                    key={index}
                    className="donut-segment"
                    cx="100"
                    cy="100"
                    r="80"
                    fill="transparent"
                    stroke={item.color}
                    strokeWidth="30"
                    strokeDasharray={`${dashArray} ${circumference}`}
                    strokeDashoffset={-offset}
                    strokeLinecap="round"
                    transform="rotate(-90 100 100)"
                  />
                );
              })}
            </svg>
            <div className="donut-center">
              <div className="donut-total">{totalInteraction}%</div>
            </div>
          </div>

          <div className="interactions-legend">
            {interactions.map((item, index) => (
              <div key={index} className="legend-item">
                <div className="legend-color" style={{ backgroundColor: item.color }}></div>
                <div className="legend-info">
                  <div className="legend-value">{item.value}%</div>
                  <div className="legend-label">{item.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Time Section */}
      <div className="time-section">
        <h2 className="section-title">Thời gian</h2>
        <div className="bar-chart-container">
          <div className="bar-chart">
            {timeData.map((item, index) => (
              <div key={index} className="bar-item">
                <div className="bar-value">{item.value.toLocaleString('vi-VN')}</div>
                <div 
                  className="bar"
                  style={{ 
                    height: `${(item.value / maxValue) * 100}%`,
                    backgroundColor: '#10b981'
                  }}
                ></div>
                <div className="bar-label">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalysisContent;

