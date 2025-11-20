import { Schema, model, Document, Types } from "mongoose";

export interface IConversation extends Document {
  members: Types.ObjectId[];
  lastMessage?: Types.ObjectId;
  type: "default" | "support";
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    members: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],

    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: "Message",
    },

    type: {
      type: String,
      enum: ["default", "support"],
      default: "default",
    },
  },
  { timestamps: true }
);

export const Conversation = model<IConversation>(
  "Conversation",
  ConversationSchema
);
