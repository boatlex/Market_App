import React from 'react';
import { View, Text, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface AdminPromoPaymentCardProps {
  payment: any;
}

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  success: { bg: 'bg-emerald-100', text: 'text-emerald-800', label: 'PAID' },
  pending: { bg: 'bg-amber-100', text: 'text-amber-800', label: 'PENDING' },
  failed: { bg: 'bg-red-100', text: 'text-red-700', label: 'FAILED' },
};

const TYPE_LABELS: Record<string, string> = {
  product: 'Product',
  job: 'Job Vacancy',
  service: 'Service Profile',
  seekJob: 'Job Seeker',
  advert: 'Advert Banner',
};

export const AdminPromoPaymentCard: React.FC<AdminPromoPaymentCardProps> = ({ payment }) => {
  const statusStyle = STATUS_STYLES[payment.status] || STATUS_STYLES.pending;
  const isPremium = payment.promoTier === 'premium';
  const isAdvert = payment.listingType === 'advert';
  const customer = payment.user;
  const listing = payment.consumedListingId;

  const listingTitle =
    listing?.name ||
    listing?.title ||
    listing?.businessName ||
    listing?.professionalHeadline ||
    null;

  const listingThumb =
    listing?.images?.[0] ||
    listing?.jobImage ||
    listing?.imageUrl ||
    listing?.bannerImage ||
    null;

  const formattedDate = new Date(payment.paidAt || payment.createdAt).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View className="bg-white border border-gray-100 rounded-2xl p-4 mb-3 shadow-xs">
      {/* Top Row: Amount, Tier & Status */}
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2 flex-wrap flex-1 pr-2">
          <Text className="text-base font-black text-gray-900">
            GHS {Number(payment.amountGhs || 0).toFixed(2)}
          </Text>

          <View
            className={`px-2 py-0.5 rounded-full ${
              isPremium ? 'bg-amber-100' : 'bg-blue-100'
            }`}
          >
            <Text
              className={`text-[10px] font-extrabold uppercase ${
                isPremium ? 'text-amber-800' : 'text-blue-700'
              }`}
            >
              {payment.promoDays}d {payment.promoTier}
            </Text>
          </View>

          <View
            className={`px-2 py-0.5 rounded-full ${
              isAdvert ? 'bg-purple-100' : 'bg-gray-100'
            }`}
          >
            <Text
              className={`text-[10px] font-bold ${
                isAdvert ? 'text-purple-700' : 'text-gray-700'
              }`}
            >
              {TYPE_LABELS[payment.listingType] || payment.listingType}
            </Text>
          </View>
        </View>

        <View className={`px-2.5 py-1 rounded-full ${statusStyle.bg}`}>
          <Text className={`text-[10px] font-extrabold ${statusStyle.text}`}>
            {statusStyle.label}
          </Text>
        </View>
      </View>

      {/* Reference & Timestamp */}
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-[11px] font-mono text-gray-500" selectable>
          {payment.reference}
        </Text>
        <Text className="text-[11px] text-gray-400">{formattedDate}</Text>
      </View>

      {/* Customer / Admin Info */}
      {customer && (
        <View className="flex-row items-center gap-2.5 py-2 px-3 bg-gray-50 rounded-xl mb-2.5">
          {customer.profilePicture ? (
            <Image
              source={{ uri: customer.profilePicture }}
              className="w-8 h-8 rounded-full bg-gray-200"
            />
          ) : (
            <View className="w-8 h-8 rounded-full bg-gray-200 items-center justify-center">
              <Ionicons name="person" size={14} color="#6B7280" />
            </View>
          )}
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-xs font-bold text-gray-900" numberOfLines={1}>
                {customer.firstName} {customer.lastName}
              </Text>
              {isAdvert && (
                <View className="px-1.5 py-0.5 rounded bg-purple-100">
                  <Text className="text-[9px] font-extrabold text-purple-700 uppercase">
                    Advertiser
                  </Text>
                </View>
              )}
            </View>
            <Text className="text-[11px] text-gray-500" numberOfLines={1}>
              {customer.email} {customer.phoneNumber ? `• ${customer.phoneNumber}` : ''}
            </Text>
          </View>
        </View>
      )}

      {/* Consumed Listing / Advert Banner or Unused Credit Indicator */}
      {payment.status === 'success' && (
        <View className="flex-row items-center justify-between pt-2 border-t border-gray-100">
          {payment.isConsumed || isAdvert ? (
            <View className="flex-row items-center gap-2 flex-1">
              {listingThumb && (
                <Image
                  source={{ uri: listingThumb }}
                  className="w-7 h-7 rounded-lg bg-gray-100"
                />
              )}
              <Ionicons
                name={isAdvert ? 'megaphone' : 'checkmark-circle'}
                size={15}
                color={isAdvert ? '#7C3AED' : '#16A34A'}
              />
              <Text className="text-xs font-semibold text-gray-700 flex-1" numberOfLines={1}>
                {listingTitle
                  ? `${isAdvert ? 'Banner' : 'Attached'}: ${listingTitle}`
                  : isAdvert
                  ? 'Published Advert Banner'
                  : 'Attached to listing'}
              </Text>
            </View>
          ) : (
            <View className="flex-row items-center gap-1.5">
              <Ionicons name="wallet-outline" size={15} color="#D97706" />
              <Text className="text-xs font-bold text-amber-700">
                Unused Credit (Ready for user to apply)
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
};



// import React from 'react';
// import { View, Text, Image } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';

// interface AdminPromoPaymentCardProps {
//   payment: any;
// }

// const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
//   success: { bg: 'bg-emerald-100', text: 'text-emerald-800', label: 'PAID' },
//   pending: { bg: 'bg-amber-100', text: 'text-amber-800', label: 'PENDING' },
//   failed: { bg: 'bg-red-100', text: 'text-red-700', label: 'FAILED' },
// };

// const TYPE_LABELS: Record<string, string> = {
//   product: 'Product',
//   job: 'Job Vacancy',
//   service: 'Service Profile',
//   seekJob: 'Job Seeker',
//   advert: 'Advert Banner',
// };

// export const AdminPromoPaymentCard: React.FC<AdminPromoPaymentCardProps> = ({ payment }) => {
//   const statusStyle = STATUS_STYLES[payment.status] || STATUS_STYLES.pending;
//   const isPremium = payment.promoTier === 'premium';
//   const customer = payment.user;
//   const listing = payment.consumedListingId;

//   const listingTitle =
//     listing?.name ||
//     listing?.title ||
//     listing?.businessName ||
//     listing?.professionalHeadline ||
//     null;

//   const listingThumb =
//     listing?.images?.[0] || listing?.jobImage || listing?.imageUrl || null;

//   const formattedDate = new Date(payment.paidAt || payment.createdAt).toLocaleString('en-GB', {
//     day: '2-digit',
//     month: 'short',
//     year: 'numeric',
//     hour: '2-digit',
//     minute: '2-digit',
//   });

//   return (
//     <View className="bg-white border border-gray-100 rounded-2xl p-4 mb-3 shadow-xs">
//       {/* Top Row: Amount, Tier & Status */}
//       <View className="flex-row items-center justify-between mb-2">
//         <View className="flex-row items-center gap-2 flex-wrap">
//           <Text className="text-base font-black text-gray-900">
//             GHS {Number(payment.amountGhs || 0).toFixed(2)}
//           </Text>

//           <View
//             className={`px-2 py-0.5 rounded-full ${
//               isPremium ? 'bg-amber-100' : 'bg-blue-100'
//             }`}
//           >
//             <Text
//               className={`text-[10px] font-extrabold uppercase ${
//                 isPremium ? 'text-amber-800' : 'text-blue-700'
//               }`}
//             >
//               {payment.promoDays}d {payment.promoTier}
//             </Text>
//           </View>

//           <View className="px-2 py-0.5 rounded-full bg-gray-100">
//             <Text className="text-[10px] font-bold text-gray-700">
//               {TYPE_LABELS[payment.listingType] || payment.listingType}
//             </Text>
//           </View>
//         </View>

//         <View className={`px-2.5 py-1 rounded-full ${statusStyle.bg}`}>
//           <Text className={`text-[10px] font-extrabold ${statusStyle.text}`}>
//             {statusStyle.label}
//           </Text>
//         </View>
//       </View>

//       {/* Reference & Timestamp */}
//       <View className="flex-row items-center justify-between mb-3">
//         <Text className="text-[11px] font-mono text-gray-500" selectable>
//           {payment.reference}
//         </Text>
//         <Text className="text-[11px] text-gray-400">{formattedDate}</Text>
//       </View>

//       {/* Customer Info */}
//       {customer && (
//         <View className="flex-row items-center gap-2.5 py-2 px-3 bg-gray-50 rounded-xl mb-2.5">
//           {customer.profilePicture ? (
//             <Image
//               source={{ uri: customer.profilePicture }}
//               className="w-8 h-8 rounded-full bg-gray-200"
//             />
//           ) : (
//             <View className="w-8 h-8 rounded-full bg-gray-200 items-center justify-center">
//               <Ionicons name="person" size={14} color="#6B7280" />
//             </View>
//           )}
//           <View className="flex-1">
//             <Text className="text-xs font-bold text-gray-900" numberOfLines={1}>
//               {customer.firstName} {customer.lastName}
//             </Text>
//             <Text className="text-[11px] text-gray-500" numberOfLines={1}>
//               {customer.email} {customer.phoneNumber ? `• ${customer.phoneNumber}` : ''}
//             </Text>
//           </View>
//         </View>
//       )}

//       {/* Consumed Listing or Unused Credit Indicator */}
//       {payment.status === 'success' && (
//         <View className="flex-row items-center justify-between pt-2 border-t border-gray-100">
//           {payment.isConsumed ? (
//             <View className="flex-row items-center gap-2 flex-1">
//               {listingThumb && (
//                 <Image
//                   source={{ uri: listingThumb }}
//                   className="w-7 h-7 rounded-lg bg-gray-100"
//                 />
//               )}
//               <Ionicons name="checkmark-circle" size={15} color="#16A34A" />
//               <Text className="text-xs font-semibold text-gray-700 flex-1" numberOfLines={1}>
//                 {listingTitle ? `Attached: ${listingTitle}` : 'Attached to listing'}
//               </Text>
//             </View>
//           ) : (
//             <View className="flex-row items-center gap-1.5">
//               <Ionicons name="wallet-outline" size={15} color="#D97706" />
//               <Text className="text-xs font-bold text-amber-700">
//                 Unused Credit (Ready for user to apply)
//               </Text>
//             </View>
//           )}
//         </View>
//       )}
//     </View>
//   );
// };
