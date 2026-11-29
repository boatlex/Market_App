import { Ionicons } from '@expo/vector-icons';

export type GuideTabKey = 'sell' | 'service' | 'seek-job' | 'post-job';

export interface StepItem {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export interface GuideSection {
  key: GuideTabKey;
  tabLabel: string;
  badge: string;
  heading: string;
  subheading: string;
  accentBg: string;
  accentLightBg: string;
  accentBorder: string;
  accentText: string;
  accentHex: string;
  ctaLabel: string;
  ctaRoute: string;
  ctaIcon: keyof typeof Ionicons.glyphMap;
  steps: StepItem[];
  proTip: string;
}

export const DIDWA_GUIDES: GuideSection[] = [
  {
    key: 'sell',
    tabLabel: 'Sell Product',
    badge: 'HOW TO SELL',
    heading: 'Turn Your Unused Items Into Cash',
    subheading: 'Follow these 4 simple steps to sell fast and safely on Didwa.',
    accentBg: 'bg-blue-600',
    accentLightBg: 'bg-blue-50',
    accentBorder: 'border-blue-100',
    accentText: 'text-blue-600',
    accentHex: '#2563EB',
    ctaLabel: 'Sell Your Product Now',
    ctaRoute: '/sell',
    ctaIcon: 'pricetag',
    steps: [
      {
        title: '1. Take Clear, Honest Photos',
        description:
          'Snap up to 3 well-lit photos from different angles showing the real condition of your item.',
        icon: 'camera-outline',
      },
      {
        title: '2. Set a Fair, Competitive Price',
        description:
          'Check similar items on Didwa and price your item fairly in GHS so buyers reach out quickly.',
        icon: 'cash-outline',
      },
      {
        title: '3. Add Clear Details & Location',
        description:
          'Write an accurate title, describe any flaws honestly, and select your region and town.',
        icon: 'document-text-outline',
      },
      {
        title: '4. Meet Safely & Get Paid',
        description:
          'Chat with interested buyers, agree on a safe public meeting spot, and collect payment upon inspection.',
        icon: 'shield-checkmark-outline',
      },
    ],
    proTip:
      'Always meet buyers in busy, well-lit public places and confirm mobile money or cash payment before handing over your item.',
  },
  {
    key: 'service',
    tabLabel: 'Offer Service',
    badge: 'HOW IT WORKS',
    heading: 'Get Hired for Your Skills & Trade',
    subheading: 'Connect directly with clients who need your expertise near them.',
    accentBg: 'bg-amber-600',
    accentLightBg: 'bg-amber-50',
    accentBorder: 'border-amber-100',
    accentText: 'text-amber-600',
    accentHex: '#D97706',
    ctaLabel: 'Offer Your Service Now',
    ctaRoute: '/post-service',
    ctaIcon: 'construct',
    steps: [
      {
        title: '1. Pick Your Service Category',
        description:
          'Choose the exact category that matches your skill—such as repairs, beauty, design, cleaning, or tutoring.',
        icon: 'grid-outline',
      },
      {
        title: '2. Showcase Past Work',
        description:
          'Upload crisp photos of previous projects or your workspace to build instant trust with clients.',
        icon: 'images-outline',
      },
      {
        title: '3. State Rates & Availability',
        description:
          'Explain what your service includes, your starting fee or call-out rate, and the areas you cover.',
        icon: 'time-outline',
      },
      {
        title: '4. Respond Fast & Deliver Quality',
        description:
          'Reply promptly when clients message or call, deliver great work, and earn repeat referrals.',
        icon: 'star-outline',
      },
    ],
    proTip:
      'Listings with real photos of completed work and clear starting prices get up to 3x more client inquiries.',
  },
  {
    key: 'seek-job',
    tabLabel: 'Seek Job',
    badge: 'HOW TO APPLY',
    heading: 'Get Discovered by Verified Employers',
    subheading: 'Stand out to hiring managers across Ghana with a strong seeker profile.',
    accentBg: 'bg-teal-600',
    accentLightBg: 'bg-teal-50',
    accentBorder: 'border-teal-100',
    accentText: 'text-teal-600',
    accentHex: '#0D9488',
    ctaLabel: 'Create Job Seeker Profile',
    ctaRoute: '/apply-for-job',
    ctaIcon: 'person-add',
    steps: [
      {
        title: '1. Write a Sharp Headline',
        description:
          'State the exact role you are looking for (e.g., "Experienced Sales Executive" or "Delivery Rider").',
        icon: 'ribbon-outline',
      },
      {
        title: '2. Highlight Skills & Experience',
        description:
          'List your key strengths, certifications, past roles, and availability (full-time, part-time, or contract).',
        icon: 'list-outline',
      },
      {
        title: '3. Set Expected Salary & Location',
        description:
          'Indicate your realistic salary expectation in GHS and the region where you are ready to work.',
        icon: 'location-outline',
      },
      {
        title: '4. Stay Reachable for Interviews',
        description:
          'Keep your phone line and Didwa messages active so employers can invite you for interviews immediately.',
        icon: 'call-outline',
      },
    ],
    proTip:
      'Never pay money to anyone for a job application or interview. Legitimate employers on Didwa will never ask for recruitment fees.',
  },
  {
    key: 'post-job',
    tabLabel: 'Post Job',
    badge: 'HIRING GUIDE',
    heading: 'Find & Hire Reliable Talent Fast',
    subheading: 'Reach ready-to-work candidates in your area in just a few minutes.',
    accentBg: 'bg-purple-600',
    accentLightBg: 'bg-purple-50',
    accentBorder: 'border-purple-100',
    accentText: 'text-purple-600',
    accentHex: '#7C3AED',
    ctaLabel: 'Post a Job Opening',
    ctaRoute: '/post-jobs',
    ctaIcon: 'briefcase',
    steps: [
      {
        title: '1. Define the Role Clearly',
        description:
          'Use a straightforward job title and list day-to-day duties so the right candidates apply.',
        icon: 'create-outline',
      },
      {
        title: '2. Specify Qualifications & Experience',
        description:
          'Mention required skills, education, or years of experience to filter out unqualified applicants.',
        icon: 'checkmark-done-outline',
      },
      {
        title: '3. Include Salary Range & Location',
        description:
          'Job posts with transparent salary ranges and clear work locations attract higher-quality applicants.',
        icon: 'wallet-outline',
      },
      {
        title: '4. Shortlist & Close When Filled',
        description:
          'Review applicants, conduct interviews, and mark your listing as closed once you hire your candidate.',
        icon: 'people-outline',
      },
    ],
    proTip:
      'You can edit or close your job post anytime from "My Published Ads" once the position has been filled.',
  },
];
