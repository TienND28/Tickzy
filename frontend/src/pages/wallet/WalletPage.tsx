import React, { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAppSelector } from "../../hooks/reduxHooks";
import { Wallet, ArrowDownCircle, ArrowUpCircle, History, Plus, TrendingUp, CreditCard, Eye, EyeOff, RefreshCw } from "lucide-react";
import walletService, { WalletInfo } from "../../services/walletService";
import "./WalletPage.scss";

interface Transaction {
  id: string;
  type: "deposit" | "withdraw" | "transfer" | "receive" | "purchase" | "refund" | "payout" | "withdrawal";
  amount: number;
  description: string;
  date: string;
  status: "completed" | "pending" | "failed" | "cancelled";
}

const MIN_DEPOSIT = 10000;
const MAX_DEPOSIT = 100000000;
const PENDING_ORDER_CODE_KEY = "wallet_pending_order_code";

const normalizeTransactionStatus = (raw?: string): Transaction["status"] => {
  const status = raw?.toLowerCase();
  if (!status) return "pending";
  if (["paid", "completed", "success"].includes(status)) return "completed";
  if (["failed", "error", "cancelled", "canceled"].includes(status)) return "failed";
  return "pending";
};

const WalletPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const [activeTab, setActiveTab] = useState<"deposit" | "withdraw" | "history">("deposit");
  const [depositAmount, setDepositAmount] = useState<string>("");
  const [withdrawAmount, setWithdrawAmount] = useState<string>("");
  const [bankName, setBankName] = useState<string>("");
  const [accountNumber, setAccountNumber] = useState<string>("");
  const [accountHolderName, setAccountHolderName] = useState<string>("");
  const [withdrawNote, setWithdrawNote] = useState<string>("");
  const [isBalanceVisible, setIsBalanceVisible] = useState<boolean>(true);
  const [imageError, setImageError] = useState<boolean>(false);
  const [walletInfo, setWalletInfo] = useState<WalletInfo | null>(null);
  const [balance, setBalance] = useState<number>(0);
  const [isWalletLoading, setIsWalletLoading] = useState<boolean>(true);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [isCreatingDeposit, setIsCreatingDeposit] = useState<boolean>(false);
  const [depositFeedback, setDepositFeedback] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);
  const [pendingOrderCode, setPendingOrderCode] = useState<string>("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isRefreshingBalance, setIsRefreshingBalance] = useState(false);
  const [autoRefreshSeconds, setAutoRefreshSeconds] = useState(0);
  const [isAutoPolling, setIsAutoPolling] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
  const [transactionError, setTransactionError] = useState<string | null>(null);
  const [transactionPage, setTransactionPage] = useState(1);
  const [hasMoreTransactions, setHasMoreTransactions] = useState(true);
  useEffect(() => {
    const savedOrderCode = localStorage.getItem(PENDING_ORDER_CODE_KEY);
    if (savedOrderCode) {
      setPendingOrderCode(savedOrderCode);
      setDepositFeedback({
        type: "info",
        message: "Đang tiếp tục theo dõi giao dịch PayOS trước đó. Vui lòng chờ trong giây lát.",
      });
    }
  }, []);

  useEffect(() => {
    if (pendingOrderCode) {
      localStorage.setItem(PENDING_ORDER_CODE_KEY, pendingOrderCode);
    } else {
      localStorage.removeItem(PENDING_ORDER_CODE_KEY);
    }
  }, [pendingOrderCode]);


  useEffect(() => {
    setImageError(false);
  }, []);

  const refreshWalletInfo = useCallback(async () => {
    if (!isAuthenticated) {
      setWalletInfo(null);
      setBalance(0);
      setWalletError("Bạn cần đăng nhập để sử dụng ví.");
      setIsWalletLoading(false);
      return;
    }

    setIsWalletLoading(true);
    setIsRefreshingBalance(true);
    setWalletError(null);
    try {
      const data = await walletService.getWalletInfo();
      setWalletInfo(data);
      setBalance(data.balance ?? 0);
      setAutoRefreshSeconds(30);
    } catch (error: any) {
      setWalletError(error.message);
    } finally {
      setIsWalletLoading(false);
      setIsRefreshingBalance(false);
    }
  }, [isAuthenticated]);

  const loadTransactionHistory = useCallback(async (page: number = 1, append: boolean = false) => {
    if (!isAuthenticated) {
      setTransactions([]);
      return;
    }

    setIsLoadingTransactions(true);
    setTransactionError(null);
    try {
      const result = await walletService.getTransactionHistory({ page, limit: 20 });
      
      const mappedTransactions: Transaction[] = result.data.map((tx: any) => {
        // Determine transaction type for display
        let displayType: Transaction["type"] = "deposit";
        let displayAmount = tx.amount;
        
        if (tx.type === "deposit" || tx.type === "refund" || tx.type === "payout") {
          displayType = tx.type === "deposit" ? "deposit" : tx.type === "refund" ? "receive" : "receive";
          displayAmount = tx.amount; // Positive for deposits/refunds
        } else if (tx.type === "purchase" || tx.type === "withdrawal") {
          displayType = tx.type === "purchase" ? "withdraw" : "withdraw";
          displayAmount = -tx.amount; // Negative for purchases/withdrawals
        } else if (tx.type === "transfer") {
          // Check if this wallet is sender or receiver
          const walletId = walletInfo?.walletId;
          if (tx.fromWallet?._id === walletId || tx.fromWallet === walletId) {
            displayType = "transfer";
            displayAmount = -tx.amount; // Negative if sending
          } else {
            displayType = "receive";
            displayAmount = tx.amount; // Positive if receiving
          }
        }

        return {
          id: tx._id,
          type: displayType,
          amount: displayAmount,
          description: tx.description || `${tx.type} ${tx.amount.toLocaleString("vi-VN")} VND`,
          date: new Date(tx.createdAt).toLocaleString("vi-VN"),
          status: normalizeTransactionStatus(tx.status),
        };
      });

      if (append) {
        setTransactions((prev) => [...prev, ...mappedTransactions]);
      } else {
        setTransactions(mappedTransactions);
      }

      setHasMoreTransactions(result.pagination.page < result.pagination.totalPages);
      setTransactionPage(page);
    } catch (error: any) {
      setTransactionError(error.message || "Không thể tải lịch sử giao dịch");
      console.error("Error loading transaction history:", error);
    } finally {
      setIsLoadingTransactions(false);
    }
  }, [isAuthenticated, walletInfo?.walletId]);

  const handleNormalizedStatus = useCallback(
    async (normalizedStatus: Transaction["status"]) => {
      if (normalizedStatus === "completed") {
        // ✅ FIXED: Cập nhật status của deposit transaction trong localStorage
        if (pendingOrderCode) {
          const depositTransactionsKey = "wallet_deposit_transactions";
          const existingDeposits = localStorage.getItem(depositTransactionsKey);
          if (existingDeposits) {
            const deposits = JSON.parse(existingDeposits);
            const updatedDeposits = deposits.map((deposit: any) => 
              deposit.orderCode === pendingOrderCode 
                ? { ...deposit, status: "completed", updatedAt: new Date().toISOString() }
                : deposit
            );
            localStorage.setItem(depositTransactionsKey, JSON.stringify(updatedDeposits));
          }
        }
        
        setDepositFeedback({
          type: "success",
          message: "PayOS đã xác nhận giao dịch. Số dư đang được cập nhật...",
        });
        await refreshWalletInfo();
        setPendingOrderCode("");
        setIsAutoPolling(false);
        setStatusMessage(null);
        
        // Refresh transaction history if history tab is active
        if (activeTab === "history") {
          loadTransactionHistory(1, false);
        }
        return true;
      }
      if (normalizedStatus === "failed") {
        // ✅ FIXED: Cập nhật status của deposit transaction trong localStorage
        if (pendingOrderCode) {
          const depositTransactionsKey = "wallet_deposit_transactions";
          const existingDeposits = localStorage.getItem(depositTransactionsKey);
          if (existingDeposits) {
            const deposits = JSON.parse(existingDeposits);
            const updatedDeposits = deposits.map((deposit: any) => 
              deposit.orderCode === pendingOrderCode 
                ? { ...deposit, status: "failed", updatedAt: new Date().toISOString() }
                : deposit
            );
            localStorage.setItem(depositTransactionsKey, JSON.stringify(updatedDeposits));
          }
        }
        
        setDepositFeedback({
          type: "error",
          message: "PayOS báo giao dịch thất bại hoặc đã hủy. Vui lòng thử lại.",
        });
        setPendingOrderCode("");
        setIsAutoPolling(false);
        setStatusMessage(null);
        
        // Refresh transaction history if history tab is active
        if (activeTab === "history") {
          loadTransactionHistory(1, false);
        }
        return true;
      }
      return false;
    },
    [refreshWalletInfo, pendingOrderCode, activeTab, loadTransactionHistory]
  );

  const checkStatusForOrderCode = useCallback(
    async (orderCode: string) => {
      const result = await walletService.checkDepositStatus(orderCode);
      if (!result.found) {
        return { found: false } as const;
      }
      const normalizedStatus = normalizeTransactionStatus(result.status || result.transaction?.status);
      const handled = await handleNormalizedStatus(normalizedStatus);
      return { found: true, normalizedStatus, handled } as const;
    },
    [handleNormalizedStatus]
  );

  useEffect(() => {
    refreshWalletInfo();
  }, [refreshWalletInfo]);

  // Load transaction history when history tab is active
  useEffect(() => {
    if (activeTab === "history" && isAuthenticated) {
      loadTransactionHistory(1, false);
    }
  }, [activeTab, isAuthenticated, loadTransactionHistory]);

  useEffect(() => {
    if (!isAuthenticated) return;
    setAutoRefreshSeconds(30);
    const interval = setInterval(() => {
      setAutoRefreshSeconds((prev) => {
        if (prev <= 1) {
          refreshWalletInfo();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isAuthenticated, refreshWalletInfo]);

  useEffect(() => {
    if (!pendingOrderCode) {
      setIsAutoPolling(false);
      return;
    }
    setIsAutoPolling(true);
    let attempts = 0;
    let stopped = false;

    const checkStatus = async () => {
      if (stopped || !pendingOrderCode) return;
      try {
        const result = await checkStatusForOrderCode(pendingOrderCode);
        if (result?.found) {
          if (result.handled) {
            stopped = true;
            return;
          }
          setStatusMessage("PayOS vẫn đang xử lý giao dịch của bạn, chúng tôi sẽ tiếp tục kiểm tra...");
        }
      } catch (error) {
        console.warn("[WalletPage] Failed to check PayOS status:", error);
      }
      attempts += 1;
      if (attempts >= 12) {
        setIsAutoPolling(false);
        setStatusMessage("Không thể xác minh giao dịch sau nhiều lần thử. Vui lòng bấm 'Làm mới' hoặc liên hệ hỗ trợ nếu số dư chưa cập nhật.");
        stopped = true;
      }
    };

    const poll = setInterval(checkStatus, 10000);
    checkStatus();
    return () => {
      stopped = true;
      clearInterval(poll);
      setIsAutoPolling(false);
    };
  }, [pendingOrderCode, checkStatusForOrderCode]);

  useEffect(() => {
    if (!location.search) return;
    const params = new URLSearchParams(location.search);
    const returnOrderCode = params.get("orderCode") || params.get("order");
    if (!returnOrderCode) return;

    const rawStatus = params.get("status") || params.get("code");
    const loweredStatus = rawStatus?.toLowerCase();

    const cleanPayOSParams = () => {
      const nextParams = new URLSearchParams(location.search);
      ["orderCode", "order", "status", "code", "id", "message"].forEach((key) => nextParams.delete(key));
      const search = nextParams.toString();
      navigate({ pathname: location.pathname, search: search ? `?${search}` : "" }, { replace: true });
    };

    setPendingOrderCode(returnOrderCode);
    setStatusMessage(null);

    if (loweredStatus === "cancelled" || loweredStatus === "canceled") {
      setDepositFeedback({
        type: "error",
        message: "Bạn đã hủy thanh toán trên PayOS. Số dư ví không thay đổi.",
      });
      cleanPayOSParams();
      return;
    }

    setDepositFeedback({
      type: "info",
      message: "PayOS đã chuyển bạn về ví. Đang xác minh trạng thái giao dịch...",
    });

    checkStatusForOrderCode(returnOrderCode)
      .catch((error: any) => {
        console.warn("[WalletPage] Failed to verify PayOS return:", error);
        setStatusMessage(error?.message || "Không thể xác minh giao dịch ngay lúc này. Vui lòng thử lại sau.");
      })
      .finally(() => {
        cleanPayOSParams();
      });
  }, [location.pathname, location.search, navigate, checkStatusForOrderCode]);

  const handleDeposit = async () => {
    setDepositFeedback(null);

    if (!isAuthenticated) {
      setDepositFeedback({ type: "error", message: "Vui lòng đăng nhập để nạp tiền." });
      return;
    }

    const amountNumber = parseFloat(depositAmount);
    if (!amountNumber || amountNumber <= 0) {
      setDepositFeedback({ type: "error", message: "Vui lòng nhập số tiền hợp lệ." });
      return;
    }
    if (amountNumber < MIN_DEPOSIT) {
      setDepositFeedback({ type: "error", message: `Số tiền tối thiểu là ${MIN_DEPOSIT.toLocaleString("vi-VN")} ₫.` });
      return;
    }
    if (amountNumber > MAX_DEPOSIT) {
      setDepositFeedback({ type: "error", message: `Số tiền tối đa là ${MAX_DEPOSIT.toLocaleString("vi-VN")} ₫.` });
      return;
    }

    setIsCreatingDeposit(true);
    try {
      const description = `Nạp tiền vào ví Tickzy`;
      const intent = await walletService.createDepositIntent({ amount: amountNumber, description });
      const orderCode = String(intent.orderCode);
      setPendingOrderCode(orderCode);
      
      // ✅ FIXED: Lưu deposit transaction vào localStorage để có thể hiển thị trong lịch sử
      const depositTransaction = {
        transactionId: intent.transactionId,
        orderCode: orderCode,
        amount: amountNumber,
        description: description,
        status: "pending",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        walletId: walletInfo?.walletId,
      };
      
      const depositTransactionsKey = "wallet_deposit_transactions";
      const existingDeposits = localStorage.getItem(depositTransactionsKey);
      const deposits = existingDeposits ? JSON.parse(existingDeposits) : [];
      deposits.push(depositTransaction);
      localStorage.setItem(depositTransactionsKey, JSON.stringify(deposits));
      
      // Refresh transaction history if history tab is active
      if (activeTab === "history") {
        loadTransactionHistory(1, false);
      }
      setDepositFeedback({
        type: "success",
        message: "Đã mở trang PayOS trong tab mới. Hãy thanh toán và chờ PayOS xác nhận (số dư sẽ tự cập nhật sau vài phút).",
      });
      window.open(intent.checkoutUrl, "_blank", "noopener,noreferrer");
    } catch (error: any) {
      setDepositFeedback({
        type: "error",
        message: error?.message || "Không thể tạo yêu cầu nạp tiền, vui lòng thử lại.",
      });
    } finally {
      setIsCreatingDeposit(false);
    }
  };

  const handleManualStatusCheck = useCallback(async () => {
    if (!pendingOrderCode) return;
    setIsCheckingStatus(true);
    setStatusMessage(null);
    try {
      const result = await checkStatusForOrderCode(pendingOrderCode);
      if (!result?.found) {
        setStatusMessage("Không tìm thấy giao dịch với mã PayOS hiện tại. Vui lòng chờ thêm hoặc tạo lại yêu cầu.");
      } else if (!result.handled) {
        setStatusMessage("PayOS vẫn đang xử lý. Hãy thử lại sau ít phút.");
      }
    } catch (error: any) {
      setStatusMessage(error?.message || "Không thể kiểm tra trạng thái lúc này.");
    } finally {
      setIsCheckingStatus(false);
    }
  }, [pendingOrderCode, checkStatusForOrderCode]);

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
      case "purchase":
      case "withdrawal":
        return <ArrowUpCircle className="icon withdraw" />;
      case "receive":
      case "refund":
      case "payout":
        return <TrendingUp className="icon receive" />;
      case "transfer":
        return <Wallet className="icon transfer" />;
      default:
        return <Wallet className="icon" />;
    }
  };

  const getTransactionLabel = (type: string) => {
    switch (type) {
      case "deposit":
        return "Nạp tiền";
      case "withdraw":
      case "purchase":
        return "Mua vé";
      case "withdrawal":
        return "Rút tiền";
      case "receive":
      case "refund":
        return "Hoàn tiền";
      case "payout":
        return "Nhận tiền";
      case "transfer":
        return "Chuyển tiền";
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
            <div className="balance-actions">
              <button
                className="refresh-balance-btn"
                onClick={refreshWalletInfo}
                disabled={isWalletLoading || isRefreshingBalance}
              >
                {isRefreshingBalance ? (
                  <>
                    <RefreshCw className="spin" size={16} />
                    <span>Đang cập nhật</span>
                  </>
                ) : (
                  <>
                    <RefreshCw size={16} />
                    <span>{autoRefreshSeconds > 0 ? `Làm mới (${autoRefreshSeconds}s)` : "Làm mới"}</span>
                  </>
                )}
              </button>
              <button 
                className="eye-toggle" 
                title={isBalanceVisible ? "Ẩn số dư" : "Hiện số dư"}
                onClick={() => setIsBalanceVisible(!isBalanceVisible)}
              >
                {isBalanceVisible ? <Eye size={20} /> : <EyeOff size={20} />}
              </button>
            </div>
          </div>
          <div className="balance-amount">
            {isWalletLoading
              ? "Đang tải..."
              : (isBalanceVisible ? `${balance.toLocaleString("vi-VN")} ₫` : "**** ₫")}
          </div>
          {walletError && <div className="balance-error">{walletError}</div>}
          <div className="balance-footer">
            <div className="balance-stat">
              <span className="stat-label">Mã ví</span>
              <span className="stat-value">{walletInfo?.walletId || "—"}</span>
            </div>
            <div className="balance-stat">
              <span className="stat-label">Tiền tệ</span>
              <span className="stat-value">{walletInfo?.currency || "VND"}</span>
            </div>
            <div className="balance-stat">
              <span className="stat-label">Cập nhật</span>
              <span className="stat-value">
                {walletInfo?.updatedAt ? new Date(walletInfo.updatedAt).toLocaleString("vi-VN") : "—"}
              </span>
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
                {depositFeedback && (
                  <div className={`status-banner ${depositFeedback.type}`}>
                    {depositFeedback.message}
                  </div>
                )}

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

                <p className="payment-hint">
                  Bấm nút bên dưới để tạo link PayOS (mở tab mới). Sau khi thanh toán thành công, hệ thống sẽ tự cộng tiền vào ví.
                </p>

                <button 
                  className="submit-btn primary" 
                  onClick={handleDeposit}
                  disabled={isCreatingDeposit}
                >
                  {isCreatingDeposit ? "Đang tạo liên kết..." : "Tạo link thanh toán PayOS"}
                </button>

                {pendingOrderCode && (
                  <div className="pending-order-banner">
                    <p>
                      Link PayOS đã được mở trong tab mới. Vui lòng hoàn tất thanh toán và kiểm tra email PayOS.
                    </p>
                    <p>
                      Mã giao dịch PayOS: <strong>{pendingOrderCode}</strong>
                    </p>
                    <div className="pending-actions">
                      <button
                        className="secondary-btn"
                        onClick={handleManualStatusCheck}
                        disabled={isCheckingStatus}
                      >
                        {isCheckingStatus ? "Đang kiểm tra..." : "Tôi đã thanh toán – kiểm tra ngay"}
                      </button>
                      <span>
                        {isAutoPolling
                          ? "Hệ thống đang tự kiểm tra mỗi 10 giây trong 2 phút."
                          : "Nhấn 'Làm mới' nếu số dư chưa cập nhật sau khi PayOS gửi email thành công."}
                      </span>
                      {statusMessage && <div className="status-hint">{statusMessage}</div>}
                    </div>
                  </div>
                )}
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

              {transactionError && (
                <div className="transaction-error">
                  <p>{transactionError}</p>
                  <button onClick={() => loadTransactionHistory(1, false)} className="retry-btn">
                    Thử lại
                  </button>
                </div>
              )}

              <div className="transactions-list">
                {isLoadingTransactions && transactions.length === 0 ? (
                  <div className="empty-state">
                    <RefreshCw size={48} className="spinning" />
                    <p>Đang tải lịch sử giao dịch...</p>
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="empty-state">
                    <History size={48} />
                    <p>Chưa có giao dịch nào</p>
                  </div>
                ) : (
                  <>
                    {transactions.map((transaction) => (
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
                              {Math.abs(transaction.amount).toLocaleString("vi-VN")} ₫
                            </span>
                          </div>
                          <div className="transaction-footer">
                            <span className="transaction-description">{transaction.description}</span>
                            <span className="transaction-date">{transaction.date}</span>
                          </div>
                          <div className="transaction-status">
                            <span className={`status-badge ${transaction.status}`}>
                              {transaction.status === "completed" ? "Hoàn thành" : 
                               transaction.status === "pending" ? "Đang xử lý" : 
                               transaction.status === "cancelled" ? "Đã hủy" : "Thất bại"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                    {hasMoreTransactions && !isLoadingTransactions && (
                      <div className="load-more-container">
                        <button 
                          onClick={() => loadTransactionHistory(transactionPage + 1, true)}
                          className="load-more-btn"
                        >
                          Tải thêm
                        </button>
                      </div>
                    )}
                    {isLoadingTransactions && transactions.length > 0 && (
                      <div className="loading-more">
                        <RefreshCw size={20} className="spinning" />
                        <span>Đang tải thêm...</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WalletPage;

