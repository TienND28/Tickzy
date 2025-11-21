import { Types } from "mongoose";
import { Wallet, type IWallet } from "../models/wallet.model";
import { TransactionService } from "./transaction.service";

export const WalletService = {
  async createWallet(
    userId: string | Types.ObjectId,
    initialBalance: number = 0,
    currency: string = "VND"
  ): Promise<IWallet> {
    const existingWallet = await Wallet.findOne({ userId });
    if (existingWallet) {
      return existingWallet;
    }

    const wallet = new Wallet({
      userId,
      balance: initialBalance,
      currency,
    });

    return wallet.save();
  },

  async getOrCreateWallet(userId: string | Types.ObjectId) {
    let wallet = await this.getWalletByUserId(userId);
    if (!wallet) {
      wallet = await this.createWallet(userId, 0, "VND");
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

  async getWalletByUserId(
    userId: string | Types.ObjectId
  ): Promise<IWallet | null> {
    return Wallet.findOne({ userId }).populate("userId", "name email");
  },

  async getWalletById(walletId: string): Promise<IWallet | null> {
    return Wallet.findById(walletId).populate("userId", "name email");
  },

  async updateBalance(
    userId: string | Types.ObjectId,
    amount: number
  ): Promise<IWallet> {
    const wallet = await Wallet.findOne({ userId });
    if (!wallet) throw new Error("Wallet not found");

    const newBalance = Math.max(0, wallet.balance + amount);
    wallet.balance = newBalance;
    return wallet.save();
  },

  async setBalance(
    userId: string | Types.ObjectId,
    balance: number
  ): Promise<IWallet> {
    if (balance < 0) {
      throw new Error("Balance cannot be negative");
    }

    const wallet = await Wallet.findOne({ userId });
    if (!wallet) throw new Error("Wallet not found");

    wallet.balance = balance;
    return wallet.save();
  },

  async hasSufficientBalance(
    userId: string | Types.ObjectId,
    amount: number
  ): Promise<boolean> {
    const wallet = await Wallet.findOne({ userId });
    if (!wallet) return false;
    return wallet.balance >= amount;
  },

  async deposit(
    userId: string | Types.ObjectId,
    amount: number,
    description?: string
  ) {
    let wallet = await this.getWalletByUserId(userId);
    if (!wallet) {
      wallet = await this.createWallet(userId, 0, "VND");
    }

    const updatedWallet = await this.updateBalance(userId, amount);
    const transactionDescription = description || `Nạp tiền ${amount.toLocaleString("vi-VN")} VND`;

    const transaction = await TransactionService.createTransaction({
      toWallet: updatedWallet._id,
      type: "deposit",
      amount,
      status: "completed",
      description: transactionDescription,
    });

    return {
      wallet: {
        walletId: updatedWallet._id,
        userId: updatedWallet.userId,
        balance: updatedWallet.balance,
        currency: updatedWallet.currency,
      },
      transaction: {
        transactionId: transaction._id,
        type: transaction.type,
        amount: transaction.amount,
        status: transaction.status,
        description: transaction.description,
        createdAt: transaction.createdAt,
      },
    };
  },

  async payment(
    userId: string | Types.ObjectId,
    amount: number,
    description?: string,
    eventId?: string
  ) {
    let wallet = await this.getWalletByUserId(userId);
    if (!wallet) {
      wallet = await this.createWallet(userId, 0, "VND");
    }

    const hasBalance = await this.hasSufficientBalance(userId, amount);
    if (!hasBalance) {
      const err = new Error("Insufficient balance");
      (err as any).currentBalance = wallet.balance;
      (err as any).requestedAmount = amount;
      throw err;
    }

    const updatedWallet = await this.updateBalance(userId, -amount);

    let transactionDescription = description;
    if (!transactionDescription) {
      transactionDescription = eventId
        ? `Thanh toán vé event ${amount.toLocaleString("vi-VN")} VND`
        : `Thanh toán ${amount.toLocaleString("vi-VN")} VND`;
    }

    const transaction = await TransactionService.createTransaction({
      fromWallet: updatedWallet._id,
      type: "purchase",
      amount,
      status: "completed",
      description: transactionDescription,
      eventId: eventId ? new Types.ObjectId(eventId) : undefined,
    });

    return {
      wallet: {
        walletId: updatedWallet._id,
        userId: updatedWallet.userId,
        balance: updatedWallet.balance,
        currency: updatedWallet.currency,
      },
      transaction: {
        transactionId: transaction._id,
        type: transaction.type,
        amount: transaction.amount,
        status: transaction.status,
        description: transaction.description,
        createdAt: transaction.createdAt,
      },
    };
  },
};
