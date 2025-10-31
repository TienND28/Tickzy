import React, { useEffect, useState } from "react";
import Dashboardlayout from "../features/organizer/dashboard/Dashboardlayout";
import "../styles/dashboardorganizerpage.scss";
import { useAppSelector } from "../hooks/reduxHooks";

interface DashboardStats {
  eventsCreated: number;
  attendeesCount: number;
  upcomingEvents: number;
}

const DashboardPage: React.FC = () => {
  const user = useAppSelector((state) => state.auth.user);
  const [stats, setStats] = useState<DashboardStats>({
    eventsCreated: 0,
    attendeesCount: 0,
    upcomingEvents: 0,
  });

  // Giả lập dữ liệu thống kê (sau này có thể gọi API thật)
  useEffect(() => {
    if (user) {
      // Giả sử fetch API thành công
      setStats({
        eventsCreated: 25,
        attendeesCount: 1250,
        upcomingEvents: 3,
      });
    }
  }, [user]);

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

          {user?.avatar && (
            <img src={user.avatar} alt="Avatar" className="user-avatar" />
          )}
        </div>

        <div className="user-info">
          <p><strong>Email:</strong> {user?.email || "Chưa có email"}</p>
          <p><strong>Vai trò:</strong> {user?.role || "N/A"}</p>
        </div>

        <div className="stats">
          <div className="stat-card">
            <h2>{stats.eventsCreated}</h2>
            <p>Sự kiện đã tạo</p>
          </div>
          <div className="stat-card">
            <h2>{stats.attendeesCount.toLocaleString()}</h2>
            <p>Người tham gia</p>
          </div>
          <div className="stat-card">
            <h2>{stats.upcomingEvents}</h2>
            <p>Sự kiện sắp diễn ra</p>
          </div>
        </div>
      </div>
    </Dashboardlayout>
  );
};

export default DashboardPage;
