import type { Request, Response } from "express";
import { WalletService } from "../../services/wallet.service";
import { validatePaymentAmount } from "../../services/payos.service";

export const WalletController = {
  async getWallet(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const result = await WalletService.getOrCreateWallet(userId);
      return res.status(200).json(result);
    } catch (err: any) {
      return res.status(500).json({ message: err.message });
    }
  },

  async createDepositIntent(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const { amount, description } = req.body;
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      const validation = validatePaymentAmount(amount);
      if (!validation.valid) {
        return res.status(400).json({ message: validation.error });
      }

      const data = await WalletService.createDepositIntent(userId, amount, description);
      return res.status(201).json({ success: true, data });
    } catch (err: any) {
      return res.status(500).json({ message: err.message });
    }
  },

  async checkDepositStatus(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const { orderCode } = req.params;
      if (!orderCode) {
        return res.status(400).json({ message: "orderCode required" });
      }

      const result = await WalletService.checkDepositStatus(orderCode);
      if (!result.found) {
        return res.status(404).json({ message: "Transaction not found" });
      }

      return res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      return res.status(500).json({ message: err.message });
    }
  },

  async payment(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const { amount, description, eventId } = req.body;
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      const result = await WalletService.payment(userId, amount, description, eventId);
      return res.status(200).json(result);
    } catch (err: any) {
      if (err.message === "Wallet not found") {
        return res.status(404).json({ message: err.message });
      }
      if (err.message === "Insufficient balance") {
        return res.status(400).json({ message: err.message });
      }
      return res.status(500).json({ message: err.message });
    }
  },
};
