import mongoose from "mongoose";
import { promoSchemaFields } from "./shared/promoFileds.js";
const workExperienceSchema = new mongoose.Schema({
    companyName: { type: String, required: true, trim: true },
    jobTitle: { type: String, required: true, trim: true },
    location: { type: String, trim: true },
    startDate: { type: Date, required: true },
    endDate: {
        type: Date,
        validate: {
            validator: function (value) {
                const subdoc = this.ownerDocument ? this : this.parent();
                const startTS = subdoc.startDate ? new Date(subdoc.startDate).getTime() : null;
                const endTS = value ? new Date(value).getTime() : null;

                if (subdoc.isCurrentJob && value) return false;
                if (!subdoc.isCurrentJob && !value) return false;
                if (endTS && startTS && endTS < startTS) return false;
                return true;
            },
            message: "End date is required if not your current job, and must be after the start date."
        }
    },
    isCurrentJob: { type: Boolean, default: false },
    description: { type: String, trim: true }
});

const educationSchema = new mongoose.Schema({
    schoolName: { type: String, required: true, trim: true },
    degree: { type: String, required: true, trim: true },
    fieldOfStudy: { type: String, trim: true },
    startDate: { type: Date, required: true },
    endDate: {
        type: Date,
        validate: {
            validator: function (value) {
                const subdoc = this.ownerDocument ? this : this.parent();
                
                const startTS = subdoc.startDate ? new Date(subdoc.startDate).getTime() : null;
                const endTS = value ? new Date(value).getTime() : null;

                if (subdoc.isCurrentEducation && value) return false;
                if (!subdoc.isCurrentEducation && !value) return false;
                if (endTS && startTS && endTS < startTS) return false;
                return true;
            },
            message: "End date is required if you are no longer studying here, and must be after the start date."
        }
    },
    isCurrentEducation: { type: Boolean, default: false }
});


const jobSeekerProfileSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },
    profilePicture: { type: String, trim: true },
    professionalHeadline: {
        type: String,
        trim: true,
        required: [true, "Please add a professional headline summarizing your role"]
    },
    bio: { type: String, trim: true },
    skills: { type: [String], default: [] },
    experience: [workExperienceSchema],
    education: [educationSchema],
    resumeUrl: { type: String, trim: true },
    region: { type: String, trim: true, index: true },
    district: { type: String, trim: true, index: true },
    location: { type: String, trim: true, default: "" },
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
      category: {
        type: String,
        required: [true, "Job category is required"],
        trim: true,
        lowercase: true,
        index: true
    },
    seekJobType: {
        type: String,
        required: [true, "Job type is required"],
        trim: true,
        lowercase: true,
        index: true
    },
    workMode: {
        type: String,
        enum: ["On-site", "Remote", "Hybrid"],
        default: "On-site",
        index: true,
    },
    preferredJobTypes: {
        type: [String],
        enum: ["Full-time", "Part-time", "Contract", "Remote", "Internship", "Hybrid"],
        default: []
    },
    expectedSalary: {
        min: { type: Number, min: 0 },
        currency: { type: String, default: "GHS" }
    },
    isSearchingForJob: {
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
      // Promo & Paystack Placement Fields
        ...promoSchemaFields,
}, { timestamps: true });

jobSeekerProfileSchema.index({ promoPriority: -1, updatedAt: -1 });


jobSeekerProfileSchema.index({ region: 1, district: 1 });

jobSeekerProfileSchema.index(
    { skills: 'text', professionalHeadline: 'text', bio: 'text' },
    { weights: { skills: 10, professionalHeadline: 5, bio: 1 } }
);
jobSeekerProfileSchema.index({ isSearchingForJob: 1, category: 1, seekJobType: 1 });


export const JobSeekerProfile = mongoose.model("JobSeekerProfile", jobSeekerProfileSchema);
