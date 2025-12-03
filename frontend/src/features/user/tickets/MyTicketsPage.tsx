import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Ticket as TicketIcon, Calendar, Clock, MapPin, CheckCircle2, Loader2, Star, Eye, XCircle } from "lucide-react";
import { TicketDetailModals } from "./TicketDetailPage";
import orderService, { BackendTicket } from "../../../services/orderService";
import { getEventById } from "../../../services/eventService";
import "./MyTicketsPage.scss";

// Try to import QRCode from react-qrcode-logo
let QRCode: any = null;
try {
  QRCode = require("react-qrcode-logo").QRCode;
} catch (e) {
  console.warn("react-qrcode-logo not installed. Please run: npm install react-qrcode-logo");
}

// Type assertion for React 19 compatibility
const IconTicket = TicketIcon as React.ComponentType<{ className?: string; size?: number }>;

interface Ticket {
  id: string;
  eventName: string;
  eventDate: string;
  eventTime: string; // Giờ bắt đầu sự kiện (HH:mm)
  eventEndTime?: string; // ✅ FIXED: Giờ kết thúc sự kiện (HH:mm)
  eventStartDateTime?: string; // ✅ FIXED: Ngày giờ bắt đầu đầy đủ (dd/MM/yyyy HH:mm)
  eventEndDateTime?: string; // ✅ FIXED: Ngày giờ kết thúc đầy đủ (dd/MM/yyyy HH:mm)
  location: string;
  quantity: number;
  totalPrice: number;
  status: "processing" | "success" | "cancelled";
  orderDate: string;
  ticketType: string;
  endDate?: string; // Ngày kết thúc sự kiện (YYYY-MM-DD) - giữ lại cho filter
  endTime?: string; // Thời gian kết thúc sự kiện (ISO string) - để kiểm tra chính xác
  hasReviewed?: boolean; // Đã đánh giá chưa
  eventId?: string; // ID của sự kiện để điều hướng đến trang đánh giá
  orderId?: string; // ID của order để có thể cancel sau này
}

const MyTicketsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [timeFilter, setTimeFilter] = useState<string>("upcoming");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [ticketToCancel, setTicketToCancel] = useState<Ticket | null>(null);
  const [isLoadingTickets, setIsLoadingTickets] = useState<boolean>(true);
  const [ticketError, setTicketError] = useState<string | null>(null);

  // Nhận filter từ navigation state
  useEffect(() => {
    if (location.state?.filter) {
      const newFilter = location.state.filter === "processing" ? "all" : location.state.filter;
      setStatusFilter(newFilter);
    }
  }, [location.state]);

  // Lấy vé từ localStorage hoặc dùng mock data
  const getTicketsFromStorage = (): Ticket[] => {
    const ticketsStr = localStorage.getItem("user_tickets");
    if (ticketsStr) {
      try {
        const tickets = JSON.parse(ticketsStr);
        return tickets;
      } catch (e) {
        console.error("Error parsing tickets from localStorage:", e);
        return [];
      }
    }
    return [];
  };


  // ✅ FIXED: Map backend order format to frontend ticket format
  // QUAN TRỌNG: Phải map status đúng từ backend order status
  const mapBackendOrderToFrontendTicket = (order: any): Ticket | null => {
    const event = order.eventId;
    if (!event) {
      console.warn('[MyTicketsPage] Order missing event data:', {
        orderId: order._id || order.id,
        hasEventId: !!order.eventId
      });
      return null;
    }
    
    // ✅ FIXED: Backend populate eventId nhưng có thể chỉ có một số fields
    // Nếu event là ObjectId string, cần fetch thêm hoặc bỏ qua
    if (typeof event === 'string') {
      console.warn('[MyTicketsPage] Event is string (not populated), skipping order:', order._id || order.id);
      return null;
    }
    
    const startTime = event.startTime ? new Date(event.startTime) : null;
    const endTime = event.endTime ? new Date(event.endTime) : null;
    
    // Format date
    const eventDate = startTime 
      ? startTime.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })
      : "Chưa có thông tin";
    
    // Format time
    const eventTime = startTime 
      ? startTime.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
      : "00:00";
    
    // ✅ FIXED: Format end time
    const eventEndTime = endTime 
      ? endTime.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
      : undefined;
    
    // ✅ FIXED: Format start date time đầy đủ (dd/MM/yyyy HH:mm)
    const eventStartDateTime = startTime 
      ? `${startTime.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })} ${startTime.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`
      : undefined;
    
    // ✅ FIXED: Format end date time đầy đủ (dd/MM/yyyy HH:mm)
    const eventEndDateTime = endTime 
      ? `${endTime.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })} ${endTime.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`
      : undefined;
    
    // Format location
    let location = "Chưa có địa điểm";
    if (event.customVenue) {
      const { street, ward, district, province } = event.customVenue;
      const parts = [street, ward, district, province].filter(Boolean);
      if (parts.length > 0) {
        location = parts.join(", ");
      }
    } else if (event.venue && typeof event.venue === "object" && event.venue.name) {
      location = event.venue.name;
    } else if (typeof event.venue === "string") {
      location = event.venue;
    }
    
    // ✅ FIXED: Map status từ backend order status sang frontend ticket status
    // Backend: "PENDING" | "PAID" | "FAILED" | "CANCELLED"
    // Frontend: "processing" | "success" | "cancelled"
    let frontendStatus: "processing" | "success" | "cancelled" = "processing";
    if (order.status === "PAID") {
      frontendStatus = "success";
    } else if (order.status === "CANCELLED") {
      frontendStatus = "cancelled";
    } else if (order.status === "FAILED") {
      frontendStatus = "cancelled"; // Failed orders cũng coi như cancelled
    } else if (order.status === "PENDING") {
      frontendStatus = "processing";
    }
    
    console.log('[MyTicketsPage] Mapping order to ticket:', {
      orderId: order._id || order.id,
      orderStatus: order.status,
      frontendStatus: frontendStatus,
      eventName: event.name,
      eventStartTime: event.startTime,
      eventEndTime: event.endTime,
      formattedEventTime: eventTime,
      formattedEventEndTime: eventEndTime
    });
    
    // Format order date
    const orderDate = order.createdAt 
      ? new Date(order.createdAt).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })
      : new Date().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
    
    // Format endDate for filter (YYYY-MM-DD)
    const endDate = endTime ? endTime.toISOString().split("T")[0] : undefined;
    // Lưu endTime (ISO string) để kiểm tra chính xác cả ngày và giờ
    const endTimeISO = endTime ? endTime.toISOString() : undefined;
    
    // Tạo ticketCode nếu chưa có
    const orderId = order._id?.toString() || order.id;
    const ticketCode = order.ticketCode || `TK-${orderId.slice(-8).toUpperCase()}`;
    
    return {
      id: ticketCode,
      eventName: event.name || "Sự kiện",
      eventDate,
      eventTime,
      eventEndTime, // ✅ FIXED: Thêm giờ kết thúc
      eventStartDateTime, // ✅ FIXED: Thêm ngày giờ bắt đầu đầy đủ
      eventEndDateTime, // ✅ FIXED: Thêm ngày giờ kết thúc đầy đủ
      location,
      quantity: order.quantity,
      totalPrice: order.totalAmount,
      status: frontendStatus, // ✅ FIXED: Map status đúng từ backend
      orderDate,
      ticketType: order.ticketTypeName,
      endDate,
      endTime: endTimeISO, // ✅ FIXED: Lưu endTime để kiểm tra chính xác cả ngày và giờ
      hasReviewed: false,
      eventId: event._id?.toString() || event.id || orderId,
      orderId: order._id?.toString() || order.id, // ✅ FIXED: Lưu orderId để có thể cancel sau này
    };
  };

  // Map backend ticket format to frontend ticket format (giữ lại cho getMyTickets)
  const mapBackendTicketToFrontend = (backendTicket: BackendTicket): Ticket => {
    const event = backendTicket.event;
    const startTime = event.startTime ? new Date(event.startTime) : null;
    const endTime = event.endTime ? new Date(event.endTime) : null;
    
    // Format date
    const eventDate = startTime 
      ? startTime.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })
      : "Chưa có thông tin";
    
    // Format time
    const eventTime = startTime 
      ? startTime.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
      : "00:00";
    
    // ✅ FIXED: Format end time
    const eventEndTime = endTime 
      ? endTime.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
      : undefined;
    
    // ✅ FIXED: Format start date time đầy đủ (dd/MM/yyyy HH:mm)
    const eventStartDateTime = startTime 
      ? `${startTime.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })} ${startTime.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`
      : undefined;
    
    // ✅ FIXED: Format end date time đầy đủ (dd/MM/yyyy HH:mm)
    const eventEndDateTime = endTime 
      ? `${endTime.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })} ${endTime.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`
      : undefined;
    
    // Format location
    let location = "Chưa có địa điểm";
    if (event.customVenue) {
      const { street, ward, district, province } = event.customVenue;
      const parts = [street, ward, district, province].filter(Boolean);
      if (parts.length > 0) {
        location = parts.join(", ");
      }
    } else if (event.venue && typeof event.venue === "object" && event.venue.name) {
      location = event.venue.name;
    } else if (typeof event.venue === "string") {
      location = event.venue;
    }
    
    // ✅ FIXED: Map status từ backend ticket status (chỉ có PAID orders từ getMyTickets)
    // Backend getMyTickets chỉ trả về PAID orders, nên status luôn là "success"
    const frontendStatus: "processing" | "success" | "cancelled" = "success";
    
    // Format order date
    const orderDate = backendTicket.purchasedAt 
      ? new Date(backendTicket.purchasedAt).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })
      : new Date().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
    
    // Format endDate for filter (YYYY-MM-DD)
    const endDate = endTime ? endTime.toISOString().split("T")[0] : undefined;
    // Lưu endTime (ISO string) để kiểm tra chính xác cả ngày và giờ
    const endTimeISO = endTime ? endTime.toISOString() : undefined;
    
    return {
      id: backendTicket.ticketCode || backendTicket.ticketId,
      eventName: event.name || "Sự kiện",
      eventDate,
      eventTime,
      eventEndTime, // ✅ FIXED: Thêm giờ kết thúc
      eventStartDateTime, // ✅ FIXED: Thêm ngày giờ bắt đầu đầy đủ
      eventEndDateTime, // ✅ FIXED: Thêm ngày giờ kết thúc đầy đủ
      location,
      quantity: backendTicket.quantity,
      totalPrice: backendTicket.totalAmount,
      status: frontendStatus,
      orderDate,
      ticketType: backendTicket.ticketTypeName,
      endDate,
      endTime: endTimeISO, // ✅ FIXED: Lưu endTime để kiểm tra chính xác cả ngày và giờ
      hasReviewed: false,
      eventId: event.id,
    };
  };

  // ✅ FIXED: Load tickets from backend API - lấy TẤT CẢ orders (bao gồm CANCELLED)
  // QUAN TRỌNG: Dùng getMyOrders() thay vì getMyTickets() để lấy cả CANCELLED orders
  useEffect(() => {
    const loadTicketsFromAPI = async () => {
      setIsLoadingTickets(true);
      setTicketError(null);
      
      try {
        // ✅ FIXED: Lấy TẤT CẢ orders (bao gồm CANCELLED) thay vì chỉ PAID orders
        console.log('[MyTicketsPage] Loading all orders from API (including CANCELLED)...');
        const allOrders = await orderService.getMyOrders();
        
        console.log('[MyTicketsPage] Received orders from API:', {
          total: allOrders.length,
          orders: allOrders.map((o: any) => ({
            id: o._id || o.id,
            status: o.status,
            ticketTypeName: o.ticketTypeName
          }))
        });
        
        if (allOrders && allOrders.length > 0) {
          // ✅ FIXED: Map orders thành tickets - mỗi order chỉ tạo 1 ticket với quantity đúng
          // Khi bấm "Chi tiết" sẽ hiển thị đầy đủ các vé riêng biệt
          const mappedTickets: Ticket[] = [];
          
          for (const order of allOrders) {
            // Map order thành 1 ticket duy nhất (không tạo nhiều tickets)
            const ticket = mapBackendOrderToFrontendTicket(order);
            if (ticket) {
              // Mỗi order chỉ tạo 1 ticket, quantity sẽ được hiển thị trong ticket
              mappedTickets.push({
                ...ticket,
                orderId: order._id?.toString() || order.id, // ✅ FIXED: Lưu orderId để có thể lấy chi tiết sau
              });
            } else {
              console.warn('[MyTicketsPage] Skipped order (missing event data):', order._id || order.id);
            }
          }
          
          console.log('[MyTicketsPage] Mapped tickets:', {
            total: mappedTickets.length,
            byStatus: {
              success: mappedTickets.filter(t => t.status === 'success').length,
              cancelled: mappedTickets.filter(t => t.status === 'cancelled').length,
              processing: mappedTickets.filter(t => t.status === 'processing').length,
            }
          });
          
          // Remove duplicates (nếu có cùng id)
          const uniqueTickets = Array.from(
            new Map(mappedTickets.map(t => [t.id, t])).values()
          );
          
          // ✅ FIXED: Fetch chi tiết event đầy đủ cho mỗi ticket để lấy venue và organizer đầy đủ
          const ticketsWithFullDetails = await Promise.all(
            uniqueTickets.map(async (ticket) => {
              if (!ticket.eventId) return ticket;
              
              try {
                // Gọi API để lấy chi tiết event đầy đủ (có venue populate đầy đủ, organizer info)
                const fullEvent = await getEventById(ticket.eventId) as any;
                
                // Format venue đầy đủ từ fullEvent
                let location = "Chưa có địa điểm";
                
                if (fullEvent.customVenue) {
                  const parts: string[] = [];
                  if (fullEvent.customVenue.street) parts.push(fullEvent.customVenue.street);
                  if (fullEvent.customVenue.ward) {
                    const ward = typeof fullEvent.customVenue.ward === 'object' 
                      ? fullEvent.customVenue.ward.name 
                      : fullEvent.customVenue.ward;
                    if (ward) parts.push(ward);
                  }
                  if (fullEvent.customVenue.district) {
                    const district = typeof fullEvent.customVenue.district === 'object' 
                      ? fullEvent.customVenue.district.name 
                      : fullEvent.customVenue.district;
                    if (district) parts.push(district);
                  }
                  if (fullEvent.customVenue.province) {
                    const province = typeof fullEvent.customVenue.province === 'object' 
                      ? fullEvent.customVenue.province.name 
                      : fullEvent.customVenue.province;
                    if (province) parts.push(province);
                  }
                  if (parts.length > 0) {
                    location = parts.join(', ');
                  }
                } else if (fullEvent.venue && typeof fullEvent.venue === 'object') {
                  // Venue đã được populate với province, district, ward
                  const venueParts: string[] = [];
                  if (fullEvent.venue.name) venueParts.push(fullEvent.venue.name);
                  if (fullEvent.venue.street) venueParts.push(fullEvent.venue.street);
                  if (fullEvent.venue.ward && typeof fullEvent.venue.ward === 'object' && fullEvent.venue.ward.name) {
                    venueParts.push(fullEvent.venue.ward.name);
                  }
                  if (fullEvent.venue.district && typeof fullEvent.venue.district === 'object' && fullEvent.venue.district.name) {
                    venueParts.push(fullEvent.venue.district.name);
                  }
                  if (fullEvent.venue.province && typeof fullEvent.venue.province === 'object' && fullEvent.venue.province.name) {
                    venueParts.push(fullEvent.venue.province.name);
                  }
                  if (venueParts.length > 0) {
                    location = venueParts.join(', ');
                  } else if (fullEvent.venue.name) {
                    location = fullEvent.venue.name;
                  }
                } else if (typeof fullEvent.venue === 'string') {
                  location = fullEvent.venue;
                }
                
                // Cập nhật ticket với thông tin đầy đủ
                return {
                  ...ticket,
                  location: location, // Cập nhật location đầy đủ
                  // Có thể cập nhật thêm các thông tin khác nếu cần
                };
              } catch (err) {
                console.error(`[MyTicketsPage] Error fetching full event details for ${ticket.eventId}:`, err);
                // Nếu lỗi, giữ nguyên ticket với location từ dữ liệu cơ bản
                return ticket;
              }
            })
          );
          
          setTickets(ticketsWithFullDetails);
        } else {
          console.log('[MyTicketsPage] No orders from API');
          // ✅ FIXED: Không dùng localStorage fallback để tránh conflict với API data
          setTickets([]);
        }
      } catch (error: any) {
        console.error("[MyTicketsPage] Failed to load orders from API:", error);
        setTicketError(error.message || "Không thể tải danh sách vé");
        
        // ✅ FIXED: Không dùng localStorage fallback để tránh conflict với API data
        // Chỉ set empty array để tránh hiển thị data cũ không chính xác
        setTickets([]);
      } finally {
        setIsLoadingTickets(false);
      }
    };
    
    loadTicketsFromAPI();
  }, []);


  const getStatusInfo = (status: string) => {
    switch (status) {
      case "processing":
        return {
          label: "Đang xử lý",
          dotClass: "processing",
          badgeClass: "status-badge-processing",
          icon: Loader2
        };
      case "success":
        return {
          label: "Đã xác nhận",
          dotClass: "success",
          badgeClass: "status-badge-success",
          icon: CheckCircle2
        };
      case "cancelled":
        return {
          label: "Đã hủy",
          dotClass: "cancelled",
          badgeClass: "status-badge-cancelled",
          icon: XCircle
        };
      default:
        return {
          label: "Đang xử lý",
          dotClass: "processing",
          badgeClass: "status-badge-processing",
          icon: Loader2
        };
    }
  };

  const statusFilters = [
    { id: "all", label: "Tất cả" },
    { id: "success", label: "Thành công" },
    { id: "cancelled", label: "Đã hủy" },
  ];

  const timeFilters = [
    { id: "upcoming", label: "Sắp diễn ra" },
    { id: "finished", label: "Đã kết thúc" },
  ];

  const handleBuyTickets = () => {
    navigate("/events");
  };

  // Check if event has ended - so sánh cả ngày và giờ
  const isEventEnded = (endTime?: string, endDate?: string): boolean => {
    // Ưu tiên dùng endTime (ISO string) để so sánh chính xác cả ngày và giờ
    if (endTime) {
      const now = new Date();
      const eventEndTime = new Date(endTime);
      return eventEndTime < now; // So sánh cả ngày và giờ
    }
    // Fallback: nếu không có endTime, dùng endDate (chỉ so sánh ngày)
    if (endDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const eventEndDate = new Date(endDate);
      eventEndDate.setHours(0, 0, 0, 0);
      return eventEndDate < today;
    }
    return false;
  };

  // Handle review click
  const handleReviewClick = (eventId: string) => {
    navigate(`/dashboard/review/${eventId}`);
  };

  // Handle detail click
  const handleDetailClick = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setShowDetailModal(true);
  };

  // Handle close detail modal
  const handleCloseDetailModal = () => {
    setShowDetailModal(false);
    setSelectedTicket(null);
  };

  // ✅ FIXED: Disable body scroll when modal is open
  useEffect(() => {
    if (showDetailModal || showCancelModal) {
      // Save current scroll position
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
      
      return () => {
        // Restore scroll position when modal closes
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [showDetailModal, showCancelModal]);

  // Handle cancel click
  const handleCancelClick = (ticket: Ticket) => {
    setTicketToCancel(ticket);
    setShowCancelModal(true);
  };

  // Handle close cancel modal
  const handleCloseCancelModal = () => {
    setShowCancelModal(false);
    setTicketToCancel(null);
  };

  // ⚠️ LƯU Ý: Backend không có endpoint để cancel order bằng orderId
  // Chỉ update local state tạm thời, nhưng khi reload từ API, status sẽ quay lại như cũ
  // Để cancel thực sự, backend cần thêm endpoint PATCH /api/order/:orderId với body { status: "CANCELLED" }
  const handleConfirmCancel = async () => {
    if (!ticketToCancel) return;
    
    // ⚠️ Backend không có endpoint để cancel order, chỉ update local state
    // Update state tạm thời để UI phản hồi
    setTickets(prevTickets =>
      prevTickets.map(ticket =>
        ticket.orderId === ticketToCancel.orderId || ticket.id === ticketToCancel.id
          ? { ...ticket, status: "cancelled" as const }
          : ticket
      )
    );
    
    // ⚠️ LƯU Ý: Không thể gọi API cancel vì backend không có endpoint
    // Khi reload từ API, status sẽ quay lại như cũ vì backend chưa được update
    console.warn('[MyTicketsPage] Backend không có endpoint để cancel order. Chỉ update local state tạm thời.');
    
    setShowCancelModal(false);
    setTicketToCancel(null);
    
    // Hiển thị thông báo cho user
    alert('⚠️ Lưu ý: Backend hiện tại không có endpoint để hủy đơn hàng. Trạng thái hủy chỉ hiển thị tạm thời và sẽ quay lại khi reload trang. Vui lòng liên hệ admin để thêm tính năng này.');
  };


  // ✅ FIXED: Filter tickets based on status and time
  // QUAN TRỌNG: Tab "all" hiển thị tất cả (bao gồm cancelled), tab "success" chỉ hiển thị success
  const filteredTickets = tickets.filter((ticket) => {
    let statusMatch = false;

    if (statusFilter === "all") {
        // Tab "Tất cả": Hiển thị tất cả vé (bao gồm cả cancelled)
        statusMatch = true;
    } else if (statusFilter === "success") {
        // Tab "Thành công": CHỈ hiển thị vé có status "success" (KHÔNG bao gồm cancelled)
        statusMatch = ticket.status === "success";
    } else {
        // Tab "Đã hủy": CHỈ hiển thị vé có status "cancelled"
        statusMatch = ticket.status === statusFilter;
    }

    if (!statusMatch) return false;

    // [CẬP NHẬT LOGIC]: Chỉ áp dụng filter thời gian khi ở tab "Thành công"
    // Tab "Tất cả" sẽ hiển thị hết (gộp chung)
    if (statusFilter === "success") {
      const eventEnded = isEventEnded(ticket.endTime, ticket.endDate);
      if (timeFilter === "upcoming" && eventEnded) return false;
      if (timeFilter === "finished" && !eventEnded) return false;
      
      if (timeFilter === "finished" && ticket.status === "processing") return false;
    }

    return true;
  });

  // [LOGIC MỚI]: Sắp xếp vé
  // Nếu đang ở tab "Tất cả": Vé sắp diễn ra (endTime >= now) lên đầu, Vé đã kết thúc xuống cuối
  const sortedTickets = [...filteredTickets].sort((a, b) => {
    if (statusFilter === 'all') {
        const endedA = isEventEnded(a.endTime, a.endDate);
        const endedB = isEventEnded(b.endTime, b.endDate);
        
        // Nếu cùng trạng thái (cùng sắp diễn ra hoặc cùng đã qua) -> giữ nguyên thứ tự hoặc sort theo ngày (tùy chọn)
        if (endedA === endedB) return 0;
        
        // Nếu A chưa qua, B đã qua -> A lên trước (-1)
        // Nếu A đã qua, B chưa qua -> B lên trước (1)
        return endedA ? 1 : -1;
    }
    return 0; // Các tab khác giữ nguyên thứ tự mặc định
  });

  const hasTickets = sortedTickets.length > 0;

  return (
    <div className="my-tickets-page">
      {/* Tickets Header Bar */}
      <div className="tickets-header-bar">
        {/* LEFT SIDE: Icon + Title + Subtitle */}
        <div className="header-left">
          <div className="header-icon-wrapper">
            <IconTicket className="header-icon" size={24} />
          </div>
          <div className="header-text">
            <h1 className="page-title">Vé của tôi</h1>
            <p className="page-description">
              Quản lý và xem thông tin các vé sự kiện của bạn
            </p>
          </div>
        </div>
      </div>

      {/* Status Filters */}
      <div className="status-filters">
        {statusFilters.map((filter) => (
          <button
            key={filter.id}
            className={`status-filter-btn ${statusFilter === filter.id ? "active" : ""}`}
            onClick={() => setStatusFilter(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Time Filters - [CẬP NHẬT] Chỉ hiện khi statusFilter là "success" */}
      {statusFilter === "success" && (
        <div className="time-filters">
          {timeFilters.map((filter) => (
            <button
              key={filter.id}
              className={`time-filter-btn ${timeFilter === filter.id ? "active" : ""}`}
              onClick={() => setTimeFilter(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      )}

      {/* Loading State */}
      {isLoadingTickets && (
        <div className="loading-state">
          <Loader2 className="loading-spinner" size={48} />
          <p>Đang tải danh sách vé...</p>
        </div>
      )}

      {/* Error State */}
      {!isLoadingTickets && ticketError && (
        <div className="error-state">
          <p className="error-message">⚠️ {ticketError}</p>
          <p className="error-hint">Đang sử dụng dữ liệu từ bộ nhớ cục bộ (nếu có).</p>
        </div>
      )}

      {/* Tickets List - Sử dụng sortedTickets để render */}
      {!isLoadingTickets && hasTickets && (
        <div className="tickets-list">
          {sortedTickets.map((ticket) => {
            // ✅ FIXED: Không cần map lại status vì filter đã đúng
            // Tab "success" chỉ hiển thị vé có status "success", không có cancelled
            const statusInfo = getStatusInfo(ticket.status);
            const StatusIcon = statusInfo.icon;
            
            return (
            <div key={ticket.id} className="ticket-item">
              <div className="ticket-visual">
                  <div className={`ticket-status ${statusInfo.badgeClass}`}>
                    <StatusIcon size={16} className="status-icon" />
                    <span className="status-text">{statusInfo.label}</span>
                  </div>
                  <div className="ticket-main-left">
                    <div className="ticket-content">
                      <h3 className="event-name-small">{ticket.eventName.toUpperCase()}</h3>
                      <div className="ticket-details-grid">
                        {/* ✅ FIXED: Hiển thị ngày giờ bắt đầu với format "Ngày diễn ra: ... - Giờ: ..." */}
                        <div className="ticket-detail-item">
                          <div className="detail-icon-wrapper">
                            <Calendar size={16} className="detail-icon" />
                          </div>
                          <span className="detail-value">
                            {(() => {
                              let startDate = ticket.eventDate;
                              let startTime = ticket.eventTime;
                              
                              // Parse từ eventStartDateTime nếu có
                              if (ticket.eventStartDateTime) {
                                const parts = ticket.eventStartDateTime.split(' ');
                                if (parts.length >= 2) {
                                  startDate = parts[0];
                                  startTime = parts[1];
                                }
                              }
                              
                              return `Ngày diễn ra: ${startDate} - Giờ: ${startTime}`;
                            })()}
                          </span>
                        </div>
                        {/* ✅ FIXED: Hiển thị ngày giờ kết thúc với format "Ngày kết thúc: ... - Giờ: ..." */}
                        <div className="ticket-detail-item">
                          <div className="detail-icon-wrapper">
                            <Clock size={16} className="detail-icon" />
                          </div>
                          <span className="detail-value">
                            {(() => {
                              let endDate = ticket.eventDate;
                              let endTime = "Chưa có";
                              
                              // Ưu tiên eventEndDateTime
                              if (ticket.eventEndDateTime) {
                                const parts = ticket.eventEndDateTime.split(' ');
                                if (parts.length >= 2) {
                                  endDate = parts[0];
                                  endTime = parts[1];
                                }
                              } else if (ticket.eventEndTime) {
                                // Dùng eventDate và eventEndTime
                                endTime = ticket.eventEndTime;
                              } else if (ticket.endTime) {
                                // Parse từ endTime (ISO string)
                                try {
                                  const endTimeDate = new Date(ticket.endTime);
                                  endDate = endTimeDate.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
                                  endTime = endTimeDate.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
                                } catch (e) {
                                  console.error('[MyTicketsPage] Error parsing endTime:', e);
                                  return "Ngày kết thúc: Chưa có thông tin - Giờ: Chưa có";
                                }
                              } else {
                                return "Ngày kết thúc: Chưa có thông tin - Giờ: Chưa có";
                              }
                              
                              return `Ngày kết thúc: ${endDate} - Giờ: ${endTime}`;
                            })()}
                          </span>
                        </div>
                        <div className="ticket-detail-item">
                          <div className="detail-icon-wrapper">
                            <MapPin size={16} className="detail-icon" />
                          </div>
                          <span className="detail-value location">{ticket.location}</span>
                        </div>

                      </div>
                      <div className="ticket-meta-info">
                        <div className="meta-row">
                          <span className="meta-label">Loại vé:</span>
                          <span className="meta-value ticket-type-badge">{ticket.ticketType}</span>
                        </div>
                        <div className="meta-row">
                          <span className="meta-label">Số lượng:</span>
                          <span className="meta-value">{ticket.quantity} vé</span>
                        </div>
                        <div className="meta-row">
                          <span className="meta-label">Tổng tiền:</span>
                          <span className="meta-value price">{ticket.totalPrice.toLocaleString("vi-VN")} đ</span>
                        </div>
                        <div className="meta-row">
                          <span className="meta-label">Ngày đặt:</span>
                          <span className="meta-value">{ticket.orderDate}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="ticket-stub-right">
                    <div className="ticket-perforation">
                      <div className="perforation-dots"></div>
                    </div>
                    <div className="stub-content">
                      <div className="ticket-qr">
                        {QRCode ? (
                          <QRCode
                            value={`${window.location.origin}/verify?ticket=${ticket.id}`}
                            size={200}
                            qrStyle="dots"
                            eyeRadius={10}
                            fgColor="#000000"
                            bgColor="transparent"
                          />
                        ) : (
                          <svg width="250" height="250" viewBox="0 0 100 100" fill="none">
                            <rect x="10" y="10" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="25" y="10" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="35" y="10" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="10" y="25" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="20" y="25" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="35" y="25" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="10" y="35" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="25" y="35" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="35" y="35" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="50" y="10" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="60" y="10" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="75" y="10" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="50" y="25" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="65" y="25" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="75" y="25" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="50" y="35" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="60" y="35" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="75" y="35" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="10" y="50" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="20" y="50" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="35" y="50" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="10" y="65" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="25" y="65" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="35" y="65" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="10" y="75" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="20" y="75" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="35" y="75" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="50" y="50" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="65" y="50" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="75" y="50" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="50" y="65" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="60" y="65" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="75" y="65" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="50" y="75" width="10" height="10" fill="#1a1a1a"/>
                            <rect x="65" y="75" width="5" height="5" fill="#1a1a1a"/>
                            <rect x="75" y="75" width="5" height="5" fill="#1a1a1a"/>
                          </svg>
                        )}
                      </div>
                      <div className="ticket-id-display">
                        ID : {ticket.id}
                      </div>
                    </div>
                  </div>
                </div>

              <div className="ticket-card-footer">
                <button 
                  className="ticket-action-btn detail-btn"
                  onClick={() => handleDetailClick(ticket)}
                >
                  <Eye size={16} />
                  Chi tiết
                </button>
                {ticket.status !== "cancelled" && 
                 (ticket.status === "processing" || !isEventEnded(ticket.endTime, ticket.endDate)) && (
                  <button 
                    className="ticket-action-btn cancel"
                    onClick={() => handleCancelClick(ticket)}
                  >
                    <XCircle size={16} />
                    Hủy đơn
                  </button>
                )}
                {ticket.status === "success" && 
                 isEventEnded(ticket.endTime, ticket.endDate) && 
                 !ticket.hasReviewed && 
                 ticket.eventId && (
                  <button 
                    className="ticket-action-btn review-btn"
                    onClick={() => handleReviewClick(ticket.eventId!)}
                  >
                    <Star size={16} />
                    Đánh giá
                  </button>
                )}
              </div>
            </div>
          );
          })}
        </div>
      )}

      {/* Empty State */}
      {sortedTickets.length === 0 && (
        <div className="empty-state">
        <div className="empty-state-illustration">
          <svg
            width="300"
            height="300"
            viewBox="0 0 300 300"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="sunsetGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF6B35" />
                <stop offset="50%" stopColor="#FF8C61" />
                <stop offset="70%" stopColor="#FFB99D" />
                <stop offset="100%" stopColor="#FFE4CC" />
              </linearGradient>
              <linearGradient id="sunGradient" x1="0.5" y1="0" x2="0.5" y2="1">
                <stop offset="0%" stopColor="#FFD700" />
                <stop offset="100%" stopColor="#FFA500" />
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>
            <circle cx="150" cy="150" r="150" fill="url(#sunsetGradient)" />
            <circle cx="150" cy="210" r="50" fill="url(#sunGradient)" filter="url(#glow)" opacity="0.9" />
            <ellipse cx="150" cy="240" rx="50" ry="18" fill="#FFA500" opacity="0.5" />
            <g transform="translate(150, 120)">
              <rect x="-35" y="-20" width="70" height="40" rx="6" fill="#FFFFFF" opacity="0.95" />
              <rect x="-35" y="-20" width="70" height="40" rx="6" fill="none" stroke="#667eea" strokeWidth="2" />
              <line x1="0" y1="-20" x2="0" y2="20" stroke="#667eea" strokeWidth="2" strokeDasharray="4 4" />
              <circle cx="-20" cy="0" r="6" fill="#667eea" />
              <rect x="-10" y="-8" width="25" height="3" rx="1.5" fill="#764ba2" />
              <rect x="-10" y="-2" width="20" height="2" rx="1" fill="#c4b5fd" />
              <rect x="-10" y="2" width="15" height="2" rx="1" fill="#c4b5fd" />
              <rect x="10" y="-8" width="18" height="18" rx="2" fill="#f3f4f6" />
              <rect x="12" y="-6" width="3" height="3" fill="#667eea" />
              <rect x="17" y="-6" width="2" height="2" fill="#764ba2" />
              <rect x="21" y="-6" width="3" height="3" fill="#667eea" />
              <rect x="12" y="-2" width="2" height="2" fill="#764ba2" />
              <rect x="16" y="-2" width="4" height="4" fill="#667eea" />
              <rect x="22" y="-2" width="2" height="2" fill="#764ba2" />
              <rect x="12" y="2" width="3" height="3" fill="#667eea" />
              <rect x="17" y="2" width="2" height="2" fill="#764ba2" />
              <rect x="21" y="2" width="3" height="3" fill="#667eea" />
              <rect x="12" y="6" width="2" height="2" fill="#764ba2" />
              <rect x="16" y="6" width="4" height="4" fill="#667eea" />
              <rect x="22" y="6" width="2" height="2" fill="#764ba2" />
              <rect x="12" y="10" width="3" height="3" fill="#667eea" />
              <rect x="17" y="10" width="2" height="2" fill="#764ba2" />
              <rect x="21" y="10" width="3" height="3" fill="#667eea" />
            </g>
            <circle cx="80" cy="100" r="4" fill="#FFFFFF" opacity="0.6" />
            <circle cx="220" cy="90" r="3" fill="#FFFFFF" opacity="0.5" />
            <circle cx="90" cy="250" r="5" fill="#FFFFFF" opacity="0.4" />
            <circle cx="210" cy="260" r="3.5" fill="#FFFFFF" opacity="0.5" />
            <circle cx="260" cy="150" r="4" fill="#FFFFFF" opacity="0.45" />
            <path d="M0 250 Q75 245 150 250 T300 250 L300 300 L0 300 Z" fill="#FFB99D" opacity="0.3" />
            <path d="M0 260 Q75 255 150 260 T300 260 L300 300 L0 300 Z" fill="#FF8C61" opacity="0.2" />
          </svg>
        </div>
        <p className="empty-state-message">Bạn chưa có vé nào</p>
        <button className="buy-tickets-btn" onClick={handleBuyTickets}>
          Mua vé ngay
        </button>
        </div>
      )}

      {/* Ticket Detail Modals Component */}
      <TicketDetailModals
        showDetailModal={showDetailModal}
        selectedTicket={selectedTicket}
        showCancelModal={showCancelModal}
        ticketToCancel={ticketToCancel}
        onCloseDetailModal={handleCloseDetailModal}
        onCloseCancelModal={handleCloseCancelModal}
        onConfirmCancel={handleConfirmCancel}
        getStatusInfo={getStatusInfo}
      />

    </div>
  );
};

export default MyTicketsPage;