import React, { useState, useEffect, useMemo } from "react";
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
    type: "", // ✅ FIXED: Để trống ban đầu, attendee phải chọn
    price: 0,
    quantity: 1
  });
  const [promoCode, setPromoCode] = useState<string>("");
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [voucherError, setVoucherError] = useState<string>("");
  const [appliedVoucher, setAppliedVoucher] = useState<string>("");
  const [timeLeft, setTimeLeft] = useState({ minutes: 15, seconds: 0 });
  const [isExpired, setIsExpired] = useState(false);
  const [hasSelectedTicketType, setHasSelectedTicketType] = useState<boolean>(false); // ✅ FIXED: Track xem đã chọn ticket type chưa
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
  // ✅ FIXED: Thêm state để force re-render khi ticket quantity thay đổi
  const [ticketQuantityUpdateKey, setTicketQuantityUpdateKey] = useState<number>(0);

  // ✅ FIXED: Fetch event data from API
  // QUAN TRỌNG: Luôn fetch lại event data khi component mount để đảm bảo số lượng vé được cập nhật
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
        console.log('🔍 [CheckoutPage] Checking ticketTypes in eventData:', {
          hasTicketTypes: !!(eventData as any).ticketTypes,
          isArray: Array.isArray((eventData as any).ticketTypes),
          length: Array.isArray((eventData as any).ticketTypes) ? (eventData as any).ticketTypes.length : 0,
          rawTicketTypes: JSON.stringify((eventData as any).ticketTypes, null, 2)
        });
        
        if ((eventData as any).ticketTypes && Array.isArray((eventData as any).ticketTypes) && (eventData as any).ticketTypes.length > 0) {
          const mappedTicketTypes: AvailableTicketType[] = (eventData as any).ticketTypes.map((ticketType: any, index: number) => {
            // Backend ticketTypes structure: { name, price, quantity, description?, image? }
            // backendIndex phải là index trong array (0, 1, 2...) để khớp với backend
            const quantity = typeof ticketType.quantity === 'number' ? ticketType.quantity : 0;
            console.log(`🔍 [CheckoutPage] Mapping ticket type ${index}:`, {
              name: ticketType.name,
              price: ticketType.price,
              quantity: ticketType.quantity,
              mappedQuantity: quantity,
              maxPerPerson: ticketType.maxPerPerson
            });
            
            return {
              name: ticketType.name || `VÉ LOẠI ${index + 1}`,
              price: typeof ticketType.price === 'number' ? ticketType.price : 0,
              availableQuantity: quantity, // ✅ QUAN TRỌNG: Lấy quantity từ backend DB
              maxPerPerson: typeof ticketType.maxPerPerson === 'number' ? ticketType.maxPerPerson : 4,
              backendIndex: index, // ✅ QUAN TRỌNG: index này phải khớp với backend
            };
          });

          console.log('🎟️ [CheckoutPage] Mapped ticket types from API:', mappedTicketTypes);
          console.log('🎟️ [CheckoutPage] Ticket types count:', mappedTicketTypes.length);
          console.log('🎟️ [CheckoutPage] Raw ticket types from backend:', JSON.stringify((eventData as any).ticketTypes, null, 2));
          console.log('📊 [CheckoutPage] Quantities from DB:', mappedTicketTypes.map(t => ({
            name: t.name,
            quantity: t.availableQuantity
          })));
          
          // ✅ FIXED: Luôn set ticket types từ API (đảm bảo đúng với backend)
          // QUAN TRỌNG: Ghi đè ticketOptions từ location.state bằng dữ liệu từ API
          console.log('🔄 [CheckoutPage] Setting availableTicketTypes from API:', mappedTicketTypes);
          setAvailableTicketTypes(mappedTicketTypes);
          
          console.log('✅ [CheckoutPage] Ticket types set from API - will override location.state if any');
          console.log('📊 [CheckoutPage] Each ticket type quantity:', mappedTicketTypes.map(t => ({
            name: t.name,
            availableQuantity: t.availableQuantity
          })));

          // ✅ FIXED: Không set ticket info mặc định - để attendee tự chọn
          // Không set ticket type từ location.state nữa, luôn để trống để attendee chọn
          if (location.state?.ticketInfo) {
            // ✅ FIXED: Không set ticket type mặc định, chỉ log để debug
            console.log('🎟️ [CheckoutPage] Ticket info from location.state (ignored, user must select):', location.state.ticketInfo);
          }
          // ✅ FIXED: Luôn để trống để attendee tự chọn loại vé
          console.log('🎟️ [CheckoutPage] No default ticket type - attendee must select');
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
  
  // ✅ FIXED: Refresh event data khi component được focus lại (người dùng quay lại trang)
  // Đảm bảo số lượng vé được cập nhật khi người dùng quay lại từ trang khác
  useEffect(() => {
    const handleFocus = () => {
      const eventId = eventInfo?.id || id;
      if (eventId && !isPaying) {
        console.log('🔄 [CheckoutPage] Window focused, refreshing event data...');
        eventService.getEventById(eventId)
          .then((eventData) => {
            if ((eventData as any).ticketTypes && Array.isArray((eventData as any).ticketTypes)) {
              const updatedTicketTypes: AvailableTicketType[] = (eventData as any).ticketTypes.map((ticketType: any, index: number) => ({
                name: ticketType.name || `VÉ LOẠI ${index + 1}`,
                price: typeof ticketType.price === 'number' ? ticketType.price : 0,
                availableQuantity: typeof ticketType.quantity === 'number' ? ticketType.quantity : 0,
                maxPerPerson: typeof ticketType.maxPerPerson === 'number' ? ticketType.maxPerPerson : 4,
                backendIndex: index,
              }));
              
              console.log('✅ [CheckoutPage] Refreshed ticket types on window focus:', updatedTicketTypes);
              setAvailableTicketTypes([...updatedTicketTypes]);
              setTicketQuantityUpdateKey(prev => prev + 1);
            }
          })
          .catch((error) => {
            console.error('❌ [CheckoutPage] Error refreshing event data on focus:', error);
          });
      }
    };
    
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [eventInfo?.id, id, isPaying]);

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

  // ✅ FIXED: Sử dụng useMemo để tính selectedType, đảm bảo re-render khi availableTicketTypes thay đổi
  // QUAN TRỌNG: availableTicketTypes phải là array mới mỗi lần setState để React nhận biết được sự thay đổi
  // Thêm ticketQuantityUpdateKey vào dependency để force re-calculate khi quantity thay đổi
  // QUAN TRỌNG: Tạo một key từ availableTicketTypes để đảm bảo useMemo trigger khi quantity thay đổi
  const ticketTypesQuantityKey = useMemo(() => {
    return availableTicketTypes.map(t => `${t.name}:${t.availableQuantity}`).join('|');
  }, [availableTicketTypes]);
  
  const selectedType = useMemo(() => {
    if (!ticketInfo.type || availableTicketTypes.length === 0) {
      return undefined;
    }
    const found = availableTicketTypes.find((t) => {
      // So sánh name (case-insensitive và trim whitespace)
      const tName = (t.name || '').trim().toLowerCase();
      const ticketName = (ticketInfo.type || '').trim().toLowerCase();
      return tName === ticketName;
    });
    
    // ✅ FIXED: Log để debug - chỉ log khi có thay đổi quan trọng
    if (found) {
      console.log('🎯 [CheckoutPage] selectedType calculated:', {
        name: found.name,
        availableQuantity: found.availableQuantity,
        price: found.price,
        ticketInfoType: ticketInfo.type,
        availableTicketTypesCount: availableTicketTypes.length,
        // Log để verify quantity đã được cập nhật
        allTypesQuantities: availableTicketTypes.map(t => ({
          name: t.name,
          quantity: t.availableQuantity
        }))
      });
    } else {
      console.warn('⚠️ [CheckoutPage] selectedType not found:', {
        ticketInfoType: ticketInfo.type,
        availableTypes: availableTicketTypes.map(t => t.name)
      });
    }
    
    return found;
  }, [ticketInfo.type, ticketTypesQuantityKey, availableTicketTypes, ticketQuantityUpdateKey]);

  // ✅ FIXED: Debug useEffect để track changes trong availableTicketTypes
  useEffect(() => {
    console.log('🔄 [CheckoutPage] availableTicketTypes changed:', {
      count: availableTicketTypes.length,
      types: availableTicketTypes.map(t => ({
        name: t.name,
        quantity: t.availableQuantity
      }))
    });
    
    // Log selectedType khi availableTicketTypes thay đổi
    if (selectedType) {
      console.log('🎯 [CheckoutPage] Current selectedType after availableTicketTypes change:', {
        name: selectedType.name,
        availableQuantity: selectedType.availableQuantity
      });
    }
  }, [availableTicketTypes, selectedType]);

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
    // ✅ FIXED: Chỉ chạy timer khi đã có eventInfo VÀ đã chọn ticket type
    if (!eventInfo || !hasSelectedTicketType || !ticketInfo.type) {
      // Nếu chưa chọn ticket type, reset timer về 15:00 và không chạy countdown
      setTimeLeft({ minutes: 15, seconds: 0 });
      setIsExpired(false);
      return;
    }

    // Sử dụng eventInfo.id và ticket type để tạo storageKey riêng
    const eventId = eventInfo.id || id || 'default';
    const storageKey = `checkout_start_time_${eventId}_${ticketInfo.type}`;
    
    // ✅ FIXED: Chỉ tạo startTime mới khi lần đầu chọn ticket type
    const savedStartTime = localStorage.getItem(storageKey);
    if (!savedStartTime) {
      const startTime = Date.now();
      localStorage.setItem(storageKey, startTime.toString());
      setIsExpired(false);
      setTimeLeft({ minutes: 15, seconds: 0 });
    }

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
  }, [eventInfo?.id, id, hasSelectedTicketType, ticketInfo.type]); // ✅ FIXED: Thêm hasSelectedTicketType và ticketInfo.type vào dependencies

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
    // ✅ FIXED: Kiểm tra đã chọn ticket type chưa
    if (!ticketInfo.type || ticketInfo.price === 0) {
      setAlertMessage("Vui lòng chọn loại vé trước khi thanh toán.");
      setShowAlertModal(true);
      return;
    }
    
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

    // ✅ FIXED: selectedType đã được tính bằng useMemo ở trên, không cần tính lại
    // QUAN TRỌNG: selectedType sẽ tự động cập nhật khi availableTicketTypes thay đổi
    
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
      // Lưu selectedType trước khi gọi API để so sánh sau
      const oldSelectedType = selectedType;
      
      console.log('💳 [CheckoutPage] Starting payment process...');
      console.log('💳 [CheckoutPage] Payment details:', {
        eventId: eventInfo?.id || id,
        quantity: ticketInfo.quantity,
        ticketTypeIndex,
        ticketTypeName: ticketInfo.type,
        totalAmount
      });
      
      const orderResult = await orderService.createOrderWithWallet({
        eventId: eventInfo?.id || "",
        quantity: ticketInfo.quantity,
        ticketTypeIndex,
        buyerName: customerInfo.fullName,
        buyerEmail: customerInfo.email,
        buyerPhone: customerInfo.phone,
      });

      console.log('✅ [CheckoutPage] Order created successfully:', {
        remainingBalance: orderResult.remainingBalance,
        hasOrder: !!(orderResult as any).order
      });

      if (typeof orderResult.remainingBalance === "number") {
        setWalletBalance(orderResult.remainingBalance);
      } else {
        setWalletBalance((prev) => Math.max(0, prev - totalAmount));
      }

      // ✅ FIXED: Refresh event data để cập nhật số lượng vé còn lại sau khi mua thành công
      // QUAN TRỌNG: Phải refresh ngay sau khi order được tạo thành công
      // QUAN TRỌNG: Đợi một chút để đảm bảo backend đã cập nhật DB xong
      const eventId = eventInfo?.id || id;
      
      // ✅ FIXED: Refresh từ backend TRƯỚC KHI hiển thị modal để đảm bảo số lượng vé được cập nhật
      // QUAN TRỌNG: Backend đã cập nhật quantity trong DB, frontend cần fetch lại để lấy số lượng vé mới
      // QUAN TRỌNG: Đợi refresh xong rồi mới hiển thị modal
      if (eventId) {
        try {
          // ✅ FIXED: Tăng delay lên 800ms để đảm bảo backend đã commit DB xong
          // Backend sử dụng findByIdAndUpdate nên cần thời gian để MongoDB commit transaction
          // QUAN TRỌNG: Đợi đủ lâu để backend cập nhật quantity trong DB
          console.log('⏳ [CheckoutPage] Waiting for backend DB commit to complete...');
          await new Promise(resolve => setTimeout(resolve, 800));
          
          console.log('🔄 [CheckoutPage] Refreshing event data from backend AFTER purchase, eventId:', eventId);
          console.log('📊 [CheckoutPage] Backend should have updated ticket quantity in DB');
          
          // Retry logic: thử refresh tối đa 5 lần với delay tăng dần để đảm bảo lấy được data mới nhất
          let refreshedEventData = null;
          const maxRetries = 5;
          
          for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
              refreshedEventData = await eventService.getEventById(eventId);
              console.log(`✅ [CheckoutPage] Successfully fetched event data from backend (attempt ${attempt + 1}/${maxRetries})`);
              
              // ✅ FIXED: Verify rằng data có ticketTypes với quantity đã được cập nhật
              if (refreshedEventData && (refreshedEventData as any).ticketTypes && Array.isArray((refreshedEventData as any).ticketTypes)) {
                const purchasedTicketType = (refreshedEventData as any).ticketTypes[ticketTypeIndex];
                if (purchasedTicketType) {
                  console.log('✅ [CheckoutPage] Verified purchased ticket type from backend:', {
                    name: purchasedTicketType.name,
                    quantity: purchasedTicketType.quantity,
                    expectedQuantity: oldSelectedType.availableQuantity - ticketInfo.quantity,
                    matches: purchasedTicketType.quantity === (oldSelectedType.availableQuantity - ticketInfo.quantity)
                  });
                  
                  // Nếu quantity đã đúng, break luôn
                  if (purchasedTicketType.quantity === (oldSelectedType.availableQuantity - ticketInfo.quantity)) {
                    console.log('✅ [CheckoutPage] Quantity matches expected value, using this data');
                    break;
                  } else if (attempt < maxRetries - 1) {
                    // Nếu chưa đúng, đợi thêm và retry với delay tăng dần
                    const retryDelay = 500 * (attempt + 1); // 500ms, 1000ms, 1500ms, 2000ms
                    console.log(`⚠️ [CheckoutPage] Quantity not yet updated in DB, retrying in ${retryDelay}ms...`);
                    await new Promise(resolve => setTimeout(resolve, retryDelay));
                    continue;
                  }
                }
              }
              break;
            } catch (fetchError: any) {
              if (attempt < maxRetries - 1) {
                const delay = 300 * (attempt + 1); // Delay tăng dần: 300ms, 600ms, 900ms, 1200ms
                console.warn(`⚠️ [CheckoutPage] Failed to fetch event data (attempt ${attempt + 1}), retrying in ${delay}ms...`);
                await new Promise(resolve => setTimeout(resolve, delay));
              } else {
                console.error('❌ [CheckoutPage] Failed to fetch event data after all retries:', fetchError);
                // Nếu không fetch được, vẫn tiếp tục với optimistic update
                break;
              }
            }
          }
          
          if (refreshedEventData) {
            // Cập nhật ticket types với số lượng vé mới từ backend
            console.log('🔍 [CheckoutPage] Checking refreshed ticketTypes:', {
              hasTicketTypes: !!(refreshedEventData as any).ticketTypes,
              isArray: Array.isArray((refreshedEventData as any).ticketTypes),
              length: Array.isArray((refreshedEventData as any).ticketTypes) ? (refreshedEventData as any).ticketTypes.length : 0,
              rawTicketTypes: JSON.stringify((refreshedEventData as any).ticketTypes, null, 2)
            });
            
            if ((refreshedEventData as any).ticketTypes && Array.isArray((refreshedEventData as any).ticketTypes)) {
              const updatedTicketTypes: AvailableTicketType[] = (refreshedEventData as any).ticketTypes.map((ticketType: any, index: number) => {
                const quantity = typeof ticketType.quantity === 'number' ? ticketType.quantity : 0;
                console.log(`🔍 [CheckoutPage] Refreshed ticket type ${index}:`, {
                  name: ticketType.name,
                  price: ticketType.price,
                  quantity: ticketType.quantity,
                  mappedQuantity: quantity,
                  maxPerPerson: ticketType.maxPerPerson
                });
                
                return {
                  name: ticketType.name || `VÉ LOẠI ${index + 1}`,
                  price: typeof ticketType.price === 'number' ? ticketType.price : 0,
                  availableQuantity: quantity, // ✅ QUAN TRỌNG: Lấy quantity từ backend DB (đã được cập nhật sau khi mua vé)
                  maxPerPerson: typeof ticketType.maxPerPerson === 'number' ? ticketType.maxPerPerson : 4,
                  backendIndex: index,
                };
              });
              
              console.log('✅ [CheckoutPage] Updated ticket types from backend BEFORE modal:', updatedTicketTypes);
              console.log('📊 [CheckoutPage] Quantities from DB (after purchase):', updatedTicketTypes.map(t => ({
                name: t.name,
                quantity: t.availableQuantity
              })));
              
              // ✅ FIXED: Cập nhật state với dữ liệu từ backend (đảm bảo chính xác)
              // QUAN TRỌNG: Tạo array mới với các object mới hoàn toàn để React nhận biết được sự thay đổi
              const newTicketTypes = updatedTicketTypes.map(t => ({
                name: t.name,
                price: t.price,
                availableQuantity: t.availableQuantity,
                maxPerPerson: t.maxPerPerson,
                backendIndex: t.backendIndex
              }));
              
              console.log('🔄 [CheckoutPage] Setting ticket types from backend:', newTicketTypes.map(t => ({
                name: t.name,
                quantity: t.availableQuantity
              })));
              
              // ✅ FIXED: Set state với array mới hoàn toàn
              setAvailableTicketTypes(newTicketTypes);
              
              // ✅ FIXED: Force re-render sau khi cập nhật từ backend
              setTicketQuantityUpdateKey(prev => prev + 1);
              console.log('🔄 [CheckoutPage] Force re-render after backend refresh (BEFORE modal)');
              console.log('📊 [CheckoutPage] New ticket types state:', JSON.stringify(newTicketTypes, null, 2));
              
              // Verify số lượng vé đã được cập nhật đúng
              const updatedSelectedType = updatedTicketTypes.find((t) => {
                const tName = (t.name || '').trim().toLowerCase();
                const ticketName = (ticketInfo.type || '').trim().toLowerCase();
                return tName === ticketName;
              });
              
              if (updatedSelectedType && oldSelectedType) {
                console.log('✅ [CheckoutPage] Backend quantity verification:', {
                  ticketType: updatedSelectedType.name,
                  oldQuantity: oldSelectedType.availableQuantity,
                  newQuantity: updatedSelectedType.availableQuantity,
                  purchasedQuantity: ticketInfo.quantity,
                  expectedNewQuantity: oldSelectedType.availableQuantity - ticketInfo.quantity,
                });
              }
            }
          } else {
            // Fallback: Nếu không fetch được từ backend, dùng optimistic update
            console.log('⚠️ [CheckoutPage] Backend refresh failed, using optimistic update');
            setAvailableTicketTypes(prevTypes => {
              const updatedTypes = prevTypes.map(t => {
                const tName = (t.name || '').trim().toLowerCase();
                const ticketName = (ticketInfo.type || '').trim().toLowerCase();
                if (tName === ticketName) {
                  const newQuantity = Math.max(0, t.availableQuantity - ticketInfo.quantity);
                  console.log('🔄 [CheckoutPage] Optimistic update (fallback):', {
                    ticketType: t.name,
                    oldQuantity: t.availableQuantity,
                    newQuantity: newQuantity,
                    purchasedQuantity: ticketInfo.quantity
                  });
                  return {
                    name: t.name,
                    price: t.price,
                    availableQuantity: newQuantity,
                    maxPerPerson: t.maxPerPerson,
                    backendIndex: t.backendIndex
                  };
                }
                return {
                  name: t.name,
                  price: t.price,
                  availableQuantity: t.availableQuantity,
                  maxPerPerson: t.maxPerPerson,
                  backendIndex: t.backendIndex
                };
              });
              console.log('📊 [CheckoutPage] Optimistic update result:', updatedTypes.map(t => ({
                name: t.name,
                quantity: t.availableQuantity
              })));
              return updatedTypes; // Trả về array mới (không cần spread vì đã map)
            });
            setTicketQuantityUpdateKey(prev => prev + 1);
            console.log('🔄 [CheckoutPage] Force re-render after optimistic update (fallback)');
          }
        } catch (refreshError: any) {
          console.error('❌ [CheckoutPage] Error refreshing event data from backend:', refreshError);
          // Fallback: Optimistic update
          setAvailableTicketTypes(prevTypes => {
            const updatedTypes = prevTypes.map(t => {
              const tName = (t.name || '').trim().toLowerCase();
              const ticketName = (ticketInfo.type || '').trim().toLowerCase();
              if (tName === ticketName) {
                const newQuantity = Math.max(0, t.availableQuantity - ticketInfo.quantity);
                console.log('🔄 [CheckoutPage] Optimistic update (error fallback):', {
                  ticketType: t.name,
                  oldQuantity: t.availableQuantity,
                  newQuantity: newQuantity,
                  purchasedQuantity: ticketInfo.quantity
                });
                return {
                  name: t.name,
                  price: t.price,
                  availableQuantity: newQuantity,
                  maxPerPerson: t.maxPerPerson,
                  backendIndex: t.backendIndex
                };
              }
              return {
                name: t.name,
                price: t.price,
                availableQuantity: t.availableQuantity,
                maxPerPerson: t.maxPerPerson,
                backendIndex: t.backendIndex
              };
            });
            console.log('📊 [CheckoutPage] Optimistic update result (error):', updatedTypes.map(t => ({
              name: t.name,
              quantity: t.availableQuantity
            })));
            return updatedTypes; // Trả về array mới (không cần spread vì đã map)
          });
          setTicketQuantityUpdateKey(prev => prev + 1);
          console.log('🔄 [CheckoutPage] Force re-render after optimistic update (error fallback)');
        }
      }

      // ✅ FIXED: Không lưu vào localStorage nữa để tránh conflict với API data
      // Tickets sẽ được lấy từ backend API, không cần lưu vào localStorage
      // saveTicketToLocalStorage(); // Đã tắt để tránh conflict

      // Xóa timer
      const storageKey = `checkout_start_time_${id || 'default'}`;
      localStorage.removeItem(storageKey);

      // ✅ FIXED: Log để verify số lượng vé đã được cập nhật
      console.log('✅ [CheckoutPage] Payment successful! Ticket quantities updated (optimistic + backend refresh).');

      setPaymentResultType("success");
      setShowPaymentResultModal(true);
    } catch (error: any) {
      const message = (error?.message || "").toLowerCase();
      if (message.includes("insufficient") || message.includes("không đủ")) {
        setPaymentResultType("insufficient");
        setShowPaymentResultModal(true);
      } else {
        // Chuyển đổi message tiếng Anh sang tiếng Việt
        let translatedMessage = error?.message || "Không thể xử lý thanh toán. Vui lòng thử lại.";
        
        // Xử lý message "Not enough tickets available"
        if (message.includes("not enough tickets available")) {
          const match = error?.message?.match(/Only (\d+) tickets? left for (.+)/i);
          if (match) {
            const quantity = match[1];
            const ticketName = match[2];
            translatedMessage = `Không đủ số lượng vé. Chỉ còn ${quantity} vé cho loại "${ticketName}".`;
          } else {
            translatedMessage = "Không đủ số lượng vé. Vui lòng kiểm tra lại số lượng vé còn lại.";
          }
        } else if (message.includes("only") && message.includes("tickets? left")) {
          const match = error?.message?.match(/Only (\d+) tickets? left/i);
          if (match) {
            const quantity = match[1];
            translatedMessage = `Chỉ còn ${quantity} vé. Vui lòng giảm số lượng vé bạn muốn mua.`;
          }
        }
        
        setAlertMessage(translatedMessage);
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

  // ✅ FIXED: Refresh event data khi modal đóng (nếu thanh toán thành công)
  // Đảm bảo số lượng vé được cập nhật khi người dùng quay lại form checkout
  const handleClosePaymentModal = () => {
    setShowPaymentResultModal(false);
    
    // ✅ FIXED: Luôn refresh event data khi modal đóng để đảm bảo số lượng vé được cập nhật
    // (Ngay cả khi đã refresh trước đó, vì có thể có người khác mua vé trong lúc đó)
    const eventId = eventInfo?.id || id;
    if (eventId) {
      console.log('🔄 [CheckoutPage] Refreshing event data after closing payment modal...');
      
      // ✅ FIXED: Đợi một chút để đảm bảo backend đã commit DB xong
      setTimeout(() => {
        // Fetch lại event data để cập nhật số lượng vé
        eventService.getEventById(eventId)
          .then((eventData) => {
            if ((eventData as any).ticketTypes && Array.isArray((eventData as any).ticketTypes)) {
              const updatedTicketTypes: AvailableTicketType[] = (eventData as any).ticketTypes.map((ticketType: any, index: number) => ({
                name: ticketType.name || `VÉ LOẠI ${index + 1}`,
                price: typeof ticketType.price === 'number' ? ticketType.price : 0,
                availableQuantity: typeof ticketType.quantity === 'number' ? ticketType.quantity : 0,
                maxPerPerson: typeof ticketType.maxPerPerson === 'number' ? ticketType.maxPerPerson : 4,
                backendIndex: index,
              }));
              
              console.log('✅ [CheckoutPage] Refreshed ticket types after closing modal:', updatedTicketTypes.map(t => ({
                name: t.name,
                quantity: t.availableQuantity
              })));
              
              // ✅ FIXED: Sử dụng functional update và đảm bảo tạo array mới hoàn toàn
              setAvailableTicketTypes(() => {
                const newTypes = updatedTicketTypes.map(t => ({
                  name: t.name,
                  price: t.price,
                  availableQuantity: t.availableQuantity,
                  maxPerPerson: t.maxPerPerson,
                  backendIndex: t.backendIndex
                }));
                console.log('🔄 [CheckoutPage] Setting ticket types after closing modal:', newTypes.map(t => ({
                  name: t.name,
                  quantity: t.availableQuantity
                })));
                return newTypes;
              });
              
              // ✅ FIXED: Force re-render sau khi refresh từ modal close
              setTicketQuantityUpdateKey(prev => prev + 1);
              console.log('🔄 [CheckoutPage] Force re-render after modal close refresh');
            }
          })
          .catch((error) => {
            console.error('❌ [CheckoutPage] Error refreshing event data after closing modal:', error);
          });
      }, 500); // Đợi 500ms để đảm bảo backend đã commit
    }
  };

  // Hàm xử lý chọn loại vé
  const handleTicketTypeChange = (ticketType: AvailableTicketType) => {
    console.log('🎟️ [CheckoutPage] User changed ticket type:', {
      name: ticketType.name,
      price: ticketType.price,
      availableQuantity: ticketType.availableQuantity,
      maxPerPerson: ticketType.maxPerPerson
    });
    
    // ✅ FIXED: Xóa timer cũ nếu đã có ticket type trước đó
    if (ticketInfo.type && eventInfo?.id) {
      const oldStorageKey = `checkout_start_time_${eventInfo.id}_${ticketInfo.type}`;
      localStorage.removeItem(oldStorageKey);
      console.log('🔄 [CheckoutPage] Removed old timer for:', ticketInfo.type);
    }
    
    // ✅ FIXED: Đánh dấu đã chọn ticket type và reset timer về 15 phút mới
    const isFirstSelection = !hasSelectedTicketType;
    setHasSelectedTicketType(true);
    
    // ✅ FIXED: Reset timer về 15 phút mới khi đổi loại vé
    if (eventInfo?.id) {
      const newStorageKey = `checkout_start_time_${eventInfo.id}_${ticketType.name}`;
      const startTime = Date.now();
      localStorage.setItem(newStorageKey, startTime.toString());
      setTimeLeft({ minutes: 15, seconds: 0 });
      setIsExpired(false);
      console.log('⏰ [CheckoutPage] Reset timer to 15 minutes for new ticket type:', ticketType.name);
    }
    
    setTicketInfo({
      type: ticketType.name,
      price: ticketType.price,
      quantity: 1 // Reset về 1 khi đổi loại vé
    });
    
    // ✅ FIXED: selectedType sẽ tự động cập nhật nhờ useMemo khi ticketInfo.type thay đổi
    // UI sẽ tự động hiển thị số lượng vé còn lại của loại vé mới
  };

  // Hàm xử lý tăng số lượng
  const handleIncreaseQuantity = () => {
    if (selectedType) {
      const maxQuantity = Math.min(selectedType.availableQuantity, selectedType.maxPerPerson);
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
    if (selectedType) {
      const maxQuantity = Math.min(selectedType.availableQuantity, selectedType.maxPerPerson);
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
                            if (!e.target.value) {
                              // ✅ FIXED: Nếu chọn "Chọn loại vé", reset về trống
                              setTicketInfo({
                                type: "",
                                price: 0,
                                quantity: 1
                              });
                              setHasSelectedTicketType(false);
                              return;
                            }
                            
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
                          <option value="">-- Chọn loại vé --</option>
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
                          <span className="type-price">
                            {ticketInfo.type && ticketInfo.price > 0 
                              ? `${ticketInfo.price.toLocaleString("vi-VN")} ₫`
                              : "Chưa chọn"}
                          </span>
                        </div>
                        {selectedType ? (
                            <div 
                              className="type-availability-info" 
                              key={`availability-${selectedType.name}-${selectedType.availableQuantity}-${ticketQuantityUpdateKey}-${ticketTypesQuantityKey}`}
                            >
                              <div className="availability-item">
                                <span className="availability-label">Còn lại:</span>
                                <span 
                                  className="availability-value" 
                                  key={`quantity-${selectedType.name}-${selectedType.availableQuantity}-${ticketQuantityUpdateKey}-${Date.now()}`}
                                  data-quantity={selectedType.availableQuantity}
                                >
                                  {selectedType.availableQuantity} vé
                                </span>
                              </div>
                              <div className="availability-item">
                                <span className="availability-label">Tối đa/người:</span>
                                <span className="availability-value">{selectedType.maxPerPerson} vé</span>
                              </div>
                            </div>
                        ) : (
                          <div className="type-availability-info">
                            <div className="availability-item">
                              <span className="availability-label">Còn lại:</span>
                              <span className="availability-value">Đang tải...</span>
                            </div>
                          </div>
                        )}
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
                          max={selectedType ? Math.min(selectedType.availableQuantity, selectedType.maxPerPerson) : 100}
                        />
                        <button
                          className="quantity-btn"
                          onClick={handleIncreaseQuantity}
                          disabled={(() => {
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
                        <span className="quantity-price">
                          {ticketInfo.type && ticketInfo.price > 0
                            ? `${(ticketInfo.price * ticketInfo.quantity).toLocaleString("vi-VN")} ₫`
                            : "0 ₫"}
                        </span>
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
                    disabled={isExpired || isPaying || !ticketInfo.type || ticketInfo.price === 0}
                  >
                    {isExpired ? "Thời gian đã hết" : isPaying ? "Đang thanh toán..." : !ticketInfo.type ? "Vui lòng chọn loại vé" : "Thanh toán"}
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
            <div className="alert-modal-content">
              <div className="alert-modal-icon-wrapper">
                <div className="alert-modal-icon">⚠️</div>
              </div>
              <h3 className="alert-modal-title">Thông báo</h3>
              <div className="alert-modal-message">{alertMessage}</div>
              <button 
                className="alert-modal-button"
                onClick={() => setShowAlertModal(false)}
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Result Modal */}
      <PaymentResultModal
        isOpen={showPaymentResultModal}
        onClose={handleClosePaymentModal}
        type={paymentResultType}
        amount={ticketInfo.price * ticketInfo.quantity}
        onNavigateToWallet={handleNavigateToWallet}
        onViewTickets={handleViewMyTickets}
      />
    </div>
  );
};

export default CheckoutPage;

