import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Crown, Zap, Sparkles, ArrowLeft } from "lucide-react";
import "../styles/PricingPage.scss";

export type SubscriptionPlan = "free" | "pro" | "premium";

interface Plan {
  id: SubscriptionPlan;
  name: string;
  price: string;
  priceYearly: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  gradient: string;
  features: string[];
  popular?: boolean;
}

const PricingPage: React.FC = () => {
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");

  const plans: Plan[] = [
    {
      id: "free",
      name: "Free",
      price: "0",
      priceYearly: "0",
      description: "Hoàn toàn miễn phí để bắt đầu",
      icon: <Zap size={32} />,
      color: "#6b7280",
      gradient: "linear-gradient(135deg, #6b7280 0%, #9ca3af 100%)",
      features: [
        "Mua vé sự kiện không giới hạn",
        "Xem thông tin sự kiện chi tiết",
        "Quản lý profile cá nhân",
        "Thông báo cơ bản",
        "Hỗ trợ qua email",
      ],
    },
    {
      id: "pro",
      name: "Pro",
      price: "199.000",
      priceYearly: "1.990.000",
      description: "Dành cho người tổ chức sự kiện",
      icon: <Sparkles size={32} />,
      color: "#667eea",
      gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      popular: true,
      features: [
        "Tất cả tính năng Free",
        "Tạo sự kiện không giới hạn",
        "Analytics dashboard cơ bản",
        "QR code check-in",
        "Email marketing cơ bản",
        "Hỗ trợ ưu tiên",
        "Export dữ liệu CSV",
      ],
    },
    {
      id: "premium",
      name: "Premium",
      price: "499.000",
      priceYearly: "4.990.000",
      description: "Giải pháp hoàn chỉnh cho doanh nghiệp",
      icon: <Crown size={32} />,
      color: "#f59e0b",
      gradient: "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)",
      features: [
        "Tất cả tính năng Pro",
        "Advanced analytics & reports",
        "Custom branding cho sự kiện",
        "API access",
        "White-label options",
        "Hỗ trợ 24/7",
        "Priority ticket sales",
        "Early access features",
        "Team collaboration",
      ],
    },
  ];

  const handleSelectPlan = (planId: SubscriptionPlan) => {
    // In real app, this would call API to upgrade subscription
    console.log(`Selected plan: ${planId}`);
    // For now, just navigate back to dashboard
    navigate("/dashboard");
  };

  return (
    <div className="pricing-page">
      <div className="pricing-container">
        {/* Back Button */}
        <button className="back-to-dashboard-btn" onClick={() => navigate("/dashboard")}>
          <ArrowLeft size={20} />
          <span>Quay lại Dashboard</span>
        </button>

        {/* Header */}
        <div className="pricing-header">
          <h1 className="pricing-title">Chọn gói phù hợp với bạn</h1>
          <p className="pricing-subtitle">
            Nâng cấp để mở khóa toàn bộ tiềm năng của bạn
          </p>

          {/* Billing Cycle Toggle */}
          <div className="billing-toggle">
            <span className={billingCycle === "monthly" ? "active" : ""}>Tháng</span>
            <button
              className="toggle-switch"
              onClick={() =>
                setBillingCycle(billingCycle === "monthly" ? "yearly" : "monthly")
              }
            >
              <div
                className={`toggle-slider ${billingCycle === "yearly" ? "yearly" : ""}`}
              ></div>
            </button>
            <span className={billingCycle === "yearly" ? "active" : ""}>Năm</span>
            {billingCycle === "yearly" && (
              <span className="discount-badge">Tiết kiệm 17%</span>
            )}
          </div>
        </div>

        {/* Plans Grid */}
        <div className="plans-grid">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`plan-card ${plan.popular ? "popular" : ""}`}
            >
              {plan.popular && (
                <div className="popular-badge">Phổ biến nhất</div>
              )}

              <div className="plan-header">
                <div className="plan-icon" style={{ background: plan.gradient }}>
                  {plan.icon}
                </div>
                <h2 className="plan-name">{plan.name}</h2>
                <p className="plan-description">{plan.description}</p>
              </div>

              <div className="plan-pricing">
                <div className="price-wrapper">
                  <span className="price-value">
                    {billingCycle === "monthly" ? plan.price : plan.priceYearly}
                  </span>
                  <span className="price-currency">đ</span>
                  {plan.id !== "free" && (
                    <span className="price-period">
                      /{billingCycle === "monthly" ? "tháng" : "năm"}
                    </span>
                  )}
                </div>
                {plan.id !== "free" && billingCycle === "yearly" && (
                  <p className="price-savings">
                    Tiết kiệm{" "}
                    {(
                      (parseInt(plan.price.replace(/\./g, "")) * 12 -
                        parseInt(plan.priceYearly.replace(/\./g, ""))) /
                      (parseInt(plan.price.replace(/\./g, "")) * 12)
                    ).toFixed(0)}
                    %
                  </p>
                )}
              </div>

              <button
                className={`plan-button ${plan.id === "free" ? "free" : "upgrade"}`}
                onClick={() => handleSelectPlan(plan.id)}
                style={
                  plan.id !== "free"
                    ? { background: plan.gradient }
                    : undefined
                }
              >
                {plan.id === "free" ? "Sử dụng miễn phí" : "Nâng cấp ngay"}
              </button>

              <div className="plan-features">
                <h3 className="features-title">Tính năng bao gồm:</h3>
                <ul className="features-list">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="feature-item">
                      <Check size={18} className="check-icon" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="pricing-faq">
          <h2 className="faq-title">Câu hỏi thường gặp</h2>
          <div className="faq-list">
            <div className="faq-item">
              <h3>Tôi có thể thay đổi gói bất cứ lúc nào không?</h3>
              <p>
                Có, bạn có thể nâng cấp hoặc hạ cấp gói bất cứ lúc nào. Thay đổi
                sẽ có hiệu lực ngay lập tức.
              </p>
            </div>
            <div className="faq-item">
              <h3>Thanh toán được xử lý như thế nào?</h3>
              <p>
                Chúng tôi chấp nhận thanh toán qua thẻ tín dụng, thẻ ghi nợ và
                ví điện tử. Thanh toán được xử lý an toàn qua cổng thanh toán
                bảo mật.
              </p>
            </div>
            <div className="faq-item">
              <h3>Có chính sách hoàn tiền không?</h3>
              <p>
                Có, chúng tôi có chính sách hoàn tiền trong vòng 30 ngày nếu
                bạn không hài lòng với dịch vụ.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingPage;

