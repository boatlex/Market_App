import React from 'react';
import { View, Text, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Product } from '../types';
import { useRouter } from 'expo-router';
import useWishList from '../hooks/useWishlist';
import { getProductCardMeta, ProductCardSpecsStrip } from './product/ProductCardSpecsStrip';
import { PromoBadge, isPromoCurrentlyActive } from './promo/PromoBadge';

interface ProductCardProps {
  item: Product;
  onPress?: () => void;
  onFavoriteToggle?: (productId: string, isFav: boolean) => void;
  cardWidth?: number;
}

export const formatProductPrice = (item: Partial<Product>): string => {
  if (item.priceType === 'contact') {
    return 'Contact for Price';
  }
  if (
    item.priceType === 'range' &&
    item.maxPrice !== undefined &&
    item.maxPrice !== null &&
    Number(item.maxPrice) > 0
  ) {
    return `GHS ${Number(item.price ?? 0).toLocaleString()} - ${Number(
      item.maxPrice
    ).toLocaleString()}`;
  }
  return `GHS ${Number(item.price ?? 0).toLocaleString()}`;
};

export const ProductCard = ({ item, onPress, onFavoriteToggle, cardWidth }: ProductCardProps) => {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const { toggleWishList, isInWishList } = useWishList();

  // Responsive column count & image height
  const numColumns = screenWidth >= 1280 ? 5 : screenWidth >= 1024 ? 4 : screenWidth >= 768 ? 3 : 2;
  const horizontalPadding = 32; // 16px left + 16px right
  const totalGap = (numColumns - 1) * 12;
  const computedWidth = cardWidth ?? (screenWidth - horizontalPadding - totalGap) / numColumns;
  const imageHeight = screenWidth >= 768 ? 200 : 150;

  const isFavorite = isInWishList(item._id);
  const displayImage = item.images && item.images.length > 0 ? item.images[0] : null;
  const { imageBadge, specs } = getProductCardMeta(item);

  const hasActivePromo = isPromoCurrentlyActive(item.promoTier, item.promoExpiresAt);
  const isPremium = hasActivePromo && item.promoTier === 'premium';
  const hasBulk = Boolean(
    item.allowsBulk && Array.isArray(item.bulkOptions) && item.bulkOptions.length > 0
  );

  const conditionList =
    Array.isArray(item.conditions) && item.conditions.length > 0
      ? item.conditions
      : item.condition
      ? [item.condition]
      : [];

  const conditionBadgeLabel =
    conditionList.length > 1
      ? `${conditionList[0]} +${conditionList.length - 1}`
      : conditionList[0] || '';

  const formattedPrice = formatProductPrice(item);

  const handleFavoritePress = () => {
    if (!item._id) return;
    const nextState = !isFavorite;
    toggleWishList(item._id);
    if (onFavoriteToggle) {
      onFavoriteToggle(item._id, nextState);
    }
    if (nextState) {
      router.push('/(tabs)/saved');
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      className={`bg-white rounded-2xl overflow-hidden mb-3 shadow-sm relative border ${
        isPremium
          ? 'border-amber-400'
          : hasActivePromo
          ? 'border-blue-300'
          : 'border-gray-100'
      }`}
      style={{ width: computedWidth }}
    >
      {/* IMAGE TRACK CONTAINER */}
      <View className="relative bg-gray-100" style={{ height: imageHeight }}>
        {displayImage ? (
          <Image
            source={{ uri: displayImage }}
            style={{ width: '100%', height: imageHeight }}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View className="flex-1 items-center justify-center bg-gray-200">
            <Ionicons name="image-outline" size={32} color="#888" />
          </View>
        )}

        {/* TOP-LEFT STACK: PROMO BADGE, CONDITION BADGE & BULK BADGE */}
        {(hasActivePromo || Boolean(conditionBadgeLabel) || hasBulk) && (
          <View className="absolute top-2 left-2 z-10 gap-1 items-start">
            {hasActivePromo && (
              <PromoBadge
                promoTier={item.promoTier}
                promoExpiresAt={item.promoExpiresAt}
              />
            )}

            {Boolean(conditionBadgeLabel) && (
              <View className="bg-black/60 px-2 py-0.5 rounded">
                <Text className="text-white text-[10px] font-semibold">
                  {conditionBadgeLabel}
                </Text>
              </View>
            )}

            {hasBulk && (
              <View className="bg-emerald-600/95 px-2 py-0.5 rounded flex-row items-center gap-1">
                <Ionicons name="layers-outline" size={10} color="#FFFFFF" />
                <Text className="text-white text-[10px] font-bold">
                  Bulk
                </Text>
              </View>
            )}
          </View>
        )}

        {/* CATEGORY STATUS BADGE OVERLAY */}
        {imageBadge && (
          <View
            className={`absolute bottom-2 left-2 px-2 py-0.5 rounded z-10 ${imageBadge.bgClass}`}
          >
            <Text className="text-white text-[9px] font-bold">
              {imageBadge.label}
            </Text>
          </View>
        )}

        {/* FLOATING FAVORITE BUTTON OVERLAY */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleFavoritePress}
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 items-center justify-center z-10 shadow-sm"
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={18}
            color={isFavorite ? '#EF4444' : '#4B5563'}
          />
        </TouchableOpacity>
      </View>

      {/* BODY METADATA */}
      <View className="p-3.5 md:p-4">
        <Text numberOfLines={1} className="font-bold text-sm text-gray-900 mb-0.5">
          {item.name}
        </Text>

        <Text
          numberOfLines={1}
          className={`font-extrabold text-sm mb-1 ${
            item.priceType === 'contact' ? 'text-teal-700' : 'text-green-600'
          }`}
        >
          {formattedPrice}
        </Text>

        <Text
          numberOfLines={1}
          className="text-gray-500 text-[10px] font-medium mb-1 uppercase tracking-wide"
        >
          {item.category} • {item.productType}
        </Text>

        {/* COMPACT SPECS STRIP */}
        <ProductCardSpecsStrip specs={specs} />

        <View className="flex-row justify-between items-center pt-2 border-t border-gray-50 mt-1">
          <View className="flex-row items-center flex-1 mr-1">
            <Ionicons name="location-outline" size={12} color="#666" />
            <Text className="text-gray-500 text-[10px] ml-0.5 flex-1" numberOfLines={1}>
              {item.location || item.district}
            </Text>
          </View>

          <Text className="text-gray-400 text-[9px] shrink-0">
            {item.createdAt
              ? new Date(item.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })
              : ''}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};



// import React from 'react';
// import { View, Text, TouchableOpacity, useWindowDimensions } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import { Image } from 'expo-image';
// import { Product } from '../types';
// import { useRouter } from 'expo-router';
// import useWishList from '../hooks/useWishlist';

// interface ProductCardProps {
//   item: Product;
//   onPress?: () => void;
//   onFavoriteToggle?: (productId: string, isFav: boolean) => void;
//   cardWidth?: number;
// }

// export const ProductCard = ({ item, onPress, onFavoriteToggle, cardWidth }: ProductCardProps) => {
//   const router = useRouter();
//   const { width: screenWidth } = useWindowDimensions();
//   const { toggleWishList, isInWishList } = useWishList();

//   // Responsive column count & image height
//   const numColumns = screenWidth >= 1280 ? 5 : screenWidth >= 1024 ? 4 : screenWidth >= 768 ? 3 : 2;
//   const horizontalPadding = 32; // 16px left + 16px right
//   const totalGap = (numColumns - 1) * 12;
//   const computedWidth = cardWidth ?? (screenWidth - horizontalPadding - totalGap) / numColumns;
//   const imageHeight = screenWidth >= 768 ? 200 : 150;

//   const isFavorite = isInWishList(item._id);
//   const displayImage = item.images && item.images.length > 0 ? item.images[0] : null;
//   const car = item.carDetails;
//   const hasCarSpecs = Boolean(
//     car &&
//       (car.yearOfManufacture ||
//         car.fuelType ||
//         car.transmission ||
//         car.mileage !== undefined ||
//         car.engineSize ||
//         car.isRegistered !== undefined ||
//         car.exchangePossible)
//   );

//   const handleFavoritePress = () => {
//     if (!item._id) return;
//     const nextState = !isFavorite;
//     toggleWishList(item._id);
//     if (onFavoriteToggle) {
//       onFavoriteToggle(item._id, nextState);
//     }
//     if (nextState) {
//       router.push('/(tabs)/saved');
//     }
//   };

//   return (
//     <TouchableOpacity
//       activeOpacity={0.9}
//       onPress={onPress}
//       className="bg-white border border-gray-100 rounded-2xl overflow-hidden mb-3 shadow-sm relative"
//       style={{ width: computedWidth }}
//     >
//       {/* IMAGE TRACK CONTAINER */}
//       <View className="relative bg-gray-100" style={{ height: imageHeight }}>
//         {displayImage ? (
//           <Image
//             source={{ uri: displayImage }}
//             style={{ width: '100%', height: imageHeight }}
//             contentFit="cover"
//             transition={200}
//           />
//         ) : (
//           <View className="flex-1 items-center justify-center bg-gray-200">
//             <Ionicons name="image-outline" size={32} color="#888" />
//           </View>
//         )}

//         {/* CONDITION BADGE OVERLAY */}
//         {Boolean(item.condition) && (
//           <View className="absolute top-2 left-2 bg-black/60 px-2 py-0.5 rounded z-10">
//             <Text className="text-white text-[10px] font-semibold">{item.condition}</Text>
//           </View>
//         )}

//         {/* REGISTERED / UNREGISTERED CAR BADGE OVERLAY */}
//         {car?.isRegistered !== undefined && (
//           <View
//             className={`absolute bottom-2 left-2 px-2 py-0.5 rounded z-10 ${
//               car.isRegistered ? 'bg-emerald-600/90' : 'bg-amber-600/90'
//             }`}
//           >
//             <Text className="text-white text-[9px] font-bold">
//               {car.isRegistered ? 'Registered' : 'Unregistered'}
//             </Text>
//           </View>
//         )}

//         {/* FLOATING FAVORITE BUTTON OVERLAY */}
//         <TouchableOpacity
//           activeOpacity={0.7}
//           onPress={handleFavoritePress}
//           className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 items-center justify-center z-10 shadow-sm"
//         >
//           <Ionicons
//             name={isFavorite ? 'heart' : 'heart-outline'}
//             size={18}
//             color={isFavorite ? '#EF4444' : '#4B5563'}
//           />
//         </TouchableOpacity>
//       </View>

//       {/* BODY METADATA */}
//       <View className="p-3.5 md:p-4">
//         <Text numberOfLines={1} className="font-bold text-sm text-gray-900 mb-0.5">
//           {item.name}
//         </Text>

//         <Text className="text-green-600 font-extrabold text-sm mb-1">
//           GHS {item.price?.toLocaleString() ?? '0'}
//         </Text>

//         <Text
//           numberOfLines={1}
//           className="text-gray-500 text-[10px] font-medium mb-1 uppercase tracking-wide"
//         >
//           {item.category} • {item.productType}
//         </Text>

//         {/* COMPACT CAR SPECS STRIP */}
//         {hasCarSpecs && car && (
//           <View className="flex-row flex-wrap gap-1 mt-1 mb-1">
//             {Boolean(car.yearOfManufacture) && (
//               <View className="bg-gray-100 px-1.5 py-0.5 rounded">
//                 <Text className="text-[9px] font-semibold text-gray-700">
//                   {car.yearOfManufacture}
//                 </Text>
//               </View>
//             )}
//             {Boolean(car.transmission) && (
//               <View className="bg-emerald-50 px-1.5 py-0.5 rounded">
//                 <Text className="text-[9px] font-semibold text-emerald-700">
//                   {car.transmission}
//                 </Text>
//               </View>
//             )}
//             {Boolean(car.fuelType) && (
//               <View className="bg-blue-50 px-1.5 py-0.5 rounded">
//                 <Text className="text-[9px] font-semibold text-blue-700">
//                   {car.fuelType}
//                 </Text>
//               </View>
//             )}
//             {car.mileage !== undefined && (
//               <View className="bg-gray-100 px-1.5 py-0.5 rounded">
//                 <Text className="text-[9px] font-semibold text-gray-700">
//                   {Number(car.mileage).toLocaleString()} km
//                 </Text>
//               </View>
//             )}
//             {Boolean(car.engineSize) && (
//               <View className="bg-gray-100 px-1.5 py-0.5 rounded">
//                 <Text className="text-[9px] font-semibold text-gray-700">
//                   {car.engineSize}
//                 </Text>
//               </View>
//             )}
//             {car.exchangePossible && (
//               <View className="bg-purple-50 px-1.5 py-0.5 rounded">
//                 <Text className="text-[9px] font-semibold text-purple-700">
//                   Exchange
//                 </Text>
//               </View>
//             )}
//           </View>
//         )}

//         <View className="flex-row justify-between items-center pt-2 border-t border-gray-50 mt-1">
//           <View className="flex-row items-center flex-1 mr-1">
//             <Ionicons name="location-outline" size={12} color="#666" />
//             <Text className="text-gray-500 text-[10px] ml-0.5 flex-1" numberOfLines={1}>
//               {item.location || item.district}
//             </Text>
//           </View>

//           <Text className="text-gray-400 text-[9px] shrink-0">
//             {item.createdAt
//               ? new Date(item.createdAt).toLocaleDateString(undefined, {
//                   month: 'short',
//                   day: 'numeric',
//                 })
//               : ''}
//           </Text>
//         </View>
//       </View>
//     </TouchableOpacity>
//   );
// };
