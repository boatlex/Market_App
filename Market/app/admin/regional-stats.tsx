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
import RegionalAnalyticsChart from '../../components/admin/RegionalAnalyticsChart';

type SortMetric = 'total' | 'products' | 'services' | 'jobs' | 'jobSeekers';

const SORT_OPTIONS: { key: SortMetric; label: string }[] = [
  { key: 'total', label: 'All Activity' },
  { key: 'products', label: 'Products' },
  { key: 'services', label: 'Services' },
  { key: 'jobs', label: 'Jobs' },
  { key: 'jobSeekers', label: 'Job Seekers' },
];

const getMetricValue = (
  item: RegionStat | DistrictStat,
  metric: SortMetric,
  activeOnly: boolean
): number => {
  if (!activeOnly) return Number(item[metric] ?? 0);
  switch (metric) {
    case 'products':
      return Number(item.availableProducts ?? 0);
    case 'services':
      return Number(item.availableServices ?? 0);
    case 'jobs':
      return Number(item.openJobs ?? 0);
    case 'jobSeekers':
      return Number(item.activeJobSeekers ?? 0);
    case 'total':
    default:
      return (
        Number(item.availableProducts ?? 0) +
        Number(item.availableServices ?? 0) +
        Number(item.openJobs ?? 0) +
        Number(item.activeJobSeekers ?? 0)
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
  const [showChart, setShowChart] = useState(true);
  const [expandedRegions, setExpandedRegions] = useState<Record<string, boolean>>({});
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useAdminRegionalStats();

   const webInputReset = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : undefined
   
  const { rawRegions, summaryData } = useMemo(() => {
    const payload = (data as any)?.data ?? data;
    if (!payload) {
      return { rawRegions: [] as RegionStat[], summaryData: null };
    }

    if (Array.isArray(payload.regions)) {
      return {
        rawRegions: payload.regions as RegionStat[],
        summaryData: payload.summary ?? null,
      };
    }

    const regionMap = new Map<string, RegionStat>();

    const getOrCreateRegion = (rawName: any): RegionStat => {
      const name =
        typeof rawName === 'string' && rawName.trim().length > 0
          ? rawName.trim()
          : 'Unspecified';

      if (!regionMap.has(name)) {
        regionMap.set(name, {
          region: name,
          total: 0,
          products: 0,
          availableProducts: 0,
          services: 0,
          availableServices: 0,
          jobs: 0,
          openJobs: 0,
          jobSeekers: 0,
          activeJobSeekers: 0,
          districts: [],
        } as RegionStat);
      }
      return regionMap.get(name)!;
    };

    const productsArr = Array.isArray(payload.productsByRegion) ? payload.productsByRegion : [];
    const providersArr = Array.isArray(payload.providersByRegion) ? payload.providersByRegion : [];
    const jobsArr = Array.isArray(payload.jobsByRegion) ? payload.jobsByRegion : [];
    const usersArr = Array.isArray(payload.usersByRegion) ? payload.usersByRegion : [];



    productsArr.forEach((entry: any) => {
      const reg = getOrCreateRegion(entry._id);
      const count = Number(entry.count ?? 0);
      reg.products += count;
      reg.availableProducts += Number(entry.availableCount ?? count);
    });

    providersArr.forEach((entry: any) => {
      const reg = getOrCreateRegion(entry._id);
      const count = Number(entry.count ?? 0);
      reg.services += count;
      reg.availableServices += Number(entry.availableCount ?? count);
    });

    jobsArr.forEach((entry: any) => {
      const reg = getOrCreateRegion(entry._id);
      const count = Number(entry.count ?? 0);
      reg.jobs += count;
      reg.openJobs += Number(entry.openCount ?? count);
    });

    usersArr.forEach((entry: any) => {
      const reg = getOrCreateRegion(entry._id);
      const count = Number(entry.count ?? 0);
      reg.jobSeekers += count;
      reg.activeJobSeekers += Number(entry.activeCount ?? count);
    });

    const merged = Array.from(regionMap.values()).map((reg) => ({
      ...reg,
      total: reg.products + reg.services + reg.jobs + reg.jobSeekers,
    }));

       const summary = merged.reduce(
      (acc, r) => {
        acc.totalRegions += 1;
        acc.totalDistricts += Array.isArray(r.districts) ? r.districts.length : 0;
        acc.products += r.products;
        acc.availableProducts += r.availableProducts;
        acc.services += r.services;
        acc.availableServices += r.availableServices;
        acc.jobs += r.jobs;
        acc.openJobs += r.openJobs;
        acc.jobSeekers += r.jobSeekers;
        acc.activeJobSeekers += r.activeJobSeekers;
        acc.total += r.total;
        return acc;
      },
      {
        totalRegions: 0,
        totalDistricts: 0,
        total: 0,
        products: 0,
        availableProducts: 0,
        services: 0,
        availableServices: 0,
        jobs: 0,
        openJobs: 0,
        jobSeekers: 0,
        activeJobSeekers: 0,
      }
    );
   return { rawRegions: merged, summaryData: summary };
  }, [data]);

  const filteredRegions = useMemo(() => {
    if (!rawRegions.length) return [];
    const q = search.trim().toLowerCase();

    return rawRegions
      .map((region: RegionStat) => {
        const districtsList = Array.isArray(region.districts) ? region.districts : [];
        const baseDistricts = activeOnly
          ? districtsList.filter((d) => getMetricValue(d, 'total', true) > 0)
          : districtsList;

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

        const regionMatches = (region.region ?? '').toLowerCase().includes(q);

        const matchingDistricts = sortedDistricts
          .map((d: any) => {
            const districtMatches = (d.district ?? '').toLowerCase().includes(q);
            const allLocations = Array.isArray(d.locations) ? d.locations : [];

            const matchingLocations = allLocations.filter((loc: any) => {
              const locMatches = (loc.location ?? '').toLowerCase().includes(q);
              const subOrItemMatches = Array.isArray(loc.subcategories)
                ? loc.subcategories.some((sub: any) => {
                    const subNameMatches = (sub.name ?? '').toLowerCase().includes(q);
                    const itemNameMatches = Array.isArray(sub.items)
                      ? sub.items.some((it: any) =>
                          (it.name ?? '').toLowerCase().includes(q)
                        )
                      : false;
                    return subNameMatches || itemNameMatches;
                  })
                : false;

              return locMatches || subOrItemMatches;
            });

            if (districtMatches) {
              return d;
            }

            if (matchingLocations.length > 0) {
              return {
                ...d,
                locations: matchingLocations,
              };
            }

            return null;
          })
          .filter(Boolean);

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
  }, [rawRegions, search, sortBy, activeOnly]);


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


  {/* National Summary Banner */ }
  {
    summaryData && (
      <RegionalSummaryCard summary={summaryData} activeOnly={activeOnly} />
    )
  }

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
      {summaryData && (
        <RegionalSummaryCard summary={summaryData} activeOnly={activeOnly} />
      )}


      {/* Collapsible Regional Chart */}
      {filteredRegions.length > 0 && (
        <View className="mb-1">
          <View className="flex-row justify-end mb-2">
            <TouchableOpacity
              onPress={() => setShowChart((prev) => !prev)}
              activeOpacity={0.75}
              className="flex-row items-center gap-1.5 bg-white border border-gray-200 px-3 py-1.5 rounded-full"
            >
              <Ionicons
                name={showChart ? 'stats-chart' : 'stats-chart-outline'}
                size={13}
                color="#2563EB"
              />
              <Text className="text-xs font-bold text-gray-700">
                {showChart ? 'Hide Graph' : 'Show Graph'}
              </Text>
            </TouchableOpacity>
          </View>

          {showChart && (
            <RegionalAnalyticsChart
              regions={filteredRegions}
              sortBy={sortBy}
              activeOnly={activeOnly}
              onSelectRegion={(regionName) =>
                setExpandedRegions((prev) => ({
                  ...prev,
                  [regionName]: true,
                }))
              }
            />
          )}
        </View>
      )}

      {/* Search Bar */}
      <View className="flex-row items-center bg-white border border-gray-200 rounded-2xl px-3.5 py-2.5 mb-3 shadow-xs">
        <Ionicons name="search-outline" size={18} color="#9CA3AF" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search region, district, community, category, or item..."
          placeholderTextColor="#9CA3AF"
           style={webInputReset}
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
                  isExpanded={
                    search.trim().length > 0 || Boolean(expandedRegions[item.region])
                  }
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

