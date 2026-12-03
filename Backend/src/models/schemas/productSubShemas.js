import mongoose from "mongoose";

// 1. Shoe Subschema
export const shoeDetailsSchema = new mongoose.Schema(
    {
        gender: {
            type: String,
            trim: true,
            enum: {
                values: ["Men", "Women", "Unisex", "Boys", "Girls"],
                message: "{VALUE} is not a valid gender category"
            }
        },
        shoeType: {
            type: String,
            trim: true // e.g., Sneakers, Heels, Boots, Loafers, Sandals, Slippers
        },
        sizes: {
            type: [String], // Supports EU (42, 43), UK (8, 9), or US sizes
            default: []
        },
        upperMaterial: {
            type: String,
            trim: true // e.g., Leather, Suede, Canvas, Mesh, Synthetic
        },
        soleMaterial: {
            type: String,
            trim: true // e.g., Rubber, Foam, Leather
        },
        closureType: {
            type: String,
            trim: true // e.g., Lace-Up, Slip-On, Buckle, Velcro, Zipper
        },
        heelHeight: {
            type: String,
            trim: true // e.g., Flat, Low, Mid, High
        }
    },
    { _id: false }
);

// 2. Bag Subschema
export const bagDetailsSchema = new mongoose.Schema(
    {
        gender: {
            type: String,
            trim: true,
            enum: {
                values: ["Men", "Women", "Unisex", "Kids"],
                message: "{VALUE} is not a valid gender category"
            }
        },
        bagType: {
            type: String,
            trim: true // e.g., Handbag, Backpack, Crossbody, Tote, Clutch, Duffel, Laptop Bag
        },
        material: {
            type: String,
            trim: true // e.g., Genuine Leather, Faux Leather, Canvas, Nylon, Polyester
        },
        size: {
            type: String,
            trim: true,
            enum: {
                values: ["Mini", "Small", "Medium", "Large", "Extra Large"],
                message: "{VALUE} is not a valid bag size"
            }
        },
        closureType: {
            type: String,
            trim: true // e.g., Zipper, Magnetic Snap, Drawstring, Flap, Buckle
        },
        compartments: {
            type: Number,
            min: [1, "Must have at least 1 compartment"]
        },
        isWaterResistant: {
            type: Boolean,
            default: false
        }
    },
    { _id: false }
);

// 3. Watch Subschema
export const watchDetailsSchema = new mongoose.Schema(
    {
        gender: {
            type: String,
            trim: true,
            enum: {
                values: ["Men", "Women", "Unisex", "Kids"],
                message: "{VALUE} is not a valid gender category"
            }
        },
        watchType: {
            type: String,
            trim: true,
            enum: {
                values: ["Analog", "Digital", "Chronograph", "Smartwatch", "Hybrid"],
                message: "{VALUE} is not a valid watch type"
            }
        },
        movement: {
            type: String,
            trim: true // e.g., Quartz, Automatic, Mechanical, Solar, Digital
        },
        strapMaterial: {
            type: String,
            trim: true // e.g., Stainless Steel, Leather, Silicone, Rubber, Nylon, Ceramic
        },
        caseMaterial: {
            type: String,
            trim: true // e.g., Stainless Steel, Titanium, Alloy, Resin, Gold-Plated
        },
        dialColor: {
            type: String,
            trim: true
        },
        waterResistance: {
            type: String,
            trim: true // e.g., None, Splash Resistant, 30m (3ATM), 50m (5ATM), 100m (10ATM)
        },
        features: {
            type: [String], // e.g., Date Display, Heart Rate Monitor, GPS, Luminous Hands, Bluetooth
            default: []
        }
    },
    { _id: false }
);

// 4. Dress Subschema
export const dressDetailsSchema = new mongoose.Schema(
    {
        dressStyle: {
            type: String,
            trim: true // e.g., Bodycon, Maxi, Midi, Mini, A-Line, Wrap, Kaba & Slit, Evening Gown
        },
        sizes: {
            type: [String], // e.g., ["XS", "S", "M", "L", "XL", "XXL"] or numeric sizes
            default: []
        },
        length: {
            type: String,
            trim: true,
            enum: {
                values: ["Mini", "Knee-Length", "Midi", "Maxi", "Floor-Length"],
                message: "{VALUE} is not a valid dress length"
            }
        },
        sleeveLength: {
            type: String,
            trim: true,
            enum: {
                values: ["Sleeveless", "Strappy", "Short Sleeve", "3/4 Sleeve", "Long Sleeve", "Off-Shoulder"],
                message: "{VALUE} is not a valid sleeve length"
            }
        },
        neckline: {
            type: String,
            trim: true // e.g., V-Neck, Round Neck, Square, Halter, Sweetheart, High Neck
        },
        material: {
            type: String,
            trim: true // e.g., Cotton, Chiffon, Silk, Ankara/Print, Lace, Satin, Polyester
        },
        occasion: {
            type: String,
            trim: true // e.g., Casual, Office/Formal, Party, Wedding, Traditional
        }
    },
    { _id: false }
);

// 5. Shirt Subschema
export const shirtDetailsSchema = new mongoose.Schema(
    {
        gender: {
            type: String,
            trim: true,
            enum: {
                values: ["Men", "Women", "Unisex", "Boys", "Girls"],
                message: "{VALUE} is not a valid gender category"
            }
        },
        shirtType: {
            type: String,
            trim: true // e.g., T-Shirt, Polo, Dress Shirt, Casual Button-Down, Flannel, Henley
        },
        sizes: {
            type: [String], // e.g., ["S", "M", "L", "XL", "XXL"]
            default: []
        },
        fit: {
            type: String,
            trim: true,
            enum: {
                values: ["Slim Fit", "Regular Fit", "Relaxed Fit", "Oversized", "Tailored"],
                message: "{VALUE} is not a valid fit type"
            }
        },
        sleeveLength: {
            type: String,
            trim: true,
            enum: {
                values: ["Sleeveless", "Short Sleeve", "3/4 Sleeve", "Long Sleeve"],
                message: "{VALUE} is not a valid sleeve length"
            }
        },
        collarType: {
            type: String,
            trim: true // e.g., Crew Neck, V-Neck, Polo Collar, Spread Collar, Button-Down, Mandarin
        },
        material: {
            type: String,
            trim: true // e.g., 100% Cotton, Linen, Polyester, Cotton Blend, Denim
        },
        pattern: {
            type: String,
            trim: true // e.g., Solid, Striped, Checkered/Plaid, Floral, Graphic Print
        }
    },
    { _id: false }
);

export const carDetailsSchema = new mongoose.Schema(
    {
        model: {
            type: String,
            trim: true
        },
        yearOfManufacture: {
            type: Number,
            min: [1950, "Year of manufacture cannot be earlier than 1950"],
            max: [new Date().getFullYear() + 1, "Year of manufacture cannot be in the far future"]
        },
        fuelType: {
            type: String,
            trim: true,
            enum: {
                values: ["Petrol", "Diesel", "Electric (EV)", "Hybrid"],
                message: "{VALUE} is not a valid fuel type"
            }
        },
        transmission: {
            type: String,
            trim: true,
            enum: {
                values: ["Automatic", "Manual"],
                message: "{VALUE} is not a valid transmission type"
            }
        },
        mileage: {
            type: Number,
            min: [0, "Mileage cannot be negative"]
        },
        engineSize: {
            type: String,
            trim: true
        },
        isRegistered: {
            type: Boolean
        },
        exchangePossible: {
            type: Boolean,
            default: false
        },
        keyFeatures: {
            type: [String],
            default: []
        }
    },
    { _id: false } 
);
