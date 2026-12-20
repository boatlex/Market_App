import { useState, useRef, useEffect } from 'react';
import { Platform, Alert } from 'react-native';
import { api } from '../lib/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ListingPromoCategory,
  PromoDurationDays,
  PromoTierKey,
} from '../constants/promo/promoConfig';

interface InitializePromoPayload {
  email: string;
  amountGhs: number;
  listingType: ListingPromoCategory;
  promoTier: Exclude<PromoTierKey, 'none'>;
  promoDays: PromoDurationDays;
  category?: string;
  excludeListingId?: string;
}
export interface QuotaSlot {
  used: number;
  limit: number | null;
  remaining: number | null;
  isUnlimited: boolean;
  isLimitReached: boolean;
}

export interface PromoQuotaResponse {
  listingType: ListingPromoCategory;
  category: string | null;
  none: QuotaSlot;
  regular: Record<PromoDurationDays, QuotaSlot>;
  premium: Record<PromoDurationDays, QuotaSlot>;
}


export interface UnconsumedPromoCredit {
  _id: string;
  reference: string;
  listingType: ListingPromoCategory;
  promoTier: Exclude<PromoTierKey, 'none'>;
  promoDays: PromoDurationDays;
  amountGhs: number;
  paidAt: string | null;
  createdAt: string;
}

export interface UnconsumedPromoResponse {
  success: boolean;
  hasUnconsumed: boolean;
  latestCredit: UnconsumedPromoCredit | null;
  credits: UnconsumedPromoCredit[];
}

export const usePaystackPromo = (onWebVerified?: (reference: string) => void) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const activeRef = useRef<{
    reference: string;
    amountGhs: number;
    onVerified: (reference: string) => void;
  } | null>(null);
  const isVerifying = useRef(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const queryClient = useQueryClient();

  const clearPollTimer = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPollTimer();
  }, []);

  const showNotice = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const verifyReference = async (
    reference: string,
    amountGhs?: number,
    onVerified?: (ref: string) => void
  ) => {
    if (!reference || isVerifying.current) return;

    isVerifying.current = true;
    setIsProcessing(true);
    setCheckoutUrl(null);

    try {
      const verifyRes = await api.get(`/payments/promo/verify/${reference}`);
      if (verifyRes.data?.status === 'success' || verifyRes.data?.verified) {
        const callback = onVerified || onWebVerified;
        if (callback) callback(reference);
        queryClient.invalidateQueries({ queryKey: ['promo-quota'] });
        queryClient.invalidateQueries({ queryKey: ['unconsumed-promo'] });
        queryClient.invalidateQueries({ queryKey: ["my-promo-history"] });
        showNotice(
          'Payment Successful',
          amountGhs
            ? `Your GHS ${amountGhs} promo payment is confirmed. You can now post your listing.`
            : 'Your promo payment is confirmed. You can now post your listing.'
        );
      } else {
        showNotice(
          'Payment Incomplete',
          'We could not confirm your Paystack payment. Please try again if you were not charged.'
        );
      }
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to verify Paystack payment.';
      showNotice('Payment Error', errMsg);
    } finally {
      activeRef.current = null;
      isVerifying.current = false;
      setIsProcessing(false);
    }
  };

  const verifyAndComplete = async () => {
    const current = activeRef.current;
    if (!current) return;
    await verifyReference(current.reference, current.amountGhs, current.onVerified);
  };

  const closeCheckout = () => {
    clearPollTimer();
    setCheckoutUrl(null);
    setIsProcessing(false);
    activeRef.current = null;
  };

  // Fallback: auto-verifies if web checkout used a same-tab redirect
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const refFromUrl = params.get('reference') || params.get('trxref');

    if (refFromUrl) {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState({}, document.title, cleanUrl);
      verifyReference(refFromUrl);
    }
  }, []);

  const payForPromo = async (
    payload: InitializePromoPayload,
    onVerified: (reference: string) => void
  ) => {
    if (!payload.email) {
      showNotice('Account Email Required', 'Please ensure your account has a valid email address.');
      return;
    }

    try {
      setIsProcessing(true);

      const callbackUrl =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.location.origin
          : 'https://standard.paystack.co/close';


      const { data } = await api.post('/payments/promo/initialize', {
        email: payload.email,
        amount: Math.round(payload.amountGhs * 100),
        currency: 'GHS',
        callbackUrl,
        metadata: {
          purpose: 'listing_promo',
          listingType: payload.listingType,
          ...(payload.category && { category: payload.category }),
          ...(payload.excludeListingId && { excludeListingId: payload.excludeListingId }),
          promoTier: payload.promoTier,
          promoDays: payload.promoDays,
        },
      });


      const { authorization_url, reference } = data;
      if (!authorization_url || !reference) {
        throw new Error('Could not initialize Paystack checkout.');
      }

      activeRef.current = { reference, amountGhs: payload.amountGhs, onVerified };

      if (Platform.OS === 'web') {
        const width = 500;
        const height = 650;
        const left = window.screenX + (window.outerWidth - width) / 2;
        const top = window.screenY + (window.outerHeight - height) / 2;

        const popup = window.open(
          authorization_url,
          'PaystackCheckout',
          `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
        );

        // Fallback to same-tab redirect if the browser blocks popups
        if (!popup) {
          window.location.href = authorization_url;
          return;
        }

        clearPollTimer();
        pollTimerRef.current = setInterval(async () => {
          if (popup.closed) {
            clearPollTimer();
            await verifyAndComplete();
            return;
          }

          try {
            if (popup.location.origin === window.location.origin) {
              popup.close();
              clearPollTimer();
              await verifyAndComplete();
            }
          } catch {
            // Expected cross-origin error while the popup is still on paystack.com
          }
        }, 500);
      } else {
        setCheckoutUrl(authorization_url); // Opens <PaystackCheckoutModal />
      }
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to process Paystack payment.';
      showNotice('Payment Error', errMsg);
      setIsProcessing(false);
    }
  };

  return {
    payForPromo,
    isProcessing,
    checkoutUrl,
    verifyAndComplete,
    closeCheckout,
  };
};


export const useUnconsumedPromo = (
  listingType: ListingPromoCategory,
  enabled = true
) => {
  return useQuery<UnconsumedPromoResponse>({
    queryKey: ['unconsumed-promo', listingType],
    queryFn: async () => {
      const { data } = await api.get('/payments/promo/unconsumed', {
        params: { listingType },
      });
      return data;
    },
    enabled,
    staleTime: 15_000,
  });
};


export const usePromoQuota = ({
  listingType,
  category = '',
  excludeListingId = '',
  enabled = true,
}: {
  listingType: ListingPromoCategory;
  category?: string;
  excludeListingId?: string;
  enabled?: boolean;
}) => {
  const needsCategory = listingType === 'product';

  return useQuery<PromoQuotaResponse>({
    queryKey: ['promo-quota', listingType, category, excludeListingId],
    queryFn: async () => {
      const { data } = await api.get('/payments/promo/quota', {
        params: {
          listingType,
          ...(category && { category }),
          ...(excludeListingId && { excludeListingId }),
        },
      });
      return data;
    },
    enabled: enabled && (!needsCategory || Boolean(category.trim())),
    staleTime: 30_000,
  });
};
