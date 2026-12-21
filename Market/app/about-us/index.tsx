import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
  Linking,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, Href } from 'expo-router';
import Constants from 'expo-constants';
import SafeScreen from '../../components/SafeScreen';
import Header from '../../components/Header';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import { useAuth } from '../../contexts/authContext';
import useNotifications from '../../hooks/useNotifications';

const APP_NAME = 'Didwa';
const SUPPORT_EMAIL = 'support@ghanamarketplace.com';
const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

const PILLARS: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  bg: string;
  title: string;
  description: string;
}[] = [
    {
      icon: 'storefront',
      color: '#16A34A',
      bg: 'bg-green-50',
      title: 'Buy & Sell Across Ghana',
      description:
        'From electronics, vehicles, and real estate to everyday household goods and fresh foods, connect directly with buyers and sellers across all 16 regions and 261 districts in Ghana.',
    },
    {
      icon: 'construct',
      color: '#2563EB',
      bg: 'bg-blue-50',
      title: 'Trusted Local Services',
      description:
        'Discover skilled artisans, technicians, and verified professionals near you—compare profiles, read community reviews, and reach out directly.',
    },
    {
      icon: 'briefcase',
      color: '#7C3AED',
      bg: 'bg-purple-50',
      title: 'Jobs & Talent Matching',
      description:
        'Employers can publish genuine vacancies while job seekers build profiles, upload PDF resumes/CVs, and apply without paying illegal recruitment fees.',
    },
    {
      icon: 'megaphone',
      color: '#D97706',
      bg: 'bg-amber-50',
      title: 'Smart Local Advertising',
      description:
        'Grow your business faster with transparent promotional boosts and sponsored banner placements tailored for Ghanaian shoppers.',
    },
  ];

const LEGAL_LINKS: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  route: Href;
}[] = [
    {
      label: 'Terms & Conditions',
      icon: 'document-text-outline',
      route: '/terms-and-condition' as Href,
    },
    {
      label: 'Privacy Policy',
      icon: 'shield-checkmark-outline',
      route: '/privacy-policy' as Href,
    },
    {
      label: 'Billing Policy',
      icon: 'card-outline',
      route: '/billing-policy' as Href,
    },
    {
      label: 'Copyright Infringement Policy',
      icon: 'alert-circle-outline',
      route: '/copyright-policy' as Href,
    },
    {
      label: 'Cookie Policy',
      icon: 'reader-outline',
      route: '/cookie-policy' as Href,
    },
  ];

const AboutUs = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const isAdmin = user?.role === 'admin';
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const { width } = useWindowDimensions();
  const isTabletOrWeb = width >= 768;

  const handleContactEmail = async () => {
    const mailUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      `${APP_NAME} App Inquiry`
    )}`;
    try {
      const supported = await Linking.canOpenURL(mailUrl);
      if (supported) {
        await Linking.openURL(mailUrl);
      } else {
        Alert.alert('Contact Support', `Email us at ${SUPPORT_EMAIL}`);
      }
    } catch {
      Alert.alert('Contact Support', `Email us at ${SUPPORT_EMAIL}`);
    }
  };

  return (
    <SafeScreen>
      <View
        className="flex-1 bg-gray-50 overflow-hidden"
        style={Platform.OS === 'web' ? { height: '100dvh' as any } : undefined}
      >
        {/* Header with Menu Drawer Trigger (Matches SeekJobAdScreen) */}
        <View className="flex-row w-full md:pt-5 items-center justify-between border-b md:px-8 pr-4 border-surface bg-white">
          <View className="flex-1 pr-3">
            <Header title={`About ${APP_NAME}`} />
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

        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            padding: 16,
            paddingBottom: 48,
            maxWidth: 860,
            alignSelf: 'center',
            width: '100%',
          }}
          showsVerticalScrollIndicator={Platform.OS === 'web'}
        >
          {/* Hero Banner */}
          <View className="bg-green-600 rounded-3xl p-5 mb-5 shadow-sm">
            <View className="flex-row items-center mb-2">
              <Ionicons name="globe-outline" size={20} color="#FFFFFF" />
              <Text className="text-xs font-extrabold uppercase tracking-wider text-green-100 ml-2">
                Built for Ghana
              </Text>
            </View>
            <Text className="text-xl font-extrabold text-white mb-2 leading-snug">
              Connecting Commerce, Services & Careers Across Ghana
            </Text>
            <Text className="text-sm text-green-50 leading-relaxed">
              {APP_NAME} is an all-in-one digital marketplace, local services
              directory, and job-matching platform designed to make everyday
              trade and opportunity accessible in every region and district of
              Ghana.
            </Text>
          </View>

          {/* Our Mission */}
          <View className="mb-5 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
            <Text className="text-base font-extrabold text-gray-900 mb-2">
              Our Mission
            </Text>
            <Text className="text-sm text-gray-600 leading-relaxed">
              We believe buying a phone in Accra, hiring a plumber in Kumasi,
              advertising a business in Takoradi, or landing a job in Tamale
              should be fast, transparent, and safe. {APP_NAME} removes
              unnecessary middlemen by giving individuals and small businesses
              simple mobile and web tools to reach real customers directly.
            </Text>
          </View>

          {/* What We Offer */}
          <Text className="text-base font-extrabold text-gray-900 mb-3 px-1">
            What You Can Do on {APP_NAME}
          </Text>
          <View
            className={
              isTabletOrWeb
                ? 'flex-row flex-wrap justify-between gap-y-3 mb-5'
                : 'gap-y-3 mb-5'
            }
          >
            {PILLARS.map((item) => (
              <View
                key={item.title}
                style={isTabletOrWeb ? { width: '48.5%' } : undefined}
                className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm"
              >
                <View className="flex-row items-center mb-2.5">
                  <View
                    className={`w-9 h-9 rounded-xl ${item.bg} items-center justify-center mr-3`}
                  >
                    <Ionicons name={item.icon} size={19} color={item.color} />
                  </View>
                  <Text className="flex-1 text-sm font-extrabold text-gray-900">
                    {item.title}
                  </Text>
                </View>
                <Text className="text-xs text-gray-600 leading-relaxed">
                  {item.description}
                </Text>
              </View>
            ))}
          </View>

          {/* Safety & Community Trust */}
          <View className="mb-5 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
            <Text className="text-base font-extrabold text-gray-900 mb-2">
              Safety, Moderation & Local Compliance
            </Text>
            <Text className="text-sm text-gray-600 leading-relaxed mb-4">
              Every listing category on {APP_NAME} is backed by active
              moderation, user verification badges, real-time in-app messaging,
              and instant reporting tools. We operate in alignment with
              Ghana&apos;s Data Protection Act, 2012 (Act 843) and Electronic
              Transactions Act, 2008 (Act 772).
            </Text>

            {/* Mobile-Friendly Policy List */}
            <View className="rounded-xl border border-gray-100 overflow-hidden bg-gray-50">
              {LEGAL_LINKS.map((item, idx) => (
                <TouchableOpacity
                  key={item.label}
                  activeOpacity={0.7}
                  onPress={() => router.push(item.route)}
                  className={`flex-row items-center justify-between px-3.5 py-3 bg-white ${idx !== LEGAL_LINKS.length - 1
                      ? 'border-b border-gray-100'
                      : ''
                    }`}
                >
                  <View className="flex-row items-center">
                    <Ionicons name={item.icon} size={18} color="#4B5563" />
                    <Text className="text-xs font-bold text-gray-800 ml-2.5">
                      {item.label}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Contact & Support Card */}
          <View className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-6">
            <Text className="text-base font-extrabold text-gray-900 mb-1.5">
              Get in Touch
            </Text>
            <Text className="text-sm text-gray-600 leading-relaxed mb-3.5">
              Have partnership inquiries, press questions, or support requests?
              Reach our team in Accra:
            </Text>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleContactEmail}
              className="flex-row items-center justify-between bg-green-50 border border-green-200 px-3.5 py-3 rounded-xl mb-2.5"
            >
              <View className="flex-row items-center">
                <Ionicons name="mail-outline" size={18} color="#16A34A" />
                <Text className="text-sm font-bold text-green-800 ml-2.5">
                  {SUPPORT_EMAIL}
                </Text>
              </View>
              <Ionicons name="open-outline" size={16} color="#16A34A" />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => router.push('/(profile)/feedback' as Href)}
              className="flex-row items-center justify-between bg-gray-100 px-3.5 py-3 rounded-xl"
            >
              <View className="flex-row items-center">
                <Ionicons
                  name="chatbox-ellipses-outline"
                  size={18}
                  color="#374151"
                />
                <Text className="text-sm font-bold text-gray-800 ml-2.5">
                  Send In-App Feedback
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Mobile App Footer / Version Stamp */}
          <View className="items-center pt-1 pb-4">
            <Text className="text-xs font-bold text-gray-500">
              {APP_NAME} Ghana Marketplace • v{APP_VERSION}
            </Text>
            <Text className="text-[11px] text-gray-400 mt-1">
              © {new Date().getFullYear()} {APP_NAME} Ghana • Accra, Republic of
              Ghana
            </Text>
          </View>
        </ScrollView>

        {/* Profile Menu Drawer (Matches SeekJobAdScreen) */}
        <ProfileMenuDrawer
          visible={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          isAdmin={isAdmin}
          unreadCount={unreadCount}
        />
      </View>
    </SafeScreen>
  );
};

export default AboutUs;

