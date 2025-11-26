import { Types } from "mongoose";
import { Transaction, type ITransaction } from "../models/transaction.model";

export const TransactionService = {
  async createTransaction(data: {
    type: "deposit" | "purchase" | "refund" | "transfer" | "payout" | "withdrawal";
    amount: number;
    status?: "pending" | "completed" | "failed" | "cancelled";
    description?: string;
    fromWallet?: Types.ObjectId;
    toWallet?: Types.ObjectId;
    orderId?: Types.ObjectId;
    eventId?: Types.ObjectId;
    paymentId?: string;
    paymentReference?: string;
    metadata?: any;
  }): Promise<ITransaction> {
    const transaction = new Transaction({
      fromWallet: data.fromWallet,
      toWallet: data.toWallet,
      type: data.type,
      amount: data.amount,
      currency: "VND",
      status: data.status || "pending",
      description: data.description || `${data.type} ${data.amount} VND`,
      orderId: data.orderId,
      eventId: data.eventId,
      paymentId: data.paymentId,
      paymentReference: data.paymentReference,
      metadata: data.metadata,
      completedAt: data.status === "completed" ? new Date() : undefined,
    });

    return transaction.save();
  },

  async updateTransactionStatus(
    transactionId: string,
    status: "pending" | "completed" | "failed" | "cancelled",
    failureReason?: string
  ): Promise<ITransaction | null> {
    const updateData: any = { 
      status,
      completedAt: status === "completed" ? new Date() : undefined,
      failureReason: status === "failed" ? failureReason : undefined,
    };

    return Transaction.findByIdAndUpdate(transactionId, updateData, {
      new: true,
    });
  },

  async findByPaymentReference(
    paymentReference: string
  ): Promise<ITransaction | null> {
    return Transaction.findOne({ paymentReference });
  },
};
