import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import SafeScreen from '../../components/SafeScreen';

const LAST_UPDATED = 'December 17, 2026';
const APP_NAME = 'Ghana Marketplace'; // Replace with your official brand name
const SUPPORT_EMAIL = 'support@ghanamarketplace.com'; // Replace with your official support email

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
    <Text className="text-green-600 font-bold mr-2">•</Text>
    <Text className="flex-1 text-sm text-gray-600 leading-relaxed">
      {label ? <Text className="font-bold text-gray-800">{label}: </Text> : null}
      {text}
    </Text>
  </View>
);

const TermsAndCondition = () => {
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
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
            Terms & Conditions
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
          <View className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-6">
            <View className="flex-row items-center mb-1.5">
              <Ionicons name="shield-checkmark" size={20} color="#16A34A" />
              <Text className="text-sm font-extrabold text-green-900 ml-2">
                User Agreement & Platform Rules
              </Text>
            </View>
            <Text className="text-xs text-green-800 leading-relaxed">
              Last Updated: {LAST_UPDATED}. Please read these Terms and Conditions carefully before using {APP_NAME}. By creating an account, posting a listing, or contacting users, you agree to be bound by these terms.
            </Text>
          </View>

          <PolicySection number="1" title="Acceptance of Terms & Eligibility">
            <Paragraph>
              {APP_NAME} operates as an online classifieds, marketplace, services directory, and job-matching platform across all regions and districts of the Republic of Ghana.
            </Paragraph>
            <BulletItem
              label="Age Requirement"
              text="You must be at least 18 years old and legally capable of entering into binding contracts under the laws of Ghana to register or transact on this platform."
            />
            <BulletItem
              label="Account Accuracy"
              text="You agree to provide accurate, current, and complete registration details (including valid phone numbers and profile information) and to keep your credentials secure."
            />
          </PolicySection>

          <PolicySection number="2" title="Platform Role & Intermediary Disclaimer">
            <Paragraph>
              {APP_NAME} is strictly a venue that connects buyers, sellers, service providers, employers, and job seekers. We do not own, inspect, warehouse, or guarantee the items, services, or job opportunities listed on the platform.
            </Paragraph>
            <BulletItem
              label="Direct Transactions"
              text="All negotiations, inspections, deliveries, employment contracts, and payments occur directly between users. We are not a party to any transaction between a buyer and seller or an employer and candidate."
            />
            <BulletItem
              label="No Endorsement"
              text="The presence of a listing, badge, review, or profile does not constitute an endorsement or certification by us."
            />
          </PolicySection>

          <PolicySection number="3" title="Marketplace Listings (Products, Vehicles, Property & Food)">
            <Paragraph>
              When listing items for sale or rent across Ghana, sellers must comply with the following rules:
            </Paragraph>
            <BulletItem
              label="Truthful Descriptions"
              text="Listings must accurately reflect the condition, specifications (such as mileage, year, storage, or dimensions), pricing in Ghana Cedis (GHS), and exact region/district location."
            />
            <BulletItem
              label="Authentic Photos"
              text="Uploaded images must show the actual item being offered. Misleading stock photos or stolen images are prohibited."
            />
            <BulletItem
              label="Vehicles & Real Estate"
              text="Sellers of vehicles, land, and properties warrant that they hold lawful title, valid registration, or proper authorization from the rightful owner to advertise."
            />
            <BulletItem
              label="Food & Perishables"
              text="Sellers of food items must ensure products are safe for consumption, properly stored, and compliant with Ghana Food and Drugs Authority (FDA) standards."
            />
          </PolicySection>

          <PolicySection number="4" title="Jobs & Job Seeker Profiles">
            <Paragraph>
              Our platform enables employers to post vacancies and candidates to showcase their CVs, skills, and availability.
            </Paragraph>
            <BulletItem
              label="No Recruitment Fees"
              text="Employers and recruiters are strictly prohibited from charging job seekers application fees, interview fees, or placement charges."
            />
            <BulletItem
              label="Candidate Information"
              text="Job seekers warrant that all educational qualifications, work history, skills, and uploaded resumes/CVs are truthful and belong to them."
            />
            <BulletItem
              label="Fair Hiring"
              text="Job postings must represent genuine vacancies and comply with the Ghana Labour Act, 2003 (Act 651), free from unlawful discrimination or fraudulent schemes."
            />
          </PolicySection>

          <PolicySection number="5" title="Fees, Paid Listings & Promotional Boosts">
            <Paragraph>
              Basic browsing and standard listing on {APP_NAME} are generally free. However, certain specialized listing categories and optional promotional upgrades require payment.
            </Paragraph>
            <BulletItem
              label="Paid Categories & Promo Tiers"
              text="Selected high-value categories and visibility upgrades (such as featured placement, top-of-feed boosts, and extended promotional durations of 7 days or more) require upfront payment in Ghana Cedis (GHS)."
            />
            <BulletItem
              label="Payment Processing via Paystack"
              text="All platform fees and promotional packages are processed securely through Paystack using Mobile Money (MTN MoMo, Telecel Cash, ATMoney) or bank cards. We do not store your full card details or MoMo PIN."
            />
            <BulletItem
              label="No Refunds on Activated Services"
              text="Once a paid listing is published or a promotional boost period begins, fees are non-refundable—including if you sell your item early, close a job vacancy, or have a listing removed for violating our Prohibited Items or Platform Rules."
            />
            <BulletItem
              label="Pricing & Package Updates"
              text="We reserve the right to introduce fees for additional categories or adjust promotional tier pricing at any time, with applicable fees clearly displayed before checkout."
            />
          </PolicySection>


          <PolicySection number="6" title="Prohibited Items & Activities">
            <Paragraph>
              You may not post, promote, or trade any of the following on {APP_NAME}:
            </Paragraph>
            <BulletItem text="Illegal goods, narcotics, counterfeit currency, or stolen property." />
            <BulletItem text="Weapons, firearms, ammunition, explosives, or hazardous materials." />
            <BulletItem text="Prescription pharmaceuticals, unapproved medical devices, or illicit substances." />
            <BulletItem text="Fraudulent listings, advance-fee scams, pyramid schemes, or phishing links." />
            <BulletItem text="Sexually explicit content, hate speech, harassment, or defamatory reviews." />
            <BulletItem text="Automated scraping, spam, duplicate listings, or attempts to bypass platform security." />
          </PolicySection>

          <PolicySection number="7" title="Safety Guidelines & Payments">
            <Paragraph>
              To protect yourself against fraud when using {APP_NAME}:
            </Paragraph>
            <BulletItem
              label="Meet in Public"
              text="Always inspect goods or attend interviews in safe, well-lit, public locations during daytime hours."
            />
            <BulletItem
              label="Inspect Before Paying"
              text="Never send Mobile Money (MoMo), bank transfers, or deposits before physically inspecting an item or verifying a seller/employer."
            />
            <BulletItem
              label="Report Suspicious Activity"
              text="Use the in-app 'Report' button immediately if you encounter suspicious listings, fake profiles, or abusive behavior."
            />
          </PolicySection>

          <PolicySection number="8" title="User Content, Reviews & Intellectual Property">
            <Paragraph>
              You retain ownership of the photos, descriptions, resumes, and reviews you upload. However, by posting content on {APP_NAME}, you grant us a non-exclusive, royalty-free license to display, format, and promote that content within the app and related channels to operate the service.
            </Paragraph>
            <Paragraph>
              All platform branding, logos, software code, and design elements remain the exclusive intellectual property of {APP_NAME}.
            </Paragraph>
          </PolicySection>

          <PolicySection number="9" title="Privacy & Data Protection (Act 843)">
            <Paragraph>
              We collect and process personal data—including your name, phone number, location, messages, and uploaded documents—in accordance with the Ghana Data Protection Act, 2012 (Act 843).
            </Paragraph>
            <Paragraph>
              By displaying your phone number or resume on public listings, you consent to registered users contacting you via phone, WhatsApp, or in-app chat regarding your listing or job profile.
            </Paragraph>
          </PolicySection>

          <PolicySection number="10" title="Moderation, Suspension & Account Termination">
            <Paragraph>
              We reserve the right to remove any listing, hide any review, or suspend/terminate accounts without prior notice if we determine that a user has violated these Terms, engaged in fraudulent behavior, or received verified safety reports.
            </Paragraph>
          </PolicySection>

          <PolicySection number="11" title="Limitation of Liability">
            <Paragraph>
              To the fullest extent permitted by the laws of Ghana, {APP_NAME} and its operators shall not be liable for any direct, indirect, incidental, or consequential damages arising from:
            </Paragraph>
            <BulletItem text="The quality, safety, legality, or delivery of any item or service advertised by third-party users." />
            <BulletItem text="The accuracy of job postings, candidate resumes, or employment outcomes." />
            <BulletItem text="Financial losses resulting from off-platform payments, scams, or user disputes." />
            <BulletItem text="Temporary service interruptions, network outages, or unauthorized access to your account." />
          </PolicySection>

          <PolicySection number="12" title="Governing Law & Dispute Resolution">
            <Paragraph>
              These Terms and Conditions are governed by and construed in accordance with the laws of the Republic of Ghana, including the Electronic Transactions Act, 2008 (Act 772). Any disputes arising under these terms shall be resolved amicably, failing which they shall be submitted to the competent courts of Ghana.
            </Paragraph>
          </PolicySection>

          <PolicySection number="13" title="Contact Us">
            <Paragraph>
              If you have questions about these Terms and Conditions or need to report a policy violation, please reach out to our team:
            </Paragraph>
            <BulletItem label="Support Email" text={SUPPORT_EMAIL} />
            <BulletItem label="Jurisdiction" text="Accra, Republic of Ghana" />
          </PolicySection>
        </ScrollView>
      </View>
    </SafeScreen>
  );
};

export default TermsAndCondition;

