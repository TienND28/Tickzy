import React from "react";
import Sidebar from "../../../components/layout/organizer/Sidebar/Sidebar";
import "./dashboardlayout.scss";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-content">{children}</main>
    </div>
  );
};

export default DashboardLayout;
