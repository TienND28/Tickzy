import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Zap, Crown, ChevronDown } from "lucide-react";
import "./UpgradePage.scss";

export type SubscriptionPlan = "free" | "pro";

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
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const plans: Plan[] = [
    {
      id: "free",
      name: "Free",
      price: "0",
      priceYearly: "0",
      description: "Hoàn toàn miễn phí để bắt đầu",
      icon: <Zap size={32} />,
      color: "#667eea",
      gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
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
      icon: <Crown size={32} />,
      color: "#fbbf24",
      gradient: "linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)",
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
              className="plan-card"
            >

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
                {plan.id === "free" ? "Đang sử dụng" : "Nâng cấp ngay"}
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
            {[
              {
                question: "Tôi có thể thay đổi gói bất cứ lúc nào không?",
                answer: "Có, bạn có thể nâng cấp hoặc hạ cấp gói bất cứ lúc nào. Khi nâng cấp, bạn sẽ được tính phí theo tỷ lệ phần còn lại của chu kỳ thanh toán hiện tại. Khi hạ cấp, thay đổi sẽ có hiệu lực vào đầu chu kỳ thanh toán tiếp theo. Tất cả thay đổi đều được xử lý tự động và bạn sẽ nhận được email xác nhận."
              },
              {
                question: "Thanh toán được xử lý như thế nào?",
                answer: "Chúng tôi chấp nhận thanh toán qua nhiều phương thức: thẻ tín dụng (Visa, Mastercard, JCB), thẻ ghi nợ nội địa, và các ví điện tử phổ biến (MoMo, ZaloPay, VNPay). Tất cả giao dịch được xử lý an toàn qua cổng thanh toán bảo mật với mã hóa SSL 256-bit. Thông tin thẻ của bạn không được lưu trữ trên hệ thống của chúng tôi."
              },
              {
                question: "Có chính sách hoàn tiền không?",
                answer: "Có, chúng tôi có chính sách hoàn tiền trong vòng 30 ngày kể từ ngày thanh toán nếu bạn không hài lòng với dịch vụ. Bạn chỉ cần gửi yêu cầu hoàn tiền qua email hoặc trong phần cài đặt tài khoản. Tiền sẽ được hoàn về phương thức thanh toán ban đầu trong vòng 5-7 ngày làm việc."
              },
              {
                question: "Gói Free có giới hạn gì không?",
                answer: "Gói Free cho phép bạn mua vé sự kiện không giới hạn, xem thông tin sự kiện chi tiết, quản lý profile cá nhân, nhận thông báo cơ bản và hỗ trợ qua email. Tuy nhiên, bạn không thể tạo sự kiện hoặc sử dụng các tính năng dành cho người tổ chức. Để tạo sự kiện, bạn cần nâng cấp lên gói Pro."
              },
              {
                question: "Gói Pro có những tính năng gì?",
                answer: "Gói Pro bao gồm tất cả tính năng của gói Free, cộng thêm: tạo sự kiện không giới hạn, analytics dashboard cơ bản để theo dõi số liệu bán vé, QR code check-in cho người tham dự, email marketing cơ bản để gửi thông báo, hỗ trợ ưu tiên qua email và chat, và export dữ liệu CSV để phân tích."
              },
              {
                question: "Tôi có thể hủy gói đăng ký không?",
                answer: "Có, bạn có thể hủy gói đăng ký bất cứ lúc nào trong phần cài đặt tài khoản. Khi hủy, gói của bạn sẽ vẫn hoạt động đến hết chu kỳ thanh toán hiện tại. Sau đó, tài khoản của bạn sẽ tự động chuyển về gói Free. Bạn sẽ không bị tính phí cho các chu kỳ tiếp theo."
              },
              {
                question: "Có giảm giá cho thanh toán theo năm không?",
                answer: "Có, khi thanh toán theo năm, bạn sẽ được giảm 17% so với thanh toán theo tháng. Ví dụ: Gói Pro thanh toán theo tháng là 199.000đ/tháng, nhưng thanh toán theo năm chỉ còn 1.990.000đ/năm (tương đương 165.833đ/tháng). Điều này giúp bạn tiết kiệm đáng kể chi phí."
              },
              {
                question: "Tôi có thể dùng thử gói Pro không?",
                answer: "Hiện tại chúng tôi không có chương trình dùng thử miễn phí, nhưng bạn có thể yên tâm với chính sách hoàn tiền 30 ngày. Nếu bạn không hài lòng với gói Pro trong 30 ngày đầu, chúng tôi sẽ hoàn lại 100% số tiền đã thanh toán. Đây là cách tốt nhất để bạn trải nghiệm đầy đủ các tính năng."
              }
            ].map((faq, index) => (
              <div
                key={index}
                className={`faq-item ${openFaqIndex === index ? "active" : ""}`}
              >
                <div
                  className="faq-question"
                  onClick={() => setOpenFaqIndex(openFaqIndex === index ? null : index)}
                >
                  <h3>{faq.question}</h3>
                  <ChevronDown
                    size={20}
                    className={`faq-chevron ${openFaqIndex === index ? "rotate" : ""}`}
                  />
                </div>
                <div className={`faq-answer ${openFaqIndex === index ? "open" : ""}`}>
                  <p>{faq.answer}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingPage;

