import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type SafetyTipContext =
  | 'product'
  | 'highValueProduct'
  | 'service'
  | 'job'
  | 'candidate'
  | 'seller'
  | 'general';

interface SafetyTipsCardProps {
  context?: SafetyTipContext;
  title?: string;
  recipientName?: string;
  compact?: boolean;
  dismissible?: boolean;
  onReportPress?: () => void;
  reportLabel?: string;
  containerClassName?: string;
}

const SAFETY_TIPS_BY_CONTEXT: Record<
  SafetyTipContext,
  {
    defaultTitle: string;
    compactText: string;
    tips: Array<{ bold: string; text: string }>;
  }
> = {
  product: {
    defaultTitle: 'Buyer Safety Tips',
    compactText:
      'Inspect the item in person before paying via MoMo or cash. Always meet in safe, public places.',
    tips: [
      {
        bold: 'Never pay in advance:',
        text: 'Do not send Mobile Money (MoMo) or delivery fees before seeing and testing the item.',
      },
      {
        bold: 'Meet in public:',
        text: 'Arrange pickups in well-lit, busy public spots during daytime hours.',
      },
      {
        bold: 'Check everything first:',
        text: 'Test electronics, check accessories, and confirm the item matches the listing.',
      },
    ],
  },
  highValueProduct: {
    defaultTitle: 'High-Value Item Safety',
    compactText:
      'Verify ownership documents and receipts in person before making any MoMo or bank transfer.',
    tips: [
      {
        bold: 'Verify ownership & documents:',
        text: 'Check original receipts, IMEI/serial numbers, or DVLA/land papers before paying.',
      },
      {
        bold: 'Bring someone along:',
        text: 'Never go alone to inspect vehicles, phones, laptops, or property.',
      },
      {
        bold: 'No advance deposits:',
        text: 'Refuse requests to pay "reservation" or "waybill" fees before inspection.',
      },
    ],
  },
  service: {
    defaultTitle: 'Hiring & Service Safety',
    compactText:
      'Agree on total cost and materials before work starts. Avoid paying the full fee upfront.',
    tips: [
      {
        bold: 'Confirm scope & pricing:',
        text: 'Agree on call-out fees, materials, and total cost before work begins.',
      },
      {
        bold: 'Avoid full upfront MoMo:',
        text: 'Only release full payment after inspecting and confirming the work is complete.',
      },
      {
        bold: 'Stay safe on visits:',
        text: 'Meet in safe locations or ensure someone else is present during home/office visits.',
      },
    ],
  },
  job: {
    defaultTitle: 'Job Seeker Safety Tips',
    compactText:
      'Legitimate employers never ask for application, form, or interview fees. Report any payment request.',
    tips: [
      {
        bold: 'Zero recruitment fees:',
        text: 'Never pay MoMo for job forms, medicals, uniforms, or interview slots.',
      },
      {
        bold: 'Verify the workplace:',
        text: 'Attend interviews at verifiable company offices during normal business hours.',
      },
      {
        bold: 'Protect personal data:',
        text: 'Never share MoMo PINs, bank logins, or Ghana Card copies before a formal offer.',
      },
    ],
  },
  candidate: {
    defaultTitle: 'Employer Verification Tips',
    compactText:
      'Verify candidate references, qualifications, and ID before granting access to premises or systems.',
    tips: [
      {
        bold: 'Verify credentials:',
        text: 'Confirm past employers, referees, and certificates before making a hire.',
      },
      {
        bold: 'Safe interviews:',
        text: 'Conduct initial interviews at your business premises or via video call during work hours.',
      },
      {
        bold: 'Keep records in-app:',
        text: 'Use Didwa chat to keep a clear record of messages and interview details.',
      },
    ],
  },
  seller: {
    defaultTitle: 'Seller & Provider Caution',
    compactText:
      'Confirm MoMo balance directly in your wallet—never rely on screenshots or SMS alerts alone.',
    tips: [
      {
        bold: 'Verify MoMo in your wallet:',
        text: 'Check your actual Mobile Money balance before releasing goods—scammers send fake SMS alerts.',
      },
      {
        bold: 'Beware of "waybill" scams:',
        text: 'Never pay a rider or "agent" fee on behalf of a buyer claiming they will refund you.',
      },
      {
        bold: 'Meet safely:',
        text: 'Choose familiar, public handover locations during the day.',
      },
    ],
  },
  general: {
    defaultTitle: 'Stay Safe on Didwa',
    compactText:
      'Inspect items or verify service completion before sending MoMo or bank transfers. Meet in safe, public places.',
    tips: [
      {
        bold: 'Never pay in advance:',
        text: 'Inspect items in person or verify service completion before sending MoMo or bank transfers.',
      },
      {
        bold: 'Meet in safe public places:',
        text: 'Arrange pickups, quotes, and interviews in well-lit daytime locations.',
      },
      {
        bold: 'Report suspicious activity:',
        text: 'Flag anyone asking for upfront fees or sending external payment links.',
      },
    ],
  },
};

export const SafetyTipsCard = ({
  context = 'general',
  title,
  recipientName,
  compact = false,
  dismissible = true,
  onReportPress,
  reportLabel = 'Report suspicious listing or user',
  containerClassName = '',
}: SafetyTipsCardProps) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const config = SAFETY_TIPS_BY_CONTEXT[context] || SAFETY_TIPS_BY_CONTEXT.general;
  const heading = title || config.defaultTitle;

  return (
    <View
      className={`bg-amber-50 border border-amber-200 rounded-2xl p-3.5 ${containerClassName}`}
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-row items-center flex-1 pr-2">
          <View className="w-7 h-7 rounded-full bg-amber-100 items-center justify-center mr-2">
            <Ionicons name="shield-checkmark" size={16} color="#D97706" />
          </View>
          <Text className="text-xm font-extrabold text-amber-900">
            {heading}
          </Text>
        </View>

        {dismissible && (
          <TouchableOpacity
            onPress={() => setDismissed(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
            accessibilityLabel="Dismiss safety notice"
          >
            <Ionicons name="close" size={16} color="#92400E" />
          </TouchableOpacity>
        )}
      </View>

      {compact ? (
        <Text className="text-xm text-amber-900/90 leading-4 mt-1.5">
          {config.compactText}
        </Text>
      ) : (
        <>
          {recipientName && (
            <Text className="text-xm text-amber-900/90 leading-4 mt-1.5">
              Before transacting with {recipientName}, keep these safety tips in mind:
            </Text>
          )}
          <View className="mt-2 gap-1">
            {config.tips.map((tip, index) => (
              <Text key={index} className="text-[11px] text-amber-800 text-xs leading-4">
                • <Text className="font-bold text-xm">{tip.bold}</Text> {tip.text}
              </Text>
            ))}
          </View>
        </>
      )}

      {onReportPress && (
        <TouchableOpacity
          onPress={onReportPress}
          activeOpacity={0.7}
          className="mt-2.5 self-start flex-row items-center"
        >
          <Ionicons name="flag-outline" size={12} color="#B45309" />
          <Text className="text-[11px] font-bold text-amber-900 underline ml-1">
            {reportLabel}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default SafetyTipsCard;
