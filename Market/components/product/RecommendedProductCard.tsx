import React from 'react';
import { View, Text, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Product } from '../../types';
import { isPromoCurrentlyActive } from '../promo/PromoBadge';

interface TrendingProductCardProps {
  item: Product;
  onPress?: () => void;
  cardWidth?: number;
}

export const RecommendedProductCard = ({
  item,
  onPress,
  cardWidth,
}: TrendingProductCardProps) => {
  const { width: screenWidth } = useWindowDimensions();

  // Matches the exact dimensions of ProductCard
  const computedWidth = cardWidth ?? (screenWidth >= 768 ? 220 : 170);
  const imageHeight = screenWidth >= 768 ? 200 : 150;

  const displayImage = item.images && item.images.length > 0 ? item.images[0] : null;
  const hasActivePromo = isPromoCurrentlyActive(item.promoTier, item.promoExpiresAt);
  const isPremium = hasActivePromo && item.promoTier === 'premium';

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      className={`bg-white rounded-2xl overflow-hidden mb-3 shadow-sm relative border ${
        isPremium
          ? 'border-amber-400'
          : hasActivePromo
          ? 'border-blue-300'
          : 'border-gray-100'
      }`}
      style={{ width: computedWidth }}
    >
      {/* IMAGE TRACK CONTAINER (Same height as original ProductCard) */}
      <View className="relative bg-gray-100" style={{ height: imageHeight }}>
        {displayImage ? (
          <Image
            source={{ uri: displayImage }}
            style={{ width: '100%', height: imageHeight }}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View className="flex-1 items-center justify-center bg-gray-200">
            <Ionicons name="image-outline" size={32} color="#888" />
          </View>
        )}
      </View>

      {/* MINIMAL FOOTER: CATEGORY ONLY */}
      <View className="px-3 py-2.5 bg-white">
        <Text
          numberOfLines={1}
          className="text-gray-700 text-[11px] font-bold uppercase tracking-wide"
        >
          {item.category || 'Trending'}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default RecommendedProductCard;
