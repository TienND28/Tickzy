import React from "react";
import Dashboardlayout from "../features/organizer/dashboard/Dashboardlayout";
import "../styles/dashboardorganizerpage.scss";
import { useAppSelector } from "../hooks/reduxHooks";

const DashboardPage: React.FC = () => {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <Dashboardlayout>
      <div className="dashboard-page">
        <div className="dashboard-header">
          <div className="welcome-section">
            <h1>👋 Chào mừng trở lại, {user?.fullName || user?.name || "Organizer"}!</h1>
            <p className="subtitle">
              Quản lý và theo dõi sự kiện của bạn ngay tại đây.
            </p>
          </div>
        </div>
      </div>
    </Dashboardlayout>
  );
};

export default DashboardPage;
