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

      const { eventId, quantity, ticketTypeIndex, buyerName, buyerEmail, buyerPhone, notes } = req.body;

      // Validate required fields
      if (!eventId || !quantity || ticketTypeIndex === undefined) {
        return res.status(400).json({
          message: "Missing required fields: eventId, quantity, ticketTypeIndex",
        });
      }

      if (!buyerName || !buyerEmail || !buyerPhone) {
        return res.status(400).json({
          message: "Missing required fields: buyerName, buyerEmail, buyerPhone",
        });
      }

      // Validate quantity
      if (quantity <= 0 || !Number.isInteger(quantity)) {
        return res.status(400).json({
          message: "Quantity must be a positive integer",
        });
      }

      // Validate ticketTypeIndex
      if (ticketTypeIndex < 0 || !Number.isInteger(ticketTypeIndex)) {
        return res.status(400).json({
          message: "Invalid ticketTypeIndex",
        });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(buyerEmail)) {
        return res.status(400).json({
          message: "Invalid email format",
        });
      }

      // Validate phone format (9-11 digits)
      const phoneRegex = /^[0-9]{9,11}$/;
      if (!phoneRegex.test(buyerPhone.replace(/\s/g, ""))) {
        return res.status(400).json({
          message: "Invalid phone format (9-11 digits)",
        });
      }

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

  /**
   * GET /api/order/:id
   * Lấy thông tin order theo ID
   */
  async getOrderById(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ message: "Order ID is required" });
      }

      const order = await OrderService.getOrderById(id, userId?.toString());

      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      return res.status(200).json({
        success: true,
        data: order,
      });
    } catch (err: any) {
      console.error("[OrderController] getOrderById error:", err);
      return res.status(500).json({
        message: err.message || "Internal server error",
      });
    }
  },

  /**
   * GET /api/order
   * Lấy danh sách orders của user hiện tại
   */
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

  /**
   * GET /api/order/my-tickets
   * Lấy danh sách vé đã mua (PAID) với QR code và thông tin đầy đủ
   */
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

  /**
   * GET /api/order/ticket/:ticketId
   * Xem chi tiết một vé cụ thể
   */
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
};

