import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import SafeScreen from '../../components/SafeScreen';
import { useMyPromoHistory } from '../../hooks/useMyPromoHistory';

type StatusFilter = 'all' | 'success' | 'pending' | 'failed';

const STATUS_BADGES: Record<string, { bg: string; text: string; label: string }> = {
  success: { bg: 'bg-emerald-100', text: 'text-emerald-800', label: 'PAID' },
  pending: { bg: 'bg-amber-100', text: 'text-amber-800', label: 'PENDING' },
  failed: { bg: 'bg-red-100', text: 'text-red-700', label: 'FAILED' },
};

const TYPE_INFO: Record<string, { label: string; route: string }> = {
  product: { label: 'Product Promo', route: '/sell' },
  job: { label: 'Job Vacancy Promo', route: '/create-job' },
  service: { label: 'Service Profile Promo', route: '/create-service' },
  seekJob: { label: 'Job Seeker Promo', route: '/seek-job' },
  advert: { label: 'Advert Banner', route: '/admin' },
};

export default function UserPaymentHistoryScreen() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const { data, isLoading, refetch, isRefetching } = useMyPromoHistory({
    page,
    limit: 15,
    status: statusFilter,
  });

  const payments = data?.payments || [];
  const summary = data?.summary;
  const pagination = data?.pagination;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const renderPaymentCard = ({ item }: { item: any }) => {
    const badge = STATUS_BADGES[item.status] || STATUS_BADGES.pending;
    const typeMeta = TYPE_INFO[item.listingType] || {
      label: item.listingType,
      route: '/(tabs)',
    };
    const isPremium = item.promoTier === 'premium';
    const listing = item.consumedListingId;
    const listingTitle =
      listing?.name ||
      listing?.title ||
      listing?.businessName ||
      listing?.professionalHeadline ||
      null;
    const listingThumb =
      listing?.images?.[0] || listing?.jobImage || listing?.imageUrl || null;

    const formattedDate = new Date(item.paidAt || item.createdAt).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    return (
      <View className="w-full max-w-2xl self-center px-4">
        <View className="bg-white border border-gray-100 rounded-2xl p-4 shadow-xs">
          {/* Top Row */}
          <View className="flex-row items-center justify-between mb-1.5">
            <View className="flex-row items-center gap-2 flex-wrap">
              <Text className="text-base font-black text-gray-900">
                GHS {Number(item.amountGhs || 0).toFixed(2)}
              </Text>
              <View
                className={`px-2 py-0.5 rounded-full ${
                  isPremium ? 'bg-amber-100' : 'bg-blue-100'
                }`}
              >
                <Text
                  className={`text-[10px] font-extrabold uppercase ${
                    isPremium ? 'text-amber-800' : 'text-blue-700'
                  }`}
                >
                  {item.promoDays}d {item.promoTier}
                </Text>
              </View>
            </View>

            <View className={`px-2.5 py-1 rounded-full ${badge.bg}`}>
              <Text className={`text-[10px] font-extrabold ${badge.text}`}>
                {badge.label}
              </Text>
            </View>
          </View>

          <Text className="text-xs font-bold text-gray-700 mb-1">{typeMeta.label}</Text>

          {/* Reference & Date */}
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-[11px] font-mono text-gray-400" selectable>
              {item.reference}
            </Text>
            <Text className="text-[11px] text-gray-400">{formattedDate}</Text>
          </View>

          {/* Status Footer */}
          {item.status === 'success' && (
            <View className="pt-2.5 border-t border-gray-100">
              {item.isConsumed ? (
                <View className="flex-row items-center gap-2">
                  {listingThumb && (
                    <Image
                      source={{ uri: listingThumb }}
                      className="w-7 h-7 rounded-lg bg-gray-100"
                    />
                  )}
                  <Ionicons name="checkmark-circle" size={16} color="#16A34A" />
                  <Text
                    className="text-xs font-semibold text-gray-700 flex-1"
                    numberOfLines={1}
                  >
                    {listingTitle ? `Applied to: ${listingTitle}` : 'Applied to listing'}
                  </Text>
                </View>
              ) : (
                <View className="flex-row items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  <View className="flex-row items-center gap-1.5 flex-1 pr-2">
                    <Ionicons name="wallet-outline" size={16} color="#B45309" />
                    <Text className="text-xs font-bold text-amber-800">
                      Unused Credit Available
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => router.push(typeMeta.route as any)}
                    className="bg-amber-600 px-3 py-1.5 rounded-lg"
                  >
                    <Text className="text-[11px] font-extrabold text-white">
                      Use Credit
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeScreen>
      <View
        className="flex-1 bg-gray-50 overflow-hidden"
        style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
      >
        {/* Header */}
        <View className="px-5 pt-12 pb-4 bg-white border-b border-gray-100 flex-row items-center justify-between">
          <View className="flex-row items-center">
            <TouchableOpacity onPress={handleBack} className="mr-3 p-1">
              <Ionicons name="arrow-back" size={24} color="#111827" />
            </TouchableOpacity>
            <Text className="text-xl font-bold text-gray-900">Payment History</Text>
          </View>

          <TouchableOpacity
            onPress={() => refetch()}
            disabled={isRefetching}
            className="p-2 bg-gray-100 rounded-xl"
          >
            <Ionicons name="refresh" size={18} color="#374151" />
          </TouchableOpacity>
        </View>

        <FlatList
          data={payments}
          keyExtractor={(item) => item._id}
          renderItem={renderPaymentCard}
          ItemSeparatorComponent={() => <View className="h-3" />}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 120 }}
          ListHeaderComponent={
            <View className="w-full max-w-2xl self-center px-4 mb-4">
              {/* Summary Cards */}
              <View className="flex-row gap-3 mb-3">
                <View className="flex-1 bg-gray-900 rounded-2xl p-4">
                  <Text className="text-xs font-semibold text-gray-400">Total Spent</Text>
                  <Text className="text-lg font-black text-white mt-0.5">
                    GHS {Number(summary?.totalSpentGhs || 0).toLocaleString()}
                  </Text>
                </View>

                <View className="flex-1 bg-white border border-gray-100 rounded-2xl p-4 shadow-xs">
                  <Text className="text-xs font-semibold text-amber-600">
                    Unused Credits
                  </Text>
                  <Text className="text-lg font-black text-amber-700 mt-0.5">
                    {summary?.unusedCreditsCount ?? 0}
                  </Text>
                </View>
              </View>

              {/* Status Filter Pills */}
              <View className="flex-row gap-2">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'success', label: 'Paid' },
                    { key: 'pending', label: 'Pending' },
                    { key: 'failed', label: 'Failed' },
                  ] as { key: StatusFilter; label: string }[]
                ).map((chip) => {
                  const active = statusFilter === chip.key;
                  return (
                    <TouchableOpacity
                      key={chip.key}
                      onPress={() => {
                        setStatusFilter(chip.key);
                        setPage(1);
                      }}
                      className={`px-3.5 py-1.5 rounded-full border ${
                        active ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-200'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          active ? 'text-white' : 'text-gray-700'
                        }`}
                      >
                        {chip.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          }
          ListEmptyComponent={
            <View className="w-full max-w-2xl self-center px-4">
              {isLoading ? (
                <View className="py-16 items-center">
                  <ActivityIndicator size="large" color="#2563EB" />
                  <Text className="text-xs text-gray-500 mt-3">Loading receipts...</Text>
                </View>
              ) : (
                               <View className="py-16 items-center bg-white rounded-3xl border border-gray-100">
                  <Ionicons name="receipt-outline" size={36} color="#9CA3AF" />
                  <Text className="text-sm text-gray-500 mt-2">
                    No promo payments found
                  </Text>
                </View>
              )}
            </View>
          }
          ListFooterComponent={
            pagination && pagination.totalPages > 1 ? (
              <View className="w-full max-w-2xl self-center px-4 mt-4">
                <View className="flex-row items-center justify-between bg-white border border-gray-100 rounded-2xl px-4 py-3 shadow-xs">
                  <TouchableOpacity
                    disabled={page <= 1}
                    onPress={() => setPage((p) => Math.max(1, p - 1))}
                    className={`flex-row items-center px-3 py-1.5 rounded-xl bg-gray-100 ${
                      page <= 1 ? 'opacity-40' : ''
                    }`}
                  >
                    <Ionicons name="chevron-back" size={16} color="#374151" />
                    <Text className="text-xs font-semibold text-gray-700 ml-1">Prev</Text>
                  </TouchableOpacity>

                  <Text className="text-xs font-medium text-gray-600">
                    Page {pagination.currentPage} of {pagination.totalPages}
                  </Text>

                  <TouchableOpacity
                    disabled={!pagination.hasNextPage}
                    onPress={() => setPage((p) => p + 1)}
                    className={`flex-row items-center px-3 py-1.5 rounded-xl bg-gray-100 ${
                      !pagination.hasNextPage ? 'opacity-40' : ''
                    }`}
                  >
                    <Text className="text-xs font-semibold text-gray-700 mr-1">Next</Text>
                    <Ionicons name="chevron-forward" size={16} color="#374151" />
                  </TouchableOpacity>
                </View>
              </View>
            ) : undefined
          }
        />
      </View>
    </SafeScreen>
  );
}
