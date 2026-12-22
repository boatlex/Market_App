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
const SUPPORT_EMAIL = 'support@ghanamarketplace.com';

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
              Last Updated: {LAST_UPDATED}. Please read these Terms and Conditions carefully before using {APP_NAME}. By creating an account, posting a product, offering a service, applying for a job, or running an advert campaign, you agree to be bound by these terms.
            </Text>
          </View>

          <PolicySection number="1" title="Acceptance of Terms & Account Eligibility">
            <Paragraph>
              {APP_NAME} operates as an all-in-one online marketplace, local services directory, job-matching hub, and digital advertising platform across all regions and districts of the Republic of Ghana.
            </Paragraph>
            <BulletItem
              label="Age & Legal Capacity"
              text="You must be at least 18 years old and legally capable of entering into binding contracts under the laws of Ghana to create an account or transact on this platform."
            />
            <BulletItem
              label="Account Registration & Security"
              text="Whether you sign up via email/password (with OTP verification), Google Sign-In, or Apple Sign-In, you agree to provide accurate details and keep your login credentials secure. You are responsible for all activity under your account."
            />
            <BulletItem
              label="Listing Moderation"
              text="New and updated listings may undergo automated or admin moderation review before or after going live to ensure compliance with platform quality and safety rules."
            />
          </PolicySection>

          <PolicySection number="2" title="Platform Role & Intermediary Disclaimer">
            <Paragraph>
              {APP_NAME} acts strictly as a digital venue connecting buyers, sellers, service providers, employers, job seekers, and advertisers. We do not own, inspect, warehouse, or guarantee the products, services, or job opportunities listed on the app.
            </Paragraph>
            <BulletItem
              label="Direct User Transactions"
              text="All negotiations, inspections, service appointments, employment contracts, and item payments take place directly between users. We are not a party to any agreement between buyers and sellers, clients and service providers, or employers and applicants."
            />
            <BulletItem
              label="No Warranties"
              text={`All platform features are provided on an "as is" and "as available" basis without warranties regarding item condition, seller reliability, or continuous uptime.`}
            />
          </PolicySection>

          <PolicySection number="3" title="Marketplace Listings (Products, Vehicles, Property & Food)">
            <Paragraph>
              When listing items for sale or rent across Ghana, sellers must follow these rules:
            </Paragraph>
            <BulletItem
              label="Accurate Descriptions & Pricing"
              text="Listings must truthfully describe condition, specifications (such as mileage, year, storage, or dimensions), pricing in Ghana Cedis (GHS), and exact region/district location."
            />
            <BulletItem
              label="Authentic Media"
              text="Uploaded photos must depict the actual item offered. Misleading stock photos, watermarked competitor images, or stolen media are prohibited."
            />
            <BulletItem
              label="Vehicles & Real Estate"
              text="Sellers of vehicles, land, and properties warrant that they hold lawful title, valid registration, or written authorization from the rightful owner to advertise."
            />
            <BulletItem
              label="Food & Perishables"
              text="Sellers of food and beverages must ensure products are safe for consumption, hygienically handled, and compliant with Ghana Food and Drugs Authority (FDA) regulations."
            />
          </PolicySection>

          <PolicySection number="4" title="Service Providers & Service Requests">
            <Paragraph>
              {APP_NAME} allows skilled artisans, professionals, and businesses to list services and receive inquiries from clients.
            </Paragraph>
            <BulletItem
              label="Qualifications & Licensing"
              text="Service providers warrant that they possess the skills, tools, and any statutory licenses or permits required under Ghanaian law to perform their advertised services."
            />
            <BulletItem
              label="Clear Quotes & Scope"
              text="Providers and clients must clearly agree on pricing, call-out fees, timelines, and deliverables before work begins."
            />
            <BulletItem
              label="Independent Contractors"
              text={`Service providers operate as independent businesses or individuals and are not employees, agents, or representatives of ${APP_NAME}.`}
            />
          </PolicySection>

          <PolicySection number="5" title="Jobs, Applications & Job Seeker Profiles">
            <Paragraph>
              Employers may post job openings and review applicants, while candidates may build job-seeker profiles, upload CVs/resumes, and submit applications directly in the app.
            </Paragraph>
            <BulletItem
              label="Zero Recruitment Fees"
              text="Employers, agents, and recruiters are strictly prohibited from charging job seekers application fees, form fees, interview fees, or placement charges."
            />
            <BulletItem
              label="Truthful Candidate Profiles"
              text="Job seekers warrant that all educational credentials, work history, skills, and uploaded CVs belong to them and are accurate."
            />
            <BulletItem
              label="Lawful Employment"
              text="All job vacancies must represent genuine opportunities compliant with the Ghana Labour Act, 2003 (Act 651), free from unlawful discrimination or deceptive schemes."
            />
          </PolicySection>

          <PolicySection number="6" title="Free Posting Limits, Paid Packages & Sponsored Adverts">
            <Paragraph>
              {APP_NAME} offers free standard posting allowances across eligible categories, alongside paid Regular and Premium promotional packages for higher visibility and expanded posting capacity.
            </Paragraph>
            <BulletItem
              label="Free Posting Quotas & Paid-Only Categories"
              text="Free listings are subject to active slot limits per product category or profile type. Once your free allowance is reached—or when posting in paid-only categories such as Enterprise, Cars & SUVs, Buses & MicroBuses, Trucks & Trailers, or Sponsored Adverts—a paid Regular or Premium package (7, 14, or 30 days) is required."
            />
            <BulletItem
              label="Promotional Boosts & Advert Tiers"
              text="Paid Regular and Premium packages boost sorting placement across Home, Category, and Search feeds, or publish Sponsored Advert Banners for the selected duration (7, 14, or 30 days)."
            />
            <BulletItem
              label="Paystack Payment Processing & Unused Credits"
              text="All fees are processed securely in Ghana Cedis (GHS) via Paystack using Mobile Money (MTN MoMo, Telecel Cash, ATMoney) or bank cards. If a payment succeeds before your listing is submitted, the paid credit remains saved in your account (under Payment History) to apply to an eligible listing."
            />
            <BulletItem
              label="Advert Links & Third-Party Destinations"
              text="Sponsored advert banners and their internal app routes or external destination URLs must be accurate, lawful, and free from malware or deceptive redirects. Any third-party website you visit via an advert link is governed by that third party's own terms and privacy policy."
            />
            <BulletItem
              label="Right to Modify Fees & Quotas"
              text={`We reserve the right, in our sole discretion, to adjust package pricing, free category slot limits, and supported payment methods at any time without prior notice or user consultation. Any price change applies prospectively to future transactions only.`}
            />
            <BulletItem
              label="No Refunds on Activated Services"
              text="Once a promotional boost or advert banner is activated and published, fees are non-refundable—including if an item sells early, a job closes ahead of schedule, or content is paused or removed for violating our Platform Rules."
            />
          </PolicySection>

          <PolicySection number="7" title="Prohibited Items & Activities">
            <Paragraph>
              You shall not post, advertise, or trade any of the following on {APP_NAME}:
            </Paragraph>
            <BulletItem text="Illegal goods, narcotics, counterfeit currency, or stolen property." />
            <BulletItem text="Weapons, firearms, ammunition, explosives, or hazardous materials." />
            <BulletItem text="Prescription pharmaceuticals, unapproved medical devices, or illicit substances." />
            <BulletItem text="Fraudulent listings, advance-fee scams, pyramid schemes, or phishing links." />
            <BulletItem text="Sexually explicit content, hate speech, harassment, or defamatory reviews." />
            <BulletItem text="Automated scraping, spam, duplicate listings, or attempts to bypass platform security." />
          </PolicySection>

          <PolicySection number="8" title="In-App Chat, Reviews, Safety & Reporting">
            <Paragraph>
              {APP_NAME} provides real-time in-app messaging, user ratings/reviews, and an in-app reporting tool to promote safe transactions:
            </Paragraph>
            <BulletItem
              label="Meet in Public & Inspect First"
              text="Always inspect goods, verify service providers, or attend job interviews in safe, well-lit public places during daytime hours before sending any Mobile Money (MoMo) or bank transfer."
            />
            <BulletItem
              label="Honest Reviews & Feedback"
              text="Ratings and reviews must reflect genuine first-hand experiences. Fake reviews, extortion, or abusive language will be removed."
            />
            <BulletItem
              label="Reporting Misconduct"
              text="Use the in-app 'Report' feature immediately to flag suspicious listings, scam attempts, or policy violations for admin review."
            />
            <BulletItem
              label="Chat Moderation & Evidence Retention"
              text="To protect users against scams and harassment, in-app messages are encrypted at rest and may be decrypted and reviewed by authorized Didwa administrators when a safety report is submitted—including messages deleted or cleared within the 90-day retention window."
            />
          </PolicySection>


          <PolicySection number="9" title="User Content & Intellectual Property">
            <Paragraph>
              You retain ownership of the photos, descriptions, CVs, advert banners, and reviews you upload. By posting content on {APP_NAME}, you grant us a non-exclusive, worldwide, royalty-free license to host, resize, display, and promote that content within the app and related marketing channels to operate the service.
            </Paragraph>
            <Paragraph>
              All platform branding, logos, software code, and UI designs remain the exclusive intellectual property of {APP_NAME}.
            </Paragraph>
            <BulletItem
              label="Copyright & IP Takedown Requests"
              text={`If you believe a listing infringes your copyright or trademark, email ${SUPPORT_EMAIL} with proof of ownership and the specific listing URL or ID so we can review and remove unauthorized content promptly.`}
            />
          </PolicySection>

          <PolicySection number="10" title="Privacy & Data Protection (Act 843)">
            <Paragraph>
              We collect and process personal data—including your name, email, phone number, location, chat messages, and uploaded files—in accordance with the Ghana Data Protection Act, 2012 (Act 843) and our{' '}
              <Text
                onPress={() => router.push('/privacy-policy' as any)}
                className="text-green-700 font-bold underline"
              >
                Privacy Policy.
              </Text>
            </Paragraph>
            <Paragraph>
              When you publish a listing, service profile, or job application, you consent to relevant users contacting you via phone, WhatsApp, or in-app messaging regarding that listing or application.
            </Paragraph>
          </PolicySection>

          <PolicySection number="11" title="Moderation, Suspension & Account Termination">
            <Paragraph>
              We reserve the right to reject or remove any listing, pause any advert banner, hide any review, or suspend/terminate accounts without prior notice if we determine that a user has violated these Terms, engaged in fraud, or accumulated verified safety reports.
            </Paragraph>
          </PolicySection>

          <PolicySection number="12" title="Limitation of Liability">
            <Paragraph>
              To the fullest extent permitted by the laws of Ghana, {APP_NAME} and its operators shall not be liable for any direct, indirect, incidental, or consequential damages arising from:
            </Paragraph>
            <BulletItem text="The quality, safety, legality, or delivery of any product, vehicle, property, or service offered by third-party users." />
            <BulletItem text="The accuracy of job postings, candidate CVs, or employment outcomes." />
            <BulletItem text="Financial losses resulting from off-platform MoMo transfers, scams, or user disputes." />
            <BulletItem text="Temporary service interruptions, network outages, or unauthorized access to your account." />
            <BulletItem
              label="Aggregate Liability Cap"
              text={`In all cases, our total aggregate liability for any claim arising out of your use of ${APP_NAME} shall not exceed the lesser of the total fees you paid to us in the six (6) months preceding the claim or GHS 500.`}
            />
          </PolicySection>
          <PolicySection number="13" title="Governing Law & Dispute Resolution">
            <Paragraph>
              These Terms and Conditions are governed by and construed in accordance with the laws of the Republic of Ghana, including the Electronic Transactions Act, 2008 (Act 772). Any disputes arising under these Terms shall first be resolved amicably, failing which they shall be submitted to the competent courts of Ghana.
            </Paragraph>
          </PolicySection>

          <PolicySection number="14" title="Changes to These Terms">
            <Paragraph>
              We reserve the right, in our sole discretion, to revise, update, or replace any part of these Terms and Conditions at any time without prior consultation. When changes are made, we will update the "Last Updated" date at the top of this page and, for material updates, may notify users via the app or email.
            </Paragraph>
            <Paragraph>
              Your continued access to or use of {APP_NAME} after any revised Terms are published constitutes your acceptance of the updated Terms. If you do not agree to the changes, you must stop using the platform.
            </Paragraph>
          </PolicySection>

          <PolicySection number="15" title="Contact Us">
            <Paragraph>
              If you have questions about these Terms and Conditions, billing, or safety reports, please contact our support team:
            </Paragraph>
            <View className="flex-row items-start pl-1">
              <Text className="text-green-600 font-bold mr-2">•</Text>
              <Text className="flex-1 text-sm text-gray-600 leading-relaxed">
                <Text className="font-bold text-gray-800">Support Email: </Text>
                <Text
                  onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
                  className="text-green-700 font-semibold underline"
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

export default TermsAndCondition;

