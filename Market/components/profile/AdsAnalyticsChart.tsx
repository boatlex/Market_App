import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface AdsAnalyticsChartProps {
  listings: any[];
}

export default function AdsAnalyticsChart({ listings = [] }: AdsAnalyticsChartProps) {
  const [activeTab, setActiveTab] = useState<'engagement' | 'categories'>('engagement');

  const analytics = useMemo(() => {
    let products = 0;
    let jobs = 0;
    let seeking = 0;
    let services = 0;
    let activeCount = 0;

    let totalViews = 0;
    let totalWishlists = 0;
    let totalContacts = 0;

    const productPerformance: { id: string; name: string; views: number; clicks: number }[] = [];

    listings.forEach((item) => {
      const isJobPosting = !!item.employer && 'isOpen' in item;
      const isSeekingJob =
        'seekerId' in item || item.listingType === 'seeking_job' || 'professionalHeadline' in item;
      const isService =
        'businessName' in item || item.category === 'Services' || item.listingType === 'service';

      if (isJobPosting) {
        jobs++;
        if (item.isOpen) activeCount++;
      } else if (isSeekingJob) {
        seeking++;
        if (item.isSearchingForJob) activeCount++;
      } else if (isService) {
        services++;
        if (item.availabilityStatus === 'Available') activeCount++;
      } else {
        products++;
        if (item.isAvailable) activeCount++;

        const views = Number(item.views ?? 0);
        const wishlists = Number(item.wishlistCount ?? 0);
        const clicks = Number(item.contactClicks ?? 0);

        totalViews += views;
        totalWishlists += wishlists;
        totalContacts += clicks;

        productPerformance.push({
          id: String(item._id),
          name: item.name || 'Untitled Product',
          views,
          clicks,
        });
      }
    });

    const topProducts = [...productPerformance]
      .sort((a, b) => b.views - a.views)
      .slice(0, 4);

    const maxViews = Math.max(...topProducts.map((p) => p.views), 1);
    const maxCategory = Math.max(products, jobs, seeking, services, 1);

    return {
      total: listings.length,
      activeCount,
      hasProducts: products > 0,
      totalViews,
      totalWishlists,
      totalContacts,
      topProducts,
      maxViews,
      maxCategory,
      categories: [
        { label: 'Product', count: products, color: 'bg-blue-600' },
        { label: 'Service', count: services, color: 'bg-amber-500' },
        { label: 'Hiring', count: jobs, color: 'bg-purple-600' },
        { label: 'Seeking', count: seeking, color: 'bg-teal-600' },
      ],
    };
  }, [listings]);

  if (analytics.total === 0) return null;

  const activePercent = Math.round((analytics.activeCount / analytics.total) * 100);

  return (
    <View className="w-full max-w-2xl self-center mb-4">
      <View className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
        {/* Header + Mode Switcher */}
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-gray-950 font-black text-sm">Performance & Stats</Text>
            <Text className="text-[11px] text-gray-500 font-medium">
              {analytics.activeCount}/{analytics.total} active ({activePercent}%)
            </Text>
          </View>

          <View className="flex-row bg-gray-100 p-1 rounded-xl">
            <TouchableOpacity
              onPress={() => setActiveTab('engagement')}
              className={`px-2.5 py-1 rounded-lg ${
                activeTab === 'engagement' ? 'bg-white shadow-sm' : ''
              }`}
            >
              <Text
                className={`text-[11px] font-bold ${
                  activeTab === 'engagement' ? 'text-gray-900' : 'text-gray-500'
                }`}
              >
                Engagement
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('categories')}
              className={`px-2.5 py-1 rounded-lg ${
                activeTab === 'categories' ? 'bg-white shadow-sm' : ''
              }`}
            >
              <Text
                className={`text-[11px] font-bold ${
                  activeTab === 'categories' ? 'text-gray-900' : 'text-gray-500'
                }`}
              >
                Categories
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {activeTab === 'engagement' ? (
          <View>
            {/* 3 KPI Summary Pills */}
            <View className="flex-row gap-2 mb-4">
              <View className="flex-1 bg-gray-50 rounded-xl p-2.5 border border-gray-100">
                <View className="flex-row items-center gap-1 mb-0.5">
                  <Ionicons name="eye-outline" size={13} color="#4B5563" />
                  <Text className="text-[10px] font-bold text-gray-500 uppercase">Views</Text>
                </View>
                <Text className="text-base font-black text-gray-950">
                  {analytics.totalViews.toLocaleString()}
                </Text>
              </View>

              <View className="flex-1 bg-red-50/60 rounded-xl p-2.5 border border-red-100/70">
                <View className="flex-row items-center gap-1 mb-0.5">
                  <Ionicons name="heart-outline" size={13} color="#EF4444" />
                  <Text className="text-[10px] font-bold text-red-600 uppercase">Saved</Text>
                </View>
                <Text className="text-base font-black text-gray-950">
                  {analytics.totalWishlists.toLocaleString()}
                </Text>
              </View>

              <View className="flex-1 bg-blue-50/60 rounded-xl p-2.5 border border-blue-100/70">
                <View className="flex-row items-center gap-1 mb-0.5">
                  <Ionicons name="call-outline" size={13} color="#2563EB" />
                  <Text className="text-[10px] font-bold text-blue-600 uppercase">Leads</Text>
                </View>
                <Text className="text-base font-black text-gray-950">
                  {analytics.totalContacts.toLocaleString()}
                </Text>
              </View>
            </View>

            {/* Horizontal Bar Chart of Top Viewed Products */}
            {analytics.hasProducts ? (
              <View className="gap-2.5">
                <Text className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                  Top Viewed Products
                </Text>
                {analytics.topProducts.map((prod) => {
                  const widthPercent = Math.max((prod.views / analytics.maxViews) * 100, 6);
                  return (
                    <View key={prod.id}>
                      <View className="flex-row justify-between items-center mb-1">
                        <Text
                          className="text-xs font-bold text-gray-800 flex-1 mr-3"
                          numberOfLines={1}
                        >
                          {prod.name}
                        </Text>
                        <Text className="text-[11px] font-semibold text-gray-500">
                          {prod.views.toLocaleString()} views • {prod.clicks} leads
                        </Text>
                      </View>
                      <View className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                        <View
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${widthPercent}%` }}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text className="text-xs text-gray-400 text-center py-2">
                Post a product listing to track views, saves, and contact leads.
              </Text>
            )}
          </View>
        ) : (
          /* Vertical Bar Graph by Listing Type */
          <View>
            <View className="flex-row items-end justify-between h-24 pt-3 px-2 border-b border-gray-100">
              {analytics.categories.map((cat) => {
                const heightPercent = Math.max((cat.count / analytics.maxCategory) * 100, 10);
                return (
                  <View key={cat.label} className="items-center flex-1">
                    <Text className="text-gray-900 font-black text-xs mb-1">{cat.count}</Text>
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
    </View>
  );
}
