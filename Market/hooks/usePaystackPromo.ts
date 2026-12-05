import { useState } from 'react';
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

  const showNotice = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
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

      // 1. Initialize transaction on your backend (converts GHS to pesewas on server or client)
      const { data } = await api.post('/payments/promo/initialize', {
        email: payload.email,
        amount: Math.round(payload.amountGhs * 100), // Paystack expects pesewas for GHS
        currency: 'GHS',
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

      // 2. Open Paystack checkout on Web or Mobile
      if (Platform.OS === 'web') {
        await WebBrowser.openBrowserAsync(authorization_url);
      } else {
        await WebBrowser.openAuthSessionAsync(authorization_url);
      }

      // 3. Verify transaction status with your backend after checkout closes
      const verifyRes = await api.get(`/payments/promo/verify/${reference}`);
      if (verifyRes.data?.status === 'success' || verifyRes.data?.verified) {
        onVerified(reference);
        showNotice('Payment Successful', `Your GHS ${payload.amountGhs} promo payment is confirmed.`);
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
        'Unable to process Paystack payment.';
      showNotice('Payment Error', errMsg);
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    payForPromo,
    isProcessing,
  };
};
