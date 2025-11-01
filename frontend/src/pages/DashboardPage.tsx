import React from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "../hooks/reduxHooks";
import { Ticket, Calendar, DollarSign, Plus, Eye, Calendar as CalendarIcon, Crown, Sparkles, Zap } from "lucide-react";
import "../styles/dashboardorganizerpage.scss";

const DashboardPage: React.FC = () => {
  const user = useAppSelector((state) => state.auth.user);
  const navigate = useNavigate();

  // Mock subscription plan - in real app, this would come from user data
  const subscriptionPlan = (user as any)?.subscriptionPlan || "free";
  
  const getPlanBadge = () => {
    switch (subscriptionPlan) {
      case "pro":
        return {
          icon: <Sparkles size={16} />,
          label: "Pro",
          color: "#667eea",
          gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        };
      case "premium":
        return {
          icon: <Crown size={16} />,
          label: "Premium",
          color: "#f59e0b",
          gradient: "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)",
        };
      default:
        return {
          icon: <Zap size={16} />,
          label: "Free",
          color: "#6b7280",
          gradient: "linear-gradient(135deg, #6b7280 0%, #9ca3af 100%)",
        };
    }
  };

  const planBadge = getPlanBadge();

  // Mock data - Stats
  const stats = [
    {
      id: "tickets",
      title: "Tổng số vé đã mua",
      value: "8",
      icon: <Ticket size={28} />,
      color: "#667eea",
    },
    {
      id: "events",
      title: "Sự kiện đã tham gia",
      value: "5",
      icon: <Calendar size={28} />,
      color: "#10b981",
    },
    {
      id: "spent",
      title: "Tổng tiền đã chi",
      value: "2.800.000",
      currency: "đ",
      icon: <DollarSign size={28} />,
      color: "#f59e0b",
    },
    {
      id: "upcoming",
      title: "Sự kiện sắp tới",
      value: "2",
      icon: <CalendarIcon size={28} />,
      color: "#ec4899",
    },
  ];

  const handleQuickAction = (action: string) => {
    switch (action) {
      case "buy-tickets":
        navigate("/events");
        break;
      case "view-tickets":
        navigate("/dashboard/tickets");
        break;
      case "create-event":
        navigate("/dashboard/events");
        break;
      default:
        break;
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <div className="welcome-section">
          <div className="header-top">
            <h1>👋 Chào mừng trở lại, {user?.fullName || user?.name || "Organizer"}!</h1>
            <div
              className="subscription-badge"
              style={{ background: planBadge.gradient }}
              onClick={() => navigate("/pricing")}
            >
              {planBadge.icon}
              <span>{planBadge.label}</span>
              {subscriptionPlan !== "premium" && (
                <span className="upgrade-text">Nâng cấp</span>
              )}
            </div>
          </div>
          <p className="subtitle">
            Quản lý và theo dõi sự kiện của bạn ngay tại đây.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        {stats.map((stat) => (
          <div
            key={stat.id}
            className="stat-card"
            style={{ "--card-color": stat.color } as React.CSSProperties}
          >
            <div className="stat-icon">{stat.icon}</div>
            <div className="stat-content">
              <h3 className="stat-title">{stat.title}</h3>
              <div className="stat-value-wrapper">
                <span className="stat-value">{stat.value}</span>
                {stat.currency && (
                  <span className="stat-currency">{stat.currency}</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="quick-actions-section">
        <h2 className="section-title">Thao tác nhanh</h2>
        <div className="quick-actions">
          <button
            className="quick-action-btn primary"
            onClick={() => handleQuickAction("buy-tickets")}
          >
            <Plus size={20} />
            <span>Mua vé</span>
          </button>
          <button
            className="quick-action-btn"
            onClick={() => handleQuickAction("view-tickets")}
          >
            <Eye size={20} />
            <span>Xem vé</span>
          </button>
          <button
            className="quick-action-btn"
            onClick={() => handleQuickAction("create-event")}
          >
            <CalendarIcon size={20} />
            <span>Tạo sự kiện</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
