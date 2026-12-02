import { Product } from "../models/product.model.js";
import cloudinary from "../config/cloudinary.js"
import { promises as fsPromises } from 'fs';

const parseCarDetails = (rawCarDetails) => {
    if (!rawCarDetails) return undefined;

    const raw =
        typeof rawCarDetails === "string"
            ? JSON.parse(rawCarDetails)
            : rawCarDetails;

    if (!raw || typeof raw !== "object") return undefined;

    let keyFeatures = [];
    if (Array.isArray(raw.keyFeatures)) {
        keyFeatures = raw.keyFeatures.map((f) => String(f).trim()).filter(Boolean);
    } else if (typeof raw.keyFeatures === "string" && raw.keyFeatures.trim()) {
        try {
            const parsed = JSON.parse(raw.keyFeatures);
            keyFeatures = Array.isArray(parsed)
                ? parsed.map((f) => String(f).trim()).filter(Boolean)
                : raw.keyFeatures.split(",").map((f) => f.trim()).filter(Boolean);
        } catch {
            keyFeatures = raw.keyFeatures.split(",").map((f) => f.trim()).filter(Boolean);
        }
    }

    return {
        model: raw.model ? String(raw.model).trim() : undefined,
        yearOfManufacture:
            raw.yearOfManufacture !== undefined && raw.yearOfManufacture !== ""
                ? Number(raw.yearOfManufacture)
                : undefined,
        fuelType: raw.fuelType ? String(raw.fuelType).trim() : undefined,
        transmission: raw.transmission ? String(raw.transmission).trim() : undefined,
        mileage:
            raw.mileage !== undefined && raw.mileage !== ""
                ? Number(raw.mileage)
                : undefined,
        engineSize: raw.engineSize ? String(raw.engineSize).trim() : undefined,
        isRegistered:
            raw.isRegistered !== undefined && raw.isRegistered !== ""
                ? raw.isRegistered === true || raw.isRegistered === "true"
                : undefined,
        exchangePossible:
            raw.exchangePossible !== undefined && raw.exchangePossible !== ""
                ? raw.exchangePossible === true || raw.exchangePossible === "true"
                : false,
        keyFeatures,
    };
};


export const createProduct = async (req, res, next) => {
    try {
        const {
            name,
            description,
            price,
            phoneNumber,
            whatsappNumber,
            category,
            productType,
            region,
            district,
            location,
            delivery,
            warranty,
            brand,
            color,
            condition,
            carDetails
        } = req.body;

        const sellerId = req.user?._id;

        if (!sellerId) {
            if (req.files && req.files.length > 0) {
                for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
            }
            return res.status(401).json({ success: false, message: "Unauthorized: Missing user session." });
        }

        // 1. Core Field Presence Guard
        if (!name || !description || !price || !phoneNumber || !category || !productType || !region || !district || !location || !condition) {
            if (req.files && req.files.length > 0) {
                for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
            }
            return res.status(400).json({ success: false, message: "All required text fields must be provided." });
        }

        const cleanPhone = phoneNumber.trim().replace(/\s+/g, '');
        if (!/^0\d{9}$/.test(cleanPhone)) {
            if (req.files && req.files.length > 0) {
                for (const file of req.files) {
                    await fsPromises.unlink(file.path).catch(() => { });
                }
            }
            return res.status(400).json({
                success: false,
                message: "Invalid Phone Number. It must be exactly 10 digits long and start with 0 (e.g., 0244000000)."
            });
        }

        let cleanWhatsapp;
        if (whatsappNumber && String(whatsappNumber).trim()) {
            cleanWhatsapp = String(whatsappNumber).trim().replace(/\s+/g, '');
            if (!/^0\d{9}$/.test(cleanWhatsapp)) {
                if (req.files && req.files.length > 0) {
                    for (const file of req.files) {
                        await fsPromises.unlink(file.path).catch(() => { });
                    }
                }
                return res.status(400).json({
                    success: false,
                    message: "Invalid WhatsApp Number. It must be exactly 10 digits long and start with 0 (e.g., 0244000000)."
                });
            }
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, message: "At least one image file is required" });
        }

        let imageUrls = [];
        try {
            const uploadPromises = req.files.map(async (file) => {
                const normalizedPath = file.path.replace(/\\/g, '/');
                return await cloudinary.uploader.upload(normalizedPath, {
                    folder: "products",
                    upload_preset: "images"
                });
            });

            const uploadResults = await Promise.all(uploadPromises);
            imageUrls = uploadResults.map((result) => result.secure_url);
        } catch (uploadError) {
            if (req.files) {
                for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
            }
            throw uploadError;
        }

        for (const file of req.files) {
            await fsPromises.unlink(file.path).catch((err) =>
                console.error("Failed to delete local temp file:", err.message)
            );
        }

        let parsedDelivery;
        if (delivery) {
            parsedDelivery = typeof delivery === 'string' ? JSON.parse(delivery) : delivery;
        }

        const parsedCarDetails = parseCarDetails(carDetails);

        const product = await Product.create({
            seller: sellerId,
            name: name.trim(),
            description: description.trim(),
            price: parseFloat(price),
            phoneNumber: cleanPhone,
            whatsappNumber: cleanWhatsapp || undefined,
            productType,
            region,
            district,
            location: location.trim(),
            category,
            images: imageUrls,
            delivery: parsedDelivery,
            warranty: warranty ? warranty.trim() : undefined,
            brand: brand ? brand.trim() : undefined,
            color: color ? color.trim() : undefined,
            condition,
            carDetails: parsedCarDetails,
        });

        return res.status(201).json({
            success: true,
            message: "Product submitted and is pending admin review before publishing.",
            product,
        });

    } catch (error) {
        console.error("Error Creating Product:", error);

        if (req.files && req.files.length > 0) {
            for (const file of req.files) {
                await fsPromises.unlink(file.path).catch(() => { });
            }
        }

        next(error);
    }
};

export const getFilteredProducts = async (req, res, next) => {
    try {
        const { search, region, category, condition, priceMin, priceMax } = req.query;

        let query = { moderationStatus: "approved" };


        if (search) {
            query.name = { $regex: search, $options: "i" };
        }

        if (region) {
            query.region = region;
        }

        if (category) {
            query.category = category;
        }

        if (condition) {
            query.condition = condition;
        }

        if (priceMin || priceMax) {
            query.price = {};
            if (priceMin) query.price.$gte = Number(priceMin); // Greater than or equal to
            if (priceMax) query.price.$lte = Number(priceMax); // Less than or equal to
        }


        const products = await Product.find(query).sort({ createdAt: -1 });


        return res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });

    } catch (error) {
        next(error)
    }
}
export const getProducts = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const filter = { moderationStatus: "approved" };

        if (req.query.isAvailable === "true") {
            filter.isAvailable = true;
        } else if (req.query.isAvailable === "false") {
            filter.isAvailable = false;
        } else {
            filter.isAvailable = true;
        }

        // 1. Text Search Filter (Handles names or descriptions)
        if (req.query.search) {
            filter.$text = {
                $search: String(req.query.search)
            };
        }

        // 2. Marketplace Classification Selectors (Leverages indexed keys)
        if (req.query.category) filter.category = String(req.query.category).toLowerCase();
        if (req.query.productType) filter.productType = String(req.query.productType).toLowerCase();
        if (req.query.region) filter.region = String(req.query.region);
        if (req.query.district) filter.district = String(req.query.district);
        if (req.query.condition) filter.condition = String(req.query.condition);

        // 3. Price-Range Comparison Sliders
        if (req.query.minPrice || req.query.maxPrice) {
            filter.price = {};
            if (req.query.minPrice) filter.price.$gte = parseFloat(req.query.minPrice);
            if (req.query.maxPrice) filter.price.$lte = parseFloat(req.query.maxPrice);
        }

        // 4. Vehicle / Car Specification Filters
        if (req.query.fuelType) {
            filter["carDetails.fuelType"] = String(req.query.fuelType).trim();
        }
        if (req.query.transmission) {
            filter["carDetails.transmission"] = String(req.query.transmission).trim();
        }
        if (req.query.maxMileage !== undefined && req.query.maxMileage !== "") {
            const maxKm = Number(req.query.maxMileage);
            if (!Number.isNaN(maxKm)) {
                filter["carDetails.mileage"] = { $lte: maxKm };
            }
        }
        if (req.query.minYear || req.query.maxYear) {
            filter["carDetails.yearOfManufacture"] = {};
            if (req.query.minYear) {
                const minYr = parseInt(req.query.minYear, 10);
                if (!Number.isNaN(minYr)) filter["carDetails.yearOfManufacture"].$gte = minYr;
            }
            if (req.query.maxYear) {
                const maxYr = parseInt(req.query.maxYear, 10);
                if (!Number.isNaN(maxYr)) filter["carDetails.yearOfManufacture"].$lte = maxYr;
            }
            if (Object.keys(filter["carDetails.yearOfManufacture"]).length === 0) {
                delete filter["carDetails.yearOfManufacture"];
            }
        }
        if (req.query.isRegistered === "true" || req.query.isRegistered === "false") {
            filter["carDetails.isRegistered"] = req.query.isRegistered === "true";
        }
        if (req.query.exchangePossible === "true") {
            filter["carDetails.exchangePossible"] = true;
        }

        // 5. Run database requests concurrently to maximize throughput performance
        const [products, totalProducts] = await Promise.all([
            Product.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .populate("seller", "firstName lastName profilePicture")
                .populate({
                    path: "comments",
                    populate: {
                        path: "user",
                        select: "firstName lastName profilePicture"
                    }
                }).lean(),
            Product.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            products,
            pagination: {
                totalProducts,
                currentPage: page,
                totalPages: Math.ceil(totalProducts / limit),
                hasNextPage: skip + products.length < totalProducts
            }
        });

    } catch (error) {
        next(error);
    }
};

export const getProduct = async (req, res, next) => {
    try {
        const { productId } = req.params;

        const userProduct = await Product.findById(productId)
            .populate("seller", "firstName lastName profilePicture")
            .populate({
                path: "comments",
                populate: {
                    path: "user",
                    select: "firstName lastName profilePicture"
                }
            });

        if (!userProduct) {
            return res.status(404).json({ success: false, message: "Product not found." });
        }

        const sellerId = userProduct.seller?._id?.toString() || userProduct.seller?.toString();
        const isOwner = req.user && sellerId === req.user._id.toString();
        const isAdmin = req.user?.role === "admin";

        if (
            userProduct.moderationStatus &&
            userProduct.moderationStatus !== "approved" &&
            !isOwner &&
            !isAdmin
        ) {
            return res.status(404).json({
                success: false,
                message: "This product is currently under review or unavailable.",
            });
        }

        // Increment view count only for approved listings viewed by non-owners
        if (!isOwner && (!userProduct.moderationStatus || userProduct.moderationStatus === "approved")) {
            Product.findByIdAndUpdate(productId, { $inc: { views: 1 } }, { timestamps: false }).catch(() => {});
        }

        return res.status(200).json({
            success: true,
            product: userProduct,
        });
    } catch (error) {
        next(error);
    }
};


export const getUserProducts = async (req, res, next) => {
    try {

        const databaseUser = req.user;

        if (!databaseUser) {
            return res.status(404).json({ success: false, error: "User Not Found" });
        }

        // 2. Query products using the cleanly available database User ID
        const products = await Product.find({ seller: databaseUser._id })
            .sort({ createdAt: -1 })
            .populate("seller", "firstName lastName profilePicture")
            .populate({
                path: "comments",
                populate: {
                    path: "user",
                    select: "firstName lastName profilePicture"
                }
            });

        return res.status(200).json({ success: true, products });

    } catch (error) {
        console.error("Error Fetching User Products:", error);
        next(error);
    }
};
export const updateProduct = async (req, res, next) => {
    try {
        const {
            name,
            description,
            price,
            phoneNumber,
            whatsappNumber,
            category,
            productType,
            region,
            district,
            location,
            warranty,
            brand,
            color,
            delivery,
            condition,
            carDetails,
            existingImages
        } = req.body;

        const { id } = req.params;
        const databaseUser = req.user;

        if (!databaseUser) {
            if (req.files) {
                for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
            }
            return res.status(401).json({ success: false, message: "Unauthorized: Session missing." });
        }

        const product = await Product.findById(id);
        if (!product) {
            if (req.files) {
                for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
            }
            return res.status(404).json({ success: false, message: "Product Not Found" });
        }

        const isOwner = product.seller.equals(databaseUser._id);
        const isAdmin = databaseUser.role === "admin";

        if (!isOwner && !isAdmin) {
            if (req.files) {
                for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
            }
            return res.status(403).json({
                success: false,
                message: "Forbidden: You do not have permission to modify this product."
            });
        }

        if (name) product.name = name.trim();
        if (description) product.description = description.trim();
        if (price !== undefined) product.price = parseFloat(price);

        if (phoneNumber !== undefined) {
            const cleanPhone = phoneNumber.trim().replace(/\s+/g, '');
            if (!/^0\d{9}$/.test(cleanPhone)) {
                if (req.files) {
                    for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
                }
                return res.status(400).json({
                    success: false,
                    message: "Invalid Phone Number. It must be 10 digits starting with 0."
                });
            }
            product.phoneNumber = cleanPhone;
        }

        if (whatsappNumber !== undefined) {
            const cleanWhatsapp = whatsappNumber.trim().replace(/\s+/g, '');
            if (cleanWhatsapp && !/^0\d{9}$/.test(cleanWhatsapp)) {
                if (req.files) {
                    for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
                }
                return res.status(400).json({
                    success: false,
                    message: "Invalid WhatsApp Number. It must be 10 digits starting with 0."
                });
            }
            product.whatsappNumber = cleanWhatsapp || undefined;
        }

        if (category) product.category = category;
        if (productType) product.productType = productType;
        if (region) product.region = region;
        if (district) product.district = district;
        if (location) product.location = location;
        if (condition) product.condition = condition;

        if (warranty !== undefined) product.warranty = warranty;
        if (brand !== undefined) product.brand = brand;
        if (color !== undefined) product.color = color;

        if (delivery !== undefined) {
            product.delivery = typeof delivery === 'string' ? JSON.parse(delivery) : delivery;
        }

        if (carDetails !== undefined) {
            product.carDetails = parseCarDetails(carDetails);
        }

        let parsedExisting = [];
        if (existingImages !== undefined) {
            if (typeof existingImages === 'string') {
                try {
                    const parsed = JSON.parse(existingImages);
                    parsedExisting = Array.isArray(parsed) ? parsed : [parsed].filter(Boolean);
                } catch {
                    parsedExisting = [existingImages].filter(Boolean);
                }
            } else if (Array.isArray(existingImages)) {
                parsedExisting = existingImages;
            }
        }

        let finalImages = [...parsedExisting];
        const imagesToDelete = product.images.filter(imgUrl => !parsedExisting.includes(imgUrl));

        for (const imgUrl of imagesToDelete) {
            try {
                const urlParts = imgUrl.split('/');
                const fileNameWithExtension = urlParts[urlParts.length - 1];
                const publicId = `products/${fileNameWithExtension.split('.')[0]}`;
                await cloudinary.uploader.destroy(publicId);
            } catch (cloudinaryErr) {
                console.error("Failed to delete unused asset from Cloudinary:", cloudinaryErr.message);
            }
        }

        if (req.files && req.files.length > 0) {
            const totalImageCount = finalImages.length + req.files.length;
            if (totalImageCount > 3) {
                for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
                return res.status(400).json({
                    success: false,
                    message: `Maximum 3 images allowed. You have ${finalImages.length} active images and tried adding ${req.files.length} more.`
                });
            }

            const uploadPromises = req.files.map((file) => {
                const normalizedPath = file.path.replace(/\\/g, '/');
                return cloudinary.uploader.upload(normalizedPath, {
                    folder: "products",
                    upload_preset: "images"
                });
            });

            const uploadResults = await Promise.all(uploadPromises);
            const newImageUrls = uploadResults.map((result) => result.secure_url);

            finalImages = [...finalImages, ...newImageUrls];

            for (const file of req.files) {
                await fsPromises.unlink(file.path).catch((err) =>
                    console.error("Failed to delete local temp file:", err.message)
                );
            }
        }

        product.images = finalImages;

        // Require admin re-approval whenever a seller edits their product
        if (!isAdmin) {
            product.moderationStatus = "pending";
            product.rejectionReason = "";
            product.reviewedAt = null;
        }

        await product.save();
        return res.status(200).json({
            success: true,
            message: isAdmin
                ? "Product updated successfully."
                : "Product updated and submitted for admin review.",
            product,
        });

    } catch (error) {
        console.error("Error Updating Product:", error);
        if (req.files) {
            for (const file of req.files) {
                await fsPromises.unlink(file.path).catch(() => { });
            }
        }
        next(error);
    }
};


export const deleteProduct = async (req, res, next) => {
    try {
        const { id } = req.params;

        const databaseUser = req.user;

        if (!databaseUser) {
            return res.status(401).json({ success: false, message: "Unauthorized: User session missing." });
        }


        const product = await Product.findById(id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product Not Found" });
        }

        const isOwner = product.seller.equals(databaseUser._id);
        const isAdmin = databaseUser.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: "Forbidden: You do not have permission to delete this product."
            });
        }

        if (product.images && product.images.length > 0) {
            const deletePromises = product.images.map((imageUrl) => {
                const parts = imageUrl.split("/upload/");
                if (parts.length > 1) {
                    const pathAfterUpload = parts[1].replace(/^v\d+\//, "");
                    const publicId = pathAfterUpload.split(".")[0];

                    return cloudinary.uploader.destroy(publicId);
                }
            });

            await Promise.all(deletePromises.filter(Boolean));
        }

        await Product.findByIdAndDelete(id);

        return res.status(200).json({ success: true, message: "Product Deleted Successfully" });

    } catch (error) {
        console.error("Error Deleting Product:", error);
        next(error);
    }
};

export const toggleAvailability = async (req, res, next) => {
    try {
        const { productId } = req.params;


        if (!req.user || !req.user._id) {
            return res.status(401).json({ success: false, message: "Authentication failed. Token missing or invalid." });
        }

        const userId = req.user._id.toString();

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({ success: false, message: "Product listing not found." });
        }

        if (product.seller.toString() !== userId) {
            return res.status(403).json({ success: false, message: "Action denied. You do not own this listing." });
        }

        product.isAvailable = !product.isAvailable;
        await product.save();

        return res.status(200).json({
            success: true,
            message: `Product successfully marked as ${product.isAvailable ? "available" : "unavailable"}.`,
            product
        });
    } catch (error) {
        next(error)
    }
};

export const getTrendingProducts = async (req, res, next) => {
    try {
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 20);
        const matchStage = {
            moderationStatus: "approved",
            isAvailable: true,
        };

        if (req.query.region) {
            matchStage.region = String(req.query.region);
        }

        const trendingProducts = await Product.aggregate([
            { $match: matchStage },
            {
                $addFields: {
                    ageInHours: {
                        $divide: [{ $subtract: [new Date(), "$createdAt"] }, 1000 * 60 * 60],
                    },
                    engagementScore: {
                        $add: [
                            { $ifNull: ["$views", 0] },
                            { $multiply: [{ $ifNull: ["$wishlistCount", 0] }, 4] },
                            { $multiply: [{ $ifNull: ["$contactClicks", 0] }, 5] },
                        ],
                    },
                },
            },
            {
                $addFields: {
                    trendingScore: {
                        $divide: [
                            { $add: ["$engagementScore", 10] },
                            { $pow: [{ $add: [{ $divide: ["$ageInHours", 24] }, 2] }, 1.2] },
                        ],
                    },
                },
            },
            { $sort: { trendingScore: -1, createdAt: -1 } },
            { $limit: limit },
        ]);

        await Product.populate(trendingProducts, {
            path: "seller",
            select: "firstName lastName profilePicture",
        });

        return res.status(200).json({
            success: true,
            products: trendingProducts,
        });
    } catch (error) {
        next(error);
    }
};
// export const getTrendingProducts = async (req, res, next) => {
//     try {
//         const limit = Math.min(parseInt(req.query.limit, 10) || 10, 20);
//         const now = new Date();
//         const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

//         const baseMatch = {
//             moderationStatus: "approved",
//             isAvailable: true,
//         };

//         if (req.query.region) {
//             baseMatch.region = String(req.query.region);
//         }

//         const buildTrendingPipeline = (matchCondition, resultLimit) => [
//             { $match: matchCondition },
//             {
//                 $addFields: {
//                     ageInHours: {
//                         $max: [
//                             0,
//                             {
//                                 $divide: [
//                                     { $subtract: [now, "$createdAt"] },
//                                     1000 * 60 * 60,
//                                 ],
//                             },
//                         ],
//                     },
//                     engagementScore: {
//                         $add: [
//                             { $ifNull: ["$views", 0] },
//                             { $multiply: [{ $ifNull: ["$wishlistCount", 0] }, 4] },
//                             { $multiply: [{ $ifNull: ["$contactClicks", 0] }, 5] },
//                         ],
//                     },
//                 },
//             },
//             {
//                 $addFields: {
//                     trendingScore: {
//                         $divide: [
//                             { $add: ["$engagementScore", 10] },
//                             { $pow: [{ $add: [{ $divide: ["$ageInHours", 24] }, 2] }, 1.2] },
//                         ],
//                     },
//                 },
//             },
//             { $sort: { trendingScore: -1, createdAt: -1 } },
//             { $limit: resultLimit },
//             {
//                 $project: {
//                     ageInHours: 0,
//                     engagementScore: 0,
//                     trendingScore: 0,
//                 },
//             },
//         ];

//         // 1. Primary query: last 30 days
//         let trendingProducts = await Product.aggregate(
//             buildTrendingPipeline(
//                 { ...baseMatch, createdAt: { $gte: thirtyDaysAgo } },
//                 limit
//             )
//         );

//         // 2. Fallback query: backfill with older listings if under limit
//         if (trendingProducts.length < limit) {
//             const remaining = limit - trendingProducts.length;
//             const excludedIds = trendingProducts.map((item) => item._id);

//             const fallbackProducts = await Product.aggregate(
//                 buildTrendingPipeline(
//                     {
//                         ...baseMatch,
//                         _id: { $nin: excludedIds },
//                         createdAt: { $lt: thirtyDaysAgo },
//                     },
//                     remaining
//                 )
//             );

//             trendingProducts = [...trendingProducts, ...fallbackProducts];
//         }

//         await Product.populate(trendingProducts, {
//             path: "seller",
//             select: "firstName lastName profilePicture",
//         });

//         return res.status(200).json({
//             success: true,
//             products: trendingProducts,
//         });
//     } catch (error) {
//         next(error);
//     }
// };
export const incrementContactClick = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user?._id?.toString();

        const product = await Product.findById(id).select("seller moderationStatus");
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        const isOwner = userId && product.seller?.toString() === userId;
        const isApproved = !product.moderationStatus || product.moderationStatus === "approved";

        if (!isOwner && isApproved) {
            await Product.findByIdAndUpdate(
                id,
                { $inc: { contactClicks: 1 } },
                { timestamps: false }
            );
        }

        return res.status(200).json({ success: true });
    } catch (error) {
        next(error);
    }
};




