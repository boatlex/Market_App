import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname, Href } from 'expo-router';
import { useAuth } from '../../contexts/authContext';
import { useConversations } from '../../hooks/useConversations';
import useWishList from '../../hooks/useWishlist';

interface NavLink {
  name: string;
  label: string;
  href: Href;
  matchPaths: string[];
  icon: React.ComponentProps<typeof Ionicons>['name'];
  activeIcon: React.ComponentProps<typeof Ionicons>['name'];
  badgeCount?: number;
}

export const WebTopNavBar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { conversations = [] } = useConversations();
  const { wishList = [] } = useWishList();

  if (Platform.OS !== 'web') return null;

  const totalUnreadChats = useMemo(
    () =>
      user
        ? conversations.reduce((sum, item) => sum + (item?.unreadCount ?? 0), 0)
        : 0,
    [conversations, user]
  );

  const favoritesCount = user ? wishList.length : 0;

  const navLinks: NavLink[] = [
    {
      name: 'index',
      label: 'Market',
      href: '/(tabs)' as Href,
      matchPaths: ['/', '/index'],
      icon: 'grid-outline',
      activeIcon: 'grid',
    },
    {
      name: 'services',
      label: 'Services',
      href: '/all-service' as Href,
      matchPaths: ['/all-service', '/my-service'],
      icon: 'construct-outline',
      activeIcon: 'construct',
    },
    {
      name: 'jobs',
      label: 'Jobs',
      href: '/my-jobs' as Href,
      matchPaths: ['/my-jobs', '/my-job', '/jobs', '/my-job-applications'],
      icon: 'briefcase-outline',
      activeIcon: 'briefcase',
    },
    {
      name: 'apply-for-job',
      label: 'Job Seekers',
      href: '/my-job-applications' as Href,
      matchPaths: ['/apply-for-job', '/seek-job', '/job-seeker'],
      icon: 'person-add-outline',
      activeIcon: 'person-add',
    },
    {
      name: 'saved',
      label: 'Favorites',
      href: '/(tabs)/saved' as Href,
      matchPaths: ['/saved'],
      icon: 'heart-outline',
      activeIcon: 'heart',
      badgeCount: favoritesCount,
    },
    {
      name: 'messages',
      label: 'Chats',
      href: '/(tabs)/messages' as Href,
      matchPaths: ['/messages'],
      icon: 'chatbubbles-outline',
      activeIcon: 'chatbubbles',
      badgeCount: totalUnreadChats,
    },
    {
      name: 'profile',
      label: 'Profile',
      href: '/(tabs)/profile' as Href,
      matchPaths: ['/profile'],
      icon: 'person-outline',
      activeIcon: 'person',
    },
  ];


  const isRouteActive = (link: NavLink) => {
    if (link.name === 'index') {
      return pathname === '/' || pathname === '/index';
    }
    return link.matchPaths.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  };

  const isSellActive =
    pathname === '/sell' || pathname.startsWith('/sell/');

  return (
    <View className="w-full bg-white border-b border-gray-200 px-4 md:px-8 py-2.5 z-50">
      <View className="w-full max-w-6xl mx-auto flex-row items-center justify-between gap-3">
        {/* Brand Logo (Left) */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.push('/(tabs)' as Href)}
          className="flex-row items-center gap-2 shrink-0"
        >
          <Image
            source={require('../../assets/images/Didwa_Logo.png')}
            style={{ width: 32, height: 32 }}
            resizeMode="contain"
          />
          <Text className="text-lg font-extrabold text-gray-900 hidden sm:flex">
            Didwa
          </Text>
        </TouchableOpacity>

        {/* Horizontally Scrollable Navigation Links (Center) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 4,
          }}
          className="flex-1"
        >
          {navLinks.map((link) => {
            const isFocused = isRouteActive(link);

            return (
              <TouchableOpacity
                key={link.name}
                onPress={() => {
                  if (!isFocused) {
                    router.push(link.href);
                  }
                }}
                activeOpacity={0.75}
                className={`flex-row items-center gap-1.5 px-3 py-2 rounded-full ${isFocused
                    ? 'bg-green-50 border border-green-200'
                    : 'hover:bg-gray-100'
                  }`}
              >
                <Ionicons
                  name={isFocused ? link.activeIcon : link.icon}
                  size={18}
                  color={isFocused ? '#16A34A' : '#4B5563'}
                />
                <Text
                  className={`text-xs md:text-sm ${isFocused
                      ? 'font-extrabold text-green-700'
                      : 'font-semibold text-gray-600'
                    }`}
                >
                  {link.label}
                </Text>

                {!!link.badgeCount && link.badgeCount > 0 && (
                  <View className="bg-red-500 rounded-full min-w-[18px] h-[18px] px-1 items-center justify-center ml-0.5">
                    <Text className="text-white text-[10px] font-bold">
                      {link.badgeCount > 99 ? '99+' : link.badgeCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Primary CTA ("Sell") & Auth Actions (Right) */}
        <View className="flex-row items-center gap-2 shrink-0">
          {/* Highlighted Sell Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/(tabs)/sell' as Href)}
            className={`flex-row items-center gap-1.5 px-3.5 py-2 rounded-full shadow-xs ${isSellActive
                ? 'bg-amber-600'
                : 'bg-amber-500 hover:bg-amber-600'
              }`}
          >
            <Ionicons name="pricetag" size={16} color="#FFFFFF" />
            <Text className="text-white text-xs md:text-sm font-extrabold">
              Sell
            </Text>
          </TouchableOpacity>

          {user?.role === 'admin' && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/admin' as Href)}
              className={`px-3 py-1.5 rounded-full border ${pathname.startsWith('/admin')
                  ? 'bg-blue-50 border-blue-200'
                  : 'bg-gray-50 border-gray-200'
                }`}
            >
              <Text className="text-xs font-bold text-blue-700">Admin</Text>
            </TouchableOpacity>
          )}
          {!user ? (
            <View className="flex-row items-center gap-1.5">
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => router.push('/(auth)' as Href)}
                className="bg-white border border-green-600 px-3.5 py-2 rounded-full"
              >
                <Text className="text-green-700 text-xs font-extrabold">Login</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => router.push('/(auth)/register' as Href)}
                className="bg-green-600 px-3.5 py-2 rounded-full"
              >
                <Text className="text-white text-xs font-extrabold">Sign Up</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/profile' as Href)}
              className="bg-gray-100 px-3 py-1.5 rounded-full flex-row items-center gap-1.5"
            >
              <Ionicons name="person-circle" size={20} color="#16A34A" />
              <Text
                className="text-xs font-bold text-gray-800 max-w-[90px] hidden md:flex"
                numberOfLines={1}
              >
                {user.firstName || 'Account'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};
