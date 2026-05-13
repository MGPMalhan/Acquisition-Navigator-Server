import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    storagePath: { type: String, required: true },
    mimeType: { type: String },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const valuationSchema = new mongoose.Schema(
  {
    baseEstimate: { type: Number },
    low: { type: Number },
    high: { type: Number },
    assumptions: { type: mongoose.Schema.Types.Mixed },
    computedAt: { type: Date },
  },
  { _id: false }
);

const listingSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    listingType: { type: String, enum: ["full", "share"], required: true },
    status: {
      type: String,
      enum: ["draft", "published", "archived", "closed"],
      default: "draft",
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    detailedInformation: { type: String, default: "" },
    coverImagePath: { type: String, trim: true },
    industry: { type: String, required: true, trim: true, index: true },
    lifecycleStage: { type: String, trim: true, index: true },
    scalability: { type: String, trim: true },
    location: {
      country: { type: String, trim: true, index: true },
      region: { type: String, trim: true },
      city: { type: String, trim: true },
      addressLine: { type: String, trim: true },
    },
    financials: {
      annualRevenue: { type: Number, min: 0 },
      annualExpenses: { type: Number, min: 0 },
      netProfit: { type: Number },
      ebitda: { type: Number, min: 0 },
      sde: { type: Number, min: 0 },
      inventory: { type: Number, min: 0 },
      growthRatePercent: { type: Number },
    },
    askingPriceMin: { type: Number, min: 0 },
    askingPriceMax: { type: Number, min: 0 },
    equityOfferedPercent: { type: Number, min: 0, max: 100 },
    tourUrl: { type: String, trim: true },
    documents: [documentSchema],
    valuation: { type: valuationSchema },
    viewsCount: { type: Number, default: 0, min: 0 },
    shortlistCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

listingSchema.index({ industry: 1, status: 1 });
listingSchema.index({ "location.country": 1, status: 1 });
listingSchema.index({ listingType: 1, status: 1 });
listingSchema.index({ createdAt: -1 });

export const Listing = mongoose.model("Listing", listingSchema);
