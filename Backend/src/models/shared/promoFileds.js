export const promoSchemaFields = {
    promoTier: {
        type: String,
        enum: ["none", "regular", "premium"],
        default: "none",
        index: true,
    },
    promoPriority: {
        type: Number,
        enum: [0, 1, 2], // 2 = premium, 1 = regular, 0 = none
        default: 0,
        index: true,
    },
    promoDays: {
        type: Number,
        default: 0,
        min: 0,
    },
    promoExpiresAt: {
        type: Date,
        default: null,
        index: true,
    },
    promoPaymentReference: {
        type: String,
        trim: true,
        default: null,
    },
};
