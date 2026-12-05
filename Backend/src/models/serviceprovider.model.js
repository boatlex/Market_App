import mongoose from "mongoose";
import { promoSchemaFields } from "./shared/promoFields.js";

const serviceProviderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    businessName: {
        type: String,
        trim: true,
        required: [true, "Please add a business or trade name"]
    },
    category: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    serviceType: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    pricing: {
        rate: { type: Number, required: true, min: 0 },
        basis: {
            type: String,
            required: true,
            enum: ["per hour", "per day", "per Week", "per month", "quarterly", "fixed project", "contact for quote"]
        },
        currency: { type: String, default: "GHS", trim: true }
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
            message: props => `${props.value} is not a valid 10-digit phone number!`
        }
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
    portfolioImages: [
        {
            type: String
        }
    ],
    availabilityStatus: {
        type: String,
        default: "Available",
        enum: ["Available", "Busy", "Away"]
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
    isVerifiedProvider: {
        type: Boolean,
        default: false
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

    // Promo & Paystack Placement Fields
    ...promoSchemaFields,

}, { timestamps: true });

serviceProviderSchema.index({ promoPriority: -1, createdAt: -1 });
serviceProviderSchema.index({ region: 1, district: 1 });
serviceProviderSchema.index({ businessName: 'text', serviceType: 'text', description: 'text' });

export const ServiceProvider = mongoose.model("ServiceProvider", serviceProviderSchema);
