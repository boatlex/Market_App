import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, Href } from 'expo-router';
import SafeScreen from '../../components/SafeScreen';
import { useAuth } from '../../contexts/authContext';

const APP_NAME = 'Didwa';
const SUPPORT_EMAIL = 'support@ghanamarketplace.com';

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
      'From electronics, vehicles, and real estate to everyday household goods and fresh foods, connect directly with buyers and sellers across all 16 regions and districts.',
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

const AboutUs = () => {
  const router = useRouter();
  const { user } = useAuth();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(user ? '/(tabs)' : '/(auth)');
    }
  };

  return (
    <SafeScreen>
      <View
        className="flex-1 bg-gray-50"
        style={Platform.OS === 'web' ? { height: '100dvh' as any } : undefined}
      >
        {/* Sticky Header */}
        <View className="px-4 py-3 bg-white border-b border-gray-100 flex-row items-center justify-between">
          <TouchableOpacity
            onPress={handleBack}
            activeOpacity={0.7}
            className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={20} color="#111827" />
          </TouchableOpacity>
          <Text className="text-lg font-extrabold text-gray-900">
            About {APP_NAME}
          </Text>
          <View className="w-10" />
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            padding: 16,
            paddingBottom: 60,
            maxWidth: 860,
            alignSelf: 'center',
            width: '100%',
          }}
          showsVerticalScrollIndicator={Platform.OS === 'web'}
        >
          {/* Hero Banner */}
          <View className="bg-green-600 rounded-3xl p-6 mb-6 shadow-sm">
            <View className="flex-row items-center mb-2">
              <Ionicons name="globe-outline" size={22} color="#FFFFFF" />
              <Text className="text-xs font-extrabold uppercase tracking-wider text-green-100 ml-2">
                Built for Ghana
              </Text>
            </View>
            <Text className="text-2xl font-extrabold text-white mb-2">
              Connecting Commerce, Services & Careers Across Ghana
            </Text>
            <Text className="text-sm text-green-50 leading-relaxed">
              {APP_NAME} is an all-in-one digital marketplace, local services directory, and job-matching platform designed to make everyday trade and opportunity accessible in every region and district of Ghana.
            </Text>
          </View>

          {/* Our Mission */}
          <View className="mb-6 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <Text className="text-base font-extrabold text-gray-900 mb-2">
              Our Mission
            </Text>
            <Text className="text-sm text-gray-600 leading-relaxed">
              We believe buying a phone in Accra, hiring a plumber in Kumasi, advertising a business in Takoradi, or landing a job in Tamale should be fast, transparent, and safe. {APP_NAME} removes unnecessary middlemen by giving individuals and small businesses simple mobile and web tools to reach real customers directly.
            </Text>
          </View>

          {/* What We Offer Grid */}
          <Text className="text-base font-extrabold text-gray-900 mb-3 px-1">
            What You Can Do on {APP_NAME}
          </Text>
          <View className="flex-row flex-wrap justify-between gap-y-4 mb-6">
            {PILLARS.map((item) => (
              <View
                key={item.title}
                className="w-full md:w-[48.5%] bg-white p-4 rounded-2xl border border-gray-100 shadow-sm"
              >
                <View
                  className={`w-10 h-10 rounded-xl ${item.bg} items-center justify-center mb-3`}
                >
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>
                <Text className="text-sm font-extrabold text-gray-900 mb-1">
                  {item.title}
                </Text>
                <Text className="text-xs text-gray-600 leading-relaxed">
                  {item.description}
                </Text>
              </View>
            ))}
          </View>

          {/* Safety & Community Trust */}
          <View className="mb-6 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <Text className="text-base font-extrabold text-gray-900 mb-2">
              Safety, Moderation & Local Compliance
            </Text>
            <Text className="text-sm text-gray-600 leading-relaxed mb-3">
              Every listing category on {APP_NAME} is backed by active moderation, user verification badges, real-time in-app messaging, and instant reporting tools. We operate in alignment with Ghana's Data Protection Act, 2012 (Act 843) and Electronic Transactions Act, 2008 (Act 772).
            </Text>
            <View className="flex-row flex-wrap gap-2">
              <TouchableOpacity
                onPress={() => router.push('/terms-and-condition' as Href)}
                className="bg-gray-100 px-3.5 py-2 rounded-xl"
              >
                <Text className="text-xs font-bold text-gray-800">
                  Terms & Conditions
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push('/privacy-policy' as Href)}
                className="bg-gray-100 px-3.5 py-2 rounded-xl"
              >
                <Text className="text-xs font-bold text-gray-800">
                  Privacy Policy
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push('/billing-policy' as Href)}
                className="bg-gray-100 px-3.5 py-2 rounded-xl"
              >
                <Text className="text-xs font-bold text-gray-800">
                  Billing Policy
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Contact Card */}
          <View className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <Text className="text-base font-extrabold text-gray-900 mb-1.5">
              Get in Touch
            </Text>
            <Text className="text-sm text-gray-600 leading-relaxed mb-3">
              Have partnership inquiries, press questions, or support requests? Reach our team in Accra:
            </Text>
            <TouchableOpacity
              onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
              className="flex-row items-center gap-2"
            >
              <Ionicons name="mail-outline" size={18} color="#16A34A" />
              <Text className="text-sm font-bold text-green-700 underline">
                {SUPPORT_EMAIL}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </SafeScreen>
  );
};

export default AboutUs;
