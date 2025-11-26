import mongoose, { Document, Schema } from 'mongoose';

export interface ITransaction extends Document {
  _id: mongoose.Types.ObjectId;
  fromWallet?: mongoose.Types.ObjectId;
  toWallet?: mongoose.Types.ObjectId;
  type: 'deposit' | 'purchase' | 'refund' | 'transfer' | 'payout' | 'withdrawal';
  amount: number;
  currency: string;
  description: string;
  orderId?: mongoose.Types.ObjectId;
  eventId?: mongoose.Types.ObjectId;
  paymentId?: string; // PayOS payment link ID
  paymentReference?: string; // PayOS order code
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  metadata?: any;
  failureReason?: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    fromWallet: {
      type: Schema.Types.ObjectId,
      ref: 'Wallet',
      required: false
    },
    toWallet: {
      type: Schema.Types.ObjectId,
      ref: 'Wallet',
      required: false
    },
    type: {
      type: String,
      required: true,
      enum: ['deposit', 'purchase', 'refund', 'transfer', 'payout', 'withdrawal']
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      required: true,
      default: 'VND',
      enum: ['VND']
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      required: false
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: false
    },
    paymentId: {
      type: String,
      required: false
    },
    paymentReference: {
      type: String,
      required: false
    },
    status: {
      type: String,
      required: true,
      default: 'pending',
      enum: ['pending', 'completed', 'failed', 'cancelled']
    },
    metadata: {
      type: Schema.Types.Mixed,
      required: false
    },
    failureReason: {
      type: String,
      required: false
    },
    completedAt: {
      type: Date,
      required: false
    }
  },
  {
    timestamps: true,
    collection: 'transactions'
  }
);

// Indexes
transactionSchema.index({ fromWallet: 1, createdAt: -1 });
transactionSchema.index({ toWallet: 1, createdAt: -1 });
transactionSchema.index({ type: 1, status: 1 });
transactionSchema.index({ orderId: 1 });
transactionSchema.index({ paymentReference: 1 });
transactionSchema.index({ status: 1, createdAt: -1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);
