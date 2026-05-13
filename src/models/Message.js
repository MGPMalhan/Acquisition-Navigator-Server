import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    url: { type: String, required: true },
    mimeType: { type: String, default: "application/octet-stream" },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    thread: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MessageThread",
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    body: { type: String, default: "" },
    attachments: [attachmentSchema],
  },
  { timestamps: true }
);

messageSchema.index({ thread: 1, createdAt: 1 });

export const Message = mongoose.model("Message", messageSchema);
