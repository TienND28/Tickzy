import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  Users,
  LogOut,
  Settings,
} from "lucide-react";
import "./Sidebar.scss";

const Sidebar: React.FC = () => {
  const location = useLocation();

  const menuItems = [
    { label: "Tổng quan", icon: <LayoutDashboard size={20} />, path: "/dashboard" },
    { label: "Sự kiện của tôi", icon: <Calendar size={20} />, path: "/dashboard/events" },
    { label: "Người tham gia", icon: <Users size={20} />, path: "/dashboard/attendees" },
    { label: "Cài đặt", icon: <Settings size={20} />, path: "/dashboard/settings" },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>🎉 EventHub</h2>
        <p>Organizer Panel</p>
      </div>

      <nav className="sidebar-menu">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`menu-item ${
              location.pathname === item.path ? "active" : ""
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="logout-btn">
          <LogOut size={18} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
