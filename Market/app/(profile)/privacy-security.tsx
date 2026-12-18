import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Switch,
  TouchableOpacity,
  Modal,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, Href } from 'expo-router';
import SafeScreen from '../../components/SafeScreen';
import { useAuth } from '../../contexts/authContext';
import useNotifications from '../../hooks/useNotifications';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import { usePrivacySettings } from '../../hooks/usePrivacySettings';

const SAFETY_GUIDELINES =
  '• Inspect Before Paying: Never send Mobile Money (MoMo) deposits, advance payments, or "delivery fees" before physically inspecting an item.\n\n' +
  '• Meet in Safe Public Places: Arrange daytime meetups at busy, well-lit public spots (such as malls, fuel stations, or bank premises).\n\n' +
  '• Job Seekers Beware: Legitimate employers will never ask you to pay application, training, or interview fees.\n\n' +
  '• Verify Vehicles & Property: Confirm DVLA documents, chassis numbers, or Lands Commission title records before making payment.\n\n' +
  '• Keep Chats In-App & Report: Use in-app messaging and tap "Report" immediately on suspicious listings or users.';

interface PrivacyToggleRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  value: boolean;
  onToggle: () => void;
  isLast?: boolean;
}

const PrivacyToggleRow: React.FC<PrivacyToggleRowProps> = ({
  icon,
  title,
  subtitle,
  value,
  onToggle,
  isLast = false,
}) => (
  <View
    className={`flex-row items-center justify-between py-3.5 ${
      !isLast ? 'border-b border-gray-100' : ''
    }`}
  >
    <View className="flex-row items-center gap-3 flex-1 pr-4">
      <View className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center shrink-0">
        <Ionicons name={icon} size={18} color="#374151" />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-semibold text-gray-900">{title}</Text>
        <Text className="text-xs text-gray-500 mt-0.5 leading-4">{subtitle}</Text>
      </View>
    </View>
    <Switch
      value={value}
      onValueChange={onToggle}
      trackColor={{ false: '#D1D5DB', true: '#93C5FD' }}
      thumbColor={value ? '#2563EB' : '#F3F4F6'}
    />
  </View>
);

const LEGAL_LINKS: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  route: Href;
}[] = [
  { icon: 'document-text-outline', label: 'Privacy Policy', route: '/privacy-policy' as Href },
  { icon: 'reader-outline', label: 'Terms & Conditions', route: '/terms-and-condition' as Href },
  { icon: 'card-outline', label: 'Billing Policy', route: '/billing-policy' as Href },
  { icon: 'shield-outline', label: 'Copyright Infringement Policy', route: '/copyright-policy' as Href },
  { icon: 'analytics-outline', label: 'Cookie Policy', route: '/cookie-policy' as Href },
  { icon: 'information-circle-outline', label: 'About Didwa', route: '/about-us' as Href },
];

const PrivacyScreen = () => {
  const { user } = useAuth();
  const router = useRouter();
  const { unreadCount } = useNotifications();
  const { prefs, togglePref } = usePrivacySettings();

  const isAdmin = user?.role === 'admin';
  const [isSafetyModalOpen, setIsSafetyModalOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(profile)/settings');
    }
  };

  return (
    <SafeScreen>
      <View className="flex-1 bg-gray-50">
        {/* Top Bar with Back & Menu Toggle Button */}
        <View className="px-5 pt-3 pb-4 bg-white border-b border-gray-100 flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 pr-3">
            <TouchableOpacity
              onPress={handleBack}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="mr-3 p-1"
            >
              <Ionicons name="arrow-back" size={24} color="#111827" />
            </TouchableOpacity>
            <Text
              className="text-xl font-bold text-gray-900 flex-1"
              numberOfLines={1}
            >
              Privacy & Security
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setIsMenuOpen(true)}
            activeOpacity={0.75}
            style={{ width: 42, height: 42 }}
            className="bg-gray-900 rounded-xl items-center justify-center relative shrink-0"
          >
            <Ionicons name="menu" size={24} color="#FFFFFF" />
            {unreadCount > 0 && (
              <View className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 border border-white" />
            )}
          </TouchableOpacity>
        </View>

        {/* Full-Width ScrollView */}
        <ScrollView
          className="flex-1 w-full"
          showsVerticalScrollIndicator={Platform.OS === 'web'}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            paddingTop: 16,
            paddingBottom: 80,
          }}
        >
          {/* Centered Desktop Column */}
          <View className="w-full max-w-2xl self-center">
            {/* 1. Security Overview & Password Shortcut */}
            <View className="bg-white mx-4 rounded-3xl p-5 shadow-sm mb-5">
              <Text className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                Account Security
              </Text>

              <View className="flex-row items-center justify-between py-2.5 border-b border-gray-100">
                <View className="flex-row items-center gap-3 flex-1 pr-2">
                  <View className="w-9 h-9 rounded-full bg-emerald-50 items-center justify-center">
                    <Ionicons name="shield-checkmark" size={18} color="#10B981" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-gray-900">
                      Account Protection
                    </Text>
                    <Text className="text-xs text-gray-500">
                      {user?.verified ? 'Verified account active' : 'Email verification pending'}
                    </Text>
                  </View>
                </View>
                <View
                  className={`px-2.5 py-1 rounded-full ${
                    user?.verified ? 'bg-emerald-50' : 'bg-amber-50'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-bold ${
                      user?.verified ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {user?.verified ? 'Protected' : 'Unverified'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push('/(profile)/account-settings')}
                className="flex-row items-center justify-between pt-3.5"
              >
                <View className="flex-row items-center gap-3 flex-1 pr-2">
                  <View className="w-9 h-9 rounded-full bg-blue-50 items-center justify-center">
                    <Ionicons name="key-outline" size={18} color="#2563EB" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-gray-900">
                      Change Password
                    </Text>
                    <Text className="text-xs text-gray-500">
                      Update your login credentials
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* 2. Privacy Controls */}
            <View className="bg-white mx-4 rounded-3xl p-5 shadow-sm mb-5">
              <Text className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                Marketplace Privacy
              </Text>

              <PrivacyToggleRow
                icon="mail-outline"
                title="Display Email Address"
                subtitle="Allow buyers & employers to view your email on your public profile"
                value={prefs.showEmailAddress}
                onToggle={() => togglePref('showEmailAddress')}
              />

              <PrivacyToggleRow
                icon="radio-button-on-outline"
                title="Show Online Status"
                subtitle="Let other members see when you are active in messages"
                value={prefs.showOnlineStatus}
                onToggle={() => togglePref('showOnlineStatus')}
              />

              <PrivacyToggleRow
                icon="chatbubbles-outline"
                title="Allow Direct Messages"
                subtitle="Receive inquiries about your products, services & profile"
                value={prefs.allowDirectMessages}
                onToggle={() => togglePref('allowDirectMessages')}
                isLast
              />
            </View>

            {/* 3. Trust, Safety & Policies */}
            <View className="bg-white mx-4 rounded-3xl p-2 shadow-sm mb-6">
              <Text className="text-xs font-bold uppercase tracking-wider text-gray-400 mt-3 ml-3 mb-1">
                Safety & Legal
              </Text>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setIsSafetyModalOpen(true)}
                className="flex-row items-center justify-between p-3.5 border-b border-gray-100"
              >
                                <View className="flex-row items-center gap-3 flex-1 pr-2">
                  <View className="w-9 h-9 rounded-full bg-amber-50 items-center justify-center">
                    <Ionicons name="alert-circle-outline" size={18} color="#D97706" />
                  </View>
                  <Text className="text-sm font-semibold text-gray-900">
                    Marketplace Safety Guidelines
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#6B7280" />
              </TouchableOpacity>

              {LEGAL_LINKS.map((item, idx) => (
                <TouchableOpacity
                  key={item.label}
                  activeOpacity={0.7}
                  onPress={() => router.push(item.route)}
                  className={`flex-row items-center justify-between p-3.5 ${
                    idx < LEGAL_LINKS.length - 1 ? 'border-b border-gray-100' : ''
                  }`}
                >
                  <View className="flex-row items-center gap-3 flex-1 pr-2">
                    <View className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center">
                      <Ionicons name={item.icon} size={18} color="#374151" />
                    </View>
                    <Text className="text-sm font-semibold text-gray-900">
                      {item.label}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#6B7280" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>

        {/* Marketplace Safety Guidelines Modal */}
        <Modal
          visible={isSafetyModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setIsSafetyModalOpen(false)}
        >
          <View className="flex-1 bg-black/50 justify-center items-center px-5">
            <View className="w-full max-w-md bg-white rounded-3xl p-6 shadow-lg">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-lg font-bold text-gray-900 flex-1 pr-2">
                  Marketplace Safety Guidelines
                </Text>
                <TouchableOpacity
                  onPress={() => setIsSafetyModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
                >
                  <Ionicons name="close" size={18} color="#374151" />
                </TouchableOpacity>
              </View>

              <ScrollView className="max-h-80 mb-5" showsVerticalScrollIndicator={false}>
                <Text className="text-sm text-gray-600 leading-6">
                  {SAFETY_GUIDELINES}
                </Text>
              </ScrollView>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setIsSafetyModalOpen(false)}
                className="bg-gray-900 py-3 rounded-xl items-center"
              >
                <Text className="text-white text-sm font-bold">Got It</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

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

export default PrivacyScreen;
