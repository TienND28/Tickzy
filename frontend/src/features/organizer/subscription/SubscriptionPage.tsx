import React from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "../../../hooks/reduxHooks";
import { Crown, Sparkles, Zap, CreditCard, Settings } from "lucide-react";
import "./SubscriptionPage.scss";
import type { SubscriptionPlan } from "../../../pages/PricingPage";

const SubscriptionPage: React.FC = () => {
  const user = useAppSelector((state) => state.auth.user);
  const navigate = useNavigate();
  
  // Mock subscription data - in real app, this would come from API
  const currentPlan: SubscriptionPlan = (user as any)?.subscriptionPlan || "free";
  const subscriptionEndDate = (user as any)?.subscriptionEndDate || null;
  const isActive = subscriptionEndDate ? new Date(subscriptionEndDate) > new Date() : true;

  const planDetails = {
    free: {
      name: "Free",
      icon: <Zap size={24} />,
      color: "#6b7280",
      gradient: "linear-gradient(135deg, #6b7280 0%, #9ca3af 100%)",
      price: "0",
      period: "Miễn phí",
    },
    pro: {
      name: "Pro",
      icon: <Sparkles size={24} />,
      color: "#667eea",
      gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      price: "199.000",
      period: "tháng",
    },
    premium: {
      name: "Premium",
      icon: <Crown size={24} />,
      color: "#f59e0b",
      gradient: "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)",
      price: "499.000",
      period: "tháng",
    },
  };

  const currentPlanDetail = planDetails[currentPlan];

  const handleUpgrade = () => {
    navigate("/pricing");
  };

  const handleManageBilling = () => {
    // In real app, this would open payment/billing management
    console.log("Manage billing");
  };

  return (
    <div className="subscription-page">
      <h1 className="page-title">Quản lý gói đăng ký</h1>

      {/* Current Plan Card */}
      <div className="current-plan-card" style={{ background: currentPlanDetail.gradient }}>
        <div className="plan-icon-wrapper">
          {currentPlanDetail.icon}
        </div>
        <div className="plan-info">
          <h2 className="plan-name">{currentPlanDetail.name}</h2>
          <p className="plan-status">
            {isActive ? (
              <>
                <span className="status-dot active"></span>
                Đang hoạt động
              </>
            ) : (
              <>
                <span className="status-dot inactive"></span>
                Đã hết hạn
              </>
            )}
          </p>
          {subscriptionEndDate && (
            <p className="plan-expiry">
              Hết hạn: {new Date(subscriptionEndDate).toLocaleDateString("vi-VN")}
            </p>
          )}
        </div>
        <div className="plan-price">
          <span className="price-value">{currentPlanDetail.price}</span>
          {currentPlanDetail.price !== "0" && (
            <span className="price-period">đ/{currentPlanDetail.period}</span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="subscription-actions">
        {currentPlan === "free" ? (
          <button className="upgrade-button" onClick={handleUpgrade}>
            <Crown size={20} />
            Nâng cấp ngay
          </button>
        ) : (
          <>
            <button className="action-button secondary" onClick={handleManageBilling}>
              <CreditCard size={20} />
              Quản lý thanh toán
            </button>
            <button className="action-button" onClick={handleUpgrade}>
              <Settings size={20} />
              Thay đổi gói
            </button>
          </>
        )}
      </div>

      {/* Plan Features Comparison */}
      <div className="features-section">
        <h2 className="section-title">So sánh các gói</h2>
        <div className="features-table">
          <div className="table-header">
            <div className="feature-name">Tính năng</div>
            <div className="plan-column">Free</div>
            <div className="plan-column">Pro</div>
            <div className="plan-column">Premium</div>
          </div>

          {[
            { feature: "Mua vé không giới hạn", free: true, pro: true, premium: true },
            { feature: "Tạo sự kiện", free: false, pro: true, premium: true },
            { feature: "Analytics cơ bản", free: false, pro: true, premium: true },
            { feature: "QR Code check-in", free: false, pro: true, premium: true },
            { feature: "Advanced Analytics", free: false, pro: false, premium: true },
            { feature: "Custom Branding", free: false, pro: false, premium: true },
            { feature: "API Access", free: false, pro: false, premium: true },
            { feature: "Hỗ trợ 24/7", free: false, pro: false, premium: true },
          ].map((row, index) => (
            <div key={index} className="table-row">
              <div className="feature-name">{row.feature}</div>
              <div className="plan-column">
                {row.free ? "✓" : "—"}
              </div>
              <div className="plan-column">
                {row.pro ? "✓" : "—"}
              </div>
              <div className="plan-column">
                {row.premium ? "✓" : "—"}
              </div>
            </div>
          ))}
        </div>

        <button className="view-all-plans-button" onClick={() => navigate("/pricing")}>
          Xem tất cả các gói và giá
        </button>
      </div>
    </div>
  );
};

export default SubscriptionPage;

