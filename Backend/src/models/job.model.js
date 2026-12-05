import mongoose from "mongoose";
import { promoSchemaFields } from "./shared/promoFields.js";
const jobSchema = new mongoose.Schema({
    employer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User", 
        required: true
    },
    companyName: {
        type: String,
        required: true,
        trim: true
    },
    jobImage: {
        type: String,
        required:true, 
        trim: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    category: {
        type: String,
        required: true,
        trim: true,
        lowercase: true 
    },
    jobType: {
        type: String, 
        required: true,
        trim: true,
        lowercase: true 
    },
    workMode: {
        type: String,
        required: true,
        trim: true,
        enum: {
            values: ['On-site', 'Remote', 'Hybrid'],
            message: '{VALUE} is not a valid work mode'
        }
    },
    salary: {
        min: { type: Number, min: 0 },
        max: { type: Number, min: 0 },
        currency: { type: String, default: "GHS", trim: true } 
    },
    phoneNumber: {
        type: String,
        trim: true
    },
    emailForApplications: {
        type: String,
        trim: true,
        lowercase: true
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
    requirements: {
        type: [String], 
        default: []
    },
    responsibilities: {
        type: [String], 
        default: []
    },
    benefits: {
        type: [String], 
        default: []
    },
    applications: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Application" 
        }
    ],
    applicationDeadline: {
        type: Date
    },
    isOpen: {
        type: Boolean,
        default: true,   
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
      // Promo & Paystack Placement Fields
        ...promoSchemaFields,
}, { timestamps: true });

jobSchema.index({ promoPriority: -1, createdAt: -1 });
jobSchema.index({ isOpen: 1 });
jobSchema.index({ region: 1, district: 1 });
jobSchema.index({ category: 1 });
jobSchema.index({ workMode: 1 });

jobSchema.index({ title: 'text', companyName: 'text', description: 'text' });


export const Job = mongoose.model("Job", jobSchema);
