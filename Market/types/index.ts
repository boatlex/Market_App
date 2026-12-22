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
export type PromoTier = 'none' | 'regular' | 'premium';
export type FoodConditions =
    | 'Fresh from Farm'
    | 'Local'
    | 'Imported'
    | 'Frozen / Chilled'
    | 'Dried / Smoked'
    | 'Processed / Packaged'
    | 'Organic / Chemical-Free';



export type ProductCondition =
    | 'New'
    | 'Refurbished'
    | 'Home-used'
    | 'Used - Like New'
    | 'Used - Good'
    | 'Used - Fair'
    |FoodConditions;

export type ConsumedListingModelName =
  | 'Product'
  | 'Job'
  | 'ServiceProvider'
  | 'JobSeekerProfile'
  | 'AdBanner';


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


// Listing Promotion & Paystack Placement Types
export interface PromoFields {
    promoTier?: PromoTier;
    promoPriority?: 0 | 1 | 2;
    promoDays?: number;
    promoExpiresAt?: string | null;
    promoPaymentReference?: string | null;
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

export interface Job extends ModerationFields, PromoFields {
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

export interface JobSeekerProfile extends ModerationFields, PromoFields {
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
    fileName?: string;
    messageType: 'text' | 'image' | 'voice' | 'document';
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
  fileName?: string;
  messageType: 'text' | 'image' | 'voice' | 'document';
  voiceDuration?: number;
  read?: boolean;
  replyTo?: ReplyMessage | null;
  isDeleted?: boolean;
  deletedAt?: string | null;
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

// ==========================================
// NEW SUBSCHEMA INTERFACES
// ==========================================

export interface ShoeDetails {
    gender?: 'Men' | 'Women' | 'Unisex' | 'Boys' | 'Girls' | 'Baby';
    shoeType?: string;
    sizes?: string[];
    upperMaterial?: string;
    soleMaterial?: string;
    closureType?: string;
    heelHeight?: string;
}

export interface BagDetails {
    gender?: 'Men' | 'Women' | 'Unisex' | 'Kids';
    bagType?: string;
    material?: string;
    size?: 'Mini' | 'Small' | 'Medium' | 'Large' | 'Extra Large';
    closureType?: string;
    compartments?: number;
    isWaterResistant?: boolean;
}

export interface WatchDetails {
    gender?: 'Men' | 'Women' | 'Unisex' | 'Kids';
    watchType?: 'Analog' | 'Digital' | 'Chronograph' | 'Smartwatch' | 'Hybrid';
    movement?: string;
    strapMaterial?: string;
    caseMaterial?: string;
    dialColor?: string;
    waterResistance?: string;
    features?: string[];
}

export interface DressDetails {
    dressStyle?: string;
    sizes?: string[];
    length?: 'Mini' | 'Knee-Length' | 'Midi' | 'Maxi' | 'Floor-Length';
    sleeveLength?: 'Sleeveless' | 'Strappy' | 'Short Sleeve' | '3/4 Sleeve' | 'Long Sleeve' | 'Off-Shoulder';
    neckline?: string;
    material?: string;
    occasion?: string;
}

export interface ShirtDetails {
    gender?: 'Men' | 'Women' | 'Unisex' | 'Boys' | 'Girls';
    shirtType?: string;
    sizes?: string[];
    fit?: 'Slim Fit' | 'Regular Fit' | 'Relaxed Fit' | 'Oversized' | 'Tailored';
    sleeveLength?: 'Sleeveless' | 'Short Sleeve' | '3/4 Sleeve' | 'Long Sleeve';
    collarType?: string;
    material?: string;
    pattern?: string;
}

export interface ComputingDetails {
    deviceType?: string;
    model?: string;
    processor?: string;
    ram?: string;
    storageCapacity?: string;
    storageType?: 'SSD' | 'HDD' | 'NVMe' | 'Hybrid' | 'eMMC';
    screenSize?: string;
    graphicsCard?: string;
    operatingSystem?: string;
    batteryHealth?: string;
    exchangePossible?: boolean;
}

export interface MobileDeviceDetails {
    model?: string;
    storageCapacity?: string;
    ram?: string;
    screenSize?: string;
    batteryHealth?: string;
    simType?: 'Single SIM' | 'Dual SIM' | 'eSIM' | 'Dual SIM + eSIM' | 'Wi-Fi Only';
    network?: '4G LTE' | '5G' | '3G' | 'Wi-Fi/Bluetooth';
    isUnlocked?: boolean;
    hasBoxAndAccessories?: boolean;
    exchangePossible?: boolean;
}

export interface TvAudioDetails {
    model?: string;
    screenSize?: string;
    displayTechnology?: string;
    isSmartTv?: boolean;
    wattage?: string;
    connectivity?: string[];
    channels?: string;
}

export interface CameraConsoleDetails {
    model?: string;
    resolution?: string;
    storageCapacity?: string;
    includedAccessories?: string[];
    exchangePossible?: boolean;
}

export interface TechAccessoryDetails {
    accessoryType?: string;
    compatibleWith?: string;
    connectivity?: string;
    wattageOrCapacity?: string;
}

export interface MotorcycleDetails {
    model?: string;
    yearOfManufacture?: number;
    engineCapacityCC?: number;
    transmission?: 'Manual' | 'Automatic' | 'Semi-Automatic';
    mileage?: number;
    isRegistered?: boolean;
    exchangePossible?: boolean;
}

export interface VehiclePartDetails {
    partCategory?: string;
    compatibleMakeAndModel?: string;
    partNumber?: string;
    isOem?: boolean;
}

export interface HeavyEquipmentDetails {
    equipmentType?: string;
    model?: string;
    yearOfManufacture?: number;
    powerSource?: 'Diesel' | 'Petrol' | 'Electric (Corded)' | 'Battery/Cordless' | 'Hydraulic' | 'Manual';
    powerRating?: string;
    operatingHours?: number;
    voltage?: string;
}

export interface PropertyDetails {
    listingType: 'For Rent' | 'For Sale' | 'Short Stay';
    propertySubtype?: string;
    bedrooms?: number;
    bathrooms?: number;
    furnishingStatus?: 'Furnished' | 'Semi-Furnished' | 'Unfurnished';
    floorAreaSqm?: number;
    paymentPeriod?: 'Monthly' | 'Yearly' | '2 Years Advance' | 'Outright Purchase' | 'Daily';
    isNegotiable?: boolean;
    amenities?: string[];
}

export interface LandDetails {
    landType?: 'Residential' | 'Commercial' | 'Industrial' | 'Agricultural' | 'Mixed-Use';
    plotDimensions?: string;
    numberOfPlots?: number;
    documentationType?: string;
    isServiced?: boolean;
    isNegotiable?: boolean;
}

export interface ApplianceDetails {
    applianceType?: string;
    model?: string;
    capacity?: string;
    powerRating?: string;
    energyRating?: string;
}

export interface FurnitureHomeDetails {
    itemType?: string;
    material?: string;
    dimensions?: string;
    roomType?: string;
}

export interface ClothingDetails {
    gender?: 'Men' | 'Women' | 'Unisex' | 'Boys' | 'Girls' | 'Baby';
    clothingType?: string;
    sizes?: string[];
    fit?: string;
    material?: string;
    occasion?: string;
}

export interface WatchJewelryDetails {
    gender?: 'Men' | 'Women' | 'Unisex' | 'Kids';
    itemType?: string;
    material?: string;
    movement?: string;
    waterResistance?: string;
}

export interface BeautyFragranceDetails {
    productSubtype?: string;
    targetGender?: 'Men' | 'Women' | 'Unisex';
    volumeOrWeight?: string;
    hairLengthOrTexture?: string;
    skinOrHairType?: string;
    scentNotes?: string;
    expiryDate?: string;
}

export interface HealthWellnessDetails {
    itemSubtype?: string;
    formOrSize?: string;
    dosageOrCapacity?: string;
    expiryDate?: string;
}

export interface PetAnimalDetails {
    breed?: string;
    age?: string;
    gender?: 'Male' | 'Female' | 'Mixed Group';
    isVaccinated?: boolean;
    hasPedigreePapers?: boolean;
}

export interface PetSupplyDetails {
    targetAnimal?: string;
    supplyType?: string;
    weightOrSize?: string;
    expiryDate?: string;
}

export interface AgroFoodDetails {
    commodityType?: string;
    unitOfMeasurement?: string;
    minimumOrderQuantity?: number;
    isOrganic?: boolean;
    harvestOrExpiryDate?: string;
}

export interface KidsBabyDetails {
    ageRange?: string;
    gender?: 'Boys' | 'Girls' | 'Unisex';
    material?: string;
    safetyFeatures?: string[];
}

export interface SportsOutdoorDetails {
    equipmentSubtype?: string;
    weightOrSize?: string;
    material?: string;
    skillLevel?: 'Beginner' | 'Intermediate' | 'Professional' | 'All Levels';
}

export interface MediaArtDetails {
    authorOrArtist?: string;
    genreOrStyle?: string;
    formatOrMedium?: string;
    dimensions?: string;
    publicationYear?: number;
}


// ==========================================
// UPDATED PRODUCT INTERFACE
// ==========================================
export interface BulkOption {
    _id?: string;
    quantity: number;
    price: number;
    label?: string;
}

export interface Product extends ModerationFields, PromoFields {
    _id: string;
    seller: string | User;
    name: string;
    description: string;
    price: number;
    maxPrice?: number;
    priceType?: 'fixed' | 'range' | 'contact';
    phoneNumber: string;
    whatsappNumber?: string;
    category: string;
    productType: string;
    subSubCategory?: string;
    region: string;
    district: string;
    location: string;
    images: string[];
    delivery?: DeliveryTimeline;
    warranty?: string;
    brand?: string;
    color?: string;
    condition?: ProductCondition;
    conditions?: ProductCondition[];
    allowsBulk?: boolean;
    bulkOptions?: BulkOption[];

    carDetails?: CarDetails;
    shoeDetails?: ShoeDetails;
    bagDetails?: BagDetails;
    watchDetails?: WatchDetails;
    dressDetails?: DressDetails;
    shirtDetails?: ShirtDetails;
    computingDetails?: ComputingDetails;
    mobileDeviceDetails?: MobileDeviceDetails;
    tvAudioDetails?: TvAudioDetails;
    cameraConsoleDetails?: CameraConsoleDetails;
    techAccessoryDetails?: TechAccessoryDetails;
    motorcycleDetails?: MotorcycleDetails;
    vehiclePartDetails?: VehiclePartDetails;
    heavyEquipmentDetails?: HeavyEquipmentDetails;
    propertyDetails?: PropertyDetails;
    landDetails?: LandDetails;
    applianceDetails?: ApplianceDetails;
    furnitureHomeDetails?: FurnitureHomeDetails;
    clothingDetails?: ClothingDetails;
    watchJewelryDetails?: WatchJewelryDetails;
    beautyFragranceDetails?: BeautyFragranceDetails;
    healthWellnessDetails?: HealthWellnessDetails;
    petAnimalDetails?: PetAnimalDetails;
    petSupplyDetails?: PetSupplyDetails;
    agroFoodDetails?: AgroFoodDetails;
    kidsBabyDetails?: KidsBabyDetails;
    sportsOutdoorDetails?: SportsOutdoorDetails;
    mediaArtDetails?: MediaArtDetails;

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
    audioUrl?: string | null;
    audioDuration?: number;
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

export interface ServiceProvider extends ModerationFields, PromoFields {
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
export interface UserPrivacySettings {
    showEmailAddress: boolean;
    showOnlineStatus: boolean;
    allowDirectMessages: boolean;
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
    isSuspended?: boolean;
    suspendedAt?: string;
    suspensionReason?: string;
    resetPasswordToken?: string;
    resetPasswordExpires?: string;
    otp?: string;
    otp_expiry_time?: string;
    profilePicture: string;
    role: UserRole;
    wishList: string[];
    followers?: (string | User)[];
    following?: (string | User)[];
    blockedUsers?: (string | User)[];
    privacySettings?: UserPrivacySettings;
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
export interface PromoPaymentRecord {
  _id: string;
  user: string;
  reference: string;
  listingType: 'product' | 'job' | 'service' | 'seekJob' | 'advert';
  promoTier: Exclude<PromoTier, 'none'>;
  promoDays: 7 | 14 | 30;
  amountGhs: number;
  status: 'pending' | 'success' | 'failed';
  isConsumed: boolean;
  consumedListingId?: string | { _id: string; title?: string; name?: string; businessName?: string } | null;
  consumedListingModel?: ConsumedListingModelName | null;
  paidAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AdBanner {
    _id: string;
    title: string;
    subtitle?: string;
    badgeText?: string;
    ctaText?: string;
    imageUrl?: string;
    backgroundColor?: string;
    targetRoute?: string;
    externalUrl?: string;
    promoTier?: PromoTier;
    paymentReference?: string | null;
    priority: number;
    isActive: boolean;
    startsAt?: string | null;
    expiresAt?: string | null;
    clicks: number;
    createdBy?: string | User;
    createdAt: string;
    updatedAt: string;
}