import { useState, useMemo, useCallback } from 'react';
import {
  ListingPromoCategory,
  PROMO_CONFIG_BY_TYPE,
  PROMO_DAY_OPTIONS,
  PromoDurationDays,
  PromoTierKey,
} from '../constants/promo/promoConfig';

export const usePromoSelection = (listingType: ListingPromoCategory) => {
  const config = PROMO_CONFIG_BY_TYPE[listingType];

  const [promoTier, setPromoTier] = useState<PromoTierKey>('none');
  const [promoDays, setPromoDays] = useState<PromoDurationDays>(7);
  const [isPromoPaid, setIsPromoPaid] = useState<boolean>(false);
  const [paymentReference, setPaymentReference] = useState<string | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);

  const selectedPromo = useMemo(
    () => config.tiers.find((tier) => tier.id === promoTier) || null,
    [config.tiers, promoTier]
  );

  // Direct package quantum for the selected number of days
  const totalPromoCost = selectedPromo ? selectedPromo.pricesByDays[promoDays] : 0;
  const isPostBlockedByPromo = promoTier !== 'none' && !isPromoPaid;

  const selectTier = useCallback((tierId: Exclude<PromoTierKey, 'none'>) => {
    setPromoTier((prev) => (prev === tierId ? 'none' : tierId));
    setIsPromoPaid(false);
    setPaymentReference(null);
  }, []);

  const selectDays = useCallback((days: PromoDurationDays) => {
    setPromoDays(days);
    setIsPromoPaid(false);
    setPaymentReference(null);
  }, []);

  const clearPromo = useCallback(() => {
    setPromoTier('none');
    setPromoDays(7);
    setIsPromoPaid(false);
    setPaymentReference(null);
  }, []);

  const markPromoPaid = useCallback((reference: string) => {
    setPaymentReference(reference);
    setIsPromoPaid(true);
  }, []);

  const hydratePromo = useCallback((existing?: {
    promoTier?: PromoTierKey;
    promoDays?: number;
    isPromoPaid?: boolean;
    paymentReference?: string | null;
  }) => {
    const validDays = PROMO_DAY_OPTIONS.includes(existing?.promoDays as PromoDurationDays)
      ? (existing?.promoDays as PromoDurationDays)
      : 7;

    setPromoTier(existing?.promoTier || 'none');
    setPromoDays(validDays);
    setIsPromoPaid(Boolean(existing?.isPromoPaid));
    setPaymentReference(existing?.paymentReference || null);
  }, []);

  return {
    listingLabel: config.label,
    tiers: config.tiers,
    promoTier,
    promoDays,
    selectedPromo,
    totalPromoCost,
    isPromoPaid,
    paymentReference,
    isProcessingPayment,
    setIsProcessingPayment,
    isPostBlockedByPromo,
    selectTier,
    selectDays,
    clearPromo,
    markPromoPaid,
    hydratePromo,
  };
};
