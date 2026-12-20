import mongoose from 'mongoose';

const promoPaymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reference: { type: String, required: true, unique: true, index: true },
    listingType: {
      type: String,
      enum: ['product', 'job', 'service', 'seekJob', 'advert'],
      required: true,
    },
    promoTier: {
      type: String,
      enum: ['regular', 'premium'],
      required: true,
    },
    promoDays: { type: Number, required: true, min: 7 },
    amountGhs: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'success', 'failed'],
      default: 'pending',
    },
    isConsumed: { type: Boolean, default: false }, // True once attached to a listing
    consumedListingId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'consumedListingModel',
      default: null,
    },
    consumedListingModel: {
      type: String,
      enum: ['Product', 'Job', 'ServiceProvider', 'JobSeekerProfile', 'AdBanner', null],
      default: null,
    },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

promoPaymentSchema.index({ user: 1, listingType: 1, status: 1, isConsumed: 1 });

export const PromoPayment = mongoose.model('PromoPayment', promoPaymentSchema);
