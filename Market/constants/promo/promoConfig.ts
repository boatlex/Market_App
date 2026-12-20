export type ListingPromoCategory = 'product' | 'job' | 'service' | 'seekJob' | 'advert';
export type PromoTierKey = 'none' | 'regular' | 'premium';

export const PROMO_DAY_OPTIONS = [7, 14, 30] as const;
export type PromoDurationDays = typeof PROMO_DAY_OPTIONS[number];

export interface PromoTierOption {
  id: Exclude<PromoTierKey, 'none'>;
  title: string;
  badgeText: string;
  pricesByDays: Record<PromoDurationDays, number>; // Exact GHS quantum per duration
  sortingSummary: string;
  perks: string[];
}

export interface ListingPromoConfig {
  label: string;
  tiers: PromoTierOption[];
}


const normalizeKey = (value?: string) =>
  String(value || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export const FREE_PRODUCT_LIMITS_BY_CATEGORY: Record<string, number> = {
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
  'agriculture & food': 10,
  'babies & kids items': 10,
  'sports, arts & outdoors': 10,
  'other': Infinity,
};

export const getFreeProductLimitForCategory = (category?: string): number => {
  const key = normalizeKey(category);
  if (!key) return 0;
  return Object.prototype.hasOwnProperty.call(FREE_PRODUCT_LIMITS_BY_CATEGORY, key)
    ? FREE_PRODUCT_LIMITS_BY_CATEGORY[key]
    : 0;
};


export const PAID_ONLY_PRODUCT_CATEGORIES = ['enterprise'] as const;

export const PAID_ONLY_PRODUCT_SUBCATEGORIES = [
  'cars & suvs',
  'cars&suvs',
  'buses & microbuses',
  'buses&microbuses',
  'trucks & trailers',
  'trucks&trailers',
] as const;

/**
 * Returns true if the listing can be posted for free ('none' promo tier).
 * Jobs, Services, Job Seeker profiles, and all regular products are free-eligible.
 * Adverts, Enterprise listings, and Cars & SUVs, Buses & MicroBuses, and Trucks & Trailers require payment.
 */
export const isFreePostEligible = (
  listingType: ListingPromoCategory,
  category?: string,
  productType?: string
): boolean => {
  if (listingType === 'advert') return false;
  if (listingType !== 'product') return true;

  const normalizedCategory = category?.toLowerCase().replace(/\s+/g, ' ').trim() || '';
  const normalizedSubcategory = productType?.toLowerCase().replace(/\s+/g, ' ').trim() || '';

  if (
    PAID_ONLY_PRODUCT_CATEGORIES.includes(
      normalizedCategory as (typeof PAID_ONLY_PRODUCT_CATEGORIES)[number]
    )
  ) {
    return false;
  }

  if (
    PAID_ONLY_PRODUCT_SUBCATEGORIES.includes(
      normalizedSubcategory as (typeof PAID_ONLY_PRODUCT_SUBCATEGORIES)[number]
    )
  ) {
    return false;
  }

  return true;
};

export const PROMO_CONFIG_BY_TYPE: Record<ListingPromoCategory, ListingPromoConfig> = {
  product: {
    label: 'Product',
    tiers: [
      {
        id: 'regular',
        title: 'Regular Promo',
        badgeText: 'Boosted',
        pricesByDays: {
          7: 30,
          14: 55,
          30: 110,
        },
        sortingSummary: 'Sorted above free product ads in category & search results',
        perks: [
          'Priority placement ahead of unpromoted products',
          'Highlighted "Boosted" badge on product card',
        ],
      },
      {
        id: 'premium',
        title: 'Premium Promo',
        badgeText: 'Top Featured',
        pricesByDays: {
          7: 80,
          14: 150,
          30: 280,
        },
        sortingSummary: 'Pinned at the top of Home, Category & Search product feeds',
        perks: [
          'Highest sorting rank above Regular & Free products',
          'Featured badge + homepage spotlight rotation',
        ],
      },
    ],
  },
  job: {
    label: 'Job Vacancy',
    tiers: [
      {
        id: 'regular',
        title: 'Regular Promo',
        badgeText: 'Urgent',
        pricesByDays: {
          7: 60,
          14: 110,
          30: 200,
        },
        sortingSummary: 'Sorted above standard job posts in job search & category feeds',
        perks: [
          'Higher visibility to active job seekers',
          'Highlighted "Urgent" badge on vacancy card',
        ],
      },
      {
        id: 'premium',
        title: 'Premium Promo',
        badgeText: 'Featured Job',
        pricesByDays: {
          7: 150,
          14: 270,
          30: 500,
        },
        sortingSummary: 'Pinned at the very top of Jobs & Home feeds for maximum applicants',
        perks: [
          'Top sorting rank above all standard & regular vacancies',
          'Featured employer spotlight + top placement',
        ],
      },
    ],
  },
  service: {
    label: 'Service Profile',
    tiers: [
      {
        id: 'regular',
        title: 'Regular Promo',
        badgeText: 'Boosted Pro',
        pricesByDays: {
          7: 50,
          14: 90,
          30: 175,
        },
        sortingSummary: 'Sorted above free trade & service providers in your category',
        perks: [
          'Priority placement in local service searches',
          'Highlighted "Boosted Pro" tag on service card',
        ],
      },
      {
        id: 'premium',
        title: 'Premium Promo',
        badgeText: 'Top Rated Spot',
        pricesByDays: {
          7: 120,
          14: 220,
          30: 420,
        },
        sortingSummary: 'Pinned at the top of Services & Home feeds in your region',
        perks: [
          'Highest sorting rank above Regular & Free providers',
          'Featured badge + top regional spotlight',
        ],
      },
    ],
  },
  seekJob: {
    label: 'Job Seeker Profile',
    tiers: [
      {
        id: 'regular',
        title: 'Regular Promo',
        badgeText: 'Active Seeker',
        pricesByDays: {
          7: 20,
          14: 35,
          30: 70,
        },
        sortingSummary: 'Sorted above free candidate profiles when employers browse',
        perks: [
          'Higher visibility in candidate search results',
          'Highlighted "Active Seeker" badge on your profile',
        ],
      },
      {
        id: 'premium',
        title: 'Premium Promo',
        badgeText: 'Top Candidate',
        pricesByDays: {
          7: 50,
          14: 90,
          30: 175,
        },
        sortingSummary: 'Pinned at the top of Candidate & Talent feeds for employers',
        perks: [
          'Highest sorting rank above Regular & Free candidates',
          'Featured candidate badge + top recruiter visibility',
        ],
      },
    ],
  },

   advert: {
    label: 'Advert',
    tiers: [
      {
        id: 'regular',
        title: 'Regular Advert',
        badgeText: 'Sponsored',
        pricesByDays: {
          7: 70,
          14: 130,
          30: 240,
        },
        sortingSummary: 'Displayed in rotating advert slots across Category & Search feeds',
        perks: [
          'Appears inside Category & Search feeds nationwide',
          'Rotates after Premium Spotlight banners',
          'Standard "Sponsored" badge & banner card',
        ],
      },
      {
        id: 'premium',
        title: 'Premium Advert',
        badgeText: 'Home Hero Spotlight',
        pricesByDays: {
          7: 180,
          14: 320,
          30: 600,
        },
        sortingSummary: 'Pinned at the top of the Home Screen + all Category & Search feeds',
        perks: [
          'Exclusive Home Screen Top Hero placement (first slide seen)',
          '2x more frequent carousel impressions across every feed',
          'Larger Spotlight banner with Gold "Featured" badge',
        ],
      },
    ],
  },
}