import React from "react";
import Dashboardlayout from "../components/layout/home/dashboard/Dashboardlayout";
import "../styles/Dashboardpage.scss";

const DashboardPage: React.FC = () => {
  return (
    <Dashboardlayout>
      <div className="dashboard-page">
        <h1>👋 Chào mừng trở lại, Organizer!</h1>
        <p>Hãy quản lý các sự kiện của bạn một cách hiệu quả tại đây.</p>

        <div className="stats">
          <div className="stat-card">
            <h2>25</h2>
            <p>Sự kiện đã tạo</p>
          </div>
          <div className="stat-card">
            <h2>1.250</h2>
            <p>Người tham gia</p>
          </div>
          <div className="stat-card">
            <h2>3</h2>
            <p>Sự kiện sắp diễn ra</p>
          </div>
        </div>
      </div>
    </Dashboardlayout>
  );
};

export default DashboardPage;
