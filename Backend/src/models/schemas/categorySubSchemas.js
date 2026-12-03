import mongoose from "mongoose";

// ==========================================
// 1. ELECTRONICS, PHONES & TABLETS
// ==========================================

// Laptops & Computers
export const computingDetailsSchema = new mongoose.Schema({
    deviceType: { type: String, trim: true }, // Laptop, Desktop, All-in-One, Server
    model: { type: String, trim: true },
    processor: { type: String, trim: true }, // e.g., Intel Core i7, Apple M3, Ryzen 5
    ram: { type: String, trim: true }, // e.g., 8GB, 16GB, 32GB
    storageCapacity: { type: String, trim: true }, // e.g., 512GB, 1TB
    storageType: { type: String, enum: ["SSD", "HDD", "NVMe", "Hybrid", "eMMC"] },
    screenSize: { type: String, trim: true }, // e.g., 14", 15.6"
    graphicsCard: { type: String, trim: true },
    operatingSystem: { type: String, trim: true },
    batteryHealth: { type: String, trim: true },
    exchangePossible: { type: Boolean, default: false }
}, { _id: false });

// Mobile Phones, Tablets, Smartwatches & Trackers
export const mobileDeviceDetailsSchema = new mongoose.Schema({
    model: { type: String, trim: true },
    storageCapacity: { type: String, trim: true }, // e.g., 128GB, 256GB, 512GB
    ram: { type: String, trim: true }, // e.g., 6GB, 8GB, 12GB
    screenSize: { type: String, trim: true },
    batteryHealth: { type: String, trim: true }, // e.g., 92%
    simType: { type: String, enum: ["Single SIM", "Dual SIM", "eSIM", "Dual SIM + eSIM", "Wi-Fi Only"] },
    network: { type: String, enum: ["4G LTE", "5G", "3G", "Wi-Fi/Bluetooth"] },
    isUnlocked: { type: Boolean, default: true },
    hasBoxAndAccessories: { type: Boolean, default: false },
    exchangePossible: { type: Boolean, default: false }
}, { _id: false });

// TVs & Smart Displays, Audio & Sound Systems
export const tvAudioDetailsSchema = new mongoose.Schema({
    model: { type: String, trim: true },
    screenSize: { type: String, trim: true }, // e.g., 55 inches (for TVs)
    displayTechnology: { type: String, trim: true }, // LED, OLED, QLED, 4K UHD
    isSmartTv: { type: Boolean },
    wattage: { type: String, trim: true }, // e.g., 500W, 1000W (for Audio)
    connectivity: { type: [String], default: [] }, // Bluetooth, HDMI, Wi-Fi, Optical, USB
    channels: { type: String, trim: true } // e.g., 2.1, 5.1 Surround
}, { _id: false });

// Cameras & Camcorders, Video Game Consoles
export const cameraConsoleDetailsSchema = new mongoose.Schema({
    model: { type: String, trim: true },
    resolution: { type: String, trim: true }, // e.g., 24MP, 4K 60fps
    storageCapacity: { type: String, trim: true }, // e.g., 1TB (Consoles)
    includedAccessories: { type: [String], default: [] }, // Lenses, Extra Controller, Bag, Games
    exchangePossible: { type: Boolean, default: false }
}, { _id: false });

// Computer Accessories, Mobile Accessories, Cases & Screen Protectors
export const techAccessoryDetailsSchema = new mongoose.Schema({
    accessoryType: { type: String, trim: true }, // Charger, Case, Keyboard, Mouse, Power Bank
    compatibleWith: { type: String, trim: true }, // e.g., iPhone 15 Pro Max, USB-C Laptops
    connectivity: { type: String, trim: true }, // Wired, Wireless, Bluetooth, USB-C
    wattageOrCapacity: { type: String, trim: true } // e.g., 65W, 20000mAh
}, { _id: false });

// ==========================================
// 2. VEHICLES (Plus your existing carDetailsSchema)
// ==========================================

// Motorcycles & Scooters
export const motorcycleDetailsSchema = new mongoose.Schema({
    model: { type: String, trim: true },
    yearOfManufacture: { type: Number, min: 1950, max: new Date().getFullYear() + 1 },
    engineCapacityCC: { type: Number, min: 0 }, // e.g., 150, 250, 600
    transmission: { type: String, enum: ["Manual", "Automatic", "Semi-Automatic"] },
    mileage: { type: Number, min: 0 },
    isRegistered: { type: Boolean },
    exchangePossible: { type: Boolean, default: false }
}, { _id: false });

// Vehicle Parts & Accessories
export const vehiclePartDetailsSchema = new mongoose.Schema({
    partCategory: { type: String, trim: true }, // Engine, Tyres, Body Parts, Lighting, Electronics
    compatibleMakeAndModel: { type: String, trim: true }, // e.g., Toyota Corolla 2014-2019
    partNumber: { type: String, trim: true },
    isOem: { type: Boolean, default: true }
}, { _id: false });

// ==========================================
// 3. HEAVY EQUIPMENT & COMMERCIAL TOOLS
// ==========================================

// Construction, Generators, Manufacturing, Forklifts, Medical Lab, Power Tools
export const heavyEquipmentDetailsSchema = new mongoose.Schema({
    equipmentType: { type: String, trim: true }, // Excavator, Diesel Generator, Drill, Ultrasound
    model: { type: String, trim: true },
    yearOfManufacture: { type: Number, min: 1950 },
    powerSource: { type: String, enum: ["Diesel", "Petrol", "Electric (Corded)", "Battery/Cordless", "Hydraulic", "Manual"] },
    powerRating: { type: String, trim: true }, // e.g., 100kVA, 250HP, 18V
    operatingHours: { type: Number, min: 0 },
    voltage: { type: String, trim: true } // e.g., 220V, 3-Phase 415V
}, { _id: false });

// ==========================================
// 4. PROPERTY & REAL ESTATE
// ==========================================

// Houses, Apartments & Flats, Commercial Property (Rent & Sale)
export const propertyDetailsSchema = new mongoose.Schema({
    listingType: { type: String, enum: ["For Rent", "For Sale", "Short Stay"], required: true },
    propertySubtype: { type: String, trim: true }, // Self-Contained, Chamber & Hall, Detached, Duplex, Office, Shop, Warehouse
    bedrooms: { type: Number, min: 0 },
    bathrooms: { type: Number, min: 0 },
    furnishingStatus: { type: String, enum: ["Furnished", "Semi-Furnished", "Unfurnished"] },
    floorAreaSqm: { type: Number, min: 0 },
    paymentPeriod: { type: String, enum: ["Monthly", "Yearly", "2 Years Advance", "Outright Purchase", "Daily"] },
    isNegotiable: { type: Boolean, default: true },
    amenities: { type: [String], default: [] } // Water Reservoir, Security, AC, Parking, Walled & Gated, POP Ceiling
}, { _id: false });

// Land & Plots
export const landDetailsSchema = new mongoose.Schema({
    landType: { type: String, enum: ["Residential", "Commercial", "Industrial", "Agricultural", "Mixed-Use"] },
    plotDimensions: { type: String, trim: true }, // e.g., 70x100 ft, 1 Acre
    numberOfPlots: { type: Number, min: 1, default: 1 },
    documentationType: { type: String, trim: true }, // Indenture, Land Title Certificate, Stool Land Receipt
    isServiced: { type: Boolean, default: false }, // Water & Electricity access
    isNegotiable: { type: Boolean, default: true }
}, { _id: false });

// ==========================================
// 5. HOME, FURNITURE & APPLIANCES
// ==========================================

// Kitchen Appliances, Laundry & Cleaning Appliances
export const applianceDetailsSchema = new mongoose.Schema({
    applianceType: { type: String, trim: true }, // Fridge, Freezer, Washing Machine, Microwave, Blender
    model: { type: String, trim: true },
    capacity: { type: String, trim: true }, // e.g., 300 Litres, 8kg
    powerRating: { type: String, trim: true }, // e.g., 1200W
    energyRating: { type: String, trim: true } // e.g., A++, Inverter
}, { _id: false });

// Furniture, Kitchenware, Home Decor & Lighting, Bedding & Textiles
export const furnitureHomeDetailsSchema = new mongoose.Schema({
    itemType: { type: String, trim: true }, // Sofa, Bed Frame, Dining Set, Mattress, Chandelier, Duvet
    material: { type: String, trim: true }, // Wood, Leather, Fabric, Glass, Stainless Steel
    dimensions: { type: String, trim: true }, // e.g., King Size (6x6), 7-Seater
    roomType: { type: String, trim: true } // Living Room, Bedroom, Kitchen, Office, Outdoor
}, { _id: false });

// ==========================================
// 6. FASHION, BEAUTY & KIDS APPAREL
// ==========================================

// Men's Clothing, Women's Clothing, Children's Clothing
export const clothingDetailsSchema = new mongoose.Schema({
    gender: { type: String, enum: ["Men", "Women", "Unisex", "Boys", "Girls", "Baby"] },
    clothingType: { type: String, trim: true }, // Dress, Shirt, Trousers, Suit, Kaba & Slit, Sportswear
    sizes: { type: [String], default: [] }, // ["S", "M", "L", "XL"] or ["2-3 Yrs"]
    fit: { type: String, trim: true }, // Slim, Regular, Oversized, Bodycon, Maxi
    material: { type: String, trim: true }, // Cotton, Ankara, Silk, Chiffon, Denim
    occasion: { type: String, trim: true } // Casual, Formal, Traditional, Party
}, { _id: false });

// Men's Shoes, Women's Shoes, Children's Shoes
export const shoeDetailsSchema = new mongoose.Schema({
    gender: { type: String, enum: ["Men", "Women", "Unisex", "Boys", "Girls", "Baby"] },
    shoeType: { type: String, trim: true }, // Sneakers, Heels, Boots, Loafers, Sandals
    sizes: { type: [String], default: [] }, // EU/UK/US sizes
    upperMaterial: { type: String, trim: true },
    closureType: { type: String, trim: true }
}, { _id: false });

// Bags & Purses
export const bagDetailsSchema = new mongoose.Schema({
    gender: { type: String, enum: ["Men", "Women", "Unisex", "Kids"] },
    bagType: { type: String, trim: true }, // Handbag, Backpack, Crossbody, Tote, Travel Bag
    material: { type: String, trim: true },
    size: { type: String, enum: ["Mini", "Small", "Medium", "Large", "Extra Large"] }
}, { _id: false });

// Jewelry & Watches
export const watchJewelryDetailsSchema = new mongoose.Schema({
    gender: { type: String, enum: ["Men", "Women", "Unisex", "Kids"] },
    itemType: { type: String, trim: true }, // Analog Watch, Smartwatch, Necklace, Ring, Bracelet
    material: { type: String, trim: true }, // Gold, Silver, Stainless Steel, Leather, Beads
    movement: { type: String, trim: true }, // Quartz, Automatic, Digital (for watches)
    waterResistance: { type: String, trim: true }
}, { _id: false });

// Skincare, Makeup, Hair Care & Wigs, Fragrances & Perfumes
export const beautyFragranceDetailsSchema = new mongoose.Schema({
    productSubtype: { type: String, trim: true }, // Lotion, Foundation, Human Hair Wig, Eau de Parfum
    targetGender: { type: String, enum: ["Men", "Women", "Unisex"] },
    volumeOrWeight: { type: String, trim: true }, // e.g., 100ml, 250g
    hairLengthOrTexture: { type: String, trim: true }, // e.g., 24 inches, Bone Straight, Curly (for Wigs)
    skinOrHairType: { type: String, trim: true }, // Oily, Dry, All Skin Types, Natural Hair
    scentNotes: { type: String, trim: true }, // Woody, Floral, Vanilla, Oud
    expiryDate: { type: Date }
}, { _id: false });

// ==========================================
// 7. HEALTH & WELLNESS
// ==========================================

// Vitamins & Supplements, Medical Equipment & Braces, Fitness Accessories
export const healthWellnessDetailsSchema = new mongoose.Schema({
    itemSubtype: { type: String, trim: true }, // Multivitamin, Blood Pressure Monitor, Knee Brace, Yoga Mat
    formOrSize: { type: String, trim: true }, // Capsules, Powder, Liquid, Size L
    dosageOrCapacity: { type: String, trim: true }, // e.g., 60 Capsules, 500mg
    expiryDate: { type: Date }
}, { _id: false });

// ==========================================
// 8. PETS & ANIMALS
// ==========================================

// Dogs & Puppies, Cats & Kittens, Birds & Poultry
export const petAnimalDetailsSchema = new mongoose.Schema({
    breed: { type: String, trim: true }, // e.g., German Shepherd, Boerboel, Persian Cat, Layer Chicken
    age: { type: String, trim: true }, // e.g., 8 Weeks, 6 Months, 1 Year
    gender: { type: String, enum: ["Male", "Female", "Mixed Group"] },
    isVaccinated: { type: Boolean, default: false },
    hasPedigreePapers: { type: Boolean, default: false }
}, { _id: false });

// Pet Food & Nutrition, Pet Accessories & Cages, Veterinary Supplies
export const petSupplyDetailsSchema = new mongoose.Schema({
    targetAnimal: { type: String, trim: true }, // Dog, Cat, Bird, Poultry, Fish
    supplyType: { type: String, trim: true }, // Dry Food, Cage, Leash, Dewormer
    weightOrSize: { type: String, trim: true }, // e.g., 15kg Bag, Large Cage
    expiryDate: { type: Date }
}, { _id: false });

// ==========================================
// 9. AGRICULTURE & FOOD
// ==========================================

// Livestock & Poultry, Seeds & Fertilizers, Fresh Food & Groceries, Wholesale Agro Commodities
export const agroFoodDetailsSchema = new mongoose.Schema({
    commodityType: { type: String, trim: true }, // Cocoa, Maize, Yam, Goat, Fertilizer, Broilers
    unitOfMeasurement: { type: String, trim: true }, // Kg, 50kg Bag, Ton, Crate, Per Bird/Head
    minimumOrderQuantity: { type: Number, min: 1, default: 1 },
    isOrganic: { type: Boolean, default: false },
    harvestOrExpiryDate: { type: Date }
}, { _id: false });

// ==========================================
// 10. BABIES & KIDS (Non-Apparel)
// ==========================================

// Toys & Games, Baby Strollers & Car Seats, Baby Feeding & Care
export const kidsBabyDetailsSchema = new mongoose.Schema({
    ageRange: { type: String, trim: true }, // e.g., 0-6 Months, 1-3 Years, 5+ Years
    gender: { type: String, enum: ["Boys", "Girls", "Unisex"] },
    material: { type: String, trim: true }, // BPA-Free Plastic, Wood, Cotton
    safetyFeatures: { type: [String], default: [] } // 5-Point Harness, Foldable, Non-Toxic
}, { _id: false });

// ==========================================
// 11. SPORTS, ARTS & OUTDOORS
// ==========================================

// Gym & Fitness Gear, Camping & Outdoor, Musical Instruments, Bicycles
export const sportsOutdoorDetailsSchema = new mongoose.Schema({
    equipmentSubtype: { type: String, trim: true }, // Treadmill, Dumbbell, Tent, Acoustic Guitar, Mountain Bike
    weightOrSize: { type: String, trim: true }, // e.g., 20kg, 26-inch Frame, 4-Person Tent
    material: { type: String, trim: true }, // Aluminum, Steel, Mahogany Wood, Nylon
    skillLevel: { type: String, enum: ["Beginner", "Intermediate", "Professional", "All Levels"] }
}, { _id: false });

// Books & Stationery, Art & Collectibles
export const mediaArtDetailsSchema = new mongoose.Schema({
    authorOrArtist: { type: String, trim: true },
    genreOrStyle: { type: String, trim: true }, // Textbook, Fiction, Oil Painting, African Sculpture
    formatOrMedium: { type: String, trim: true }, // Hardcover, Paperback, Canvas, Wood Carving
    dimensions: { type: String, trim: true },
    publicationYear: { type: Number }
}, { _id: false });



