import React from 'react';
import { View, Text, Image, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ServiceProvider } from '../../types';
import { PromoBadge, isPromoCurrentlyActive } from '../promo/PromoBadge';

interface AdminProviderCardProps {
  provider: ServiceProvider;
  onToggleVerify: (providerId: string) => void;
  isToggling: boolean;
  onDelete: (providerId: string) => void;
  isDeleting: boolean;
}

export default function AdminProviderCard({
  provider,
  onToggleVerify,
  isToggling,
  onDelete,
  isDeleting,
}: AdminProviderCardProps) {
  const ownerName =
    typeof provider.user === 'object' && provider.user !== null
      ? `${provider.user.firstName} ${provider.user.lastName}`
      : 'Provider';

  const avatarUri =
    Array.isArray(provider.portfolioImages) && provider.portfolioImages.length > 0
      ? provider.portfolioImages[0]
      : 'https://placehold.co';

  const hasActivePromo = isPromoCurrentlyActive(provider.promoTier, provider.promoExpiresAt);
  const isPremium = hasActivePromo && provider.promoTier === 'premium';

  const status = provider.moderationStatus || 'pending';
  const statusBadge =
    status === 'approved'
      ? { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', label: 'Approved' }
      : status === 'rejected'
      ? { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', label: 'Rejected' }
      : { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', label: 'Pending' };

  const basisLabel = provider.pricing?.basis
    ? `/${provider.pricing.basis.toString().replace('per ', '')}`
    : '';

  const displayRate = provider.pricing?.rate
    ? `${provider.pricing.currency || 'GHS'} ${Number(provider.pricing.rate).toLocaleString(
        undefined,
        { maximumFractionDigits: 0 }
      )}${basisLabel}`
    : 'Contact for Quote';

  const isAvailable = provider.availabilityStatus === 'Available';

  const handleConfirmDelete = () => {
    Alert.alert(
      'Delete Service Provider',
      `Permanently remove "${provider.businessName}" and all portfolio images?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(provider._id) },
      ]
    );
  };

  return (
    <View
      className={`flex-row items-center bg-white rounded-2xl p-3 mb-2.5 border gap-2.5 ${
        isPremium
          ? 'border-amber-400'
          : hasActivePromo
          ? 'border-blue-300'
          : 'border-gray-200'
      }`}
    >
      <Image source={{ uri: avatarUri }} className="w-14 h-14 rounded-xl bg-gray-100" />

      <View className="flex-1">
        {/* Moderation, Promo & Availability Badges */}
        <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
          <View className={`px-2 py-0.5 rounded-full border ${statusBadge.bg}`}>
            <Text className={`text-[9px] font-bold ${statusBadge.text}`}>
              {statusBadge.label}
            </Text>
          </View>

          {hasActivePromo && (
            <PromoBadge
              promoTier={provider.promoTier}
              promoExpiresAt={provider.promoExpiresAt}
              labelOverride={isPremium ? 'Top Rated Spot' : 'Boosted Pro'}
            />
          )}

          <View
            className={`px-1.5 py-0.5 rounded ${
              isAvailable ? 'bg-green-50' : 'bg-amber-50'
            }`}
          >
            <Text
              className={`text-[9px] font-bold ${
                isAvailable ? 'text-green-700' : 'text-amber-700'
              }`}
            >
              {provider.availabilityStatus || 'Unavailable'}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1">
          <Text className="text-sm font-bold text-gray-900 flex-shrink" numberOfLines={1}>
            {provider.businessName || 'Unnamed Business'}
          </Text>
          {provider.isVerifiedProvider && (
            <Ionicons name="checkmark-circle" size={16} color="#2563EB" />
          )}
        </View>

        <Text className="text-xs font-semibold text-blue-600 mt-0.5" numberOfLines={1}>
          {displayRate}
        </Text>

        <Text className="text-[11px] text-gray-500 mt-0.5" numberOfLines={1}>
          {provider.category} • {provider.serviceType} • By {ownerName} (
          {provider.location || provider.district || provider.region || 'Ghana'})
        </Text>
      </View>

      <TouchableOpacity
        disabled={isToggling || isDeleting}
        onPress={() => onToggleVerify(provider._id)}
        className={`px-2.5 py-2 rounded-xl items-center justify-center ${
          provider.isVerifiedProvider ? 'bg-amber-50' : 'bg-blue-600'
        }`}
      >
        {isToggling ? (
          <ActivityIndicator
            size="small"
            color={provider.isVerifiedProvider ? '#D97706' : '#FFFFFF'}
          />
        ) : (
          <Text
            className={`text-xs font-bold ${
              provider.isVerifiedProvider ? 'text-amber-700' : 'text-white'
            }`}
          >
            {provider.isVerifiedProvider ? 'Unverify' : 'Verify'}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        className="w-9 h-9 rounded-xl bg-red-50 items-center justify-center"
        disabled={isDeleting || isToggling}
        onPress={handleConfirmDelete}
      >
        {isDeleting ? (
          <ActivityIndicator size="small" color="#DC2626" />
        ) : (
          <Ionicons name="trash-outline" size={19} color="#DC2626" />
        )}
      </TouchableOpacity>
    </View>
  );
}
