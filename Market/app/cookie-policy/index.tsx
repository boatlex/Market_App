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

const LAST_UPDATED = 'December 22, 2026';
const APP_NAME = 'Didwa';
const SUPPORT_EMAIL = 'privacy@ghanamarketplace.com';

const PolicySection: React.FC<{
  number: string;
  title: string;
  children: React.ReactNode;
}> = ({ number, title, children }) => (
  <View className="mb-6 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
    <Text className="text-base font-extrabold text-gray-900 mb-2">
      {number}. {title}
    </Text>
    <View className="gap-2">{children}</View>
  </View>
);

const Paragraph: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Text className="text-sm text-gray-600 leading-relaxed">{children}</Text>
);

const BulletItem: React.FC<{ label?: string; text: string }> = ({ label, text }) => (
  <View className="flex-row items-start pl-1">
    <Text className="text-indigo-600 font-bold mr-2">•</Text>
    <Text className="flex-1 text-sm text-gray-600 leading-relaxed">
      {label ? <Text className="font-bold text-gray-800">{label}: </Text> : null}
      {text}
    </Text>
  </View>
);

const CookiePolicy = () => {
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
            Cookie Policy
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
          {/* Intro Banner */}
          <View className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 mb-6">
            <View className="flex-row items-center mb-1.5">
              <Ionicons name="analytics" size={20} color="#4F46E5" />
              <Text className="text-sm font-extrabold text-indigo-900 ml-2">
                Cookies & Local Storage Technologies
              </Text>
            </View>
            <Text className="text-xs text-indigo-800 leading-relaxed">
              Last Updated: {LAST_UPDATED}. This Cookie Policy explains how {APP_NAME} uses cookies, browser local storage, and mobile token storage when you use our web platform and mobile app.
            </Text>
          </View>

          <PolicySection number="1" title="What Are Cookies & Local Storage?">
            <Paragraph>
              Cookies are small text files stored by your web browser when you visit a website. On web browsers and mobile devices, we also use local storage and secure token caches to keep you signed in, preserve your region filters, and keep real-time messaging responsive.
            </Paragraph>
          </PolicySection>

          <PolicySection number="2" title="Categories of Cookies & Storage We Use">
            <BulletItem
              label="Strictly Necessary & Authentication Storage"
              text="Required for core security, keeping you logged in across sessions (via Clerk and JWT session tokens), protecting forms against unauthorized requests, and maintaining real-time chat connections."
            />
            <BulletItem
              label="Preferences & Recommendation Storage"
              text="Stores your selected Ghana region/district filters, recently viewed items, and browsing categories to power personalized 'Recommended for You' suggestions."
            />
            <BulletItem
              label="Performance & Diagnostics"
              text="Helps us monitor page load times, detect app errors, and optimize image delivery across mobile and desktop connections."
            />
            <BulletItem
              label="Payment & Sponsored Banner Metrics"
              text="Used during Paystack checkout flows to verify transaction references and to count aggregate banner clicks without selling your personal browsing history."
            />
          </PolicySection>

          <PolicySection number="3" title="Third-Party Services">
            <Paragraph>
              Trusted infrastructure providers used by {APP_NAME} may set functional cookies or storage keys when you use their integrated features:
            </Paragraph>
            <BulletItem
              label="Clerk Authentication"
              text="Manages secure sign-in sessions as well as Google and Apple Sign-In authentication."
            />
            <BulletItem
              label="Paystack"
              text="Uses security and fraud-prevention cookies during Mobile Money and card payment checkout."
            />
            <BulletItem
              label="Cloudinary"
              text="Caches and optimizes listing photos and advert banner images for fast loading."
            />
          </PolicySection>

          <PolicySection number="4" title="Managing Your Cookie & Storage Settings">
            <Paragraph>
              You can view, block, or delete cookies at any time in your web browser settings (such as Chrome, Safari, Edge, or Firefox), or clear app storage in your iOS or Android device settings. Note that blocking strictly necessary cookies or clearing local storage will sign you out of your {APP_NAME} account and reset saved search filters.
            </Paragraph>
          </PolicySection>


          <PolicySection number="5" title="Contact Us">
            <Paragraph>
              To learn more about how we protect personal data under Ghana's Data Protection Act, 2012 (Act 843), read our{' '}
              <Text
                onPress={() => router.push('/privacy-policy' as Href)}
                className="text-indigo-600 font-bold underline"
              >
                Privacy Policy
              </Text>{' '}
              or contact our privacy team:
            </Paragraph>
            <View className="flex-row items-start pl-1">
              <Text className="text-indigo-600 font-bold mr-2">•</Text>
              <Text className="flex-1 text-sm text-gray-600 leading-relaxed">
                <Text className="font-bold text-gray-800">Privacy Email: </Text>
                <Text
                  onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
                  className="text-indigo-600 font-semibold underline"
                >
                  {SUPPORT_EMAIL}
                </Text>
              </Text>
            </View>
          </PolicySection>
        </ScrollView>
      </View>
    </SafeScreen>
  );
};

export default CookiePolicy;
