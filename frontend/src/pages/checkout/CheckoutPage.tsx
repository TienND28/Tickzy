import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { MapPin, Clock, Plus, Minus } from "lucide-react";
import { useAppSelector } from "../../hooks/reduxHooks";
import PaymentResultModal from "../../components/payment/PaymentResultModal";
import "./CheckoutPage.scss";
import walletService from "../../services/walletService";
import orderService from "../../services/orderService";
import eventService from "../../services/eventService";

interface TicketInfo {
  type: string;
  price: number;
  quantity: number;
}

interface AvailableTicketType {
  name: string;
  price: number;
  availableQuantity: number; // Số lượng vé còn lại
  maxPerPerson: number; // Số lượng tối đa 1 người có thể mua
  backendIndex?: number; // index tương ứng trong mảng ticketTypes của backend
}

interface EventInfo {
  id: string;
  title: string;
  date: string;
  location: string;
  address: string;
  poster?: string;
}

const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();
  const user = useAppSelector((state) => state.auth.user);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  // Debug: Log khi CheckoutPage được mount
  useEffect(() => {
    console.log('🏁 [CheckoutPage] Component mounted!');
    console.log('🏁 [CheckoutPage] Location:', location.pathname);
    console.log('🏁 [CheckoutPage] User:', user?.email);
    console.log('🏁 [CheckoutPage] Params ID:', id);
    
    return () => {
      console.log('🏁 [CheckoutPage] Component unmounting');
    };
  }, []);

  // State từ location state hoặc params
  const [eventInfo, setEventInfo] = useState<EventInfo | null>(null);
  const [ticketInfo, setTicketInfo] = useState<TicketInfo>({
    type: "VÉ TIÊU CHUẨN",
    price: 300000,
    quantity: 1
  });
  const [promoCode, setPromoCode] = useState<string>("");
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [voucherError, setVoucherError] = useState<string>("");
  const [appliedVoucher, setAppliedVoucher] = useState<string>("");
  const [timeLeft, setTimeLeft] = useState({ minutes: 15, seconds: 0 });
  const [isExpired, setIsExpired] = useState(false);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string>("");
  const [showPaymentResultModal, setShowPaymentResultModal] = useState(false);
  const [paymentResultType, setPaymentResultType] = useState<"success" | "insufficient">("success");
  // ✅ FIXED: Không dùng default ticket types hardcoded - phải fetch từ API
  // Chỉ dùng empty array, sẽ được set từ API hoặc location.state
  const [availableTicketTypes, setAvailableTicketTypes] = useState<AvailableTicketType[]>([]);
  const [customerInfo, setCustomerInfo] = useState({
    fullName: user?.name || "",
    email: user?.email || "",
    phone: (user as any)?.phone || ""
  });
  const [customerInfoErrors, setCustomerInfoErrors] = useState<{
    fullName?: string;
    email?: string;
    phone?: string;
  }>({});
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [isWalletLoading, setIsWalletLoading] = useState<boolean>(true);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState<boolean>(false);
  const [isLoadingEvent, setIsLoadingEvent] = useState<boolean>(false);
  const [eventError, setEventError] = useState<string | null>(null);

  // ✅ FIXED: Fetch event data from API
  useEffect(() => {
    const fetchEventData = async () => {
      // Xác định eventId từ location.state hoặc params
      const eventIdFromState = (location.state as any)?.eventInfo?.id;
      const eventIdFromParams = id;
      const eventId = eventIdFromState || eventIdFromParams;

      // ✅ FIXED: Luôn cần fetch ticket types từ API để đảm bảo đúng với backend
      // Chỉ skip fetch eventInfo nếu đã có từ location.state, nhưng vẫn cần fetch ticket types
      const hasEventInfoFromState = location.state?.eventInfo && !eventIdFromParams;
      
      if (hasEventInfoFromState) {
        console.log('✅ [CheckoutPage] Using eventInfo from location.state, but will fetch ticket types from API');
        setEventInfo(location.state.eventInfo);
        // KHÔNG return ở đây - tiếp tục fetch ticket types từ API
      }

      // Nếu không có eventId, không fetch
      if (!eventId) {
        console.warn('⚠️ [CheckoutPage] No eventId found, cannot fetch event data');
        
        // ✅ FIXED: Nếu không có eventId nhưng có ticketOptions từ location.state, sử dụng nó
        if (location.state?.ticketOptions && Array.isArray(location.state.ticketOptions)) {
          console.log('🎟️ [CheckoutPage] Using ticketOptions from location.state (no eventId)');
          setAvailableTicketTypes(location.state.ticketOptions);
        }
        return;
      }

      setIsLoadingEvent(true);
      setEventError(null);

      try {
        console.log('📡 [CheckoutPage] Fetching event data from API, eventId:', eventId);
        const eventData = await eventService.getEventById(eventId);
        
        console.log('✅ [CheckoutPage] Event data received:', eventData);

        // Map event data từ backend sang EventInfo
        const mappedEventInfo: EventInfo = {
          id: (eventData as any)._id || (eventData as any).id || eventId,
          title: (eventData as any).name || eventData.title || 'Sự kiện',
          date: (eventData as any).startTime && (eventData as any).endTime
            ? `${new Date((eventData as any).startTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - ${new Date((eventData as any).endTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}, ${new Date((eventData as any).startTime).toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' })}`
            : eventData.date || 'Chưa có thông tin',
          location: (eventData as any).venue?.name || (eventData as any).venue?.street || 'Địa điểm',
          address: (eventData as any).venue?.street 
            ? `${(eventData as any).venue.street}, ${(eventData as any).venue.ward?.name || ''}, ${(eventData as any).venue.district?.name || ''}, ${(eventData as any).venue.province?.name || ''}`
            : 'Địa chỉ',
          poster: (eventData as any).coverImage || (eventData as any).eventImage || eventData.imageUrl,
        };

        // ✅ FIXED: Chỉ set eventInfo nếu chưa có từ location.state
        if (!hasEventInfoFromState) {
          setEventInfo(mappedEventInfo);
        }

        // ✅ FIXED: LUÔN map ticket types từ backend API (đảm bảo đúng với organizer tạo)
        // QUAN TRỌNG: Không dùng ticketOptions từ location.state, phải fetch từ API
        if ((eventData as any).ticketTypes && Array.isArray((eventData as any).ticketTypes) && (eventData as any).ticketTypes.length > 0) {
          const mappedTicketTypes: AvailableTicketType[] = (eventData as any).ticketTypes.map((ticketType: any, index: number) => {
            // Backend ticketTypes structure: { name, price, quantity, description?, image? }
            // backendIndex phải là index trong array (0, 1, 2...) để khớp với backend
            return {
              name: ticketType.name || `VÉ LOẠI ${index + 1}`,
              price: typeof ticketType.price === 'number' ? ticketType.price : 0,
              availableQuantity: typeof ticketType.quantity === 'number' ? ticketType.quantity : 0,
              maxPerPerson: typeof ticketType.maxPerPerson === 'number' ? ticketType.maxPerPerson : 4,
              backendIndex: index, // ✅ QUAN TRỌNG: index này phải khớp với backend
            };
          });

          console.log('🎟️ [CheckoutPage] Mapped ticket types from API:', mappedTicketTypes);
          console.log('🎟️ [CheckoutPage] Ticket types count:', mappedTicketTypes.length);
          console.log('🎟️ [CheckoutPage] Raw ticket types from backend:', (eventData as any).ticketTypes);
          
          // ✅ FIXED: Luôn set ticket types từ API (đảm bảo đúng với backend)
          // QUAN TRỌNG: Ghi đè ticketOptions từ location.state bằng dữ liệu từ API
          setAvailableTicketTypes(mappedTicketTypes);
          
          console.log('✅ [CheckoutPage] Ticket types set from API - will override location.state if any');

          // Set ticket info mặc định từ ticket type đầu tiên nếu chưa có từ location.state
          if (mappedTicketTypes.length > 0 && !location.state?.ticketInfo) {
            const firstTicketType = mappedTicketTypes[0];
            setTicketInfo({
              type: firstTicketType.name,
              price: firstTicketType.price,
              quantity: 1,
            });
            console.log('🎟️ [CheckoutPage] Set default ticket info:', {
              type: firstTicketType.name,
              price: firstTicketType.price,
              backendIndex: firstTicketType.backendIndex
            });
          }
        } else {
          console.warn('⚠️ [CheckoutPage] No ticket types found in event data');
        }
      } catch (error: any) {
        console.error('❌ [CheckoutPage] Error fetching event data:', error);
        setEventError(error.message || 'Không thể tải thông tin sự kiện');
        
        // Fallback: sử dụng location.state nếu có
    if (location.state?.eventInfo) {
      setEventInfo(location.state.eventInfo);
        }
        
        // ✅ FIXED: Fallback ticketOptions từ location.state nếu API fail
        if (location.state?.ticketOptions && Array.isArray(location.state.ticketOptions) && location.state.ticketOptions.length > 0) {
          console.log('🎟️ [CheckoutPage] Using ticketOptions from location.state as fallback');
          setAvailableTicketTypes(location.state.ticketOptions);
        }
      } finally {
        setIsLoadingEvent(false);
      }
    };

    fetchEventData();
  }, [id, location.state]);

  // ✅ FIXED: Sử dụng ticketOptions từ location.state nếu có (tạm thời trong khi chờ API)
  useEffect(() => {
    // Nếu chưa có ticket types từ API nhưng có từ location.state, dùng tạm thời
    if (availableTicketTypes.length === 0 && location.state?.ticketOptions && Array.isArray(location.state.ticketOptions)) {
      console.log('🎟️ [CheckoutPage] Using ticketOptions from location.state (temporary, waiting for API)');
      setAvailableTicketTypes(location.state.ticketOptions);
    }
  }, [location.state]);

  // ✅ FIXED: Lấy thông tin vé từ location state và đảm bảo khớp với ticket types từ API
  // QUAN TRỌNG: Ưu tiên sử dụng ticketTypeIndex từ location.state (chính xác từ EventDetailsPage)
  useEffect(() => {
    // Chỉ xử lý khi đã có availableTicketTypes (từ API hoặc location.state)
    if (availableTicketTypes.length === 0) {
      return;
    }

    if (location.state && (location.state as any).ticketInfo) {
      const incomingTicketInfo = (location.state as any).ticketInfo as TicketInfo;
      const incomingTicketTypeIndex = (location.state as any).ticketTypeIndex; // Index từ EventDetailsPage
      
      console.log("🎟️ [CheckoutPage] Found ticketInfo in location state:", {
        ticketInfo: incomingTicketInfo,
        ticketTypeIndex: incomingTicketTypeIndex
      });

      // ✅ FIXED: Ưu tiên sử dụng ticketTypeIndex từ location.state (chính xác từ EventDetailsPage)
      let matchedTicketType: AvailableTicketType | undefined;
      
      if (typeof incomingTicketTypeIndex === "number" && incomingTicketTypeIndex >= 0 && incomingTicketTypeIndex < availableTicketTypes.length) {
        // Sử dụng ticketTypeIndex trực tiếp từ location.state
        matchedTicketType = availableTicketTypes[incomingTicketTypeIndex];
        console.log("✅ [CheckoutPage] Using ticketTypeIndex from location.state:", {
          index: incomingTicketTypeIndex,
          name: matchedTicketType.name,
          price: matchedTicketType.price,
          backendIndex: matchedTicketType.backendIndex
        });
      } else {
        // Fallback: Tìm theo name nếu không có ticketTypeIndex
        matchedTicketType = availableTicketTypes.find(
        (t: AvailableTicketType) => t.name === incomingTicketInfo.type
      );
        console.log("⚠️ [CheckoutPage] No ticketTypeIndex, matching by name:", {
          searchedName: incomingTicketInfo.type,
          found: !!matchedTicketType
        });
      }

      if (matchedTicketType) {
        console.log("✅ [CheckoutPage] Ticket type matched:", {
          name: matchedTicketType.name,
          price: matchedTicketType.price,
          backendIndex: matchedTicketType.backendIndex,
          incomingPrice: incomingTicketInfo.price
        });
        
        // ✅ FIXED: Sử dụng giá từ API (đảm bảo đúng với backend) thay vì giá từ location.state
        setTicketInfo({
          type: matchedTicketType.name,
          price: matchedTicketType.price, // Dùng giá từ API, không dùng incomingTicketInfo.price
          quantity: incomingTicketInfo.quantity || 1,
        });
      } else {
        console.warn("⚠️ [CheckoutPage] Ticket type not found, using first available");
        // Fallback: dùng ticket type đầu tiên từ API
        if (availableTicketTypes.length > 0) {
          const fallback = availableTicketTypes[0];
        setTicketInfo({
          type: fallback.name,
          price: fallback.price,
          quantity: incomingTicketInfo.quantity || 1,
        });
      }
    }
    }
  }, [location.state, availableTicketTypes]);

  // Cập nhật thông tin khách hàng từ user khi component mount
  useEffect(() => {
    if (user) {
      setCustomerInfo(prev => ({
        fullName: prev.fullName || user.name || "",
        email: prev.email || user.email || "",
        phone: prev.phone || (user as any)?.phone || ""
      }));
    }
  }, [user]);

  useEffect(() => {
    const fetchWallet = async () => {
      if (!isAuthenticated) {
        setWalletBalance(0);
        setIsWalletLoading(false);
        setWalletError("Vui lòng đăng nhập để sử dụng ví.");
        return;
      }

      setIsWalletLoading(true);
      setWalletError(null);
      try {
        const data = await walletService.getWalletInfo();
        setWalletBalance(data.balance ?? 0);
      } catch (error: any) {
        setWalletError(error.message);
      } finally {
        setIsWalletLoading(false);
      }
    };

    fetchWallet();
  }, [isAuthenticated]);

  useEffect(() => {
    // Chỉ chạy timer khi đã có eventInfo
    if (!eventInfo) {
      return;
    }

    // Sử dụng eventInfo.id để tạo storageKey riêng cho mỗi sự kiện
    // Khi chuyển sang sự kiện khác (eventInfo.id thay đổi), timer sẽ reset
    const eventId = eventInfo.id || id || 'default';
    const storageKey = `checkout_start_time_${eventId}`;
    
    // Khi chuyển sang sự kiện khác, reset timer và tạo startTime mới
    // Luôn tạo startTime mới cho mỗi sự kiện để đảm bảo tính lại từ đầu
    const startTime = Date.now();
    localStorage.setItem(storageKey, startTime.toString());
    setIsExpired(false);
    setTimeLeft({ minutes: 15, seconds: 0 });

    // Hàm tính thời gian còn lại
    const calculateRemainingTime = () => {
      const savedStartTime = localStorage.getItem(storageKey);
      if (!savedStartTime) {
        return { minutes: 15, seconds: 0 };
      }

      const savedTime = parseInt(savedStartTime);
      const now = Date.now();
      const elapsed = Math.floor((now - savedTime) / 1000); // Thời gian đã trôi qua (giây)
      const totalSeconds = 15 * 60; // 15 phút = 900 giây
      const remainingSeconds = totalSeconds - elapsed;
      
      if (remainingSeconds <= 0) {
        setIsExpired(true);
        localStorage.removeItem(storageKey);
        return { minutes: 0, seconds: 0 };
      }
      
      return {
        minutes: Math.floor(remainingSeconds / 60),
        seconds: remainingSeconds % 60
      };
    };

    // Timer countdown - cập nhật mỗi giây
    const timer = setInterval(() => {
      const remaining = calculateRemainingTime();
      setTimeLeft(remaining);
      
      // Cảnh báo khi còn 5 phút
      if (remaining.minutes === 5 && remaining.seconds === 0) {
        console.warn("Còn 5 phút để hoàn thành đặt vé!");
      }
      // Cảnh báo khi còn 1 phút
      if (remaining.minutes === 1 && remaining.seconds === 0) {
        console.warn("Còn 1 phút để hoàn thành đặt vé!");
      }
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [eventInfo?.id, id]); // Chạy lại khi eventInfo.id thay đổi (sự kiện khác)

  // Xử lý khi hết thời gian
  useEffect(() => {
    if (isExpired && timeLeft.minutes === 0 && timeLeft.seconds === 0) {
      // Hiển thị thông báo và redirect sau 2 giây
      const timeout = setTimeout(() => {
        alert("Thời gian đặt vé đã hết. Vui lòng thử lại.");
        navigate(-1); // Quay lại trang trước
      }, 2000);
      
      return () => clearTimeout(timeout);
    }
  }, [isExpired, timeLeft, navigate]);

  const subtotal = ticketInfo.price * ticketInfo.quantity;
  const total = subtotal;

  // Tạo order code
  // Hàm xử lý áp dụng voucher
  const handleApplyVoucher = () => {
    // Xóa lỗi trước đó
    setVoucherError("");
    
    // Kiểm tra nếu mã voucher rỗng
    if (!promoCode.trim()) {
      setVoucherError("Vui lòng nhập mã khuyến mãi");
      return;
    }

    // Mock validation - trong thực tế sẽ gọi API để kiểm tra voucher
    // Danh sách voucher hợp lệ (mock)
    const validVouchers = ["SUMMER2025", "WELCOME10", "DISCOUNT20"];
    
    if (validVouchers.includes(promoCode.trim().toUpperCase())) {
      // Voucher hợp lệ
      setAppliedVoucher(promoCode.trim().toUpperCase());
      setVoucherError("");
      setShowPromoInput(false);
    } else {
      // Voucher không tồn tại
      setVoucherError("Voucher không tồn tại");
      setAppliedVoucher("");
    }
  };

  // Hàm xóa voucher đã áp dụng
  const handleRemoveVoucher = () => {
    setAppliedVoucher("");
    setPromoCode("");
    setVoucherError("");
    setShowPromoInput(false);
  };

  // Hàm lưu vé vào localStorage
  const saveTicketToLocalStorage = () => {
    const ticketId = `TK${Date.now()}`;
    const today = new Date();
    const orderDate = `${String(today.getDate()).padStart(2, "0")}/${String(today.getMonth() + 1).padStart(2, "0")}/${today.getFullYear()}`;
    
    // Parse event date
    const eventDateStr = eventInfo?.date || "";
    let eventDate = "";
    let eventTime = "";
    let endDate: string | undefined = undefined;
    
    if (eventDateStr) {
      // Format: "19:30 - 22:30, 22 Tháng 11, 2025"
      const parts = eventDateStr.split(",");
      if (parts.length >= 2) {
        // Lấy phần thời gian (19:30 - 22:30)
        const timePart = parts[0].trim();
        eventTime = timePart.split("-")[0].trim();
        
        // Lấy phần ngày (22 Tháng 11, 2025)
        const datePart = parts.slice(1).join(",").trim();
        eventDate = datePart;
        
        // Parse để lấy endDate (YYYY-MM-DD)
        try {
          const dateMatch = datePart.match(/(\d+)\s+Tháng\s+(\d+),\s+(\d+)/);
          if (dateMatch) {
            const day = parseInt(dateMatch[1]);
            const month = parseInt(dateMatch[2]);
            const year = parseInt(dateMatch[3]);
            endDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          }
        } catch (e) {
          console.error("Error parsing date:", e);
        }
      } else {
        eventDate = eventDateStr;
      }
    }

    const newTicket = {
      id: ticketId,
      eventName: eventInfo?.title || "Sự kiện",
      eventDate: eventDate,
      eventTime: eventTime,
      location: `${eventInfo?.location || ""}, ${eventInfo?.address || ""}`,
      quantity: ticketInfo.quantity,
      totalPrice: ticketInfo.price * ticketInfo.quantity,
      status: "processing" as const,
      orderDate: orderDate,
      ticketType: ticketInfo.type,
      endDate: endDate,
      hasReviewed: false
    };

    // Lấy danh sách vé hiện tại
    const existingTicketsStr = localStorage.getItem("user_tickets");
    const existingTickets = existingTicketsStr ? JSON.parse(existingTicketsStr) : [];
    
    // Thêm vé mới vào đầu danh sách
    const updatedTickets = [newTicket, ...existingTickets];
    
    // Lưu lại
    localStorage.setItem("user_tickets", JSON.stringify(updatedTickets));
  };

  const handlePayment = async () => {
    if (isExpired) {
      setAlertMessage("Thời gian đặt vé đã hết. Vui lòng thử lại.");
      setShowAlertModal(true);
      setTimeout(() => {
        navigate(-1);
      }, 2000);
      return;
    }

    // Validate thông tin khách hàng
    if (!validateCustomerInfo()) {
      setAlertMessage("Vui lòng điền đầy đủ và chính xác thông tin khách hàng");
      setShowAlertModal(true);
      return;
    }

    if (!isAuthenticated) {
      setAlertMessage("Vui lòng đăng nhập để thanh toán bằng ví.");
      setShowAlertModal(true);
      return;
    }
    
    // Tính tổng tiền dự kiến (frontend)
    const totalAmount = ticketInfo.price * ticketInfo.quantity;

    // ✅ FIXED: Xác định ticketTypeIndex tương ứng trên backend
    // QUAN TRỌNG: Tìm ticket type theo name và lấy backendIndex (phải khớp với index trong array ticketTypes của backend)
    const selectedType = availableTicketTypes.find((t) => {
      // So sánh name (case-insensitive và trim whitespace)
      const tName = (t.name || '').trim().toLowerCase();
      const ticketName = (ticketInfo.type || '').trim().toLowerCase();
      return tName === ticketName;
    });
    
    if (!selectedType) {
      console.error('❌ [CheckoutPage] Ticket type not found:', {
        searchedName: ticketInfo.type,
        availableTypes: availableTicketTypes.map(t => t.name)
      });
      throw new Error(`Loại vé "${ticketInfo.type}" không tồn tại. Vui lòng chọn lại.`);
    }

    const ticketTypeIndex = typeof selectedType.backendIndex === "number" 
        ? selectedType.backendIndex
      : 0;

    // ✅ VALIDATION: Đảm bảo ticketTypeIndex hợp lệ
    if (ticketTypeIndex < 0 || ticketTypeIndex >= availableTicketTypes.length) {
      console.error('❌ [CheckoutPage] Invalid ticketTypeIndex:', {
        ticketTypeIndex,
        availableTypesCount: availableTicketTypes.length,
        selectedType
      });
      throw new Error(`Chỉ số loại vé không hợp lệ. Vui lòng thử lại.`);
    }

    console.log('🎫 [CheckoutPage] Payment - Selected ticket type:', {
      name: selectedType.name,
      price: selectedType.price,
      backendIndex: ticketTypeIndex,
      quantity: ticketInfo.quantity,
      totalAmount: ticketInfo.price * ticketInfo.quantity,
      // Debug: Hiển thị tất cả ticket types để verify
      allTicketTypes: availableTicketTypes.map(t => ({
        name: t.name,
        price: t.price,
        backendIndex: t.backendIndex
      }))
    });

    setIsPaying(true);
    try {
      const orderResult = await orderService.createOrderWithWallet({
        eventId: eventInfo?.id || "",
        quantity: ticketInfo.quantity,
        ticketTypeIndex,
        buyerName: customerInfo.fullName,
        buyerEmail: customerInfo.email,
        buyerPhone: customerInfo.phone,
      });

      if (typeof orderResult.remainingBalance === "number") {
        setWalletBalance(orderResult.remainingBalance);
      } else {
        setWalletBalance((prev) => Math.max(0, prev - totalAmount));
      }

      // Lưu vé vào localStorage (demo)
      saveTicketToLocalStorage();

      // Xóa timer
      const storageKey = `checkout_start_time_${id || 'default'}`;
      localStorage.removeItem(storageKey);

      setPaymentResultType("success");
      setShowPaymentResultModal(true);
    } catch (error: any) {
      const message = (error?.message || "").toLowerCase();
      if (message.includes("insufficient") || message.includes("không đủ")) {
        setPaymentResultType("insufficient");
        setShowPaymentResultModal(true);
      } else {
        setAlertMessage(error?.message || "Không thể xử lý thanh toán. Vui lòng thử lại.");
        setShowAlertModal(true);
      }
    } finally {
      setIsPaying(false);
    }
  };

  const handleNavigateToWallet = () => {
    setShowPaymentResultModal(false);
    navigate("/wallet");
  };

  const handleViewMyTickets = () => {
    setShowPaymentResultModal(false);
    navigate("/dashboard/tickets", { state: { filter: "processing" } });
  };

  // Hàm xử lý chọn loại vé
  const handleTicketTypeChange = (ticketType: AvailableTicketType) => {
    setTicketInfo({
      type: ticketType.name,
      price: ticketType.price,
      quantity: 1 // Reset về 1 khi đổi loại vé
    });
  };

  // Hàm xử lý tăng số lượng
  const handleIncreaseQuantity = () => {
    const selectedTicketType = availableTicketTypes.find(t => t.name === ticketInfo.type);
    if (selectedTicketType) {
      const maxQuantity = Math.min(selectedTicketType.availableQuantity, selectedTicketType.maxPerPerson);
      if (ticketInfo.quantity < maxQuantity) {
        setTicketInfo({
          ...ticketInfo,
          quantity: ticketInfo.quantity + 1
        });
      }
    }
  };

  // Hàm xử lý giảm số lượng
  const handleDecreaseQuantity = () => {
    if (ticketInfo.quantity > 1) {
      setTicketInfo({
        ...ticketInfo,
        quantity: ticketInfo.quantity - 1
      });
    }
  };

  // Hàm xử lý thay đổi số lượng trực tiếp
  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 1;
    const selectedTicketType = availableTicketTypes.find(t => t.name === ticketInfo.type);
    if (selectedTicketType) {
      const maxQuantity = Math.min(selectedTicketType.availableQuantity, selectedTicketType.maxPerPerson);
      const finalQuantity = Math.max(1, Math.min(value, maxQuantity));
      setTicketInfo({
        ...ticketInfo,
        quantity: finalQuantity
      });
    }
  };

  // Hàm xử lý thay đổi thông tin khách hàng
  const handleCustomerInfoChange = (field: string, value: string) => {
    setCustomerInfo({
      ...customerInfo,
      [field]: value
    });
    // Xóa lỗi khi người dùng bắt đầu nhập
    if (customerInfoErrors[field as keyof typeof customerInfoErrors]) {
      setCustomerInfoErrors({
        ...customerInfoErrors,
        [field]: undefined
      });
    }
  };

  // Hàm validate thông tin khách hàng
  const validateCustomerInfo = (): boolean => {
    const errors: typeof customerInfoErrors = {};

    if (!customerInfo.fullName.trim()) {
      errors.fullName = "Vui lòng nhập họ tên";
    } else if (customerInfo.fullName.trim().length < 2) {
      errors.fullName = "Họ tên phải có ít nhất 2 ký tự";
    }

    if (!customerInfo.email.trim()) {
      errors.email = "Vui lòng nhập email";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(customerInfo.email)) {
        errors.email = "Email không hợp lệ";
      }
    }

    if (!customerInfo.phone.trim()) {
      errors.phone = "Vui lòng nhập số điện thoại";
    } else {
      const phoneRegex = /^[0-9]{9,11}$/;
      if (!phoneRegex.test(customerInfo.phone.replace(/\s/g, ""))) {
        errors.phone = "Số điện thoại không hợp lệ (9-11 chữ số)";
      }
    }

    setCustomerInfoErrors(errors);
    return Object.keys(errors).length === 0;
  };

  if (isLoadingEvent) {
    return (
      <div className="checkout-page">
        <div className="container">Đang tải thông tin sự kiện...</div>
      </div>
    );
  }

  if (eventError && !eventInfo) {
    return (
      <div className="checkout-page">
        <div className="container">
          <div style={{ padding: '20px', textAlign: 'center' }}>
            <p style={{ color: 'red' }}>{eventError}</p>
            <button onClick={() => navigate(-1)}>Quay lại</button>
          </div>
        </div>
      </div>
    );
  }

  if (!eventInfo) {
    return (
      <div className="checkout-page">
        <div className="container">Không tìm thấy thông tin sự kiện</div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="checkout-content">
        <div className="container">
          {/* Event Info Section */}
          <div className={`event-info-section ${eventInfo?.poster ? 'has-poster' : ''}`}>
            {eventInfo?.poster && (
              <>
                <div 
                  className="event-info-background"
                  style={{
                    backgroundImage: `url(${eventInfo.poster})`,
                  }}
                ></div>
                <div className="event-info-overlay"></div>
              </>
            )}
            <div className="event-info-content">
              <h1 className="event-title">{eventInfo.title}</h1>
            <div className="event-details">
              <div className="detail-item">
                <Clock size={18} />
                <span>{eventInfo.date}</span>
              </div>
              <div className="detail-item">
                <MapPin size={18} />
                <span>{eventInfo.location}, {eventInfo.address}</span>
              </div>
            </div>
            <div className={`timer-box ${isExpired ? 'expired' : timeLeft.minutes < 5 ? 'warning' : ''}`}>
              <div className="timer-label">Hoàn tất đặt vé trong</div>
              <div className="timer-display">
                <div className="timer-value">{String(timeLeft.minutes).padStart(2, "0")}</div>
                <span className="timer-separator">:</span>
                <div className="timer-value">{String(timeLeft.seconds).padStart(2, "0")}</div>
              </div>
              {isExpired && (
                <div className="timer-expired-message">Thời gian đã hết!</div>
              )}
              {!isExpired && timeLeft.minutes < 5 && timeLeft.minutes > 0 && (
                <div className="timer-warning-message">Còn {timeLeft.minutes} phút!</div>
              )}
            </div>
            </div>
          </div>

          <div className="checkout-grid">
            {/* Left Column - Payment Details */}
            <div className="payment-column">
              <h2 className="section-title">THANH TOÁN</h2>

              {/* Customer Information */}
              <div className="info-section">
                <h3 className="info-title">Thông tin khách hàng</h3>
                <div className="customer-info-form">
                  <div className="form-group">
                    <label className="form-label">
                      <span className="required">*</span> Họ và tên
                    </label>
                    <input
                      type="text"
                      className={`form-input ${customerInfoErrors.fullName ? 'error' : ''}`}
                      placeholder="Nhập họ và tên"
                      value={customerInfo.fullName}
                      onChange={(e) => handleCustomerInfoChange('fullName', e.target.value)}
                    />
                    {customerInfoErrors.fullName && (
                      <div className="error-message">{customerInfoErrors.fullName}</div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <span className="required">*</span> Email
                    </label>
                    <input
                      type="email"
                      className={`form-input ${customerInfoErrors.email ? 'error' : ''}`}
                      placeholder="Nhập email"
                      value={customerInfo.email}
                      onChange={(e) => handleCustomerInfoChange('email', e.target.value)}
                    />
                    {customerInfoErrors.email && (
                      <div className="error-message">{customerInfoErrors.email}</div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <span className="required">*</span> Số điện thoại
                    </label>
                    <input
                      type="tel"
                      className={`form-input ${customerInfoErrors.phone ? 'error' : ''}`}
                      placeholder="Nhập số điện thoại"
                      value={customerInfo.phone}
                      onChange={(e) => handleCustomerInfoChange('phone', e.target.value.replace(/\D/g, ''))}
                    />
                    {customerInfoErrors.phone && (
                      <div className="error-message">{customerInfoErrors.phone}</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Ticket Reception Info */}
              <div className="info-section">
                <h3 className="info-title">Thông tin nhận vé</h3>
                <div className="info-box">
                  <p>Vé điện tử sẽ được gửi đến email: <strong>{customerInfo.email || user?.email || "quangthanh0825@gmail.com"}</strong></p>
                </div>
              </div>

              {/* Promotion Code */}
              <div className="info-section">
                <h3 className="info-title">Mã khuyến mãi</h3>
                <div className="info-box">
                  {appliedVoucher ? (
                    <div className="applied-voucher">
                      <span className="voucher-code">{appliedVoucher}</span>
                      <button
                        className="remove-voucher-btn"
                        onClick={handleRemoveVoucher}
                      >
                        ✕
                      </button>
                    </div>
                  ) : !showPromoInput ? (
                    <button
                      className="add-promo-btn"
                      onClick={() => {
                        setShowPromoInput(true);
                        setVoucherError("");
                      }}
                    >
                      <Plus size={18} />
                      <span>Thêm khuyến mãi</span>
                    </button>
                  ) : (
                    <div className="promo-input-wrapper">
                      <div className="promo-input-group">
                        <input
                          type="text"
                          placeholder="Nhập mã khuyến mãi"
                          value={promoCode}
                          onChange={(e) => {
                            setPromoCode(e.target.value);
                            setVoucherError(""); // Xóa lỗi khi người dùng nhập lại
                          }}
                          className={`promo-input ${voucherError ? 'error' : ''}`}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              handleApplyVoucher();
                            }
                          }}
                        />
                        <button
                          className="apply-promo-btn"
                          onClick={handleApplyVoucher}
                        >
                          Áp dụng
                        </button>
                      </div>
                      {voucherError && (
                        <div className="voucher-error-message">
                          {voucherError}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column - Order Summary */}
            <div className="order-column">
              {/* Ticket Info */}
              <div className="order-section">
                <h3 className="order-title">Thông tin đặt vé</h3>
                <div className="ticket-card">
                  <div className="ticket-header">
                    <div className="ticket-type">
                      <div className="type-label">Loại vé</div>
                      <div className="ticket-type-selector">
                        <select
                          className="ticket-type-dropdown"
                          value={ticketInfo.type}
                          onChange={(e) => {
                            const selected = availableTicketTypes.find(t => {
                              // So sánh name (case-insensitive và trim)
                              const tName = (t.name || '').trim().toLowerCase();
                              const selectedName = (e.target.value || '').trim().toLowerCase();
                              return tName === selectedName;
                            });
                            if (selected) {
                              console.log('🎟️ [CheckoutPage] User selected ticket type:', {
                                name: selected.name,
                                price: selected.price,
                                backendIndex: selected.backendIndex
                              });
                              handleTicketTypeChange(selected);
                            } else {
                              console.error('❌ [CheckoutPage] Selected ticket type not found:', e.target.value);
                            }
                          }}
                        >
                          {availableTicketTypes.length > 0 ? (
                            availableTicketTypes.map((ticketType) => (
                            <option key={ticketType.name} value={ticketType.name}>
                              {ticketType.name} - {ticketType.price.toLocaleString("vi-VN")} ₫
                            </option>
                            ))
                          ) : (
                            <option value="">Đang tải loại vé...</option>
                          )}
                        </select>
                      </div>
                      <div className="type-info-wrapper">
                        <div className="type-price-wrapper">
                          <span className="type-price-label">Giá vé:</span>
                          <span className="type-price">{ticketInfo.price.toLocaleString("vi-VN")} ₫</span>
                        </div>
                        {(() => {
                          const selectedType = availableTicketTypes.find(t => t.name === ticketInfo.type);
                          return selectedType ? (
                            <div className="type-availability-info">
                              <div className="availability-item">
                                <span className="availability-label">Còn lại:</span>
                                <span className="availability-value">{selectedType.availableQuantity} vé</span>
                              </div>
                              <div className="availability-item">
                                <span className="availability-label">Tối đa/người:</span>
                                <span className="availability-value">{selectedType.maxPerPerson} vé</span>
                              </div>
                            </div>
                          ) : null;
                        })()}
                      </div>
                    </div>
                    <div className="ticket-quantity">
                      <div className="quantity-label">Số lượng</div>
                      <div className="quantity-controls">
                        <button
                          className="quantity-btn"
                          onClick={handleDecreaseQuantity}
                          disabled={ticketInfo.quantity <= 1}
                        >
                          <Minus size={16} />
                        </button>
                        <input
                          type="number"
                          className="quantity-input"
                          value={ticketInfo.quantity}
                          onChange={handleQuantityChange}
                          min={1}
                          max={(() => {
                            const selectedType = availableTicketTypes.find(t => t.name === ticketInfo.type);
                            return selectedType ? Math.min(selectedType.availableQuantity, selectedType.maxPerPerson) : 100;
                          })()}
                        />
                        <button
                          className="quantity-btn"
                          onClick={handleIncreaseQuantity}
                          disabled={(() => {
                            const selectedType = availableTicketTypes.find(t => t.name === ticketInfo.type);
                            if (!selectedType) return true;
                            const maxQuantity = Math.min(selectedType.availableQuantity, selectedType.maxPerPerson);
                            return ticketInfo.quantity >= maxQuantity;
                          })()}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                      <div className="quantity-price-wrapper">
                        <span className="quantity-price-label">Tổng tiền:</span>
                        <span className="quantity-price">{(ticketInfo.price * ticketInfo.quantity).toLocaleString("vi-VN")} ₫</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Summary */}
              <div className="order-section">
                <h3 className="order-title">Thông tin đơn hàng</h3>
                <div className="order-summary">
                  <div className="summary-row">
                    <span>Tạm tính</span>
                    <span>{subtotal.toLocaleString("vi-VN")} ₫</span>
                  </div>
                  <div className="summary-row">
                    <span>Số dư ví</span>
                    <span>{isWalletLoading ? "Đang tải..." : `${walletBalance.toLocaleString("vi-VN")} ₫`}</span>
                  </div>
                  <div className="summary-row total">
                    <span>Tổng tiền</span>
                    <span className="total-amount">{total.toLocaleString("vi-VN")} ₫</span>
                  </div>
                  {walletError && (
                    <div className="wallet-error-text">{walletError}</div>
                  )}
                  <p className="terms-text">
                    Bằng việc tiến hành đặt mua, bạn đã đồng ý với{" "}
                    <a href="#" className="terms-link">Điều Kiện Giao Dịch Chung</a>
                  </p>
                  <button 
                    className="pay-button" 
                    onClick={handlePayment}
                    disabled={isExpired || isPaying}
                  >
                    {isExpired ? "Thời gian đã hết" : isPaying ? "Đang thanh toán..." : "Thanh toán"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Modal */}
      {showAlertModal && (
        <div className="alert-modal-overlay" onClick={() => setShowAlertModal(false)}>
          <div className="alert-modal" onClick={(e) => e.stopPropagation()}>
            <div className="alert-modal-icon">⚠️</div>
            <div className="alert-modal-message">{alertMessage}</div>
            <button 
              className="alert-modal-button"
              onClick={() => setShowAlertModal(false)}
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      {/* Payment Result Modal */}
      <PaymentResultModal
        isOpen={showPaymentResultModal}
        onClose={() => setShowPaymentResultModal(false)}
        type={paymentResultType}
        amount={ticketInfo.price * ticketInfo.quantity}
        onNavigateToWallet={handleNavigateToWallet}
        onViewTickets={handleViewMyTickets}
      />
    </div>
  );
};

export default CheckoutPage;

