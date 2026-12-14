import React from 'react';
import { Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { PromoBadge, isPromoCurrentlyActive } from '../promo/PromoBadge';

interface RelatedProductCardProps {
  item: any;
  onPress: () => void;
  viewMode: 'grid' | 'list';
  cardWidth?: number;
}

export const RelatedProductCard = ({
  item,
  onPress,
  viewMode,
  cardWidth,
}: RelatedProductCardProps) => {
  const isList = viewMode === 'list';
  const { width: screenWidth } = useWindowDimensions();

  const numColumns = screenWidth >= 1024 ? 4 : screenWidth >= 768 ? 3 : 2;
  const horizontalPadding = 48;
  const totalGap = (numColumns - 1) * 12;
  const computedGridWidth =
    cardWidth ?? (screenWidth - horizontalPadding - totalGap) / numColumns;

  const hasActivePromo = isPromoCurrentlyActive(item.promoTier, item.promoExpiresAt);
  const isPremium = hasActivePromo && item.promoTier === 'premium';
  const hasBulk = Boolean(
    item.allowsBulk && Array.isArray(item.bulkOptions) && item.bulkOptions.length > 0
  );

  const fallbackImage = 'https://placehold.co';
  const rawImage =
    Array.isArray(item.images) && item.images.length > 0
      ? item.images[0]
      : item.image;
  const firstImage =
    typeof rawImage === 'string' && rawImage.trim().length > 0
      ? rawImage
      : fallbackImage;

  const formattedPrice =
    item.priceType === 'contact'
      ? 'Contact for price'
      : typeof item.price === 'number'
        ? `GHS ${item.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
        : item.price
          ? `GHS ${Number(item.price).toLocaleString()}`
          : 'Contact for price';

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={isList ? { width: '100%' } : { width: computedGridWidth }}
      className={`bg-white rounded-2xl p-3 mb-3 shadow-sm border ${isPremium
          ? 'border-amber-400'
          : hasActivePromo
            ? 'border-blue-300'
            : 'border-gray-100'
        } ${isList ? 'flex-row items-center gap-3' : 'flex-col'}`}
    >
      {/* Product Image */}
      <View
        style={
          isList
            ? { width: 96, height: 96 }
            : { width: '100%', aspectRatio: 1 }
        }
        className={`relative rounded-xl overflow-hidden bg-gray-100 ${isList ? '' : 'mb-2.5'
          }`}
      >
        <Image
          source={{ uri: firstImage }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={200}
          cachePolicy="disk"
        />

        {/* Grid Mode: Top-left Promo & Bulk Badge overlays */}
        {!isList && (hasActivePromo || hasBulk) && (
          <View className="absolute top-1.5 left-1.5 z-10 gap-1 items-start">
            {hasActivePromo && (
              <PromoBadge
                promoTier={item.promoTier}
                promoExpiresAt={item.promoExpiresAt}
              />
            )}

            {hasBulk && (
              <View className="bg-emerald-600/95 px-2 py-0.5 rounded flex-row items-center gap-1">
                <Ionicons name="layers-outline" size={10} color="#FFFFFF" />
                <Text className="text-white text-[9px] font-bold">
                  Bulk
                </Text>
              </View>
            )}
          </View>
        )}

        {Boolean(item.condition) && (
          <View className="absolute bottom-1.5 left-1.5 bg-black/70 px-2 py-0.5 rounded-md">
            <Text className="text-[9px] text-white font-bold uppercase tracking-wider">
              {item.condition}
            </Text>
          </View>
        )}
      </View>

      {/* Product Details */}
      <View className={isList ? 'flex-1 justify-between' : 'w-full'}>
        {/* List Mode: Inline Promo & Bulk Badges above title */}
        {isList && (hasActivePromo || hasBulk) && (
          <View className="mb-1 flex-row items-center gap-1.5 flex-wrap">
            {hasActivePromo && (
              <PromoBadge
                promoTier={item.promoTier}
                promoExpiresAt={item.promoExpiresAt}
              />
            )}

            {hasBulk && (
              <View className="bg-emerald-600 px-2 py-0.5 rounded flex-row items-center gap-1">
                <Ionicons name="layers-outline" size={10} color="#FFFFFF" />
                <Text className="text-white text-[9px] font-bold">
                  Bulk
                </Text>
              </View>
            )}
          </View>
        )}

        <Text
          className="text-gray-950 font-extrabold text-sm leading-snug mb-1"
          numberOfLines={1}
        >
          {item.title || item.name || 'Untitled Product'}
        </Text>

        <Text className="text-green-600 font-black text-xs mb-2" numberOfLines={1}>
          {formattedPrice}
        </Text>

        <Text
          numberOfLines={1}
          className="text-gray-500 text-[10px] font-medium mb-1 uppercase tracking-wide"
        >
          {[item.category, item.productType, item.subSubCategory]
            .filter(Boolean)
            .join(' • ')}
        </Text>

        {/* Location Footer */}
        <View className="pt-2 border-t border-gray-100 flex-row items-center">
          <Ionicons name="location-outline" size={12} color="#9CA3AF" />
          <Text
            className="text-[10px] text-gray-400 font-medium ml-0.5 flex-1"
            numberOfLines={1}
          >
            {[item.district, item.region].filter(Boolean).join(', ') || 'Ghana'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default RelatedProductCard;
