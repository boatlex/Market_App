import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { RegionStat } from '../../types';

export type ChartSortMetric = 'total' | 'products' | 'services' | 'jobs' | 'jobSeekers';

interface RegionalAnalyticsChartProps {
  regions: RegionStat[];
  sortBy: ChartSortMetric;
  activeOnly: boolean;
  onSelectRegion?: (region: string) => void;
}

const METRIC_LABELS: Record<ChartSortMetric, string> = {
  total: 'All Activity',
  products: 'Products',
  services: 'Services',
  jobs: 'Jobs',
  jobSeekers: 'Job Seekers',
};

const getRegionMetric = (
  item: RegionStat,
  metric: ChartSortMetric,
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

export default function RegionalAnalyticsChart({
  regions = [],
  sortBy,
  activeOnly,
  onSelectRegion,
}: RegionalAnalyticsChartProps) {
  const [activeTab, setActiveTab] = useState<'regions' | 'breakdown'>('regions');

  const analytics = useMemo(() => {
    let products = 0;
    let services = 0;
    let jobs = 0;
    let jobSeekers = 0;

    const rankedRegions = regions
      .map((region) => {
        products += activeOnly
          ? Number(region.availableProducts ?? 0)
          : Number(region.products ?? 0);
        services += activeOnly
          ? Number(region.availableServices ?? 0)
          : Number(region.services ?? 0);
        jobs += activeOnly
          ? Number(region.openJobs ?? 0)
          : Number(region.jobs ?? 0);
        jobSeekers += activeOnly
          ? Number(region.activeJobSeekers ?? 0)
          : Number(region.jobSeekers ?? 0);

        return {
          region: region.region,
          value: getRegionMetric(region, sortBy, activeOnly),
        };
      })
      .sort((a, b) => b.value - a.value);

    const topRegions = rankedRegions.slice(0, 5);
    const maxRegionValue = Math.max(...topRegions.map((r) => r.value), 1);
    const maxCategory = Math.max(products, services, jobs, jobSeekers, 1);

    return {
      topRegions,
      maxRegionValue,
      maxCategory,
      categories: [
        { label: 'Products', count: products, color: 'bg-blue-600' },
        { label: 'Services', count: services, color: 'bg-amber-500' },
        { label: 'Jobs', count: jobs, color: 'bg-purple-600' },
        { label: 'Seekers', count: jobSeekers, color: 'bg-teal-600' },
      ],
    };
  }, [regions, sortBy, activeOnly]);

  if (!regions || regions.length === 0) return null;

  return (
    <View className="bg-white border border-gray-100 rounded-2xl p-4 mb-3 shadow-xs">
      {/* Header + View Switcher */}
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-1 pr-2">
          <Text className="text-gray-950 font-black text-sm">
            {activeTab === 'regions'
              ? `Top Regions (${METRIC_LABELS[sortBy]})`
              : 'Category Distribution'}
          </Text>
          <Text className="text-[11px] text-gray-500 font-medium">
            {activeOnly ? 'Showing active listings only' : 'Showing all-time volume'}
          </Text>
        </View>

        <View className="flex-row bg-gray-100 p-1 rounded-xl shrink-0">
          <TouchableOpacity
            onPress={() => setActiveTab('regions')}
            className={`px-2.5 py-1 rounded-lg ${
              activeTab === 'regions' ? 'bg-white shadow-xs' : ''
            }`}
          >
            <Text
              className={`text-[11px] font-bold ${
                activeTab === 'regions' ? 'text-gray-900' : 'text-gray-500'
              }`}
            >
              Regions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('breakdown')}
            className={`px-2.5 py-1 rounded-lg ${
              activeTab === 'breakdown' ? 'bg-white shadow-xs' : ''
            }`}
          >
            <Text
              className={`text-[11px] font-bold ${
                activeTab === 'breakdown' ? 'text-gray-900' : 'text-gray-500'
              }`}
            >
              Verticals
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {activeTab === 'regions' ? (
        /* Horizontal Bar Chart of Top 5 Regions */
        <View className="gap-2.5">
          {analytics.topRegions.map((item, idx) => {
            const widthPercent = Math.max((item.value / analytics.maxRegionValue) * 100, 6);
            return (
              <TouchableOpacity
                key={item.region}
                activeOpacity={0.75}
                onPress={() => onSelectRegion?.(item.region)}
              >
                <View className="flex-row justify-between items-center mb-1">
                  <Text
                    className="text-xs font-bold text-gray-800 flex-1 mr-3"
                    numberOfLines={1}
                  >
                    {idx + 1}. {item.region}
                  </Text>
                  <Text className="text-[11px] font-bold text-gray-600">
                    {item.value.toLocaleString()}
                  </Text>
                </View>
                <View className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                  <View
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${widthPercent}%` }}
                  />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        /* Vertical Bar Graph by Marketplace Vertical */
        <View>
          <View className="flex-row items-end justify-between h-24 pt-3 px-2 border-b border-gray-100">
            {analytics.categories.map((cat) => {
              const heightPercent = Math.max((cat.count / analytics.maxCategory) * 100, 10);
              return (
                <View key={cat.label} className="items-center flex-1">
                  <Text className="text-gray-900 font-black text-xs mb-1">
                    {cat.count.toLocaleString()}
                  </Text>
                  <View className="w-8 h-14 justify-end bg-gray-50 rounded-t-lg overflow-hidden">
                    <View
                      className={`w-full rounded-t-lg ${
                        cat.count > 0 ? cat.color : 'bg-gray-200'
                      }`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </View>
                </View>
              );
            })}
          </View>

          <View className="flex-row justify-between px-2 pt-2">
            {analytics.categories.map((cat) => (
              <View key={cat.label} className="items-center flex-1">
                <Text className="text-gray-500 text-[10px] font-bold">{cat.label}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
