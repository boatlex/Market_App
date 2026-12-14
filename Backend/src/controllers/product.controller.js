import { Product } from "../models/product.model.js";
import cloudinary from "../config/cloudinary.js";
import { promises as fsPromises } from "fs";
import { PromoPayment } from '../models/promoPayment.model.js';
import { PROMO_DAY_OPTIONS } from '../config/promoPricing.js';
import { getSuspendedUserIds } from "./admin.controller.js";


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


const extractCloudinaryPublicId = (imageUrl) => {
    if (!imageUrl || typeof imageUrl !== "string") return null;

    try {
        // Match everything after "/upload/" (skipping optional version segment like "v1712345678/")
        // and strip the file extension
        const uploadMarker = "/upload/";
        const uploadIndex = imageUrl.indexOf(uploadMarker);
        if (uploadIndex === -1) return null;

        let pathAfterUpload = imageUrl.slice(uploadIndex + uploadMarker.length);

        // Remove version prefix (e.g., v1700000000/) if present
        pathAfterUpload = pathAfterUpload.replace(/^v\d+\//, "");

        // Remove file extension (.jpg, .png, .webp, etc.)
        const lastDotIndex = pathAfterUpload.lastIndexOf(".");
        if (lastDotIndex !== -1) {
            pathAfterUpload = pathAfterUpload.slice(0, lastDotIndex);
        }

        return pathAfterUpload || null;
    } catch {
        return null;
    }
};

const ALL_DETAIL_KEYS = [
    "carDetails",
    "shoeDetails",
    "bagDetails",
    "watchDetails",
    "dressDetails",
    "shirtDetails",
    "computingDetails",
    "mobileDeviceDetails",
    "tvAudioDetails",
    "cameraConsoleDetails",
    "techAccessoryDetails",
    "motorcycleDetails",
    "vehiclePartDetails",
    "heavyEquipmentDetails",
    "propertyDetails",
    "landDetails",
    "applianceDetails",
    "furnitureHomeDetails",
    "clothingDetails",
    "watchJewelryDetails",
    "beautyFragranceDetails",
    "healthWellnessDetails",
    "petAnimalDetails",
    "petSupplyDetails",
    "agroFoodDetails",
    "kidsBabyDetails",
    "sportsOutdoorDetails",
    "mediaArtDetails",
    "postedJobDetails",
    "jobSeekerDetails",
    "serviceDetails",
];

// Fields across all subschemas that expect string arrays
const ARRAY_FIELDS = new Set([
    "keyFeatures",
    "sizes",
    "features",
    "connectivity",
    "includedAccessories",
    "amenities",
    "safetyFeatures",
    "responsibilities",
    "requirements",
    "skills",
    "availabilityDays",
]);

// Fields across all subschemas that expect booleans
const BOOLEAN_FIELDS = new Set([
    "isRegistered",
    "exchangePossible",
    "isWaterResistant",
    "isUnlocked",
    "hasBoxAndAccessories",
    "isSmartTv",
    "isOem",
    "isNegotiable",
    "isServiced",
    "isVaccinated",
    "hasPedigreePapers",
    "isOrganic",
    "offersHomeService",
    "isCertifiedOrLicensed",
]);
const parseConditionsField = (rawConditions, fallbackCondition) => {
    let list = [];
    if (Array.isArray(rawConditions)) {
        list = rawConditions.filter(Boolean);
    } else if (typeof rawConditions === "string" && rawConditions.trim()) {
        try {
            const parsed = JSON.parse(rawConditions);
            list = Array.isArray(parsed) ? parsed.filter(Boolean) : [rawConditions.trim()];
        } catch {
            list = rawConditions.split(",").map((s) => s.trim()).filter(Boolean);
        }
    }
    if (list.length === 0 && fallbackCondition) {
        list = [fallbackCondition];
    }
    return list;
};

// Helper to normalize arrays (handles JSON strings, comma-separated strings, or arrays)
const normalizeArrayField = (val) => {
    if (Array.isArray(val)) {
        return val.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof val === "string" && val.trim()) {
        try {
            const parsed = JSON.parse(val);
            if (Array.isArray(parsed)) {
                return parsed.map((item) => String(item).trim()).filter(Boolean);
            }
        } catch {
            // Fallback to comma-separated string
        }
        return val.split(",").map((item) => item.trim()).filter(Boolean);
    }
    return [];
};

// Recursively cleans values inside any subschema object
const sanitizeDetailObject = (obj) => {
    const cleaned = {};

    for (const [key, val] of Object.entries(obj)) {
        if (val === undefined || val === null || val === "") continue;

        if (ARRAY_FIELDS.has(key)) {
            cleaned[key] = normalizeArrayField(val);
        } else if (BOOLEAN_FIELDS.has(key)) {
            cleaned[key] = val === true || val === "true";
        } else if (typeof val === "object" && !Array.isArray(val) && !(val instanceof Date)) {
            // Handles nested objects like salaryRange: { min, max, period }
            const nestedCleaned = sanitizeDetailObject(val);
            if (Object.keys(nestedCleaned).length > 0) {
                cleaned[key] = nestedCleaned;
            }
        } else if (typeof val === "string") {
            cleaned[key] = val.trim();
        } else {
            cleaned[key] = val;
        }
    }

    return cleaned;
};

// Parses all subschemas present in req.body
const parseAllDetailSubschemas = (body) => {
    const parsedDetails = {};

    for (const detailKey of ALL_DETAIL_KEYS) {
        const rawValue = body[detailKey];
        if (!rawValue) continue;

        let rawObj;
        try {
            rawObj = typeof rawValue === "string" ? JSON.parse(rawValue) : rawValue;
        } catch {
            const err = new Error(`Invalid JSON format provided for ${detailKey}`);
            err.statusCode = 400;
            throw err;
        }

        if (rawObj && typeof rawObj === "object" && !Array.isArray(rawObj)) {
            const sanitized = sanitizeDetailObject(rawObj);
            if (Object.keys(sanitized).length > 0) {
                parsedDetails[detailKey] = sanitized;
            }
        }
    }

    return parsedDetails;
};

const cleanupTempFiles = async (files) => {
    if (files && files.length > 0) {
        for (const file of files) {
            await fsPromises.unlink(file.path).catch((err) =>
                console.error("Failed to delete local temp file:", err.message)
            );
        }
    }
};

const PAID_ONLY_CATEGORIES = new Set(["enterprise"]);

const PAID_ONLY_SUBCATEGORIES = new Set([
    "cars & suvs",
    "cars&suvs",
    "buses & microbuses",
    "buses&microbuses",
    "trucks & trailers",
    "trucks&trailers",
]);

const requiresPaidPromo = (category, productType) => {
    const normalizedCat = String(category || "").toLowerCase().replace(/\s+/g, " ").trim();
    const normalizedSub = String(productType || "").toLowerCase().replace(/\s+/g, " ").trim();

    return (
        PAID_ONLY_CATEGORIES.has(normalizedCat) ||
        PAID_ONLY_SUBCATEGORIES.has(normalizedSub)
    );
};

const parseBulkOptions = (rawBulkOptions) => {
    if (!rawBulkOptions) return [];
    let list = rawBulkOptions;

    if (typeof rawBulkOptions === "string") {
        try {
            list = JSON.parse(rawBulkOptions);
        } catch {
            return [];
        }
    }

    if (!Array.isArray(list)) return [];

    return list
        .map((item) => ({
            quantity: Number(item.quantity),
            price: Number(item.price),
            label: item.label ? String(item.label).trim() : undefined,
        }))
        .filter((item) => item.quantity >= 2 && !Number.isNaN(item.price) && item.price >= 0)
        .sort((a, b) => a.quantity - b.quantity);
};





export const createProduct = async (req, res, next) => {
    try {
        const {
            name,
            description,
            price,
            maxPrice,
            priceType = "fixed",
            phoneNumber,
            whatsappNumber,
            category,
            productType,
            subSubCategory,
            region,
            district,
            location,
            delivery,
            warranty,
            brand,
            color,
            condition,
            conditions,
            promoTier,
            promoDays,
            promoPaymentReference,
            allowsBulk,
            bulkOptions,
        } = req.body;

        const sellerId = req.user?._id;

        if (!sellerId) {
            await cleanupTempFiles(req.files);
            return res.status(401).json({ success: false, message: "Unauthorized: Missing user session." });
        }

        const parsedConditions = parseConditionsField(conditions, condition);
        const primaryCondition = parsedConditions[0] || condition;

        const isContactPrice = priceType === "contact";
        const isRangePrice = priceType === "range";


        // Enforce mandatory promo payment for Enterprise and heavy/passenger vehicles
        if (
            requiresPaidPromo(category, productType) &&
            (!promoTier || String(promoTier).trim().toLowerCase() === "none")
        ) {
            await cleanupTempFiles(req.files);
            return res.status(400).json({
                success: false,
                message:
                    "A paid promo package (Regular or Premium) is required to post listings in Enterprise, Cars & SUVs, Buses & MicroBuses, or Trucks & Trailers.",
            });
        }


        // 1. Core Field Presence Guard
        if (
            !name ||
            !description ||
            (!isContactPrice && (price === undefined || price === "")) ||
            (isRangePrice && (maxPrice === undefined || maxPrice === "")) ||
            !phoneNumber ||
            !category ||
            !productType ||
            !region ||
            !district ||
            !location ||
            !primaryCondition
        ) {
            await cleanupTempFiles(req.files);
            return res.status(400).json({ success: false, message: "All required text fields must be provided." });
        }

        if (isRangePrice && parseFloat(maxPrice) < parseFloat(price)) {
            await cleanupTempFiles(req.files);
            return res.status(400).json({
                success: false,
                message: "Maximum price cannot be less than minimum price.",
            });
        }

        const cleanPhone = phoneNumber.trim().replace(/\s+/g, "");
        if (!/^0\d{9}$/.test(cleanPhone)) {
            await cleanupTempFiles(req.files);
            return res.status(400).json({
                success: false,
                message: "Invalid Phone Number. It must be exactly 10 digits long and start with 0 (e.g., 0244000000)."
            });
        }

        let cleanWhatsapp;
        if (whatsappNumber && String(whatsappNumber).trim()) {
            cleanWhatsapp = String(whatsappNumber).trim().replace(/\s+/g, "");
            if (!/^0\d{9}$/.test(cleanWhatsapp)) {
                await cleanupTempFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: "Invalid WhatsApp Number. It must be exactly 10 digits long and start with 0 (e.g., 0244000000)."
                });
            }
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, message: "At least one image file is required" });
        }

        // 2. Validate Paystack Promo Payment before uploading images to Cloudinary
        const normalizedPromoTier =
            promoTier && promoTier !== "none" ? String(promoTier).trim() : "none";
        const parsedPromoDays = Number(promoDays || 0);
        let verifiedPromoPayment = null;

        if (normalizedPromoTier !== "none") {
            if (!["regular", "premium"].includes(normalizedPromoTier)) {
                await cleanupTempFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: "Invalid promo tier selected.",
                });
            }

            if (!PROMO_DAY_OPTIONS.includes(parsedPromoDays)) {
                await cleanupTempFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: "Promo duration must be one of the valid packages (minimum 7 days).",
                });
            }

            if (!promoPaymentReference) {
                await cleanupTempFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: "Paystack payment reference is required for promoted product listings.",
                });
            }

            verifiedPromoPayment = await PromoPayment.findOne({
                reference: String(promoPaymentReference).trim(),
                user: sellerId,
                listingType: "product",
                promoTier: normalizedPromoTier,
                promoDays: parsedPromoDays,
                status: "success",
                isConsumed: false,
            });

            if (!verifiedPromoPayment) {
                await cleanupTempFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: "Valid, unused Paystack payment is required for promoted product listings.",
                });
            }
        }

        // 3. Parse delivery and all subschemas before uploading images
        let parsedDelivery;
        if (delivery) {
            parsedDelivery = typeof delivery === "string" ? JSON.parse(delivery) : delivery;
        }

        const parsedBulkOptions = parseBulkOptions(bulkOptions);
        const hasBulk =
            (allowsBulk === true || allowsBulk === "true") && parsedBulkOptions.length > 0;

        const parsedSubschemas = parseAllDetailSubschemas(req.body);

        // 4. Upload images to Cloudinary
        let imageUrls = [];
        try {
            const uploadPromises = req.files.map(async (file) => {
                const normalizedPath = file.path.replace(/\\/g, "/");
                return await cloudinary.uploader.upload(normalizedPath, {
                    folder: "products",
                    upload_preset: "images"
                });
            });

            const uploadResults = await Promise.all(uploadPromises);
            imageUrls = uploadResults.map((result) => result.secure_url);
        } catch (uploadError) {
            await cleanupTempFiles(req.files);
            throw uploadError;
        }

        await cleanupTempFiles(req.files);

        // 5. Create product document with promo metadata
        const promoExpiresAt =
            normalizedPromoTier !== "none"
                ? new Date(Date.now() + parsedPromoDays * 24 * 60 * 60 * 1000)
                : null;

        const product = await Product.create({
            seller: sellerId,
            name: name.trim(),
            description: description.trim(),
            price: isContactPrice ? 0 : parseFloat(price),
            maxPrice: isRangePrice && maxPrice ? parseFloat(maxPrice) : undefined,
            priceType,
            phoneNumber: cleanPhone,
            whatsappNumber: cleanWhatsapp || undefined,
            productType,
            subSubCategory: subSubCategory ? String(subSubCategory).trim() : "",
            region,
            district,
            location: location.trim(),
            category,
            images: imageUrls,
            delivery: parsedDelivery,
            warranty: warranty ? warranty.trim() : undefined,
            brand: brand ? brand.trim() : undefined,
            color: color ? color.trim() : undefined,
            condition: primaryCondition,
            conditions: parsedConditions,
            allowsBulk: hasBulk,
            bulkOptions: hasBulk ? parsedBulkOptions : [],
            promoTier: normalizedPromoTier,
            promoPriority:
                normalizedPromoTier === "premium"
                    ? 2
                    : normalizedPromoTier === "regular"
                        ? 1
                        : 0,
            promoDays: normalizedPromoTier !== "none" ? parsedPromoDays : 0,
            promoExpiresAt,
            promoPaymentReference: verifiedPromoPayment ? verifiedPromoPayment.reference : null,
            ...parsedSubschemas,
        });

        // 6. Mark Paystack payment reference as consumed so it cannot be reused
        if (verifiedPromoPayment) {
            verifiedPromoPayment.isConsumed = true;
            verifiedPromoPayment.consumedListingId = product._id;
            await verifiedPromoPayment.save();
        }

        return res.status(201).json({
            success: true,
            message: "Product submitted and is pending admin review before publishing.",
            product,
        });

    } catch (error) {
        console.error("Error Creating Product:", error);
        await cleanupTempFiles(req.files);
        if (error.statusCode === 400) {
            return res.status(400).json({ success: false, message: error.message });
        }
        next(error);
    }
};

// export const createProduct = async (req, res, next) => {
//     try {
//         const {
//             name,
//             description,
//             price,
//             maxPrice,
//             priceType = "fixed",
//             phoneNumber,
//             whatsappNumber,
//             category,
//             productType,
//             region,
//             district,
//             location,
//             delivery,
//             warranty,
//             brand,
//             color,
//             condition,
//             conditions,
//         } = req.body;

//         const sellerId = req.user?._id;

//         if (!sellerId) {
//             await cleanupTempFiles(req.files);
//             return res.status(401).json({ success: false, message: "Unauthorized: Missing user session." });
//         }

//         const parsedConditions = parseConditionsField(conditions, condition);
//         const primaryCondition = parsedConditions[0] || condition;

//         const isContactPrice = priceType === "contact";
//         const isRangePrice = priceType === "range";

//         // 1. Core Field Presence Guard
//         if (
//             !name ||
//             !description ||
//             (!isContactPrice && (price === undefined || price === "")) ||
//             (isRangePrice && (maxPrice === undefined || maxPrice === "")) ||
//             !phoneNumber ||
//             !category ||
//             !productType ||
//             !region ||
//             !district ||
//             !location ||
//             !primaryCondition
//         ) {
//             await cleanupTempFiles(req.files);
//             return res.status(400).json({ success: false, message: "All required text fields must be provided." });
//         }

//         if (isRangePrice && parseFloat(maxPrice) < parseFloat(price)) {
//             await cleanupTempFiles(req.files);
//             return res.status(400).json({
//                 success: false,
//                 message: "Maximum price cannot be less than minimum price.",
//             });
//         }

//         const cleanPhone = phoneNumber.trim().replace(/\s+/g, "");
//         if (!/^0\d{9}$/.test(cleanPhone)) {
//             await cleanupTempFiles(req.files);
//             return res.status(400).json({
//                 success: false,
//                 message: "Invalid Phone Number. It must be exactly 10 digits long and start with 0 (e.g., 0244000000)."
//             });
//         }

//         let cleanWhatsapp;
//         if (whatsappNumber && String(whatsappNumber).trim()) {
//             cleanWhatsapp = String(whatsappNumber).trim().replace(/\s+/g, "");
//             if (!/^0\d{9}$/.test(cleanWhatsapp)) {
//                 await cleanupTempFiles(req.files);
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid WhatsApp Number. It must be exactly 10 digits long and start with 0 (e.g., 0244000000)."
//                 });
//             }
//         }

//         if (!req.files || req.files.length === 0) {
//             return res.status(400).json({ success: false, message: "At least one image file is required" });
//         }

//         // 2. Parse delivery and all subschemas before uploading images
//         let parsedDelivery;
//         if (delivery) {
//             parsedDelivery = typeof delivery === "string" ? JSON.parse(delivery) : delivery;
//         }

//         const parsedSubschemas = parseAllDetailSubschemas(req.body);

//         // 3. Upload images to Cloudinary
//         let imageUrls = [];
//         try {
//             const uploadPromises = req.files.map(async (file) => {
//                 const normalizedPath = file.path.replace(/\\/g, "/");
//                 return await cloudinary.uploader.upload(normalizedPath, {
//                     folder: "products",
//                     upload_preset: "images"
//                 });
//             });

//             const uploadResults = await Promise.all(uploadPromises);
//             imageUrls = uploadResults.map((result) => result.secure_url);
//         } catch (uploadError) {
//             await cleanupTempFiles(req.files);
//             throw uploadError;
//         }

//         await cleanupTempFiles(req.files);

//         // 4. Create product document
//         const product = await Product.create({
//             seller: sellerId,
//             name: name.trim(),
//             description: description.trim(),
//             price: isContactPrice ? 0 : parseFloat(price),
//             maxPrice: isRangePrice && maxPrice ? parseFloat(maxPrice) : undefined,
//             priceType,
//             phoneNumber: cleanPhone,
//             whatsappNumber: cleanWhatsapp || undefined,
//             productType,
//             region,
//             district,
//             location: location.trim(),
//             category,
//             images: imageUrls,
//             delivery: parsedDelivery,
//             warranty: warranty ? warranty.trim() : undefined,
//             brand: brand ? brand.trim() : undefined,
//             color: color ? color.trim() : undefined,
//             condition: primaryCondition,
//             conditions: parsedConditions,
//             ...parsedSubschemas,
//         });

//         return res.status(201).json({
//             success: true,
//             message: "Product submitted and is pending admin review before publishing.",
//             product,
//         });

//     } catch (error) {
//         console.error("Error Creating Product:", error);
//         await cleanupTempFiles(req.files);
//         if (error.statusCode === 400) {
//             return res.status(400).json({ success: false, message: error.message });
//         }
//         next(error);
//     }
// };


// export const getFilteredProducts = async (req, res, next) => {
//     try {
//         const { search, region, category, condition, priceMin, priceMax } = req.query;

//         let query = { moderationStatus: "approved" };

//         if (search) {
//             query.name = { $regex: search, $options: "i" };
//         }

//         if (region) {
//             query.region = region;
//         }

//         if (category) {
//             query.category = category;
//         }

//         if (condition) {
//             query.condition = condition;
//         }

//         if (priceMin || priceMax) {
//             query.price = {};
//             if (priceMin) query.price.$gte = Number(priceMin);
//             if (priceMax) query.price.$lte = Number(priceMax);
//         }

//         const products = await Product.find(query).sort({ createdAt: -1 });

//         return res.status(200).json({
//             success: true,
//             count: products.length,
//             data: products,
//         });
//     } catch (error) {
//         console.error("Error Filtering Products:", error);
//         next(error);
//     }
// };

// ==========================================
// UPDATE PRODUCT (Supports all 31 Subschemas)
// ==========================================
// export const updateProduct = async (req, res, next) => {
//     try {
//         const {
//             name,
//             description,
//             price,
//             maxPrice,
//             priceType,
//             phoneNumber,
//             whatsappNumber,
//             category,
//             productType,
//             region,
//             district,
//             location,
//             warranty,
//             brand,
//             color,
//             delivery,
//             condition,
//             conditions,
//             existingImages,
//         } = req.body;

//         const { id } = req.params;
//         const databaseUser = req.user;

//         if (!databaseUser) {
//             await cleanupTempFiles(req.files);
//             return res.status(401).json({ success: false, message: "Unauthorized: Session missing." });
//         }

//         const product = await Product.findById(id);
//         if (!product) {
//             await cleanupTempFiles(req.files);
//             return res.status(404).json({ success: false, message: "Product Not Found" });
//         }

//         const isOwner = product.seller.equals(databaseUser._id);
//         const isAdmin = databaseUser.role === "admin";

//         if (!isOwner && !isAdmin) {
//             await cleanupTempFiles(req.files);
//             return res.status(403).json({
//                 success: false,
//                 message: "Forbidden: You do not have permission to modify this product.",
//             });
//         }

//         if (name) product.name = name.trim();
//         if (description) product.description = description.trim();

//         // Handle flexible pricing modes (fixed | range | contact)
//         const effectivePriceType = priceType || product.priceType || "fixed";
//         if (priceType) product.priceType = priceType;

//         if (effectivePriceType === "contact") {
//             product.price = 0;
//             product.maxPrice = undefined;
//         } else if (effectivePriceType === "range") {
//             const nextMin = price !== undefined && price !== "" ? parseFloat(price) : product.price;
//             const nextMax = maxPrice !== undefined && maxPrice !== "" ? parseFloat(maxPrice) : product.maxPrice;

//             if (nextMax === undefined || Number.isNaN(nextMax)) {
//                 await cleanupTempFiles(req.files);
//                 return res.status(400).json({
//                     success: false,
//                     message: "Maximum price is required when using Price Range.",
//                 });
//             }
//             if (nextMax < nextMin) {
//                 await cleanupTempFiles(req.files);
//                 return res.status(400).json({
//                     success: false,
//                     message: "Maximum price cannot be less than minimum price.",
//                 });
//             }
//             product.price = nextMin;
//             product.maxPrice = nextMax;
//         } else {
//             if (price !== undefined && price !== "") {
//                 product.price = parseFloat(price);
//             }
//             product.maxPrice = undefined;
//         }

//         if (phoneNumber !== undefined) {
//             const cleanPhone = phoneNumber.trim().replace(/\s+/g, "");
//             if (!/^0\d{9}$/.test(cleanPhone)) {
//                 await cleanupTempFiles(req.files);
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid Phone Number. It must be 10 digits starting with 0.",
//                 });
//             }
//             product.phoneNumber = cleanPhone;
//         }

//         if (whatsappNumber !== undefined) {
//             const cleanWhatsapp = whatsappNumber.trim().replace(/\s+/g, "");
//             if (cleanWhatsapp && !/^0\d{9}$/.test(cleanWhatsapp)) {
//                 await cleanupTempFiles(req.files);
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid WhatsApp Number. It must be 10 digits starting with 0.",
//                 });
//             }
//             product.whatsappNumber = cleanWhatsapp || undefined;
//         }

//         if (category) product.category = category;
//         if (productType) product.productType = productType;
//         if (region) product.region = region;
//         if (district) product.district = district;
//         if (location) product.location = location;

//         // Handle single or multi-select conditions (for Enterprise shops)
//         if (conditions !== undefined) {
//             const parsedConditions = parseConditionsField(conditions, condition || product.condition);
//             product.conditions = parsedConditions;
//             if (parsedConditions.length > 0) {
//                 product.condition = parsedConditions[0];
//             }
//         } else if (condition) {
//             product.condition = condition;
//             product.conditions = [condition];
//         }

//         if (warranty !== undefined) product.warranty = warranty;
//         if (brand !== undefined) product.brand = brand;
//         if (color !== undefined) product.color = color;

//         if (delivery !== undefined) {
//             product.delivery = typeof delivery === "string" ? JSON.parse(delivery) : delivery;
//         }

//         // Parse incoming subschemas using your shared helper & clear stale subschemas
//         const incomingSubschemas = parseAllDetailSubschemas(req.body);
//         const incomingKeys = Object.keys(incomingSubschemas);

//         if (incomingKeys.length > 0) {
//             for (const detailKey of ALL_DETAIL_KEYS) {
//                 if (incomingSubschemas[detailKey]) {
//                     product[detailKey] = incomingSubschemas[detailKey];
//                 } else if (product[detailKey]) {
//                     product[detailKey] = undefined;
//                 }
//             }
//         }

//         let parsedExisting = [];
//         if (existingImages !== undefined) {
//             if (typeof existingImages === "string") {
//                 try {
//                     const parsed = JSON.parse(existingImages);
//                     parsedExisting = Array.isArray(parsed) ? parsed : [parsed].filter(Boolean);
//                 } catch {
//                     parsedExisting = [existingImages].filter(Boolean);
//                 }
//             } else if (Array.isArray(existingImages)) {
//                 parsedExisting = existingImages;
//             }
//         }

//         let finalImages = [...parsedExisting];
//         const imagesToDelete = product.images.filter((imgUrl) => !parsedExisting.includes(imgUrl));

//         for (const imgUrl of imagesToDelete) {
//             try {
//                 const publicId = extractCloudinaryPublicId(imgUrl);
//                 if (publicId) {
//                     await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
//                 }
//             } catch (cloudinaryErr) {
//                 console.error("Failed to delete unused asset from Cloudinary:", cloudinaryErr.message);
//             }
//         }

//         if (req.files && req.files.length > 0) {
//             const totalImageCount = finalImages.length + req.files.length;
//             if (totalImageCount > 3) {
//                 await cleanupTempFiles(req.files);
//                 return res.status(400).json({
//                     success: false,
//                     message: `Maximum 3 images allowed. You have ${finalImages.length} active images and tried adding ${req.files.length} more.`,
//                 });
//             }

//             const uploadPromises = req.files.map((file) => {
//                 const normalizedPath = file.path.replace(/\\/g, "/");
//                 return cloudinary.uploader.upload(normalizedPath, {
//                     folder: "products",
//                     upload_preset: "images",
//                 });
//             });

//             const uploadResults = await Promise.all(uploadPromises);
//             const newImageUrls = uploadResults.map((result) => result.secure_url);

//             finalImages = [...finalImages, ...newImageUrls];
//             await cleanupTempFiles(req.files);
//         }

//         product.images = finalImages;

//         // Require admin re-approval whenever a seller edits their product
//         if (!isAdmin) {
//             product.moderationStatus = "pending";
//             product.rejectionReason = "";
//             product.reviewedAt = null;
//         }

//         await product.save();
//         return res.status(200).json({
//             success: true,
//             message: isAdmin
//                 ? "Product updated successfully."
//                 : "Product updated and submitted for admin review.",
//             product,
//         });
//     } catch (error) {
//         console.error("Error Updating Product:", error);
//         await cleanupTempFiles(req.files);
//         if (error.statusCode === 400) {
//             return res.status(400).json({ success: false, message: error.message });
//         }
//         next(error);
//     }
// };

export const updateProduct = async (req, res, next) => {
    try {
        const {
            name,
            description,
            price,
            maxPrice,
            priceType,
            phoneNumber,
            whatsappNumber,
            category,
            productType,
            subSubCategory,
            region,
            district,
            location,
            warranty,
            brand,
            color,
            delivery,
            condition,
            conditions,
            existingImages,
            promoTier,
            promoDays,
            promoPaymentReference,
            allowsBulk,
            bulkOptions,
        } = req.body;

        const { id } = req.params;
        const databaseUser = req.user;

        if (!databaseUser) {
            await cleanupTempFiles(req.files);
            return res.status(401).json({ success: false, message: "Unauthorized: Session missing." });
        }

        const product = await Product.findById(id);
        if (!product) {
            await cleanupTempFiles(req.files);
            return res.status(404).json({ success: false, message: "Product Not Found" });
        }

        const isOwner = product.seller.equals(databaseUser._id);
        const isAdmin = databaseUser.role === "admin";

        if (!isOwner && !isAdmin) {
            await cleanupTempFiles(req.files);
            return res.status(403).json({
                success: false,
                message: "Forbidden: You do not have permission to modify this product.",
            });
        }

        // Validate Paystack Promo Payment before uploading/deleting Cloudinary assets
        // Validate Paystack Promo Payment before uploading/deleting Cloudinary assets
        let verifiedPromoPayment = null;

        if (promoTier !== undefined) {
            const normalizedPromoTier =
                promoTier && String(promoTier).trim().toLowerCase() !== "none"
                    ? String(promoTier).trim().toLowerCase()
                    : "none";
            const parsedPromoDays = Number(promoDays || 0);

            if (normalizedPromoTier !== "none") {
                if (!["regular", "premium"].includes(normalizedPromoTier)) {
                    await cleanupTempFiles(req.files);
                    return res.status(400).json({
                        success: false,
                        message: "Invalid promo tier selected.",
                    });
                }

                if (promoPaymentReference) {
                    if (!PROMO_DAY_OPTIONS.includes(parsedPromoDays)) {
                        await cleanupTempFiles(req.files);
                        return res.status(400).json({
                            success: false,
                            message: "Promo duration must be one of the valid packages (minimum 7 days).",
                        });
                    }

                    verifiedPromoPayment = await PromoPayment.findOne({
                        reference: String(promoPaymentReference).trim(),
                        user: databaseUser._id,
                        listingType: "product",
                        promoTier: normalizedPromoTier,
                        promoDays: parsedPromoDays,
                        status: "success",
                        isConsumed: false,
                    });

                    if (!verifiedPromoPayment) {
                        await cleanupTempFiles(req.files);
                        return res.status(400).json({
                            success: false,
                            message: "Valid, unused Paystack payment is required to upgrade or extend promo.",
                        });
                    }

                    product.promoTier = normalizedPromoTier;
                    product.promoPriority = normalizedPromoTier === "premium" ? 2 : 1;
                    product.promoDays = parsedPromoDays;
                    product.promoExpiresAt = new Date(
                        Date.now() + parsedPromoDays * 24 * 60 * 60 * 1000
                    );
                    product.promoPaymentReference = verifiedPromoPayment.reference;
                } else {
                    // Allow routine product edits when product already has an active, unexpired promo of this tier
                    const hasActiveMatchingPromo =
                        product.promoTier === normalizedPromoTier &&
                        product.promoExpiresAt &&
                        new Date(product.promoExpiresAt) > new Date();

                    if (!hasActiveMatchingPromo && !isAdmin) {
                        await cleanupTempFiles(req.files);
                        return res.status(400).json({
                            success: false,
                            message: "Paystack payment is required to activate a promoted product listing.",
                        });
                    }
                }
            } else {
                const effectiveCategory = category || product.category;
                const effectiveProductType = productType || product.productType;

                if (requiresPaidPromo(effectiveCategory, effectiveProductType) && !isAdmin) {
                    await cleanupTempFiles(req.files);
                    return res.status(400).json({
                        success: false,
                        message:
                            "A paid promo package (Regular or Premium) is required for Enterprise, Cars & SUVs, Buses & MicroBuses, and Trucks & Trailers.",
                    });
                }

                product.promoTier = "none";
                product.promoPriority = 0;
                product.promoDays = 0;
                product.promoExpiresAt = null;
                product.promoPaymentReference = null;
            }
        }


        if (name) product.name = name.trim();
        if (description) product.description = description.trim();

        // Handle flexible pricing modes (fixed | range | contact)
        const effectivePriceType = priceType || product.priceType || "fixed";
        if (priceType) product.priceType = priceType;

        if (effectivePriceType === "contact") {
            product.price = 0;
            product.maxPrice = undefined;
        } else if (effectivePriceType === "range") {
            const nextMin = price !== undefined && price !== "" ? parseFloat(price) : product.price;
            const nextMax = maxPrice !== undefined && maxPrice !== "" ? parseFloat(maxPrice) : product.maxPrice;

            if (nextMax === undefined || Number.isNaN(nextMax)) {
                await cleanupTempFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: "Maximum price is required when using Price Range.",
                });
            }
            if (nextMax < nextMin) {
                await cleanupTempFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: "Maximum price cannot be less than minimum price.",
                });
            }
            product.price = nextMin;
            product.maxPrice = nextMax;
        } else {
            if (price !== undefined && price !== "") {
                product.price = parseFloat(price);
            }
            product.maxPrice = undefined;
        }

        if (phoneNumber !== undefined) {
            const cleanPhone = phoneNumber.trim().replace(/\s+/g, "");
            if (!/^0\d{9}$/.test(cleanPhone)) {
                await cleanupTempFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: "Invalid Phone Number. It must be 10 digits starting with 0.",
                });
            }
            product.phoneNumber = cleanPhone;
        }

        if (whatsappNumber !== undefined) {
            const cleanWhatsapp = whatsappNumber.trim().replace(/\s+/g, "");
            if (cleanWhatsapp && !/^0\d{9}$/.test(cleanWhatsapp)) {
                await cleanupTempFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: "Invalid WhatsApp Number. It must be 10 digits starting with 0.",
                });
            }
            product.whatsappNumber = cleanWhatsapp || undefined;
        }

        if (category) product.category = category;
        if (productType) product.productType = productType;
        if (subSubCategory !== undefined) {
            product.subSubCategory = subSubCategory ? String(subSubCategory).trim() : "";
        }
        if (region) product.region = region;
        if (district) product.district = district;
        if (location) product.location = location;

        // Handle single or multi-select conditions (for Enterprise shops)
        if (conditions !== undefined) {
            const parsedConditions = parseConditionsField(conditions, condition || product.condition);
            product.conditions = parsedConditions;
            if (parsedConditions.length > 0) {
                product.condition = parsedConditions[0];
            }
        } else if (condition) {
            product.condition = condition;
            product.conditions = [condition];
        }

        if (warranty !== undefined) product.warranty = warranty;
        if (brand !== undefined) product.brand = brand;
        if (color !== undefined) product.color = color;

        if (delivery !== undefined) {
            product.delivery = typeof delivery === "string" ? JSON.parse(delivery) : delivery;
        }

        if (category) product.category = category;
        if (productType) product.productType = productType;

        if (
            requiresPaidPromo(product.category, product.productType) &&
            product.promoTier === "none" &&
            !isAdmin
        ) {
            await cleanupTempFiles(req.files);
            return res.status(400).json({
                success: false,
                message:
                    "Switching to Enterprise, Cars & SUVs, Buses & MicroBuses, or Trucks & Trailers requires an active paid promo package.",
            });
        }

        // Handle bulk / wholesale pricing updates
        if (allowsBulk !== undefined || bulkOptions !== undefined) {
            const parsedBulkOptions =
                bulkOptions !== undefined
                    ? parseBulkOptions(bulkOptions)
                    : product.bulkOptions || [];
            const nextAllowsBulk =
                allowsBulk !== undefined
                    ? allowsBulk === true || allowsBulk === "true"
                    : Boolean(product.allowsBulk);

            const hasBulk = nextAllowsBulk && parsedBulkOptions.length > 0;
            product.allowsBulk = hasBulk;
            product.bulkOptions = hasBulk ? parsedBulkOptions : [];
        }

        // Parse incoming subschemas using your shared helper & clear stale subschemas
        const incomingSubschemas = parseAllDetailSubschemas(req.body);
        const incomingKeys = Object.keys(incomingSubschemas);

        if (incomingKeys.length > 0) {
            for (const detailKey of ALL_DETAIL_KEYS) {
                if (incomingSubschemas[detailKey]) {
                    product[detailKey] = incomingSubschemas[detailKey];
                } else if (product[detailKey]) {
                    product[detailKey] = undefined;
                }
            }
        }

        let parsedExisting = [];
        if (existingImages !== undefined) {
            if (typeof existingImages === "string") {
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
        const imagesToDelete = product.images.filter((imgUrl) => !parsedExisting.includes(imgUrl));

        for (const imgUrl of imagesToDelete) {
            try {
                const publicId = extractCloudinaryPublicId(imgUrl);
                if (publicId) {
                    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
                }
            } catch (cloudinaryErr) {
                console.error("Failed to delete unused asset from Cloudinary:", cloudinaryErr.message);
            }
        }

        if (req.files && req.files.length > 0) {
            const totalImageCount = finalImages.length + req.files.length;
            if (totalImageCount > 3) {
                await cleanupTempFiles(req.files);
                return res.status(400).json({
                    success: false,
                    message: `Maximum 3 images allowed. You have ${finalImages.length} active images and tried adding ${req.files.length} more.`,
                });
            }

            const uploadPromises = req.files.map((file) => {
                const normalizedPath = file.path.replace(/\\/g, "/");
                return cloudinary.uploader.upload(normalizedPath, {
                    folder: "products",
                    upload_preset: "images",
                });
            });

            const uploadResults = await Promise.all(uploadPromises);
            const newImageUrls = uploadResults.map((result) => result.secure_url);

            finalImages = [...finalImages, ...newImageUrls];
            await cleanupTempFiles(req.files);
        }

        product.images = finalImages;

        // Require admin re-approval whenever a seller edits their product
        if (!isAdmin) {
            product.moderationStatus = "pending";
            product.rejectionReason = "";
            product.reviewedAt = null;
        }

        await product.save();

        // Mark Paystack payment reference as consumed once product save succeeds
        if (verifiedPromoPayment) {
            verifiedPromoPayment.isConsumed = true;
            verifiedPromoPayment.consumedListingId = product._id;
            await verifiedPromoPayment.save();
        }

        return res.status(200).json({
            success: true,
            message: "Product updated successfully.",
            product,
        });
    } catch (error) {
        console.error("Error Updating Product:", error);
        await cleanupTempFiles(req.files);
        next(error);
    }
};

export const getFilteredProducts = async (req, res, next) => {
    try {
        const {
            search,
            region,
            district,
            category,
            productType,
            subSubCategory,
            unitOfMeasurement,
            condition,
            priceMin,
            priceMax,
        } = req.query;

        // 1. Automatically downgrade expired promos back to standard tier
        const now = new Date();
        await Product.updateMany(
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
        );

        let query = { moderationStatus: "approved" };

        if (search) {
            const escapedSearch = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            query.$and = query.$and || [];
            query.$and.push({
                $or: [
                    { name: { $regex: escapedSearch, $options: "i" } },
                    { subSubCategory: { $regex: escapedSearch, $options: "i" } },
                    { productType: { $regex: escapedSearch, $options: "i" } },
                ],
            });
        }

        if (region) {
            query.region = String(region).trim();
        }

        if (district) {
            query.district = String(district).trim();
        }

        if (category) {
            query.category = String(category).trim().toLowerCase();
        }

        if (productType) {
            query.productType = String(productType).trim().toLowerCase();
        }

        if (subSubCategory) {
            query.subSubCategory = String(subSubCategory).trim().toLowerCase();
        }

        if (unitOfMeasurement) {
            query["agroFoodDetails.unitOfMeasurement"] = {
                $regex: String(unitOfMeasurement).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                $options: "i",
            };
        }

        if (condition) {
            query.$and = query.$and || [];
            query.$and.push({
                $or: [
                    { condition },
                    { conditions: condition },
                ],
            });
        }

        if (priceMin || priceMax) {
            query.price = {};
            if (priceMin) query.price.$gte = Number(priceMin);
            if (priceMax) query.price.$lte = Number(priceMax);
        }

        // 2. Sort Premium (2) -> Regular (1) -> Free (0), then newest first
        const products = await Product.find(query).sort({
            promoPriority: -1,
            createdAt: -1,
        });

        return res.status(200).json({
            success: true,
            count: products.length,
            data: products,
        });
    } catch (error) {
        console.error("Error Filtering Products:", error);
        next(error);
    }
};


// ==========================================
// GET SINGLE PRODUCT BY ID
// ==========================================
// export const getProduct = async (req, res, next) => {
//     try {
//         const { productId } = req.params;

//         const userProduct = await Product.findById(productId)
//             .populate("seller", "firstName lastName profilePicture")
//             .populate({
//                 path: "comments",
//                 populate: {
//                     path: "user",
//                     select: "firstName lastName profilePicture"
//                 }
//             });

//         if (!userProduct) {
//             return res.status(404).json({ success: false, message: "Product not found." });
//         }

//         const sellerId = userProduct.seller?._id?.toString() || userProduct.seller?.toString();
//         const isOwner = req.user && sellerId === req.user._id.toString();
//         const isAdmin = req.user?.role === "admin";

//         if (
//             userProduct.moderationStatus &&
//             userProduct.moderationStatus !== "approved" &&
//             !isOwner &&
//             !isAdmin
//         ) {
//             return res.status(404).json({
//                 success: false,
//                 message: "This product is currently under review or unavailable.",
//             });
//         }

//         // Increment view count only for approved listings viewed by non-owners
//         if (!isOwner && (!userProduct.moderationStatus || userProduct.moderationStatus === "approved")) {
//             Product.findByIdAndUpdate(productId, { $inc: { views: 1 } }, { timestamps: false }).catch(() => { });
//         }

//         return res.status(200).json({
//             success: true,
//             product: userProduct,
//         });
//     } catch (error) {
//         next(error);
//     }
// };
export const getProduct = async (req, res, next) => {
    try {
        const { productId } = req.params;

        const userProduct = await Product.findById(productId)
            .populate("seller", "firstName lastName profilePicture isSuspended")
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

        if (userProduct.seller?.isSuspended && !isAdmin) {
            return res.status(404).json({
                success: false,
                message: "This product is currently unavailable.",
            });
        }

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

        // Automatically downgrade promo fields if the promo period has expired
        if (
            userProduct.promoPriority > 0 &&
            userProduct.promoExpiresAt &&
            new Date(userProduct.promoExpiresAt) <= new Date()
        ) {
            userProduct.promoTier = "none";
            userProduct.promoPriority = 0;
            userProduct.promoDays = 0;
            userProduct.promoExpiresAt = null;
            await userProduct.save();
        }

        // Increment view count only for approved listings viewed by non-owners
        if (!isOwner && (!userProduct.moderationStatus || userProduct.moderationStatus === "approved")) {
            Product.findByIdAndUpdate(productId, { $inc: { views: 1 } }, { timestamps: false }).catch(() => { });
        }

        return res.status(200).json({
            success: true,
            product: userProduct,
        });
    } catch (error) {
        next(error);
    }
};

// ==========================================
// GET LOGGED-IN SELLER'S PRODUCTS
// ==========================================
// export const getUserProducts = async (req, res, next) => {
//     try {

//         const databaseUser = req.user;

//         if (!databaseUser) {
//             return res.status(404).json({ success: false, error: "User Not Found" });
//         }

//         // 2. Query products using the cleanly available database User ID
//         const products = await Product.find({ seller: databaseUser._id })
//             .sort({ createdAt: -1 })
//             .populate("seller", "firstName lastName profilePicture")
//             .populate({
//                 path: "comments",
//                 populate: {
//                     path: "user",
//                     select: "firstName lastName profilePicture"
//                 }
//             });

//         return res.status(200).json({ success: true, products });

//     } catch (error) {
//         console.error("Error Fetching User Products:", error);
//         next(error);
//     }
// };
export const getUserProducts = async (req, res, next) => {
    try {
        const databaseUser = req.user;

        if (!databaseUser) {
            return res.status(404).json({ success: false, error: "User Not Found" });
        }

        // 1. Automatically downgrade expired promos for this seller's listings
        const now = new Date();
        await Product.updateMany(
            {
                seller: databaseUser._id,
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
        );

        // 2. Query products sorted with active promoted items first, then newest
        const products = await Product.find({ seller: databaseUser._id })
            .sort({ promoPriority: -1, createdAt: -1 })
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

// ==========================================
// DELETE PRODUCT
// ==========================================
export const deleteProduct = async (req, res, next) => {
    try {
        const { id } = req.params;
        const sellerId = req.user?._id;

        if (!sellerId) {
            return res.status(401).json({ success: false, message: "Unauthorized: Missing user session." });
        }

        const product = await Product.findById(id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found." });
        }

        if (!product.seller.equals(sellerId)) {
            return res.status(403).json({ success: false, message: "You are not authorized to delete this listing." });
        }

        // Delete all associated images from Cloudinary
        if (Array.isArray(product.images) && product.images.length > 0) {
            const publicIds = product.images
                .map((url) => extractCloudinaryPublicId(url))
                .filter(Boolean);

            if (publicIds.length > 0) {
                await Promise.allSettled(
                    publicIds.map((publicId) =>
                        cloudinary.uploader.destroy(publicId, { resource_type: "image" })
                    )
                );
            }
        }

        await product.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Product and associated images deleted successfully.",
        });
    } catch (error) {
        console.error("Error Deleting Product:", error);
        next(error);
    }
};


// ==========================================
// GET ALL APPROVED & AVAILABLE PRODUCTS (Feed)
// ==========================================
// export const getProducts = async (req, res, next) => {
//     try {
//         const {
//             page = 1,
//             limit = 20,
//             category,
//             productType,
//             region,
//             district,
//             condition,
//             minPrice,
//             maxPrice,
//             search,
//             sort = "newest"
//         } = req.query;

//         const filter = {
//             moderationStatus: "approved",
//             isAvailable: true,
//         };

//         const { powerSource, isOem } = req.query;

//         if (powerSource) {
//             filter["heavyEquipmentDetails.powerSource"] = powerSource.trim();
//         }
//         if (isOem === "true") {
//             filter["vehiclePartDetails.isOem"] = true;
//         }

//         if (category) filter.category = category.trim().toLowerCase();
//         if (productType) filter.productType = productType.trim().toLowerCase();
//         if (region) filter.region = region.trim();
//         if (district) filter.district = district.trim();
//         if (condition) filter.condition = condition.trim();

//         if (minPrice !== undefined || maxPrice !== undefined) {
//             filter.price = {};
//             if (minPrice !== undefined && minPrice !== "") filter.price.$gte = Number(minPrice);
//             if (maxPrice !== undefined && maxPrice !== "") filter.price.$lte = Number(maxPrice);
//         }

//         if (search && search.trim()) {
//             filter.$text = { $search: search.trim() };
//         }

//         // Sorting options aligned with your compound indexes
//         let sortOption = { createdAt: -1 };
//         if (sort === "price_asc") sortOption = { price: 1, createdAt: -1 };
//         if (sort === "price_desc") sortOption = { price: -1, createdAt: -1 };
//         if (sort === "popular") sortOption = { views: -1, createdAt: -1 };

//         // ==========================================
//         // SUBSCHEMA DOT-NOTATION FILTERS
//         // ==========================================
//         const {
//             // Vehicles
//             fuelType,
//             transmission,
//             isRegistered,
//             exchangePossible,
//             // Property & Land
//             listingType,
//             bedrooms,
//             furnishingStatus,
//             landType,
//             // Electronics & Phones
//             ram,
//             storageCapacity,
//             network,
//             // Fashion & Apparel
//             gender,
//             size,
//         } = req.query;

//         // Vehicle filters
//         if (fuelType) filter["carDetails.fuelType"] = fuelType.trim();
//         if (transmission) {
//             filter.$or = [
//                 { "carDetails.transmission": transmission.trim() },
//                 { "motorcycleDetails.transmission": transmission.trim() },
//             ];
//         }
//         if (isRegistered !== undefined && isRegistered !== "") {
//             filter["carDetails.isRegistered"] = isRegistered === "true";
//         }
//         if (exchangePossible === "true") {
//             filter.$or = [
//                 { "carDetails.exchangePossible": true },
//                 { "mobileDeviceDetails.exchangePossible": true },
//                 { "computingDetails.exchangePossible": true },
//                 { "cameraConsoleDetails.exchangePossible": true },
//             ];
//         }

//         // Property & Land filters
//         if (listingType) filter["propertyDetails.listingType"] = listingType.trim();
//         if (bedrooms) filter["propertyDetails.bedrooms"] = Number(bedrooms);
//         if (furnishingStatus) filter["propertyDetails.furnishingStatus"] = furnishingStatus.trim();
//         if (landType) filter["landDetails.landType"] = landType.trim();

//         // Electronics & Phones filters
//         if (ram) {
//             filter.$or = [
//                 { "computingDetails.ram": ram.trim() },
//                 { "mobileDeviceDetails.ram": ram.trim() },
//             ];
//         }
//         if (storageCapacity) {
//             filter.$or = [
//                 { "computingDetails.storageCapacity": storageCapacity.trim() },
//                 { "mobileDeviceDetails.storageCapacity": storageCapacity.trim() },
//                 { "cameraConsoleDetails.storageCapacity": storageCapacity.trim() },
//             ];
//         }
//         if (network) filter["mobileDeviceDetails.network"] = network.trim();

//         // Fashion & Apparel filters
//         if (gender) {
//             filter.$or = [
//                 { "clothingDetails.gender": gender.trim() },
//                 { "shoeDetails.gender": gender.trim() },
//                 { "bagDetails.gender": gender.trim() },
//                 { "watchDetails.gender": gender.trim() },
//                 { "watchJewelryDetails.gender": gender.trim() },
//             ];
//         }
//         if (size) {
//             const cleanSize = size.trim();
//             filter.$or = [
//                 { "clothingDetails.sizes": cleanSize },
//                 { "dressDetails.sizes": cleanSize },
//                 { "shirtDetails.sizes": cleanSize },
//                 { "shoeDetails.sizes": cleanSize },
//             ];
//         }

//         const pageNumber = Math.max(1, parseInt(page, 10) || 1);
//         const pageSize = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
//         const skip = (pageNumber - 1) * pageSize;

//         const [products, total] = await Promise.all([
//             Product.find(filter)
//                 .populate("seller", "name profilePicture")
//                 .sort(sortOption)
//                 .skip(skip)
//                 .limit(pageSize)
//                 .lean(),
//             Product.countDocuments(filter),
//         ]);

//         const totalPages = Math.ceil(total / pageSize);

//         return res.status(200).json({
//             success: true,
//             count: products.length,
//             products,
//             pagination: {
//                 totalProducts: total,
//                 currentPage: pageNumber,
//                 totalPages,
//                 hasNextPage: pageNumber < totalPages,
//             },
//         });

//     } catch (error) {
//         console.error("Error Fetching Products:", error);
//         next(error);
//     }
// };
// ==========================================
// GET ALL APPROVED & AVAILABLE PRODUCTS (Feed)
// ==========================================
export const getProducts = async (req, res, next) => {
    try {
        const {
            page = 1,
            limit = 20,
            category,
            productType,
            region,
            district,
            condition,
            minPrice,
            maxPrice,
            search,
            sort = "newest"
        } = req.query;

        // 1. Automatically reset expired promos back to standard tier & fetch suspended sellers
        const now = new Date();
        const [, suspendedUserIds] = await Promise.all([
            Product.updateMany(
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
            moderationStatus: "approved",
            isAvailable: true,
            ...(suspendedUserIds.length > 0 && {
                seller: { $nin: suspendedUserIds },
            }),
        };
        const andConditions = [];

        const { powerSource, isOem } = req.query;

        if (powerSource) {
            filter["heavyEquipmentDetails.powerSource"] = powerSource.trim();
        }
        if (isOem === "true") {
            filter["vehiclePartDetails.isOem"] = true;
        }

        if (category) filter.category = category.trim().toLowerCase();
        if (productType) filter.productType = productType.trim().toLowerCase();
        if (region) filter.region = region.trim();
        if (district) filter.district = district.trim();
        if (condition) filter.condition = condition.trim();

        if (minPrice !== undefined || maxPrice !== undefined) {
            filter.price = {};
            if (minPrice !== undefined && minPrice !== "") filter.price.$gte = Number(minPrice);
            if (maxPrice !== undefined && maxPrice !== "") filter.price.$lte = Number(maxPrice);
        }

        if (search && search.trim()) {
            filter.$text = { $search: search.trim() };
        }

        // 2. Sorting options: Always sort active Promos (Premium -> Regular -> Free) first
        let sortOption = { promoPriority: -1, createdAt: -1 };
        if (sort === "price_asc") sortOption = { promoPriority: -1, price: 1, createdAt: -1 };
        if (sort === "price_desc") sortOption = { promoPriority: -1, price: -1, createdAt: -1 };
        if (sort === "popular") sortOption = { promoPriority: -1, views: -1, createdAt: -1 };

        // ==========================================
        // SUBSCHEMA DOT-NOTATION FILTERS
        // ==========================================
        const {
            // Vehicles
            fuelType,
            transmission,
            isRegistered,
            exchangePossible,
            // Property & Land
            listingType,
            bedrooms,
            furnishingStatus,
            landType,
            // Electronics & Phones
            ram,
            storageCapacity,
            network,
            // Fashion & Apparel
            gender,
            size,
        } = req.query;

        // Vehicle filters
        if (fuelType) filter["carDetails.fuelType"] = fuelType.trim();
        if (transmission) {
            andConditions.push({
                $or: [
                    { "carDetails.transmission": transmission.trim() },
                    { "motorcycleDetails.transmission": transmission.trim() },
                ],
            });
        }
        if (isRegistered !== undefined && isRegistered !== "") {
            filter["carDetails.isRegistered"] = isRegistered === "true";
        }
        if (exchangePossible === "true") {
            andConditions.push({
                $or: [
                    { "carDetails.exchangePossible": true },
                    { "mobileDeviceDetails.exchangePossible": true },
                    { "computingDetails.exchangePossible": true },
                    { "cameraConsoleDetails.exchangePossible": true },
                ],
            });
        }

        // Property & Land filters
        if (listingType) filter["propertyDetails.listingType"] = listingType.trim();
        if (bedrooms) filter["propertyDetails.bedrooms"] = Number(bedrooms);
        if (furnishingStatus) filter["propertyDetails.furnishingStatus"] = furnishingStatus.trim();
        if (landType) filter["landDetails.landType"] = landType.trim();

        // Electronics & Phones filters
        if (ram) {
            andConditions.push({
                $or: [
                    { "computingDetails.ram": ram.trim() },
                    { "mobileDeviceDetails.ram": ram.trim() },
                ],
            });
        }
        if (storageCapacity) {
            andConditions.push({
                $or: [
                    { "computingDetails.storageCapacity": storageCapacity.trim() },
                    { "mobileDeviceDetails.storageCapacity": storageCapacity.trim() },
                    { "cameraConsoleDetails.storageCapacity": storageCapacity.trim() },
                ],
            });
        }
        if (network) filter["mobileDeviceDetails.network"] = network.trim();

        // Fashion & Apparel filters
        if (gender) {
            andConditions.push({
                $or: [
                    { "clothingDetails.gender": gender.trim() },
                    { "shoeDetails.gender": gender.trim() },
                    { "bagDetails.gender": gender.trim() },
                    { "watchDetails.gender": gender.trim() },
                    { "watchJewelryDetails.gender": gender.trim() },
                ],
            });
        }
        if (size) {
            const cleanSize = size.trim();
            andConditions.push({
                $or: [
                    { "clothingDetails.sizes": cleanSize },
                    { "dressDetails.sizes": cleanSize },
                    { "shirtDetails.sizes": cleanSize },
                    { "shoeDetails.sizes": cleanSize },
                ],
            });
        }

        if (andConditions.length > 0) {
            filter.$and = andConditions;
        }

        const pageNumber = Math.max(1, parseInt(page, 10) || 1);
        const pageSize = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNumber - 1) * pageSize;

        const [products, total] = await Promise.all([
            Product.find(filter)
                .populate("seller", "name firstName lastName profilePicture")
                .sort(sortOption)
                .skip(skip)
                .limit(pageSize)
                .lean(),
            Product.countDocuments(filter),
        ]);

        const totalPages = Math.ceil(total / pageSize);

        return res.status(200).json({
            success: true,
            count: products.length,
            products,
            pagination: {
                totalProducts: total,
                currentPage: pageNumber,
                totalPages,
                hasNextPage: pageNumber < totalPages,
            },
        });

    } catch (error) {
        console.error("Error Fetching Products:", error);
        next(error);
    }
};


// ==========================================
// GET TRENDING PRODUCTS (Most Viewed & Approved)
// ==========================================
export const getTrendingProducts = async (req, res, next) => {
    try {
        const { limit = 10, category, region, days } = req.query;

        const suspendedUserIds = await getSuspendedUserIds();

        const filter = {
            moderationStatus: "approved",
            isAvailable: true,
            ...(suspendedUserIds.length > 0 && {
                seller: { $nin: suspendedUserIds },
            }),
        };

        if (category && category.trim()) {
            filter.category = category.trim().toLowerCase();
        }

        if (region && region.trim()) {
            filter.region = region.trim();
        }

        // Optional recency window (e.g., ?days=7 for trending this week)
        if (days && !isNaN(Number(days))) {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - Number(days));
            filter.createdAt = { $gte: cutoffDate };
        }

        const parsedLimit = Math.min(30, Math.max(1, parseInt(limit, 10) || 10));

        const products = await Product.find(filter)
            .populate("seller", "name firstName lastName profilePicture")
            .sort({ views: -1, createdAt: -1 })
            .limit(parsedLimit)
            .lean();

        return res.status(200).json({
            success: true,
            count: products.length,
            products,
        });
    } catch (error) {
        console.error("Error Fetching Trending Products:", error);
        next(error);
    }
};


// ==========================================
// GET TRENDING PRODUCTS (Time-Decay Engagement Algorithm)
// ==========================================
// export const getTrendingProducts = async (req, res, next) => {
//     try {
//         const limit = Math.min(parseInt(req.query.limit, 10) || 10, 20);
//         const now = new Date();
//         const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

//         const baseMatch = {
//             moderationStatus: "approved",
//             isAvailable: true,
//         };

//         if (req.query.region && String(req.query.region).trim()) {
//             baseMatch.region = String(req.query.region).trim();
//         }

//         if (req.query.category && String(req.query.category).trim()) {
//             baseMatch.category = String(req.query.category).trim().toLowerCase();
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
//             count: trendingProducts.length,
//             products: trendingProducts,
//         });
//     } catch (error) {
//         console.error("Error Fetching Trending Products:", error);
//         next(error);
//     }
// };

// ==========================================
// INCREMENT CONTACT CLICKS (Call / WhatsApp)
// ==========================================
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
        console.error("Error Incrementing Contact Click:", error);
        next(error);
    }
};
// ==========================================
// TOGGLE PRODUCT AVAILABILITY (In Stock / Sold Out)
// ==========================================
export const toggleAvailability = async (req, res, next) => {
    try {
        const { id } = req.params;
        const sellerId = req.user?._id;

        if (!sellerId) {
            return res.status(401).json({ success: false, message: "Unauthorized: Missing user session." });
        }

        const product = await Product.findById(id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found." });
        }

        if (!product.seller.equals(sellerId)) {
            return res.status(403).json({ success: false, message: "You are not authorized to update this listing." });
        }

        product.isAvailable = !product.isAvailable;
        await product.save();

        return res.status(200).json({
            success: true,
            message: `Listing marked as ${product.isAvailable ? "available" : "unavailable"}.`,
            isAvailable: product.isAvailable,
            product,
        });
    } catch (error) {
        console.error("Error Toggling Product Availability:", error);
        next(error);
    }
};








// import { Product } from "../models/product.model.js";
// import cloudinary from "../config/cloudinary.js"
// import { promises as fsPromises } from 'fs';

// const parseCarDetails = (rawCarDetails) => {
//     if (!rawCarDetails) return undefined;

//     const raw =
//         typeof rawCarDetails === "string"
//             ? JSON.parse(rawCarDetails)
//             : rawCarDetails;

//     if (!raw || typeof raw !== "object") return undefined;

//     let keyFeatures = [];
//     if (Array.isArray(raw.keyFeatures)) {
//         keyFeatures = raw.keyFeatures.map((f) => String(f).trim()).filter(Boolean);
//     } else if (typeof raw.keyFeatures === "string" && raw.keyFeatures.trim()) {
//         try {
//             const parsed = JSON.parse(raw.keyFeatures);
//             keyFeatures = Array.isArray(parsed)
//                 ? parsed.map((f) => String(f).trim()).filter(Boolean)
//                 : raw.keyFeatures.split(",").map((f) => f.trim()).filter(Boolean);
//         } catch {
//             keyFeatures = raw.keyFeatures.split(",").map((f) => f.trim()).filter(Boolean);
//         }
//     }

//     return {
//         model: raw.model ? String(raw.model).trim() : undefined,
//         yearOfManufacture:
//             raw.yearOfManufacture !== undefined && raw.yearOfManufacture !== ""
//                 ? Number(raw.yearOfManufacture)
//                 : undefined,
//         fuelType: raw.fuelType ? String(raw.fuelType).trim() : undefined,
//         transmission: raw.transmission ? String(raw.transmission).trim() : undefined,
//         mileage:
//             raw.mileage !== undefined && raw.mileage !== ""
//                 ? Number(raw.mileage)
//                 : undefined,
//         engineSize: raw.engineSize ? String(raw.engineSize).trim() : undefined,
//         isRegistered:
//             raw.isRegistered !== undefined && raw.isRegistered !== ""
//                 ? raw.isRegistered === true || raw.isRegistered === "true"
//                 : undefined,
//         exchangePossible:
//             raw.exchangePossible !== undefined && raw.exchangePossible !== ""
//                 ? raw.exchangePossible === true || raw.exchangePossible === "true"
//                 : false,
//         keyFeatures,
//     };
// };

// export const createProduct = async (req, res, next) => {
//     try {
//         const {
//             name,
//             description,
//             price,
//             phoneNumber,
//             whatsappNumber,
//             category,
//             productType,
//             region,
//             district,
//             location,
//             delivery,
//             warranty,
//             brand,
//             color,
//             condition,
//             carDetails
//         } = req.body;

//         const sellerId = req.user?._id;

//         if (!sellerId) {
//             if (req.files && req.files.length > 0) {
//                 for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
//             }
//             return res.status(401).json({ success: false, message: "Unauthorized: Missing user session." });
//         }

//         // 1. Core Field Presence Guard
//         if (!name || !description || !price || !phoneNumber || !category || !productType || !region || !district || !location || !condition) {
//             if (req.files && req.files.length > 0) {
//                 for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
//             }
//             return res.status(400).json({ success: false, message: "All required text fields must be provided." });
//         }

//         const cleanPhone = phoneNumber.trim().replace(/\s+/g, '');
//         if (!/^0\d{9}$/.test(cleanPhone)) {
//             if (req.files && req.files.length > 0) {
//                 for (const file of req.files) {
//                     await fsPromises.unlink(file.path).catch(() => { });
//                 }
//             }
//             return res.status(400).json({
//                 success: false,
//                 message: "Invalid Phone Number. It must be exactly 10 digits long and start with 0 (e.g., 0244000000)."
//             });
//         }

//         let cleanWhatsapp;
//         if (whatsappNumber && String(whatsappNumber).trim()) {
//             cleanWhatsapp = String(whatsappNumber).trim().replace(/\s+/g, '');
//             if (!/^0\d{9}$/.test(cleanWhatsapp)) {
//                 if (req.files && req.files.length > 0) {
//                     for (const file of req.files) {
//                         await fsPromises.unlink(file.path).catch(() => { });
//                     }
//                 }
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid WhatsApp Number. It must be exactly 10 digits long and start with 0 (e.g., 0244000000)."
//                 });
//             }
//         }

//         if (!req.files || req.files.length === 0) {
//             return res.status(400).json({ success: false, message: "At least one image file is required" });
//         }

//         let imageUrls = [];
//         try {
//             const uploadPromises = req.files.map(async (file) => {
//                 const normalizedPath = file.path.replace(/\\/g, '/');
//                 return await cloudinary.uploader.upload(normalizedPath, {
//                     folder: "products",
//                     upload_preset: "images"
//                 });
//             });

//             const uploadResults = await Promise.all(uploadPromises);
//             imageUrls = uploadResults.map((result) => result.secure_url);
//         } catch (uploadError) {
//             if (req.files) {
//                 for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
//             }
//             throw uploadError;
//         }

//         for (const file of req.files) {
//             await fsPromises.unlink(file.path).catch((err) =>
//                 console.error("Failed to delete local temp file:", err.message)
//             );
//         }

//         let parsedDelivery;
//         if (delivery) {
//             parsedDelivery = typeof delivery === 'string' ? JSON.parse(delivery) : delivery;
//         }

//         const parsedCarDetails = parseCarDetails(carDetails);

//         const product = await Product.create({
//             seller: sellerId,
//             name: name.trim(),
//             description: description.trim(),
//             price: parseFloat(price),
//             phoneNumber: cleanPhone,
//             whatsappNumber: cleanWhatsapp || undefined,
//             productType,
//             region,
//             district,
//             location: location.trim(),
//             category,
//             images: imageUrls,
//             delivery: parsedDelivery,
//             warranty: warranty ? warranty.trim() : undefined,
//             brand: brand ? brand.trim() : undefined,
//             color: color ? color.trim() : undefined,
//             condition,
//             carDetails: parsedCarDetails,
//         });

//         return res.status(201).json({
//             success: true,
//             message: "Product submitted and is pending admin review before publishing.",
//             product,
//         });

//     } catch (error) {
//         console.error("Error Creating Product:", error);

//         if (req.files && req.files.length > 0) {
//             for (const file of req.files) {
//                 await fsPromises.unlink(file.path).catch(() => { });
//             }
//         }

//         next(error);
//     }
// };

// export const getFilteredProducts = async (req, res, next) => {
//     try {
//         const { search, region, category, condition, priceMin, priceMax } = req.query;

//         let query = { moderationStatus: "approved" };


//         if (search) {
//             query.name = { $regex: search, $options: "i" };
//         }

//         if (region) {
//             query.region = region;
//         }

//         if (category) {
//             query.category = category;
//         }

//         if (condition) {
//             query.condition = condition;
//         }

//         if (priceMin || priceMax) {
//             query.price = {};
//             if (priceMin) query.price.$gte = Number(priceMin); // Greater than or equal to
//             if (priceMax) query.price.$lte = Number(priceMax); // Less than or equal to
//         }


//         const products = await Product.find(query).sort({ createdAt: -1 });


//         return res.status(200).json({
//             success: true,
//             count: products.length,
//             data: products
//         });

//     } catch (error) {
//         next(error)
//     }
// }
// export const getProducts = async (req, res, next) => {
//     try {
//         const page = parseInt(req.query.page) || 1;
//         const limit = parseInt(req.query.limit) || 10;
//         const skip = (page - 1) * limit;

//         const filter = { moderationStatus: "approved" };

//         if (req.query.isAvailable === "true") {
//             filter.isAvailable = true;
//         } else if (req.query.isAvailable === "false") {
//             filter.isAvailable = false;
//         } else {
//             filter.isAvailable = true;
//         }

//         // 1. Text Search Filter (Handles names or descriptions)
//         if (req.query.search) {
//             filter.$text = {
//                 $search: String(req.query.search)
//             };
//         }

//         // 2. Marketplace Classification Selectors (Leverages indexed keys)
//         if (req.query.category) filter.category = String(req.query.category).toLowerCase();
//         if (req.query.productType) filter.productType = String(req.query.productType).toLowerCase();
//         if (req.query.region) filter.region = String(req.query.region);
//         if (req.query.district) filter.district = String(req.query.district);
//         if (req.query.condition) filter.condition = String(req.query.condition);

//         // 3. Price-Range Comparison Sliders
//         if (req.query.minPrice || req.query.maxPrice) {
//             filter.price = {};
//             if (req.query.minPrice) filter.price.$gte = parseFloat(req.query.minPrice);
//             if (req.query.maxPrice) filter.price.$lte = parseFloat(req.query.maxPrice);
//         }

//         // 4. Vehicle / Car Specification Filters
//         if (req.query.fuelType) {
//             filter["carDetails.fuelType"] = String(req.query.fuelType).trim();
//         }
//         if (req.query.transmission) {
//             filter["carDetails.transmission"] = String(req.query.transmission).trim();
//         }
//         if (req.query.maxMileage !== undefined && req.query.maxMileage !== "") {
//             const maxKm = Number(req.query.maxMileage);
//             if (!Number.isNaN(maxKm)) {
//                 filter["carDetails.mileage"] = { $lte: maxKm };
//             }
//         }
//         if (req.query.minYear || req.query.maxYear) {
//             filter["carDetails.yearOfManufacture"] = {};
//             if (req.query.minYear) {
//                 const minYr = parseInt(req.query.minYear, 10);
//                 if (!Number.isNaN(minYr)) filter["carDetails.yearOfManufacture"].$gte = minYr;
//             }
//             if (req.query.maxYear) {
//                 const maxYr = parseInt(req.query.maxYear, 10);
//                 if (!Number.isNaN(maxYr)) filter["carDetails.yearOfManufacture"].$lte = maxYr;
//             }
//             if (Object.keys(filter["carDetails.yearOfManufacture"]).length === 0) {
//                 delete filter["carDetails.yearOfManufacture"];
//             }
//         }
//         if (req.query.isRegistered === "true" || req.query.isRegistered === "false") {
//             filter["carDetails.isRegistered"] = req.query.isRegistered === "true";
//         }
//         if (req.query.exchangePossible === "true") {
//             filter["carDetails.exchangePossible"] = true;
//         }

//         // 5. Run database requests concurrently to maximize throughput performance
//         const [products, totalProducts] = await Promise.all([
//             Product.find(filter)
//                 .sort({ createdAt: -1 })
//                 .skip(skip)
//                 .limit(limit)
//                 .populate("seller", "firstName lastName profilePicture")
//                 .populate({
//                     path: "comments",
//                     populate: {
//                         path: "user",
//                         select: "firstName lastName profilePicture"
//                     }
//                 }).lean(),
//             Product.countDocuments(filter)
//         ]);

//         return res.status(200).json({
//             success: true,
//             products,
//             pagination: {
//                 totalProducts,
//                 currentPage: page,
//                 totalPages: Math.ceil(totalProducts / limit),
//                 hasNextPage: skip + products.length < totalProducts
//             }
//         });

//     } catch (error) {
//         next(error);
//     }
// };

// export const getProduct = async (req, res, next) => {
//     try {
//         const { productId } = req.params;

//         const userProduct = await Product.findById(productId)
//             .populate("seller", "firstName lastName profilePicture")
//             .populate({
//                 path: "comments",
//                 populate: {
//                     path: "user",
//                     select: "firstName lastName profilePicture"
//                 }
//             });

//         if (!userProduct) {
//             return res.status(404).json({ success: false, message: "Product not found." });
//         }

//         const sellerId = userProduct.seller?._id?.toString() || userProduct.seller?.toString();
//         const isOwner = req.user && sellerId === req.user._id.toString();
//         const isAdmin = req.user?.role === "admin";

//         if (
//             userProduct.moderationStatus &&
//             userProduct.moderationStatus !== "approved" &&
//             !isOwner &&
//             !isAdmin
//         ) {
//             return res.status(404).json({
//                 success: false,
//                 message: "This product is currently under review or unavailable.",
//             });
//         }

//         // Increment view count only for approved listings viewed by non-owners
//         if (!isOwner && (!userProduct.moderationStatus || userProduct.moderationStatus === "approved")) {
//             Product.findByIdAndUpdate(productId, { $inc: { views: 1 } }, { timestamps: false }).catch(() => {});
//         }

//         return res.status(200).json({
//             success: true,
//             product: userProduct,
//         });
//     } catch (error) {
//         next(error);
//     }
// };

// export const getUserProducts = async (req, res, next) => {
//     try {

//         const databaseUser = req.user;

//         if (!databaseUser) {
//             return res.status(404).json({ success: false, error: "User Not Found" });
//         }

//         // 2. Query products using the cleanly available database User ID
//         const products = await Product.find({ seller: databaseUser._id })
//             .sort({ createdAt: -1 })
//             .populate("seller", "firstName lastName profilePicture")
//             .populate({
//                 path: "comments",
//                 populate: {
//                     path: "user",
//                     select: "firstName lastName profilePicture"
//                 }
//             });

//         return res.status(200).json({ success: true, products });

//     } catch (error) {
//         console.error("Error Fetching User Products:", error);
//         next(error);
//     }
// // };
// export const updateProduct = async (req, res, next) => {
//     try {
//         const {
//             name,
//             description,
//             price,
//             phoneNumber,
//             whatsappNumber,
//             category,
//             productType,
//             region,
//             district,
//             location,
//             warranty,
//             brand,
//             color,
//             delivery,
//             condition,
//             carDetails,
//             existingImages
//         } = req.body;

//         const { id } = req.params;
//         const databaseUser = req.user;

//         if (!databaseUser) {
//             if (req.files) {
//                 for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
//             }
//             return res.status(401).json({ success: false, message: "Unauthorized: Session missing." });
//         }

//         const product = await Product.findById(id);
//         if (!product) {
//             if (req.files) {
//                 for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
//             }
//             return res.status(404).json({ success: false, message: "Product Not Found" });
//         }

//         const isOwner = product.seller.equals(databaseUser._id);
//         const isAdmin = databaseUser.role === "admin";

//         if (!isOwner && !isAdmin) {
//             if (req.files) {
//                 for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
//             }
//             return res.status(403).json({
//                 success: false,
//                 message: "Forbidden: You do not have permission to modify this product."
//             });
//         }

//         if (name) product.name = name.trim();
//         if (description) product.description = description.trim();
//         if (price !== undefined) product.price = parseFloat(price);

//         if (phoneNumber !== undefined) {
//             const cleanPhone = phoneNumber.trim().replace(/\s+/g, '');
//             if (!/^0\d{9}$/.test(cleanPhone)) {
//                 if (req.files) {
//                     for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
//                 }
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid Phone Number. It must be 10 digits starting with 0."
//                 });
//             }
//             product.phoneNumber = cleanPhone;
//         }

//         if (whatsappNumber !== undefined) {
//             const cleanWhatsapp = whatsappNumber.trim().replace(/\s+/g, '');
//             if (cleanWhatsapp && !/^0\d{9}$/.test(cleanWhatsapp)) {
//                 if (req.files) {
//                     for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
//                 }
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid WhatsApp Number. It must be 10 digits starting with 0."
//                 });
//             }
//             product.whatsappNumber = cleanWhatsapp || undefined;
//         }

//         if (category) product.category = category;
//         if (productType) product.productType = productType;
//         if (region) product.region = region;
//         if (district) product.district = district;
//         if (location) product.location = location;
//         if (condition) product.condition = condition;

//         if (warranty !== undefined) product.warranty = warranty;
//         if (brand !== undefined) product.brand = brand;
//         if (color !== undefined) product.color = color;

//         if (delivery !== undefined) {
//             product.delivery = typeof delivery === 'string' ? JSON.parse(delivery) : delivery;
//         }

//         if (carDetails !== undefined) {
//             product.carDetails = parseCarDetails(carDetails);
//         }

//         let parsedExisting = [];
//         if (existingImages !== undefined) {
//             if (typeof existingImages === 'string') {
//                 try {
//                     const parsed = JSON.parse(existingImages);
//                     parsedExisting = Array.isArray(parsed) ? parsed : [parsed].filter(Boolean);
//                 } catch {
//                     parsedExisting = [existingImages].filter(Boolean);
//                 }
//             } else if (Array.isArray(existingImages)) {
//                 parsedExisting = existingImages;
//             }
//         }

//         let finalImages = [...parsedExisting];
//         const imagesToDelete = product.images.filter(imgUrl => !parsedExisting.includes(imgUrl));

//         for (const imgUrl of imagesToDelete) {
//             try {
//                 const urlParts = imgUrl.split('/');
//                 const fileNameWithExtension = urlParts[urlParts.length - 1];
//                 const publicId = `products/${fileNameWithExtension.split('.')[0]}`;
//                 await cloudinary.uploader.destroy(publicId);
//             } catch (cloudinaryErr) {
//                 console.error("Failed to delete unused asset from Cloudinary:", cloudinaryErr.message);
//             }
//         }

//         if (req.files && req.files.length > 0) {
//             const totalImageCount = finalImages.length + req.files.length;
//             if (totalImageCount > 3) {
//                 for (const file of req.files) await fsPromises.unlink(file.path).catch(() => { });
//                 return res.status(400).json({
//                     success: false,
//                     message: `Maximum 3 images allowed. You have ${finalImages.length} active images and tried adding ${req.files.length} more.`
//                 });
//             }

//             const uploadPromises = req.files.map((file) => {
//                 const normalizedPath = file.path.replace(/\\/g, '/');
//                 return cloudinary.uploader.upload(normalizedPath, {
//                     folder: "products",
//                     upload_preset: "images"
//                 });
//             });

//             const uploadResults = await Promise.all(uploadPromises);
//             const newImageUrls = uploadResults.map((result) => result.secure_url);

//             finalImages = [...finalImages, ...newImageUrls];

//             for (const file of req.files) {
//                 await fsPromises.unlink(file.path).catch((err) =>
//                     console.error("Failed to delete local temp file:", err.message)
//                 );
//             }
//         }

//         product.images = finalImages;

//         // Require admin re-approval whenever a seller edits their product
//         if (!isAdmin) {
//             product.moderationStatus = "pending";
//             product.rejectionReason = "";
//             product.reviewedAt = null;
//         }

//         await product.save();
//         return res.status(200).json({
//             success: true,
//             message: isAdmin
//                 ? "Product updated successfully."
//                 : "Product updated and submitted for admin review.",
//             product,
//         });

//     } catch (error) {
//         console.error("Error Updating Product:", error);
//         if (req.files) {
//             for (const file of req.files) {
//                 await fsPromises.unlink(file.path).catch(() => { });
//             }
//         }
//         next(error);
//     }
// };

// export const deleteProduct = async (req, res, next) => {
//     try {
//         const { id } = req.params;

//         const databaseUser = req.user;

//         if (!databaseUser) {
//             return res.status(401).json({ success: false, message: "Unauthorized: User session missing." });
//         }


//         const product = await Product.findById(id);
//         if (!product) {
//             return res.status(404).json({ success: false, message: "Product Not Found" });
//         }

//         const isOwner = product.seller.equals(databaseUser._id);
//         const isAdmin = databaseUser.role === "admin";

//         if (!isOwner && !isAdmin) {
//             return res.status(403).json({
//                 success: false,
//                 message: "Forbidden: You do not have permission to delete this product."
//             });
//         }

//         if (product.images && product.images.length > 0) {
//             const deletePromises = product.images.map((imageUrl) => {
//                 const parts = imageUrl.split("/upload/");
//                 if (parts.length > 1) {
//                     const pathAfterUpload = parts[1].replace(/^v\d+\//, "");
//                     const publicId = pathAfterUpload.split(".")[0];

//                     return cloudinary.uploader.destroy(publicId);
//                 }
//             });

//             await Promise.all(deletePromises.filter(Boolean));
//         }

//         await Product.findByIdAndDelete(id);

//         return res.status(200).json({ success: true, message: "Product Deleted Successfully" });

//     } catch (error) {
//         console.error("Error Deleting Product:", error);
//         next(error);
//     }
// };

// export const toggleAvailability = async (req, res, next) => {
//     try {
//         const { productId } = req.params;


//         if (!req.user || !req.user._id) {
//             return res.status(401).json({ success: false, message: "Authentication failed. Token missing or invalid." });
//         }

//         const userId = req.user._id.toString();

//         const product = await Product.findById(productId);

//         if (!product) {
//             return res.status(404).json({ success: false, message: "Product listing not found." });
//         }

//         if (product.seller.toString() !== userId) {
//             return res.status(403).json({ success: false, message: "Action denied. You do not own this listing." });
//         }

//         product.isAvailable = !product.isAvailable;
//         await product.save();

//         return res.status(200).json({
//             success: true,
//             message: `Product successfully marked as ${product.isAvailable ? "available" : "unavailable"}.`,
//             product
//         });
//     } catch (error) {
//         next(error)
//     }
// };

// export const getTrendingProducts = async (req, res, next) => {
//     try {
//         const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 20);
//         const matchStage = {
//             moderationStatus: "approved",
//             isAvailable: true,
//         };

//         if (req.query.region) {
//             matchStage.region = String(req.query.region);
//         }

//         const trendingProducts = await Product.aggregate([
//             { $match: matchStage },
//             {
//                 $addFields: {
//                     ageInHours: {
//                         $divide: [{ $subtract: [new Date(), "$createdAt"] }, 1000 * 60 * 60],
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
//             { $limit: limit },
//         ]);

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
// // export const getTrendingProducts = async (req, res, next) => {
// //     try {
// //         const limit = Math.min(parseInt(req.query.limit, 10) || 10, 20);
// //         const now = new Date();
// //         const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

// //         const baseMatch = {
// //             moderationStatus: "approved",
// //             isAvailable: true,
// //         };

// //         if (req.query.region) {
// //             baseMatch.region = String(req.query.region);
// //         }

// //         const buildTrendingPipeline = (matchCondition, resultLimit) => [
// //             { $match: matchCondition },
// //             {
// //                 $addFields: {
// //                     ageInHours: {
// //                         $max: [
// //                             0,
// //                             {
// //                                 $divide: [
// //                                     { $subtract: [now, "$createdAt"] },
// //                                     1000 * 60 * 60,
// //                                 ],
// //                             },
// //                         ],
// //                     },
// //                     engagementScore: {
// //                         $add: [
// //                             { $ifNull: ["$views", 0] },
// //                             { $multiply: [{ $ifNull: ["$wishlistCount", 0] }, 4] },
// //                             { $multiply: [{ $ifNull: ["$contactClicks", 0] }, 5] },
// //                         ],
// //                     },
// //                 },
// //             },
// //             {
// //                 $addFields: {
// //                     trendingScore: {
// //                         $divide: [
// //                             { $add: ["$engagementScore", 10] },
// //                             { $pow: [{ $add: [{ $divide: ["$ageInHours", 24] }, 2] }, 1.2] },
// //                         ],
// //                     },
// //                 },
// //             },
// //             { $sort: { trendingScore: -1, createdAt: -1 } },
// //             { $limit: resultLimit },
// //             {
// //                 $project: {
// //                     ageInHours: 0,
// //                     engagementScore: 0,
// //                     trendingScore: 0,
// //                 },
// //             },
// //         ];

// //         // 1. Primary query: last 30 days
// //         let trendingProducts = await Product.aggregate(
// //             buildTrendingPipeline(
// //                 { ...baseMatch, createdAt: { $gte: thirtyDaysAgo } },
// //                 limit
// //             )
// //         );

// //         // 2. Fallback query: backfill with older listings if under limit
// //         if (trendingProducts.length < limit) {
// //             const remaining = limit - trendingProducts.length;
// //             const excludedIds = trendingProducts.map((item) => item._id);

// //             const fallbackProducts = await Product.aggregate(
// //                 buildTrendingPipeline(
// //                     {
// //                         ...baseMatch,
// //                         _id: { $nin: excludedIds },
// //                         createdAt: { $lt: thirtyDaysAgo },
// //                     },
// //                     remaining
// //                 )
// //             );

// //             trendingProducts = [...trendingProducts, ...fallbackProducts];
// //         }

// //         await Product.populate(trendingProducts, {
// //             path: "seller",
// //             select: "firstName lastName profilePicture",
// //         });

// //         return res.status(200).json({
// //             success: true,
// //             products: trendingProducts,
// //         });
// //     } catch (error) {
// //         next(error);
// //     }
// // };
// export const incrementContactClick = async (req, res, next) => {
//     try {
//         const { id } = req.params;
//         const userId = req.user?._id?.toString();

//         const product = await Product.findById(id).select("seller moderationStatus");
//         if (!product) {
//             return res.status(404).json({ success: false, message: "Product not found" });
//         }

//         const isOwner = userId && product.seller?.toString() === userId;
//         const isApproved = !product.moderationStatus || product.moderationStatus === "approved";

//         if (!isOwner && isApproved) {
//             await Product.findByIdAndUpdate(
//                 id,
//                 { $inc: { contactClicks: 1 } },
//                 { timestamps: false }
//             );
//         }

//         return res.status(200).json({ success: true });
//     } catch (error) {
//         next(error);
//     }
// };




