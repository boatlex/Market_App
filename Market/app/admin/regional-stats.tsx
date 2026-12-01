import React, { useMemo, useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  ScrollView,
  Switch,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SafeScreen from '../../components/SafeScreen';
import { useAuth } from '../../contexts/authContext';
import useNotifications from '../../hooks/useNotifications';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import { useAdminRegionalStats } from '../../hooks/useAdmin';
import { RegionStat, DistrictStat } from '../../types';
import RefreshButton from '../../components/admin/RefreshButton';
import RegionalSummaryCard from '../../components/admin/RegionalSummaryCard';
import RegionStatCard from '../../components/admin/RegionalStatsCard';

type SortMetric = 'total' | 'products' | 'services' | 'jobs' | 'jobSeekers';

const SORT_OPTIONS: { key: SortMetric; label: string }[] = [
  { key: 'total', label: 'All Activity' },
  { key: 'products', label: 'Products' },
  { key: 'services', label: 'Services' },
  { key: 'jobs', label: 'Jobs' },
  { key: 'jobSeekers', label: 'Job Seekers' },
];

// Helper to resolve either active count or all-time count for sorting/filtering
const getMetricValue = (
  item: RegionStat | DistrictStat,
  metric: SortMetric,
  activeOnly: boolean
): number => {
  if (!activeOnly) return item[metric];
  switch (metric) {
    case 'products':
      return item.availableProducts;
    case 'services':
      return item.availableServices;
    case 'jobs':
      return item.openJobs;
    case 'jobSeekers':
      return item.activeJobSeekers;
    case 'total':
    default:
      return (
        item.availableProducts +
        item.availableServices +
        item.openJobs +
        item.activeJobSeekers
      );
  }
};

export default function RegionalStatsScreen() {
  const router = useRouter();
  const { user, isInitializing: isAuthLoading } = useAuth();
  const { unreadCount } = useNotifications();

  const isAdmin = user?.role === 'admin';

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortMetric>('total');
  const [activeOnly, setActiveOnly] = useState(false);
  const [expandedRegions, setExpandedRegions] = useState<Record<string, boolean>>({});
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useAdminRegionalStats();

  const filteredRegions = useMemo(() => {
    const regionsList = (data as any)?.regions ?? (Array.isArray(data) ? data : []);
    if (!regionsList.length) return [];
    const q = search.trim().toLowerCase();

    return regionsList
      .map((region: RegionStat) => {
        const baseDistricts = activeOnly
          ? region.districts.filter((d) => getMetricValue(d, 'total', true) > 0)
          : region.districts;

        const sortedDistricts = [...baseDistricts].sort(
          (a, b) =>
            getMetricValue(b, sortBy, activeOnly) -
            getMetricValue(a, sortBy, activeOnly)
        );

        if (!q) {
          if (activeOnly && getMetricValue(region, 'total', true) === 0) {
            return null;
          }
          return {
            ...region,
            districts: sortedDistricts,
          };
        }

        const regionMatches = region.region.toLowerCase().includes(q);
        const matchingDistricts = sortedDistricts.filter((d) =>
          d.district.toLowerCase().includes(q)
        );

        if (regionMatches) {
          if (activeOnly && getMetricValue(region, 'total', true) === 0) {
            return null;
          }
          return {
            ...region,
            districts: sortedDistricts,
          };
        }

        if (matchingDistricts.length > 0) {
          return {
            ...region,
            districts: matchingDistricts,
          };
        }

        return null;
      })
      .filter((r: RegionStat | null): r is RegionStat => r !== null)
      .sort(
        (a: RegionStat, b: RegionStat) =>
          getMetricValue(b, sortBy, activeOnly) -
          getMetricValue(a, sortBy, activeOnly)
      );
  }, [data, search, sortBy, activeOnly]);

  if (isAuthLoading) {
    return (
      <SafeScreen>
        <View className="flex-1 bg-gray-50 items-center justify-center">
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      </SafeScreen>
    );
  }

  if (user?.role !== 'admin') {
    return <Redirect href="/(tabs)" />;
  }

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin');
    }
  };

  const toggleRegion = (regionName: string) => {
    setExpandedRegions((prev) => ({
      ...prev,
      [regionName]: !prev[regionName],
    }));
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const summaryData = (data as any)?.summary;

  const headerElement = (
    <View className="w-full max-w-2xl self-center px-4 mb-3">
      {/* Intro Subtitle */}
      <View className="mb-4">
        <Text className="text-xl font-bold text-gray-900">
          Regional Distribution
        </Text>
        <Text className="text-xs text-gray-500 mt-1">
          Marketplace listings, services, and job activity across Ghana&apos;s regions and districts.
        </Text>
      </View>

       {/* National Summary Banner */}
      {data?.summary && (
        <RegionalSummaryCard summary={data.summary} activeOnly={activeOnly} />
      )}

      {/* Search Bar */}
      <View className="flex-row items-center bg-white border border-gray-200 rounded-2xl px-3.5 py-2.5 mb-3 shadow-xs">
        <Ionicons name="search-outline" size={18} color="#9CA3AF" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search region or district (e.g. Greater Accra, Kumasi)..."
          placeholderTextColor="#9CA3AF"
          autoCorrect={false}
          className="flex-1 ml-2.5 text-sm text-gray-900"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Active-Only Filter Switch */}
      <View className="flex-row items-center justify-between bg-white border border-gray-200 rounded-2xl px-4 py-3 mb-3 shadow-xs">
        <View className="flex-1 pr-3">
          <Text className="text-xs font-semibold text-gray-900">
            Active & Available Only
          </Text>
          <Text className="text-[11px] text-gray-500 mt-0.5">
            Show only available products, services, open jobs & active seekers
          </Text>
        </View>
        <Switch
          value={activeOnly}
          onValueChange={setActiveOnly}
          trackColor={{ false: '#D1D5DB', true: '#93C5FD' }}
          thumbColor={activeOnly ? '#2563EB' : '#F3F4F6'}
        />
      </View>

      {/* Sort Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        className="mb-2"
        contentContainerStyle={{ gap: 8 }}
      >
        {SORT_OPTIONS.map((option) => {
          const active = sortBy === option.key;
          return (
            <TouchableOpacity
              key={option.key}
              onPress={() => setSortBy(option.key)}
              className={`px-3.5 py-1.5 rounded-full border ${active ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-200'
                }`}
            >
              <Text
                className={`text-xs font-semibold ${active ? 'text-white' : 'text-gray-700'
                  }`}
              >
                Sort: {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <SafeScreen>
      <View
        className="flex-1 bg-gray-50 overflow-hidden"
        style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
      >
        {/* Sticky Top Bar (Matches FeedbackScreen & AdminScreen) */}
        <View className="px-5 pt-12 pb-4 bg-white border-b border-gray-100 flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 pr-3">
            <TouchableOpacity
              onPress={handleBack}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="mr-3 p-1"
            >
              <Ionicons name="arrow-back" size={24} color="#111827" />
            </TouchableOpacity>
            <Text className="text-xl font-bold text-gray-900" numberOfLines={1}>
              Regional Insights
            </Text>
          </View>

          <View className="flex-row items-center gap-2.5">
            <RefreshButton isRefreshing={isRefreshing} onRefresh={handleRefresh} />

            <TouchableOpacity
              onPress={() => setIsMenuOpen(true)}
              activeOpacity={0.75}
              style={{ width: 42, height: 42 }}
              className="bg-gray-900 rounded-xl items-center justify-center relative"
            >
              <Ionicons name="menu" size={24} color="#FFFFFF" />
              {unreadCount > 0 && (
                <View className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 border border-white" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#2563EB" />
            <Text className="text-xs text-gray-500 mt-3">
              Loading regional statistics...
            </Text>
          </View>
        ) : isError ? (
          <View className="flex-1 items-center justify-center px-6">
            <View className="w-full max-w-2xl bg-white rounded-3xl border border-gray-100 p-6 items-center shadow-xs">
              <Ionicons name="alert-circle-outline" size={36} color="#DC2626" />
              <Text className="text-sm font-semibold text-gray-900 mt-2">
                Failed to load regional statistics
              </Text>
              <Text className="text-xs text-gray-500 text-center mt-1 mb-4">
                Please check your connection and try refreshing.
              </Text>
              <TouchableOpacity
                onPress={handleRefresh}
                className="bg-blue-600 px-5 py-2.5 rounded-xl"
              >
                <Text className="text-xs font-bold text-white">Try Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <FlatList
            data={filteredRegions}
            keyExtractor={(item) => item.region}
            ListHeaderComponent={headerElement}
            contentContainerStyle={{ paddingTop: 16, paddingBottom: 140 }}
            showsVerticalScrollIndicator={Platform.OS === 'web'}
            keyboardShouldPersistTaps="handled"
            ItemSeparatorComponent={() => <View className="h-3" />}
            renderItem={({ item }) => (
              <View className="w-full max-w-2xl self-center px-4">
                <RegionStatCard
                  region={item}
                  isExpanded={Boolean(expandedRegions[item.region])}
                  activeOnly={activeOnly}
                  onToggle={() => toggleRegion(item.region)}
                />
              </View>
            )}

            ListEmptyComponent={
              <View className="w-full max-w-2xl self-center px-4">
                <View className="py-16 items-center justify-center bg-white rounded-3xl border border-gray-100 shadow-xs">
                  <Ionicons name="map-outline" size={36} color="#9CA3AF" />
                  <Text className="text-sm text-gray-500 mt-2">
                    No matching regions or districts found.
                  </Text>
                </View>
              </View>
            }
          />
        )}

        <ProfileMenuDrawer
          visible={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          isAdmin={isAdmin}
          unreadCount={unreadCount}
        />
      </View>
    </SafeScreen>
  );
}
