export const PROMO_DAY_OPTIONS =[7, 14, 30];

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
