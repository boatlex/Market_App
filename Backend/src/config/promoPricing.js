export const PROMO_DAY_OPTIONS =[7, 12, 21, 30];

export const SERVER_PROMO_PRICING = {
  product: {
    regular: { 7: 30, 12: 50, 21: 80, 30: 110 },
    premium: { 7: 80, 12: 130, 21: 210, 30: 280 },
  },
  job: {
    regular: { 7: 60, 12: 95, 21: 150, 30: 200 },
    premium: { 7: 150, 12: 240, 21: 380, 30: 500 },
  },
  service: {
    regular: { 7: 50, 12: 80, 21: 130, 30: 175 },
    premium: { 7: 120, 12: 195, 21: 310, 30: 420 },
  },
  seekJob: {
    regular: { 7: 20, 12: 32, 21: 50, 30: 70 },
    premium: { 7: 50, 12: 80, 21: 130, 30: 175 },
  },
};

export const getExpectedPromoAmountGhs = (listingType, promoTier, promoDays) => {
  const days = Number(promoDays);
  if (!PROMO_DAY_OPTIONS.includes(days)) return null;
  return SERVER_PROMO_PRICING?.[listingType]?.[promoTier]?.[days] ?? null;
};
