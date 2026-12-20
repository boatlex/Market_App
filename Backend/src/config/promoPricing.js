export const PROMO_DAY_OPTIONS =[7,14,30];

export const SERVER_PROMO_PRICING = {
  product: {
    regular: { 7: 30, 14: 55, 30: 110 },
    premium: { 7: 80, 14: 150, 30: 280 },
  },
  job: {
    regular: { 7: 60, 14: 110, 30: 200 },
    premium: { 7: 150, 14: 270, 30: 500 },
  },
  service: {
    regular: { 7: 50, 14: 90, 30: 175 },
    premium: { 7: 120, 14: 220, 30: 420 },
  },
  seekJob: {
    regular: { 7: 20, 14: 35, 30: 70 },
    premium: { 7: 50, 14: 90, 30: 175 },
  },
  advert: {
    regular: { 7: 70, 14: 130, 30: 240 },
    premium: { 7: 180, 14: 320, 30: 600 },
  },
};

export const getExpectedPromoAmountGhs = (listingType, promoTier, promoDays) => {
  const days = Number(promoDays);
  if (!PROMO_DAY_OPTIONS.includes(days)) return null;
  return SERVER_PROMO_PRICING?.[listingType]?.[promoTier]?.[days] ?? null;
};

const normalizeKey = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

// 1. FREE TIER LIMITS (Per Category)
export const FREE_PRODUCT_LIMITS_BY_CATEGORY = {
  'electronics': 2,
  'phones & tablets': 2,
  'heavy equipment & commercial tools': 2,
  'property & real estate': 3,
  'home, furniture & appliances': 5,
  'fashion & beauty': 5,
  'health & wellness': 5,
  'pets & animals': 10,
  'agriculture': 10,
  'foods': 10,
  'babies & kids items': 10,
  'sports, arts & outdoors': 10,
  'other': Infinity,
};

// 2. REGULAR PROMO LIMITS (By Duration & Category)
export const REGULAR_PRODUCT_LIMITS_BY_DAYS_AND_CATEGORY = {
  7: {
    'electronics': 5,
    'phones & tablets': 5,
    'vehicle': 5,
    'vehicles': 5,
    'enterprise': 5,
    'heavy equipment & commercial tools': 5,
    'property & real estate': 5,
    'home, furniture & appliances': 10,
    'fashion & beauty': 10,
    'health & wellness': 10,
    'pets & animals': 15,
    'agriculture': 15,
    'foods': 15,
    'babies & kids items': 15,
    'sports, arts & outdoors': 15,
    'other': Infinity,
  },
  14: {
    'electronics': 10,
    'phones & tablets': 10,
    'vehicle': 10,
    'vehicles': 10,
    'enterprise': 10,
    'heavy equipment & commercial tools': 8,
    'property & real estate': 10,
    'home, furniture & appliances': 20,
    'fashion & beauty': 20,
    'health & wellness': 20,
    'pets & animals': 30,
    'agriculture': 30,
    'foods': 30,
    'babies & kids items': 30,
    'sports, arts & outdoors': 30,
    'other': Infinity,
  },
  30: {
    'electronics': 20,
    'phones & tablets': 20,
    'vehicle': 20,
    'vehicles': 20,
    'enterprise': 20,
    'heavy equipment & commercial tools': 15,
    'property & real estate': 20,
    'home, furniture & appliances': 35,
    'fashion & beauty': 35,
    'health & wellness': 35,
    'pets & animals': 50,
    'agriculture': Infinity,
    'foods': Infinity,
    'babies & kids items': Infinity,
    'sports, arts & outdoors': 50,
    'other': Infinity,
  },
};

// 3. PREMIUM PROMO LIMITS (By Duration & Category)
export const PREMIUM_PRODUCT_LIMITS_BY_DAYS_AND_CATEGORY = {
  7: {
    'electronics': 15,
    'phones & tablets': 15,
    'vehicle': 15,
    'vehicles': 15,
    'enterprise': 15,
    'heavy equipment & commercial tools': 12,
    'property & real estate': 15,
    'home, furniture & appliances': 25,
    'fashion & beauty': 25,
    'health & wellness': 25,
    'pets & animals': 40,
    'agriculture': 40,
    'foods': 40,
    'babies & kids items': 40,
    'sports, arts & outdoors': 40,
    'other': Infinity,
  },
  14: {
    'electronics': 30,
    'phones & tablets': 30,
    'vehicle': 30,
    'vehicles': 30,
    'enterprise': 30,
    'heavy equipment & commercial tools': 25,
    'property & real estate': 30,
    'home, furniture & appliances': 50,
    'fashion & beauty': 50,
    'health & wellness': 50,
    'pets & animals': Infinity,
    'agriculture': Infinity,
    'foods': Infinity,
    'babies & kids items': Infinity,
    'sports, arts & outdoors': Infinity,
    'other': Infinity,
  },
  30: {
    'electronics': Infinity,
    'phones & tablets': Infinity,
    'vehicle': Infinity,
    'vehicles': Infinity,
    'enterprise': Infinity,
    'heavy equipment & commercial tools': Infinity,
    'property & real estate': Infinity,
    'home, furniture & appliances': Infinity,
    'fashion & beauty': Infinity,
    'health & wellness': Infinity,
    'pets & animals': Infinity,
    'agriculture': Infinity,
    'foods': Infinity,
    'babies & kids items': Infinity,
    'sports, arts & outdoors': Infinity,
    'other': Infinity,
  },
};

/**
 * Unified helper to get the active product limit for any tier ('none' | 'regular' | 'premium'),
 * duration (7 | 14 | 30), and category.
 */
export const getProductLimitForTier = ({ category, promoTier = 'none', promoDays = 0 }) => {
  const key = normalizeKey(category);
  const tier = promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';

  if (tier === 'none') {
    return Object.prototype.hasOwnProperty.call(FREE_PRODUCT_LIMITS_BY_CATEGORY, key)
      ? FREE_PRODUCT_LIMITS_BY_CATEGORY[key]
      : 0;
  }

  const days = Number(promoDays);
  if (!PROMO_DAY_OPTIONS.includes(days)) return 0;

  const mapByTier =
    tier === 'premium'
      ? PREMIUM_PRODUCT_LIMITS_BY_DAYS_AND_CATEGORY[days]
      : tier === 'regular'
      ? REGULAR_PRODUCT_LIMITS_BY_DAYS_AND_CATEGORY[days]
      : null;

  if (!mapByTier) return 0;

  return Object.prototype.hasOwnProperty.call(mapByTier, key) ? mapByTier[key] : 0;
};

// ==========================================
// 2. JOB, SERVICE & SEEKJOB LIMITS (By Tier & Days)
// ==========================================
export const NON_PRODUCT_LISTING_LIMITS = {
  job: {
    none: 2, // Max 2 active free job postings per employer
    regular: { 7: 5, 14: 10, 30: 20 },
    premium: { 7: 15, 14: 30, 30: Infinity },
  },
  service: {
    none: 2, // Max 2 active free service listings per provider
    regular: { 7: 5, 14: 10, 30: 15 },
    premium: { 7: 10, 14: 20, 30: Infinity },
  },
  seekJob: {
    none: 2, // 1 JobSeekerProfile per user
    regular: { 7: 1, 14: 1, 30: 1 },
    premium: { 7: 1, 14: 1, 30: 1 },
  },
};

/**
 * Unified limit lookup across product, job, service, and seekJob.
 */
export const getListingLimitForTier = ({
  listingType,
  category = '',
  promoTier = 'none',
  promoDays = 0,
}) => {
  if (listingType === 'product') {
    return getProductLimitForTier({ category, promoTier, promoDays });
  }

  const config = NON_PRODUCT_LISTING_LIMITS[listingType];
  if (!config) return 0;

  const tier = promoTier && promoTier !== 'none' ? String(promoTier).trim() : 'none';
  if (tier === 'none') {
    return config.none ?? 0;
  }

  const days = Number(promoDays);
  if (!PROMO_DAY_OPTIONS.includes(days)) return 0;

  return config?.[tier]?.[days] ?? 0;
};