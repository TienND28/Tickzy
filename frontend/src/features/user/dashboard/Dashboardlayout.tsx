import React from "react";
import Sidebar from "../sidebar/Sidebar";
import Header from "../../../components/layout/home/header/Header";
import Footer from "../../../components/layout/home/footer/Footer";
import "./dashboardlayout.scss";

interface DashboardLayoutProps {
  children?: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  return (
    <div className="dashboard-layout">
      <Header />
      <div className="dashboard-main-container">
        <Sidebar />
        <main className="dashboard-content">{children}</main>
      </div>
      <Footer />
    </div>
  );
};

export default DashboardLayout;

