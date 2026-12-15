import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  ListingPromoCategory,
  PROMO_CONFIG_BY_TYPE,
  PROMO_DAY_OPTIONS,
  PromoDurationDays,
  PromoTierKey,
} from '../constants/promo/promoConfig';

export const usePromoSelection = (
  listingType: ListingPromoCategory,
  allowFreePost: boolean = true
) => {
  const config = PROMO_CONFIG_BY_TYPE[listingType];

  const [promoTier, setPromoTier] = useState<PromoTierKey>(
    allowFreePost ? 'none' : 'regular'
  );
  const [promoDays, setPromoDays] = useState<PromoDurationDays>(7);
  const [isPromoPaid, setIsPromoPaid] = useState<boolean>(false);
  const [paymentReference, setPaymentReference] = useState<string | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);

  // Automatically enforce a paid tier when free posting is disallowed (e.g., Enterprise or Vehicles)
  useEffect(() => {
    if (!allowFreePost && promoTier === 'none') {
      setPromoTier('regular');
    }
  }, [allowFreePost, promoTier]);

  const selectedPromo = useMemo(
    () => config.tiers.find((tier) => tier.id === promoTier) || null,
    [config.tiers, promoTier]
  );

  // Direct package quantum for the selected number of days
  const totalPromoCost = selectedPromo ? selectedPromo.pricesByDays[promoDays] : 0;
  const isPostBlockedByPromo = promoTier !== 'none' && !isPromoPaid;

 const selectTier = useCallback(
    (tierId: Exclude<PromoTierKey, 'none'>) => {
      if (isPromoPaid || isProcessingPayment) return;
      setPromoTier((prev) => {
        if (prev === tierId) {
          return allowFreePost ? 'none' : tierId;
        }
        return tierId;
      });
      setIsPromoPaid(false);
      setPaymentReference(null);
    },
    [allowFreePost, isPromoPaid, isProcessingPayment]
  );

  // const selectDays = useCallback((days: PromoDurationDays) => {
  //   setPromoDays(days);
  //   setIsPromoPaid(false);
  //   setPaymentReference(null);
  // }, []);
    const selectDays = useCallback(
    (days: PromoDurationDays) => {
      if (isPromoPaid || isProcessingPayment) return;
      setPromoDays(days);
      setIsPromoPaid(false);
      setPaymentReference(null);
    },
    [isPromoPaid, isProcessingPayment]
  );

  // const clearPromo = useCallback(() => {
  //   if (!allowFreePost) return;
  //   setPromoTier('none');
  //   setPromoDays(7);
  //   setIsPromoPaid(false);
  //   setPaymentReference(null);
  // }, [allowFreePost]);

    const clearPromo = useCallback(() => {
    if (!allowFreePost || isPromoPaid || isProcessingPayment) return;
    setPromoTier('none');
    setPromoDays(7);
    setIsPromoPaid(false);
    setPaymentReference(null);
  }, [allowFreePost, isPromoPaid, isProcessingPayment]);

  const markPromoPaid = useCallback((reference: string) => {
    setPaymentReference(reference);
    setIsPromoPaid(true);
  }, []);

  const hydratePromo = useCallback(
    (existing?: {
      promoTier?: PromoTierKey;
      promoDays?: number;
      isPromoPaid?: boolean;
      paymentReference?: string | null;
    }) => {
      const validDays = PROMO_DAY_OPTIONS.includes(existing?.promoDays as PromoDurationDays)
        ? (existing?.promoDays as PromoDurationDays)
        : 7;

      const hydratedTier =
        existing?.promoTier && existing.promoTier !== 'none'
          ? existing.promoTier
          : allowFreePost
            ? 'none'
            : 'regular';

      setPromoTier(hydratedTier);
      setPromoDays(validDays);
      setIsPromoPaid(Boolean(existing?.isPromoPaid));
      setPaymentReference(existing?.paymentReference || null);
    },
    [allowFreePost]
  );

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
