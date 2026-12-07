import React from 'react';
import { View, Text, Image, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Job } from '../../types';
import { PromoBadge, isPromoCurrentlyActive } from '../promo/PromoBadge';

interface AdminJobCardProps {
  job: Job;
  onDelete: (jobId: string) => void;
  isDeleting: boolean;
}

export default function AdminJobCard({ job, onDelete, isDeleting }: AdminJobCardProps) {
  const imageUri =
    job.companyLogo || job.jobImage || 'https://placehold.co';

  const hasActivePromo = isPromoCurrentlyActive(job.promoTier, job.promoExpiresAt);
  const isPremium = hasActivePromo && job.promoTier === 'premium';

  const status = job.moderationStatus || 'pending';
  const statusBadge =
    status === 'approved'
      ? { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', label: 'Approved' }
      : status === 'rejected'
        ? { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', label: 'Rejected' }
        : { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', label: 'Pending' };

  const displaySalary = job.salary?.min
    ? `${job.salary.currency || 'GHS'} ${Number(job.salary.min).toLocaleString(undefined, {
      maximumFractionDigits: 0,
    })}${job.salary.max
      ? ` - ${Number(job.salary.max).toLocaleString(undefined, {
        maximumFractionDigits: 0,
      })}`
      : ''
    }`
    : 'Negotiable';


  const handleConfirmDelete = () => {
    Alert.alert(
      'Delete Job Listing',
      `Are you sure you want to permanently remove "${job.title}" at ${job.companyName}? This will also delete its uploaded images.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(job._id),
        },
      ]
    );
  };

  return (
    <View
      className={`flex-row items-center bg-white rounded-2xl p-3 mb-2.5 border gap-3 ${isPremium
          ? 'border-amber-400'
          : hasActivePromo
            ? 'border-blue-300'
            : 'border-gray-200'
        }`}
    >
      <Image source={{ uri: imageUri }} className="w-14 h-14 rounded-xl bg-gray-100" />

      <View className="flex-1">
        {/* Promo & Moderation Badges */}
        {(hasActivePromo || status !== 'approved') && (
          <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
            <View className={`px-2 py-0.5 rounded-full border ${statusBadge.bg}`}>
              <Text className={`text-[9px] font-bold ${statusBadge.text}`}>
                {statusBadge.label}
              </Text>
            </View>

            {hasActivePromo && (
              <PromoBadge
                promoTier={job.promoTier}
                promoExpiresAt={job.promoExpiresAt}
                labelOverride={isPremium ? 'Featured Job' : 'Urgent'}
              />
            )}
          </View>
        )}

        <View className="flex-row items-center gap-1.5">
          <Text className="text-sm font-bold text-gray-900 flex-shrink" numberOfLines={1}>
            {job.title}
          </Text>
          <View
            className={`px-1.5 py-0.5 rounded ${job.isOpen ? 'bg-emerald-50' : 'bg-gray-100'
              }`}
          >
            <Text
              className={`text-[9px] font-bold ${job.isOpen ? 'text-emerald-700' : 'text-gray-600'
                }`}
            >
              {job.isOpen ? 'Open' : 'Closed'}
            </Text>
          </View>
        </View>

        <Text className="text-xs font-semibold text-blue-600 mt-0.5" numberOfLines={1}>
          {job.companyName} • {job.workMode} • {displaySalary}
        </Text>

        <Text className="text-[11px] text-gray-500 mt-0.5" numberOfLines={1}>
          {job.category} • {job.region}
        </Text>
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
