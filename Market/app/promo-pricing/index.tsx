import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Href, useRouter } from 'expo-router';
import SafeScreen from '../../components/SafeScreen';
import { useAuth } from '../../contexts/authContext';
import useNotifications from '../../hooks/useNotifications';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import {
  ListingPromoCategory,
  PROMO_CONFIG_BY_TYPE,
  PROMO_DAY_OPTIONS,
  PromoDurationDays,
  FREE_PRODUCT_LIMITS_BY_CATEGORY,
} from '../../constants/promo/promoConfig';

const LISTING_TABS: {
  key: ListingPromoCategory;
  shortLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  postRoute: Href;
  ctaText: string;
}[] = [
  {
    key: 'product',
    shortLabel: 'Products',
    icon: 'bag-handle-outline',
    postRoute: '/sell' as Href,
    ctaText: 'Post a Product',
  },
  {
    key: 'service',
    shortLabel: 'Services',
    icon: 'construct-outline',
    postRoute: '/(tabs)/services' as Href,
    ctaText: 'Create Service Profile',
  },
  {
    key: 'job',
    shortLabel: 'Jobs',
    icon: 'briefcase-outline',
    postRoute: '/(tabs)/jobs' as Href,
    ctaText: 'Post a Job Vacancy',
  },
  {
    key: 'seekJob',
    shortLabel: 'Job Seeker',
    icon: 'person-outline',
    postRoute: '/(tabs)/jobs' as Href,
    ctaText: 'Boost Job Seeker Profile',
  },
  {
    key: 'advert',
    shortLabel: 'Adverts',
    icon: 'megaphone-outline',
    postRoute: '/(profile)/feedback' as Href,
    ctaText: 'Inquire About Adverts',
  },
];

const CATEGORY_ALLOWANCES: {
  category: string;
  limitLabel: string;
  isPaidOnly?: boolean;
}[] = [
  { category: 'Electronics', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['electronics']} Free` },
  { category: 'Phones & Tablets', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['phones & tablets']} Free` },
  { category: 'Heavy Equipment & Tools', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['heavy equipment & commercial tools']} Free` },
  { category: 'Property & Real Estate', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['property & real estate']} Free` },
  { category: 'Home, Furniture & Appliances', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['home, furniture & appliances']} Free` },
  { category: 'Fashion & Beauty', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['fashion & beauty']} Free` },
  { category: 'Health & Wellness', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['health & wellness']} Free` },
  { category: 'Pets & Animals', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['pets & animals']} Free` },
  { category: 'Agriculture & Foods', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['agriculture']} Free` },
  { category: 'Babies & Kids Items', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['babies & kids items']} Free` },
  { category: 'Sports, Arts & Outdoors', limitLabel: `${FREE_PRODUCT_LIMITS_BY_CATEGORY['sports, arts & outdoors']} Free` },
  { category: 'Other', limitLabel: 'Unlimited Free' },
  { category: 'Enterprise Shops', limitLabel: 'Paid Promo Required', isPaidOnly: true },
  { category: 'Cars & SUVs', limitLabel: 'Paid Promo Required', isPaidOnly: true },
  { category: 'Buses & MicroBuses', limitLabel: 'Paid Promo Required', isPaidOnly: true },
  { category: 'Trucks & Trailers', limitLabel: 'Paid Promo Required', isPaidOnly: true },
];

export default function PromoPricingScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const isAdmin = user?.role === 'admin';

  const [selectedType, setSelectedType] = useState<ListingPromoCategory>('product');
  const [selectedDays, setSelectedDays] = useState<PromoDurationDays>(7);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const activeConfig = PROMO_CONFIG_BY_TYPE[selectedType];
  const activeTabMeta =
    LISTING_TABS.find((t) => t.key === selectedType) || LISTING_TABS[0];

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(profile)/how-it-works' as Href);
    }
  };

  return (
    <SafeScreen>
      <View
        className="flex-1 bg-gray-50 overflow-hidden"
        style={Platform.OS === 'web' ? { height: '100dvh' as any } : undefined}
      >
        {/* Sticky Top Header Bar */}
        <View className="px-5 pt-12 pb-4 bg-white border-b border-gray-100 flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 pr-3">
            <TouchableOpacity
              onPress={handleBack}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="mr-3 p-1"
            >
              <Ionicons name="arrow-back" size={24} color="#111827" />
            </TouchableOpacity>
            <View className="flex-1">
              <Text className="text-xl font-bold text-gray-900" numberOfLines={1}>
                Promos & Pricing
              </Text>
              <Text className="text-xs text-gray-500" numberOfLines={1}>
                Boost tiers, durations & free category slots
              </Text>
            </View>
          </View>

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

        <ScrollView
          className="flex-1 w-full"
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={Platform.OS === 'web'}
        >
          <View className="w-full max-w-2xl self-center px-4">
            {/* Hero Intro */}
            <View className="bg-gray-900 rounded-3xl p-5 mb-5">
              <View className="flex-row items-center gap-2 mb-1.5">
                <Ionicons name="rocket-outline" size={20} color="#FBBF24" />
                <Text className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                  Boost Visibility Across Ghana
                </Text>
              </View>
              <Text className="text-lg font-extrabold text-white">
                Compare Promo Tiers & Durations
              </Text>
              <Text className="text-xs text-gray-300 mt-1 leading-5">
                Select a listing category and duration (7, 14, or 30 days) to compare Regular and Premium placement rates in GHS.
              </Text>
            </View>

            {/* Step 1: Listing Category Selector */}
            <Text className="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-2">
              1. Choose Listing Type
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={Platform.OS === 'web'}
              className="mb-5"
              contentContainerStyle={{ gap: 8, paddingBottom: Platform.OS === 'web' ? 6 : 0 }}
            >
              {LISTING_TABS.map((tab) => {
                const isActive = selectedType === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    onPress={() => setSelectedType(tab.key)}
                    activeOpacity={0.8}
                    className={`flex-row items-center gap-1.5 px-4 py-2.5 rounded-2xl border ${
                      isActive
                        ? 'bg-blue-600 border-blue-600'
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <Ionicons
                      name={tab.icon}
                      size={16}
                      color={isActive ? '#FFFFFF' : '#374151'}
                    />
                    <Text
                      className={`text-xs font-bold ${
                        isActive ? 'text-white' : 'text-gray-800'
                      }`}
                    >
                      {tab.shortLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Step 2: Duration Selector */}
            <Text className="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-2">
              2. Select Promo Duration
            </Text>
            <View className="flex-row gap-2.5 mb-5">
              {PROMO_DAY_OPTIONS.map((days) => {
                const isActive = selectedDays === days;
                const savingsHint =
                  days === 14 ? 'Popular' : days === 30 ? 'Best Value' : 'Starter';
                return (
                  <TouchableOpacity
                    key={days}
                    onPress={() => setSelectedDays(days)}
                    activeOpacity={0.8}
                    className={`flex-1 py-3 px-2 rounded-2xl border-2 items-center ${
                      isActive
                        ? 'bg-gray-900 border-gray-900'
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <Text
                      className={`text-sm font-black ${
                        isActive ? 'text-white' : 'text-gray-900'
                      }`}
                    >
                      {days} Days
                    </Text>
                    <Text
                      className={`text-[10px] font-bold mt-0.5 ${
                        isActive ? 'text-amber-300' : 'text-gray-400'
                      }`}
                    >
                      {savingsHint}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
                        {/* Step 3: Regular vs Premium Tier Cards */}
            <Text className="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-2">
              3. {activeConfig.label} Packages ({selectedDays} Days)
            </Text>

            <View className="gap-3.5 mb-5">
              {activeConfig.tiers.map((tier) => {
                const isPremium = tier.id === 'premium';
                const price = tier.pricesByDays[selectedDays];
                const perDay = (price / selectedDays).toFixed(2);

                return (
                  <View
                    key={tier.id}
                    className={`rounded-3xl p-5 border-2 bg-white shadow-xs ${
                      isPremium ? 'border-amber-400' : 'border-blue-500'
                    }`}
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <View className="flex-row items-center gap-2">
                        <Text className="text-base font-extrabold text-gray-900">
                          {tier.title}
                        </Text>
                        <View
                          className={`px-2.5 py-0.5 rounded-full ${
                            isPremium ? 'bg-amber-100' : 'bg-blue-100'
                          }`}
                        >
                          <Text
                            className={`text-[10px] font-extrabold uppercase ${
                              isPremium ? 'text-amber-800' : 'text-blue-700'
                            }`}
                          >
                            {tier.badgeText}
                          </Text>
                        </View>
                      </View>

                      <View className="items-end">
                        <Text className="text-lg font-black text-gray-900">
                          GHS {price}
                        </Text>
                        <Text className="text-[10px] font-semibold text-gray-400">
                          ~GHS {perDay}/day
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row items-center gap-1.5 bg-gray-50 px-3 py-2 rounded-xl mb-3">
                      <Ionicons
                        name="swap-vertical-outline"
                        size={15}
                        color={isPremium ? '#B45309' : '#1D4ED8'}
                      />
                      <Text className="text-xs font-semibold text-gray-700 flex-1">
                        {tier.sortingSummary}
                      </Text>
                    </View>

                    <View className="gap-1.5">
                      {tier.perks.map((perk) => (
                        <View key={perk} className="flex-row items-center gap-2">
                          <Ionicons
                            name="checkmark-circle"
                            size={15}
                            color={isPremium ? '#D97706' : '#16A34A'}
                          />
                          <Text className="text-xs text-gray-600 flex-1">
                            {perk}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Action CTA */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push(activeTabMeta.postRoute)}
              className="bg-green-600 py-3.5 rounded-2xl items-center flex-row justify-center gap-2 mb-6 shadow-sm"
            >
              <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
              <Text className="text-white text-sm font-extrabold">
                {activeTabMeta.ctaText}
              </Text>
            </TouchableOpacity>

            {/* Product Category Free Limits & Paid-Only Table */}
            {selectedType === 'product' && (
              <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs mb-4">
                <View className="flex-row items-center gap-2 mb-1">
                  <Ionicons name="layers-outline" size={18} color="#111827" />
                  <Text className="text-base font-extrabold text-gray-900">
                    Free Product Slots by Category
                  </Text>
                </View>
                <Text className="text-xs text-gray-500 mb-3.5 leading-5">
                  Each category includes free active listing slots. Once full—or when posting in paid-only categories—select Regular or Premium promo.
                </Text>

                <View className="divide-y divide-gray-100">
                  {CATEGORY_ALLOWANCES.map((row) => (
                    <View
                      key={row.category}
                      className="flex-row items-center justify-between py-2.5"
                    >
                      <Text className="text-xs font-semibold text-gray-800 flex-1 pr-2">
                        {row.category}
                      </Text>
                      <View
                        className={`px-2.5 py-1 rounded-full ${
                          row.isPaidOnly ? 'bg-amber-100' : 'bg-emerald-50'
                        }`}
                      >
                        <Text
                          className={`text-[11px] font-bold ${
                            row.isPaidOnly ? 'text-amber-800' : 'text-emerald-700'
                          }`}
                        >
                          {row.limitLabel}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        </ScrollView>

        <ProfileMenuDrawer
          visible={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          isAdmin={isAdmin}
          unreadCount={unreadCount}
          side="right"
        />
      </View>
    </SafeScreen>
  );
}


