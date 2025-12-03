import { Types } from "mongoose";
import { Wallet } from "../models/wallet.model";
import { TransactionService } from "./transaction.service";
import { EmailService } from "./email.service";
import { createPayOSPaymentIntent } from "./payos.service";
import { User } from "../models/user.model";

export const WalletService = {
  async getOrCreateWallet(userId: string | Types.ObjectId) {
    let wallet = await Wallet.findOne({ userId }).populate("userId", "name email");
    if (!wallet) {
      wallet = await Wallet.create({ userId, balance: 0, currency: "VND" });
    }

    return {
      walletId: wallet._id,
      userId: wallet.userId,
      balance: wallet.balance,
      currency: wallet.currency,
      createdAt: wallet.createdAt,
      updatedAt: wallet.updatedAt,
    };
  },

  async createDepositIntent(userId: string | Types.ObjectId, amount: number, description?: string) {
    const wallet = await this.getOrCreateWallet(userId);
    const orderCode = parseInt(`${Date.now()}`.slice(-9));
    const desc = description || `Nạp tiền ${amount.toLocaleString("vi-VN")} VND`;

    const transaction = await TransactionService.createTransaction({
      toWallet: wallet.walletId,
      type: "deposit",
      amount,
      status: "pending",
      description: desc,
      paymentReference: String(orderCode),
    });

    const paymentData = await createPayOSPaymentIntent({
      orderCode,
      amount,
      description: desc,
      userId: userId.toString(),
      metadata: { kind: "DEPOSIT", userId: userId.toString() },
    });

    return {
      orderCode,
      transactionId: transaction._id.toString(),
      amount,
      description: desc,
      checkoutUrl: paymentData.checkoutUrl,
    };
  },

  async completeDeposit(orderCode: string) {
    const transaction = await TransactionService.findByPaymentReference(orderCode);
    if (!transaction) throw new Error("Transaction not found");
    if (transaction.status === "completed") {
      return { alreadyProcessed: true };
    }

    const wallet = await Wallet.findById(transaction.toWallet);
    if (!wallet) throw new Error("Wallet not found");

    wallet.balance += transaction.amount;
    await wallet.save();

    await TransactionService.updateTransactionStatus(transaction._id.toString(), "completed");

    // Send notification email to wallet owner
    try {
      console.log("[WALLET] Starting email notification process...");
      const user = await User.findById(wallet.userId).select("name email");
      console.log("[WALLET] User found:", { userId: wallet.userId, email: user?.email });
      
      if (user?.email) {
        console.log("[WALLET] Calling sendWalletDepositSuccessEmail...");
        await EmailService.sendWalletDepositSuccessEmail({
          to: user.email,
          name: user.name || user.email,
          amount: transaction.amount,
          currency: transaction.currency,
          newBalance: wallet.balance,
          orderCode,
          paidAt: new Date(),
        });
        console.log("[WALLET] Email sent successfully");
      } else {
        console.warn("[WALLET] User has no email, skipping notification");
      }
    } catch (e) {
      console.error("[EMAIL] Failed to send wallet deposit success email:", e);
    }

    return { alreadyProcessed: false };
  },
  async checkDepositStatus(orderCode: string) {
    const transaction = await TransactionService.findByPaymentReference(orderCode);
    if (!transaction) {
      return { found: false, status: null };
    }

    return {
      found: true,
      status: transaction.status,
      transaction: {
        transactionId: transaction._id,
        amount: transaction.amount,
        status: transaction.status,
        description: transaction.description,
        createdAt: transaction.createdAt,
        completedAt: transaction.completedAt,
      },
    };
  },

  async payment(userId: string | Types.ObjectId, amount: number, description?: string, eventId?: string) {
    const wallet = await Wallet.findOne({ userId });
    if (!wallet) {
      throw new Error("Wallet not found");
    }
    if (wallet.balance < amount) {
      throw new Error("Insufficient balance");
    }

    wallet.balance -= amount;
    await wallet.save();

    const desc = description || `Thanh toán ${amount.toLocaleString("vi-VN")} VND`;
    const transaction = await TransactionService.createTransaction({
      fromWallet: wallet._id,
      type: "purchase",
      amount,
      status: "completed",
      description: desc,
      eventId: eventId ? new Types.ObjectId(eventId) : undefined,
    });

    return {
      wallet: { walletId: wallet._id, balance: wallet.balance },
      transaction: { transactionId: transaction._id, amount, status: transaction.status },
    };
  },
};
