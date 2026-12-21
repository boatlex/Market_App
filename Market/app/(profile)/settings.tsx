import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  Platform,
  Linking,
} from 'react-native';
import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import SafeScreen from '../../components/SafeScreen';
import { useAuth } from '../../contexts/authContext';
import { useRouter, Href } from 'expo-router';
import { useDeleteAccount } from '../../hooks/useDeleteAccount';
import useNotifications from '../../hooks/useNotifications';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';

const SUPPORT_EMAIL = 'support@ghanamarketplace.com';
const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

interface SettingsLinkItem {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  route?: Href;
  url?: string;
}

const ABOUT_AND_LEGAL_LINKS: SettingsLinkItem[] = [
  {
    label: 'About Didwa',
    icon: 'information-circle-outline',
    route: '/about-us' as Href,
  },
  {
    label: 'Send Feedback',
    icon: 'chatbox-ellipses-outline',
    route: '/(profile)/feedback' as Href,
  },
  {
    label: 'Contact Support',
    icon: 'mail-outline',
    url: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Didwa App Support')}`,
  },
  {
    label: 'Seller & Boost Pricing',
    icon: 'pricetag-outline',
    route: '/billing-policy' as Href,
  },
  {
    label: 'Terms & Conditions',
    icon: 'document-text-outline',
    route: '/terms-and-condition' as Href,
  },
  {
    label: 'Privacy Policy',
    icon: 'shield-outline',
    route: '/privacy-policy' as Href,
  },
  {
    label: 'Copyright & Cookie Policies',
    icon: 'reader-outline',
    route: '/copyright-policy' as Href,
  },
];

const SettingsScreen = () => {
  const { user, logout } = useAuth();
  const router = useRouter();
  const { confirmAndDeleteAccount, isDeletingAccount } = useDeleteAccount();
  const { unreadCount } = useNotifications();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isAdmin = user?.role === 'admin';

  const handleSafeBack = () => {
    const canGoBack =
      Platform.OS === 'web'
        ? typeof window !== 'undefined' && window.history.length > 1 && router.canGoBack()
        : router.canGoBack();

    if (canGoBack) {
      router.back();
    } else {
      router.replace('/(tabs)/profile' as any);
    }
  };

  const handleSignOut = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Are you sure you want to logout?')) {
        logout();
      }
      return;
    }

    Alert.alert('Sign Out', 'Are You Sure You Want to Logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'LogOut',
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);
  };

  const handleLinkPress = async (item: SettingsLinkItem) => {
    if (item.url) {
      try {
        const supported = await Linking.canOpenURL(item.url);
        if (supported) {
          await Linking.openURL(item.url);
        } else {
          Alert.alert('Contact Support', `Email us at ${SUPPORT_EMAIL}`);
        }
      } catch {
        Alert.alert('Contact Support', `Email us at ${SUPPORT_EMAIL}`);
      }
      return;
    }

    if (item.route) {
      router.push(item.route);
    }
  };

  return (
    <SafeScreen>
      <View
        className="flex-1 bg-gray-50 overflow-hidden"
        style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
      >
        {/* Full-Width Top Bar with Centered Desktop Content */}
        {/* Full-Width Header (Spans Extreme Left & Right on Laptop/Desktop) */}
        <View className="flex-row w-full pt-3 md:pt-5 pb-3.5 px-4 md:px-8 items-center justify-between border-b border-gray-100 bg-white">
          <View className="flex-row items-center flex-1 pr-3">
            <TouchableOpacity
              onPress={handleSafeBack}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center mr-3"
            >
              <Ionicons name="arrow-back" size={20} color="#111827" />
            </TouchableOpacity>
            <Text className="text-xl font-extrabold text-gray-900" numberOfLines={1}>
              Settings
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setIsMenuOpen(true)}
            activeOpacity={0.8}
            className="w-9 h-9 rounded-full bg-gray-700 items-center justify-center relative"
          >
            <Ionicons name="menu-outline" size={20} color="#ffffff" />
            {unreadCount > 0 && (
              <View className="w-2.5 h-2.5 rounded-full bg-red-500 absolute top-1.5 right-1.5" />
            )}
          </TouchableOpacity>
        </View>


        {/* Full-Width ScrollView so Desktop Scrollbar Sits on Right Edge */}
        <ScrollView
          className="flex-1 w-full"
          showsVerticalScrollIndicator={Platform.OS === 'web'}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            paddingTop: 16,
            paddingBottom: 60,
          }}
        >
          {/* Centered Settings Column */}
          <View className="w-full max-w-2xl self-center">
            {/* General Settings Card */}
            <Text className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 ml-6">
              Account & Preferences
            </Text>
            <View className="bg-white mx-4 rounded-3xl p-2 shadow-sm mb-6">
              <TouchableOpacity
                className="flex-row items-center justify-between p-4 border-b border-gray-100"
                activeOpacity={0.7}
                onPress={() => router.push('/(profile)/account-settings')}
              >
                <View className="flex-row items-center gap-3">
                  <Ionicons name="settings-outline" size={22} color="gray" />
                  <Text className="text-base font-medium text-black">
                    Account Settings
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#000" />
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-row items-center justify-between p-4 border-b border-gray-100"
                activeOpacity={0.7}
                onPress={() => router.push('/(profile)/notifications')}
              >
                <View className="flex-row items-center gap-3">
                  <Ionicons name="notifications-outline" size={22} color="gray" />
                  <Text className="text-base font-medium text-black">
                    Notifications
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#000" />
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-row items-center justify-between p-4"
                activeOpacity={0.7}
                onPress={() => router.push('/(profile)/privacy-security')}
              >
                <View className="flex-row items-center gap-3">
                  <Ionicons name="shield-checkmark-outline" size={22} color="#000" />
                  <Text className="text-base font-medium text-black">
                    Privacy and Security
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#000" />
              </TouchableOpacity>
            </View>

            {/* About, Support & Legal Card */}
            <Text className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 ml-6">
              About & Legal
            </Text>
            <View className="bg-white mx-4 rounded-3xl p-2 shadow-sm mb-8">
              {ABOUT_AND_LEGAL_LINKS.map((item, index) => (
                <TouchableOpacity
                  key={item.label}
                  className={`flex-row items-center justify-between p-4 ${index !== ABOUT_AND_LEGAL_LINKS.length - 1
                      ? 'border-b border-gray-100'
                      : ''
                    }`}
                  activeOpacity={0.7}
                  onPress={() => handleLinkPress(item)}
                >
                  <View className="flex-row items-center gap-3">
                    <Ionicons name={item.icon} size={22} color="#4B5563" />
                    <Text className="text-base font-medium text-black">
                      {item.label}
                    </Text>
                  </View>
                  <Ionicons
                    name={item.url ? 'open-outline' : 'chevron-forward'}
                    size={18}
                    color="#000"
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Sign Out Button */}
            <TouchableOpacity
              className="flex-row items-center rounded-xl justify-center py-5 mx-4 mb-8 border-2 border-gray-500/20 bg-white"
              activeOpacity={0.8}
              disabled={isDeletingAccount}
              onPress={handleSignOut}
            >
              <Ionicons name="log-out-outline" size={22} color="#EF4444" />
              <Text className="text-red-500 font-bold text-base ml-2">Sign Out</Text>
            </TouchableOpacity>

            {/* Danger Zone (Below Sign Out) */}
            <View className="mx-4 mb-6">
              <Text className="text-xs font-bold uppercase tracking-wider text-red-500 mb-2 ml-2">
                Danger Zone
              </Text>
              <View className="bg-white rounded-3xl p-2 border border-red-100 shadow-sm">
                <TouchableOpacity
                  className="flex-row items-center justify-between p-4"
                  activeOpacity={0.7}
                  disabled={isDeletingAccount}
                  onPress={confirmAndDeleteAccount}
                >
                  <View className="flex-row items-center gap-3 flex-1 pr-3">
                    <View className="w-10 h-10 rounded-full bg-red-50 items-center justify-center">
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-base font-semibold text-red-600">
                        {isDeletingAccount ? 'Deleting Account...' : 'Delete Account'}
                      </Text>
                      <Text className="text-xs text-gray-500 mt-0.5">
                        Permanently erase your account and all listings
                      </Text>
                    </View>
                  </View>

                  {isDeletingAccount ? (
                    <ActivityIndicator size="small" color="#EF4444" />
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color="#EF4444" />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            <Text className="mt-2 mx-6 text-xs text-gray-500 text-center">
              Didwa Ghana Marketplace • Version {APP_VERSION}
            </Text>
          </View>
        </ScrollView>

        {/* Column Slide-Out Menu Drawer */}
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

export default SettingsScreen;

