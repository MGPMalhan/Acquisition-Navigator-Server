import mongoose from "mongoose";

const messageThreadSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      index: true,
    },
    participants: [
      { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ],
    lastMessageAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

messageThreadSchema.index({ participants: 1 });

export const MessageThread = mongoose.model("MessageThread", messageThreadSchema);
