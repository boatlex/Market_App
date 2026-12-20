import { ServiceProvider } from "../models/serviceprovider.model.js";
import cloudinary from "cloudinary";
import mongoose from "mongoose";
import { ServiceProviderReview } from "../models/serviceProviderReview.model.js";
import { PromoPayment } from '../models/promoPayment.model.js';
import { PROMO_DAY_OPTIONS } from '../config/promoPricing.js';
import { getSuspendedUserIds } from "./admin.controller.js"
import { assertUserWithinListingLimit } from "../services/promoLimit.service.js";



export const consumePromoPayment = async ({
    userId,
    listingType,
    promoTier,
    promoDays,
    promoPaymentReference,
    listingId,
}) => {
    if (!promoTier || promoTier === 'none') {
        return { promoTier: 'none', promoPriority: 0, promoExpiresAt: null };
    }

    const payment = await PromoPayment.findOne({
        reference: promoPaymentReference,
        user: userId,
        listingType,
        promoTier,
        promoDays: Number(promoDays),
        status: 'success',
        isConsumed: false,
    });

    if (!payment) {
        throw new Error('Valid, unused Paystack payment is required for promoted listings.');
    }

    payment.isConsumed = true;
    payment.consumedListingId = listingId;
    await payment.save();

    const expiresAt = new Date(Date.now() + Number(promoDays) * 24 * 60 * 60 * 1000);

    return {
        promoTier,
        promoPriority: promoTier === 'premium' ? 2 : 1,
        promoExpiresAt: expiresAt,
        promoPaymentReference,
    };
};

// export const upsertServiceProviderProfile = async (req, res, next) => {
//     try {
//         const userId = req.user._id;
//         const {
//             serviceId,
//             businessName,
//             category,
//             serviceType,
//             description,
//             rate,
//             basis,
//             currency,
//             phoneNumber,
//             whatsappNumber,
//             region,
//             district,
//             location,
//             availabilityStatus,
//             promoTier,
//             promoDays,
//             promoPaymentReference,
//         } = req.body;

//         const isRateRequiredButMissing = basis !== 'contact for quote' && !rate;
//         if (
//             !businessName ||
//             !category ||
//             !serviceType ||
//             !description ||
//             isRateRequiredButMissing ||
//             !basis ||
//             !region ||
//             !district ||
//             !location ||
//             !phoneNumber
//         ) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Please fill in all mandatory provider fields."
//             });
//         }

//         // Validate Paystack Promo Payment before uploading portfolio images to Cloudinary
//         const normalizedPromoTier =
//             promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';
//         const parsedPromoDays = Number(promoDays || 0);
//         let verifiedPromoPayment = null;
//         let promoUpdateFields = null;

//         if (normalizedPromoTier !== 'none') {
//             if (!['regular', 'premium'].includes(normalizedPromoTier)) {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid promo tier selected."
//                 });
//             }

//             if (promoPaymentReference) {
//                 if (!PROMO_DAY_OPTIONS.includes(parsedPromoDays)) {
//                     return res.status(400).json({
//                         success: false,
//                         message: "Promo duration must be one of the valid packages (minimum 7 days)."
//                     });
//                 }

//                 verifiedPromoPayment = await PromoPayment.findOne({
//                     reference: String(promoPaymentReference).trim(),
//                     user: userId,
//                     listingType: 'service',
//                     promoTier: normalizedPromoTier,
//                     promoDays: parsedPromoDays,
//                     status: 'success',
//                     isConsumed: false,
//                 });

//                 if (!verifiedPromoPayment) {
//                     return res.status(400).json({
//                         success: false,
//                         message: "Valid, unused Paystack payment is required for promoted service listings."
//                     });
//                 }

//                 promoUpdateFields = {
//                     promoTier: normalizedPromoTier,
//                     promoPriority: normalizedPromoTier === 'premium' ? 2 : 1,
//                     promoDays: parsedPromoDays,
//                     promoExpiresAt: new Date(Date.now() + parsedPromoDays * 24 * 60 * 60 * 1000),
//                     promoPaymentReference: verifiedPromoPayment.reference,
//                 };
//             } else if (serviceId) {
//                 // Allow routine service edits when this service already has an active, unexpired promo
//                 const existingService = await ServiceProvider.findOne({
//                     _id: serviceId,
//                     user: userId,
//                 }).lean();

//                 const hasActiveMatchingPromo =
//                     existingService &&
//                     existingService.promoTier === normalizedPromoTier &&
//                     existingService.promoExpiresAt &&
//                     new Date(existingService.promoExpiresAt) > new Date();

//                 if (!hasActiveMatchingPromo) {
//                     return res.status(400).json({
//                         success: false,
//                         message: "Paystack payment is required to activate a promoted service listing."
//                     });
//                 }
//             } else {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Paystack payment reference is required for promoted service listings."
//                 });
//             }
//         } else if (promoTier === 'none') {
//             promoUpdateFields = {
//                 promoTier: 'none',
//                 promoPriority: 0,
//                 promoDays: 0,
//                 promoExpiresAt: null,
//                 promoPaymentReference: null,
//             };
//         }

//         const updateData = {
//             user: userId,
//             businessName,
//             category: category.trim().toLowerCase(),
//             serviceType: serviceType.trim().toLowerCase(),
//             description,
//             pricing: {
//                 rate: basis === 'contact for quote' ? 0 : (Number(rate) || 0),
//                 basis,
//                 currency: currency || "GHS"
//             },
//             phoneNumber,
//             whatsappNumber: whatsappNumber || undefined,
//             region,
//             district,
//             location,
//             availabilityStatus: availabilityStatus || "Available",
//             moderationStatus: "pending",
//             rejectionReason: "",
//             reviewedAt: null,
//             ...(promoUpdateFields || {}),
//         };

//         const updatePayload = { $set: updateData };

//         if (req.files && req.files.length > 0) {
//             try {
//                 const uploadPromises = req.files.map(async (file) => {
//                     const base64File = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
//                     const uploadResponse = await cloudinary.v2.uploader.upload(base64File, {
//                         folder: "service_providers_portfolio"
//                     });
//                     return uploadResponse.secure_url;
//                 });
//                 const uploadedUrls = await Promise.all(uploadPromises);
//                 updatePayload.$push = { portfolioImages: { $each: uploadedUrls } };
//             } catch (uploadError) {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Failed to upload portfolio pictures."
//                 });
//             }
//         }

//         let providerProfile;

//         if (serviceId) {
//             providerProfile = await ServiceProvider.findOneAndUpdate(
//                 { _id: serviceId, user: userId },
//                 updatePayload,
//                 { returnDocument: "after", runValidators: true }
//             );

//             if (!providerProfile) {
//                 return res.status(404).json({
//                     success: false,
//                     message: "Target service entry not found."
//                 });
//             }
//         } else {
//             const finalCreationData = {
//                 ...updateData,
//                 portfolioImages: updatePayload.$push?.portfolioImages?.$each || []
//             };

//             providerProfile = await ServiceProvider.create(finalCreationData);
//         }

//         // Mark Paystack payment reference as consumed once service save succeeds
//         if (verifiedPromoPayment) {
//             verifiedPromoPayment.isConsumed = true;
//             verifiedPromoPayment.consumedListingId = providerProfile._id;
//             await verifiedPromoPayment.save();
//         }

//         providerProfile = await providerProfile.populate("user", "firstName lastName profilePicture email");

//         return res.status(200).json({
//             success: true,
//             message: serviceId
//                 ? "Service updated and submitted for admin review!"
//                 : "New service submitted for admin review before publishing!",
//             profile: providerProfile
//         });

//     } catch (error) {
//         next(error);
//     }
// };

export const upsertServiceProviderProfile = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const {
            serviceId,
            businessName,
            category,
            serviceType,
            description,
            rate,
            basis,
            currency,
            phoneNumber,
            whatsappNumber,
            region,
            district,
            location,
            availabilityStatus,
            promoTier,
            promoDays,
            promoPaymentReference,
        } = req.body;

        const isRateRequiredButMissing = basis !== 'contact for quote' && !rate;
        if (
            !businessName ||
            !category ||
            !serviceType ||
            !description ||
            isRateRequiredButMissing ||
            !basis ||
            !region ||
            !district ||
            !location ||
            !phoneNumber
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all mandatory provider fields."
            });
        }

        // Validate Paystack Promo Payment before uploading portfolio images to Cloudinary
        const normalizedPromoTier =
            promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';
        const parsedPromoDays = Number(promoDays || 0);
        let verifiedPromoPayment = null;
        let promoUpdateFields = null;

        if (normalizedPromoTier !== 'none') {
            if (!['regular', 'premium'].includes(normalizedPromoTier)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid promo tier selected."
                });
            }

            if (promoPaymentReference) {
                if (!PROMO_DAY_OPTIONS.includes(parsedPromoDays)) {
                    return res.status(400).json({
                        success: false,
                        message: "Promo duration must be one of the valid packages (minimum 7 days)."
                    });
                }

                verifiedPromoPayment = await PromoPayment.findOne({
                    reference: String(promoPaymentReference).trim(),
                    user: userId,
                    listingType: 'service',
                    promoTier: normalizedPromoTier,
                    promoDays: parsedPromoDays,
                    status: 'success',
                    isConsumed: false,
                });

                if (!verifiedPromoPayment) {
                    return res.status(400).json({
                        success: false,
                        message: "Valid, unused Paystack payment is required for promoted service listings."
                    });
                }

                promoUpdateFields = {
                    promoTier: normalizedPromoTier,
                    promoPriority: normalizedPromoTier === 'premium' ? 2 : 1,
                    promoDays: parsedPromoDays,
                    promoExpiresAt: new Date(Date.now() + parsedPromoDays * 24 * 60 * 60 * 1000),
                    promoPaymentReference: verifiedPromoPayment.reference,
                };
            } else if (serviceId) {
                // Allow routine service edits when this service already has an active, unexpired promo
                const existingService = await ServiceProvider.findOne({
                    _id: serviceId,
                    user: userId,
                }).lean();

                const hasActiveMatchingPromo =
                    existingService &&
                    existingService.promoTier === normalizedPromoTier &&
                    existingService.promoExpiresAt &&
                    new Date(existingService.promoExpiresAt) > new Date();

                if (!hasActiveMatchingPromo) {
                    return res.status(400).json({
                        success: false,
                        message: "Paystack payment is required to activate a promoted service listing."
                    });
                }
            } else {
                return res.status(400).json({
                    success: false,
                    message: "Paystack payment reference is required for promoted service listings."
                });
            }
        } else if (promoTier === 'none' && !serviceId) {
            promoUpdateFields = {
                promoTier: 'none',
                promoPriority: 0,
                promoDays: 0,
                promoExpiresAt: null,
                promoPaymentReference: null,
            };
        }

        // Enforce Free / Regular / Premium service limits when creating a new service
        // or activating a newly paid promo package (skip on routine edits to existing active promos)
        if (!serviceId || promoPaymentReference) {
            await assertUserWithinListingLimit({
                userId,
                userRole: req.user?.role,
                listingType: 'service',
                promoTier: normalizedPromoTier,
                promoDays: parsedPromoDays,
                excludeListingId: serviceId || null,
            });
        }

        const updateData = {
            user: userId,
            businessName,
            category: category.trim().toLowerCase(),
            serviceType: serviceType.trim().toLowerCase(),
            description,
            pricing: {
                rate: basis === 'contact for quote' ? 0 : (Number(rate) || 0),
                basis,
                currency: currency || "GHS"
            },
            phoneNumber,
            whatsappNumber: whatsappNumber || undefined,
            region,
            district,
            location,
            availabilityStatus: availabilityStatus || "Available",
            moderationStatus: "pending",
            rejectionReason: "",
            reviewedAt: null,
            ...(promoUpdateFields || {}),
        };

        const updatePayload = { $set: updateData };

        if (req.files && req.files.length > 0) {
            try {
                const uploadPromises = req.files.map(async (file) => {
                    const base64File = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
                    const uploadResponse = await cloudinary.v2.uploader.upload(base64File, {
                        folder: "service_providers_portfolio"
                    });
                    return uploadResponse.secure_url;
                });
                const uploadedUrls = await Promise.all(uploadPromises);
                updatePayload.$push = { portfolioImages: { $each: uploadedUrls } };
            } catch (uploadError) {
                return res.status(400).json({
                    success: false,
                    message: "Failed to upload portfolio pictures."
                });
            }
        }

        let providerProfile;

        if (serviceId) {
            providerProfile = await ServiceProvider.findOneAndUpdate(
                { _id: serviceId, user: userId },
                updatePayload,
                { returnDocument: "after", runValidators: true }
            );

            if (!providerProfile) {
                return res.status(404).json({
                    success: false,
                    message: "Target service entry not found."
                });
            }
        } else {
            const finalCreationData = {
                ...updateData,
                portfolioImages: updatePayload.$push?.portfolioImages?.$each || []
            };

            providerProfile = await ServiceProvider.create(finalCreationData);
        }

        // Mark Paystack payment reference as consumed once service save succeeds
        if (verifiedPromoPayment) {
            verifiedPromoPayment.isConsumed = true;
            verifiedPromoPayment.consumedListingId = providerProfile._id;
            verifiedPromoPayment.consumedListingModel = "ServiceProvider";
            await verifiedPromoPayment.save();
        }


        providerProfile = await providerProfile.populate("user", "firstName lastName profilePicture email");

        return res.status(200).json({
            success: true,
            message: serviceId
                ? "Service updated and submitted for admin review!"
                : "New service submitted for admin review before publishing!",
            profile: providerProfile
        });

    } catch (error) {
        if (error.statusCode === 400 || error.statusCode === 403) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                ...(error.code && { code: error.code }),
                ...(error.meta && { meta: error.meta }),
            });
        }
        next(error);
    }
};

export const searchServiceProviders = async (req, res, next) => {
    try {
        const {
            keyword,
            region,
            district,
            category,
            serviceType,
            availabilityStatus,
            page = 1,
            limit = 10
        } = req.query;

        // 1. Automatically reset expired promos & fetch suspended users
        const now = new Date();
        const [, suspendedUserIds] = await Promise.all([
            ServiceProvider.updateMany(
                {
                    promoPriority: { $gt: 0 },
                    promoExpiresAt: { $lte: now },
                },
                {
                    $set: {
                        promoTier: "none",
                        promoPriority: 0,
                        promoDays: 0,
                        promoExpiresAt: null,
                    },
                }
            ),
            getSuspendedUserIds(),
        ]);

        const query = {
            moderationStatus: "approved",
            ...(suspendedUserIds.length > 0 && {
                user: { $nin: suspendedUserIds },
            }),
        };

        if (keyword) {
            query.$text = { $search: String(keyword) };
        }

        if (category) {
            query.category = category.trim().toLowerCase();
        }

        if (serviceType) {
            query.serviceType = serviceType.trim().toLowerCase();
        }

        if (region) {
            query.region = { $regex: new RegExp(`^${region.trim()}$`, "i") };
        }

        if (district) {
            query.district = { $regex: new RegExp(`^${district.trim()}$`, "i") };
        }

        if (availabilityStatus) {
            query.availabilityStatus = availabilityStatus;
        }

        const skip = (Number(page) - 1) * Number(limit);

        // 2. Sort Premium (2) -> Regular (1) -> Free (0), then relevance/newest
        const sortStage = keyword
            ? { promoPriority: -1, score: { $meta: "textScore" }, createdAt: -1 }
            : { promoPriority: -1, createdAt: -1 };

        const [providers, totalProviders] = await Promise.all([
            ServiceProvider.find(query)
                .select(keyword ? { score: { $meta: "textScore" } } : {})
                .sort(sortStage)
                .skip(skip)
                .limit(Number(limit))
                .populate("user", "firstName lastName email profilePicture"),
            ServiceProvider.countDocuments(query),
        ]);

        return res.status(200).json({
            success: true,
            resultsCount: providers.length,
            totalPages: Math.ceil(totalProviders / Number(limit)),
            currentPage: Number(page),
            providers
        });

    } catch (error) {
        next(error);
    }
};


export const getMyProviderProfile = async (req, res, next) => {
    try {
        const userId = req.user._id;

        const services = await ServiceProvider.find({ user: userId })
            .populate("user", "firstName lastName profilePicture email")
            .sort({ promoPriority: -1, createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: services
        });

    } catch (error) {
        next(error);
    }
};

export const getServiceProviderById = async (req, res, next) => {
    try {
        const { providerId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(providerId)) {
            return res.status(400).json({ success: false, error: "Invalid format payload ID." });
        }

        const [provider, ratingStats] = await Promise.all([
            ServiceProvider.findById(providerId)
                .populate("user", "firstName lastName profilePicture email isSuspended")
                .lean(),
            ServiceProviderReview.aggregate([
                { $match: { provider: new mongoose.Types.ObjectId(providerId) } },
                {
                    $group: {
                        _id: "$provider",
                        totalReviews: { $sum: 1 },
                        averageRating: { $avg: "$rating" }
                    }
                }
            ])
        ]);

        if (!provider) {
            return res.status(404).json({ success: false, error: "Service provider profile not found." });
        }

        const ownerId = provider.user?._id?.toString() || provider.user?.toString();
        const isOwner = req.user && ownerId === req.user._id.toString();
        const isAdmin = req.user?.role === "admin";

        if (provider.user?.isSuspended && !isAdmin) {
            return res.status(404).json({
                success: false,
                error: "This service profile is currently unavailable."
            });
        }

        if (provider.moderationStatus && provider.moderationStatus !== "approved" && !isOwner && !isAdmin) {
            return res.status(404).json({
                success: false,
                error: "This service profile is currently under review or unavailable."
            });
        }

        // Normalize expired promo status if viewing a single profile before a search run
        if (
            provider.promoPriority > 0 &&
            provider.promoExpiresAt &&
            new Date(provider.promoExpiresAt) <= new Date()
        ) {
            provider.promoTier = "none";
            provider.promoPriority = 0;
            provider.promoDays = 0;
            provider.promoExpiresAt = null;
        }

        if (ratingStats.length > 0) {
            provider.averageRating = Math.round(ratingStats[0].averageRating * 10) / 10;
            provider.totalReviews = ratingStats[0].totalReviews;
        } else {
            provider.averageRating = 0;
            provider.totalReviews = 0;
        }

        return res.status(200).json({ success: true, data: provider });
    } catch (error) {
        next(error);
    }
};


// export const upsertServiceProviderProfile = async (req, res, next) => {
//     try {
//         const userId = req.user._id;
//         const {
//             serviceId,
//             businessName,
//             category,
//             serviceType,
//             description,
//             rate,
//             basis,
//             currency,
//             phoneNumber,
//             whatsappNumber,
//             region,
//             district,
//             location,
//             availabilityStatus
//         } = req.body;

//         const isRateRequiredButMissing = basis !== 'contact for quote' && !rate;
//         if (!businessName || !category || !serviceType || !description || isRateRequiredButMissing || !basis || !region || !district || !location || !phoneNumber) {
//             return res.status(400).json({ success: false, message: "Please fill in all mandatory provider fields." });
//         }

//         const updateData = {
//             user: userId,
//             businessName,
//             category: category.trim().toLowerCase(),
//             serviceType: serviceType.trim().toLowerCase(),
//             description,
//             pricing: {
//                 rate: basis === 'contact for quote' ? 0 : (Number(rate) || 0),
//                 basis,
//                 currency: currency || "GHS"
//             },
//             phoneNumber,
//             whatsappNumber: whatsappNumber || undefined,
//             region,
//             district,
//             location,
//             availabilityStatus: availabilityStatus || "Available",
//             moderationStatus: "pending",
//             rejectionReason: "",
//             reviewedAt: null,
//         };


//         const updatePayload = { $set: updateData };

//         if (req.files && req.files.length > 0) {
//             try {
//                 const uploadPromises = req.files.map(async (file) => {
//                     const base64File = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
//                     const uploadResponse = await cloudinary.v2.uploader.upload(base64File, {
//                         folder: "service_providers_portfolio"
//                     });
//                     return uploadResponse.secure_url;
//                 });
//                 const uploadedUrls = await Promise.all(uploadPromises);
//                 updatePayload.$push = { portfolioImages: { $each: uploadedUrls } };
//             } catch (uploadError) {
//                 return res.status(400).json({ success: false, message: "Failed to upload portfolio pictures." });
//             }
//         }

//         let providerProfile;

//         if (serviceId) {
//             providerProfile = await ServiceProvider.findOneAndUpdate(
//                 { _id: serviceId, user: userId },
//                 updatePayload,
//                 { returnDocument: "after", runValidators: true }
//             );

//             if (!providerProfile) {
//                 return res.status(404).json({ success: false, message: "Target service entry not found." });
//             }
//         } else {
//             const finalCreationData = {
//                 ...updateData,
//                 portfolioImages: updatePayload.$push?.portfolioImages?.$each || []
//             };

//             providerProfile = await ServiceProvider.create(finalCreationData);
//         }

//         providerProfile = await providerProfile.populate("user", "firstName lastName profilePicture email");

//         return res.status(200).json({
//             success: true,
//             message: serviceId
//                 ? "Service updated and submitted for admin review!"
//                 : "New service submitted for admin review before publishing!",
//             profile: providerProfile
//         });

//     } catch (error) {
//         next(error);
//     }
// };

// export const searchServiceProviders = async (req, res, next) => {
//     try {
//         const {
//             keyword,
//             region,
//             district,
//             category,
//             serviceType,
//             availabilityStatus,
//             page = 1,
//             limit = 10
//         } = req.query;

//         const query = { moderationStatus: "approved" };



//         if (keyword) {
//             query.$text = { $search: String(keyword) };
//         }

//         if (category) {
//             query.category = category.trim().toLowerCase();
//         }

//         if (serviceType) {
//             query.serviceType = serviceType.trim().toLowerCase();
//         }

//         if (region) {
//             query.region = { $regex: new RegExp(`^${region.trim()}$`, "i") };
//         }

//         if (district) {
//             query.district = { $regex: new RegExp(`^${district.trim()}$`, "i") };
//         }

//         if (availabilityStatus) {
//             query.availabilityStatus = availabilityStatus;
//         }

//         const skip = (Number(page) - 1) * Number(limit);

//         const providers = await ServiceProvider.find(query)
//             .select(keyword ? { score: { $meta: "textScore" } } : {})
//             .sort(keyword ? { score: { $meta: "textScore" } } : { createdAt: -1 })
//             .skip(skip)
//             .limit(Number(limit))
//             .populate("user", "firstName lastName email profilePicture");

//         const totalProviders = await ServiceProvider.countDocuments(query);

//         return res.status(200).json({
//             success: true,
//             resultsCount: providers.length,
//             totalPages: Math.ceil(totalProviders / Number(limit)),
//             currentPage: Number(page),
//             providers
//         });

//     } catch (error) {
//         next(error);
//     }
// };

// export const getMyProviderProfile = async (req, res, next) => {
//     try {
//         const userId = req.user._id;

//         const services = await ServiceProvider.find({ user: userId })
//             .populate("user", "firstName lastName profilePicture email")
//             .sort({ createdAt: -1 });

//         return res.status(200).json({
//             success: true,
//             data: services
//         });

//     } catch (error) {
//         next(error);
//     }
// };

// export const getServiceProviderById = async (req, res, next) => {
//     try {
//         const { providerId } = req.params;

//         if (!mongoose.Types.ObjectId.isValid(providerId)) {
//             return res.status(400).json({ success: false, error: "Invalid format payload ID." });
//         }

//         const [provider, ratingStats] = await Promise.all([
//             ServiceProvider.findById(providerId)
//                 .populate("user", "firstName lastName profilePicture email")
//                 .lean(),
//             ServiceProviderReview.aggregate([
//                 { $match: { provider: new mongoose.Types.ObjectId(providerId) } },
//                 {
//                     $group: {
//                         _id: "$provider",
//                         totalReviews: { $sum: 1 },
//                         averageRating: { $avg: "$rating" }
//                     }
//                 }
//             ])
//         ]);

//         if (!provider) {
//             return res.status(404).json({ success: false, error: "Service provider profile not found." });
//         }

//         const ownerId = provider.user?._id?.toString() || provider.user?.toString();
//         const isOwner = req.user && ownerId === req.user._id.toString();
//         const isAdmin = req.user?.role === "admin";

//         if (provider.moderationStatus && provider.moderationStatus !== "approved" && !isOwner && !isAdmin) {
//             return res.status(404).json({
//                 success: false,
//                 error: "This service profile is currently under review or unavailable."
//             });
//         }

//         if (ratingStats.length > 0) {
//             provider.averageRating = Math.round(ratingStats[0].averageRating * 10) / 10;
//             provider.totalReviews = ratingStats[0].totalReviews;
//         } else {
//             provider.averageRating = 0;
//             provider.totalReviews = 0;
//         }

//         return res.status(200).json({ success: true, data: provider });
//     } catch (error) {
//         next(error);
//     }
// };


export const removePortfolioImage = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const { imageUrl } = req.body;

        if (!imageUrl) {
            return res.status(400).json({ success: false, message: "Image URL target parameter required." });
        }

        const updatedProfile = await ServiceProvider.findOneAndUpdate(
            { user: userId },
            { $pull: { portfolioImages: imageUrl } },
            { new: true }
        );

        return res.status(200).json({
            success: true,
            message: "Portfolio asset pulled successfully",
            portfolioImages: updatedProfile?.portfolioImages || []
        });
    } catch (error) {
        next(error);
    }
};



export const deleteServiceProviderProfile = async (req, res, next) => {
    try {
        const userId = req.user._id;

        const providerProfile = await ServiceProvider.findOne({ user: userId });

        if (!providerProfile) {
            return res.status(404).json({
                success: false,
                message: "No active service provider registry file found for this account entry."
            });
        }

        if (providerProfile.portfolioImages && providerProfile.portfolioImages.length > 0) {
            try {
                const deletePromises = providerProfile.portfolioImages.map((url) => {

                    const urlSegments = url.split("/");
                    const uploadIndex = urlSegments.indexOf("upload");
                    const publicPathWithExtension = urlSegments.slice(uploadIndex + 2).join("/");
                    const publicId = publicPathWithExtension.split(".")[0];

                    return cloudinary.v2.uploader.destroy(publicId);
                });

                await Promise.all(deletePromises);
            } catch (cloudinaryError) {
                console.error("Cloudinary batch storage cleanup dropped:", cloudinaryError);

            }
        }

        await ServiceProvider.findOneAndDelete({ user: userId });

        return res.status(200).json({
            success: true,
            message: "Your trade business profile has been permanently removed from our public provider directory tracking lists."
        });

    } catch (error) {
        next(error);
    }
};

