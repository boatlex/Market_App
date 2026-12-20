import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { AdBanner } from "../models/adBanner.model.js";
import cloudinary from "../config/cloudinary.js";
import { PromoPayment } from "../models/promoPayment.model.js";



const deleteCloudinaryAdImage = async (fileUrl) => {
  if (!fileUrl || typeof fileUrl !== "string" || !fileUrl.includes("/upload/")) return;
  try {
    const parts = fileUrl.split("/upload/");
    if (parts.length <= 1) return;
    const pathAfterUpload = parts[1].replace(/^v\d+\//, "");
    const lastDotIndex = pathAfterUpload.lastIndexOf(".");
    const publicId =
      lastDotIndex !== -1
        ? pathAfterUpload.substring(0, lastDotIndex)
        : pathAfterUpload;
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error("Cloudinary ad banner cleanup failed:", err);
  }
};

// PUBLIC: GET /api/ads
// export const getActiveAds = async (_req, res, next) => {
//   try {
//     const now = new Date();
//     const ads = await AdBanner.find({
//       isActive: true,
//       $and: [
//         { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
//         { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
//       ],
//     })
//       .sort({ priority: -1, createdAt: -1 })
//       .limit(10)
//       .lean();

//     return res.status(200).json({ success: true, ads });
//   } catch (error) {
//     next(error);
//   }
// };

// PUBLIC: POST /api/ads/:id/click
export const trackAdClick = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (mongoose.Types.ObjectId.isValid(id)) {
      AdBanner.findByIdAndUpdate(id, { $inc: { clicks: 1 } }).catch(() => {});
    }
    return res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

// ADMIN: GET /api/admin/ads
export const adminGetAllAds = async (_req, res, next) => {
  try {
    const now = new Date();
    const rawAds = await AdBanner.find()
      .populate("createdBy", "firstName lastName email")
      .sort({ isActive: -1, priority: -1, createdAt: -1 })
      .lean();

    const ads = rawAds.map((ad) => ({
      ...ad,
      isExpired: Boolean(ad.expiresAt && new Date(ad.expiresAt) <= now),
    }));

    return res.status(200).json({ success: true, ads });
  } catch (error) {
    next(error);
  }
};



// ADMIN: POST /api/admin/ads

export const adminCreateAd = async (req, res, next) => {
  const cleanupTempFile = () => {
    if (!req.file?.path) return;
    try {
      const resolvedPath = path.resolve(req.file.path);
      if (fs.existsSync(resolvedPath)) {
        fs.unlinkSync(resolvedPath);
      }
    } catch (err) {
      console.error("Failed to remove local temp upload:", err.message);
    }
  };

  try {
    const {
      title,
      subtitle,
      badgeText,
      ctaText,
      imageUrl,
      backgroundColor,
      targetRoute,
      externalUrl,
      priority,
      durationDays,
      promoTier = "none",
      promoDays,
      paymentReference,
    } = req.body;

    if (!title || !title.trim()) {
      cleanupTempFile();
      return res.status(400).json({ success: false, message: "Ad title is required." });
    }

    const normalizedPromoTier =
      promoTier && promoTier !== "none" ? String(promoTier).trim() : "none";

    if (!["none", "regular", "premium"].includes(normalizedPromoTier)) {
      cleanupTempFile();
      return res.status(400).json({
        success: false,
        message: "Invalid advert promo tier selected.",
      });
    }

    let verifiedPayment = null;

    // Require a verified Paystack payment whenever Regular or Premium Advert is chosen
    if (normalizedPromoTier !== "none") {
      if (!paymentReference) {
        cleanupTempFile();
        return res.status(400).json({
          success: false,
          message: `Payment reference is required for a ${normalizedPromoTier} advert.`,
        });
      }

      verifiedPayment = await PromoPayment.findOne({
        reference: String(paymentReference).trim(),
        listingType: "advert",
        promoTier: normalizedPromoTier,
        status: "success",
        isConsumed: false,
      });

      if (!verifiedPayment) {
        cleanupTempFile();
        return res.status(400).json({
          success: false,
          message: "Invalid, unpaid, or already used advert payment reference.",
        });
      }
    }

    let finalImageUrl = imageUrl?.trim() || "";

    if (req.file) {
      try {
        const uploadSource = req.file.path
          ? path.resolve(req.file.path)
          : `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

        const uploadResponse = await cloudinary.uploader.upload(uploadSource, {
          folder: "ad_banners",
          resource_type: "image",
          transformation: [
            { width: 1200, height: 480, crop: "fill" },
            { quality: "auto" },
            { format: "auto" },
          ],
        });

        finalImageUrl = uploadResponse.secure_url;
      } finally {
        // Always delete the temp file from Backend/uploads after Cloudinary finishes
        cleanupTempFile();
      }
    }

    // Use verified payment's tier & days if paid; otherwise use admin form values
    const effectiveTier = verifiedPayment ? verifiedPayment.promoTier : normalizedPromoTier;
    const effectiveDays = verifiedPayment
      ? Number(verifiedPayment.promoDays)
      : Number(promoDays || durationDays || 0);

    let expiresAt = null;
    if (effectiveDays > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + effectiveDays);
    }

    const computedPriority =
      Number(priority) ||
      (effectiveTier === "premium" ? 100 : effectiveTier === "regular" ? 50 : 0);

    const ad = await AdBanner.create({
      title: title.trim(),
      subtitle: subtitle?.trim() || "",
      badgeText: badgeText?.trim() || "Sponsored",
      ctaText: ctaText?.trim() || "Learn More",
      imageUrl: finalImageUrl,
      backgroundColor: backgroundColor?.trim() || "#1D4ED8",
      targetRoute: targetRoute?.trim() || "",
      externalUrl: externalUrl?.trim() || "",
      priority: computedPriority,
      promoTier: effectiveTier,
      paymentReference: verifiedPayment ? verifiedPayment.reference : null,
      startsAt: new Date(),
      expiresAt,
      createdBy: req.user._id,
    });

    if (verifiedPayment) {
      verifiedPayment.isConsumed = true;
      verifiedPayment.consumedListingId = ad._id;
      verifiedPayment.consumedListingModel = "AdBanner";
      await verifiedPayment.save();
    }

    return res.status(201).json({ success: true, ad });
  } catch (error) {
    cleanupTempFile();
    next(error);
  }
};



// ADMIN: PATCH /api/admin/ads/:id/toggle
export const adminToggleAdStatus = async (req, res, next) => {
  try {
    const ad = await AdBanner.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ success: false, message: "Ad banner not found." });
    }
    ad.isActive = !ad.isActive;
    await ad.save();
    return res.status(200).json({ success: true, ad });
  } catch (error) {
    next(error);
  }
};

// ADMIN: DELETE /api/admin/ads/:id
export const adminDeleteAd = async (req, res, next) => {
  try {
    const ad = await AdBanner.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ success: false, message: "Ad banner not found." });
    }

    if (ad.imageUrl) {
      await deleteCloudinaryAdImage(ad.imageUrl);
    }

    await AdBanner.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: "Ad banner deleted." });
  } catch (error) {
    next(error);
  }
};

// PUBLIC: GET /api/ads?placement=home  (or ?placement=feed)
export const getActiveAds = async (req, res, next) => {
  try {
    const now = new Date();
    const placement = req.query.placement || 'feed';

    const matchStage = {
      isActive: true,
      $and: [
        { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
        { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
        // Home screen hero slot is exclusive to Premium adverts & admin house ads ('none')
        ...(placement === 'home'
          ? [{ promoTier: { $in: ['premium', 'none'] } }]
          : []),
      ],
    };

    const ads = await AdBanner.aggregate([
      { $match: matchStage },
      {
        $addFields: {
          tierRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$promoTier', 'premium'] }, then: 3 },
                { case: { $eq: ['$promoTier', 'regular'] }, then: 2 },
              ],
              default: 1,
            },
          },
        },
      },
      {
        $sort: {
          tierRank: -1, // Premium (3) always pinned ahead of Regular (2)
          priority: -1,
          createdAt: -1,
        },
      },
      { $limit: 10 },
    ]);

    return res.status(200).json({ success: true, ads });
  } catch (error) {
    next(error);
  }
};

