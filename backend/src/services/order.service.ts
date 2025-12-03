import { Types } from "mongoose";
import QRCode from "qrcode";
import { Order, type IOrder } from "../models/order.model";
import { Event } from "../models/event.model";
import { Wallet } from "../models/wallet.model";
import { TransactionService } from "./transaction.service";
import { FeedbackModel } from "../models/feedback.model";
import { RevenueTrackingService } from "./event-revenue";
import { EmailService } from "./email.service";


export interface CreateOrderWithWalletParams {
  userId: string | Types.ObjectId;
  eventId: string;
  quantity: number;
  ticketTypeIndex: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  notes?: string;
}

export interface CreateOrderResult {
  order: IOrder;
  transactionId: string;
  remainingBalance: number;
}

export const OrderService = {
  /**
   * Tạo order và thanh toán bằng ví
   * Kiểm tra số dư, trừ tiền, tạo transaction, cập nhật số lượng vé
   */
  async createOrderWithWallet(
    params: CreateOrderWithWalletParams
  ): Promise<CreateOrderResult> {
    const { userId, eventId, quantity, ticketTypeIndex, buyerName, buyerEmail, buyerPhone, notes } = params;

    // 1. Kiểm tra event tồn tại
    const event = await Event.findById(eventId);
    if (!event) {
      throw new Error("Event not found");
    }

    // 2. Kiểm tra ticketTypes có dữ liệu
    if (!event.ticketTypes || event.ticketTypes.length === 0) {
      throw new Error("Event has no ticket types available");
    }

    // 3. Kiểm tra ticketTypeIndex hợp lệ
    if (ticketTypeIndex < 0 || ticketTypeIndex >= event.ticketTypes.length) {
      throw new Error("Invalid ticket type index");
    }

    const ticketType = event.ticketTypes[ticketTypeIndex];

    // 4. Kiểm tra số lượng vé còn lại
    if (quantity > ticketType.quantity) {
      throw new Error(
        `Not enough tickets available. Only ${ticketType.quantity} tickets left for ${ticketType.name}`
      );
    }

    // 5. Tính tổng tiền
    const totalAmount = ticketType.price * quantity;
    if (totalAmount < 0) {
      throw new Error("Invalid total amount");
    }

    // 6. Kiểm tra ví tồn tại và số dư
    const wallet = await Wallet.findOne({ userId });
    if (!wallet) {
      throw new Error("Wallet not found. Please create a wallet first.");
    }

    if (wallet.balance < totalAmount) {
      throw new Error("Insufficient balance");
    }

    // 7. Tạo order với status PENDING trước
    const order = await Order.create({
      userId: new Types.ObjectId(userId),
      eventId: new Types.ObjectId(eventId),
      quantity,
      totalAmount,
      ticketTypeName: ticketType.name,
      ticketTypeIndex: ticketTypeIndex,
      ticketPrice: ticketType.price,
      status: "PENDING",
      paymentMethod: "WALLET",
      buyerName,
      buyerEmail,
      buyerPhone,
      notes,
    });

    try {
      // 8. Trừ tiền từ ví
      wallet.balance -= totalAmount;
      await wallet.save();

      // 9. Tạo transaction
      const transaction = await TransactionService.createTransaction({
        fromWallet: wallet._id,
        type: "purchase",
        amount: totalAmount,
        status: "completed",
        description: `Mua ${quantity} vé ${ticketType.name} cho sự kiện ${event.name || eventId}`,
        eventId: new Types.ObjectId(eventId),
        orderId: order._id,
      });

      // 10. Tạo ticketCode cho order
      const ticketCode = `TK-${order._id.toString().slice(-8).toUpperCase()}`;

      // 11. Cập nhật order với transactionId, status PAID và ticketCode
      const updatedOrder = await Order.findByIdAndUpdate(
        order._id,
        {
          transactionId: transaction._id,
          status: "PAID",
          ticketCode,
        },
        { new: true }
      );

      if (!updatedOrder) {
        throw new Error("Failed to update order");
      }

      // 12. Giảm số lượng vé còn lại trong event
      // Cần cập nhật đúng ticketType tại index ticketTypeIndex
      await Event.findByIdAndUpdate(
        eventId,
        {
          $inc: {
            [`ticketTypes.${ticketTypeIndex}.quantity`]: -quantity
          }
        },
        { new: true }
      );

      // 13. Ghi nhận doanh thu vào admin wallet và event revenue
      try {
        await RevenueTrackingService.recordTicketSale(
          new Types.ObjectId(eventId),
          event.organizerId,
          totalAmount,
          quantity,
          event.endTime || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // Default 30 days if no endTime
        );
      } catch (revenueError) {
        console.error("Failed to record event revenue:", revenueError);
        // Không throw error để không ảnh hưởng đến flow chính
      }

      // 14. Gửi email thông báo đặt vé thành công
      try {
        // Lấy thông tin venue nếu có
        let venueName: string | undefined;
        if (event.customVenue) {
          // Tạo địa chỉ từ các field của customVenue
          const parts = [
            event.customVenue.street,
            event.customVenue.ward,
            event.customVenue.district,
            event.customVenue.province,
          ].filter(Boolean);
          venueName = parts.join(", ");
        } else if (event.venue) {
          // Nếu có venue ID, có thể populate để lấy tên (tùy vào cấu trúc model)
          venueName = "Event Venue"; // Placeholder
        }

        await EmailService.sendTicketPurchaseSuccessEmail({
          to: buyerEmail,
          buyerName: buyerName,
          eventName: event.name || "Event",
          ticketTypeName: ticketType.name,
          quantity: quantity,
          ticketPrice: ticketType.price,
          totalAmount: totalAmount,
          ticketCode: ticketCode,
          eventStartTime: event.startTime,
          eventEndTime: event.endTime,
          venueName: venueName,
          orderCode: updatedOrder._id.toString(),
          purchasedAt: updatedOrder.createdAt,
          currency: "VND",
        });
      } catch (emailError) {
        console.error("Failed to send ticket purchase confirmation email:", emailError);
        // Không throw error để không ảnh hưởng đến flow chính
      }


      return {
        order: updatedOrder,
        transactionId: transaction._id.toString(),
        remainingBalance: wallet.balance,
      };
    } catch (error) {
      // Nếu có lỗi trong quá trình thanh toán, cập nhật order status thành FAILED
      order.status = "FAILED";
      await order.save();
      throw error;
    }
  },

  /**
   * Lấy danh sách orders của user
   */
  async getOrdersByUser(
    userId: string,
    options?: { status?: string; limit?: number; skip?: number }
  ): Promise<{ orders: IOrder[]; total: number }> {
    const query: any = { userId };
    if (options?.status) {
      query.status = options.status;
    }

    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate("eventId", "name startTime endTime eventImage")
      .populate("transactionId")
      .sort({ createdAt: -1 })
      .limit(options?.limit || 50)
      .skip(options?.skip || 0);

    return { orders, total };
  },

  /**
   * Lấy danh sách vé đã mua (PAID) của user với QR code và thông tin đầy đủ
   */
  async getMyTickets(userId: string): Promise<any[]> {
    const orders = await Order.find({
      userId: new Types.ObjectId(userId),
      status: "PAID",
    })
      .populate({
        path: "eventId",
        select: "name description startTime endTime eventImage coverImage customVenue venue",
        populate: {
          path: "venue",
          select: "name street mapUrl coordinates",
          populate: [
            { path: "province", select: "name" },
            { path: "district", select: "name" },
            { path: "ward", select: "name" }
          ]
        }
      })
      .sort({ createdAt: -1 });

    const now = new Date();
    const tickets: any[] = [];

    for (const order of orders) {
      const event = order.eventId as any;
      if (!event) continue;

      // Xác định trạng thái vé
      let ticketStatus: "valid" | "expired" | "used";
      if (order.isUsed) {
        ticketStatus = "used";
      } else if (event.endTime && new Date(event.endTime) < now) {
        ticketStatus = "expired";
      } else {
        ticketStatus = "valid";
      }

      // Tạo QR code data (chứa ticketCode và orderId để verify)
      const qrData = JSON.stringify({
        ticketCode: order.ticketCode || `TK-${order._id.toString().slice(-8).toUpperCase()}`,
        orderId: order._id.toString(),
        eventId: event._id.toString(),
        userId: userId,
      });

      // Generate QR code base64
      let qrCodeBase64 = "";
      try {
        qrCodeBase64 = await QRCode.toDataURL(qrData, {
          errorCorrectionLevel: "M",
          type: "image/png",
          width: 300,
          margin: 1,
        });
      } catch (error) {
        console.error("Error generating QR code:", error);
      }

      // Tạo danh sách vé (nếu quantity > 1, tạo nhiều vé)
      for (let i = 1; i <= order.quantity; i++) {
        const ticketCode = order.quantity > 1
          ? `${order.ticketCode || `TK-${order._id.toString().slice(-8).toUpperCase()}`}-${i}`
          : order.ticketCode || `TK-${order._id.toString().slice(-8).toUpperCase()}`;

        tickets.push({
          ticketId: `${order._id.toString()}-${i}`,
          ticketCode,
          orderId: order._id.toString(),
          qrCode: qrCodeBase64,
          qrData: qrData,
          status: ticketStatus,
          isUsed: order.isUsed,
          usedAt: order.usedAt,
          quantity: order.quantity,
          ticketIndex: i,
          ticketTypeName: order.ticketTypeName,
          ticketTypeIndex: order.ticketTypeIndex,
          ticketPrice: order.ticketPrice,
          totalAmount: order.totalAmount,
          event: {
            id: event._id.toString(),
            name: event.name,
            description: event.description,
            startTime: event.startTime,
            endTime: event.endTime,
            eventImage: event.eventImage,
            coverImage: event.coverImage,
            venue: event.venue,
            customVenue: event.customVenue,
          },
          buyer: {
            name: order.buyerName,
            email: order.buyerEmail,
            phone: order.buyerPhone,
          },
          purchasedAt: order.createdAt,
        });
      }
    }

    return tickets;
  },

  /**
   * Lấy chi tiết một vé theo ticketId
   * 
   * ticketId format: {orderId}-{ticketIndex}
   * - orderId: MongoDB ObjectId của order (24 ký tự hex, ví dụ: "6929dea1ca192cb0143fc135")
   * - ticketIndex: Chỉ số vé trong order (bắt đầu từ 1)
   * 
   * Ví dụ: 
   * - Nếu order có quantity = 1: ticketId = "6929dea1ca192cb0143fc135-1"
   * - Nếu order có quantity = 3: có 3 vé với ticketId:
   *   - "6929dea1ca192cb0143fc135-1" (vé thứ 1)
   *   - "6929dea1ca192cb0143fc135-2" (vé thứ 2)
   *   - "6929dea1ca192cb0143fc135-3" (vé thứ 3)
   */
  async getTicketDetail(ticketId: string, userId: string): Promise<any | null> {
    // Parse ticketId: orderId-ticketIndex
    // Tìm vị trí dấu "-" cuối cùng để tách orderId và ticketIndex
    // (Vì ObjectId có thể chứa dấu "-" nên phải tìm từ cuối lên)
    const lastDashIndex = ticketId.lastIndexOf("-");
    if (lastDashIndex === -1 || lastDashIndex === ticketId.length - 1) {
      throw new Error("Invalid ticket ID format. Expected format: {orderId}-{ticketIndex}");
    }

    // orderId: phần trước dấu "-" cuối cùng
    const orderId = ticketId.substring(0, lastDashIndex);
    // ticketIndex: phần sau dấu "-" cuối cùng (số từ 1 trở lên)
    const ticketIndexStr = ticketId.substring(lastDashIndex + 1);
    const ticketIndex = parseInt(ticketIndexStr, 10);

    if (isNaN(ticketIndex) || ticketIndex < 1) {
      throw new Error(`Invalid ticket index: "${ticketIndexStr}". Must be a number >= 1`);
    }

    // Validate ObjectId format (24 hex characters: 0-9, a-f)
    if (!Types.ObjectId.isValid(orderId)) {
      throw new Error(`Invalid order ID format: "${orderId}". Must be a valid MongoDB ObjectId (24 hex characters)`);
    }

    // Tìm order
    const order = await Order.findOne({
      _id: orderId,
      userId: new Types.ObjectId(userId),
      status: "PAID",
    }).populate("eventId", "name description startTime endTime eventImage coverImage customVenue venue");

    if (!order) {
      return null;
    }

    // Kiểm tra ticketIndex hợp lệ
    if (ticketIndex > order.quantity) {
      throw new Error("Ticket index exceeds order quantity");
    }

    const event = order.eventId as any;
    if (!event) {
      throw new Error("Event not found");
    }

    const now = new Date();

    // Xác định trạng thái vé
    let ticketStatus: "valid" | "expired" | "used";
    if (order.isUsed) {
      ticketStatus = "used";
    } else if (event.endTime && new Date(event.endTime) < now) {
      ticketStatus = "expired";
    } else {
      ticketStatus = "valid";
    }

    // Tạo ticketCode
    const ticketCode = order.quantity > 1
      ? `${order.ticketCode || `TK-${order._id.toString().slice(-8).toUpperCase()}`}-${ticketIndex}`
      : order.ticketCode || `TK-${order._id.toString().slice(-8).toUpperCase()}`;

    // Tạo QR code data
    const qrData = JSON.stringify({
      ticketCode,
      orderId: order._id.toString(),
      eventId: event._id.toString(),
      userId: userId,
      ticketIndex,
    });

    // Generate QR code base64
    let qrCodeBase64 = "";
    try {
      qrCodeBase64 = await QRCode.toDataURL(qrData, {
        errorCorrectionLevel: "M",
        type: "image/png",
        width: 300,
        margin: 1,
      });
    } catch (error) {
      console.error("Error generating QR code:", error);
    }

    // Format thời gian sự kiện
    const formatEventTime = (date: Date | undefined) => {
      if (!date) return null;
      return new Date(date).toISOString();
    };

    return {
      ticketId, // Format: {orderId}-{ticketIndex} (ví dụ: "6929dea1ca192cb0143fc135-1")
      ticketCode, // Mã vé hiển thị (ví dụ: "TK-143FC135-1")
      orderId: order._id.toString(), // ID của order trong database
      ticketIndex, // Chỉ số vé trong order (1, 2, 3... nếu quantity > 1)
      qrCode: qrCodeBase64,
      qrData: qrData,
      status: ticketStatus,
      isUsed: order.isUsed,
      usedAt: order.usedAt,
      seatNumber: null, // Có thể thêm sau nếu cần
      event: {
        id: event._id.toString(),
        name: event.name || "N/A",
        description: event.description,
        startTime: formatEventTime(event.startTime),
        endTime: formatEventTime(event.endTime),
        eventImage: event.eventImage,
        coverImage: event.coverImage,
        venue: event.venue,
        customVenue: event.customVenue,
      },
      ticketType: {
        name: order.ticketTypeName,
        index: order.ticketTypeIndex,
        price: order.ticketPrice,
      },
      buyer: {
        name: order.buyerName,
        email: order.buyerEmail,
        phone: order.buyerPhone,
      },
      orderInfo: {
        quantity: order.quantity,
        totalAmount: order.totalAmount,
        purchasedAt: order.createdAt,
        paymentMethod: order.paymentMethod,
      },
    };
  },

  /**
   * Lọc orders của user theo trạng thái sự kiện
   * @param userId - ID của user
   * @param filterType - Loại filter: "upcoming" | "past" | "can-review"
   *   - "upcoming": Mua vé thành công, sự kiện chưa bắt đầu
   *   - "past": Mua vé thành công, sự kiện đã kết thúc (đã đi)
   *   - "can-review": Chỉ hiển thị sự kiện đã đi để đánh giá (nếu chưa đánh giá)
   * @param options - Pagination options
   */
  async getOrdersByEventStatus(
    userId: string,
    filterType: "upcoming" | "past" | "can-review",
    options?: { limit?: number; skip?: number }
  ): Promise<{ orders: any[]; total: number }> {
    const now = new Date();
    const userIdObj = new Types.ObjectId(userId);

    // Base query: chỉ lấy orders PAID của user
    const baseQuery: any = {
      userId: userIdObj,
      status: "PAID",
    };

    // Lấy tất cả feedback của user trước để tối ưu query (cho filterType "past" và "can-review")
    let reviewedEventIds = new Set<string>();
    if (filterType === "past" || filterType === "can-review") {
      const userFeedbacks = await FeedbackModel.find({ userId: userIdObj });
      userFeedbacks.forEach((fb) => {
        if (fb.eventId) {
          const eventIdStr = fb.eventId instanceof Types.ObjectId
            ? fb.eventId.toString()
            : String(fb.eventId);
          reviewedEventIds.add(eventIdStr);
        }
      });
    }

    // Lấy tất cả orders PAID và populate event với venue để filter
    const allOrders = await Order.find(baseQuery)
      .populate({
        path: "eventId",
        select: "name startTime endTime eventImage coverImage customVenue venue",
        populate: {
          path: "venue",
          select: "name street mapUrl coordinates",
          populate: [
            { path: "province", select: "name" },
            { path: "district", select: "name" },
            { path: "ward", select: "name" }
          ]
        }
      })
      .sort({ createdAt: -1 });

    let filteredOrders: any[] = [];

    for (const order of allOrders) {
      const event = order.eventId as any;
      if (!event || !event.startTime || !event.endTime) continue;

      const startTime = new Date(event.startTime);
      const endTime = new Date(event.endTime);

      // Lấy eventId để so sánh
      const eventIdStr = event._id ? event._id.toString() : null;
      if (!eventIdStr) continue;

      if (filterType === "upcoming") {
        // Sự kiện chưa bắt đầu
        if (startTime > now) {
          filteredOrders.push({
            ...order.toObject(),
            eventStatus: "upcoming",
          });
        }
      } else if (filterType === "past") {
        // Sự kiện đã được đánh giá thành công
        if (reviewedEventIds.has(eventIdStr)) {
          filteredOrders.push({
            ...order.toObject(),
            eventStatus: "past",
          });
        }
      } else if (filterType === "can-review") {
        // Sự kiện đã kết thúc và chưa đánh giá
        if (endTime < now && !reviewedEventIds.has(eventIdStr)) {
          filteredOrders.push({
            ...order.toObject(),
            eventStatus: "past",
            canReview: true,
          });
        }
      }
    }

    // Apply pagination
    const total = filteredOrders.length;
    const limit = options?.limit || 50;
    const skip = options?.skip || 0;
    const paginatedOrders = filteredOrders.slice(skip, skip + limit);

    return {
      orders: paginatedOrders,
      total,
    };
  },

  /**
   * Lấy danh sách orders của user đã được đánh giá thành công
   * @param userId - ID của user
   * @param options - Pagination options
   */
  async getReviewedOrders(
    userId: string,
    options?: { limit?: number; skip?: number }
  ): Promise<{ orders: any[]; total: number }> {
    const userIdObj = new Types.ObjectId(userId);

    // Base query: chỉ lấy orders PAID của user
    const baseQuery: any = {
      userId: userIdObj,
      status: "PAID",
    };

    // Lấy tất cả feedback của user trước để tối ưu query
    const userFeedbacks = await FeedbackModel.find({ userId: userIdObj });
    
    // Filter và map chỉ những feedback có eventId hợp lệ
    const validFeedbacks = userFeedbacks.filter((fb) => fb.eventId != null);
    
    // Nếu không có feedback nào, trả về mảng rỗng
    if (validFeedbacks.length === 0) {
      return {
        orders: [],
        total: 0,
      };
    }

    // Tạo Set để lưu eventIds đã được đánh giá (dạng string để so sánh)
    const reviewedEventIdSet = new Set<string>();
    const feedbackMap = new Map<string, typeof validFeedbacks[0]>();
    
    validFeedbacks.forEach((fb) => {
      const eventId = fb.eventId;
      let eventIdStr: string;
      
      if (eventId instanceof Types.ObjectId) {
        eventIdStr = eventId.toString();
      } else if (eventId && typeof eventId === 'object' && '_id' in eventId) {
        eventIdStr = (eventId as any)._id.toString();
      } else {
        eventIdStr = String(eventId);
      }
      
      reviewedEventIdSet.add(eventIdStr);
      feedbackMap.set(eventIdStr, fb);
    });

    // Lấy tất cả orders PAID của user
    const allOrders = await Order.find(baseQuery)
      .populate("eventId", "name startTime endTime eventImage coverImage")
      .sort({ createdAt: -1 });

    let reviewedOrders: any[] = [];

    // Filter orders có feedback
    for (const order of allOrders) {
      const orderEventId = order.eventId;
      if (!orderEventId) continue;

      // Lấy eventId từ order (có thể là ObjectId hoặc đã populate)
      let eventIdStr: string;
      if (orderEventId instanceof Types.ObjectId) {
        eventIdStr = orderEventId.toString();
      } else if (typeof orderEventId === 'object' && orderEventId !== null && '_id' in orderEventId) {
        // Đã populate - eventId là object với _id
        eventIdStr = (orderEventId as any)._id.toString();
      } else {
        continue;
      }

      // Kiểm tra xem eventId này có trong danh sách đã đánh giá không
      if (reviewedEventIdSet.has(eventIdStr)) {
        const feedback = feedbackMap.get(eventIdStr);
        if (feedback) {
          reviewedOrders.push({
            ...order.toObject(),
            eventStatus: "reviewed",
            feedback: {
              comment: feedback.comment,
              tags: feedback.tags,
              images: feedback.images,
              createdAt: feedback.createdAt,
            },
          });
        }
      }
    }

    // Apply pagination
    const total = reviewedOrders.length;
    const limit = options?.limit || 50;
    const skip = options?.skip || 0;
    const paginatedOrders = reviewedOrders.slice(skip, skip + limit);

    return {
      orders: paginatedOrders,
      total,
    };
  },
};

