import mongoose from "mongoose";
import { promoSchemaFields } from "./shared/promoFileds.js";

import {
    carDetailsSchema,
    shoeDetailsSchema,
    bagDetailsSchema,
    watchDetailsSchema,
    dressDetailsSchema,
    shirtDetailsSchema
} from "./schemas/productSubShemas.js";
import {
    computingDetailsSchema,
    mobileDeviceDetailsSchema,
    tvAudioDetailsSchema,
    cameraConsoleDetailsSchema,
    techAccessoryDetailsSchema,
    motorcycleDetailsSchema,
    vehiclePartDetailsSchema,
    heavyEquipmentDetailsSchema,
    propertyDetailsSchema,
    landDetailsSchema,
    applianceDetailsSchema,
    furnitureHomeDetailsSchema,
    clothingDetailsSchema,
    watchJewelryDetailsSchema,
    beautyFragranceDetailsSchema,
    healthWellnessDetailsSchema,
    petAnimalDetailsSchema,
    petSupplyDetailsSchema,
    agroFoodDetailsSchema,
    kidsBabyDetailsSchema,
    sportsOutdoorDetailsSchema,
    mediaArtDetailsSchema,
} from "./schemas/categorySubSchemas.js";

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
    "serviceDetails"
];
const VALID_PRODUCT_CONDITIONS = [
    // Standard Product Conditions
    "New",
    "Refurbished",
    "Home-used",
    "Used - Like New",
    "Used - Good",
    "Used - Fair",

    // Food Source / Condition Options
    "Fresh from Farm",
    "Local",
    "Imported",
    "Frozen / Chilled",
    "Dried / Smoked",
    "Processed / Packaged",
    "Organic / Chemical-Free",
];

const productSchema = new mongoose.Schema({
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    maxPrice: {
        type: Number,
        min: 0,
    },
    priceType: {
        type: String,
        enum: ["fixed", "range", "contact"],
        default: "fixed",
    },

    phoneNumber: {
        type: String,
        required: [true, "Phone number is a mandatory field."],
        trim: true,
        validate: {
            validator: function (v) {
                return /^0\d{9}$/.test(v);
            },
            message: props => `${props.value} is not a valid 10-digit phone number!`
        }
    },
    whatsappNumber: {
        type: String,
        trim: true,
        validate: {
            validator: function (v) {
                if (!v) return true;
                return /^0\d{9}$/.test(v);
            },
            message: props => `${props.value} is not a valid 10-digit WhatsApp number!`
        }
    },
    category: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    productType: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    subSubCategory: {
        type: String,
        trim: true,
        lowercase: true,
        default: ""
    },
    region: {
        type: String,
        required: true,
        trim: true
    },
    district: {
        type: String,
        required: true,
        trim: true
    },
    location: {
        type: String,
        required: true,
        trim: true
    },
    images: {
        type: [String],
        validate: {
            validator: function (v) {
                return Array.isArray(v) && v.length > 0;
            },
            message: "A product must have at least one image."
        }
    },
    delivery: {
        from: { type: Date },
        to: { type: Date }
    },
    warranty: {
        type: String,
        trim: true
    },
    brand: {
        type: String,
        trim: true
    },
    color: {
        type: String,
        trim: true
    },
    condition: {
        type: String,
        trim: true,
        enum: {
            values: VALID_PRODUCT_CONDITIONS,
            message: "{VALUE} is not a valid product condition",
        },
    },
    conditions: {
        type: [String],
        default: [],
        validate: {
            validator: function (arr) {
                if (!Array.isArray(arr)) return true;
                return arr.every((val) => VALID_PRODUCT_CONDITIONS.includes(val));
            },
            message: "One or more selected product conditions are invalid.",
        },
    },


    // ==========================================
    // SPECIFIC ITEM SUBSCHEMAS
    // ==========================================
    carDetails: {
        type: carDetailsSchema,
        default: undefined
    },
    shoeDetails: {
        type: shoeDetailsSchema,
        default: undefined
    },
    bagDetails: {
        type: bagDetailsSchema,
        default: undefined
    },
    watchDetails: {
        type: watchDetailsSchema,
        default: undefined
    },
    dressDetails: {
        type: dressDetailsSchema,
        default: undefined
    },
    shirtDetails: {
        type: shirtDetailsSchema,
        default: undefined
    },

    // ==========================================
    // CATEGORY-WIDE SUBSCHEMAS
    // ==========================================
    computingDetails: {
        type: computingDetailsSchema,
        default: undefined
    },
    mobileDeviceDetails: {
        type: mobileDeviceDetailsSchema,
        default: undefined
    },
    tvAudioDetails: {
        type: tvAudioDetailsSchema,
        default: undefined
    },
    cameraConsoleDetails: {
        type: cameraConsoleDetailsSchema,
        default: undefined
    },
    techAccessoryDetails: {
        type: techAccessoryDetailsSchema,
        default: undefined
    },
    motorcycleDetails: {
        type: motorcycleDetailsSchema,
        default: undefined
    },
    vehiclePartDetails: {
        type: vehiclePartDetailsSchema,
        default: undefined
    },
    heavyEquipmentDetails: {
        type: heavyEquipmentDetailsSchema,
        default: undefined
    },
    propertyDetails: {
        type: propertyDetailsSchema,
        default: undefined
    },
    landDetails: {
        type: landDetailsSchema,
        default: undefined
    },
    applianceDetails: {
        type: applianceDetailsSchema,
        default: undefined
    },
    furnitureHomeDetails: {
        type: furnitureHomeDetailsSchema,
        default: undefined
    },
    clothingDetails: {
        type: clothingDetailsSchema,
        default: undefined
    },
    watchJewelryDetails: {
        type: watchJewelryDetailsSchema,
        default: undefined
    },
    beautyFragranceDetails: {
        type: beautyFragranceDetailsSchema,
        default: undefined
    },
    healthWellnessDetails: {
        type: healthWellnessDetailsSchema,
        default: undefined
    },
    petAnimalDetails: {
        type: petAnimalDetailsSchema,
        default: undefined
    },
    petSupplyDetails: {
        type: petSupplyDetailsSchema,
        default: undefined
    },
    agroFoodDetails: {
        type: agroFoodDetailsSchema,
        default: undefined
    },
    kidsBabyDetails: {
        type: kidsBabyDetailsSchema,
        default: undefined
    },
    sportsOutdoorDetails: {
        type: sportsOutdoorDetailsSchema,
        default: undefined
    },
    mediaArtDetails: {
        type: mediaArtDetailsSchema,
        default: undefined
    },

    comments: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Comment",
        }
    ],
    isAvailable: {
        type: Boolean,
        default: true,
        index: true
    },
    averageRating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5
    },
    totalReviews: {
        type: Number,
        default: 0
    },
    moderationStatus: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending",
        index: true,
    },
    rejectionReason: {
        type: String,
        trim: true,
        default: "",
    },
    reviewedAt: {
        type: Date,
    },
    views: {
        type: Number,
        default: 0
    },
    wishlistCount: {
        type: Number,
        default: 0
    },
    contactClicks: {
        type: Number,
        default: 0
    },

    allowsBulk: {
        type: Boolean,
        default: false,
    },
    bulkOptions: [
        {
            quantity: { type: Number, required: true, min: 2 },
            price: { type: Number, required: true, min: 0 },
            label: { type: String, trim: true },
        },
    ],


    // Promo & Paystack Placement Fields
    ...promoSchemaFields,

}, { timestamps: true });

productSchema.pre("validate", function () {
    const populatedKeys = ALL_DETAIL_KEYS.filter(
        (key) => this[key] !== undefined && this[key] !== null
    );

    if (populatedKeys.length > 1) {
        throw new Error(
            `A product cannot have multiple detail schemas: ${populatedKeys.join(", ")}`
        );
    }
});

// 1. Update text index to include subSubCategory for keyword searches
productSchema.index(
    { name: "text", subSubCategory: "text", description: "text" },
    { weights: { name: 10, subSubCategory: 8, description: 5 } }
);

// 2. PRIMARY COMBINED AD FEED FILTER
productSchema.index({ isAvailable: 1, region: 1, district: 1, category: 1, createdAt: -1 });

// 3. SPECIALIZED CATEGORY -> SUBCATEGORY -> SUB-SUBCATEGORY INDEX
productSchema.index({
    isAvailable: 1,
    category: 1,
    productType: 1,
    subSubCategory: 1,
    createdAt: -1,
});

// 4. FOODS MEASUREMENT & ORGANIC FILTERING INDEX
productSchema.index({
    isAvailable: 1,
    category: 1,
    productType: 1,
    "agroFoodDetails.unitOfMeasurement": 1,
    createdAt: -1,
});

// 5. PRICE RANGE SPECIFIC QUERY SCANNING
productSchema.index({ isAvailable: 1, price: 1, createdAt: -1 });

// 6. CAR FILTERING INDEX
productSchema.index({
    isAvailable: 1,
    category: 1,
    "carDetails.fuelType": 1,
    "carDetails.yearOfManufacture": -1,
});

// 7. PROPERTY FILTERING INDEX
productSchema.index({
    isAvailable: 1,
    category: 1,
    "propertyDetails.listingType": 1,
    "propertyDetails.bedrooms": 1,
});

productSchema.index({ region: 1, district: 1 });

productSchema.index({ moderationStatus: 1, isAvailable: 1, views: -1, createdAt: -1 });

export const Product = mongoose.model("Product", productSchema);
