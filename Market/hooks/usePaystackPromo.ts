import { useState, useRef } from 'react';
import { Platform, Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { api } from '../lib/api';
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
}

export const usePaystackPromo = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const activeRef = useRef<{
    reference: string;
    amountGhs: number;
    onVerified: (reference: string) => void;
  } | null>(null);
  const isVerifying = useRef(false);

  const showNotice = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const verifyAndComplete = async () => {
    const current = activeRef.current;
    if (!current || isVerifying.current) return;

    isVerifying.current = true;
    setCheckoutUrl(null); // Closes the Paystack modal immediately

    try {
      const verifyRes = await api.get(`/payments/promo/verify/${current.reference}`);
      if (verifyRes.data?.status === 'success' || verifyRes.data?.verified) {
        current.onVerified(current.reference);
        showNotice('Payment Successful', `Your GHS ${current.amountGhs} promo payment is confirmed.`);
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

  const closeCheckout = () => {
    setCheckoutUrl(null);
    setIsProcessing(false);
    activeRef.current = null;
  };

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

      const { data } = await api.post('/payments/promo/initialize', {
        email: payload.email,
        amount: Math.round(payload.amountGhs * 100),
        currency: 'GHS',
        callbackUrl: 'https://example.com',
        metadata: {
          purpose: 'listing_promo',
          listingType: payload.listingType,
          promoTier: payload.promoTier,
          promoDays: payload.promoDays,
        },
      });

      const { authorization_url, reference } = data;
      if (!authorization_url || !reference) {
        throw new Error('Could not initialize Paystack checkout.');
      }

      if (Platform.OS === 'web') {
        await WebBrowser.openBrowserAsync(authorization_url);
        activeRef.current = { reference, amountGhs: payload.amountGhs, onVerified };
        await verifyAndComplete();
      } else {
        activeRef.current = { reference, amountGhs: payload.amountGhs, onVerified };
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
