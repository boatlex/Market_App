import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ListingPromoCategory,
  PROMO_CONFIG_BY_TYPE,
  PROMO_DAY_OPTIONS,
  PromoDurationDays,
  PromoTierKey,
} from '../../constants/promo/promoConfig';
import { PromoQuotaResponse, QuotaSlot } from '../../hooks/usePaystackPromo';

interface ListingPromoSelectorProps {
  listingType: ListingPromoCategory;
  promoTier: PromoTierKey;
  promoDays: PromoDurationDays;
  isPromoPaid: boolean;
  isProcessingPayment: boolean;
  allowFreePost?: boolean;
  quota?: PromoQuotaResponse;
  onSelectTier: (tier: Exclude<PromoTierKey, 'none'>) => void;
  onClearPromo: () => void;
  onSelectDays: (days: PromoDurationDays) => void;
  onPayPress: () => void;
}

const formatQuotaLabel = (slot?: QuotaSlot) => {
  if (!slot) return null;
  if (slot.isUnlimited) return 'Unlimited';
  if (slot.isLimitReached) return `Limit Reached (${slot.used}/${slot.limit})`;
  return `${slot.remaining} of ${slot.limit} left`;
};

export const ListingPromoSelector: React.FC<ListingPromoSelectorProps> = ({
  listingType,
  promoTier,
  promoDays,
  isPromoPaid,
  isProcessingPayment,
  allowFreePost = true,
  quota,
  onSelectTier,
  onClearPromo,
  onSelectDays,
  onPayPress,
}) => {
  const { label, tiers } = PROMO_CONFIG_BY_TYPE[listingType];
  const selectedPromo = tiers.find((tier) => tier.id === promoTier) || null;
  const totalPromoCost = selectedPromo ? selectedPromo.pricesByDays[promoDays] : 0;
  const isLocked = isProcessingPayment || isPromoPaid;

  const freeSlot = quota?.none;
  const isFreeFull = Boolean(freeSlot?.isLimitReached);
  const isFreeDisabled = isLocked || isFreeFull;
  const freeQuotaText = formatQuotaLabel(freeSlot);

  const activePaidSlot =
    promoTier === 'regular' || promoTier === 'premium'
      ? quota?.[promoTier]?.[promoDays]
      : undefined;
  const isSelectedPaidSlotFull = Boolean(activePaidSlot?.isLimitReached);

  return (
    <View className="mt-4 mb-6 bg-gray-50 border border-gray-200/80 rounded-2xl p-4 md:p-6">
      <View className="flex-row items-center justify-between mb-1">
        <Text className="text-base md:text-lg font-extrabold text-gray-900">
          Promote Your {label}
        </Text>
        {allowFreePost && promoTier !== 'none' && !isPromoPaid && !isFreeFull && (
          <TouchableOpacity
            onPress={onClearPromo}
            disabled={isLocked}
            activeOpacity={0.7}
          >
            <Text className="text-xs font-semibold text-gray-500 underline">
              No Promo (Free)
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <Text className="text-xs md:text-sm text-gray-500 mb-3">
        {allowFreePost
          ? `Post for free or boost how your ${label.toLowerCase()} is sorted on the platform (minimum 7 days).`
          : `Select a promo package to publish your ${label.toLowerCase()} on the platform (minimum 7 days).`}
      </Text>

      {/* Free / No Payment Card */}
      {allowFreePost && (
        <TouchableOpacity
          onPress={onClearPromo}
          disabled={isFreeDisabled}
          activeOpacity={0.85}
          className={`mb-3 rounded-2xl p-4 border-2 ${
            promoTier === 'none' && !isFreeFull
              ? 'bg-emerald-50/70 border-emerald-600'
              : 'bg-white border-gray-200'
          } ${isFreeDisabled && promoTier !== 'none' ? 'opacity-50' : ''} ${
            isFreeFull ? 'opacity-60' : ''
          }`}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2 flex-1 pr-2">
              <Ionicons
                name={promoTier === 'none' && !isFreeFull ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={promoTier === 'none' && !isFreeFull ? '#16A34A' : '#9CA3AF'}
              />
              <View className="flex-1">
                <Text className="text-sm font-extrabold text-gray-900">
                  No Promo (Free Listing)
                </Text>
                <Text className="text-xs text-gray-500 mt-0.5">
                  {isFreeFull
                    ? 'Free slot limit reached. Select Regular or Premium promo below to post more.'
                    : 'Post without paying using standard marketplace placement'}
                </Text>
              </View>
            </View>

            <View className="items-end gap-1">
              <View
                className={`px-2.5 py-1 rounded-full ${
                  isFreeFull ? 'bg-red-100' : 'bg-emerald-100'
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    isFreeFull ? 'text-red-700' : 'text-emerald-800'
                  }`}
                >
                  {isFreeFull ? 'FULL' : 'FREE'}
                </Text>
              </View>
              {freeQuotaText && (
                <Text className="text-[10px] font-semibold text-gray-500">
                  {freeQuotaText}
                </Text>
              )}
            </View>
          </View>
        </TouchableOpacity>
      )}

      {/* Two Promo Tier Buttons (Stacked on Mobile, Side-by-Side on Laptop/Desktop) */}
      <View className="flex-col md:flex-row gap-3">
        {tiers.map((tier) => {
          const isSelected = promoTier === tier.id;
          const isPremium = tier.id === 'premium';
          const startingPrice = tier.pricesByDays[7];
          const tierSlots = quota?.[tier.id];
          const isEntireTierFull =
            tierSlots &&
            PROMO_DAY_OPTIONS.every((d) => tierSlots[d]?.isLimitReached);

          return (
            <TouchableOpacity
              key={tier.id}
              onPress={() => onSelectTier(tier.id)}
              disabled={isLocked || Boolean(isEntireTierFull)}
              activeOpacity={0.85}
              className={`md:flex-1 rounded-2xl p-4 border-2 ${
                isSelected
                  ? isPremium
                    ? 'bg-amber-50/70 border-amber-500'
                    : 'bg-blue-50/70 border-blue-600'
                  : 'bg-white border-gray-200'
              } ${(isLocked && !isSelected) || isEntireTierFull ? 'opacity-50' : ''}`}
            >
              <View className="flex-row items-center justify-between mb-1.5">
                <View className="flex-row items-center gap-2 flex-1 pr-2 flex-wrap">
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={
                      isSelected
                        ? isPremium
                          ? '#D97706'
                          : '#2563EB'
                        : '#9CA3AF'
                    }
                  />
                  <Text className="text-sm font-extrabold text-gray-900">
                    {tier.title}
                  </Text>
                  <View
                    className={`px-2 py-0.5 rounded-full ${
                      isPremium ? 'bg-amber-100' : 'bg-blue-100'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-bold ${
                        isPremium ? 'text-amber-800' : 'text-blue-700'
                      }`}
                    >
                      {tier.badgeText}
                    </Text>
                  </View>
                </View>

                <Text className="text-sm font-black text-gray-900">
                  From GHS {startingPrice}
                </Text>
              </View>

              <View className="flex-row items-start gap-1.5 mt-1 pl-7">
                <Ionicons
                  name="swap-vertical-outline"
                  size={14}
                  color={isPremium ? '#B45309' : '#1D4ED8'}
                />
                <Text className="text-xs font-semibold text-gray-700 flex-1">
                  {tier.sortingSummary}
                </Text>
              </View>

              <View className="mt-2 pl-7 gap-1">
                {tier.perks.map((perk) => (
                  <View key={perk} className="flex-row items-center gap-1.5">
                    <Ionicons name="checkmark-circle" size={13} color="#16A34A" />
                    <Text className="text-xs text-gray-600 flex-1">{perk}</Text>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Duration Package Selector & Mandatory Payment Box */}
      {selectedPromo && (
        <View className="mt-4 pt-4 border-t border-gray-200">
          <Text className="text-xs font-bold text-gray-800 mb-2">
            Select Promo Package Duration
          </Text>

          <View className="flex-row items-center gap-2">
            {PROMO_DAY_OPTIONS.map((days) => {
              const activeDay = promoDays === days;
              const packagePrice = selectedPromo.pricesByDays[days];
              const daySlot =
                promoTier === 'regular' || promoTier === 'premium'
                  ? quota?.[promoTier]?.[days]
                  : undefined;
              const isDayFull = Boolean(daySlot?.isLimitReached);

              return (
                <TouchableOpacity
                  key={days}
                  onPress={() => onSelectDays(days)}
                  disabled={isLocked || isDayFull}
                  activeOpacity={0.8}
                  className={`flex-1 py-2.5 px-1 rounded-xl border items-center ${
                    activeDay && !isDayFull
                      ? 'bg-gray-900 border-gray-900'
                      : 'bg-white border-gray-200'
                  } ${(isLocked && !activeDay) || isDayFull ? 'opacity-50' : ''}`}
                >
                             <Text
                    className={`text-xs font-extrabold ${
                      activeDay && !isDayFull ? 'text-white' : 'text-gray-900'
                    }`}
                  >
                    {days} Days
                  </Text>
                  <Text
                    className={`text-[11px] font-semibold mt-0.5 ${
                      activeDay && !isDayFull ? 'text-gray-300' : 'text-gray-500'
                    }`}
                  >
                    GHS {packagePrice}
                  </Text>
                  {daySlot && (
                    <Text
                      className={`text-[10px] font-semibold mt-0.5 ${
                        isDayFull
                          ? 'text-red-600'
                          : activeDay
                          ? 'text-emerald-300'
                          : 'text-gray-400'
                      }`}
                    >
                      {daySlot.isUnlimited
                        ? 'Unlimited'
                        : isDayFull
                        ? 'Limit Full'
                        : `${daySlot.remaining}/${daySlot.limit} left`}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Package Fee & Mandatory Payment Gate */}
          <View className="mt-3 bg-white p-3.5 rounded-xl border border-gray-200 gap-3 md:flex-row md:items-center md:justify-between">
            <View className="flex-row items-center justify-between md:flex-1 md:pr-4">
              <View>
                <Text className="text-xs md:text-sm font-bold text-gray-800">
                  {selectedPromo.title} Package
                </Text>
                <Text className="text-[11px] text-gray-500">
                  {promoDays} days active placement
                </Text>
              </View>
              <Text className="text-base md:text-lg font-black text-gray-900">
                GHS {totalPromoCost}
              </Text>
            </View>

            {isPromoPaid ? (
              <View className="flex-row items-center justify-center bg-emerald-50 border border-emerald-200 py-2.5 px-4 rounded-xl gap-1.5">
                <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
                <Text className="text-xs font-bold text-emerald-700">
                  Payment Confirmed (GHS {totalPromoCost}) — Ready to Post
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={onPayPress}
                disabled={isLocked || isSelectedPaidSlotFull}
                activeOpacity={0.85}
                className={`flex-row items-center justify-center py-3 px-5 rounded-xl gap-2 ${
                  isSelectedPaidSlotFull ? 'bg-gray-400' : 'bg-green-600'
                } ${isProcessingPayment ? 'opacity-70' : ''}`}
              >
                {isProcessingPayment ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="card-outline" size={18} color="#FFFFFF" />
                    <Text className="text-xs font-extrabold text-white">
                      {isSelectedPaidSlotFull
                        ? 'Slot Limit Reached'
                        : `Pay GHS ${totalPromoCost} to Proceed`}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
};






// import React from 'react';
// import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import {
//   ListingPromoCategory,
//   PROMO_CONFIG_BY_TYPE,
//   PROMO_DAY_OPTIONS,
//   PromoDurationDays,
//   PromoTierKey,
// } from '../../constants/promo/promoConfig';

// interface ListingPromoSelectorProps {
//   listingType: ListingPromoCategory;
//   promoTier: PromoTierKey;
//   promoDays: PromoDurationDays;
//   isPromoPaid: boolean;
//   isProcessingPayment: boolean;
//   allowFreePost?: boolean;
//   onSelectTier: (tier: Exclude<PromoTierKey, 'none'>) => void;
//   onClearPromo: () => void;
//   onSelectDays: (days: PromoDurationDays) => void;
//   onPayPress: () => void;
// }

// export const ListingPromoSelector: React.FC<ListingPromoSelectorProps> = ({
//   listingType,
//   promoTier,
//   promoDays,
//   isPromoPaid,
//   isProcessingPayment,
//   allowFreePost = true,
//   onSelectTier,
//   onClearPromo,
//   onSelectDays,
//   onPayPress,
// }) => {
//   const { label, tiers } = PROMO_CONFIG_BY_TYPE[listingType];
//   const selectedPromo = tiers.find((tier) => tier.id === promoTier) || null;
//   const totalPromoCost = selectedPromo ? selectedPromo.pricesByDays[promoDays] : 0;
//   const isLocked = isProcessingPayment || isPromoPaid;

//   return (
//     <View className="mt-4 mb-6 bg-gray-50 border border-gray-200/80 rounded-2xl p-4 md:p-6">
//       <View className="flex-row items-center justify-between mb-1">
//         <Text className="text-base md:text-lg font-extrabold text-gray-900">
//           Promote Your {label}
//         </Text>
//         {allowFreePost && promoTier !== 'none' && !isPromoPaid && (
//           <TouchableOpacity
//             onPress={onClearPromo}
//             disabled={isLocked}
//             activeOpacity={0.7}
//           >
//             <Text className="text-xs font-semibold text-gray-500 underline">
//               No Promo (Free)
//             </Text>
//           </TouchableOpacity>
//         )}
//       </View>

//       <Text className="text-xs md:text-sm text-gray-500 mb-3">
//         {allowFreePost
//           ? `Post for free or boost how your ${label.toLowerCase()} is sorted on the platform (minimum 7 days).`
//           : `Select a promo package to publish your ${label.toLowerCase()} on the platform (minimum 7 days).`}
//       </Text>

//       {/* Free / No Payment Card */}
//       {allowFreePost && (
//         <TouchableOpacity
//           onPress={onClearPromo}
//           disabled={isLocked}
//           activeOpacity={0.85}
//           className={`mb-3 rounded-2xl p-4 border-2 ${
//             promoTier === 'none'
//               ? 'bg-emerald-50/70 border-emerald-600'
//               : 'bg-white border-gray-200'
//           } ${isLocked && promoTier !== 'none' ? 'opacity-50' : ''}`}
//         >
//           <View className="flex-row items-center justify-between">
//             <View className="flex-row items-center gap-2 flex-1 pr-2">
//               <Ionicons
//                 name={promoTier === 'none' ? 'radio-button-on' : 'radio-button-off'}
//                 size={20}
//                 color={promoTier === 'none' ? '#16A34A' : '#9CA3AF'}
//               />
//               <View className="flex-1">
//                 <Text className="text-sm font-extrabold text-gray-900">
//                   No Promo (Free Listing)
//                 </Text>
//                 <Text className="text-xs text-gray-500 mt-0.5">
//                   Post without paying using standard marketplace placement
//                 </Text>
//               </View>
//             </View>

//             <View className="bg-emerald-100 px-2.5 py-1 rounded-full">
//               <Text className="text-xs font-extrabold text-emerald-800">FREE</Text>
//             </View>
//           </View>
//         </TouchableOpacity>
//       )}

//       {/* Two Promo Tier Buttons (Stacked on Mobile, Side-by-Side on Laptop/Desktop) */}
//       <View className="flex-col md:flex-row gap-3">
//         {tiers.map((tier) => {
//           const isSelected = promoTier === tier.id;
//           const isPremium = tier.id === 'premium';
//           const startingPrice = tier.pricesByDays[7];

//           return (
//             <TouchableOpacity
//               key={tier.id}
//               onPress={() => onSelectTier(tier.id)}
//               disabled={isLocked}
//               activeOpacity={0.85}
//               className={`md:flex-1 rounded-2xl p-4 border-2 ${
//                 isSelected
//                   ? isPremium
//                     ? 'bg-amber-50/70 border-amber-500'
//                     : 'bg-blue-50/70 border-blue-600'
//                   : 'bg-white border-gray-200'
//               } ${isLocked && !isSelected ? 'opacity-50' : ''}`}
//             >
//               <View className="flex-row items-center justify-between mb-1.5">
//                 <View className="flex-row items-center gap-2 flex-1 pr-2 flex-wrap">
//                   <Ionicons
//                     name={isSelected ? 'radio-button-on' : 'radio-button-off'}
//                     size={20}
//                     color={
//                       isSelected
//                         ? isPremium
//                           ? '#D97706'
//                           : '#2563EB'
//                         : '#9CA3AF'
//                     }
//                   />
//                   <Text className="text-sm font-extrabold text-gray-900">
//                     {tier.title}
//                   </Text>
//                   <View
//                     className={`px-2 py-0.5 rounded-full ${
//                       isPremium ? 'bg-amber-100' : 'bg-blue-100'
//                     }`}
//                   >
//                     <Text
//                       className={`text-[10px] font-bold ${
//                         isPremium ? 'text-amber-800' : 'text-blue-700'
//                       }`}
//                     >
//                       {tier.badgeText}
//                     </Text>
//                   </View>
//                 </View>

//                 <Text className="text-sm font-black text-gray-900">
//                   From GHS {startingPrice}
//                 </Text>
//               </View>

//               <View className="flex-row items-start gap-1.5 mt-1 pl-7">
//                 <Ionicons
//                   name="swap-vertical-outline"
//                   size={14}
//                   color={isPremium ? '#B45309' : '#1D4ED8'}
//                 />
//                 <Text className="text-xs font-semibold text-gray-700 flex-1">
//                   {tier.sortingSummary}
//                 </Text>
//               </View>

//               <View className="mt-2 pl-7 gap-1">
//                 {tier.perks.map((perk) => (
//                   <View key={perk} className="flex-row items-center gap-1.5">
//                     <Ionicons name="checkmark-circle" size={13} color="#16A34A" />
//                     <Text className="text-xs text-gray-600 flex-1">{perk}</Text>
//                   </View>
//                 ))}
//               </View>
//             </TouchableOpacity>
//           );
//         })}
//       </View>

//       {/* Duration Package Selector & Mandatory Payment Box */}
//       {selectedPromo && (
//         <View className="mt-4 pt-4 border-t border-gray-200">
//           <Text className="text-xs font-bold text-gray-800 mb-2">
//             Select Promo Package Duration
//           </Text>

//           <View className="flex-row items-center gap-2">
//             {PROMO_DAY_OPTIONS.map((days) => {
//               const activeDay = promoDays === days;
//               const packagePrice = selectedPromo.pricesByDays[days];

//               return (
//                 <TouchableOpacity
//                   key={days}
//                   onPress={() => onSelectDays(days)}
//                   disabled={isLocked}
//                   activeOpacity={0.8}
//                   className={`flex-1 py-2.5 px-1 rounded-xl border items-center ${
//                     activeDay
//                       ? 'bg-gray-900 border-gray-900'
//                       : 'bg-white border-gray-200'
//                   } ${isLocked && !activeDay ? 'opacity-50' : ''}`}
//                 >
//                   <Text
//                     className={`text-xs font-extrabold ${
//                       activeDay ? 'text-white' : 'text-gray-900'
//                     }`}
//                   >
//                     {days} Days
//                   </Text>
//                   <Text
//                     className={`text-[11px] font-semibold mt-0.5 ${
//                       activeDay ? 'text-gray-300' : 'text-gray-500'
//                     }`}
//                   >
//                     GHS {packagePrice}
//                   </Text>
//                 </TouchableOpacity>
//               );
//             })}
//           </View>

//           {/* Package Fee & Mandatory Payment Gate */}
//           <View className="mt-3 bg-white p-3.5 rounded-xl border border-gray-200 gap-3 md:flex-row md:items-center md:justify-between">
//             <View className="flex-row items-center justify-between md:flex-1 md:pr-4">
//               <View>
//                 <Text className="text-xs md:text-sm font-bold text-gray-800">
//                   {selectedPromo.title} Package
//                 </Text>
//                 <Text className="text-[11px] text-gray-500">
//                   {promoDays} days active placement
//                 </Text>
//               </View>
//               <Text className="text-base md:text-lg font-black text-gray-900">
//                 GHS {totalPromoCost}
//               </Text>
//             </View>

//             {isPromoPaid ? (
//               <View className="flex-row items-center justify-center bg-emerald-50 border border-emerald-200 py-2.5 px-4 rounded-xl gap-1.5">
//                 <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
//                 <Text className="text-xs font-bold text-emerald-700">
//                   Payment Confirmed (GHS {totalPromoCost}) — Ready to Post
//                 </Text>
//               </View>
//             ) : (
//                            <TouchableOpacity
//                 onPress={onPayPress}
//                 disabled={isLocked}
//                 activeOpacity={0.85}
//                 className={`flex-row items-center justify-center bg-green-600 py-3 px-5 rounded-xl gap-2 ${
//                   isProcessingPayment ? 'opacity-70' : ''
//                 }`}
//               >
//                 {isProcessingPayment ? (
//                   <ActivityIndicator size="small" color="#FFFFFF" />
//                 ) : (
//                   <>
//                     <Ionicons name="card-outline" size={18} color="#FFFFFF" />
//                     <Text className="text-xs font-extrabold text-white">
//                       Pay GHS {totalPromoCost} to Proceed
//                     </Text>
//                   </>
//                 )}
//               </TouchableOpacity>
//             )}
//           </View>
//         </View>
//       )}
//     </View>
//   );
// };






// // import React from 'react';
// // import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
// // import { Ionicons } from '@expo/vector-icons';
// // import {
// //   ListingPromoCategory,
// //   PROMO_CONFIG_BY_TYPE,
// //   PROMO_DAY_OPTIONS,
// //   PromoDurationDays,
// //   PromoTierKey,
// // } from '../../constants/promo/promoConfig';

// // interface ListingPromoSelectorProps {
// //   listingType: ListingPromoCategory;
// //   promoTier: PromoTierKey;
// //   promoDays: PromoDurationDays;
// //   isPromoPaid: boolean;
// //   isProcessingPayment: boolean;
// //   allowFreePost?: boolean;
// //   onSelectTier: (tier: Exclude<PromoTierKey, 'none'>) => void;
// //   onClearPromo: () => void;
// //   onSelectDays: (days: PromoDurationDays) => void;
// //   onPayPress: () => void;
// // }

// // export const ListingPromoSelector: React.FC<ListingPromoSelectorProps> = ({
// //   listingType,
// //   promoTier,
// //   promoDays,
// //   isPromoPaid,
// //   isProcessingPayment,
// //   allowFreePost = true,
// //   onSelectTier,
// //   onClearPromo,
// //   onSelectDays,
// //   onPayPress,
// // }) => {
// //   const { label, tiers } = PROMO_CONFIG_BY_TYPE[listingType];
// //   const selectedPromo = tiers.find((tier) => tier.id === promoTier) || null;
// //   const totalPromoCost = selectedPromo ? selectedPromo.pricesByDays[promoDays] : 0;

// //   return (
// //     <View className="mt-4 mb-6 bg-gray-50 border border-gray-200/80 rounded-2xl p-4">
// //       <View className="flex-row items-center justify-between mb-1">
// //         <Text className="text-base font-extrabold text-gray-900">
// //           Promote Your {label}
// //         </Text>
// //         {allowFreePost && promoTier !== 'none' && (
// //           <TouchableOpacity onPress={onClearPromo} activeOpacity={0.7}>
// //             <Text className="text-xs font-semibold text-gray-500 underline">
// //               No Promo (Free)
// //             </Text>
// //           </TouchableOpacity>
// //         )}
// //       </View>

// //       <Text className="text-xs text-gray-500 mb-3">
// //         {allowFreePost
// //           ? `Post for free or boost how your ${label.toLowerCase()} is sorted on the platform (minimum 7 days).`
// //           : `Select a promo package to publish your ${label.toLowerCase()} on the platform (minimum 7 days).`}
// //       </Text>

// //       {/* Free / No Payment Card (Shown for Jobs, Services, Seek Job, and regular Products) */}
// //       {allowFreePost && (
// //         <TouchableOpacity
// //           onPress={onClearPromo}
// //           activeOpacity={0.85}
// //           className={`mb-3 rounded-2xl p-4 border-2 ${
// //             promoTier === 'none'
// //               ? 'bg-emerald-50/70 border-emerald-600'
// //               : 'bg-white border-gray-200'
// //           }`}
// //         >
// //           <View className="flex-row items-center justify-between">
// //             <View className="flex-row items-center gap-2 flex-1 pr-2">
// //               <Ionicons
// //                 name={promoTier === 'none' ? 'radio-button-on' : 'radio-button-off'}
// //                 size={20}
// //                 color={promoTier === 'none' ? '#16A34A' : '#9CA3AF'}
// //               />
// //               <View className="flex-1">
// //                 <Text className="text-sm font-extrabold text-gray-900">
// //                   No Promo (Free Listing)
// //                 </Text>
// //                 <Text className="text-xs text-gray-500 mt-0.5">
// //                   Post without paying using standard marketplace placement
// //                 </Text>
// //               </View>
// //             </View>

// //             <View className="bg-emerald-100 px-2.5 py-1 rounded-full">
// //               <Text className="text-xs font-extrabold text-emerald-800">FREE</Text>
// //             </View>
// //           </View>
// //         </TouchableOpacity>
// //       )}

// //       {/* Two Promo Tier Buttons */}
// //       <View className="gap-3">
// //         {tiers.map((tier) => {
// //           const isSelected = promoTier === tier.id;
// //           const isPremium = tier.id === 'premium';
// //           const startingPrice = tier.pricesByDays[7];

// //           return (
// //             <TouchableOpacity
// //               key={tier.id}
// //               onPress={() => onSelectTier(tier.id)}
// //               activeOpacity={0.85}
// //               className={`rounded-2xl p-4 border-2 ${
// //                 isSelected
// //                   ? isPremium
// //                     ? 'bg-amber-50/70 border-amber-500'
// //                     : 'bg-blue-50/70 border-blue-600'
// //                   : 'bg-white border-gray-200'
// //               }`}
// //             >
// //               <View className="flex-row items-center justify-between mb-1.5">
// //                 <View className="flex-row items-center gap-2 flex-1 pr-2">
// //                   <Ionicons
// //                     name={isSelected ? 'radio-button-on' : 'radio-button-off'}
// //                     size={20}
// //                     color={
// //                       isSelected
// //                         ? isPremium
// //                           ? '#D97706'
// //                           : '#2563EB'
// //                         : '#9CA3AF'
// //                     }
// //                   />
// //                   <Text className="text-sm font-extrabold text-gray-900">
// //                     {tier.title}
// //                   </Text>
// //                   <View
// //                     className={`px-2 py-0.5 rounded-full ${
// //                       isPremium ? 'bg-amber-100' : 'bg-blue-100'
// //                     }`}
// //                   >
// //                     <Text
// //                       className={`text-[10px] font-bold ${
// //                         isPremium ? 'text-amber-800' : 'text-blue-700'
// //                       }`}
// //                     >
// //                       {tier.badgeText}
// //                     </Text>
// //                   </View>
// //                 </View>

// //                 <Text className="text-sm font-black text-gray-900">
// //                   From GHS {startingPrice}
// //                 </Text>
// //               </View>

// //               <View className="flex-row items-start gap-1.5 mt-1 pl-7">
// //                 <Ionicons
// //                   name="swap-vertical-outline"
// //                   size={14}
// //                   color={isPremium ? '#B45309' : '#1D4ED8'}
// //                 />
// //                 <Text className="text-xs font-semibold text-gray-700 flex-1">
// //                   {tier.sortingSummary}
// //                 </Text>
// //               </View>

// //               <View className="mt-2 pl-7 gap-1">
// //                 {tier.perks.map((perk) => (
// //                   <View key={perk} className="flex-row items-center gap-1.5">
// //                     <Ionicons name="checkmark-circle" size={13} color="#16A34A" />
// //                     <Text className="text-xs text-gray-600">{perk}</Text>
// //                   </View>
// //                 ))}
// //               </View>
// //             </TouchableOpacity>
// //           );
// //         })}
// //       </View>

// //       {/* Duration Package Selector & Mandatory Payment Box */}
// //       {selectedPromo && (
// //         <View className="mt-4 pt-4 border-t border-gray-200">
// //           <Text className="text-xs font-bold text-gray-800 mb-2">
// //             Select Promo Package Duration
// //           </Text>

// //           <View className="flex-row items-center gap-2">
// //             {PROMO_DAY_OPTIONS.map((days) => {
// //               const activeDay = promoDays === days;
// //               const packagePrice = selectedPromo.pricesByDays[days];

// //               return (
// //                 <TouchableOpacity
// //                   key={days}
// //                   onPress={() => onSelectDays(days)}
// //                   activeOpacity={0.8}
// //                   className={`flex-1 py-2.5 px-1 rounded-xl border items-center ${
// //                     activeDay
// //                       ? 'bg-gray-900 border-gray-900'
// //                       : 'bg-white border-gray-200'
// //                   }`}
// //                 >
// //                   <Text
// //                     className={`text-xs font-extrabold ${
// //                       activeDay ? 'text-white' : 'text-gray-900'
// //                     }`}
// //                   >
// //                     {days} Days
// //                   </Text>
// //                   <Text
// //                     className={`text-[11px] font-semibold mt-0.5 ${
// //                       activeDay ? 'text-gray-300' : 'text-gray-500'
// //                     }`}
// //                   >
// //                     GHS {packagePrice}
// //                   </Text>
// //                 </TouchableOpacity>
// //               );
// //             })}
// //           </View>

// //           {/* Package Fee & Mandatory Payment Gate */}
// //           <View className="mt-3 bg-white p-3.5 rounded-xl border border-gray-200 gap-3">
// //             <View className="flex-row items-center justify-between">
// //               <View>
// //                 <Text className="text-xs font-bold text-gray-800">
// //                   {selectedPromo.title} Package
// //                 </Text>
// //                 <Text className="text-[11px] text-gray-500">
// //                   {promoDays} days active placement
// //                 </Text>
// //               </View>
// //               <Text className="text-base font-black text-gray-900">
// //                 GHS {totalPromoCost}
// //               </Text>
// //             </View>

// //             {isPromoPaid ? (
// //               <View className="flex-row items-center justify-center bg-emerald-50 border border-emerald-200 py-2.5 rounded-xl gap-1.5">
// //                 <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
// //                 <Text className="text-xs font-bold text-emerald-700">
// //                   Payment Confirmed (GHS {totalPromoCost}) — Ready to Post
// //                 </Text>
// //               </View>
// //             ) : (
// //               <TouchableOpacity
// //                 onPress={onPayPress}
// //                 disabled={isProcessingPayment || isPromoPaid}
// //                 activeOpacity={0.85}
// //                 className="flex-row items-center justify-center bg-green-600 py-3 rounded-xl gap-2"
// //               >
// //                 {isProcessingPayment ? (
// //                   <ActivityIndicator size="small" color="#FFFFFF" />
// //                 ) : (
// //                   <>
// //                     <Ionicons name="card-outline" size={18} color="#FFFFFF" />
// //                     <Text className="text-xs font-extrabold text-white">
// //                       Pay GHS {totalPromoCost} to Proceed
// //                     </Text>
// //                   </>
// //                 )}
// //               </TouchableOpacity>
// //             )}
// //           </View>
// //         </View>
// //       )}
// //     </View>
// //   );
// // };
