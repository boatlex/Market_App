export type ApplicationStatus = 'Pending' | 'Reviewed' | 'Interviewing' | 'Hired' | 'Shortlisted' | 'Accepted';
export type WorkMode = 'On-site' | 'Remote' | 'Hybrid';
export type NotificationType = 'call_me_back' | 'make_an_offer' | 'comment' | 'reply' | 'like';
export type ReportTargetType = 'Product' | 'User' | 'Comment' | 'Service' | 'Job' | 'JobSeeker';
export type ReportReason = 'scam' | 'inappropriate_content' | 'fake_item' | 'harassment' | 'other';
export type ReportStatus = 'pending' | 'under_review' | 'resolved' | 'dismissed';
export type ReviewRating = 1 | 2 | 3 | 4 | 5;
export type PricingBasis = 'per hour' | 'per day' | 'per week' | 'per month' | 'quarterly' | 'fixed project' | 'contact for quote';
export type AvailabilityStatus = 'Available' | 'Busy' | 'Away';
export type FuelType = 'Petrol' | 'Diesel' | 'Electric (EV)' | 'Hybrid';
export type TransmissionType = 'Automatic' | 'Manual';
export type UserRole = 'user' | 'admin';
export type ProductCondition =
    | 'New'
    | 'Refurbished'
    | 'Home-used'
    | 'Used - Like New'
    | 'Used - Good'
    | 'Used - Fair';
export type PopulatedReportTarget =
    | Product
    | User
    | Comment
    | ServiceProvider
    | Job
    | JobSeekerProfile;
export type FeedbackCategory =
    | 'Bug Report'
    | 'Feature Request'
    | 'General Feedback'
    | 'Account & Billing';

export type FeedbackStatus = 'new' | 'reviewed' | 'resolved';


// Pre-Publish Listing Moderation Types
export type ListingModerationType = 'product' | 'provider' | 'job' | 'seek_job';
export type ModerationStatus = 'pending' | 'approved' | 'rejected';

export interface ModerationFields {
    moderationStatus?: ModerationStatus;
    rejectionReason?: string;
    reviewedAt?: string;
}

export type ModeratableListing = Product | ServiceProvider | Job | JobSeekerProfile;

export interface Application {
    _id: string;
    job: string;
    applicant: string;
    resume: string;
    coverLetter?: string;
    status: ApplicationStatus;
    notesByEmployer?: string;
    createdAt: string;
    updatedAt: string;
}

export interface Comment {
    _id: string;
    user: string | User;
    product: string;
    content: string;
    likes: string[];
    parentId: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface Conversation {
    _id: string;
    participants: string[];
    lastMessage?: string;
    createdAt: string;
    updatedAt: string;
}

export interface ISalary {
    min?: number;
    max?: number;
    currency: string;
}

export interface Job extends ModerationFields {
    _id: string;
    id: string;
    employer: string | User;
    companyName: string;
    companyLogo?: string;
    jobImage: string;
    title: string;
    description: string;
    category: string;
    jobType: string;
    workMode: WorkMode;
    salary: ISalary;
    phoneNumber?: string;
    emailForApplications?: string;
    region: string;
    district: string;
    location: string;
    requirements: string[];
    benefits: string[];
    applications: string[];
    applicationDeadline?: string;
    isOpen: boolean;
    averageRating: number;
    totalReviews: number;
    createdAt: string;
    updatedAt: string;
}

export interface WorkExperience {
    _id?: string;
    companyName: string;
    jobTitle: string;
    location?: string;
    startDate: string;
    endDate?: string;
    isCurrentJob: boolean;
    description?: string;
}

export interface Education {
    _id?: string;
    schoolName: string;
    degree: string;
    fieldOfStudy?: string;
    startDate: string;
    endDate?: string;
    isCurrentEducation: boolean;
}

export interface ExpectedSalary {
    min?: number;
    currency: string;
}

export interface JobSeekerProfile extends ModerationFields {
    _id: string;
    user: string | User;
    profilePicture?: string;
    professionalHeadline: string;
    bio?: string;
    category: string;
    seekJobType: string;
    skills: string[];
    experience: WorkExperience[];
    education: Education[];
    resumeUrl?: string;
    region: string;
    district: string;
    location?: string;
    phoneNumber: string;
    workMode: WorkMode;
    preferredJobTypes: string[];
    expectedSalary: ExpectedSalary;
    isSearchingForJob: boolean;
    averageRating: number;
    totalReviews: number;
    createdAt: string;
    updatedAt: string;
}

export interface ReplyMessage {
    _id: string;
    content?: string;
    attachment?: string;
    messageType: 'text' | 'image' | 'voice';
    senderId: {
        _id: string;
        firstName?: string;
        lastName?: string;
    } | string;
}

export interface Message {
    _id: string;
    conversationId: string;
    senderId: string;
    content?: string;
    attachment?: string;
    messageType: 'text' | 'image' | 'voice';
    voiceDuration?: number;
    read?: boolean;
    replyTo?: ReplyMessage | null;
    createdAt: string;
    updatedAt: string;
}

export interface Notification {
    _id: string;
    recipientId: string;
    senderId: string | User;
    type: NotificationType;
    itemDetails: string;
    productId?: string;
    isRead: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface DeliveryTimeline {
    from?: string;
    to?: string;
}


export interface CarDetails {
    model?: string;
    yearOfManufacture?: number;
    fuelType?: FuelType;
    transmission?: TransmissionType;
    mileage?: number;
    engineSize?: string;
    isRegistered?: boolean;
    exchangePossible?: boolean;
    keyFeatures?: string[];
}

export interface Product extends ModerationFields {
    _id: string;
    seller: string | User;
    name: string;
    description: string;
    price: number;
    phoneNumber: string;
    whatsappNumber?: string;
    category: string;
    productType: string;
    region: string;
    district: string;
    location: string;
    images: string[];
    delivery?: DeliveryTimeline;
    warranty?: string;
    brand?: string;
    color?: string;
    condition?: ProductCondition;
    carDetails?: CarDetails;
    comments: Comment[];
    isAvailable: boolean;
    views?: number;
    wishlistCount?: number;
    contactClicks?: number;
    averageRating: number;
    totalReviews: number;
    createdAt: string;
    updatedAt: string;
}

export interface Report {
    _id: string;
    reporterId: string | Pick<User, '_id' | 'firstName' | 'lastName' | 'email' | 'profilePicture'>;
    targetType: ReportTargetType;
    targetId: string | PopulatedReportTarget;
    reason: ReportReason;
    description?: string;
    status: ReportStatus;
    createdAt: string;
    updatedAt: string;
}

export interface ServiceProviderReview {
    _id: string;
    reviewer: string | User;
    provider: string | ServiceProvider;
    rating: ReviewRating;
    comment?: string;
    createdAt: string;
    updatedAt: string;
}

export interface ItemReview {
    _id: string;
    reviewer: string | User;
    targetType: ReportTargetType;
    targetId: string;
    rating: ReviewRating;
    comment?: string;
    createdAt: string;
    updatedAt: string;
}

export interface ServiceProviderPricing {
    rate: number;
    basis: PricingBasis;
    currency: string;
}

export interface ServiceProvider extends ModerationFields {
    _id: string;
    user: string | User;
    businessName: string;
    category: string;
    serviceType: string;
    description: string;
    pricing: ServiceProviderPricing;
    phoneNumber: string;
    whatsappNumber?: string;
    region: string;
    district: string;
    location: string;
    portfolioImages: string[];
    availabilityStatus: AvailabilityStatus;
    averageRating: number;
    totalReviews: number;
    isVerifiedProvider: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface User {
    _id?: string;
    id?: string;
    firstName: string;
    lastName: string;
    email: string;
    clerkId?: string;
    password?: string;
    verified: boolean;
    resetPasswordToken?: string;
    resetPasswordExpires?: string;
    otp?: string;
    otp_expiry_time?: string;
    profilePicture: string;
    role: UserRole;
    wishList: string[];
    followers?: (string | User)[];
    following?: (string | User)[];
    createdAt: string;
    updatedAt: string;
}

export interface PaginationMeta {
    totalItems: number;
    currentPage: number;
    totalPages: number;
    limit: number;
    hasNextPage?: boolean;
}

export interface DashboardStatsResponse {
    success: boolean;
    stats: {
        totalUsers: number;
        totalProducts: number;
        totalProviders: number;
        totalJobs: number;
        totalJobSeekers: number;
        totalReports: number;
        reportBreakdown: Record<ReportStatus, number>;
        pendingListings?: number;
        pendingFeedback?: number;
    };
}

export interface DistrictStat {
    district: string;
    products: number;
    availableProducts: number;
    services: number;
    availableServices: number;
    jobs: number;
    openJobs: number;
    jobSeekers: number;
    activeJobSeekers: number;
    total: number;
}

export interface RegionStat {
    region: string;
    products: number;
    availableProducts: number;
    services: number;
    availableServices: number;
    jobs: number;
    openJobs: number;
    jobSeekers: number;
    activeJobSeekers: number;
    total: number;
    districts: DistrictStat[];
}
export interface RegionalSummary {
  totalRegions: number;
  totalDistricts: number;
  products: number;
  availableProducts: number;
  services: number;
  availableServices: number;
  jobs: number;
  openJobs: number;
  jobSeekers: number;
  activeJobSeekers: number;
  total?: number;
}

export interface RegionalStatsResponse {
  success: boolean;
  summary: RegionalSummary;
  regions: RegionStat[];
}


export interface FeedbackItem {
    _id: string;
    user: string | Pick<User, '_id' | 'firstName' | 'lastName' | 'email' | 'profilePicture'>;
    category: FeedbackCategory;
    rating: ReviewRating;
    subject: string;
    message: string;
    status: FeedbackStatus;
    createdAt: string;
    updatedAt: string;
}
