import mongoose from "mongoose";

const adBannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true, default: "" },
    badgeText: { type: String, trim: true, default: "Sponsored" },
    ctaText: { type: String, trim: true, default: "Learn More" },
    imageUrl: { type: String, default: "" },
    backgroundColor: { type: String, default: "#1D4ED8" },
    targetRoute: { type: String, trim: true, default: "" }, // e.g. "/(tabs)/services"
    externalUrl: { type: String, trim: true, default: "" }, // e.g. "https://..."
    promoTier: {
      type: String,
      enum: ["none", "regular", "premium"],
      default: "none",
      index: true,
    },
    paymentReference: { type: String, trim: true, default: null },
    priority: { type: Number, default: 0, index: true },
    isActive: { type: Boolean, default: true, index: true },
    startsAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    clicks: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

adBannerSchema.index({ isActive: 1, promoTier: 1, priority: -1, createdAt: -1 });

export const AdBanner = mongoose.model("AdBanner", adBannerSchema);
