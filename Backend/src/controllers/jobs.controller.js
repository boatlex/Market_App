import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";
import { Job } from "../models/job.model.js"
import { Application } from "../models/application.model.js"
import { PromoPayment } from '../models/promoPayment.model.js';
import { PROMO_DAY_OPTIONS } from '../config/promoPricing.js';
import { getSuspendedUserIds } from "./admin.controller.js";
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

const getCloudinaryPublicId = (url) => {
    if (!url) return null;
    try {
        // Splits URL to isolate the folder and filename without extension
        const parts = url.split('/upload/');
        if (parts.length < 2) return null;

        const publicIdWithExtension = parts[1].replace(/^v\d+\//, ''); // Removes version tag like v1234567
        return publicIdWithExtension.substring(0, publicIdWithExtension.lastIndexOf('.'));
    } catch (error) {
        console.error("Failed to parse Cloudinary Public ID:", error);
        return null;
    }
};

// export const createJob = async (req, res, next) => {
//     try {
//         const userId = req.user._id;
//         const imageFile = req.file;
//         const {
//             companyName,
//             title,
//             description,
//             category,
//             jobType,
//             workMode,
//             salaryMin,
//             salaryMax,
//             currency,
//             phoneNumber,
//             emailForApplications,
//             region,
//             district,
//             location,
//             requirements,
//             responsibilities,
//             benefits,
//             applicationDeadline,
//             promoTier,
//             promoDays,
//             promoPaymentReference
//         } = req.body;

//         const errors = [];

//         if (!companyName || !String(companyName).trim()) errors.push("Company name is required.");
//         if (!title || !String(title).trim()) errors.push("Job title is required.");
//         if (!description || !String(description).trim()) errors.push("Job description is required.");
//         if (!region || !String(region).trim()) errors.push("Operating region is required.");
//         if (!district || !String(district).trim()) errors.push("Local district/city is required.");
//         if (!location || !String(location).trim()) errors.push("Specific location address is required.");

//         if (emailForApplications && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailForApplications.trim())) {
//             errors.push("Invalid application email format.");
//         }

//         if (salaryMin && salaryMax && Number(salaryMin) > Number(salaryMax)) {
//             errors.push("Minimum salary cannot be greater than maximum salary.");
//         }

//         let deadlineDate;
//         if (applicationDeadline) {
//             deadlineDate = new Date(applicationDeadline);
//             if (isNaN(deadlineDate.getTime())) {
//                 errors.push("Application deadline must be a valid date.");
//             } else if (deadlineDate < new Date()) {
//                 errors.push("Application deadline cannot be in the past.");
//             }
//         }

//         if (!imageFile) {
//             errors.push("A job banner image file is required by the schema index rules.");
//         }

//         // Validate Paystack Promo Payment before uploading to Cloudinary
//         const normalizedPromoTier =
//             promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';
//         const parsedPromoDays = Number(promoDays || 0);
//         let verifiedPromoPayment = null;

//         if (normalizedPromoTier !== 'none') {
//             if (!['regular', 'premium'].includes(normalizedPromoTier)) {
//                 errors.push("Invalid promo tier selected.");
//             }
//             if (!PROMO_DAY_OPTIONS.includes(parsedPromoDays)) {
//                 errors.push("Promo duration must be one of the valid packages (minimum 7 days).");
//             }
//             if (!promoPaymentReference) {
//                 errors.push("Paystack payment reference is required for promoted job listings.");
//             } else if (errors.length === 0) {
//                 verifiedPromoPayment = await PromoPayment.findOne({
//                     reference: String(promoPaymentReference).trim(),
//                     user: userId,
//                     listingType: 'job',
//                     promoTier: normalizedPromoTier,
//                     promoDays: parsedPromoDays,
//                     status: 'success',
//                     isConsumed: false,
//                 });

//                 if (!verifiedPromoPayment) {
//                     errors.push("Valid, unused Paystack payment is required for promoted job listings.");
//                 }
//             }
//         }

//         if (errors.length > 0) {
//             console.log("❌ SERVER SIDE VALIDATION FAILED:", errors);
//             return res.status(400).json({ success: false, errors });
//         }

//         let imageUrl = "";
//         try {
//             const base64Image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
//             const uploadResponse = await cloudinary.uploader.upload(base64Image, {
//                 folder: "job_banners",
//                 resource_type: "image",
//                 transformation: [
//                     { width: 800, height: 600, crop: "limit" },
//                     { quality: "auto" },
//                     { format: "auto" }
//                 ]
//             });

//             imageUrl = uploadResponse.secure_url;

//             if (!imageUrl) {
//                 throw new Error("Cloudinary returned an empty secure_url string stream.");
//             }
//         } catch (uploadError) {
//             console.error("❌ CLOUDINARY UPLOAD FAILURE TRACE:", uploadError);
//             return res.status(400).json({
//                 success: false,
//                 errors: ["Cloudinary asset processing failed. Verify server storage environment keys."]
//             });
//         }

//         const parseArrayField = (field) => {
//             if (Array.isArray(field)) return field;
//             if (typeof field === 'string' && field.trim()) {
//                 try {
//                     return JSON.parse(field);
//                 } catch {
//                     return field.split('\n').map(str => str.trim()).filter(Boolean);
//                 }
//             }
//             return [];
//         };

//         const promoExpiresAt =
//             normalizedPromoTier !== 'none'
//                 ? new Date(Date.now() + parsedPromoDays * 24 * 60 * 60 * 1000)
//                 : null;

//         const newJob = new Job({
//             employer: userId,
//             companyName: String(companyName).trim(),
//             jobImage: imageUrl,
//             title: String(title).trim(),
//             description: String(description).trim(),
//             category: category ? String(category).trim() : "Other",
//             jobType: jobType ? String(jobType).trim() : "Full-time",
//             workMode: workMode ? String(workMode).trim() : "On-site",
//             salary: {
//                 min: salaryMin ? Number(salaryMin) : 0,
//                 max: salaryMax ? Number(salaryMax) : 0,
//                 currency: currency || "GHS",
//                 period: req.body.salaryPeriod || "monthly"
//             },
//             phoneNumber: phoneNumber || undefined,
//             emailForApplications: emailForApplications ? String(emailForApplications).trim() : undefined,
//             region: String(region).trim(),
//             district: String(district).trim(),
//             location: String(location).trim(),
//             requirements: parseArrayField(requirements),
//             responsibilities: parseArrayField(responsibilities),
//             benefits: parseArrayField(benefits),
//             applicationDeadline: deadlineDate || undefined,
//             isOpen: true,
//             promoTier: normalizedPromoTier,
//             promoPriority:
//                 normalizedPromoTier === 'premium'
//                     ? 2
//                     : normalizedPromoTier === 'regular'
//                     ? 1
//                     : 0,
//             promoDays: normalizedPromoTier !== 'none' ? parsedPromoDays : 0,
//             promoExpiresAt,
//             promoPaymentReference: verifiedPromoPayment ? verifiedPromoPayment.reference : null,
//         });

//         const savedJob = await newJob.save();

//         // Mark Paystack payment reference as consumed so it cannot be reused
//         if (verifiedPromoPayment) {
//             verifiedPromoPayment.isConsumed = true;
//             verifiedPromoPayment.consumedListingId = savedJob._id;
//             await verifiedPromoPayment.save();
//         }

//         return res.status(201).json({
//             success: true,
//             message: "Job vacancy submitted and is pending admin review before publishing.",
//             job: savedJob
//         });

//     } catch (error) {
//         next(error);
//     }
// };

// export const getAllJobs = async (req, res, next) => {
//     try {
//         const page = parseInt(req.query.page) || 1;
//         const limit = parseInt(req.query.limit) || 10;
//         const skip = (page - 1) * limit;

//       const filter = { isOpen: true, moderationStatus: "approved" };



//         if (req.query.search && String(req.query.search).trim()) {
//             const cleanSearch = String(req.query.search).trim();


//             if (cleanSearch.length < 3) {
//                 filter.$or = [
//                     { title: { $regex: cleanSearch, $options: "i" } },
//                     { companyName: { $regex: cleanSearch, $options: "i" } }
//                 ];
//             } else {
//                 // Use strict compound text index execution for long phrases
//                 filter.$text = { $search: cleanSearch };
//             }
//         }

//         if (req.query.category) filter.category = String(req.query.category).trim().toLowerCase();
//         if (req.query.jobType) filter.jobType = String(req.query.jobType).trim().toLowerCase();
//         if (req.query.workMode) filter.workMode = String(req.query.workMode).trim().toLowerCase();
//         if (req.query.region) filter.region = String(req.query.region).trim();
//         if (req.query.district) filter.district = String(req.query.district).trim();


//         const selectFields = "companyName jobImage title description category jobType workMode salary region district location createdAt";


//         let queryExec = Job.find(filter).lean();

//         if (filter.$text) {
//             queryExec = queryExec
//                 .select(selectFields)
//                 .select({ score: { $meta: "textScore" } })
//                 .sort({ score: { $meta: "textScore" } });
//         } else {
//             queryExec = queryExec
//                 .select(selectFields)
//                 .sort({ createdAt: -1 });
//         }

//         const [jobs, totalJobs] = await Promise.all([
//             queryExec
//                 .skip(skip)
//                 .limit(limit)
//                 .populate("employer", "name firstName lastName profilePicture"),
//             Job.countDocuments(filter)
//         ]);

//         return res.status(200).json({
//             success: true,
//             jobs,
//             pagination: {
//                 totalJobs,
//                 currentPage: page,
//                 totalPages: Math.ceil(totalJobs / limit),
//                 hasNextPage: skip + jobs.length < totalJobs
//             }
//         });
//     } catch (error) {
//         next(error);
//     }
// };
export const createJob = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const imageFile = req.file;
        const {
            companyName,
            title,
            description,
            category,
            jobType,
            workMode,
            salaryMin,
            salaryMax,
            currency,
            phoneNumber,
            emailForApplications,
            region,
            district,
            location,
            requirements,
            responsibilities,
            benefits,
            applicationDeadline,
            promoTier,
            promoDays,
            promoPaymentReference
        } = req.body;

        const errors = [];

        if (!companyName || !String(companyName).trim()) errors.push("Company name is required.");
        if (!title || !String(title).trim()) errors.push("Job title is required.");
        if (!description || !String(description).trim()) errors.push("Job description is required.");
        if (!region || !String(region).trim()) errors.push("Operating region is required.");
        if (!district || !String(district).trim()) errors.push("Local district/city is required.");
        if (!location || !String(location).trim()) errors.push("Specific location address is required.");

        if (emailForApplications && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailForApplications.trim())) {
            errors.push("Invalid application email format.");
        }

        if (salaryMin && salaryMax && Number(salaryMin) > Number(salaryMax)) {
            errors.push("Minimum salary cannot be greater than maximum salary.");
        }

        let deadlineDate;
        if (applicationDeadline) {
            deadlineDate = new Date(applicationDeadline);
            if (isNaN(deadlineDate.getTime())) {
                errors.push("Application deadline must be a valid date.");
            } else if (deadlineDate < new Date()) {
                errors.push("Application deadline cannot be in the past.");
            }
        }

        if (!imageFile) {
            errors.push("A job banner image file is required by the schema index rules.");
        }

        // Validate Paystack Promo Payment before uploading to Cloudinary
        const normalizedPromoTier =
            promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';
        const parsedPromoDays = Number(promoDays || 0);
        let verifiedPromoPayment = null;

        if (normalizedPromoTier !== 'none') {
            if (!['regular', 'premium'].includes(normalizedPromoTier)) {
                errors.push("Invalid promo tier selected.");
            }
            if (!PROMO_DAY_OPTIONS.includes(parsedPromoDays)) {
                errors.push("Promo duration must be one of the valid packages (minimum 7 days).");
            }
            if (!promoPaymentReference) {
                errors.push("Paystack payment reference is required for promoted job listings.");
            } else if (errors.length === 0) {
                verifiedPromoPayment = await PromoPayment.findOne({
                    reference: String(promoPaymentReference).trim(),
                    user: userId,
                    listingType: 'job',
                    promoTier: normalizedPromoTier,
                    promoDays: parsedPromoDays,
                    status: 'success',
                    isConsumed: false,
                });

                if (!verifiedPromoPayment) {
                    errors.push("Valid, unused Paystack payment is required for promoted job listings.");
                }
            }
        }

        if (errors.length > 0) {
            console.log("❌ SERVER SIDE VALIDATION FAILED:", errors);
            return res.status(400).json({ success: false, errors });
        }

        // Enforce Free / Regular / Premium job posting limits BEFORE uploading to Cloudinary
        await assertUserWithinListingLimit({
            userId,
            userRole: req.user?.role,
            listingType: 'job',
            promoTier: normalizedPromoTier,
            promoDays: parsedPromoDays,
        });

        let imageUrl = "";
        try {
            const base64Image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
            const uploadResponse = await cloudinary.uploader.upload(base64Image, {
                folder: "job_banners",
                resource_type: "image",
                transformation: [
                    { width: 800, height: 600, crop: "limit" },
                    { quality: "auto" },
                    { format: "auto" }
                ]
            });

            imageUrl = uploadResponse.secure_url;

            if (!imageUrl) {
                throw new Error("Cloudinary returned an empty secure_url string stream.");
            }
        } catch (uploadError) {
            console.error("❌ CLOUDINARY UPLOAD FAILURE TRACE:", uploadError);
            return res.status(400).json({
                success: false,
                errors: ["Cloudinary asset processing failed. Verify server storage environment keys."]
            });
        }

        const parseArrayField = (field) => {
            if (Array.isArray(field)) return field;
            if (typeof field === 'string' && field.trim()) {
                try {
                    return JSON.parse(field);
                } catch {
                    return field.split('\n').map(str => str.trim()).filter(Boolean);
                }
            }
            return [];
        };

        const promoExpiresAt =
            normalizedPromoTier !== 'none'
                ? new Date(Date.now() + parsedPromoDays * 24 * 60 * 60 * 1000)
                : null;

        const newJob = new Job({
            employer: userId,
            companyName: String(companyName).trim(),
            jobImage: imageUrl,
            title: String(title).trim(),
            description: String(description).trim(),
            category: category ? String(category).trim() : "Other",
            jobType: jobType ? String(jobType).trim() : "Full-time",
            workMode: workMode ? String(workMode).trim() : "On-site",
            salary: {
                min: salaryMin ? Number(salaryMin) : 0,
                max: salaryMax ? Number(salaryMax) : 0,
                currency: currency || "GHS",
                period: req.body.salaryPeriod || "monthly"
            },
            phoneNumber: phoneNumber || undefined,
            emailForApplications: emailForApplications ? String(emailForApplications).trim() : undefined,
            region: String(region).trim(),
            district: String(district).trim(),
            location: String(location).trim(),
            requirements: parseArrayField(requirements),
            responsibilities: parseArrayField(responsibilities),
            benefits: parseArrayField(benefits),
            applicationDeadline: deadlineDate || undefined,
            isOpen: true,
            promoTier: normalizedPromoTier,
            promoPriority:
                normalizedPromoTier === 'premium'
                    ? 2
                    : normalizedPromoTier === 'regular'
                        ? 1
                        : 0,
            promoDays: normalizedPromoTier !== 'none' ? parsedPromoDays : 0,
            promoExpiresAt,
            promoPaymentReference: verifiedPromoPayment ? verifiedPromoPayment.reference : null,
        });

        const savedJob = await newJob.save();

        // Mark Paystack payment reference as consumed so it cannot be reused
        if (verifiedPromoPayment) {
            verifiedPromoPayment.isConsumed = true;
            verifiedPromoPayment.consumedListingId = savedJob._id;
            verifiedPromoPayment.consumedListingModel = "Job";
            await verifiedPromoPayment.save();
        }

        return res.status(201).json({
            success: true,
            message: "Job vacancy submitted and is pending admin review before publishing.",
            job: savedJob
        });

    } catch (error) {
        if (error.statusCode === 400 || error.statusCode === 403) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                errors: [error.message],
                ...(error.code && { code: error.code }),
                ...(error.meta && { meta: error.meta }),
            });
        }
        next(error);
    }
};


export const getAllJobs = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        // 1. Automatically downgrade expired job promos & fetch suspended employers
        const now = new Date();
        const [, suspendedUserIds] = await Promise.all([
            Job.updateMany(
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

        const filter = {
            isOpen: true,
            moderationStatus: "approved",
            ...(suspendedUserIds.length > 0 && {
                employer: { $nin: suspendedUserIds },
            }),
        };

        if (req.query.search && String(req.query.search).trim()) {
            const cleanSearch = String(req.query.search).trim();

            if (cleanSearch.length < 3) {
                filter.$or = [
                    { title: { $regex: cleanSearch, $options: "i" } },
                    { companyName: { $regex: cleanSearch, $options: "i" } }
                ];
            } else {
                // Use strict compound text index execution for long phrases
                filter.$text = { $search: cleanSearch };
            }
        }

        if (req.query.category) filter.category = String(req.query.category).trim().toLowerCase();
        if (req.query.jobType) filter.jobType = String(req.query.jobType).trim().toLowerCase();
        if (req.query.workMode) filter.workMode = String(req.query.workMode).trim().toLowerCase();
        if (req.query.region) filter.region = String(req.query.region).trim();
        if (req.query.district) filter.district = String(req.query.district).trim();

        // 2. Include promo fields in selectFields so job cards can render promo badges
        const selectFields =
            "companyName jobImage title description category jobType workMode salary region district location promoTier promoPriority promoExpiresAt createdAt";

        let queryExec = Job.find(filter).lean();

        // 3. Sort Premium (2) -> Regular (1) -> Free (0), then text relevance / newest
        if (filter.$text) {
            queryExec = queryExec
                .select(selectFields)
                .select({ score: { $meta: "textScore" } })
                .sort({ promoPriority: -1, score: { $meta: "textScore" }, createdAt: -1 });
        } else {
            queryExec = queryExec
                .select(selectFields)
                .sort({ promoPriority: -1, createdAt: -1 });
        }

        const [jobs, totalJobs] = await Promise.all([
            queryExec
                .skip(skip)
                .limit(limit)
                .populate("employer", "name firstName lastName profilePicture"),
            Job.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            jobs,
            pagination: {
                totalJobs,
                currentPage: page,
                totalPages: Math.ceil(totalJobs / limit),
                hasNextPage: skip + jobs.length < totalJobs
            }
        });
    } catch (error) {
        next(error);
    }
};


// export const getJobById = async (req, res, next) => {
//     try {
//         const { id } = req.params;
//         const job = await Job.findById(id)
//             .populate("employer", "firstName lastName profilePicture phoneNumber email")
//             .lean();

//         if (!job) {
//             return res.status(404).json({ success: false, message: "Requested vacancy listing could not be found" });
//         }

//         const employerId = job.employer?._id?.toString() || job.employer?.toString();
//         const isOwner = req.user && employerId === req.user._id.toString();
//         const isAdmin = req.user?.role === "admin";

//         if (job.moderationStatus && job.moderationStatus !== "approved" && !isOwner && !isAdmin) {
//             return res.status(404).json({
//                 success: false,
//                 message: "This job listing is currently under review or unavailable.",
//             });
//         }

//         return res.status(200).json({ success: true, job });
//     } catch (error) {
//         next(error);
//     }
// };
export const getJobById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const job = await Job.findById(id)
            .populate("employer", "firstName lastName profilePicture phoneNumber email isSuspended")
            .lean();

        if (!job) {
            return res.status(404).json({ success: false, message: "Requested vacancy listing could not be found" });
        }

        const employerId = job.employer?._id?.toString() || job.employer?.toString();
        const isOwner = req.user && employerId === req.user._id.toString();
        const isAdmin = req.user?.role === "admin";

        if (job.employer?.isSuspended && !isAdmin) {
            return res.status(404).json({
                success: false,
                message: "This job listing is currently unavailable.",
            });
        }

        if (job.moderationStatus && job.moderationStatus !== "approved" && !isOwner && !isAdmin) {
            return res.status(404).json({
                success: false,
                message: "This job listing is currently under review or unavailable.",
            });
        }

        // Automatically downgrade expired promo fields before returning
        if (
            job.promoPriority > 0 &&
            job.promoExpiresAt &&
            new Date(job.promoExpiresAt) <= new Date()
        ) {
            job.promoTier = "none";
            job.promoPriority = 0;
            job.promoDays = 0;
            job.promoExpiresAt = null;

            Job.updateOne(
                { _id: job._id },
                {
                    $set: {
                        promoTier: "none",
                        promoPriority: 0,
                        promoDays: 0,
                        promoExpiresAt: null,
                    },
                }
            ).catch(() => { });
        }

        return res.status(200).json({ success: true, job });
    } catch (error) {
        next(error);
    }
};


// export const editJob = async (req, res, next) => {
//     try {
//         const userId = req.user._id;
//         const { id } = req.params;
//         const imageFile = req.file;

//         const job = await Job.findById(id);
//         if (!job) {
//             return res.status(404).json({ success: false, message: "Job listing not found" });
//         }

//         if (!job.employer.equals(userId)) {
//             return res.status(403).json({
//                 success: false,
//                 message: "Unauthorized action. You do not own this listing"
//             });
//         }

//         const errors = [];
//         const {
//             companyName,
//             title,
//             description,
//             category,
//             jobType,
//             workMode,
//             minSalary,
//             maxSalary,
//             currency,
//             phoneNumber,
//             emailForApplications,
//             region,
//             district,
//             location,
//             requirements,
//             responsibilities,
//             benefits,
//             applicationDeadline,
//             promoTier,
//             promoDays,
//             promoPaymentReference
//         } = req.body;

//         // ========================================================
//         // 1. CONDITIONAL INPUT VALIDATION CHECKS (Before Uploading)
//         // ========================================================
//         if (companyName !== undefined && !companyName.trim()) errors.push("Company name cannot be empty.");
//         if (title !== undefined && !title.trim()) errors.push("Job title cannot be empty.");
//         if (description !== undefined && !description.trim()) errors.push("Job description cannot be empty.");

//         if (emailForApplications && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailForApplications.trim())) {
//             errors.push("Invalid application email format.");
//         }

//         const finalMin = minSalary !== undefined ? Number(minSalary) : job.salary?.min;
//         const finalMax = maxSalary !== undefined ? Number(maxSalary) : job.salary?.max;
//         if (finalMin && finalMax && finalMin > finalMax) {
//             errors.push("Minimum salary cannot be greater than maximum salary.");
//         }

//         let deadlineDate;
//         if (applicationDeadline) {
//             deadlineDate = new Date(applicationDeadline);
//             if (isNaN(deadlineDate.getTime())) {
//                 errors.push("Application deadline must be a valid date.");
//             } else if (deadlineDate < new Date()) {
//                 errors.push("Application deadline cannot be in the past.");
//             }
//         }

//         // ========================================================
//         // 2. PAYSTACK PROMO VALIDATION (New Purchase vs Active Promo)
//         // ========================================================
//         let verifiedPromoPayment = null;
//         let promoUpdates = null;

//         if (promoTier !== undefined) {
//             const normalizedPromoTier =
//                 promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';
//             const parsedPromoDays = Number(promoDays || 0);

//             if (normalizedPromoTier !== 'none') {
//                 if (!['regular', 'premium'].includes(normalizedPromoTier)) {
//                     errors.push("Invalid promo tier selected.");
//                 } else if (promoPaymentReference) {
//                     if (!PROMO_DAY_OPTIONS.includes(parsedPromoDays)) {
//                         errors.push("Promo duration must be one of the valid packages (minimum 7 days).");
//                     } else if (errors.length === 0) {
//                         verifiedPromoPayment = await PromoPayment.findOne({
//                             reference: String(promoPaymentReference).trim(),
//                             user: userId,
//                             listingType: 'job',
//                             promoTier: normalizedPromoTier,
//                             promoDays: parsedPromoDays,
//                             status: 'success',
//                             isConsumed: false,
//                         });

//                         if (!verifiedPromoPayment) {
//                             errors.push("Valid, unused Paystack payment is required to upgrade or extend promo.");
//                         } else {
//                             promoUpdates = {
//                                 promoTier: normalizedPromoTier,
//                                 promoPriority: normalizedPromoTier === 'premium' ? 2 : 1,
//                                 promoDays: parsedPromoDays,
//                                 promoExpiresAt: new Date(
//                                     Date.now() + parsedPromoDays * 24 * 60 * 60 * 1000
//                                 ),
//                                 promoPaymentReference: verifiedPromoPayment.reference,
//                             };
//                         }
//                     }
//                 } else {
//                     // Allow routine edits when the job already has an active, unexpired promo of this tier
//                     const hasActiveMatchingPromo =
//                         job.promoTier === normalizedPromoTier &&
//                         job.promoExpiresAt &&
//                         new Date(job.promoExpiresAt) > new Date();

//                     if (!hasActiveMatchingPromo) {
//                         errors.push("Paystack payment is required to activate a promoted job listing.");
//                     }
//                 }
//             } else {
//                 promoUpdates = {
//                     promoTier: 'none',
//                     promoPriority: 0,
//                     promoDays: 0,
//                     promoExpiresAt: null,
//                     promoPaymentReference: null,
//                 };
//             }
//         }

//         if (errors.length > 0) {
//             return res.status(400).json({ success: false, errors });
//         }

//         // ========================================================
//         // 3. CLOUDINARY IMAGE ROTATION (If New Image Provided)
//         // ========================================================
//         let newImageUrl = null;

//         if (imageFile) {
//             try {
//                 const base64Image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
//                 const uploadResponse = await cloudinary.uploader.upload(base64Image, {
//                     folder: "social_media_posts",
//                     resource_type: "image",
//                     transformation: [
//                         { width: 800, height: 600, crop: "limit" },
//                         { quality: "auto" },
//                         { format: "auto" }
//                     ]
//                 });

//                 newImageUrl = uploadResponse.secure_url;

//                 if (job.jobImage) {
//                     const oldPublicId = getCloudinaryPublicId(job.jobImage);
//                     if (oldPublicId) {
//                         cloudinary.uploader.destroy(oldPublicId)
//                             .then(() => console.log(`Old image deleted from Cloudinary: ${oldPublicId}`))
//                             .catch(err => console.error("Cloudinary asset cleanup failed:", err));
//                     }
//                 }
//             } catch (uploadError) {
//                 console.error("Cloudinary asset rotation error:", uploadError);
//                 return res.status(500).json({ success: false, error: "Failed to upload new banner image." });
//             }
//         }

//         // ========================================================
//         // 4. BUILD UPDATES & SAVE
//         // ========================================================
//         const updates = {
//             ...(promoUpdates || {}),
//         };

//         if (companyName !== undefined) updates.companyName = companyName.trim();
//         if (title !== undefined) updates.title = title.trim();
//         if (description !== undefined) updates.description = description.trim();
//         if (phoneNumber !== undefined) updates.phoneNumber = phoneNumber;
//         if (emailForApplications !== undefined) updates.emailForApplications = emailForApplications.trim();
//         if (region !== undefined) updates.region = region;
//         if (district !== undefined) updates.district = district;
//         if (location !== undefined) updates.location = location;
//         if (applicationDeadline !== undefined) updates.applicationDeadline = deadlineDate;

//         if (category !== undefined) updates.category = String(category).trim().toLowerCase();
//         if (jobType !== undefined) updates.jobType = String(jobType).trim().toLowerCase();
//         if (workMode !== undefined) updates.workMode = String(workMode).trim().toLowerCase();

//         if (newImageUrl) updates.jobImage = newImageUrl;

//         // Secure sub-field paths
//         if (minSalary !== undefined) updates["salary.min"] = minSalary ? Number(minSalary) : null;
//         if (maxSalary !== undefined) updates["salary.max"] = maxSalary ? Number(maxSalary) : null;
//         if (currency !== undefined) updates["salary.currency"] = currency || "GHS";

//         const parseArrayField = (field) => {
//             if (Array.isArray(field)) return field;
//             if (typeof field === 'string' && field.trim()) {
//                 try {
//                     return JSON.parse(field);
//                 } catch {
//                     return [field];
//                 }
//             }
//             return field;
//         };

//         if (requirements !== undefined) updates.requirements = parseArrayField(requirements);
//         if (responsibilities !== undefined) updates.responsibilities = parseArrayField(responsibilities);
//         if (benefits !== undefined) updates.benefits = parseArrayField(benefits);

//         // Require admin re-approval whenever a job listing is edited
//         updates.moderationStatus = "pending";
//         updates.rejectionReason = "";
//         updates.reviewedAt = null;

//         const updatedJob = await Job.findByIdAndUpdate(
//             id,
//             { $set: updates },
//             { returnDocument: "after", runValidators: true }
//         );

//         // Mark Paystack payment reference as consumed after DB update succeeds
//         if (verifiedPromoPayment) {
//             verifiedPromoPayment.isConsumed = true;
//             verifiedPromoPayment.consumedListingId = updatedJob._id;
//             await verifiedPromoPayment.save();
//         }

//         return res.status(200).json({
//             success: true,
//             message: "Job details revised and submitted for admin review.",
//             job: updatedJob
//         });
//     } catch (error) {
//         next(error);
//     }
// };



// export const editJob = async (req, res, next) => {
//     try {
//         const userId = req.user._id;
//         const { id } = req.params;
//         const imageFile = req.file;

//         let job = await Job.findById(id);
//         if (!job) {
//             return res.status(404).json({ success: false, message: "Job listing not found" });
//         }

//         if (!job.employer.equals(userId)) {
//             return res.status(403).json({ success: false, message: "Unauthorized action. You do not own this listing" });
//         }

//         const errors = [];
//         const {
//             companyName, title, description, category, jobType, workMode,
//             minSalary, maxSalary, currency, phoneNumber, emailForApplications,
//             region, district, location, requirements, responsibilities, benefits, applicationDeadline
//         } = req.body;

//         // ========================================================
//         // 1. CONDITIONAL INPUT VALIDATION CHECKS (Before Uploading)
//         // ========================================================
//         if (companyName !== undefined && !companyName.trim()) errors.push("Company name cannot be empty.");
//         if (title !== undefined && !title.trim()) errors.push("Job title cannot be empty.");
//         if (description !== undefined && !description.trim()) errors.push("Job description cannot be empty.");

//         if (emailForApplications && !/^[^\s@]+@[^\s@]+\.[^\s@]+\$/.test(emailForApplications)) {
//             errors.push("Invalid application email format.");
//         }

//         const finalMin = minSalary !== undefined ? Number(minSalary) : job.salary?.min;
//         const finalMax = maxSalary !== undefined ? Number(maxSalary) : job.salary?.max;
//         if (finalMin && finalMax && finalMin > finalMax) {
//             errors.push("Minimum salary cannot be greater than maximum salary.");
//         }

//         let deadlineDate;
//         if (applicationDeadline) {
//             deadlineDate = new Date(applicationDeadline);
//             if (isNaN(deadlineDate.getTime())) {
//                 errors.push("Application deadline must be a valid date.");
//             } else if (deadlineDate < new Date()) {
//                 errors.push("Application deadline cannot be in the past.");
//             }
//         }

//         if (errors.length > 0) {
//             return res.status(400).json({ success: false, errors });
//         }

//         let newImageUrl = null;

//         if (imageFile) {
//             try {
//                 // Upload new image first to verify it works before touching the database
//                 const base64Image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
//                 const uploadResponse = await cloudinary.uploader.upload(base64Image, {
//                     folder: "social_media_posts",
//                     resource_type: "image",
//                     transformation: [
//                         { width: 800, height: 600, crop: "limit" },
//                         { quality: "auto" },
//                         { format: "auto" }
//                     ]
//                 });

//                 newImageUrl = uploadResponse.secure_url;

//                 // Secure Deletion of Old Image (Only if an old image existed)
//                 if (job.jobImage) {
//                     const oldPublicId = getCloudinaryPublicId(job.jobImage);
//                     if (oldPublicId) {
//                         cloudinary.uploader.destroy(oldPublicId)
//                             .then(result => console.log(`Old image deleted from Cloudinary: ${oldPublicId}`))
//                             .catch(err => console.error("Cloudinary asset cleanup failed:", err));
//                     }
//                 }
//             } catch (uploadError) {
//                 console.error("Cloudinary asset rotation error:", uploadError);
//                 return res.status(500).json({ success: false, error: "Failed to upload new banner image." });
//             }
//         }


//         const updates = {};

//         if (companyName !== undefined) updates.companyName = companyName.trim();
//         if (title !== undefined) updates.title = title.trim();
//         if (description !== undefined) updates.description = description.trim();
//         if (phoneNumber !== undefined) updates.phoneNumber = phoneNumber;
//         if (emailForApplications !== undefined) updates.emailForApplications = emailForApplications;
//         if (region !== undefined) updates.region = region;
//         if (district !== undefined) updates.district = district;
//         if (location !== undefined) updates.location = location;
//         if (applicationDeadline !== undefined) updates.applicationDeadline = deadlineDate;

//         if (category !== undefined) updates.category = String(category).trim().toLowerCase();
//         if (jobType !== undefined) updates.jobType = String(jobType).trim().toLowerCase();
//         if (workMode !== undefined) updates.workMode = String(workMode).trim().toLowerCase();


//         if (newImageUrl) updates.jobImage = newImageUrl;

//         // Secure sub-field paths
//         if (minSalary !== undefined) updates["salary.min"] = minSalary ? Number(minSalary) : null;
//         if (maxSalary !== undefined) updates["salary.max"] = maxSalary ? Number(maxSalary) : null;
//         if (currency !== undefined) updates["salary.currency"] = currency || "GHS";

//         const parseArrayField = (field) => {
//             if (Array.isArray(field)) return field;
//             if (typeof field === 'string' && field.trim()) {
//                 try { return JSON.parse(field); } catch { return [field]; }
//             }
//             return field;
//         };

//         if (requirements !== undefined) updates.requirements = parseArrayField(requirements);
//         if (responsibilities !== undefined) updates.responsibilities = parseArrayField(responsibilities);
//         if (benefits !== undefined) updates.benefits = parseArrayField(benefits);

//         // Require admin re-approval whenever a job listing is edited
//         updates.moderationStatus = "pending";
//         updates.rejectionReason = "";
//         updates.reviewedAt = null;

//         const updatedJob = await Job.findByIdAndUpdate(
//             id,
//             { $set: updates },
//             { returnDocument: "after", runValidators: true }
//         );

//         return res.status(200).json({
//             success: true,
//             message: "Job details revised and submitted for admin review.",
//             job: updatedJob
//         });
//     } catch (error) {
//         next(error);
//     }
// };

export const editJob = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const { id } = req.params;
        const imageFile = req.file;

        const job = await Job.findById(id);
        if (!job) {
            return res.status(404).json({ success: false, message: "Job listing not found" });
        }

        if (!job.employer.equals(userId) && req.user?.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Unauthorized action. You do not own this listing"
            });
        }

        const errors = [];
        const {
            companyName,
            title,
            description,
            category,
            jobType,
            workMode,
            minSalary,
            maxSalary,
            currency,
            phoneNumber,
            emailForApplications,
            region,
            district,
            location,
            requirements,
            responsibilities,
            benefits,
            applicationDeadline,
            promoTier,
            promoDays,
            promoPaymentReference
        } = req.body;

        // ========================================================
        // 1. CONDITIONAL INPUT VALIDATION CHECKS (Before Uploading)
        // ========================================================
        if (companyName !== undefined && !companyName.trim()) errors.push("Company name cannot be empty.");
        if (title !== undefined && !title.trim()) errors.push("Job title cannot be empty.");
        if (description !== undefined && !description.trim()) errors.push("Job description cannot be empty.");

        if (emailForApplications && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailForApplications.trim())) {
            errors.push("Invalid application email format.");
        }

        const finalMin = minSalary !== undefined ? Number(minSalary) : job.salary?.min;
        const finalMax = maxSalary !== undefined ? Number(maxSalary) : job.salary?.max;
        if (finalMin && finalMax && finalMin > finalMax) {
            errors.push("Minimum salary cannot be greater than maximum salary.");
        }

        let deadlineDate;
        if (applicationDeadline) {
            deadlineDate = new Date(applicationDeadline);
            if (isNaN(deadlineDate.getTime())) {
                errors.push("Application deadline must be a valid date.");
            } else if (deadlineDate < new Date()) {
                errors.push("Application deadline cannot be in the past.");
            }
        }

        // ========================================================
        // 2. PAYSTACK PROMO VALIDATION (New Purchase vs Active Promo)
        // ========================================================
        let verifiedPromoPayment = null;
        let promoUpdates = null;
        let shouldCheckTierLimit = false;
        let targetLimitTier = "none";
        let targetLimitDays = 0;

        if (promoTier !== undefined) {
            const normalizedPromoTier =
                promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';
            const parsedPromoDays = Number(promoDays || 0);

            if (normalizedPromoTier !== 'none') {
                if (!['regular', 'premium'].includes(normalizedPromoTier)) {
                    errors.push("Invalid promo tier selected.");
                } else if (promoPaymentReference) {
                    if (!PROMO_DAY_OPTIONS.includes(parsedPromoDays)) {
                        errors.push("Promo duration must be one of the valid packages (minimum 7 days).");
                    } else if (errors.length === 0) {
                        verifiedPromoPayment = await PromoPayment.findOne({
                            reference: String(promoPaymentReference).trim(),
                            user: userId,
                            listingType: 'job',
                            promoTier: normalizedPromoTier,
                            promoDays: parsedPromoDays,
                            status: 'success',
                            isConsumed: false,
                        });

                        if (!verifiedPromoPayment) {
                            errors.push("Valid, unused Paystack payment is required to upgrade or extend promo.");
                        } else {
                            shouldCheckTierLimit = true;
                            targetLimitTier = normalizedPromoTier;
                            targetLimitDays = parsedPromoDays;

                            promoUpdates = {
                                promoTier: normalizedPromoTier,
                                promoPriority: normalizedPromoTier === 'premium' ? 2 : 1,
                                promoDays: parsedPromoDays,
                                promoExpiresAt: new Date(
                                    Date.now() + parsedPromoDays * 24 * 60 * 60 * 1000
                                ),
                                promoPaymentReference: verifiedPromoPayment.reference,
                            };
                        }
                    }
                } else {
                    // Allow routine edits when the job already has an active, unexpired promo of this tier
                    const hasActiveMatchingPromo =
                        job.promoTier === normalizedPromoTier &&
                        job.promoExpiresAt &&
                        new Date(job.promoExpiresAt) > new Date();

                    if (!hasActiveMatchingPromo && req.user?.role !== "admin") {
                        errors.push("Paystack payment is required to activate a promoted job listing.");
                    }
                }
            } else {
                shouldCheckTierLimit = true;
                targetLimitTier = 'none';
                targetLimitDays = 0;

                promoUpdates = {
                    promoTier: 'none',
                    promoPriority: 0,
                    promoDays: 0,
                    promoExpiresAt: null,
                    promoPaymentReference: null,
                };
            }
        }

        if (errors.length > 0) {
            return res.status(400).json({ success: false, errors });
        }

        // Enforce Free / Regular / Premium job limit (excluding this job) before touching Cloudinary
        if (shouldCheckTierLimit) {
            await assertUserWithinListingLimit({
                userId: job.employer,
                userRole: req.user?.role,
                listingType: 'job',
                promoTier: targetLimitTier,
                promoDays: targetLimitDays,
                excludeListingId: job._id,
            });
        }

        // ========================================================
        // 3. CLOUDINARY IMAGE ROTATION (If New Image Provided)
        // ========================================================
        let newImageUrl = null;

        if (imageFile) {
            try {
                const base64Image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
                const uploadResponse = await cloudinary.uploader.upload(base64Image, {
                    folder: "job_banners",
                    resource_type: "image",
                    transformation: [
                        { width: 800, height: 600, crop: "limit" },
                        { quality: "auto" },
                        { format: "auto" }
                    ]
                });

                newImageUrl = uploadResponse.secure_url;

                if (job.jobImage) {
                    const oldPublicId = getCloudinaryPublicId(job.jobImage);
                    if (oldPublicId) {
                        cloudinary.uploader.destroy(oldPublicId)
                            .then(() => console.log(`Old image deleted from Cloudinary: ${oldPublicId}`))
                            .catch(err => console.error("Cloudinary asset cleanup failed:", err));
                    }
                }
            } catch (uploadError) {
                console.error("Cloudinary asset rotation error:", uploadError);
                return res.status(500).json({ success: false, error: "Failed to upload new banner image." });
            }
        }

        // ========================================================
        // 4. BUILD UPDATES & SAVE
        // ========================================================
        const updates = {
            ...(promoUpdates || {}),
        };

        if (companyName !== undefined) updates.companyName = companyName.trim();
        if (title !== undefined) updates.title = title.trim();
        if (description !== undefined) updates.description = description.trim();
        if (phoneNumber !== undefined) updates.phoneNumber = phoneNumber;
        if (emailForApplications !== undefined) updates.emailForApplications = emailForApplications.trim();
        if (region !== undefined) updates.region = region;
        if (district !== undefined) updates.district = district;
        if (location !== undefined) updates.location = location;
        if (applicationDeadline !== undefined) updates.applicationDeadline = deadlineDate;

        if (category !== undefined) updates.category = String(category).trim().toLowerCase();
        if (jobType !== undefined) updates.jobType = String(jobType).trim().toLowerCase();
        if (workMode !== undefined) updates.workMode = String(workMode).trim().toLowerCase();

        if (newImageUrl) updates.jobImage = newImageUrl;

        // Secure sub-field paths
        if (minSalary !== undefined) updates["salary.min"] = minSalary ? Number(minSalary) : null;
        if (maxSalary !== undefined) updates["salary.max"] = maxSalary ? Number(maxSalary) : null;
        if (currency !== undefined) updates["salary.currency"] = currency || "GHS";

              const parseArrayField = (field) => {
            if (Array.isArray(field)) return field;
            if (typeof field === 'string' && field.trim()) {
                try {
                    return JSON.parse(field);
                } catch {
                    return [field];
                }
            }
            return field;
        };

        if (requirements !== undefined) updates.requirements = parseArrayField(requirements);
        if (responsibilities !== undefined) updates.responsibilities = parseArrayField(responsibilities);
        if (benefits !== undefined) updates.benefits = parseArrayField(benefits);

        // Require admin re-approval whenever a job listing is edited
        if (req.user?.role !== "admin") {
            updates.moderationStatus = "pending";
            updates.rejectionReason = "";
            updates.reviewedAt = null;
        }

        const updatedJob = await Job.findByIdAndUpdate(
            id,
            { $set: updates },
            { returnDocument: "after", runValidators: true }
        );

        // Mark Paystack payment reference as consumed after DB update succeeds
        if (verifiedPromoPayment) {
            verifiedPromoPayment.isConsumed = true;
            verifiedPromoPayment.consumedListingId = updatedJob._id;
            verifiedPromoPayment.consumedListingModel = "Job";
            await verifiedPromoPayment.save();
        }

        return res.status(200).json({
            success: true,
            message: "Job details revised and submitted for admin review.",
            job: updatedJob
        });
    } catch (error) {
        if (error.statusCode === 400 || error.statusCode === 403) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                errors: [error.message],
                ...(error.code && { code: error.code }),
                ...(error.meta && { meta: error.meta }),
            });
        }
        next(error);
    }
};


export const deleteJob = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const job = await Job.findById(id);

        if (!job) {
            return res.status(404).json({ success: false, message: "Target listing was not located" });
        }

        if (!job.employer.equals(userId)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Cannot delete another operator's items"
            });
        }


        if (job.jobImage) {
            const publicId = getCloudinaryPublicId(job.jobImage);
            if (publicId) {

                cloudinary.uploader.destroy(publicId)
                    .then(result => console.log(`Deleted orphaned job image from Cloudinary: ${publicId}`))
                    .catch(err => console.error("Failed to clear cloud asset on job deletion:", err));
            }
        }

        await Application.deleteMany({ job: id });
        await job.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Job listing permanently withdrawn from public indexes"
        });
    } catch (error) {
        next(error);
    }
};


export const toggleJobStatus = async (req, res, next) => {
    try {
        const { id } = req.params;

        const userId = req.user?._id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid Job ID parameters format layout structure."
            });
            return;
        }

        const job = await Job.findById(id);

        if (!job) {
            res.status(404).json({
                success: false,
                message: "Requested job posting workspace could not be found."
            });
            return;
        }


        if (!job.employer.equals(userId)) {
            res.status(403).json({
                success: false,
                message: "Action Denied. You do not have permission to modify this listing."
            });
            return;
        }


        job.isOpen = !job.isOpen;
        await job.save();


        res.status(200).json({
            success: true,
            message: `Job position successfully ${job.isOpen ? 're-opened for applications' : 'closed to new candidates'}.`,
            job
        });

    } catch (error) {
        console.error("Error inside toggleJobStatus controller pipeline execution:", error);
        next(error)
    }
};




