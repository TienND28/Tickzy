import React from "react";
import Sidebar from "../../sidebar/Sidebar";
import Header from "../../../../components/layout/home/header/Header";
import { useRole } from "../../../../hooks/useRole";
import AdminChat from "../../../../components/common/adminChat/AdminChat";
import "./Dashboardlayout.scss";

interface DashboardLayoutProps {
  children?: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { isUser } = useRole();
  
  return (
    <div className={`dashboard-layout ${isUser ? 'no-header' : ''}`}>
      {!isUser && <Header />}
      <div className="dashboard-main-container">
        <Sidebar />
        <main className="dashboard-content">{children}</main>
      </div>
      <AdminChat mode="widget" />
    </div>
  );
};

export default DashboardLayout;

