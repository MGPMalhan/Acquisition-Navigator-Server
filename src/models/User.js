import mongoose from "mongoose";

const searchPreferencesSchema = new mongoose.Schema(
  {
    industries: [{ type: String, trim: true }],
    countries: [{ type: String, trim: true }],
    regions: [{ type: String, trim: true }],
    minRevenue: { type: Number, min: 0 },
    maxRevenue: { type: Number, min: 0 },
    minAskingPrice: { type: Number, min: 0 },
    maxAskingPrice: { type: Number, min: 0 },
    listingTypes: [{ type: String, enum: ["full", "share"] }],
    lifecycleStages: [{ type: String, trim: true }],
    scalabilityTags: [{ type: String, trim: true }],
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["buyer", "seller", "admin"],
      required: true,
    },
    profile: {
      fullName: { type: String, trim: true },
      phone: { type: String, trim: true },
      nicOrPassport: { type: String, trim: true },
      avatarUrl: { type: String, trim: true },
      address: { type: String, trim: true },
      aboutMe: { type: String, trim: true },
      acquisitionTarget: { type: String, trim: true },
      skillset: { type: String, trim: true },
      socialLinks: {
        linkedin: { type: String, trim: true },
        facebook: { type: String, trim: true },
        instagram: { type: String, trim: true },
        twitter: { type: String, trim: true },
      },
    },
    searchPreferences: { type: searchPreferencesSchema, default: () => ({}) },
  },
  { timestamps: true }
);

userSchema.index({ role: 1 });

export const User = mongoose.model("User", userSchema);
