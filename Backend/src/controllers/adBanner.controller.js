import fs from "fs";
import mongoose from "mongoose";
import { AdBanner } from "../models/adBanner.model.js";
import cloudinary from "../config/cloudinary.js";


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
export const getActiveAds = async (_req, res, next) => {
  try {
    const now = new Date();
    const ads = await AdBanner.find({
      isActive: true,
      $and: [
        { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
        { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
      ],
    })
      .sort({ priority: -1, createdAt: -1 })
      .limit(10)
      .lean();

    return res.status(200).json({ success: true, ads });
  } catch (error) {
    next(error);
  }
};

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
    const ads = await AdBanner.find()
      .sort({ isActive: -1, priority: -1, createdAt: -1 })
      .lean();
    return res.status(200).json({ success: true, ads });
  } catch (error) {
    next(error);
  }
};


// ADMIN: POST /api/admin/ads
export const adminCreateAd = async (req, res, next) => {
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
    } = req.body;

    if (!title || !title.trim()) {
      if (req.file?.path) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, message: "Ad title is required." });
    }

    let finalImageUrl = imageUrl?.trim() || "";

    if (req.file) {
      const uploadSource = req.file.path
        ? req.file.path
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

      if (req.file.path) {
        fs.unlink(req.file.path, () => {});
      }
    }

    let expiresAt = null;
    if (durationDays && Number(durationDays) > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + Number(durationDays));
    }

    const ad = await AdBanner.create({
      title: title.trim(),
      subtitle: subtitle?.trim() || "",
      badgeText: badgeText?.trim() || "Sponsored",
      ctaText: ctaText?.trim() || "Learn More",
      imageUrl: finalImageUrl,
      backgroundColor: backgroundColor?.trim() || "#1D4ED8",
      targetRoute: targetRoute?.trim() || "",
      externalUrl: externalUrl?.trim() || "",
      priority: Number(priority) || 0,
      startsAt: new Date(),
      expiresAt,
      createdBy: req.user._id,
    });

    return res.status(201).json({ success: true, ad });
  } catch (error) {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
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
