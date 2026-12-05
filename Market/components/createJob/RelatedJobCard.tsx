import React from 'react';
import { Text, TouchableOpacity, View, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from 'expo-image';
import { JobItem } from '../../hooks/useGetJobs';
import { PromoBadge, isPromoCurrentlyActive } from '../promo/PromoBadge';

interface RelatedJobCardProps {
  item: JobItem;
  onPress: () => void;
  viewMode: 'grid' | 'list';
}

const { width } = Dimensions.get('window');
// Accounts for px-6 (48px total) container padding + 12px gap between 2 columns
const GRID_CARD_WIDTH = (width - 60) / 2;

export const RelatedJobCard = ({ item, onPress, viewMode }: RelatedJobCardProps) => {
  const isList = viewMode === 'list';

  const hasActivePromo = isPromoCurrentlyActive(item.promoTier, item.promoExpiresAt);
  const isPremium = hasActivePromo && item.promoTier === 'premium';
  const promoLabel = isPremium ? 'Featured Job' : 'Urgent';

  const fallbackImage = "https://placehold.co";
  const displayImage = item.jobImage && item.jobImage.trim().length > 0 ? item.jobImage : fallbackImage;

  const displaySalary = item.salary?.min
    ? `${item.salary.currency || 'GHS'} ${Number(item.salary.min).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
    : "Negotiable";

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={isList ? { width: '100%' } : { width: GRID_CARD_WIDTH }}
      className={`bg-white rounded-2xl p-3 mb-3 shadow-sm border ${
        isPremium
          ? 'border-amber-400'
          : hasActivePromo
          ? 'border-blue-300'
          : 'border-gray-100'
      } ${isList ? 'flex-row items-center gap-3' : 'flex-col justify-between'}`}
    >
      {/* Image Banner */}
      <View
        className={`relative rounded-xl overflow-hidden bg-gray-100 ${
          isList ? 'w-24 h-24' : 'w-full aspect-video mb-2.5'
        }`}
      >
        <Image
          source={{ uri: displayImage }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={200}
          cachePolicy="disk"
        />

        {/* Grid Mode: Top-left Promo Badge overlay */}
        {!isList && hasActivePromo && (
          <View className="absolute top-1.5 left-1.5 z-10">
            <PromoBadge
              promoTier={item.promoTier}
              promoExpiresAt={item.promoExpiresAt}
              labelOverride={promoLabel}
            />
          </View>
        )}

        <View className="absolute bottom-1.5 left-1.5 bg-blue-600/90 px-2 py-0.5 rounded-md">
          <Text className="text-[9px] text-white font-black uppercase tracking-wider">
            {item.workMode || 'On-site'}
          </Text>
        </View>
      </View>

      {/* Details Section */}
      <View className="flex-1 justify-between">
        <View>
          {/* List Mode: Inline Promo Badge above title */}
          {isList && hasActivePromo && (
            <View className="mb-1">
              <PromoBadge
                promoTier={item.promoTier}
                promoExpiresAt={item.promoExpiresAt}
                labelOverride={promoLabel}
              />
            </View>
          )}

          <Text
            className="text-gray-950 font-extrabold text-sm leading-snug mb-0.5"
            numberOfLines={1}
          >
            {item.title}
          </Text>
          <Text
            className="text-gray-400 font-semibold text-[11px] mb-2"
            numberOfLines={1}
          >
            {item.companyName}
          </Text>
        </View>

        {/* Salary & Location */}
        <View
          className={`pt-2 border-t border-gray-100 ${
            isList ? 'flex-row items-center justify-between' : 'flex-col gap-1'
          }`}
        >
          <Text className="text-blue-600 font-black text-xs" numberOfLines={1}>
            {displaySalary}
            {item.salary?.min ? (
              <Text className="text-[9px] text-gray-400 font-medium">
                /{item.salary?.period || 'mo'}
              </Text>
            ) : null}
          </Text>

          <View className={`flex-row items-center ${isList ? 'max-w-[45%]' : ''}`}>
            <Ionicons name="location-outline" size={12} color="#9CA3AF" />
            <Text
              className="text-[10px] text-gray-400 font-medium ml-0.5"
              numberOfLines={1}
            >
              {item.location || item.district || 'Accra'}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default RelatedJobCard;
