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
const BILLING_EMAIL = 'billing@ghanamarketplace.com';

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
    <Text className="text-emerald-600 font-bold mr-2">•</Text>
    <Text className="flex-1 text-sm text-gray-600 leading-relaxed">
      {label ? <Text className="font-bold text-gray-800">{label}: </Text> : null}
      {text}
    </Text>
  </View>
);

const BillingPolicy = () => {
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
            Billing Policy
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
          <View className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-6">
            <View className="flex-row items-center mb-1.5">
              <Ionicons name="card" size={20} color="#059669" />
              <Text className="text-sm font-extrabold text-emerald-900 ml-2">
                Fees, Promotions & Paystack Payments
              </Text>
            </View>
            <Text className="text-xs text-emerald-800 leading-relaxed">
              Last Updated: {LAST_UPDATED}. This Billing Policy explains how paid listings, promotional boosts, sponsored advert packages, and refunds work on {APP_NAME}. All platform prices are quoted and charged in Ghana Cedis (GHS).
            </Text>
          </View>

          <PolicySection number="1" title="Free vs. Paid Platform Services">
            <Paragraph>
              Browsing listings, contacting sellers or employers, applying for jobs, and posting standard listings in general categories on {APP_NAME} are free. Fees apply only when you choose optional visibility upgrades or specialized commercial placements:
            </Paragraph>
            <BulletItem
              label="Promotional Listing Boosts"
              text="Optional upgrades that pin or prioritize your product, service, or job listing higher in search results and category feeds for a chosen duration (such as 7, 14, or 30 days)."
            />
            <BulletItem
              label="Free Quotas & Paid-Only Categories"
              text="Standard categories include free active listing slots. Once your free quota is reached—or when posting in paid-only categories such as Enterprise, Cars & SUVs, Buses & MicroBuses, Trucks & Trailers, or Sponsored Adverts—a paid Regular or Premium package (7, 14, or 30 days) is required."
            />
            <BulletItem
              label="Sponsored Advert Banners (Regular & Premium)"
              text="Display banner campaigns available in Regular Feed placement or Premium Home Screen Hero placement, billed upfront according to the selected tier and campaign duration."
            />
            <BulletItem
              label="Premium Listing Categories"
              text="Certain high-value commercial categories (where indicated before publishing) may require a one-time posting fee."
            />
            <BulletItem
              label="Fee & Package Changes"
              text={`${APP_NAME} reserves the right, in its sole discretion, to review, update, or modify package prices, free posting quotas, and accepted payment methods at any time without prior notice or user consultation. Updated rates apply only to new purchases and do not affect already active promotions.`}
            />

          </PolicySection>

          <PolicySection number="2" title="Accepted Payment Methods & Paystack Security">
            <Paragraph>
              All platform payments are processed securely through Paystack:
            </Paragraph>
            <BulletItem
              label="Mobile Money (MoMo)"
              text="MTN Mobile Money, Telecel Cash, and ATMoney."
            />
            <BulletItem
              label="Bank Cards"
              text="Visa and Mastercard debit or credit cards enabled for online transactions."
            />
            <BulletItem
              label="Payment Verification"
              text="Every transaction generates a unique Paystack payment reference. Your boost or advert is activated immediately once Paystack confirms a successful payment. We never store your MoMo PIN or full card details."
            />
          </PolicySection>

          <PolicySection number="3" title="Campaign Duration & Automatic Expiration">
            <Paragraph>
              Paid boosts and sponsored advert banners run continuously from the moment of activation until the selected number of days (e.g., 7, 14, or 30 days) expires.
            </Paragraph>
            <BulletItem
              label="No Auto-Renewal"
              text={`${APP_NAME} does not automatically charge your Mobile Money wallet or bank card when a promotional period ends. To extend visibility, you must manually initiate a new payment.`}
            />
          </PolicySection>

          <PolicySection number="4" title="Refund Policy">
            <Paragraph>
              Because digital visibility and promotional impressions are delivered immediately upon activation, all completed promotional and advert payments are final and non-refundable, except in the following verified cases:
            </Paragraph>
            <BulletItem
              label="Duplicate Charge"
              text="You were accidentally billed twice for the exact same listing or advert campaign due to a technical or network error."
            />
            <BulletItem
              label="Failed Activation"
              text="Paystack confirmed your payment, but a verified system error prevented your boost or advert from activating and support cannot apply the credit."
            />
            <BulletItem
              label="Non-Refundable Scenarios"
              text="Refunds are not issued if an item sells early, a job position is filled before the boost expires, you manually pause or delete your listing, or your content is removed for violating our Terms & Conditions or Prohibited Items policy."
            />
          </PolicySection>

          <PolicySection number="5" title="User-to-User Payments Disclaimer">
            <Paragraph>
              This Billing Policy governs fees paid directly to {APP_NAME} for platform promotions and adverts. Payments between buyers and sellers for goods or services happen directly between users—always inspect items in person before sending MoMo or cash.
            </Paragraph>
          </PolicySection>

          <PolicySection number="6" title="Billing Support & Receipts">

            <Paragraph>
              You can view all completed transactions and apply any unused paid credits from the Payment History section in your profile. If a Paystack deduction occurred without recording your credit or activating your promotion, email our billing team with your Paystack transaction reference and account email:
            </Paragraph>

            <View className="flex-row items-start pl-1">
              <Text className="text-emerald-600 font-bold mr-2">•</Text>
              <Text className="flex-1 text-sm text-gray-600 leading-relaxed">
                <Text className="font-bold text-gray-800">Billing Email: </Text>
                <Text
                  onPress={() => Linking.openURL(`mailto:${BILLING_EMAIL}`)}
                  className="text-emerald-700 font-semibold underline"
                >
                  {BILLING_EMAIL}
                </Text>
              </Text>
            </View>
            <Paragraph>
              For full platform rules, please also review our{' '}
              <Text
                onPress={() => router.push('/terms-and-condition' as Href)}
                className="text-emerald-700 font-bold underline"
              >
                Terms & Conditions
              </Text>
              .
            </Paragraph>
          </PolicySection>
        </ScrollView>
      </View>
    </SafeScreen>
  );
};

export default BillingPolicy;
