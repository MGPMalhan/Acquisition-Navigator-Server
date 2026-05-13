import mongoose from "mongoose";

export const PIPELINE_KEYS = [
  "initial_inquiry",
  "nda_signed",
  "business_evaluation",
  "negotiation",
  "deal_closed",
];

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["not_completed", "in_progress", "completed"],
      default: "not_completed",
    },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const noteSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true },
  },
  { timestamps: true }
);

const dealSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      index: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "active", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
    /** 1–5 aligned with PIPELINE_KEYS */
    pipelineStep: { type: Number, min: 1, max: 5, default: 1 },
    stepDates: { type: Map, of: Date, default: {} },
    tasks: [taskSchema],
    notes: [noteSchema],
  },
  { timestamps: true }
);

dealSchema.index({ buyer: 1, listing: 1 }, { unique: true });
dealSchema.index({ seller: 1, status: 1 });

export const Deal = mongoose.model("Deal", dealSchema);
