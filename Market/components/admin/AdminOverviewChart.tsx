import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { AdminTab } from './AdminTabsHeader';

interface AdminOverviewChartProps {
  stats: any;
  onSelectTab?: (tab: AdminTab) => void;
}

export default function AdminOverviewChart({
  stats,
  onSelectTab,
}: AdminOverviewChartProps) {
  const [viewMode, setViewMode] = useState<'marketplace' | 'moderation'>('marketplace');

  const chartData = useMemo(() => {
    const resolved = stats?.data ?? stats ?? {};
    const reportBreakdown = resolved.reportBreakdown ?? {};

    const users = Number(resolved.totalUsers ?? 0);
    const products = Number(resolved.totalProducts ?? 0);
    const providers = Number(resolved.totalProviders ?? 0);
    const jobs = Number(resolved.totalJobs ?? 0);
    const jobSeekers = Number(resolved.totalJobSeekers ?? 0);

    const pendingReviews = Number(
      resolved.pendingReviews ?? resolved.pendingListings ?? 0
    );
    const pendingReports = Number(reportBreakdown.pending ?? 0);
    const underReviewReports = Number(reportBreakdown.under_review ?? 0);
    const resolvedReports = Number(reportBreakdown.resolved ?? 0);
    const newFeedback = Number(
      resolved.newFeedback ?? resolved.feedbackBreakdown?.new ?? 0
    );

    const marketplaceBars = [
      { label: 'Users', count: users, color: 'bg-blue-600', tab: 'users' as AdminTab },
      { label: 'Products', count: products, color: 'bg-emerald-600', tab: 'products' as AdminTab },
      { label: 'Providers', count: providers, color: 'bg-amber-500', tab: 'providers' as AdminTab },
      { label: 'Jobs', count: jobs, color: 'bg-purple-600', tab: 'jobs' as AdminTab },
      { label: 'Seekers', count: jobSeekers, color: 'bg-teal-600', tab: 'jobseekers' as AdminTab },
    ];

    const moderationBars = [
      { label: 'Reviews', count: pendingReviews, color: 'bg-indigo-600', tab: 'review' as AdminTab },
      { label: 'Pending', count: pendingReports, color: 'bg-red-600', tab: 'reports' as AdminTab },
      { label: 'In Review', count: underReviewReports, color: 'bg-amber-500', tab: 'reports' as AdminTab },
      { label: 'Resolved', count: resolvedReports, color: 'bg-emerald-600', tab: 'reports' as AdminTab },
      { label: 'Feedback', count: newFeedback, color: 'bg-blue-600', tab: 'feedback' as AdminTab },
    ];

    const maxMarketplace = Math.max(...marketplaceBars.map((b) => b.count), 1);
    const maxModeration = Math.max(...moderationBars.map((b) => b.count), 1);
    const totalEntities = users + products + providers + jobs + jobSeekers;

    return {
      marketplaceBars,
      moderationBars,
      maxMarketplace,
      maxModeration,
      totalEntities,
      pendingReports,
    };
  }, [stats]);

  if (!stats) return null;

  const activeBars =
    viewMode === 'marketplace' ? chartData.marketplaceBars : chartData.moderationBars;
  const maxVal =
    viewMode === 'marketplace' ? chartData.maxMarketplace : chartData.maxModeration;

  return (
    <View className="bg-white border border-gray-200 rounded-2xl p-4 mb-3 shadow-xs">
      {/* Header + Mode Switcher */}
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-1 pr-2">
          <Text className="text-gray-900 font-bold text-sm">
            {viewMode === 'marketplace' ? 'Platform Volume' : 'Moderation Queue'}
          </Text>
          <Text className="text-[11px] text-gray-500">
            {viewMode === 'marketplace'
              ? `${chartData.totalEntities.toLocaleString()} total records across platform`
              : `${chartData.pendingReports.toLocaleString()} pending reports awaiting action`}
          </Text>
        </View>

        <View className="flex-row bg-gray-100 p-1 rounded-xl shrink-0">
          <TouchableOpacity
            onPress={() => setViewMode('marketplace')}
            className={`px-2.5 py-1 rounded-lg ${
              viewMode === 'marketplace' ? 'bg-white shadow-xs' : ''
            }`}
          >
            <Text
              className={`text-[11px] font-bold ${
                viewMode === 'marketplace' ? 'text-gray-900' : 'text-gray-500'
              }`}
            >
              Platform
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setViewMode('moderation')}
            className={`px-2.5 py-1 rounded-lg ${
              viewMode === 'moderation' ? 'bg-white shadow-xs' : ''
            }`}
          >
            <Text
              className={`text-[11px] font-bold ${
                viewMode === 'moderation' ? 'text-gray-900' : 'text-gray-500'
              }`}
            >
              Queue
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Vertical Bar Graph */}
      <View className="flex-row items-end justify-between h-24 pt-3 px-1 border-b border-gray-100">
        {activeBars.map((bar) => {
          const heightPercent = Math.max((bar.count / maxVal) * 100, 10);
          return (
            <TouchableOpacity
              key={bar.label}
              activeOpacity={0.75}
              onPress={() => onSelectTab?.(bar.tab)}
              className="items-center flex-1"
            >
              <Text className="text-gray-900 font-extrabold text-xs mb-1">
                {bar.count.toLocaleString()}
              </Text>
              <View className="w-7 h-14 justify-end bg-gray-50 rounded-t-lg overflow-hidden">
                <View
                  className={`w-full rounded-t-lg ${
                    bar.count > 0 ? bar.color : 'bg-gray-200'
                  }`}
                  style={{ height: `${heightPercent}%` }}
                />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* X-Axis Labels */}
      <View className="flex-row justify-between px-1 pt-2">
        {activeBars.map((bar) => (
          <View key={bar.label} className="items-center flex-1">
            <Text className="text-gray-500 text-[10px] font-semibold" numberOfLines={1}>
              {bar.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
