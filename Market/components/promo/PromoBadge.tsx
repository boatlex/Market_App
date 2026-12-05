import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PromoTier } from '../../types';

interface PromoBadgeProps {
  promoTier?: PromoTier | string;
  promoExpiresAt?: string | null;
  labelOverride?: string;
  size?: 'sm' | 'md';
}

export const isPromoCurrentlyActive = (
  promoTier?: PromoTier | string,
  promoExpiresAt?: string | null
): boolean => {
  if (!promoTier || promoTier === 'none') return false;
  if (!promoExpiresAt) return true;
  const expiryTime = new Date(promoExpiresAt).getTime();
  return !Number.isNaN(expiryTime) && expiryTime > Date.now();
};

export const PromoBadge: React.FC<PromoBadgeProps> = ({
  promoTier,
  promoExpiresAt,
  labelOverride,
  size = 'sm',
}) => {
  if (!isPromoCurrentlyActive(promoTier, promoExpiresAt)) {
    return null;
  }

  const isPremium = promoTier === 'premium';
  const defaultLabel = isPremium ? 'Top Featured' : 'Boosted';
  const label = labelOverride || defaultLabel;

  const isSmall = size === 'sm';

  return (
    <View
      className={`flex-row items-center self-start rounded-full border ${
        isSmall ? 'px-2 py-0.5 gap-1' : 'px-2.5 py-1 gap-1.5'
      } ${
        isPremium
          ? 'bg-amber-500 border-amber-400'
          : 'bg-blue-600 border-blue-500'
      }`}
    >
      <Ionicons
        name={isPremium ? 'flame' : 'trending-up'}
        size={isSmall ? 11 : 13}
        color="#FFFFFF"
      />
      <Text
        className={`font-extrabold text-white tracking-wide ${
          isSmall ? 'text-[10px]' : 'text-xs'
        }`}
      >
        {label}
      </Text>
    </View>
  );
};
