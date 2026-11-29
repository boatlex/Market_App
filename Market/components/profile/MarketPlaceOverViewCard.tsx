import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Href, useRouter } from 'expo-router';

export default function MarketplaceOverviewCard() {
  const router = useRouter();

  return (
    <View className="px-4 py-6">
      <Text className="text-lg font-bold text-gray-800 mb-3">My Marketplace</Text>
      <View className="flex-row gap-3">
        {/* My Listings Card */}
        <TouchableOpacity
          className="flex-1 bg-white p-4 rounded-2xl shadow-sm items-center border border-gray-100"
          onPress={() => router.push('/(profile)/my-adds' as Href)}
          activeOpacity={0.7}
        >
          <View className="w-12 h-12 rounded-full bg-blue-50 items-center justify-center mb-1.5">
            <Ionicons name="storefront-outline" size={24} color="#2563EB" />
          </View>
          <Text className="font-bold text-gray-900 text-sm">My Listings</Text>
          <Text className="text-gray-500 text-xs mt-0.5">Manage your ads</Text>
        </TouchableOpacity>

        {/* Make Money Card */}
        <TouchableOpacity
          className="flex-1 bg-white p-4 rounded-2xl shadow-sm items-center border border-gray-100"
          onPress={() => router.push('/(profile)/make-money' as Href)}
          activeOpacity={0.7}
        >
          <View className="w-12 h-12 rounded-full bg-emerald-50 items-center justify-center mb-1.5">
            <Ionicons name="cash-outline" size={24} color="#10B981" />
          </View>
          <Text className="font-bold text-gray-900 text-sm">Make Money</Text>
          <Text className="text-gray-500 text-xs mt-0.5">Sell, serve & earn</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
