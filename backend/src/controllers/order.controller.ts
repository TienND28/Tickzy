import type { Request, Response } from "express";
import { OrderService } from "../services/order.service";

export const OrderController = {
  /**
   * POST /api/order
   * Tạo order và thanh toán bằng ví
   */
  async createOrder(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Validation đã được xử lý bởi middleware
      const { eventId, quantity, ticketTypeIndex, buyerName, buyerEmail, buyerPhone, notes } = req.body;

      // Create order with wallet payment
      const result = await OrderService.createOrderWithWallet({
        userId,
        eventId,
        quantity,
        ticketTypeIndex,
        buyerName,
        buyerEmail,
        buyerPhone,
        notes,
      });

      return res.status(201).json({
        success: true,
        message: "Order created and paid successfully",
        data: {
          orderId: result.order._id,
          status: result.order.status,
          totalAmount: result.order.totalAmount,
          quantity: result.order.quantity,
          ticketTypeName: result.order.ticketTypeName,
          ticketTypeIndex: result.order.ticketTypeIndex,
          ticketPrice: result.order.ticketPrice,
          transactionId: result.transactionId,
          remainingBalance: result.remainingBalance,
          createdAt: result.order.createdAt,
        },
      });
    } catch (err: any) {
      console.error("[OrderController] createOrder error:", err);

      // Handle specific errors
      if (err.message === "Event not found") {
        return res.status(404).json({ message: err.message });
      }

      if (err.message === "Wallet not found. Please create a wallet first.") {
        return res.status(404).json({ message: err.message });
      }

      if (err.message === "Insufficient balance") {
        return res.status(400).json({ message: err.message });
      }

      if (err.message.includes("Not enough tickets available")) {
        return res.status(400).json({ message: err.message });
      }

      if (err.message === "Invalid ticket type index") {
        return res.status(400).json({ message: err.message });
      }

      if (err.message === "Event has no ticket types available") {
        return res.status(400).json({ message: err.message });
      }

      return res.status(500).json({
        message: err.message || "Internal server error",
      });
    }
  },


  async getMyOrders(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { status, limit, skip } = req.query;

      const options: any = {};
      if (status) {
        options.status = status;
      }
      if (limit) {
        options.limit = parseInt(limit as string, 10);
      }
      if (skip) {
        options.skip = parseInt(skip as string, 10);
      }

      const result = await OrderService.getOrdersByUser(userId.toString(), options);

      return res.status(200).json({
        success: true,
        data: result.orders,
        pagination: {
          total: result.total,
          limit: options.limit || 50,
          skip: options.skip || 0,
        },
      });
    } catch (err: any) {
      console.error("[OrderController] getMyOrders error:", err);
      return res.status(500).json({
        message: err.message || "Internal server error",
      });
    }
  },

  async getMyTickets(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const tickets = await OrderService.getMyTickets(userId.toString());

      return res.status(200).json({
        success: true,
        message: "Tickets retrieved successfully",
        data: tickets,
        total: tickets.length,
      });
    } catch (err: any) {
      console.error("[OrderController] getMyTickets error:", err);
      return res.status(500).json({
        message: err.message || "Internal server error",
      });
    }
  },

  async getTicketDetail(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { ticketId } = req.params;
      if (!ticketId) {
        return res.status(400).json({ message: "Ticket ID is required" });
      }

      const ticket = await OrderService.getTicketDetail(ticketId, userId.toString());

      if (!ticket) {
        return res.status(404).json({
          success: false,
          message: "Ticket not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Ticket detail retrieved successfully",
        data: ticket,
      });
    } catch (err: any) {
      console.error("[OrderController] getTicketDetail error:", err);

      if (err.message === "Invalid ticket ID format" || err.message === "Invalid ticket index") {
        return res.status(400).json({
          success: false,
          message: err.message,
        });
      }

      if (err.message === "Ticket index exceeds order quantity") {
        return res.status(404).json({
          success: false,
          message: err.message,
        });
      }

      return res.status(500).json({
        success: false,
        message: err.message || "Internal server error",
      });
    }
  },

  /**
   * GET /api/order/filter/:filterType
   * Lọc orders theo trạng thái sự kiện
   * filterType: "upcoming" | "past" | "can-review"
   */
  async getOrdersByEventStatus(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { filterType } = req.params;
      const { limit, skip } = req.query;

      // Validate filterType
      if (!["upcoming", "past", "can-review"].includes(filterType)) {
        return res.status(400).json({
          message: "Invalid filterType. Must be one of: upcoming, past, can-review",
        });
      }

      const options: any = {};
      if (limit) {
        options.limit = parseInt(limit as string, 10);
      }
      if (skip) {
        options.skip = parseInt(skip as string, 10);
      }

      const result = await OrderService.getOrdersByEventStatus(
        userId.toString(),
        filterType as "upcoming" | "past" | "can-review",
        options
      );

      return res.status(200).json({
        success: true,
        message: `Orders filtered by ${filterType} successfully`,
        data: result.orders,
        pagination: {
          total: result.total,
          limit: options.limit || 50,
          skip: options.skip || 0,
        },
      });
    } catch (err: any) {
      console.error("[OrderController] getOrdersByEventStatus error:", err);
      return res.status(500).json({
        message: err.message || "Internal server error",
      });
    }
  },

  /**
   * GET /api/order/reviewed
   * Lấy danh sách orders của user đã được đánh giá thành công
   */
  async getReviewedOrders(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { limit, skip } = req.query;

      const options: any = {};
      if (limit) {
        options.limit = parseInt(limit as string, 10);
      }
      if (skip) {
        options.skip = parseInt(skip as string, 10);
      }

      const result = await OrderService.getReviewedOrders(
        userId.toString(),
        options
      );

      return res.status(200).json({
        success: true,
        message: "Reviewed orders retrieved successfully",
        data: result.orders,
        pagination: {
          total: result.total,
          limit: options.limit || 50,
          skip: options.skip || 0,
        },
      });
    } catch (err: any) {
      console.error("[OrderController] getReviewedOrders error:", err);
      return res.status(500).json({
        message: err.message || "Internal server error",
      });
    }
  },
};

