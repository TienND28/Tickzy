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

    const transactionDescription =
      description || `Nạp tiền ${amount.toLocaleString("vi-VN")} VND`;

    const transaction = await TransactionService.createTransaction({
      userId,
      type: "deposit",
      amount,
      status: "success",
      description: transactionDescription,
    });

    return {
      wallet: updatedWallet,
      transaction,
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
      if (eventId) {
        transactionDescription = `Thanh toán vé event ${amount.toLocaleString(
          "vi-VN"
        )} VND`;
      } else {
        transactionDescription = `Thanh toán ${amount.toLocaleString(
          "vi-VN"
        )} VND`;
      }
    }

    const transaction = await TransactionService.createTransaction({
      userId,
      type: "payment",
      amount,
      status: "success",
      description: transactionDescription,
    });

    return {
      wallet: updatedWallet,
      transaction,
    };
  },
};
