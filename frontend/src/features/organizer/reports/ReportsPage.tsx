import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Star, FileText, List, ChevronDown, Plus, Home, CheckSquare, FolderUp } from 'lucide-react';
import './ReportsPage.scss';

interface Report {
  id: string;
  fileName: string;
  createdAt: string;
  creator: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

const ReportsPage: React.FC = () => {
  const navigate = useNavigate();
  const [reports] = useState<Report[]>([]); // Empty for now, showing "No data"

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Chờ xử lý';
      case 'processing':
        return 'Đang xử lý';
      case 'completed':
        return 'Hoàn thành';
      case 'failed':
        return 'Thất bại';
      default:
        return status;
    }
  };

  return (
    <div className="reports-page">
      {/* Sidebar */}
      <aside className="organizer-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo-container">
            <div className="logo-box">
              <span className="logo-text">ticket</span>
              <span className="logo-text">box</span>
            </div>
            <h2 className="sidebar-title">Organizer Center</h2>
          </div>
        </div>

        <nav className="sidebar-menu">
          <a href="/dashboard/events" className="menu-item">
            <div className="icon-wrapper">
              <Calendar size={20} />
              <Star size={12} className="star-icon" />
            </div>
            <span>Sự kiện của tôi</span>
          </a>
          <a href="/dashboard/reports" className="menu-item active">
            <FileText size={20} />
            <span>Quản lý báo cáo</span>
          </a>
          <a href="/dashboard/terms" className="menu-item">
            <List size={20} />
            <span>Điều khoản cho Ban tổ chức</span>
          </a>
        </nav>

        <div className="sidebar-footer">
          <div className="language-selector">
            <span className="language-label">Ngôn ngữ</span>
            <button className="language-button">
              <span>Vie</span>
              <span className="flag-icon">🇻🇳</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-content-wrapper">
        {/* Header */}
        <div className="reports-header">
          <div className="header-left">
            <h1 className="header-title">Quản lý báo cáo</h1>
          </div>
          <div className="header-right">
            <button className="btn-create-event" onClick={() => navigate('/dashboard/events/create')}>
              <Plus size={20} />
              <span>Tạo sự kiện</span>
            </button>
            <div className="account-dropdown">
              <div className="account-icon">👤</div>
              <span>Tài khoản</span>
              <ChevronDown size={16} />
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="reports-content">
          <div className="reports-table-container">
            <table className="reports-table">
              <thead>
                <tr>
                  <th>
                    <CheckSquare size={18} />
                    <span>File</span>
                  </th>
                  <th>Ngày Tạo</th>
                  <th>Người tạo</th>
                  <th>Trạng thái xử lý</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {reports.length === 0 ? (
                  <tr className="no-data-row">
                    <td colSpan={5} className="no-data-cell">
                      <div className="no-data">
                        <FolderUp size={64} className="no-data-icon" />
                        <p className="no-data-text">No data</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  reports.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <CheckSquare size={18} />
                        <span>{report.fileName}</span>
                      </td>
                      <td>{formatDate(report.createdAt)}</td>
                      <td>{report.creator}</td>
                      <td>
                        <span className={`status-badge status-${report.status}`}>
                          {getStatusText(report.status)}
                        </span>
                      </td>
                      <td>
                        <button className="action-button">Xem</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;

