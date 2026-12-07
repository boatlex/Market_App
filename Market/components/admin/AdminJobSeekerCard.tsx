import React from 'react';
import { View, Text, Image, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { JobSeekerProfile } from '../../types';
import { PromoBadge, isPromoCurrentlyActive } from '../promo/PromoBadge';

interface AdminJobSeekerCardProps {
  seeker: JobSeekerProfile;
  onDelete: (seekerId: string) => void;
  isDeleting: boolean;
}

export default function AdminJobSeekerCard({
  seeker,
  onDelete,
  isDeleting,
}: AdminJobSeekerCardProps) {
  const userObj = typeof seeker.user === 'object' && seeker.user !== null ? seeker.user : null;
  const fullName = userObj
    ? `${userObj.firstName || ''} ${userObj.lastName || ''}`.trim() ||
      (userObj as any).name ||
      'Candidate File'
    : 'Candidate File';

  const avatarUri =
    seeker.profilePicture ||
    userObj?.profilePicture ||
    'https://placehold.co';

  const hasActivePromo = isPromoCurrentlyActive(seeker.promoTier, seeker.promoExpiresAt);
  const isPremium = hasActivePromo && seeker.promoTier === 'premium';

  const status = seeker.moderationStatus || 'pending';
  const statusBadge =
    status === 'approved'
      ? { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', label: 'Approved' }
      : status === 'rejected'
      ? { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', label: 'Rejected' }
      : { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', label: 'Pending' };

  const displaySalary = seeker.expectedSalary?.min
    ? `${seeker.expectedSalary.currency || 'GHS'} ${Number(
        seeker.expectedSalary.min
      ).toLocaleString(undefined, { maximumFractionDigits: 0 })} min`
    : 'Negotiable';

  const preferredTypesLabel =
    seeker.preferredJobTypes && seeker.preferredJobTypes.length > 0
      ? seeker.preferredJobTypes.length > 1
        ? `${seeker.preferredJobTypes[0]} +${seeker.preferredJobTypes.length - 1}`
        : seeker.preferredJobTypes[0]
      : '';

  const handleConfirmDelete = () => {
    Alert.alert(
      'Delete Job Seeker Profile',
      `Are you sure you want to permanently remove ${fullName}'s job seeker profile and uploaded resume?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(seeker._id),
        },
      ]
    );
  };

  return (
    <View
      className={`flex-row items-center bg-white rounded-2xl p-3 mb-2.5 border gap-3 ${
        isPremium
          ? 'border-amber-400'
          : hasActivePromo
          ? 'border-blue-300'
          : 'border-gray-200'
      }`}
    >
      <Image source={{ uri: avatarUri }} className="w-14 h-14 rounded-full bg-gray-100" />

      <View className="flex-1">
        {/* Promo, Moderation & WorkMode Badges */}
        <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
          <View className={`px-2 py-0.5 rounded-full border ${statusBadge.bg}`}>
            <Text className={`text-[9px] font-bold ${statusBadge.text}`}>
              {statusBadge.label}
            </Text>
          </View>

          {hasActivePromo && (
            <PromoBadge
              promoTier={seeker.promoTier}
              promoExpiresAt={seeker.promoExpiresAt}
              labelOverride={isPremium ? 'Top Candidate' : 'Active Seeker'}
            />
          )}

          {Boolean(seeker.workMode) && (
            <View className="bg-gray-100 px-2 py-0.5 rounded">
              <Text className="text-[9px] font-bold text-gray-700">{seeker.workMode}</Text>
            </View>
          )}
        </View>

        {/* Headline + Available/Hired Pill */}
        <View className="flex-row items-center gap-1.5">
          <Text className="text-sm font-bold text-gray-900 flex-shrink" numberOfLines={1}>
            {seeker.professionalHeadline || fullName}
          </Text>
          <View
            className={`px-1.5 py-0.5 rounded ${
              seeker.isSearchingForJob ? 'bg-emerald-50' : 'bg-gray-100'
            }`}
          >
            <Text
              className={`text-[9px] font-bold ${
                seeker.isSearchingForJob ? 'text-emerald-700' : 'text-gray-600'
              }`}
            >
              {seeker.isSearchingForJob ? 'Available' : 'Hired'}
            </Text>
          </View>
        </View>

        <Text className="text-xs text-gray-600 mt-0.5" numberOfLines={1}>
          {fullName} • <Text className="font-bold text-blue-600">{displaySalary}</Text>
        </Text>

        {/* Category, SeekJobType & Region/Preferred Types */}
        <View className="flex-row items-center flex-wrap gap-1 mt-1">
          {Boolean(seeker.category) && (
            <View className="bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded">
              <Text className="text-blue-700 text-[9px] font-bold capitalize">
                {seeker.category}
              </Text>
            </View>
          )}

          {Boolean(seeker.seekJobType) && (
            <View className="bg-purple-50 border border-purple-100 px-1.5 py-0.5 rounded">
              <Text className="text-purple-700 text-[9px] font-bold capitalize">
                {seeker.seekJobType}
              </Text>
            </View>
          )}

          <Text className="text-[11px] text-gray-400" numberOfLines={1}>
            {[seeker.region, preferredTypesLabel].filter(Boolean).join(' • ')}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        className="w-9 h-9 rounded-xl bg-red-50 items-center justify-center"
        disabled={isDeleting}
        onPress={handleConfirmDelete}
      >
        {isDeleting ? (
          <ActivityIndicator size="small" color="#DC2626" />
        ) : (
          <Ionicons name="trash-outline" size={20} color="#DC2626" />
        )}
      </TouchableOpacity>
    </View>
  );
}
