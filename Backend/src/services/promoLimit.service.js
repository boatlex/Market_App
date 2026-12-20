// services/promoLimit.service.js
import { Product } from '../models/product.model.js';
import { Job } from '../models/job.model.js';
import { ServiceProvider } from '../models/serviceprovider.model.js';
import { JobSeekerProfile } from '../models/jobseekersprofile.model.js';
import { PROMO_DAY_OPTIONS, getListingLimitForTier } from '../config/promoPricing.js';


const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const MODEL_MAP = {
  product: {
    Model: Product,
    ownerField: 'seller',
    baseFilter: { moderationStatus: { $in: ['pending', 'approved'] } },
  },
  job: {
    Model: Job,
    ownerField: 'employer',
    baseFilter: { isOpen: true, moderationStatus: { $in: ['pending', 'approved'] } },
  },
  service: {
    Model: ServiceProvider,
    ownerField: 'user',
    baseFilter: { moderationStatus: { $in: ['pending', 'approved'] } },
  },
  seekJob: {
    Model: JobSeekerProfile,
    ownerField: 'user',
    baseFilter: { moderationStatus: { $in: ['pending', 'approved'] } },
  },
};


const formatSlot = (used, limit) => {
  if (limit === Infinity) {
    return {
      used,
      limit: null,
      remaining: null,
      isUnlimited: true,
      isLimitReached: false,
    };
  }
  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    isUnlimited: false,
    isLimitReached: used >= limit,
  };
};

export const getUserListingQuotaSummary = async ({
  userId,
  userRole,
  listingType,
  category = '',
  excludeListingId = null,
}) => {
  const entry = MODEL_MAP[listingType];
  if (!entry) {
    const err = new Error(`Unsupported listingType: ${listingType}`);
    err.statusCode = 400;
    throw err;
  }

  // Admins bypass all limits
  if (userRole === 'admin') {
    const unlimitedSlot = formatSlot(0, Infinity);
    return {
      listingType,
      category: category || null,
      none: unlimitedSlot,
      regular: { 7: unlimitedSlot, 14: unlimitedSlot, 30: unlimitedSlot },
      premium: { 7: unlimitedSlot, 14: unlimitedSlot, 30: unlimitedSlot },
    };
  }

  const now = new Date();
  const baseQuery = {
    [entry.ownerField]: userId,
    ...entry.baseFilter,
  };

  if (excludeListingId) {
    baseQuery._id = { $ne: excludeListingId };
  }

  if (listingType === 'product' && category) {
    baseQuery.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i');
  }

  // Count Free tier (explicitly 'none' OR expired paid promos)
  const freeCountPromise = entry.Model.countDocuments({
    ...baseQuery,
    $or: [
      { promoTier: 'none' },
      { promoTier: { $exists: false } },
      { promoExpiresAt: { $lte: now } },
    ],
  });

  // Count Regular & Premium for 7, 14, and 30 days concurrently
  const paidTiers = ['regular', 'premium'];
  const paidPromises = [];

  for (const tier of paidTiers) {
    for (const days of PROMO_DAY_OPTIONS) {
      const limit = getListingLimitForTier({
        listingType,
        category,
        promoTier: tier,
        promoDays: days,
      });

      // Skip DB query if limit is 0 or Infinity
      if (limit === 0 || limit === Infinity) {
        paidPromises.push(Promise.resolve({ tier, days, used: 0, limit }));
      } else {
        paidPromises.push(
          entry.Model.countDocuments({
            ...baseQuery,
            promoTier: tier,
            promoDays: days,
            promoExpiresAt: { $gt: now },
          }).then((used) => ({ tier, days, used, limit }))
        );
      }
    }
  }

  const [freeUsed, ...paidResults] = await Promise.all([freeCountPromise, ...paidPromises]);
  const freeLimit = getListingLimitForTier({
    listingType,
    category,
    promoTier: 'none',
    promoDays: 0,
  });

  const summary = {
    listingType,
    category: category || null,
    none: formatSlot(freeUsed, freeLimit),
    regular: {},
    premium: {},
  };

  for (const { tier, days, used, limit } of paidResults) {
    summary[tier][days] = formatSlot(used, limit);
  }

  return summary;
};


export const assertUserWithinListingLimit = async ({
  userId,
  userRole,
  listingType,
  category = '',
  promoTier = 'none',
  promoDays = 0,
  excludeListingId = null,
}) => {
  if (userRole === 'admin') {
    return { allowed: true, used: 0, limit: Infinity };
  }

  const normalizedTier = promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';
  const parsedDays = Number(promoDays || 0);

  const limit = getListingLimitForTier({
    listingType,
    category,
    promoTier: normalizedTier,
    promoDays: parsedDays,
  });

  if (limit === Infinity) {
    return { allowed: true, used: 0, limit: Infinity };
  }

  const entry = MODEL_MAP[listingType];
  if (!entry) {
    throw new Error(`Unsupported listingType: ${listingType}`);
  }

  const now = new Date();
  const query = {
    [entry.ownerField]: userId,
    ...entry.baseFilter,
  };

  if (excludeListingId) {
    query._id = { $ne: excludeListingId };
  }

  // Scope product counts to the specific category
  if (listingType === 'product' && category) {
    query.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i');
  }

  if (normalizedTier === 'none') {
    query.$or = [
      { promoTier: 'none' },
      { promoTier: { $exists: false } },
      { promoExpiresAt: { $lte: now } },
    ];
  } else {
    query.promoTier = normalizedTier;
    query.promoDays = parsedDays;
    query.promoExpiresAt = { $gt: now };
  }

  const used = await entry.Model.countDocuments(query);

  if (used >= limit) {
    const tierLabel =
      normalizedTier === 'none'
        ? 'Free'
        : `${parsedDays}-Day ${normalizedTier === 'premium' ? 'Premium' : 'Regular'}`;

    const err = new Error(
      limit === 0
        ? `${tierLabel} listings are not available for this selection.`
        : `You have reached your ${tierLabel} limit of ${limit} active ${listingType} listing(s) (${used}/${limit}). Upgrade your tier/duration or close an existing listing.`
    );
    err.statusCode = 403;
    err.code = 'LISTING_TIER_LIMIT_REACHED';
    err.meta = { listingType, category, promoTier: normalizedTier, promoDays: parsedDays, used, limit };
    throw err;
  }

  return { allowed: true, used, limit };
};
