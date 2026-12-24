import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type ChatSafetyContext = 'marketplace' | 'service' | 'job' | 'candidate' | 'general';

interface ChatSafetyNoticeProps {
  recipientName?: string;
  compact?: boolean;
  context?: ChatSafetyContext;
  onReportPress?: () => void;
}

const SAFETY_TIPS: Record<
  ChatSafetyContext,
  Array<{ bold: string; text: string }>
> = {
  marketplace: [
    {
      bold: 'Never pay in advance:',
      text: 'Do not send Mobile Money (MoMo) or bank transfers before inspecting the item in person.',
    },
    {
      bold: 'Meet in public:',
      text: 'Arrange meetups in safe, well-lit public places during daytime hours.',
    },
    {
      bold: 'Keep chat in-app:',
      text: 'Report suspicious links, upfront delivery fee requests, or scam attempts immediately.',
    },
  ],
  service: [
    {
      bold: 'Agree on scope & price first:',
      text: 'Confirm call-out fees, materials, and total cost with the provider before work starts.',
    },
    {
      bold: 'Avoid full upfront payments:',
      text: 'Do not pay the full fee via MoMo before the job is inspected and completed.',
    },
    {
      bold: 'Verify credentials & safety:',
      text: 'Meet in safe locations or ensure someone is present for home or office visits.',
    },
  ],
  job: [
    {
      bold: 'Zero recruitment fees:',
      text: 'Legitimate employers never ask job seekers for application, form, or interview fees.',
    },
    {
      bold: 'Verify the company:',
      text: 'Attend interviews at verifiable office locations during business hours.',
    },
    {
      bold: 'Protect sensitive info:',
      text: 'Never share MoMo PINs, bank passwords, or Ghana Card numbers before a formal offer.',
    },
  ],
  candidate: [
    {
      bold: 'Verify candidate details:',
      text: 'Confirm qualifications, references, and ID before granting access to sensitive systems or premises.',
    },
    {
      bold: 'Conduct safe interviews:',
      text: 'Hold initial interviews at your business premises or via video call during work hours.',
    },
    {
      bold: 'Keep hiring records in-app:',
      text: 'Report suspicious profiles or spam messages immediately.',
    },
  ],
  general: [
    {
      bold: 'Never pay in advance:',
      text: 'Inspect items in person or verify service completion before sending MoMo or bank transfers.',
    },
    {
      bold: 'Meet in safe public places:',
      text: 'Arrange pickups, service quotes, and interviews in well-lit daytime locations.',
    },
    {
      bold: 'Report suspicious activity:',
      text: 'Flag anyone asking for upfront fees or sending external payment links.',
    },
  ],
};

const ChatSafetyNotice = ({
  recipientName,
  compact = false,
  context = 'general',
  onReportPress,
}: ChatSafetyNoticeProps) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const tips = SAFETY_TIPS[context] || SAFETY_TIPS.general;

  return (
    <View className="mx-3 my-2.5 bg-amber-50 border border-amber-200 rounded-2xl p-3.5 shadow-sm">
      <View className="flex-row items-start justify-between">
        <View className="flex-row items-center flex-1 pr-2">
          <View className="w-7 h-7 rounded-full bg-amber-100 items-center justify-center mr-2">
            <Ionicons name="shield-checkmark" size={16} color="#D97706" />
          </View>
          <Text className="text-xs font-extrabold text-amber-900">
            Stay Safe on Didwa
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => setDismissed(true)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.7}
          accessibilityLabel="Dismiss safety notice"
        >
          <Ionicons name="close" size={16} color="#92400E" />
        </TouchableOpacity>
      </View>

      <Text className="text-xs text-amber-900/90 leading-4 mt-1.5">
        {compact
          ? 'Inspect items or verify service completion before sending MoMo or bank transfers. Meet in safe, public places.'
          : recipientName
            ? `Before transacting with ${recipientName}, follow these safety tips:`
            : 'Before transacting with this user, follow these safety tips:'}
      </Text>

      {!compact && (
        <View className="mt-2 gap-1">
          {tips.map((tip, index) => (
            <Text key={index} className="text-[11px] text-amber-800 leading-4">
              • <Text className="font-bold">{tip.bold}</Text> {tip.text}
            </Text>
          ))}
        </View>
      )}

      {onReportPress && (
        <TouchableOpacity
          onPress={onReportPress}
          activeOpacity={0.7}
          className="mt-2.5 self-start flex-row items-center"
        >
          <Ionicons name="flag-outline" size={12} color="#B45309" />
          <Text className="text-[11px] font-bold text-amber-900 underline ml-1">
            Report suspicious behavior
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default ChatSafetyNotice;
