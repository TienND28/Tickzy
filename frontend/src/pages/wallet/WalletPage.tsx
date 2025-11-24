import React, { useState, useEffect } from "react";
import { useAppSelector } from "../../hooks/reduxHooks";
import { Wallet, ArrowDownCircle, ArrowUpCircle, History, Plus, TrendingUp, CreditCard, Eye, EyeOff } from "lucide-react";
import PaymentLogos from "../../components/payment/PaymentLogos";
import PaymentModal from "../../components/payment/PaymentModal";
import VNPayModal from "../../components/payment/VNPayModal";
import "./WalletPage.scss";

interface Transaction {
  id: string;
  type: "deposit" | "withdraw" | "transfer" | "receive";
  amount: number;
  description: string;
  date: string;
  status: "completed" | "pending" | "failed";
}

const WalletPage: React.FC = () => {
  const user = useAppSelector((state) => state.auth.user);
  const [activeTab, setActiveTab] = useState<"deposit" | "withdraw" | "history">("deposit");
  const [depositAmount, setDepositAmount] = useState<string>("");
  const [withdrawAmount, setWithdrawAmount] = useState<string>("");
  const [bankName, setBankName] = useState<string>("");
  const [accountNumber, setAccountNumber] = useState<string>("");
  const [accountHolderName, setAccountHolderName] = useState<string>("");
  const [withdrawNote, setWithdrawNote] = useState<string>("");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showVNPayModal, setShowVNPayModal] = useState(false);
  const [isBalanceVisible, setIsBalanceVisible] = useState<boolean>(true);
  const [imageError, setImageError] = useState<boolean>(false);
  
  // Reset image error khi component mount để thử load lại hình ảnh
  useEffect(() => {
    setImageError(false);
  }, []);

  // Lấy số dư từ localStorage hoặc cập nhật lên 100 triệu một lần
  const getBalance = (): number => {
    const balanceStr = localStorage.getItem("wallet_balance");
    const defaultBalance = 100000000; // 100 triệu
    
    if (balanceStr) {
      const currentBalance = parseFloat(balanceStr);
      // Nếu số dư hiện tại < 100 triệu, cập nhật lên 100 triệu một lần
      if (currentBalance < defaultBalance) {
        localStorage.setItem("wallet_balance", defaultBalance.toString());
        return defaultBalance;
      }
      // Nếu đã >= 100 triệu, giữ nguyên số dư
      return currentBalance;
    }
    
    // Nếu chưa có số dư, set mặc định 100 triệu
    localStorage.setItem("wallet_balance", defaultBalance.toString());
    return defaultBalance;
  };
  
  const [balance, setBalance] = useState<number>(getBalance());
  
  // Cập nhật số dư khi component mount hoặc khi có thay đổi
  useEffect(() => {
    const updateBalance = () => {
      setBalance(getBalance());
    };
    
    // Lắng nghe sự kiện storage để cập nhật số dư khi có thay đổi từ tab khác
    window.addEventListener("storage", updateBalance);
    
    // Kiểm tra lại số dư mỗi giây (để đồng bộ với các tab khác)
    const interval = setInterval(updateBalance, 1000);
    
    return () => {
      window.removeEventListener("storage", updateBalance);
      clearInterval(interval);
    };
  }, []);
  const transactions: Transaction[] = [
    {
      id: "1",
      type: "deposit",
      amount: 2000000,
      description: "Nạp tiền qua VNPay",
      date: "15/12/2025 14:30",
      status: "completed"
    },
    {
      id: "2",
      type: "transfer",
      amount: -500000,
      description: "Chuyển tiền cho Nguyễn Văn A",
      date: "14/12/2025 10:15",
      status: "completed"
    },
    {
      id: "3",
      type: "receive",
      amount: 1000000,
      description: "Nhận tiền từ Trần Thị B",
      date: "13/12/2025 16:45",
      status: "completed"
    },
    {
      id: "4",
      type: "deposit",
      amount: 3000000,
      description: "Nạp tiền qua VietQR",
      date: "12/12/2025 09:20",
      status: "completed"
    },
    {
      id: "5",
      type: "withdraw",
      amount: -1500000,
      description: "Rút tiền về tài khoản ngân hàng",
      date: "11/12/2025 11:30",
      status: "pending"
    }
  ];

  const handleDeposit = () => {
    if (!depositAmount || parseFloat(depositAmount) <= 0) {
      alert("Vui lòng nhập số tiền hợp lệ");
      return;
    }
    if (!selectedPaymentMethod) {
      alert("Vui lòng chọn phương thức thanh toán");
      return;
    }
    
    // Nếu chọn VNPay thì hiển thị VNPayModal
    if (selectedPaymentMethod === "vnpay") {
      setShowVNPayModal(true);
      return;
    }
    
    // Nếu chọn VietQR, ShopeePay, hoặc Zalopay thì hiển thị PaymentModal
    if (selectedPaymentMethod === "vietqr" || selectedPaymentMethod === "shopeepay" || selectedPaymentMethod === "zalopay") {
      setShowPaymentModal(true);
      return;
    }
  };

  const handleWithdraw = () => {
    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
      alert("Vui lòng nhập số tiền hợp lệ");
      return;
    }
    if (parseFloat(withdrawAmount) > balance) {
      alert("Số dư không đủ");
      return;
    }
    if (!bankName) {
      alert("Vui lòng chọn ngân hàng");
      return;
    }
    if (!accountNumber || accountNumber.trim().length < 8) {
      alert("Vui lòng nhập số tài khoản hợp lệ (tối thiểu 8 số)");
      return;
    }
    if (!accountHolderName || accountHolderName.trim().length < 2) {
      alert("Vui lòng nhập tên chủ tài khoản");
      return;
    }
    // Xử lý rút tiền
    alert(`Đang xử lý rút tiền ${parseFloat(withdrawAmount).toLocaleString("vi-VN")} ₫ về ${bankName} - ${accountNumber}`);
    setWithdrawAmount("");
    setBankName("");
    setAccountNumber("");
    setAccountHolderName("");
    setWithdrawNote("");
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "deposit":
        return <ArrowDownCircle className="icon deposit" />;
      case "withdraw":
        return <ArrowUpCircle className="icon withdraw" />;
      case "receive":
        return <TrendingUp className="icon receive" />;
      default:
        return <Wallet className="icon" />;
    }
  };

  const getTransactionLabel = (type: string) => {
    switch (type) {
      case "deposit":
        return "Nạp tiền";
      case "withdraw":
        return "Rút tiền";
      case "receive":
        return "Nhận tiền";
      default:
        return "Giao dịch";
    }
  };

  return (
    <div className="wallet-page">
      <div className="wallet-container">
        {/* Header Section */}
        <div className="wallet-header">
          <div className="header-content">
            <div className="header-icon">
              {!imageError ? (
                <img 
                  src={`${process.env.PUBLIC_URL || ''}/logo%20wallet.png`}
                  alt="Ví của tôi" 
                  className="wallet-image"
                  onLoad={() => {
                    console.log("✅ Wallet image loaded successfully");
                  }}
                  onError={(e) => {
                    console.error("❌ Failed to load wallet image:", e);
                    console.log("💡 Please ensure 'logo wallet.png' is in frontend/public/ folder");
                    setImageError(true);
                  }}
                />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>
                  <Wallet size={48} />
                </div>
              )}
            </div>
            <div className="header-text">
              <h1>Ví của tôi</h1>
              <p>Quản lý tài chính của bạn một cách dễ dàng</p>
            </div>
          </div>
        </div>

        {/* Balance Card */}
        <div className="balance-card">
          <div className="balance-header">
            <span className="balance-label">Số dư hiện tại</span>
            <button 
              className="eye-toggle" 
              title={isBalanceVisible ? "Ẩn số dư" : "Hiện số dư"}
              onClick={() => setIsBalanceVisible(!isBalanceVisible)}
            >
              {isBalanceVisible ? <Eye size={20} /> : <EyeOff size={20} />}
            </button>
          </div>
          <div className="balance-amount">
            {isBalanceVisible ? `${balance.toLocaleString("vi-VN")} ₫` : "**** ₫"}
          </div>
          <div className="balance-footer">
            <div className="balance-stat">
              <span className="stat-label">Tổng nạp</span>
              <span className="stat-value">10.000.000 ₫</span>
            </div>
            <div className="balance-stat">
              <span className="stat-label">Tổng chi</span>
              <span className="stat-value">5.000.000 ₫</span>
            </div>
          </div>
        </div>

        {/* Action Tabs */}
        <div className="action-tabs">
          <button
            className={`tab-button ${activeTab === "deposit" ? "active" : ""}`}
            onClick={() => setActiveTab("deposit")}
          >
            <Plus size={20} />
            <span>Nạp tiền</span>
          </button>
          <button
            className={`tab-button ${activeTab === "withdraw" ? "active" : ""}`}
            onClick={() => setActiveTab("withdraw")}
          >
            <ArrowUpCircle size={20} />
            <span>Rút tiền</span>
          </button>
          <button
            className={`tab-button ${activeTab === "history" ? "active" : ""}`}
            onClick={() => setActiveTab("history")}
          >
            <History size={20} />
            <span>Lịch sử</span>
          </button>
        </div>

        {/* Content Section */}
        <div className="wallet-content">
          {/* Deposit Tab */}
          {activeTab === "deposit" && (
            <div className="tab-content deposit-content">
              <div className="content-header">
                <h2>Nạp tiền vào ví</h2>
                <p>Chọn phương thức thanh toán để nạp tiền</p>
              </div>

              <div className="deposit-form">
                <div className="form-group">
                  <label>Số tiền nạp (₫)</label>
                  <input
                    type="number"
                    placeholder="Nhập số tiền"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                  />
                </div>

                <div className="quick-amounts">
                  <button onClick={() => setDepositAmount("100000")}>100.000 ₫</button>
                  <button onClick={() => setDepositAmount("500000")}>500.000 ₫</button>
                  <button onClick={() => setDepositAmount("1000000")}>1.000.000 ₫</button>
                  <button onClick={() => setDepositAmount("2000000")}>2.000.000 ₫</button>
                </div>

                <div className="payment-methods">
                  <h3>Phương thức thanh toán</h3>
                  <div className="method-list">
                    <div 
                      className={`method-item ${selectedPaymentMethod === "vnpay" ? "selected" : ""}`}
                      onClick={() => setSelectedPaymentMethod("vnpay")}
                    >
                      <div className="method-radio">
                        {selectedPaymentMethod === "vnpay" && <div className="radio-dot" />}
                      </div>
                      <div className="method-logo">
                        <PaymentLogos methodId="vnpay" />
                      </div>
                      <span className="method-name">VNPAY/Ứng dụng ngân hàng</span>
                    </div>
                    <div 
                      className={`method-item ${selectedPaymentMethod === "vietqr" ? "selected" : ""}`}
                      onClick={() => setSelectedPaymentMethod("vietqr")}
                    >
                      <div className="method-radio">
                        {selectedPaymentMethod === "vietqr" && <div className="radio-dot" />}
                      </div>
                      <div className="method-logo">
                        <PaymentLogos methodId="vietqr" />
                      </div>
                      <span className="method-name">VietQR</span>
                    </div>
                    <div 
                      className={`method-item ${selectedPaymentMethod === "shopeepay" ? "selected" : ""}`}
                      onClick={() => setSelectedPaymentMethod("shopeepay")}
                    >
                      <div className="method-radio">
                        {selectedPaymentMethod === "shopeepay" && <div className="radio-dot" />}
                      </div>
                      <div className="method-logo">
                        <PaymentLogos methodId="shopeepay" />
                      </div>
                      <span className="method-name">ShopeePay</span>
                    </div>
                    <div 
                      className={`method-item ${selectedPaymentMethod === "zalopay" ? "selected" : ""}`}
                      onClick={() => setSelectedPaymentMethod("zalopay")}
                    >
                      <div className="method-radio">
                        {selectedPaymentMethod === "zalopay" && <div className="radio-dot" />}
                      </div>
                      <div className="method-logo">
                        <PaymentLogos methodId="zalopay" />
                      </div>
                      <span className="method-name">Zalopay</span>
                    </div>
                  </div>
                </div>

                <button className="submit-btn primary" onClick={handleDeposit}>
                  Nạp tiền ngay
                </button>
              </div>
            </div>
          )}

          {/* Withdraw Tab */}
          {activeTab === "withdraw" && (
            <div className="tab-content withdraw-content">
              <div className="content-header">
                <h2>Rút tiền về tài khoản ngân hàng</h2>
                <p>Rút tiền từ ví về tài khoản ngân hàng của bạn</p>
              </div>

              <div className="withdraw-form">
                <div className="form-group">
                  <label>Số tiền rút (₫)</label>
                  <input
                    type="number"
                    placeholder="Nhập số tiền"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                  />
                  <div className="balance-info">
                    Số dư khả dụng: {balance.toLocaleString("vi-VN")} ₫
                  </div>
                </div>

                <div className="quick-amounts">
                  <button onClick={() => setWithdrawAmount("500000")}>500.000 ₫</button>
                  <button onClick={() => setWithdrawAmount("1000000")}>1.000.000 ₫</button>
                  <button onClick={() => setWithdrawAmount("2000000")}>2.000.000 ₫</button>
                  <button onClick={() => setWithdrawAmount(balance.toString())}>Tất cả</button>
                </div>

                <div className="form-group">
                  <label>Ngân hàng</label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  >
                    <option value="">Chọn ngân hàng</option>
                    <option value="Vietcombank">Vietcombank (VCB)</option>
                    <option value="Vietinbank">Vietinbank (CTG)</option>
                    <option value="BIDV">BIDV</option>
                    <option value="Agribank">Agribank</option>
                    <option value="Techcombank">Techcombank (TCB)</option>
                    <option value="ACB">ACB</option>
                    <option value="VPBank">VPBank</option>
                    <option value="TPBank">TPBank</option>
                    <option value="MBBank">MBBank</option>
                    <option value="Sacombank">Sacombank</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Số tài khoản</label>
                  <input
                    type="text"
                    placeholder="Nhập số tài khoản ngân hàng"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                    maxLength={20}
                  />
                </div>

                <div className="form-group">
                  <label>Tên chủ tài khoản</label>
                  <input
                    type="text"
                    placeholder="Nhập tên chủ tài khoản (viết hoa, không dấu)"
                    value={accountHolderName}
                    onChange={(e) => setAccountHolderName(e.target.value.toUpperCase())}
                  />
                </div>

                <div className="form-group">
                  <label>Ghi chú (tùy chọn)</label>
                  <textarea
                    placeholder="Nhập ghi chú..."
                    value={withdrawNote}
                    onChange={(e) => setWithdrawNote(e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="withdraw-info">
                  <div className="info-item">
                    <span className="info-label">Phí giao dịch:</span>
                    <span className="info-value">Miễn phí</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Thời gian xử lý:</span>
                    <span className="info-value">1-3 ngày làm việc</span>
                  </div>
                </div>

                <button className="submit-btn primary" onClick={handleWithdraw}>
                  <CreditCard size={20} />
                  Rút tiền ngay
                </button>
              </div>
            </div>
          )}

          {/* History Tab */}
          {activeTab === "history" && (
            <div className="tab-content history-content">
              <div className="content-header">
                <h2>Lịch sử giao dịch</h2>
                <p>Tất cả các giao dịch của bạn</p>
              </div>

              <div className="transactions-list">
                {transactions.length === 0 ? (
                  <div className="empty-state">
                    <History size={48} />
                    <p>Chưa có giao dịch nào</p>
                  </div>
                ) : (
                  transactions.map((transaction) => (
                    <div key={transaction.id} className="transaction-item">
                      <div className="transaction-icon">
                        {getTransactionIcon(transaction.type)}
                      </div>
                      <div className="transaction-details">
                        <div className="transaction-header">
                          <span className="transaction-type">
                            {getTransactionLabel(transaction.type)}
                          </span>
                          <span className={`transaction-amount ${transaction.amount > 0 ? "positive" : "negative"}`}>
                            {transaction.amount > 0 ? "+" : ""}
                            {transaction.amount.toLocaleString("vi-VN")} ₫
                          </span>
                        </div>
                        <div className="transaction-footer">
                          <span className="transaction-description">{transaction.description}</span>
                          <span className="transaction-date">{transaction.date}</span>
                        </div>
                        <div className="transaction-status">
                          <span className={`status-badge ${transaction.status}`}>
                            {transaction.status === "completed" ? "Hoàn thành" : 
                             transaction.status === "pending" ? "Đang xử lý" : "Thất bại"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false);
            // Có thể reset form hoặc giữ lại thông tin
          }}
          paymentMethod={selectedPaymentMethod as "vietqr" | "shopeepay" | "zalopay"}
          totalAmount={parseFloat(depositAmount) || 0}
          orderCode={`DEPOSIT-${Date.now()}`}
        />
      )}

      {/* VNPay Modal */}
      {showVNPayModal && (
        <VNPayModal
          isOpen={showVNPayModal}
          onClose={() => {
            setShowVNPayModal(false);
            // Có thể reset form hoặc giữ lại thông tin
          }}
          totalAmount={parseFloat(depositAmount) || 0}
          orderCode={`DEPOSIT-${Date.now()}`}
        />
      )}
    </div>
  );
};

export default WalletPage;

