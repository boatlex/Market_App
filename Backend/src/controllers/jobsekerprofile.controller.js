import { JobSeekerProfile } from "../models/jobseekersprofile.model.js";
import cloudinary from "cloudinary";
import { PROMO_DAY_OPTIONS } from '../config/promoPricing.js';
import { PromoPayment } from '../models/promoPayment.model.js';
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


// export const upsertJobSeekerProfile = async (req, res, next) => {
//     try {
//         const userId = req.user._id;
//         const {
//             professionalHeadline,
//             bio,
//             skills,
//             experience,
//             education,
//             category,
//             seekJobType,
//             preferredJobTypes,
//             expectedSalaryMin,
//             expectedSalaryCurrency,
//             isSearchingForJob,
//             region,
//             district,
//             location,
//             phoneNumber,
//             workMode,
//             promoTier,
//             promoDays,
//             promoPaymentReference
//         } = req.body;

//         if (!professionalHeadline || !String(professionalHeadline).trim()) {
//             return res.status(400).json({ message: "Professional headline is required." });
//         }

//         if (!category || !category.trim()) {
//             return res.status(400).json({ message: "Job category is required." });
//         }

//         if (!seekJobType || !seekJobType.trim()) {
//             return res.status(400).json({ message: "Job type is required." });
//         }

//         // Validate Paystack Promo Payment before uploading files to Cloudinary
//         const normalizedPromoTier =
//             promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';
//         const parsedPromoDays = Number(promoDays || 0);
//         let verifiedPromoPayment = null;
//         let promoUpdateFields = null;

//         if (normalizedPromoTier !== 'none') {
//             if (!['regular', 'premium'].includes(normalizedPromoTier)) {
//                 return res.status(400).json({ message: "Invalid promo tier selected." });
//             }

//             if (promoPaymentReference) {
//                 if (!PROMO_DAY_OPTIONS.includes(parsedPromoDays)) {
//                     return res.status(400).json({
//                         message: "Promo duration must be one of the valid packages (minimum 7 days)."
//                     });
//                 }

//                 verifiedPromoPayment = await PromoPayment.findOne({
//                     reference: String(promoPaymentReference).trim(),
//                     user: userId,
//                     listingType: 'seekJob',
//                     promoTier: normalizedPromoTier,
//                     promoDays: parsedPromoDays,
//                     status: 'success',
//                     isConsumed: false,
//                 });

//                 if (!verifiedPromoPayment) {
//                     return res.status(400).json({
//                         message: "Valid, unused Paystack payment is required for promoted profiles."
//                     });
//                 }

//                 promoUpdateFields = {
//                     promoTier: normalizedPromoTier,
//                     promoPriority: normalizedPromoTier === 'premium' ? 2 : 1,
//                     promoDays: parsedPromoDays,
//                     promoExpiresAt: new Date(Date.now() + parsedPromoDays * 24 * 60 * 60 * 1000),
//                     promoPaymentReference: verifiedPromoPayment.reference,
//                 };
//             } else {
//                 // Allow profile edits when user already has an active, unexpired promo of this tier
//                 const existingProfile = await JobSeekerProfile.findOne({ user: userId }).lean();
//                 const hasActiveMatchingPromo =
//                     existingProfile &&
//                     existingProfile.promoTier === normalizedPromoTier &&
//                     existingProfile.promoExpiresAt &&
//                     new Date(existingProfile.promoExpiresAt) > new Date();

//                 if (!hasActiveMatchingPromo) {
//                     return res.status(400).json({
//                         message: "Paystack payment is required to activate a promoted profile."
//                     });
//                 }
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

//         // Sub-array parser
//         const parseSubArray = (data) => {
//             if (!data) return [];
//             if (Array.isArray(data)) return data;
//             try {
//                 return JSON.parse(data);
//             } catch {
//                 return typeof data === 'string' ? data.split(",").map(s => s.trim()) : [];
//             }
//         };

//         const processedSkills = parseSubArray(skills);
//         const processedJobTypes = parseSubArray(preferredJobTypes);
//         const processedExperience = parseSubArray(experience);
//         const processedEducation = parseSubArray(education);

//         const validatedWorkMode = ((mode) => {
//             if (!mode) return "On-site";
//             const normal = mode.trim().toLowerCase();
//             if (normal === "remote") return "Remote";
//             if (normal === "hybrid") return "Hybrid";
//             return "On-site";
//         })(workMode);

//         const updateData = {
//             professionalHeadline,
//             bio,
//             category: category.trim().toLowerCase(),
//             seekJobType: seekJobType.trim().toLowerCase(),
//             skills: processedSkills,
//             preferredJobTypes: processedJobTypes,
//             expectedSalary: {
//                 min: Number(expectedSalaryMin) || 0,
//                 currency: expectedSalaryCurrency || "GHS"
//             },
//             isSearchingForJob: isSearchingForJob === 'false' ? false : Boolean(isSearchingForJob),
//             region: region || "",
//             district: district || "",
//             location: location || "",
//             phoneNumber: phoneNumber || "",
//             workMode: validatedWorkMode,
//             moderationStatus: "pending",
//             rejectionReason: "",
//             reviewedAt: null,
//             ...(promoUpdateFields || {}),
//         };

//         if (req.body.experience !== undefined) updateData.experience = processedExperience;
//         if (req.body.education !== undefined) updateData.education = processedEducation;

//         // MULTI-FILE CLOUDINARY ENGINE LOGIC
//         if (req.files) {
//             // 1. Process Profile Picture if present
//             if (req.files["image"] && req.files["image"][0]) {
//                 const imgFile = req.files["image"][0];
//                 try {
//                     const base64Image = `data:${imgFile.mimetype};base64,${imgFile.buffer.toString('base64')}`;
//                     const uploadResponse = await cloudinary.v2.uploader.upload(base64Image, {
//                         folder: "user_profiles",
//                         resource_type: "image",
//                         transformation: [
//                             { width: 400, height: 400, crop: "thumb", gravity: "face" },
//                             { quality: "auto" }
//                         ]
//                     });
//                     updateData.profilePicture = uploadResponse.secure_url;
//                 } catch (uploadError) {
//                     console.error("Cloudinary image upload error:", uploadError);
//                     return res.status(400).json({ message: "Failed to upload profile picture." });
//                 }
//             }

//             // 2. Process Resume Document PDF if present
//             if (req.files["resume"] && req.files["resume"][0]) {
//                 const docFile = req.files["resume"][0];
//                 try {
//                     const base64Doc = `data:${docFile.mimetype};base64,${docFile.buffer.toString('base64')}`;
//                     const uploadResponse = await cloudinary.v2.uploader.upload(base64Doc, {
//                         folder: "user_resumes",
//                         resource_type: "raw",
//                         flags: "attachment"
//                     });
//                     updateData.resumeUrl = uploadResponse.secure_url;
//                 } catch (uploadError) {
//                     console.error("Cloudinary resume upload error:", uploadError);
//                     return res.status(400).json({ message: "Failed to upload resume file document." });
//                 }
//             }
//         }

//         const profile = await JobSeekerProfile.findOneAndUpdate(
//             { user: userId },
//             {
//                 $setOnInsert: { user: userId },
//                 $set: updateData
//             },
//             { returnDocument: "after", upsert: true, runValidators: true }
//         ).populate("user", "firstName lastName profilePicture email");

//         // Mark Paystack payment reference as consumed once profile upsert succeeds
//         if (verifiedPromoPayment) {
//             verifiedPromoPayment.isConsumed = true;
//             verifiedPromoPayment.consumedListingId = profile._id;
//             await verifiedPromoPayment.save();
//         }

//         return res.status(200).json({
//             success: true,
//             message: "Profile submitted for admin review before publishing!",
//             profile
//         });
//     } catch (error) {
//         next(error);
//     }
// };

// export const upsertJobSeekerProfile = async (req, res, next) => {
//     try {
//         const userId = req.user._id;
//         const {
//             professionalHeadline,
//             bio,
//             skills,
//             experience,
//             education,
//             category,
//             seekJobType,
//             preferredJobTypes,
//             expectedSalaryMin,
//             expectedSalaryCurrency,
//             isSearchingForJob,
//             region,
//             district,
//             location,
//             phoneNumber,
//             workMode
//         } = req.body;

//         if (!professionalHeadline) {
//             return res.status(400).json({ message: "Professional headline is required." });
//         }

//         if (!category || !category.trim()) {
//             return res.status(400).json({ message: "Job category is required." });
//         }

//         if (!seekJobType || !seekJobType.trim()) {
//             return res.status(400).json({ message: "Job type is required." });
//         }

//         // Sub-array parser
//         const parseSubArray = (data) => {
//             if (!data) return [];
//             if (Array.isArray(data)) return data;
//             try {
//                 return JSON.parse(data);
//             } catch {
//                 return typeof data === 'string' ? data.split(",").map(s => s.trim()) : [];
//             }
//         };

//         const processedSkills = parseSubArray(skills);
//         const processedJobTypes = parseSubArray(preferredJobTypes);
//         const processedExperience = parseSubArray(experience);
//         const processedEducation = parseSubArray(education);

//         const validatedWorkMode = ((mode) => {
//             if (!mode) return "On-site";
//             const normal = mode.trim().toLowerCase();
//             if (normal === "remote") return "Remote";
//             if (normal === "hybrid") return "Hybrid";
//             return "On-site";
//         })(workMode);

//         const updateData = {
//             professionalHeadline,
//             bio,
//             category: category.trim().toLowerCase(),
//             seekJobType: seekJobType.trim().toLowerCase(),
//             skills: processedSkills,
//             preferredJobTypes: processedJobTypes,
//             expectedSalary: {
//                 min: Number(expectedSalaryMin) || 0,
//                 currency: expectedSalaryCurrency || "GHS"
//             },
//             isSearchingForJob: isSearchingForJob === 'false' ? false : Boolean(isSearchingForJob),
//             region: region || "",
//             district: district || "",
//             location: location || "",
//             phoneNumber: phoneNumber || "",
//             workMode: validatedWorkMode,
//             moderationStatus: "pending",
//             rejectionReason: "",
//             reviewedAt: null,
//         };


//         if (req.body.experience !== undefined) updateData.experience = processedExperience;
//         if (req.body.education !== undefined) updateData.education = processedEducation;

//         // 🛠️ MULTI-FILE CLOUDINARY ENGINE LOGIC
//         if (req.files) {
//             // 1. Process Profile Picture if present
//             if (req.files["image"] && req.files["image"][0]) {
//                 const imgFile = req.files["image"][0];
//                 try {
//                     const base64Image = `data:${imgFile.mimetype};base64,${imgFile.buffer.toString('base64')}`;
//                     const uploadResponse = await cloudinary.v2.uploader.upload(base64Image, {
//                         folder: "user_profiles",
//                         resource_type: "image",
//                         transformation: [
//                             { width: 400, height: 400, crop: "thumb", gravity: "face" },
//                             { quality: "auto" }
//                         ]
//                     });
//                     updateData.profilePicture = uploadResponse.secure_url;
//                 } catch (uploadError) {
//                     console.error("Cloudinary image upload error:", uploadError);
//                     return res.status(400).json({ message: "Failed to upload profile picture." });
//                 }
//             }

//             // 2. Process Resume Document PDF if present
//             if (req.files["resume"] && req.files["resume"][0]) {
//                 const docFile = req.files["resume"][0];
//                 try {
//                     const base64Doc = `data:${docFile.mimetype};base64,${docFile.buffer.toString('base64')}`;
//                     const uploadResponse = await cloudinary.v2.uploader.upload(base64Doc, {
//                         folder: "user_resumes",
//                         resource_type: "raw",
//                         flags: "attachment"
//                     });
//                     updateData.resumeUrl = uploadResponse.secure_url;
//                 } catch (uploadError) {
//                     console.error("Cloudinary resume upload error:", uploadError);
//                     return res.status(400).json({ message: "Failed to upload resume file document." });
//                 }
//             }
//         }

//         const profile = await JobSeekerProfile.findOneAndUpdate(
//             { user: userId },
//             {
//                 $setOnInsert: { user: userId },
//                 $set: updateData
//             },
//             { returnDocument: "after", upsert: true, runValidators: true }
//         ).populate("user", "firstName lastName profilePicture email");

//         return res.status(200).json({
//             success: true,
//             message: "Profile submitted for admin review before publishing!",
//             profile
//         });
//     } catch (error) {
//         next(error);
//     }
// };


// export const searchCandidatePool = async (req, res, next) => {
//     try {
//         const {
//             keyword,
//             category,
//             seekJobType,
//             region,
//             district,
//             workMode,
//             page = 1,
//             limit = 10
//         } = req.query;

//         const query = {
//             isSearchingForJob: true,
//             moderationStatus: "approved",
//         };


//         if (keyword) {
//             query.$text = { $search: String(keyword) };
//         }

//         // Exact lowercase match uses your MongoDB index directly (faster than regex)
//         if (category) {
//             query.category = String(category).trim().toLowerCase();
//         }

//         if (seekJobType) {
//             query.seekJobType = String(seekJobType).trim().toLowerCase();
//         }

//         if (region) {
//             query.region = { $regex: new RegExp(`^${region.trim()}$`, "i") };
//         }

//         if (district) {
//             query.district = { $regex: new RegExp(`^${district.trim()}$`, "i") };
//         }

//         if (workMode) {
//             query.workMode = { $regex: new RegExp(`^${workMode.trim()}$`, "i") };
//         }

//         const skip = (Number(page) - 1) * Number(limit);

//         const profiles = await JobSeekerProfile.find(query)
//             .select(keyword ? { score: { $meta: "textScore" } } : {})
//             .sort(keyword ? { score: { $meta: "textScore" } } : { updatedAt: -1 })
//             .skip(skip)
//             .limit(Number(limit))
//             .populate("user", "firstName lastName email profilePicture");

//         const totalProfiles = await JobSeekerProfile.countDocuments(query);

//         return res.status(200).json({
//             success: true,
//             resultsCount: profiles.length,
//             totalPages: Math.ceil(totalProfiles / Number(limit)),
//             currentPage: Number(page),
//             profiles
//         });

//     } catch (error) {
//         next(error);
//     }
// };



export const upsertJobSeekerProfile = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const {
            professionalHeadline,
            bio,
            skills,
            experience,
            education,
            category,
            seekJobType,
            preferredJobTypes,
            expectedSalaryMin,
            expectedSalaryCurrency,
            isSearchingForJob,
            region,
            district,
            location,
            phoneNumber,
            workMode,
            promoTier,
            promoDays,
            promoPaymentReference
        } = req.body;

        if (!professionalHeadline || !String(professionalHeadline).trim()) {
            return res.status(400).json({ message: "Professional headline is required." });
        }

        if (!category || !category.trim()) {
            return res.status(400).json({ message: "Job category is required." });
        }

        if (!seekJobType || !seekJobType.trim()) {
            return res.status(400).json({ message: "Job type is required." });
        }

        // Fetch existing profile once so we can validate active promos and pass excludeListingId
        const existingProfile = await JobSeekerProfile.findOne({ user: userId }).lean();

        // Validate Paystack Promo Payment before uploading files to Cloudinary
        const normalizedPromoTier =
            promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';
        const parsedPromoDays = Number(promoDays || 0);
        let verifiedPromoPayment = null;
        let promoUpdateFields = null;

        if (normalizedPromoTier !== 'none') {
            if (!['regular', 'premium'].includes(normalizedPromoTier)) {
                return res.status(400).json({ message: "Invalid promo tier selected." });
            }

            if (promoPaymentReference) {
                if (!PROMO_DAY_OPTIONS.includes(parsedPromoDays)) {
                    return res.status(400).json({
                        message: "Promo duration must be one of the valid packages (minimum 7 days)."
                    });
                }

                verifiedPromoPayment = await PromoPayment.findOne({
                    reference: String(promoPaymentReference).trim(),
                    user: userId,
                    listingType: 'seekJob',
                    promoTier: normalizedPromoTier,
                    promoDays: parsedPromoDays,
                    status: 'success',
                    isConsumed: false,
                });

                if (!verifiedPromoPayment) {
                    return res.status(400).json({
                        message: "Valid, unused Paystack payment is required for promoted profiles."
                    });
                }

                promoUpdateFields = {
                    promoTier: normalizedPromoTier,
                    promoPriority: normalizedPromoTier === 'premium' ? 2 : 1,
                    promoDays: parsedPromoDays,
                    promoExpiresAt: new Date(Date.now() + parsedPromoDays * 24 * 60 * 60 * 1000),
                    promoPaymentReference: verifiedPromoPayment.reference,
                };
            } else {
                // Allow profile edits when user already has an active, unexpired promo of this tier
                const hasActiveMatchingPromo =
                    existingProfile &&
                    existingProfile.promoTier === normalizedPromoTier &&
                    existingProfile.promoExpiresAt &&
                    new Date(existingProfile.promoExpiresAt) > new Date();

                if (!hasActiveMatchingPromo) {
                    return res.status(400).json({
                        message: "Paystack payment is required to activate a promoted profile."
                    });
                }
            }
        } else if (promoTier === 'none' && !existingProfile) {
            promoUpdateFields = {
                promoTier: 'none',
                promoPriority: 0,
                promoDays: 0,
                promoExpiresAt: null,
                promoPaymentReference: null,
            };
        }

        // Enforce seekJob limit before uploading files to Cloudinary
        await assertUserWithinListingLimit({
            userId,
            userRole: req.user?.role,
            listingType: 'seekJob',
            promoTier: normalizedPromoTier,
            promoDays: parsedPromoDays,
            excludeListingId: existingProfile?._id || null,
        });

        // Sub-array parser
        const parseSubArray = (data) => {
            if (!data) return [];
            if (Array.isArray(data)) return data;
            try {
                return JSON.parse(data);
            } catch {
                return typeof data === 'string' ? data.split(",").map(s => s.trim()) : [];
            }
        };

        const processedSkills = parseSubArray(skills);
        const processedJobTypes = parseSubArray(preferredJobTypes);
        const processedExperience = parseSubArray(experience);
        const processedEducation = parseSubArray(education);

        const validatedWorkMode = ((mode) => {
            if (!mode) return "On-site";
            const normal = mode.trim().toLowerCase();
            if (normal === "remote") return "Remote";
            if (normal === "hybrid") return "Hybrid";
            return "On-site";
        })(workMode);

        const updateData = {
            professionalHeadline,
            bio,
            category: category.trim().toLowerCase(),
            seekJobType: seekJobType.trim().toLowerCase(),
            skills: processedSkills,
            preferredJobTypes: processedJobTypes,
            expectedSalary: {
                min: Number(expectedSalaryMin) || 0,
                currency: expectedSalaryCurrency || "GHS"
            },
            isSearchingForJob: isSearchingForJob === 'false' ? false : Boolean(isSearchingForJob),
            region: region || "",
            district: district || "",
            location: location || "",
            phoneNumber: phoneNumber || "",
            workMode: validatedWorkMode,
            moderationStatus: "pending",
            rejectionReason: "",
            reviewedAt: null,
            ...(promoUpdateFields || {}),
        };

        if (req.body.experience !== undefined) updateData.experience = processedExperience;
        if (req.body.education !== undefined) updateData.education = processedEducation;

        // MULTI-FILE CLOUDINARY ENGINE LOGIC
        if (req.files) {
            // 1. Process Profile Picture if present
            if (req.files["image"] && req.files["image"][0]) {
                const imgFile = req.files["image"][0];
                try {
                    const base64Image = `data:${imgFile.mimetype};base64,${imgFile.buffer.toString('base64')}`;
                    const uploadResponse = await cloudinary.v2.uploader.upload(base64Image, {
                        folder: "user_profiles",
                        resource_type: "image",
                        transformation: [
                            { width: 400, height: 400, crop: "thumb", gravity: "face" },
                            { quality: "auto" }
                        ]
                    });
                    updateData.profilePicture = uploadResponse.secure_url;
                } catch (uploadError) {
                    console.error("Cloudinary image upload error:", uploadError);
                    return res.status(400).json({ message: "Failed to upload profile picture." });
                }
            }

            // 2. Process Resume Document PDF if present
            if (req.files["resume"] && req.files["resume"][0]) {
                const docFile = req.files["resume"][0];
                try {
                    const base64Doc = `data:${docFile.mimetype};base64,${docFile.buffer.toString('base64')}`;
                    const uploadResponse = await cloudinary.v2.uploader.upload(base64Doc, {
                        folder: "user_resumes",
                        resource_type: "raw",
                        flags: "attachment"
                    });
                    updateData.resumeUrl = uploadResponse.secure_url;
                } catch (uploadError) {
                    console.error("Cloudinary resume upload error:", uploadError);
                    return res.status(400).json({ message: "Failed to upload resume file document." });
                }
            }
        }

             const profile = await JobSeekerProfile.findOneAndUpdate(
            { user: userId },
            {
                $setOnInsert: { user: userId },
                $set: updateData
            },
            { returnDocument: "after", upsert: true, runValidators: true }
        ).populate("user", "firstName lastName profilePicture email");

        // Mark Paystack payment reference as consumed once profile upsert succeeds
        if (verifiedPromoPayment) {
            verifiedPromoPayment.isConsumed = true;
            verifiedPromoPayment.consumedListingId = profile._id;
             verifiedPromoPayment.consumedListingModel = "JobSeekerProfile";
            await verifiedPromoPayment.save();
        }

        return res.status(200).json({
            success: true,
            message: "Profile submitted for admin review before publishing!",
            profile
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


export const searchCandidatePool = async (req, res, next) => {
    try {
        const {
            keyword,
            category,
            seekJobType,
            region,
            district,
            workMode,
            page = 1,
            limit = 10
        } = req.query;

        // 1. Automatically downgrade expired candidate promos & fetch suspended users
        const now = new Date();
        const [, suspendedUserIds] = await Promise.all([
            JobSeekerProfile.updateMany(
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
            isSearchingForJob: true,
            moderationStatus: "approved",
            ...(suspendedUserIds.length > 0 && {
                user: { $nin: suspendedUserIds },
            }),
        };

        if (keyword) {
            query.$text = { $search: String(keyword) };
        }

        // Exact lowercase match uses your MongoDB index directly (faster than regex)
        if (category) {
            query.category = String(category).trim().toLowerCase();
        }

        if (seekJobType) {
            query.seekJobType = String(seekJobType).trim().toLowerCase();
        }

        if (region) {
            query.region = { $regex: new RegExp(`^${region.trim()}$`, "i") };
        }

        if (district) {
            query.district = { $regex: new RegExp(`^${district.trim()}$`, "i") };
        }

        if (workMode) {
            query.workMode = { $regex: new RegExp(`^${workMode.trim()}$`, "i") };
        }

        const skip = (Number(page) - 1) * Number(limit);

        // 2. Sort Premium (2) -> Regular (1) -> Free (0), then text relevance / most recently updated
        const sortStage = keyword
            ? { promoPriority: -1, score: { $meta: "textScore" }, updatedAt: -1 }
            : { promoPriority: -1, updatedAt: -1 };

        const [profiles, totalProfiles] = await Promise.all([
            JobSeekerProfile.find(query)
                .select(keyword ? { score: { $meta: "textScore" } } : {})
                .sort(sortStage)
                .skip(skip)
                .limit(Number(limit))
                .populate("user", "firstName lastName email profilePicture"),
            JobSeekerProfile.countDocuments(query),
        ]);

        return res.status(200).json({
            success: true,
            resultsCount: profiles.length,
            totalPages: Math.ceil(totalProfiles / Number(limit)),
            currentPage: Number(page),
            profiles
        });

    } catch (error) {
        next(error);
    }
};


// export const getMyJobSeekingAds = async (req, res, next) => {
//     try {
//         const userId = req.user._id;

//         // Use findOne because your upsert controller enforces 1 profile per user
//         const profile = await JobSeekerProfile.findOne({ user: userId })
//             .populate("user", "firstName lastName email profilePicture");

//         return res.status(200).json({
//             success: true,
//             resultsCount: profile ? 1 : 0,
//             profile: profile || null // Returns the profile object directly or null if none exists
//         });

//     } catch (error) {
//         next(error);
//     }
// };

export const getMyJobSeekingAds = async (req, res, next) => {
    try {
        const userId = req.user._id;

        // Use findOne because your upsert controller enforces 1 profile per user
        const profile = await JobSeekerProfile.findOne({ user: userId })
            .populate("user", "firstName lastName email profilePicture");

        // Automatically downgrade expired promo fields before returning to user
        if (
            profile &&
            profile.promoPriority > 0 &&
            profile.promoExpiresAt &&
            new Date(profile.promoExpiresAt) <= new Date()
        ) {
            profile.promoTier = "none";
            profile.promoPriority = 0;
            profile.promoDays = 0;
            profile.promoExpiresAt = null;
            await profile.save();
        }

        return res.status(200).json({
            success: true,
            resultsCount: profile ? 1 : 0,
            profile: profile || null // Returns the profile object directly or null if none exists
        });

    } catch (error) {
        next(error);
    }
};

// export const getMyProfile = async (req, res, next) => {
//     try {
//         const userId = req.user._id;

//         const profile = await JobSeekerProfile.findOne({ user: userId })
//             .populate("user", "firstName lastName email profilePicture");

//         if (!profile) {
//             return res.status(200).json({
//                 message: "New account detected.",
//                 isNewUser: true,
//                 profile: {
//                     user: {
//                         _id: userId,
//                         firstName: req.user.firstName || "",
//                         lastName: req.user.lastName || "",
//                         email: req.user.email || "",
//                         profilePicture: req.user.profilePicture || ""
//                     },
//                     professionalHeadline: "",
//                     bio: "",
//                     category: "",       // 👈 Added default for new users
//                     seekJobType: "",    // 👈 Added default for new users
//                     skills: [],
//                     experience: [],
//                     education: [],
//                     preferredJobTypes: [],
//                     expectedSalary: { min: 0, currency: "GHS" },
//                     profilePicture: "",
//                     phoneNumber: "",
//                     isSearchingForJob: true
//                 }
//             });
//         }

//         return res.status(200).json({
//             isNewUser: false,
//             profile
//         });

//     } catch (error) {
//         next(error);
//     }
// };

export const getMyProfile = async (req, res, next) => {
    try {
        const userId = req.user._id;

        const profile = await JobSeekerProfile.findOne({ user: userId })
            .populate("user", "firstName lastName email profilePicture");

        if (!profile) {
            return res.status(200).json({
                message: "New account detected.",
                isNewUser: true,
                profile: {
                    user: {
                        _id: userId,
                        firstName: req.user.firstName || "",
                        lastName: req.user.lastName || "",
                        email: req.user.email || "",
                        profilePicture: req.user.profilePicture || ""
                    },
                    professionalHeadline: "",
                    bio: "",
                    category: "",
                    seekJobType: "",
                    skills: [],
                    experience: [],
                    education: [],
                    preferredJobTypes: [],
                    expectedSalary: { min: 0, currency: "GHS" },
                    profilePicture: "",
                    phoneNumber: "",
                    isSearchingForJob: true,
                    promoTier: "none",
                    promoPriority: 0,
                    promoDays: 0,
                    promoExpiresAt: null,
                    promoPaymentReference: null,
                }
            });
        }

        // Automatically downgrade expired promo fields before returning to user
        if (
            profile.promoPriority > 0 &&
            profile.promoExpiresAt &&
            new Date(profile.promoExpiresAt) <= new Date()
        ) {
            profile.promoTier = "none";
            profile.promoPriority = 0;
            profile.promoDays = 0;
            profile.promoExpiresAt = null;
            await profile.save();
        }

        return res.status(200).json({
            isNewUser: false,
            profile
        });

    } catch (error) {
        next(error);
    }
};

// export const getMyJobSeekingAdById = async (req, res, next) => {
//     try {
//         const { profileId } = req.params;

//         const jobSeeker = await JobSeekerProfile.findById(profileId)
//             .populate("user", "firstName lastName profilePicture");

//         if (!jobSeeker) {
//             return res.status(404).json({ error: "Ad Not Found" });
//         }

//         return res.status(200).json({ data: jobSeeker });
//     } catch (error) {
//         next(error);
//     }
// };

export const getMyJobSeekingAdById = async (req, res, next) => {
    try {
        const { profileId } = req.params;

        const jobSeeker = await JobSeekerProfile.findById(profileId)
            .populate("user", "firstName lastName profilePicture isSuspended");

        if (!jobSeeker) {
            return res.status(404).json({ error: "Ad Not Found" });
        }

        const isAdmin = req.user?.role === "admin";
        if (jobSeeker.user?.isSuspended && !isAdmin) {
            return res.status(404).json({ error: "Ad Not Found" });
        }

        // Automatically downgrade expired promo fields before returning
        if (
            jobSeeker.promoPriority > 0 &&
            jobSeeker.promoExpiresAt &&
            new Date(jobSeeker.promoExpiresAt) <= new Date()
        ) {
            jobSeeker.promoTier = "none";
            jobSeeker.promoPriority = 0;
            jobSeeker.promoDays = 0;
            jobSeeker.promoExpiresAt = null;
            await jobSeeker.save();
        }

        return res.status(200).json({ data: jobSeeker });
    } catch (error) {
        next(error);
    }
};

export const deleteJobSeekerProfile = async (req, res, next) => {
    try {
        const userId = req.user._id;


        const profile = await JobSeekerProfile.findOne({ user: userId });

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "No active candidate profile registry row found for this account entry."
            });
        }

        const publicIdsToDestroy = [];

        const extractPublicId = (url, folderName, isRaw = false) => {
            try {
                const urlSegments = url.split("/");
                const filenameWithExtension = urlSegments[urlSegments.length - 1];
                const publicId = isRaw
                    ? filenameWithExtension
                    : filenameWithExtension.split(".")[0];
                return `${folderName}/${publicId}`;
            } catch (err) {
                console.error("Failed to parse publicId from url:", url, err);
                return null;
            }
        };



        if (profile.profilePicture && profile.profilePicture.includes("cloudinary.com")) {
            const imgId = extractPublicId(profile.profilePicture, "user_profiles");
            if (imgId) publicIdsToDestroy.push({ id: imgId, type: "image" });
        }


        if (profile.resumeUrl && profile.resumeUrl.includes("cloudinary.com")) {
            const docId = extractPublicId(profile.resumeUrl, "user_resumes");
            if (docId) publicIdsToDestroy.push({ id: docId, type: "raw" });
        }


        if (publicIdsToDestroy.length > 0) {
            try {
                await Promise.all(
                    publicIdsToDestroy.map((asset) =>
                        cloudinary.v2.uploader.destroy(asset.id, { resource_type: asset.type })
                    )
                );
            } catch (cloudinaryError) {
                console.error("Cloudinary storage background purge dropped:", cloudinaryError);

            }
        }


        try {
            await Job.updateMany(
                { applications: profile._id },
                { $pull: { applications: profile._id } }
            );
        } catch (relationError) {
            console.error("Relational schema cascade cleanup error:", relationError);
        }


        await JobSeekerProfile.findOneAndDelete({ user: userId });

        return res.status(200).json({
            success: true,
            message: "Your job seeker candidate profile and associated storage assets have been permanently removed."
        });

    } catch (error) {
        next(error);
    }
};



