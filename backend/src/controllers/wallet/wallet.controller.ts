import type { Request, Response } from "express";
import { WalletService } from "../../services/wallet.service";
import { processWalletDeposit } from "../../services/payos.service";

export const WalletController = {
  async getWallet(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const result = await WalletService.getOrCreateWallet(userId);
      return res.status(200).json(result);
    } catch (err: any) {
      console.error("[getWallet]", err);
      return res.status(500).json({ message: err.message });
    }
  },

  async deposit(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { amount, description } = req.body;
      const result = await WalletService.deposit(userId, amount, description);

      console.info(`[deposit] User ${userId}, Amount: ${amount}`);
      return res.status(200).json(result);
    } catch (err: any) {
      console.error("[deposit]", err);
      if (err.message === "Insufficient balance") {
        return res.status(400).json({ message: err.message });
      }
      return res.status(500).json({ message: err.message });
    }
  },

  async payment(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { amount, description, eventId } = req.body;
      const result = await WalletService.payment(userId, amount, description, eventId);

      console.info(`[payment] User ${userId}, Amount: ${amount}`);
      return res.status(200).json(result);
    } catch (err: any) {
      console.error("[payment]", err);
      if (err.message === "Insufficient balance") {
        return res.status(400).json({
          message: err.message,
          currentBalance: err.currentBalance,
          requestedAmount: err.requestedAmount,
        });
      }
      return res.status(500).json({ message: err.message });
    }
  },

  async verifyDeposit(req: Request, res: Response) {
    try {
      const { orderCode, amount } = req.body;
      const userId = (req as any).user?._id?.toString();

      if (!orderCode || !userId) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
      }

      const result = await processWalletDeposit({
        orderCode,
        amount: Number(amount),
        userId,
      });

      return res.status(200).json(result);
    } catch (error: any) {
      console.error("[verifyDeposit]", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Internal server error",
        code: "DEPOSIT_FAILED",
      });
    }
  },
};
