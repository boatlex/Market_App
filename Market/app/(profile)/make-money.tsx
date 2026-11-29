import { View, Text, TouchableOpacity, ScrollView, Platform } from 'react-native';
import React, { useState } from 'react';
import SafeScreen from '../../components/SafeScreen';
import Header from '../../components/Header';
import { Image } from 'expo-image';
import { useRouter, Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import useNotifications from '../../hooks/useNotifications';
import { useAuth } from '../../contexts/authContext';

const MakeMoneyScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isAdmin = user?.role === 'admin';

  return (
    <SafeScreen>
      <View
        className="flex-1 bg-gray-50 overflow-hidden"
        style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
      >
        {/* Full-Width Top Header + Drawer Button */}
        <View className="flex-row items-center justify-between pr-4 bg-white border-b border-gray-100">
          <View className="flex-1">
            <Header title="Make Money" />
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

        {/* Scrollable Body (Centered on Laptop/Desktop) */}
        <ScrollView
          className="flex-1 w-full bg-gray-50"
          showsVerticalScrollIndicator={Platform.OS === 'web'}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingTop: 20,
            paddingBottom: 80,
          }}
        >
          <View className="w-full max-w-2xl self-center gap-6">
            {/* Page Intro */}
            <View className="px-1">
              <Text className="text-gray-900 font-bold text-xl">
                Need Money In A Legitimate Way?
              </Text>
              <Text className="text-blue-600 font-semibold text-sm mt-1">
                We have the solution to your problem.
              </Text>
              <Text className="text-gray-600 text-sm mt-1.5 leading-5">
                There are four legitimate ways to earn income or grow your business on Didwa. Choose the option that fits you best below.
              </Text>
            </View>

            {/* 1. SELL YOUR PRODUCT CARD */}
            <View className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <View className="items-center my-2">
                <Image
                  source={require('../../assets/images/didwa-sell.png')}
                  style={{ width: 220, height: 170 }}
                  contentFit="contain"
                />
              </View>

              <View className="flex-row items-center gap-2 mt-2">
                <View className="bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100">
                  <Text className="text-blue-600 font-black text-[10px] tracking-wide">
                    MARKETPLACE
                  </Text>
                </View>
                <Text className="text-gray-900 font-bold text-lg">
                  Sell Your Products
                </Text>
              </View>

              <View className="bg-gray-50 p-3.5 rounded-xl mt-3 border border-gray-100 gap-2.5">
                <Text className="text-gray-700 text-sm leading-5">
                  Check through your old electronic devices, gadgets, couches, jewelry, and more! You can sell any legitimate item on Didwa to real people far and near you.
                </Text>
                <Text className="text-gray-700 text-sm leading-5">
                  People tend to buy used items in tough times because they are much more affordable. Didwa gives you the opportunity to make legit cash from your old things!
                </Text>
              </View>

              <View className="flex-row items-center gap-2.5 mt-4">
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push({
                      pathname: '/(profile)/how-it-works',
                      params: { tab: 'sell' },
                    } as unknown as Href)
                  }
                  className="flex-1 bg-blue-50 border border-blue-200 px-3 py-3 rounded-xl flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="help-circle-outline" size={18} color="#2563EB" />
                  <Text className="text-blue-600 font-bold text-xs sm:text-sm" numberOfLines={1}>
                    How to Sell
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => router.push('/sell' as Href)}
                  className="flex-1 bg-blue-600 px-3 py-3 rounded-xl flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="pricetag" size={17} color="#FFFFFF" />
                  <Text className="text-white font-bold text-xs sm:text-sm" numberOfLines={1}>
                    Sell Your Product
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 2. OFFER YOUR SERVICE CARD */}
            <View className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <View className="items-center my-2">
                <Image
                  source={require('../../assets/images/didwa-service.png')}
                  style={{ width: 220, height: 170 }}
                  contentFit="contain"
                />
              </View>

              <View className="flex-row items-center gap-2 mt-2">
                <View className="bg-amber-50 px-2.5 py-1 rounded-md border border-amber-100">
                  <Text className="text-amber-600 font-black text-[10px] tracking-wide">
                    SERVICES
                  </Text>
                </View>
                <Text className="text-gray-900 font-bold text-lg">
                  Offer Your Service
                </Text>
              </View>

              <View className="bg-gray-50 p-3.5 rounded-xl mt-3 border border-gray-100 gap-2.5">
                <Text className="text-gray-700 text-sm leading-5">
                  Have a practical skill or trade? Whether you are a plumber, electrician, graphic designer, makeup artist, cleaner, or tutor, turn your talent into daily income.
                </Text>
                <Text className="text-gray-700 text-sm leading-5">
                  List your service on Didwa so clients in your neighborhood and across Ghana can find, contact, and hire you directly without middlemen.
                </Text>
              </View>

              <View className="flex-row items-center gap-2.5 mt-4">
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push({
                      pathname: '/(profile)/how-it-works',
                      params: { tab: 'service' },
                    } as unknown as Href)
                  }
                  className="flex-1 bg-amber-50 border border-amber-200 px-3 py-3 rounded-xl flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="help-circle-outline" size={18} color="#D97706" />
                  <Text className="text-amber-700 font-bold text-xs sm:text-sm" numberOfLines={1}>
                    How It Works
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => router.push('/post-service' as Href)}
                  className="flex-1 bg-amber-600 px-3 py-3 rounded-xl flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="construct" size={17} color="#FFFFFF" />
                  <Text className="text-white font-bold text-xs sm:text-sm" numberOfLines={1}>
                    Offer Service
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 3. SEEK A JOB CARD */}
            <View className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <View className="items-center my-2">
                <Image
                  source={require('../../assets/images/didwa-seek-job.png')}
                  style={{ width: 220, height: 170 }}
                  contentFit="contain"
                />
              </View>

              <View className="flex-row items-center gap-2 mt-2">
                <View className="bg-teal-50 px-2.5 py-1 rounded-md border border-teal-100">
                  <Text className="text-teal-600 font-black text-[10px] tracking-wide">
                    JOB SEEKERS
                  </Text>
                </View>
                <Text className="text-gray-900 font-bold text-lg">
                  Seek a Job
                </Text>
              </View>

              <View className="bg-gray-50 p-3.5 rounded-xl mt-3 border border-gray-100 gap-2.5">
                <Text className="text-gray-700 text-sm leading-5">
                  Actively looking for full-time, part-time, or contract employment? Showcase your qualifications, work experience, and expected salary to verified employers.
                </Text>
                <Text className="text-gray-700 text-sm leading-5">
                  Instead of waiting endlessly, publish your job-seeker profile on Didwa and let hiring managers discover you fast.
                </Text>
              </View>

              <View className="flex-row items-center gap-2.5 mt-4">
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push({
                      pathname: '/(profile)/how-it-works',
                      params: { tab: 'seek-job' },
                    } as unknown as Href)
                  }
                  className="flex-1 bg-teal-50 border border-teal-200 px-3 py-3 rounded-xl flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="help-circle-outline" size={18} color="#0D9488" />
                  <Text className="text-teal-700 font-bold text-xs sm:text-sm" numberOfLines={1}>
                    How to Apply
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => router.push('/apply-for-job' as Href)}
                  className="flex-1 bg-teal-600 px-3 py-3 rounded-xl flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="person-add" size={17} color="#FFFFFF" />
                  <Text className="text-white font-bold text-xs sm:text-sm" numberOfLines={1}>
                    Seek Job
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 4. POST A JOB CARD */}
            <View className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <View className="items-center my-2">
                <Image
                  source={require('../../assets/images/didwa-post-job.png')}
                  style={{ width: 220, height: 170 }}
                  contentFit="contain"
                />
              </View>

              <View className="flex-row items-center gap-2 mt-2">
                <View className="bg-purple-50 px-2.5 py-1 rounded-md border border-purple-100">
                  <Text className="text-purple-600 font-black text-[10px] tracking-wide">
                    EMPLOYERS
                  </Text>
                </View>
                <Text className="text-gray-900 font-bold text-lg">
                  Post a Job Opening
                </Text>
              </View>

              <View className="bg-gray-50 p-3.5 rounded-xl mt-3 border border-gray-100 gap-2.5">
                <Text className="text-gray-700 text-sm leading-5">
                  Growing your business or need reliable hands to help run operations? Reach thousands of qualified candidates ready to work.
                </Text>
                <Text className="text-gray-700 text-sm leading-5">
                  Post your job vacancy on Didwa in minutes, specify salary ranges and requirements, and hire the right talent quickly.
                </Text>
              </View>

              <View className="flex-row items-center gap-2.5 mt-4">
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push({
                      pathname: '/(profile)/how-it-works',
                      params: { tab: 'post-job' },
                    } as unknown as Href)
                  }
                  className="flex-1 bg-purple-50 border border-purple-200 px-3 py-3 rounded-xl flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="help-circle-outline" size={18} color="#7C3AED" />
                  <Text className="text-purple-700 font-bold text-xs sm:text-sm" numberOfLines={1}>
                    Hiring Guide
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => router.push('/post-jobs' as Href)}
                  className="flex-1 bg-purple-600 px-3 py-3 rounded-xl flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="briefcase" size={17} color="#FFFFFF" />
                  <Text className="text-white font-bold text-xs sm:text-sm" numberOfLines={1}>
                    Post a Job
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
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

export default MakeMoneyScreen;

