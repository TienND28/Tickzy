import type { Request, Response } from "express";
import { WalletService } from "../../services/wallet.service";
import { validateInput } from "../../utils/validation/validateInput";
import { DepositDto, PaymentDto } from "../../dtos/wallet.dto";

export const WalletController = {
  async getWallet(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      let wallet = await WalletService.getWalletByUserId(userId);
      if (!wallet) {
        wallet = await WalletService.createWallet(userId, 0, "VND");
      }

      return res.status(200).json({
        walletId: wallet._id,
        userId: wallet.userId,
        balance: wallet.balance,
        currency: wallet.currency,
        createdAt: wallet.createdAt,
        updatedAt: wallet.updatedAt,
      });
    } catch (err: any) {
      console.error("[WalletController][getWallet] Error:", err);
      return res.status(500).json({ message: err.message });
    }
  },

  async deposit(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { data } = await validateInput(DepositDto, req.body);

      const result = await WalletService.deposit(
        userId,
        data.amount,
        data.description
      );

      console.info(
        `[WalletController][deposit] Deposit successful: User ${userId}, Amount: ${data.amount}`
      );

      return res.status(200).json({
        wallet: {
          walletId: result.wallet._id,
          userId: result.wallet.userId,
          balance: result.wallet.balance,
          currency: result.wallet.currency,
        },
        transaction: {
          transactionId: result.transaction._id,
          type: result.transaction.type,
          amount: result.transaction.amount,
          status: result.transaction.status,
          description: result.transaction.description,
          createdAt: result.transaction.createdAt,
        },
      });
    } catch (err: any) {
      console.error("[WalletController][deposit] Error:", err);
      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });
      if (err.message === "Insufficient balance")
        return res.status(400).json({ message: err.message });
      return res.status(500).json({ message: err.message });
    }
  },

  async payment(req: Request, res: Response) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { data } = await validateInput(PaymentDto, req.body);

      const result = await WalletService.payment(
        userId,
        data.amount,
        data.description,
        data.eventId
      );

      console.info(
        `[WalletController][payment] Payment successful: User ${userId}, Amount: ${data.amount}`
      );

      return res.status(200).json({
        wallet: {
          walletId: result.wallet._id,
          userId: result.wallet.userId,
          balance: result.wallet.balance,
          currency: result.wallet.currency,
        },
        transaction: {
          transactionId: result.transaction._id,
          type: result.transaction.type,
          amount: result.transaction.amount,
          status: result.transaction.status,
          description: result.transaction.description,
          createdAt: result.transaction.createdAt,
        },
      });
    } catch (err: any) {
      console.error("[WalletController][payment] Error:", err);
      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });
      if (err.message === "Insufficient balance")
        return res.status(400).json({
          message: err.message,
          currentBalance: err.currentBalance,
          requestedAmount: err.requestedAmount,
        });
      return res.status(500).json({ message: err.message });
    }
  },
};
