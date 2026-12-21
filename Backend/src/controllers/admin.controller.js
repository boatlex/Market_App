import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { Product } from "../models/product.model.js";
import { Report } from "../models/report.model.js";
import Comment from "../models/comment.model.js";
import cloudinary from "../config/cloudinary.js";
import { ServiceProvider } from "../models/serviceprovider.model.js";
import { ServiceProviderReview } from "../models/serviceProviderReview.model.js";
import { Job } from "../models/job.model.js";
import { JobSeekerProfile } from "../models/jobseekersprofile.model.js";
import { Feedback } from "../models/feedback.model.js";

// Returns an array of ObjectIds for all currently suspended users
export const getSuspendedUserIds = async () => {
    return User.distinct("_id", { isSuspended: true });
};
const deleteCloudinaryAssets = async (urls = []) => {
    const validUrls = urls.filter((url) => typeof url === "string" && url.includes("/upload/"));
    if (validUrls.length === 0) return;

    const deletePromises = validUrls.map((fileUrl) => {
        const parts = fileUrl.split("/upload/");
        if (parts.length <= 1) return null;

        const pathAfterUpload = parts[1].replace(/^v\d+\//, "");
        const lastDotIndex = pathAfterUpload.lastIndexOf(".");
        const publicId =
            lastDotIndex !== -1
                ? pathAfterUpload.substring(0, lastDotIndex)
                : pathAfterUpload;

        // Resumes/PDFs uploaded as raw assets require resource_type: "raw"
        const isRawFile = fileUrl.includes("/raw/upload/");
        if (isRawFile) {
            return cloudinary.uploader.destroy(pathAfterUpload, { resource_type: "raw" });
        }

        return cloudinary.uploader.destroy(publicId);
    });

    await Promise.allSettled(deletePromises.filter(Boolean));
};

const buildPagination = (totalItems, page, limit) => {
    const totalPages = Math.ceil(totalItems / limit);
    return {
        totalItems,
        currentPage: page,
        totalPages,
        limit,
        hasNextPage: page < totalPages,
    };
};

// ==========================================
// 1. DASHBOARD & REGIONAL STATS
// ==========================================

export const getDashboardStats = async (req, res, next) => {
    try {
        const [
            totalUsers,
            totalProducts,
            totalServiceProviders,
            totalJobs,
            totalJobSeekers,
            totalReports,
            reportStatusCounts,
            pendingFeedback,
            pendingProducts,
            pendingProviders,
            pendingJobs,
            pendingSeekJobs,
        ] = await Promise.all([
            User.countDocuments({ role: { $ne: "admin" } }),
            Product.countDocuments(),
            ServiceProvider.countDocuments(),
            Job.countDocuments(),
            JobSeekerProfile.countDocuments(),
            Report.countDocuments(),
            Report.aggregate([
                { $group: { _id: "$status", count: { $sum: 1 } } },
            ]),
            Feedback.countDocuments({ status: "new" }),
            Product.countDocuments({ moderationStatus: "pending" }),
            ServiceProvider.countDocuments({ moderationStatus: "pending" }),
            Job.countDocuments({ moderationStatus: "pending" }),
            JobSeekerProfile.countDocuments({ moderationStatus: "pending" }),
        ]);

        const reportBreakdown = {
            pending: 0,
            under_review: 0,
            resolved: 0,
            dismissed: 0,
        };

        reportStatusCounts.forEach((item) => {
            if (item._id in reportBreakdown) {
                reportBreakdown[item._id] = item.count;
            }
        });

        return res.status(200).json({
            success: true,
            stats: {
                totalUsers,
                totalProducts,
                totalProviders: totalServiceProviders,
                totalServiceProviders,
                totalJobs,
                totalJobSeekers,
                totalReports,
                pendingReports: reportBreakdown.pending,
                reportBreakdown,
                pendingFeedback,
                pendingListings:
                    pendingProducts + pendingProviders + pendingJobs + pendingSeekJobs,
            },
        });
    } catch (error) {
        console.error("Error Fetching Dashboard Stats:", error);
        next(error);
    }
};


// Helper to safely extract location/community from common schema fields (location, town, community, address)
const buildLocationGroupStage = (subcategoryExpr, extraFields = {}) => ({
    $group: {
        _id: {
            region: {
                $cond: [
                    { $eq: [{ $trim: { input: { $ifNull: ["$region", ""] } } }, ""] },
                    "Unspecified",
                    { $trim: { input: "$region" } },
                ],
            },
            district: {
                $cond: [
                    { $eq: [{ $trim: { input: { $ifNull: ["$district", ""] } } }, ""] },
                    "Unspecified",
                    { $trim: { input: "$district" } },
                ],
            },
            location: {
                $cond: [
                    { $eq: [{ $trim: { input: { $ifNull: ["$location", ""] } } }, ""] },
                    "Unspecified",
                    { $trim: { input: "$location" } },
                ],
            },
            subcategory: {
                $let: {
                    vars: {
                        rawSub: { $trim: { input: { $ifNull: [subcategoryExpr, ""] } } },
                    },
                    in: {
                        $cond: [{ $eq: ["$$rawSub", ""] }, "General", "$$rawSub"],
                    },
                },
            },
        },
        count: { $sum: 1 },
        ...extraFields,
    },
});

export const getRegionalStats = async (req, res, next) => {
    try {

        const [productAgg, providerAgg, jobAgg, seekerAgg] = await Promise.all([
            // 1. Products -> uses `productType` (+ `subSubCategory` when present), `isAvailable` & `name`
            Product.aggregate([
                { $match: { region: { $exists: true, $ne: "" } } },
                buildLocationGroupStage(
                    {
                        $cond: [
                            {
                                $gt: [
                                    { $strLenCP: { $trim: { input: { $ifNull: ["$subSubCategory", ""] } } } },
                                    0,
                                ],
                            },
                            {
                                $concat: [
                                    { $ifNull: ["$productType", "$category"] },
                                    " • ",
                                    { $trim: { input: "$subSubCategory" } },
                                ],
                            },
                            { $ifNull: ["$productType", "$category"] },
                        ],
                    },
                    {
                        availableCount: {
                            $sum: { $cond: [{ $eq: ["$isAvailable", true] }, 1, 0] },
                        },
                        sampleNames: { $push: "$name" },
                    }
                ),
            ]),

            // 2. Service Providers -> uses `serviceType` (falls back to `category`), `availabilityStatus` & `businessName`
            ServiceProvider.aggregate([
                { $match: { region: { $exists: true, $ne: "" } } },
                buildLocationGroupStage(
                    { $ifNull: ["$serviceType", "$category"] },
                    {
                        availableCount: {
                            $sum: {
                                $cond: [{ $eq: ["$availabilityStatus", "Available"] }, 1, 0],
                            },
                        },
                        sampleNames: { $push: "$businessName" },
                    }
                ),
            ]),

            // 3. Jobs -> uses `category`, `isOpen` & `title`
            Job.aggregate([
                { $match: { region: { $exists: true, $ne: "" } } },
                buildLocationGroupStage("$category", {
                    openCount: {
                        $sum: { $cond: [{ $eq: ["$isOpen", true] }, 1, 0] },
                    },
                    sampleNames: { $push: "$title" },
                }),
            ]),

            // 4. Job Seekers -> uses `category` (falls back to `professionalHeadline`), `isSearchingForJob` & `professionalHeadline`
            JobSeekerProfile.aggregate([
                { $match: { region: { $exists: true, $ne: "" } } },
                buildLocationGroupStage(
                    { $ifNull: ["$category", { $ifNull: ["$professionalHeadline", "Job Seeker"] }] },
                    {
                        activeCount: {
                            $sum: { $cond: [{ $eq: ["$isSearchingForJob", true] }, 1, 0] },
                        },
                        sampleNames: { $push: "$professionalHeadline" },
                    }
                ),
            ]),
        ]);

        const regionMap = new Map();

        const createMetrics = () => ({
            total: 0,
            products: 0,
            availableProducts: 0,
            services: 0,
            availableServices: 0,
            jobs: 0,
            openJobs: 0,
            jobSeekers: 0,
            activeJobSeekers: 0,
        });

        const getOrCreateNodes = (regionName, districtName, locationName) => {
            if (!regionMap.has(regionName)) {
                regionMap.set(regionName, {
                    region: regionName,
                    ...createMetrics(),
                    _nameCounts: {
                        products: new Map(),
                        services: new Map(),
                        jobs: new Map(),
                        jobSeekers: new Map(),
                    },
                    _districtsMap: new Map(),
                });
            }
            const regNode = regionMap.get(regionName);

            if (!regNode._districtsMap.has(districtName)) {
                regNode._districtsMap.set(districtName, {
                    district: districtName,
                    ...createMetrics(),
                    _locationsMap: new Map(),
                });
            }
            const distNode = regNode._districtsMap.get(districtName);

            if (!distNode._locationsMap.has(locationName)) {
                distNode._locationsMap.set(locationName, {
                    location: locationName,
                    ...createMetrics(),
                    _subcategoriesMap: new Map(),
                });
            }
            const locNode = distNode._locationsMap.get(locationName);

            return { regNode, distNode, locNode };
        };

        const applyCounts = (rows, totalKey, activeKey, sourceActiveField, typeLabel) => {
            for (const row of rows) {
                const { region, district, location, subcategory } = row._id;
                const count = Number(row.count || 0);
                const activeCount = Number(row[sourceActiveField] ?? count);

                const { regNode, distNode, locNode } = getOrCreateNodes(
                    region,
                    district,
                    location
                );

                for (const target of [regNode, distNode, locNode]) {
                    target[totalKey] += count;
                    target[activeKey] += activeCount;
                    target.total += count;
                }

                // Collect top specific item names per region for MetricBadge
                if (Array.isArray(row.sampleNames) && regNode._nameCounts[totalKey]) {
                    const nameMap = regNode._nameCounts[totalKey];
                    for (const rawName of row.sampleNames) {
                        const cleanName = String(rawName || "").trim();
                        if (!cleanName) continue;
                        nameMap.set(cleanName, (nameMap.get(cleanName) || 0) + 1);
                    }
                }

                const subName = subcategory || "General";
                const subKey = `${typeLabel}:${subName.toLowerCase()}`;
                if (!locNode._subcategoriesMap.has(subKey)) {
                    locNode._subcategoriesMap.set(subKey, {
                        name: subName,
                        type: typeLabel, // 'product' | 'service' | 'job' | 'seekJob'
                        total: 0,
                        activeCount: 0,
                        _itemCounts: new Map(),
                    });
                }
                const subEntry = locNode._subcategoriesMap.get(subKey);
                subEntry.total += count;
                subEntry.activeCount += activeCount;

                // Collect specific product/service/job/seeker names per community subcategory
                if (Array.isArray(row.sampleNames)) {
                    for (const rawName of row.sampleNames) {
                        const cleanName = String(rawName || "").trim();
                        if (!cleanName) continue;
                        subEntry._itemCounts.set(
                            cleanName,
                            (subEntry._itemCounts.get(cleanName) || 0) + 1
                        );
                    }
                }
            }
        };

        applyCounts(productAgg, "products", "availableProducts", "availableCount", "product");
        applyCounts(providerAgg, "services", "availableServices", "availableCount", "service");
        applyCounts(jobAgg, "jobs", "openJobs", "openCount", "job");
        applyCounts(seekerAgg, "jobSeekers", "activeJobSeekers", "activeCount", "seekJob");

        const getTopItems = (map, limit = 3) =>
            Array.from(map.entries())
                .sort((a, b) => b[1] - a[1])
                .slice(0, limit)
                .map(([name, count]) => ({ name, count }));

        let totalDistricts = 0;
        let totalLocations = 0;

        const regions = Array.from(regionMap.values())
            .map(({ _districtsMap, _nameCounts, ...reg }) => {
                const districts = Array.from(_districtsMap.values())
                    .map(({ _locationsMap, ...dist }) => {
                        const locations = Array.from(_locationsMap.values())
                            .map(({ _subcategoriesMap, ...loc }) => ({
                                ...loc,
                                subcategories: Array.from(_subcategoriesMap.values())
                                    .map(({ _itemCounts, ...sub }) => ({
                                        ...sub,
                                        items: getTopItems(_itemCounts, 10),
                                    }))
                                    .sort((a, b) => b.total - a.total),
                            }))
                            .sort((a, b) => b.total - a.total);

                        totalLocations += locations.filter(
                            (l) => l.location !== "Unspecified"
                        ).length;

                        return {
                            ...dist,
                            locations,
                        };
                    })
                    .sort((a, b) => b.total - a.total);

                totalDistricts += districts.filter(
                    (d) => d.district !== "Unspecified"
                ).length;

                return {
                    ...reg,
                    topProducts: getTopItems(_nameCounts.products),
                    topServices: getTopItems(_nameCounts.services),
                    topJobs: getTopItems(_nameCounts.jobs),
                    topSeekers: getTopItems(_nameCounts.jobSeekers),
                    districts,
                };
            })
            .sort((a, b) => b.total - a.total);

        const summary = regions.reduce(
            (acc, r) => {
                acc.totalRegions += 1;
                acc.products += r.products;
                acc.availableProducts += r.availableProducts;
                acc.services += r.services;
                acc.availableServices += r.availableServices;
                acc.jobs += r.jobs;
                acc.openJobs += r.openJobs;
                acc.jobSeekers += r.jobSeekers;
                acc.activeJobSeekers += r.activeJobSeekers;
                acc.total += r.total;
                return acc;
            },
            {
                totalRegions: 0,
                totalDistricts,
                totalLocations,
                total: 0,
                products: 0,
                availableProducts: 0,
                services: 0,
                availableServices: 0,
                jobs: 0,
                openJobs: 0,
                jobSeekers: 0,
                activeJobSeekers: 0,
            }
        );

        return res.status(200).json({
            success: true,
            summary,
            regions,
        });
    } catch (error) {
        console.error("Error Fetching Regional Stats:", error);
        next(error);
    }

};


// export const getRegionalStats = async (req, res, next) => {
//     try {
//         const [usersByRegion, productsByRegion, providersByRegion, jobsByRegion] = await Promise.all([
//             User.aggregate([
//                 { $match: { role: { $ne: "admin" }, region: { $exists: true, $ne: "" } } },
//                 { $group: { _id: "$region", count: { $sum: 1 } } },
//                 { $sort: { count: -1 } },
//             ]),
//             Product.aggregate([
//                 { $match: { region: { $exists: true, $ne: "" } } },
//                 { $group: { _id: "$region", count: { $sum: 1 } } },
//                 { $sort: { count: -1 } },
//             ]),
//             ServiceProvider.aggregate([
//                 { $match: { region: { $exists: true, $ne: "" } } },
//                 { $group: { _id: "$region", count: { $sum: 1 } } },
//                 { $sort: { count: -1 } },
//             ]),
//             Job.aggregate([
//                 { $match: { region: { $exists: true, $ne: "" } } },
//                 { $group: { _id: "$region", count: { $sum: 1 } } },
//                 { $sort: { count: -1 } },
//             ]),
//         ]);

//         return res.status(200).json({
//             success: true,
//             regionalStats: {
//                 usersByRegion,
//                 productsByRegion,
//                 providersByRegion,
//                 jobsByRegion,
//             },
//         });
//     } catch (error) {
//         console.error("Error Fetching Regional Stats:", error);
//         next(error);
//     }
// };

// ==========================================
// 2. PRE-PUBLISH LISTING REVIEW (4 MODELS)
// ==========================================

const LISTING_MODELS = {
    product: {
        model: Product,
        populateField: "seller",
        populateSelect: "firstName lastName email",
    },
    provider: {
        model: ServiceProvider,
        populateField: "user",
        populateSelect: "firstName lastName email",
    },
    job: {
        model: Job,
        populateField: "employer",
        populateSelect: "firstName lastName email",
    },
    seek_job: {
        model: JobSeekerProfile,
        populateField: "user",
        populateSelect: "firstName lastName email",
    },
};

export const getListingsForReview = async (req, res, next) => {
    try {
        const type = req.query.type || "product";
        const status = req.query.status || "pending";
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, parseInt(req.query.limit) || 10);
        const skip = (page - 1) * limit;

        const config = LISTING_MODELS[type];
        if (!config) {
            return res.status(400).json({ success: false, message: "Invalid listing type." });
        }

        const query = {};
        if (status !== "all") {
            query.moderationStatus = status;
        }

        const [listings, totalItems] = await Promise.all([
            config.model
                .find(query)
                .populate(config.populateField, config.populateSelect)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            config.model.countDocuments(query),
        ]);

        return res.status(200).json({
            success: true,
            listings,
            pagination: buildPagination(totalItems, page, limit),
        });
    } catch (error) {
        console.error("Error Fetching Listings For Review:", error);
        next(error);
    }
};

export const reviewListing = async (req, res, next) => {
    try {
        const { type, id } = req.params;
        const { action, rejectionReason } = req.body;

        const config = LISTING_MODELS[type];
        if (!config) {
            return res.status(400).json({ success: false, message: "Invalid listing type." });
        }

        if (!["approved", "rejected"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Action must be 'approved' or 'rejected'.",
            });
        }

        const updatedListing = await config.model
            .findByIdAndUpdate(
                id,
                {
                    moderationStatus: action,
                    rejectionReason:
                        action === "rejected"
                            ? rejectionReason?.trim() || "Violates marketplace content guidelines."
                            : "",
                    reviewedAt: new Date(),
                },
                { returnDocument: "after" }
            )
            .populate(config.populateField, config.populateSelect);

        if (!updatedListing) {
            return res.status(404).json({ success: false, message: "Listing not found." });
        }

        return res.status(200).json({
            success: true,
            message: `Listing ${action} successfully.`,
            listing: updatedListing,
        });
    } catch (error) {
        console.error("Error Reviewing Listing:", error);
        next(error);
    }
};

// ==========================================
// 3. USERS MANAGEMENT
// ==========================================


export const getAllUsers = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, parseInt(req.query.limit) || 10);
        const search = req.query.search?.trim() || "";
        const skip = (page - 1) * limit;

        const query = { role: { $ne: "admin" } };

        if (search) {
            query.$or = [
                { firstName: { $regex: search, $options: "i" } },
                { lastName: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
            ];
        }

        const [users, totalUsers] = await Promise.all([
            User.find(query)
                .select("-password -otp -otp_expiry_time -resetPasswordToken -resetPasswordExpires")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            User.countDocuments(query),
        ]);

        return res.status(200).json({
            success: true,
            users,
            pagination: buildPagination(totalUsers, page, limit),
        });
    } catch (error) {
        console.error("Error Fetching Users:", error);
        next(error);
    }
};

export const toggleUserVerification = async (req, res, next) => {
    try {
        const { id } = req.params;
        const existing = await User.findById(id).select("verified");

        if (!existing) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        const updatedUser = await User.findByIdAndUpdate(
            id,
            { $set: { verified: !existing.verified } },
            { new: true }
        ).select("-password -otp -otp_expiry_time -resetPasswordToken -resetPasswordExpires");

        return res.status(200).json({
            success: true,
            message: `User ${updatedUser.verified ? "verified" : "unverified"} successfully.`,
            user: updatedUser,
        });
    } catch (error) {
        console.error("Toggle User Verification Error:", error);
        next(error);
    }
};


export const adminDeleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        if (user.role === "admin") {
            return res.status(403).json({ success: false, message: "Cannot delete an admin account." });
        }

        const [userProducts, provider, jobSeeker, userJobs] = await Promise.all([
            Product.find({ seller: id }).lean(),
            ServiceProvider.findOne({ user: id }).lean(),
            JobSeekerProfile.findOne({ user: id }).lean(),
            Job.find({ employer: id }).lean(),
        ]);

        const assetsToDelete = [
            user.profilePicture,
            user.avatar,
            ...userProducts.flatMap((p) => p.images || []),
            ...(provider?.portfolioImages || []),
            ...(jobSeeker ? [jobSeeker.resumeUrl, jobSeeker.profilePicture] : []),
            ...userJobs.map((j) => j.jobImage),
        ].filter(Boolean);

        if (assetsToDelete.length > 0) {
            await deleteCloudinaryAssets(assetsToDelete);
        }

        const productIds = userProducts.map((p) => p._id);

        await Promise.all([
            Product.deleteMany({ seller: id }),
            Comment.deleteMany({ $or: [{ user: id }, { product: { $in: productIds } }] }),
            ...(provider
                ? [
                    ServiceProviderReview.deleteMany({
                        $or: [{ provider: provider._id }, { user: id }],
                    }),
                    ServiceProvider.findByIdAndDelete(provider._id),
                ]
                : [ServiceProviderReview.deleteMany({ user: id })]),
            Job.deleteMany({ employer: id }),
            JobSeekerProfile.deleteMany({ user: id }),
            Report.deleteMany({ reporter: id }),
            Feedback.deleteMany({ user: id }),
            User.findByIdAndDelete(id),
        ]);

        return res.status(200).json({
            success: true,
            message: "Administrative Action: User and all associated data removed successfully.",
        });
    } catch (error) {
        console.error("Admin Delete User Error:", error);
        next(error);
    }
};


// Products Management
export const getAllProducts = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, parseInt(req.query.limit) || 10);
        const search = req.query.search?.trim() || "";
        const skip = (page - 1) * limit;

        // Only show published (approved) products in the main Products tab;
        // pending/rejected products live in the Review Listings queue.
        const query = { moderationStatus: "approved" };

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: "i" } },
                { category: { $regex: search, $options: "i" } },
                { productType: { $regex: search, $options: "i" } },
            ];
        }

        const [products, totalProducts] = await Promise.all([
            Product.find(query)
                .populate("seller", "firstName lastName email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Product.countDocuments(query),
        ]);

        const totalPages = Math.ceil(totalProducts / limit);

        return res.status(200).json({
            success: true,
            products,
            pagination: {
                totalItems: totalProducts,
                currentPage: page,
                totalPages,
                limit,
                hasNextPage: page < totalPages,
            },
        });
    } catch (error) {
        console.error("Error Fetching Products:", error);
        next(error);
    }
};

export const adminDeleteProduct = async (req, res, next) => {
    try {
        const { id } = req.params;

        const product = await Product.findById(id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product Not Found" });
        }

        // 1. Remove all product images from Cloudinary
        if (product.images && product.images.length > 0) {
            await deleteCloudinaryAssets(product.images);
        }

        // 2. Remove all comments and reports associated with this product
        await Promise.all([
            Comment.deleteMany({
                $or: [
                    { product: id },
                    ...(product.comments?.length ? [{ _id: { $in: product.comments } }] : []),
                ],
            }),
            Report.deleteMany({ targetId: id, targetType: "product" }),
        ]);

        // 3. Delete the product document
        await Product.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: "Administrative Action: Product removed successfully.",
        });
    } catch (error) {
        console.error("Admin Delete Product Error:", error);
        next(error);
    }
};




// ==========================================
// SERVICE PROVIDERS & REVIEWS
// ==========================================
export const getAllServiceProviders = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, parseInt(req.query.limit) || 10);
        const search = req.query.search?.trim() || "";
        const verified = req.query.verified;
        const skip = (page - 1) * limit;

        // Only show published (approved) providers in the main Providers tab
        const query = { moderationStatus: "approved" };

        if (verified === "true") query.isVerifiedProvider = true;
        if (verified === "false") query.isVerifiedProvider = false;

        if (search) {
            query.$or = [
                { businessName: { $regex: search, $options: "i" } },
                { category: { $regex: search, $options: "i" } },
                { serviceType: { $regex: search, $options: "i" } },
            ];
        }

        const [providers, totalProviders] = await Promise.all([
            ServiceProvider.find(query)
                .populate("user", "firstName lastName email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            ServiceProvider.countDocuments(query),
        ]);

        const totalPages = Math.ceil(totalProviders / limit);

        return res.status(200).json({
            success: true,
            providers,
            pagination: {
                totalItems: totalProviders,
                currentPage: page,
                totalPages,
                limit,
                hasNextPage: page < totalPages,
            },
        });
    } catch (error) {
        console.error("Error Fetching Service Providers:", error);
        next(error);
    }
};
export const toggleProviderVerification = async (req, res, next) => {
    try {
        const { id } = req.params;
        const provider = await ServiceProvider.findById(id).populate(
            "user",
            "firstName lastName email"
        );

        if (!provider) {
            return res.status(404).json({ success: false, message: "Service provider not found." });
        }

        provider.isVerifiedProvider = !provider.isVerifiedProvider;
        await provider.save();

        return res.status(200).json({
            success: true,
            message: `Provider ${provider.isVerifiedProvider ? "verified" : "unverified"} successfully.`,
            provider,
        });
    } catch (error) {
        console.error("Toggle Provider Verification Error:", error);
        next(error);
    }
};

export const adminDeleteServiceProvider = async (req, res, next) => {
    try {
        const { id } = req.params;
        const provider = await ServiceProvider.findById(id);

        if (!provider) {
            return res.status(404).json({ success: false, message: "Service provider not found." });
        }

        if (provider.portfolioImages?.length > 0) {
            await deleteCloudinaryAssets(provider.portfolioImages);
        }

        await ServiceProviderReview.deleteMany({ provider: id });
        await ServiceProvider.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: "Administrative Action: Service provider removed successfully.",
        });
    } catch (error) {
        console.error("Admin Delete Service Provider Error:", error);
        next(error);
    }
};

export const adminDeleteProviderReview = async (req, res, next) => {
    try {
        const { id } = req.params;

        const review = await ServiceProviderReview.findById(id);
        if (!review) {
            return res.status(404).json({ success: false, message: "Review not found." });
        }

        const providerId = review.provider;
        await ServiceProviderReview.findByIdAndDelete(id);

        const stats = await ServiceProviderReview.aggregate([
            { $match: { provider: new mongoose.Types.ObjectId(providerId) } },
            {
                $group: {
                    _id: "$provider",
                    totalReviews: { $sum: 1 },
                    avgRating: { $avg: "$rating" },
                },
            },
        ]);

        await ServiceProvider.findByIdAndUpdate(providerId, {
            averageRating: stats.length > 0 ? Math.round(stats.avgRating * 10) / 10 : 0,
            totalReviews: stats.length > 0 ? stats.totalReviews : 0,
        });

        return res.status(200).json({
            success: true,
            message: "Administrative Action: Provider review deleted and rating updated.",
        });
    } catch (error) {
        console.error("Admin Delete Provider Review Error:", error);
        next(error);
    }
};

// ==========================================
// JOBS & JOB SEEKERS
// ==========================================

export const getAllJobs = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, parseInt(req.query.limit) || 10);
        const search = req.query.search?.trim() || "";
        const skip = (page - 1) * limit;

        query = { moderationStatus: "approved" }
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: "i" } },
                { companyName: { $regex: search, $options: "i" } },
                { category: { $regex: search, $options: "i" } },
                { location: { $regex: search, $options: "i" } },
            ];
        }

        const [jobs, totalJobs] = await Promise.all([
            Job.find(query)
                .populate("employer", "firstName lastName email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Job.countDocuments(query),
        ]);

        return res.status(200).json({
            success: true,
            jobs,
            pagination: buildPagination(totalJobs, page, limit),
        });
    } catch (error) {
        console.error("Error Fetching Jobs:", error);
        next(error);
    }
};

export const adminDeleteJob = async (req, res, next) => {
    try {
        const { id } = req.params;
        const job = await Job.findById(id);

        if (!job) {
            return res.status(404).json({ success: false, message: "Job not found." });
        }

        if (job.jobImage) {
            await deleteCloudinaryAssets([job.jobImage]);
        }

        await Job.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: "Administrative Action: Job removed successfully.",
        });
    } catch (error) {
        console.error("Admin Delete Job Error:", error);
        next(error);
    }
};

export const getAllJobSeekers = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, parseInt(req.query.limit) || 10);
        const search = req.query.search?.trim() || "";
        const skip = (page - 1) * limit;

        query = { moderationStatus: "approved" }
        if (search) {
            query.$or = [
                { professionalHeadline: { $regex: search, $options: "i" } },
                { category: { $regex: search, $options: "i" } },
                { seekJobType: { $regex: search, $options: "i" } },
                { skills: { $regex: search, $options: "i" } },
            ];
        }

        const [jobSeekers, totalJobSeekers] = await Promise.all([
            JobSeekerProfile.find(query)
                .populate("user", "firstName lastName email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            JobSeekerProfile.countDocuments(query),
        ]);

        return res.status(200).json({
            success: true,
            jobSeekers,
            pagination: buildPagination(totalJobSeekers, page, limit),
        });
    } catch (error) {
        console.error("Error Fetching Job Seekers:", error);
        next(error);
    }
};

export const adminDeleteJobSeeker = async (req, res, next) => {
    try {
        const { id } = req.params;
        const profile = await JobSeekerProfile.findById(id);

        if (!profile) {
            return res.status(404).json({ success: false, message: "Job seeker profile not found." });
        }

        const assetsToDelete = [profile.resumeUrl, profile.profilePicture].filter(Boolean);
        if (assetsToDelete.length > 0) {
            await deleteCloudinaryAssets(assetsToDelete);
        }

        await JobSeekerProfile.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: "Administrative Action: Job seeker profile removed successfully.",
        });
    } catch (error) {
        console.error("Admin Delete Job Seeker Error:", error);
        next(error);
    }
};

// ==========================================
// FEEDBACK
// ==========================================

export const getAllFeedback = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, parseInt(req.query.limit) || 10);
        const status = req.query.status?.trim();
        const skip = (page - 1) * limit;

        const query = {};
        if (status) query.status = status;

        const [feedback, totalFeedback] = await Promise.all([
            Feedback.find(query)
                .populate("user", "firstName lastName email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Feedback.countDocuments(query),
        ]);

        return res.status(200).json({
            success: true,
            feedback,
            pagination: buildPagination(totalFeedback, page, limit),
        });
    } catch (error) {
        console.error("Error Fetching Feedback:", error);
        next(error);
    }
};

export const updateFeedbackStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const item = await Feedback.findByIdAndUpdate(
            id,
            { status },
            { returnDocument: 'after', runValidators: true }
        ).populate("user", "firstName lastName email");

        if (!item) {
            return res.status(404).json({ success: false, message: "Feedback item not found." });
        }

        return res.status(200).json({
            success: true,
            message: "Feedback status updated successfully.",
            feedback: item,
        });
    } catch (error) {
        console.error("Update Feedback Status Error:", error);
        next(error);
    }
};

//suspend user
export const toggleUserSuspension = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (req.user._id.toString() === id) {
            return res.status(400).json({ success: false, message: "You cannot suspend your own admin account." });
        }

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        user.isSuspended = !user.isSuspended;
        user.suspendedAt = user.isSuspended ? new Date() : undefined;
        await user.save();

        return res.status(200).json({
            success: true,
            message: user.isSuspended ? "User suspended." : "User unsuspended.",
            user,
        });
    } catch (error) {
        next(error);
    }
};

