import React from "react";
import OrganizerLayout from "../../../components/layout/organizer/layout/OrganizerLayout";
import OrganizerPageHeader from "../../../components/layout/organizer/organizerPageHeader/OrganizerPageHeader";
import "./OrganizerDashboard.scss";

const OrganizerDashboard: React.FC = () => {
  return (
    <OrganizerLayout>
      <OrganizerPageHeader title="Bảng điều khiển Organizer" />

      <div className="organizer-dashboard">
        {/* --- Cards thống kê --- */}
        <div className="dashboard-stats">
          <div className="stat-card">
            <h3>Tổng số sự kiện</h3>
            <p className="stat-number">12</p>
            <span className="stat-desc">Sự kiện đã tạo</span>
          </div>

          <div className="stat-card">
            <h3>Tổng số vé bán ra</h3>
            <p className="stat-number">1,254</p>
            <span className="stat-desc">Trong tháng này</span>
          </div>

          <div className="stat-card">
            <h3>Doanh thu</h3>
            <p className="stat-number">₫58,700,000</p>
            <span className="stat-desc">Tháng 10 năm 2025</span>
          </div>

          <div className="stat-card">
            <h3>Thành viên tổ chức</h3>
            <p className="stat-number">8</p>
            <span className="stat-desc">Tổng số hiện tại</span>
          </div>
        </div>

        {/* --- Biểu đồ hoạt động --- */}
        <div className="dashboard-chart">
          <h3>Thống kê hoạt động gần đây</h3>
          <div className="chart-placeholder">
            <p>📊 Biểu đồ doanh thu / sự kiện sẽ hiển thị ở đây</p>
          </div>
        </div>

        {/* --- Gợi ý hành động --- */}
        <div className="dashboard-actions">
          <h3>Hành động nhanh</h3>
          <div className="actions-list">
            <button>Tạo sự kiện mới</button>
            <button>Quản lý tổ chức</button>
            <button>Xem danh sách vé</button>
          </div>
        </div>
      </div>
    </OrganizerLayout>
  );
};

export default OrganizerDashboard;
