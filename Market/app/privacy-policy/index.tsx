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
import { useRouter } from 'expo-router';
import SafeScreen from '../../components/SafeScreen';
import { useAuth } from '../../contexts/authContext';

const LAST_UPDATED = 'December 22, 2026';
const APP_NAME = 'Didwa';
const SUPPORT_EMAIL = 'privacy@ghanamarketplace.com';

interface SectionProps {
  number: string;
  title: string;
  children: React.ReactNode;
}

const PolicySection: React.FC<SectionProps> = ({ number, title, children }) => (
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
    <Text className="text-blue-600 font-bold mr-2">•</Text>
    <Text className="flex-1 text-sm text-gray-600 leading-relaxed">
      {label ? <Text className="font-bold text-gray-800">{label}: </Text> : null}
      {text}
    </Text>
  </View>
);

const PrivacyPolicy = () => {
  const router = useRouter();
  const { user } = useAuth();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(user ? '/(profile)/privacy-security' : '/(auth)');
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
            Privacy Policy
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
          <View className="bg-blue-50 border border-blue-200 rounded-2xl p-4 mb-6">
            <View className="flex-row items-center mb-1.5">
              <Ionicons name="lock-closed" size={20} color="#2563EB" />
              <Text className="text-sm font-extrabold text-blue-900 ml-2">
                Your Privacy & Data Protection Rights
              </Text>
            </View>
            <Text className="text-xs text-blue-800 leading-relaxed">
              Last Updated: {LAST_UPDATED}. This Privacy Policy explains how {APP_NAME} collects, uses, stores, and protects your personal information in compliance with the Ghana Data Protection Act, 2012 (Act 843) and our{' '}
              <Text
                onPress={() => router.push('/terms-and-condition' as any)}
                className="font-bold underline"
              >
                Terms & Conditions
              </Text>
              .
            </Text>
          </View>

          <PolicySection number="1" title="Information We Collect">
            <Paragraph>
              When you register, browse, post listings, run adverts, or apply for jobs on {APP_NAME}, we collect the following categories of information:
            </Paragraph>
            <BulletItem
              label="Account & Authentication Data"
              text="Your first and last name, email address, phone number, profile photo, hashed password (for manual email sign-up), and Google or Apple account identifiers/email—including Apple's Hide My Email relay address if selected—when signing in via Clerk."
            />
            <BulletItem
              label="Location Information"
              text="The Ghana region and district you select for your listings, service provider profile, or search filters."
            />
            <BulletItem
              label="Marketplace, Services & Job Content"
              text="Product photos, vehicle/property specifications, service descriptions, job vacancies, job applications, educational history, skills, and uploaded PDF resumes/CVs."
            />
            <BulletItem
              label="Communications & Activity"
              text="Real-time in-app chat messages, ratings, reviews, saved wishlist items, recently viewed listings, advert banner click metrics, and safety reports."
            />
            <BulletItem
              label="Payment & Promotion Records"
              text="When you pay for a promotional package or sponsored advert banner (Regular or Premium) via Paystack, we store your transaction reference, selected tier, duration, amount paid in GHS, payment status, and whether the credit has been applied to a listing so you can view receipts and recover unused credits under Payment History. We never receive or store your MoMo PIN or full card numbers."
            />
            <BulletItem
              label="Device, Storage & Cookies"
              text="Device type, operating system, IP address, push notification tokens, crash diagnostics, local session storage (AsyncStorage), and essential web cookies used to maintain login sessions and platform security."
            />
          </PolicySection>

          <PolicySection number="2" title="How We Use Your Information">
            <Paragraph>
              We process your personal data strictly for legitimate platform operations:
            </Paragraph>
            <BulletItem text="To create, verify (via email OTP, Google Sign-In, or Apple Sign-In), and secure your account against unauthorized access or duplicate profiles." />
            <BulletItem text="To publish and moderate your products, services, job openings, candidate profiles, and sponsored advert banners across Ghana." />
            <BulletItem text="To enable direct communication between buyers, sellers, service providers, employers, and job seekers via in-app chat, phone, or WhatsApp." />
            <BulletItem text="To personalize your feed with relevant and trending listings based on your selected region and activity, and to measure aggregate advert banner clicks." />
            <BulletItem text="To investigate safety reports, enforce our Terms & Conditions, and comply with Ghanaian legal obligations." />
          </PolicySection>

          <PolicySection number="3" title="Device Permissions (Camera, Photos & Files)">
            <Paragraph>
              {APP_NAME} requests device permissions only when you actively trigger specific features:
            </Paragraph>
            <BulletItem
              label="Camera"
              text="Used only when you tap 'Take Photo' to capture live pictures of items or your profile photo."
            />
            <BulletItem
              label="Photo Library / Gallery"
              text="Used only when you select existing images from your device to attach to a listing, advert banner, or profile."
            />
            <BulletItem
              label="Document / File Picker"
              text="Used only when job seekers select a PDF resume/CV (up to 5MB) to attach to their candidate profile or job application."
            />
          </PolicySection>

          <PolicySection number="4" title="How Your Information Is Shared">
            <Paragraph>
              We never sell your personal data to third parties. Your information is only shared in the following ways:
            </Paragraph>
            <BulletItem
              label="With Other Platform Users"
              text="Your public listings, service provider profile, reviews, and—subject to your Marketplace Privacy settings—your phone number, online status, and attached CV are visible to users."
            />
            <BulletItem
              label="Trusted Infrastructure Providers"
              text="We use secure cloud hosting, media storage (Cloudinary), authentication services (Clerk), and push notification providers solely to operate the platform."
            />
            <BulletItem
              label="Payment Processors"
              text="Your email address and transaction metadata are shared securely with Paystack solely to process promotional boost and advert campaign payments."
            />
            <BulletItem
              label="Legal & Law Enforcement Requests"
              text="We may disclose information if required by Ghanaian law, court order, or law enforcement authorities investigating fraud or criminal activity."
            />
          </PolicySection>

          <PolicySection number="5" title="Data Retention, Security & Breach Notice">
            <Paragraph>
              We protect your personal data using encrypted connections (HTTPS/TLS), AES-256 encryption at rest for in-app chat messages, hashed passwords, token-based session security, and role-based access controls.
            </Paragraph>
            <Paragraph>
              We retain your account information and listings for as long as your account remains active. When you delete an individual chat message or clear a conversation, it is removed from user view immediately; however, encrypted message records and attachments are retained for up to 90 days (or until an active safety report is resolved) to support fraud and dispute investigations before permanent deletion.
            </Paragraph>
            <Paragraph>
              For deleted listings, adverts, resumes, or accounts, we remove them from public view immediately and purge associated records within a reasonable operational timeframe, except where transaction records are required for statutory tax or audit compliance, or where hashed identifiers of suspended accounts are retained to prevent repeat fraud.
            </Paragraph>
            <Paragraph>
              In the unlikely event of a security breach posing a high risk to your rights, we will notify the Data Protection Commission of Ghana and affected users in accordance with Act 843.
            </Paragraph>
          </PolicySection>


          <PolicySection number="6" title="Your Rights Under Ghana's Data Protection Act (Act 843)">
            <Paragraph>
              As a user in Ghana, you have the right to:
            </Paragraph>
            <BulletItem
              label="Access & Correction"
              text="View and update your profile details, phone number, listings, payment receipts, and privacy settings at any time inside the app."
            />
            <BulletItem
              label="Control Visibility"
              text="Toggle whether your phone number is shown on posts, whether your online status is visible, and whether users can message you directly."
            />
            <BulletItem
              label="Account & Data Deletion"
              text="Request permanent deletion of your account and personal data through Account Settings or by contacting our privacy team."
            />
            <BulletItem
              label="Lodge a Complaint"
              text="Contact our Data Protection Officer directly with any privacy concern, or lodge a formal complaint with the Data Protection Commission of Ghana."
            />
          </PolicySection>

          <PolicySection number="7" title="Children's Privacy">
            <Paragraph>
              {APP_NAME} is intended strictly for individuals aged 18 years and older. We do not knowingly collect personal information from minors. If we discover that an account belongs to someone under 18, we will promptly suspend the account and delete its data.
            </Paragraph>
          </PolicySection>

          <PolicySection number="8" title="Changes & Contact Information">
            <Paragraph>
              We may update this Privacy Policy periodically to reflect new features or legal requirements. Any material updates will be posted on this page with a revised date.
            </Paragraph>
            <Paragraph>
              For privacy inquiries, data access requests, or account deletion assistance, contact our Data Protection Officer:
            </Paragraph>
            <View className="flex-row items-start pl-1">
              <Text className="text-blue-600 font-bold mr-2">•</Text>
              <Text className="flex-1 text-sm text-gray-600 leading-relaxed">
                <Text className="font-bold text-gray-800">Privacy Email: </Text>
                <Text
                  onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
                  className="text-blue-600 font-semibold underline"
                >
                  {SUPPORT_EMAIL}
                </Text>
              </Text>
            </View>
            <BulletItem label="Jurisdiction" text="Accra, Republic of Ghana" />
          </PolicySection>
        </ScrollView>
      </View>
    </SafeScreen>
  );
};

export default PrivacyPolicy;

