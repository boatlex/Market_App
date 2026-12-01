import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ModerationStatus } from '../../types';

interface ModerationStatusBadgeProps {
  status?: ModerationStatus;
  rejectionReason?: string;
  showApproved?: boolean;
}

const STATUS_CONFIG: Record<
  ModerationStatus,
  {
    bg: string;
    border: string;
    text: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconColor: string;
    label: string;
  }
> = {
  pending: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-700',
    icon: 'time-outline',
    iconColor: '#B45309',
    label: 'Pending Review',
  },
  approved: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-700',
    icon: 'checkmark-circle-outline',
    iconColor: '#047857',
    label: 'Published',
  },
  rejected: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-700',
    icon: 'alert-circle-outline',
    iconColor: '#B91C1C',
    label: 'Rejected',
  },
};

export default function ModerationStatusBadge({
  status = 'pending',
  rejectionReason,
  showApproved = true,
}: ModerationStatusBadgeProps) {
  if (status === 'approved' && !showApproved) {
    return null;
  }

  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;

  return (
    <View>
      {/* Status Pill */}
      <View
        className={`self-start flex-row items-center px-2.5 py-1 rounded-full border ${config.bg} ${config.border}`}
      >
        <Ionicons name={config.icon} size={13} color={config.iconColor} />
        <Text className={`text-[11px] font-bold ml-1 ${config.text}`}>
          {config.label}
        </Text>
      </View>

      {/* Rejection Reason Callout */}
      {status === 'rejected' && !!rejectionReason && (
        <View className="mt-2 bg-red-50 border border-red-100 rounded-xl p-2.5 flex-row items-start">
          <Ionicons name="information-circle-outline" size={16} color="#DC2626" />
          <View className="flex-1 ml-1.5">
            <Text className="text-[11px] font-bold text-red-800">
              Admin Feedback
            </Text>
            <Text className="text-xs text-red-700 mt-0.5 leading-4">
              {rejectionReason}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}
