import React from 'react';
import { View, Text, TouchableOpacity, Platform, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, Href } from 'expo-router';

interface FooterLinkItem {
  label: string;
  route?: Href;
  url?: string;
}

// Replace these with your live App Store & Google Play URLs once published
const APP_STORE_URL = ''; // e.g. 'https://apple.com'
const PLAY_STORE_URL = ''; // e.g. 'https://google.com'

const FOOTER_COLUMNS: { title: string; links: FooterLinkItem[] }[] = [
  {
    title: 'About Us',
    links: [
      { label: 'About Us', route: '/about-us' as Href },
      { label: 'We Are Hiring', route: '/(tabs)/jobs' as Href },
      { label: 'Billing Policy', route: '/billing-policy' as Href },
      { label: 'Terms & Conditions', route: '/terms-and-condition' as Href },
      { label: 'Candidate Privacy Policy', route: '/privacy-policy' as Href },
      { label: 'Copyright Infringement Policy', route: '/copyright-policy' as Href },
      { label: 'Cookie Policy', route: '/cookie-policy' as Href },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Safety Tips', route: '/terms-and-condition' as Href },
      { label: 'Contact Support', url: 'mailto:support@ghanamarketplace.com' },
      { label: 'Send Feedback', route: '/(profile)/feedback' as Href },
      { label: 'Privacy Policy', route: '/privacy-policy' as Href },
    ],
  },
  {
    title: 'Our App',
    links: [
      { label: 'Browse Marketplace', route: '/(tabs)' as Href },
      { label: 'Find Services', route: '/all-service' as Href },
      { label: 'Jobs & Candidates', route: '/(tabs)/jobs' as Href },
      { label: 'Post an Ad', route: '/(tabs)/create' as Href },
    ],
  },
  {
    title: 'Our Resources',
    links: [
      { label: 'Seller & Boost Pricing', route: '/billing-policy' as Href },
      { label: 'Advertise With Us', route: '/billing-policy' as Href },
      { label: 'Hiring Guidelines', route: '/terms-and-condition' as Href },
      { label: 'Data Protection (Act 843)', route: '/privacy-policy' as Href },
    ],
  },
];

export const WebFooter: React.FC = () => {
  const router = useRouter();

  if (Platform.OS !== 'web') return null;

  const handlePress = (item: FooterLinkItem) => {
    if (item.url) {
      Linking.openURL(item.url);
      return;
    }
    if (item.route) {
      router.push(item.route);
    }
  };

  const handleStoreDownload = (storeName: 'App Store' | 'Google Play', url: string) => {
    if (url) {
      Linking.openURL(url);
      return;
    }
    window.alert(`${storeName} download link coming soon!`);
  };

  return (
    <View className="w-full bg-gray-900 border-t border-gray-800 mt-10 pt-10 pb-8 px-6">
      <View className="w-full max-w-6xl mx-auto">
        {/* Top 4-Column Grid */}
        <View className="flex-row flex-wrap justify-between gap-y-8">
          {FOOTER_COLUMNS.map((col) => (
            <View key={col.title} className="w-1/2 md:w-1/4 pr-4">
              <Text className="text-white text-sm font-extrabold uppercase tracking-wider mb-3.5">
                {col.title}
              </Text>

              <View className="gap-2.5">
                {col.links.map((link) => (
                  <TouchableOpacity
                    key={link.label}
                    activeOpacity={0.75}
                    onPress={() => handlePress(link)}
                  >
                    <Text className="text-gray-400 hover:text-white text-xs md:text-sm">
                      {link.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Mobile App Store Badges inside "Our App" Column */}
              {col.title === 'Our App' && (
                <View className="mt-4 pt-3 border-t border-gray-800 gap-2.5">
                  <Text className="text-gray-300 text-xs font-bold">
                    Download the Mobile App
                  </Text>

                  {/* Apple App Store Button */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => handleStoreDownload('App Store', APP_STORE_URL)}
                    className="flex-row items-center bg-black border border-gray-700 hover:border-gray-500 rounded-xl px-3 py-2 max-w-[180px]"
                  >
                    <Ionicons name="logo-apple" size={22} color="#FFFFFF" />
                    <View className="ml-2.5">
                      <Text className="text-gray-400 text-[9px] leading-3">
                        Download on the
                      </Text>
                      <Text className="text-white text-xs font-extrabold leading-4">
                        App Store
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {/* Google Play Button */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => handleStoreDownload('Google Play', PLAY_STORE_URL)}
                    className="flex-row items-center bg-black border border-gray-700 hover:border-gray-500 rounded-xl px-3 py-2 max-w-[180px]"
                  >
                    <Ionicons name="logo-google-playstore" size={20} color="#22C55E" />
                    <View className="ml-2.5">
                      <Text className="text-gray-400 text-[9px] leading-3">
                        GET IT ON
                      </Text>
                      <Text className="text-white text-xs font-extrabold leading-4">
                        Google Play
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Bottom Divider & Copyright Bar */}
        <View className="border-t border-gray-800 mt-8 pt-6 flex-col md:flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-2">
            <Ionicons name="storefront" size={18} color="#22C55E" />
            <Text className="text-white text-sm font-extrabold">
              Didwa Ghana Marketplace
            </Text>
          </View>

          <Text className="text-gray-400 text-xs text-center">
            © {new Date().getFullYear()} Didwa Ghana. All rights reserved. • Accra, Ghana
          </Text>
        </View>
      </View>
    </View>
  );
};
