import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Linking,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ListingModerationType,
  ModerationStatus,
  ModeratableListing,
  Product,
  ServiceProvider,
  Job,
  JobSeekerProfile,
  User,
} from '../../types';
import ListingModerationActions from './LintingModerationActions';
import {
  getProductCardMeta,
  ProductCardSpecsStrip,
} from '../product/ProductCardSpecsStrip';
import { ProductSpecificationsCard } from '../product/ProductSpecificationsCard';
import { formatProductPrice } from '../ProductCard';

interface AdminListingReviewCardProps {
  item: ModeratableListing;
  listingType: ListingModerationType;
  onApprove: (listingId: string) => void;
  onReject: (listingId: string, reason: string) => void;
  isReviewing: boolean;
  reviewingAction?: 'approved' | 'rejected' | null;
}

const STATUS_BADGES: Record<
  ModerationStatus,
  { bg: string; text: string; label: string }
> = {
  pending: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Pending Review' },
  approved: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Approved' },
  rejected: { bg: 'bg-red-50', text: 'text-red-700', label: 'Rejected' },
};

const TYPE_LABELS: Record<ListingModerationType, string> = {
  product: 'Product',
  provider: 'Service Provider',
  job: 'Job Listing',
  seek_job: 'Job Seeker',
};

export default function AdminListingReviewCard({
  item,
  listingType,
  onApprove,
  onReject,
  isReviewing,
  reviewingAction,
}: AdminListingReviewCardProps) {
  const status: ModerationStatus = item.moderationStatus || 'pending';
  const badge = STATUS_BADGES[status];

  const rawOwner =
    (item as Product).seller ||
    (item as ServiceProvider | JobSeekerProfile).user ||
    (item as Job).employer;

  const owner: Partial<User> | null =
    rawOwner && typeof rawOwner === 'object' ? rawOwner : null;

  const ownerName = owner
    ? `${owner.firstName || ''} ${owner.lastName || ''}`.trim() || 'Marketplace User'
    : 'Marketplace User';

  let title = 'Untitled Listing';
  let subtitle = '';
  let description = '';
  let galleryImages: string[] = [];
  let priceOrRate = '';
  let resumeUrl = '';
  let skills: string[] = [];

  if (listingType === 'product') {
    const product = item as Product;
    const conditionList =
      Array.isArray(product.conditions) && product.conditions.length > 0
        ? product.conditions
        : product.condition
        ? [product.condition]
        : [];
    title = product.name;
    subtitle = [product.productType, conditionList.join(', ')].filter(Boolean).join(' • ');
    description = product.description;
    galleryImages = product.images || [];
    priceOrRate = formatProductPrice(product);
  } else if (listingType === 'provider') {
    const provider = item as ServiceProvider;
    title = provider.businessName;
    subtitle = provider.serviceType;
    description = provider.description;
    galleryImages = provider.portfolioImages || [];
    if (provider.pricing) {
      priceOrRate = `${provider.pricing.currency || 'GHS'} ${Number(
        provider.pricing.rate || 0
      ).toLocaleString()} (${provider.pricing.basis})`;
    }
  } else if (listingType === 'job') {
    const job = item as Job;
    title = job.title;
    subtitle = `${job.companyName} • ${job.jobType} (${job.workMode})`;
    description = job.description;
    galleryImages = job.jobImage ? [job.jobImage] : [];
    if (job.salary && (job.salary.min || job.salary.max)) {
      const currency = job.salary.currency || 'GHS';
      const minStr = job.salary.min ? Number(job.salary.min).toLocaleString() : '0';
      priceOrRate = job.salary.max
        ? `${currency} ${minStr} - ${Number(job.salary.max).toLocaleString()}`
        : `${currency} ${minStr}+`;
    }
  } else if (listingType === 'seek_job') {
    const seeker = item as JobSeekerProfile;
    title = seeker.professionalHeadline || ownerName;
    subtitle = `${seeker.seekJobType} • ${seeker.workMode}`;
    description = seeker.bio || '';
    galleryImages = seeker.profilePicture ? [seeker.profilePicture] : [];
    resumeUrl = seeker.resumeUrl || '';
    skills = seeker.skills || [];
    if (seeker.expectedSalary?.min) {
      priceOrRate = `Expected: ${seeker.expectedSalary.currency || 'GHS'} ${Number(
        seeker.expectedSalary.min
      ).toLocaleString()}+`;
    }
  }

  const formattedDate = new Date(item.createdAt).toLocaleDateString('en-GH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <View className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
      {/* Top Row: Listing Type + Category & Moderation Status Badge */}
      <View className="flex-row items-center justify-between mb-2.5">
        <View className="flex-row items-center gap-1.5 flex-1 mr-2">
          <View className="bg-blue-50 px-2.5 py-1 rounded-full">
            <Text className="text-[11px] font-bold text-blue-700">
              {TYPE_LABELS[listingType]}
            </Text>
          </View>
          {!!item.category && (
            <View className="bg-gray-100 px-2.5 py-1 rounded-full">
              <Text className="text-[11px] font-medium text-gray-700 capitalize" numberOfLines={1}>
                {item.category}
              </Text>
            </View>
          )}
        </View>

        <View className={`px-2.5 py-1 rounded-full ${badge.bg}`}>
          <Text className={`text-[11px] font-bold ${badge.text}`}>{badge.label}</Text>
        </View>
      </View>

      {/* Main Content Header */}
      <View className="flex-row gap-3">
        {galleryImages.length > 0 ? (
          <Image
            source={{ uri: galleryImages[0] }}
            className="w-20 h-20 rounded-xl bg-gray-100"
            resizeMode="cover"
          />
        ) : (
          <View className="w-20 h-20 rounded-xl bg-gray-100 items-center justify-center">
            <Ionicons
              name={listingType === 'seek_job' ? 'person-outline' : 'image-outline'}
              size={24}
              color="#9CA3AF"
            />
          </View>
        )}

        <View className="flex-1">
          <Text className="text-base font-bold text-gray-900" numberOfLines={2}>
            {title}
          </Text>

          {!!subtitle && (
            <Text className="text-xs font-medium text-gray-600 mt-0.5 capitalize" numberOfLines={1}>
              {subtitle}
            </Text>
          )}

          {!!priceOrRate && (
            <Text className="text-sm font-bold text-emerald-700 mt-1">{priceOrRate}</Text>
          )}

          <View className="flex-row items-center mt-1">
            <Ionicons name="location-outline" size={13} color="#6B7280" />
            <Text className="text-xs text-gray-500 ml-1" numberOfLines={1}>
              {[item.location, item.district, item.region].filter(Boolean).join(', ')}
            </Text>
          </View>
        </View>
      </View>

      {/* Additional Images Strip */}
      {galleryImages.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-3"
          contentContainerStyle={{ gap: 8 }}
        >
          {galleryImages.slice(1).map((uri, idx) => (
            <Image
              key={`${item._id}-img-${idx}`}
              source={{ uri }}
              className="w-14 h-14 rounded-lg bg-gray-100"
              resizeMode="cover"
            />
          ))}
        </ScrollView>
      )}

      {/* Description / Bio */}
      {!!description && (
        <Text className="text-sm text-gray-700 leading-5 bg-gray-50 p-3 rounded-xl mt-3">
          {description}
        </Text>
      )}

      {/* Dynamic Product Specifications (for all 28 Product Subschemas) */}
      {listingType === 'product' && (
        <View className="mt-2.5">
          <ProductSpecificationsCard product={item as Product} />
        </View>
      )}

      {/* Promo & Bulk / Wholesale Summary for Admin Review */}
      {listingType === 'product' && (() => {
        const product = item as Product;
        const hasPromo = product.promoTier && product.promoTier !== 'none';
        const hasBulk = Boolean(
          product.allowsBulk && Array.isArray(product.bulkOptions) && product.bulkOptions.length > 0
        );

        if (!hasPromo && !hasBulk) return null;

        return (
          <View className="mt-2.5 gap-2">
            {hasPromo && (
              <View className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Ionicons name="rocket-outline" size={16} color="#1D4ED8" />
                  <View>
                    <Text className="text-xs font-extrabold text-blue-900 capitalize">
                      {product.promoTier} Promo ({product.promoDays || 0} Days)
                    </Text>
                    {!!product.promoPaymentReference && (
                      <Text className="text-[11px] text-blue-700 mt-0.5">
                        Ref: {product.promoPaymentReference}
                      </Text>
                    )}
                  </View>
                </View>
                <View className="bg-blue-100 px-2 py-0.5 rounded-full">
                  <Text className="text-[10px] font-bold text-blue-800">PAID</Text>
                </View>
              </View>
            )}

            {hasBulk && (
              <View className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                <View className="flex-row items-center gap-1.5 mb-1.5">
                  <Ionicons name="layers-outline" size={15} color="#059669" />
                  <Text className="text-xs font-extrabold text-emerald-900">
                    Bulk / Wholesale Bundles ({product.bulkOptions!.length})
                  </Text>
                </View>
                <View className="flex-row flex-wrap gap-1.5">
                  {product.bulkOptions!.map((bundle, idx) => (
                    <View
                      key={idx}
                      className="bg-white border border-emerald-200 px-2.5 py-1 rounded-lg"
                    >
                      <Text className="text-[11px] font-bold text-gray-800">
                        {bundle.quantity} pcs — GHS {Number(bundle.price).toLocaleString()}
                        {bundle.label ? ` (${bundle.label})` : ''}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        );
      })()}

      {/* Job Seeker Skills & Resume Link */}
      {listingType === 'seek_job' && (
        <View className="mt-3 gap-2">
          {skills.length > 0 && (
            <View className="flex-row flex-wrap gap-1.5">
              {skills.map((skill, idx) => (
                <View
                  key={idx}
                  className="bg-gray-100 px-2.5 py-1 rounded-full"
                >
                  <Text className="text-[11px] font-medium text-gray-700">
                    {skill}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {!!resumeUrl && (
            <TouchableOpacity
              onPress={() => Linking.openURL(resumeUrl)}
              className="flex-row items-center gap-1.5 bg-blue-50 self-start px-3 py-1.5 rounded-lg border border-blue-200"
            >
              <Ionicons name="document-text-outline" size={14} color="#2563EB" />
              <Text className="text-xs font-bold text-blue-700">
                View Uploaded CV / Resume
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Rejection Reason Banner (if previously rejected) */}
      {status === 'rejected' && !!item.rejectionReason && (
        <View className="mt-3 bg-red-50 border border-red-200 rounded-xl p-3">
          <Text className="text-xs font-extrabold text-red-800 mb-0.5">
            Rejection Reason:
          </Text>
          <Text className="text-xs text-red-700">{item.rejectionReason}</Text>
        </View>
      )}

      {/* Owner & Date Footer */}
      <View className="flex-row items-center justify-between mt-3 pt-2.5 border-t border-gray-100">
        <View className="flex-row items-center flex-1 pr-2">
          <Ionicons name="person-circle-outline" size={15} color="#6B7280" />
          <Text className="text-xs text-gray-600 ml-1" numberOfLines={1}>
            {ownerName}
            {owner?.email ? ` (${owner.email})` : ''}
          </Text>
        </View>
        <Text className="text-[11px] text-gray-400">{formattedDate}</Text>
      </View>

      {/* Approve / Reject Action Buttons */}
      <ListingModerationActions
        listingId={item._id}
        status={status}
        onApprove={onApprove}
        onReject={onReject}
        isReviewing={isReviewing}
        reviewingAction={reviewingAction}
      />
    </View>
  );
}



// import React from 'react';
// import { formatProductPrice } from '../ProductCard';
// import {
//   View,
//   Text,
//   Image,
//   TouchableOpacity,
//   Linking,
//   ScrollView,
// } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import {
//   ListingModerationType,
//   ModerationStatus,
//   ModeratableListing,
//   Product,
//   ServiceProvider,
//   Job,
//   JobSeekerProfile,
//   User,
// } from '../../types';
// import ListingModerationActions from './LintingModerationActions';
// import {
//   getProductCardMeta,
//   ProductCardSpecsStrip,
// } from '../product/ProductCardSpecsStrip';
// import { ProductSpecificationsCard } from '../product/ProductSpecificationsCard';




// interface AdminListingReviewCardProps {
//   item: ModeratableListing;
//   listingType: ListingModerationType;
//   onApprove: (listingId: string) => void;
//   onReject: (listingId: string, reason: string) => void;
//   isReviewing: boolean;
//   reviewingAction?: 'approved' | 'rejected' | null;
// }

// const STATUS_BADGES: Record<
//   ModerationStatus,
//   { bg: string; text: string; label: string }
// > = {
//   pending: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Pending Review' },
//   approved: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Approved' },
//   rejected: { bg: 'bg-red-50', text: 'text-red-700', label: 'Rejected' },
// };

// const TYPE_LABELS: Record<ListingModerationType, string> = {
//   product: 'Product',
//   provider: 'Service Provider',
//   job: 'Job Listing',
//   seek_job: 'Job Seeker',
// };

// export default function AdminListingReviewCard({
//   item,
//   listingType,
//   onApprove,
//   onReject,
//   isReviewing,
//   reviewingAction,
// }: AdminListingReviewCardProps) {
//   const status: ModerationStatus = item.moderationStatus || 'pending';
//   const badge = STATUS_BADGES[status];

//   const rawOwner =
//     (item as Product).seller ||
//     (item as ServiceProvider | JobSeekerProfile).user ||
//     (item as Job).employer;

//   const owner: Partial<User> | null =
//     rawOwner && typeof rawOwner === 'object' ? rawOwner : null;

//   const ownerName = owner
//     ? `${owner.firstName || ''} ${owner.lastName || ''}`.trim() || 'Marketplace User'
//     : 'Marketplace User';

//   let title = 'Untitled Listing';
//   let subtitle = '';
//   let description = '';
//   let galleryImages: string[] = [];
//   let priceOrRate = '';
//   let resumeUrl = '';
//   let skills: string[] = [];
//   let carDetails: Product['carDetails'];


//   if (listingType === 'product') {
//     const product = item as Product;
//     title = product.name;
//     subtitle = [product.productType, product.condition].filter(Boolean).join(' • ');
//     description = product.description;
//     galleryImages = product.images || [];
//     priceOrRate = `GHS ${Number(product.price || 0).toLocaleString()}`;
//     carDetails = product.carDetails;
//   }


//   if (listingType === 'product') {
//     const product = item as Product;
//     title = product.name;
//     subtitle = [product.productType, product.condition].filter(Boolean).join(' • ');
//     description = product.description;
//     galleryImages = product.images || [];
//     priceOrRate = `GHS ${Number(product.price || 0).toLocaleString()}`;
//   } else if (listingType === 'provider') {
//     const provider = item as ServiceProvider;
//     title = provider.businessName;
//     subtitle = provider.serviceType;
//     description = provider.description;
//     galleryImages = provider.portfolioImages || [];
//     if (provider.pricing) {
//       priceOrRate = `${provider.pricing.currency || 'GHS'} ${Number(
//         provider.pricing.rate || 0
//       ).toLocaleString()} (${provider.pricing.basis})`;
//     }
//   } else if (listingType === 'job') {
//     const job = item as Job;
//     title = job.title;
//     subtitle = `${job.companyName} • ${job.jobType} (${job.workMode})`;
//     description = job.description;
//     galleryImages = job.jobImage ? [job.jobImage] : [];
//     if (job.salary && (job.salary.min || job.salary.max)) {
//       const currency = job.salary.currency || 'GHS';
//       const minStr = job.salary.min ? Number(job.salary.min).toLocaleString() : '0';
//       priceOrRate = job.salary.max
//         ? `${currency} ${minStr} - ${Number(job.salary.max).toLocaleString()}`
//         : `${currency} ${minStr}+`;
//     }
//   } else if (listingType === 'seek_job') {
//     const seeker = item as JobSeekerProfile;
//     title = seeker.professionalHeadline || ownerName;
//     subtitle = `${seeker.seekJobType} • ${seeker.workMode}`;
//     description = seeker.bio || '';
//     galleryImages = seeker.profilePicture ? [seeker.profilePicture] : [];
//     resumeUrl = seeker.resumeUrl || '';
//     skills = seeker.skills || [];
//     if (seeker.expectedSalary?.min) {
//       priceOrRate = `Expected: ${seeker.expectedSalary.currency || 'GHS'} ${Number(
//         seeker.expectedSalary.min
//       ).toLocaleString()}+`;
//     }
//   }

//   const formattedDate = new Date(item.createdAt).toLocaleDateString('en-GH', {
//     day: 'numeric',
//     month: 'short',
//     year: 'numeric',
//   });

//   return (
//     <View className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
//       {/* Top Row: Listing Type + Category & Moderation Status Badge */}
//       <View className="flex-row items-center justify-between mb-2.5">
//         <View className="flex-row items-center gap-1.5 flex-1 mr-2">
//           <View className="bg-blue-50 px-2.5 py-1 rounded-full">
//             <Text className="text-[11px] font-bold text-blue-700">
//               {TYPE_LABELS[listingType]}
//             </Text>
//           </View>
//           {!!item.category && (
//             <View className="bg-gray-100 px-2.5 py-1 rounded-full">
//               <Text className="text-[11px] font-medium text-gray-700 capitalize" numberOfLines={1}>
//                 {item.category}
//               </Text>
//             </View>
//           )}
//         </View>

//         <View className={`px-2.5 py-1 rounded-full ${badge.bg}`}>
//           <Text className={`text-[11px] font-bold ${badge.text}`}>{badge.label}</Text>
//         </View>
//       </View>

//       {/* Main Content Header */}
//       <View className="flex-row gap-3">
//         {galleryImages.length > 0 ? (
//           <Image
//             source={{ uri: galleryImages[0] }}
//             className="w-20 h-20 rounded-xl bg-gray-100"
//             resizeMode="cover"
//           />
//         ) : (
//           <View className="w-20 h-20 rounded-xl bg-gray-100 items-center justify-center">
//             <Ionicons
//               name={listingType === 'seek_job' ? 'person-outline' : 'image-outline'}
//               size={24}
//               color="#9CA3AF"
//             />
//           </View>
//         )}

//         <View className="flex-1">
//           <Text className="text-base font-bold text-gray-900" numberOfLines={2}>
//             {title}
//           </Text>

//           {!!subtitle && (
//             <Text className="text-xs font-medium text-gray-600 mt-0.5 capitalize" numberOfLines={1}>
//               {subtitle}
//             </Text>
//           )}

//           {!!priceOrRate && (
//             <Text className="text-sm font-bold text-emerald-700 mt-1">{priceOrRate}</Text>
//           )}

//           <View className="flex-row items-center mt-1">
//             <Ionicons name="location-outline" size={13} color="#6B7280" />
//             <Text className="text-xs text-gray-500 ml-1" numberOfLines={1}>
//               {[item.location, item.district, item.region].filter(Boolean).join(', ')}
//             </Text>
//           </View>
//         </View>
//       </View>

//       {/* Additional Images Strip */}
//       {galleryImages.length > 1 && (
//         <ScrollView
//           horizontal
//           showsHorizontalScrollIndicator={false}
//           className="mt-3"
//           contentContainerStyle={{ gap: 8 }}
//         >
//           {galleryImages.slice(1).map((uri, idx) => (
//             <Image
//               key={`${item._id}-img-${idx}`}
//               source={{ uri }}
//               className="w-14 h-14 rounded-lg bg-gray-100"
//               resizeMode="cover"
//             />
//           ))}
//         </ScrollView>
//       )}

//       {/* Description / Bio */}
//       {!!description && (
//         <Text className="text-sm text-gray-700 leading-5 bg-gray-50 p-3 rounded-xl mt-3">
//           {description}
//         </Text>
//       )}

//       {/* Dynamic Product Specifications (for all 28 Product Subschemas) */}
//       {listingType === 'product' && (
//         <View className="mt-2.5">
//           <ProductSpecificationsCard product={item as Product} />
//         </View>
//       )}



//       {/* Skills Pills (for Job Seekers) */}
//       {skills.length > 0 && (
//         <View className="flex-row flex-wrap gap-1.5 mt-2.5">
//           {skills.slice(0, 6).map((skill, idx) => (
//             <View key={`${item._id}-skill-${idx}`} className="bg-indigo-50 px-2.5 py-1 rounded-md">
//               <Text className="text-[11px] font-medium text-indigo-700">{skill}</Text>
//             </View>
//           ))}
//         </View>
//       )}

//       {/* Resume Link (for Job Seekers) */}
//       {!!resumeUrl && (
//         <TouchableOpacity
//           activeOpacity={0.75}
//           onPress={() => Linking.openURL(resumeUrl)}
//           className="flex-row items-center bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 mt-2.5"
//         >
//           <Ionicons name="document-text-outline" size={16} color="#2563EB" />
//           <Text className="text-xs font-semibold text-blue-700 ml-1.5">
//             Inspect Uploaded CV / Resume
//           </Text>
//         </TouchableOpacity>
//       )}

//       {/* Rejection Reason Banner */}
//       {status === 'rejected' && !!item.rejectionReason && (
//         <View className="bg-red-50 border border-red-100 rounded-xl p-2.5 mt-3">
//           <Text className="text-xs font-semibold text-red-700">
//             Rejection Reason: {item.rejectionReason}
//           </Text>
//         </View>
//       )}

//       {/* Poster Metadata */}
//       <View className="flex-row items-center justify-between border-t border-gray-100 pt-2.5 mt-3">
//         <View className="flex-row items-center flex-1 mr-2">
//           <Ionicons name="person-circle-outline" size={18} color="#6B7280" />
//           <Text className="text-xs font-semibold text-gray-800 ml-1.5" numberOfLines={1}>
//             {ownerName}
//           </Text>
//           {!!item.phoneNumber && (
//             <Text className="text-xs text-gray-400 ml-1.5">• {item.phoneNumber}</Text>
//           )}
//         </View>
//         <Text className="text-[11px] text-gray-400">{formattedDate}</Text>
//       </View>

//       {/* Moderation Action Buttons & Rejection Modal */}
//       <ListingModerationActions
//         listingId={item._id}
//         status={status}
//         onApprove={onApprove}
//         onReject={onReject}
//         isReviewing={isReviewing}
//         reviewingAction={reviewingAction}
//       />
//     </View>
//   );
// }
