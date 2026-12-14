import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { User } from '../../types';

interface AdminUserCardProps {
  user: User;
  onToggleVerify: (userId: string) => void;
  isToggling: boolean;
  onToggleSuspend: (userId: string) => void;
  isSuspending: boolean;
  onDelete: (userId: string) => void;
  isDeleting: boolean;
}

export default function AdminUserCard({
  user,
  onToggleVerify,
  isToggling,
  onToggleSuspend,
  isSuspending,
  onDelete,
  isDeleting,
}: AdminUserCardProps) {
  const userId = user._id || user.id || '';
  const isAccountVerified = Boolean(user.verified);
  const isAccountSuspended = Boolean(user.isSuspended);
  const isBusy = isToggling || isSuspending || isDeleting || !userId;

  const handleConfirmSuspend = () => {
    const actionLabel = isAccountSuspended ? 'Unsuspend' : 'Suspend';
    const message = isAccountSuspended
      ? `Restore account access for ${user.firstName} ${user.lastName}?`
      : `Suspend ${user.firstName} ${user.lastName}? They will be blocked from accessing their account until unsuspended.`;

    if (Platform.OS === 'web') {
      if (window.confirm(message)) {
        onToggleSuspend(userId);
      }
      return;
    }

    Alert.alert(`${actionLabel} User Account`, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: actionLabel,
        style: isAccountSuspended ? 'default' : 'destructive',
        onPress: () => onToggleSuspend(userId),
      },
    ]);
  };

  const handleConfirmDelete = () => {
    const message = `Permanently delete ${user.firstName} ${user.lastName} and all their listings, services, and uploaded files?`;

    if (Platform.OS === 'web') {
      if (window.confirm(message)) {
        onDelete(userId);
      }
      return;
    }

    Alert.alert('Delete User Account', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete User', style: 'destructive', onPress: () => onDelete(userId) },
    ]);
  };

  return (
    <View
      className={`flex-row items-center rounded-2xl p-3 mb-2.5 border gap-2 ${
        isAccountSuspended ? 'bg-red-50/40 border-red-200' : 'bg-white border-gray-200'
      }`}
    >
      {user.profilePicture ? (
        <Image
          source={{ uri: user.profilePicture }}
          className="w-12 h-12 rounded-full bg-gray-100"
        />
      ) : (
        <View className="w-12 h-12 rounded-full bg-gray-100 items-center justify-center">
          <Ionicons name="person-outline" size={22} color="#6B7280" />
        </View>
      )}

      <View className="flex-1">
        <View className="flex-row items-center gap-1 flex-wrap">
          <Text className="text-sm font-semibold text-gray-900 flex-shrink" numberOfLines={1}>
            {user.firstName} {user.lastName}
          </Text>
          {isAccountVerified && (
            <Ionicons name="checkmark-circle" size={15} color="#059669" />
          )}
          {isAccountSuspended && (
            <View className="bg-red-100 px-1.5 py-0.5 rounded-md">
              <Text className="text-[10px] font-bold text-red-700">Suspended</Text>
            </View>
          )}
        </View>
        <Text className="text-xs text-gray-500 mt-0.5" numberOfLines={1}>
          {user.email}
        </Text>
        <Text className="text-[11px] text-gray-400 mt-0.5">
          Joined {new Date(user.createdAt).toLocaleDateString()}
        </Text>
      </View>

      <View className="flex-row items-center gap-1.5">
        <TouchableOpacity
          disabled={isBusy}
          onPress={() => onToggleVerify(userId)}
          className={`px-2.5 py-2 rounded-xl items-center justify-center ${
            isAccountVerified ? 'bg-amber-50' : 'bg-emerald-600'
          }`}
        >
          {isToggling ? (
            <ActivityIndicator
              size="small"
              color={isAccountVerified ? '#D97706' : '#FFFFFF'}
            />
          ) : (
            <Text
              className={`text-xs font-bold ${
                isAccountVerified ? 'text-amber-700' : 'text-white'
              }`}
            >
              {isAccountVerified ? 'Unverify' : 'Verify'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          disabled={isBusy}
          onPress={handleConfirmSuspend}
          className={`px-2.5 py-2 rounded-xl items-center justify-center ${
            isAccountSuspended ? 'bg-blue-50' : 'bg-orange-50'
          }`}
        >
          {isSuspending ? (
            <ActivityIndicator
              size="small"
              color={isAccountSuspended ? '#2563EB' : '#EA580C'}
            />
          ) : (
            <Text
              className={`text-xs font-bold ${
                isAccountSuspended ? 'text-blue-700' : 'text-orange-700'
              }`}
            >
              {isAccountSuspended ? 'Unsuspend' : 'Suspend'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          className="w-9 h-9 rounded-xl bg-red-50 items-center justify-center"
          disabled={isBusy}
          onPress={handleConfirmDelete}
        >
          {isDeleting ? (
            <ActivityIndicator size="small" color="#DC2626" />
          ) : (
            <Ionicons name="trash-outline" size={19} color="#DC2626" />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
