import { View, Text, TouchableOpacity, ScrollView, Platform } from 'react-native';
import React, { useState, useEffect } from 'react';
import SafeScreen from '../../components/SafeScreen';
import Header from '../../components/Header';
import { useRouter, useLocalSearchParams, Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import useNotifications from '../../hooks/useNotifications';
import { useAuth } from '../../contexts/authContext';
import { DIDWA_GUIDES, GuideTabKey } from '../../constants/guides/guides';

const HowItWorksScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();

  const [activeTab, setActiveTab] = useState<GuideTabKey>('sell');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (
      params.tab === 'sell' ||
      params.tab === 'service' ||
      params.tab === 'seek-job' ||
      params.tab === 'post-job'
    ) {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  const currentGuide =
    DIDWA_GUIDES.find((g) => g.key === activeTab) || DIDWA_GUIDES[0];

  return (
    <SafeScreen>
      <View
        className="flex-1 bg-gray-50 overflow-hidden"
        style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
      >
        {/* Full-Width Top Header + Drawer Button */}
        <View className="flex-row items-center justify-between pr-4 bg-white border-b border-gray-100">
          <View className="flex-1">
            <Header title="How Didwa Works" />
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

        {/* Scrollable Content (Centered on Laptop/Desktop) */}
        <ScrollView
          className="flex-1 w-full"
          showsVerticalScrollIndicator={Platform.OS === 'web'}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 80,
          }}
        >
          <View className="w-full max-w-2xl self-center">
            {/* Category Switcher Tabs */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-5"
              contentContainerStyle={{ gap: 8 }}
            >
              {DIDWA_GUIDES.map((guide) => {
                const isSelected = guide.key === activeTab;
                return (
                  <TouchableOpacity
                    key={guide.key}
                    activeOpacity={0.8}
                    onPress={() => setActiveTab(guide.key)}
                    className={`px-4 py-2.5 rounded-xl border ${
                      isSelected
                        ? `${guide.accentBg} border-transparent`
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <Text
                      className={`font-bold text-xs ${
                        isSelected ? 'text-white' : 'text-gray-700'
                      }`}
                    >
                      {guide.tabLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Active Guide Card */}
            <View className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              {/* Badge & Title */}
              <View
                className={`self-start px-2.5 py-1 rounded-md border ${currentGuide.accentLightBg} ${currentGuide.accentBorder}`}
              >
                <Text
                  className={`font-black text-[10px] tracking-wide ${currentGuide.accentText}`}
                >
                  {currentGuide.badge}
                </Text>
              </View>

              <Text className="text-gray-900 font-bold text-xl mt-2.5">
                {currentGuide.heading}
              </Text>
              <Text className="text-gray-500 text-sm mt-1 leading-5">
                {currentGuide.subheading}
              </Text>

              {/* Steps List */}
              <View className="mt-5 gap-3.5">
                {currentGuide.steps.map((step, idx) => (
                  <View
                    key={idx}
                    className="flex-row items-start bg-gray-50 p-3.5 rounded-xl border border-gray-100"
                  >
                    <View
                      className={`w-10 h-10 rounded-xl items-center justify-center mr-3.5 border ${currentGuide.accentLightBg} ${currentGuide.accentBorder}`}
                    >
                      <Ionicons
                        name={step.icon}
                        size={20}
                        color={currentGuide.accentHex}
                      />
                    </View>

                    <View className="flex-1">
                      <Text className="text-gray-900 font-bold text-sm">
                        {step.title}
                      </Text>
                      <Text className="text-gray-600 text-xs mt-1 leading-5">
                        {step.description}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>

              {/* Safety / Pro Tip Banner */}
              <View
                className={`mt-5 p-3.5 rounded-xl border flex-row items-start gap-2.5 ${currentGuide.accentLightBg} ${currentGuide.accentBorder}`}
              >
                <Ionicons
                  name="bulb-outline"
                  size={20}
                  color={currentGuide.accentHex}
                />
                <View className="flex-1">
                  <Text
                    className={`font-bold text-xs ${currentGuide.accentText}`}
                  >
                    Helpful Tip
                  </Text>
                  <Text className="text-gray-700 text-xs mt-0.5 leading-5">
                    {currentGuide.proTip}
                  </Text>
                </View>
              </View>
              {/* Direct Action Button */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push(currentGuide.ctaRoute as unknown as Href)}
                className={`mt-6 py-3.5 px-5 rounded-xl flex-row items-center justify-center gap-2 ${currentGuide.accentBg}`}
              >
                <Ionicons
                  name={currentGuide.ctaIcon}
                  size={18}
                  color="#FFFFFF"
                />
                <Text className="text-white font-bold text-sm">
                  {currentGuide.ctaLabel}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Promo Packages & Category Limits Card */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push('/promo-pricing' as Href)}
              className="mt-5 bg-gray-900 p-5 rounded-2xl border border-gray-800 flex-row items-center justify-between shadow-sm"
            >
              <View className="flex-row items-center flex-1 pr-3">
                <View className="w-11 h-11 rounded-2xl bg-amber-400/20 items-center justify-center mr-3.5">
                  <Ionicons name="rocket-outline" size={22} color="#FBBF24" />
                </View>
                <View className="flex-1">
                  <Text className="text-white font-extrabold text-sm">
                    Promos & Free Category Limits
                  </Text>
                  <Text className="text-gray-300 text-xs mt-0.5 leading-4">
                    Compare 7, 14 & 30-day Regular & Premium rates and free category slots.
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#FBBF24" />
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Profile Menu Drawer */}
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
};

export default HowItWorksScreen;
