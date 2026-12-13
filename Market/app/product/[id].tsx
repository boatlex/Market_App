import { View, Text, Alert, TouchableOpacity, KeyboardAvoidingView, ScrollView, Platform, Dimensions, Linking, ActivityIndicator } from 'react-native'
import React, { useState, useMemo, useRef } from 'react'
import useProducts from '../../hooks/useProducts'
import { router, useLocalSearchParams } from 'expo-router'
import { useProduct } from '../../hooks/useProduct'
import { useToggleAvailability } from '../../hooks/useProductToggleAvailability'
import ErrorUi from '../../components/ErrorUi'
import LoadingUi from '../../components/LoadingUi'
import SafeScreen from '../../components/SafeScreen'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import ImageView from '../../components/CrossPlatformImageView';
import { useAuth } from '../../contexts/authContext';
import { getSocket } from '../../sockets/sockets'
import { useReportModalStore } from '../../stores/useReportModalStore'
import ProductComments from '../../components/comments/ProductComments'
import OfferDialog from '../../components/dialogues/OfferDialogue'
import ItemReviewsSection from '../../components/reviews/ItemsReviewsSection'
import RelatedProductCard from '../../components/product/RelatedProductCard'
import { useWindowDimensions } from 'react-native'
import useFollow from '../../hooks/useFollow';
import { useTrackContactClick } from '../../hooks/useTrackContactClick'
import { ProductSpecificationsCard } from '../../components/product/ProductSpecificationsCard';
import { formatProductPrice } from '../../components/ProductCard'
import { BulkOrderModal, BulkOptionItem } from '../../components/product/BulkOrderModal';
import { formatDate } from '../../lib/utils'


// const { width } = Dimensions.get("window")

const ProductDetailsScreen = () => {
  const { id, sellerID } = useLocalSearchParams<{ id: string; sellerID: string }>();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const socketInstance = getSocket();
  const socket = socketInstance?.socket || socketInstance;


   const { data: product, isError, isLoading } = useProduct(id);

  const resolvedCategory =
    typeof product?.category === 'object'
      ? (product.category as any)?.name || ''
      : product?.category || '';

  const { results: subcategoryProducts = [] } = useProducts({
    limit: 20,
    category: resolvedCategory,
    productType: product?.productType || '',
    isAvailable: 'true',
  });

  // Fallback pool from the same main category
  const { results: categoryProducts = [] } = useProducts({
    limit: 20,
    category: resolvedCategory,
    isAvailable: 'true',
  });

  const { mutate: trackContactClick } = useTrackContactClick();
  const contactedRef = useRef(false);

  const { user } = useAuth();
  const toggleMutation = useToggleAvailability();
  const openReportModal = useReportModalStore((state) => state.openReportModal);

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isZoomVisible, setIsZoomVisible] = useState(false);

  // 💡 Controlled State for our custom Dialogue component
  const [promptVisible, setPromptVisible] = useState<boolean>(false);
  const [relatedViewMode, setRelatedViewMode] = useState<'grid' | 'list'>('grid');
  const [bulkModalVisible, setBulkModalVisible] = useState<boolean>(false);
  const [selectedBulkBundle, setSelectedBulkBundle] = useState<BulkOptionItem | null>(null);

  const parsedSellerId = Array.isArray(sellerID) ? sellerID[0] : sellerID;

  const hasBulkOptions = Boolean(
    product?.allowsBulk &&
      Array.isArray(product?.bulkOptions) &&
      product.bulkOptions.length > 0
  );

  const galleryWidth = Math.max(windowWidth - 16, 200);
  const galleryHeight =
    Platform.OS === 'web' && windowWidth >= 768
      ? Math.min(Math.max(Math.round(windowWidth * 0.42), 420), Math.round(windowHeight * 0.65), 620)
      : 400;

  const currentUserId = user?._id || user?.id;
  const productSellerId =
    typeof product?.seller === 'object' ? product.seller?._id : product?.seller;

  const owner =
    Boolean(currentUserId) &&
    (String(currentUserId) === String(parsedSellerId) ||
      String(currentUserId) === String(productSellerId));

  const targetSellerId = productSellerId || parsedSellerId;
  const sellerObj =
    product?.seller && typeof product.seller === 'object' ? product.seller : null;
  const sellerDisplayName = sellerObj?.firstName
    ? `${sellerObj.firstName} ${sellerObj.lastName || ''}`.trim()
    : 'Seller';

  const {
    toggleFollow,
    togglingUserId,
    isFollowingUser,
    followersCount: sellerFollowersCount,
  } = useFollow(targetSellerId);

  const isFollowingSeller = isFollowingUser(targetSellerId);
  const isTogglingSeller = togglingUserId === targetSellerId;
  const relatedProducts = useMemo(() => {
    if (!product) return [];

    // Combine subcategory results + category fallback results without duplicates
    const seen = new Set<string>();
    const pool: any[] = [];
    for (const item of [...subcategoryProducts, ...categoryProducts]) {
      if (item?._id && !seen.has(String(item._id))) {
        seen.add(String(item._id));
        pool.push(item);
      }
    }

    const currentCategory =
      typeof product.category === 'object'
        ? (product.category as any)?._id || (product.category as any)?.name
        : product.category;

    const normalizedCategory = String(currentCategory || '').trim().toLowerCase();
    const normalizedSubcategory = String(product.productType || '').trim().toLowerCase();
    const normalizedSubSub = String((product as any).subSubCategory || '')
      .trim()
      .toLowerCase();
    const normalizedRegion = String(product.region || '').trim().toLowerCase();
    const normalizedDistrict = String(product.district || '').trim().toLowerCase();

    return pool
      .filter((item) => {
        // 1. Exclude the currently opened product
        if (String(item._id) === String(product._id)) return false;

        const itemCategory =
          typeof item.category === 'object'
            ? (item.category as any)?._id || (item.category as any)?.name
            : item.category;

        const sameCategory =
          Boolean(normalizedCategory) &&
          String(itemCategory || '').trim().toLowerCase() === normalizedCategory;

        const sameSubcategory =
          Boolean(normalizedSubcategory) &&
          String(item.productType || '').trim().toLowerCase() === normalizedSubcategory;

        const sameRegion =
          Boolean(normalizedRegion) &&
          String(item.region || '').trim().toLowerCase() === normalizedRegion;

        return sameSubcategory || sameCategory || sameRegion;
      })
      .sort((a, b) => {
        // Rank: Same Region (+10) > Same District (+5) > Sub-subcategory (+4) > Subcategory (+3) > Category (+2)
        const getScore = (item: any) => {
          const itemCategory =
            typeof item.category === 'object'
              ? item.category?._id || item.category?.name
              : item.category;

          const regMatch =
            Boolean(normalizedRegion) &&
            String(item.region || '').trim().toLowerCase() === normalizedRegion
              ? 10
              : 0;

          const distMatch =
            Boolean(normalizedDistrict) &&
            String(item.district || '').trim().toLowerCase() === normalizedDistrict
              ? 5
              : 0;

          const subSubMatch =
            Boolean(normalizedSubSub) &&
            String(item.subSubCategory || '').trim().toLowerCase() === normalizedSubSub
              ? 4
              : 0;

          const subMatch =
            Boolean(normalizedSubcategory) &&
            String(item.productType || '').trim().toLowerCase() === normalizedSubcategory
              ? 3
              : 0;

          const catMatch =
            Boolean(normalizedCategory) &&
            String(itemCategory || '').trim().toLowerCase() === normalizedCategory
              ? 2
              : 0;

          return regMatch + distMatch + subSubMatch + subMatch + catMatch;
        };

        return getScore(b) - getScore(a);
      })
      .slice(0, 6);
  }, [subcategoryProducts, categoryProducts, product]);


  const recordContactIntent = () => {
    if (!owner && product?._id && !contactedRef.current) {
      contactedRef.current = true;
      trackContactClick(product._id);
    }
  };

  const handleCallSeller = () => {
    if (!product?.isAvailable) {
      Alert.alert("Notice", "This product has already been sold.");
      return;
    }
    if (!product?.phoneNumber) {
      Alert.alert("Error", "Seller phone number is unavailable.");
      return;
    }
    recordContactIntent()
    Linking.openURL(`tel:${product.phoneNumber}`);
  }

  const handleWhatsAppSeller = (bulkBundle?: BulkOptionItem | null) => {
    if (!product?.isAvailable) {
      Alert.alert("Notice", "This product has already been sold.");
      return;
    }

    const targetWhatsApp = product?.whatsappNumber || product?.phoneNumber;
    if (!targetWhatsApp) {
      Alert.alert("Error", "Seller WhatsApp number is unavailable.");
      return;
    }

    // Format phone number for WhatsApp (converts '0XXXXXXXXX' to '233XXXXXXXXX')
    let cleanPhone = targetWhatsApp.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = `233${cleanPhone.slice(1)}`;
    }

    const activeBundle = bulkBundle !== undefined ? bulkBundle : selectedBulkBundle;
    const formattedPrice = formatProductPrice(product);
    const priceText = activeBundle
      ? ` — Bulk Order: ${activeBundle.quantity} pcs${activeBundle.label ? ` (${activeBundle.label})` : ''} at GHS ${activeBundle.price.toLocaleString()}`
      : product?.priceType === 'contact'
        ? ' (Contact for Price)'
        : product?.price
          ? ` (${formattedPrice})`
          : '';
    const message = activeBundle
      ? `Hello, I want to place a bulk order for "${product?.name}"${priceText} on the marketplace. Is it available?`
      : `Hello, I'm interested in your listing "${product?.name}"${priceText} on the marketplace. Is it still available?`;
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

    if (Platform.OS === 'web') {
      recordContactIntent();
      Linking.openURL(whatsappUrl);
      return;
    }
    Linking.canOpenURL(whatsappUrl)
      .then((supported) => {
        if (supported) {
          recordContactIntent();
          return Linking.openURL(whatsappUrl);
        } else {
          Alert.alert("Error", "WhatsApp is not installed on your device.");
        }
      })
      .catch(() => {
        Alert.alert("Error", "Unable to open WhatsApp.");
      });
  };


  const handleToggleFavorite = () => {
    setIsFavorite(!isFavorite)
    Alert.alert(
      "Favorites",
      !isFavorite ? "Product added to your favorites!" : "Product removed from favorites."
    )
  }

  const handleStatusUpdate = () => {
    if (!id) return;

    toggleMutation.mutate(id, {
      onSuccess: (data) => {
        Alert.alert("Success", data.message || "Listing status successfully updated!");
      },
      onError: (error: any) => {
        const errorMsg = error?.response?.data?.message || "Something went wrong while updating status.";
        Alert.alert("Action Denied", errorMsg);
      }
    });
  }
  const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleCallMeBackEmit = () => {
    if (!user) {
      router.push('/(auth)');
      return;
    }

    if (owner) return;

    if (!product?.isAvailable) {
      showAlert('Notice', 'This product has already been sold.');
      return;
    }

    if (!socket || !socket.connected) {
      showAlert('Connection Error', 'You are currently offline.');
      return;
    }

    if (!targetSellerId) {
      showAlert('Error', 'Seller information is unavailable.');
      return;
    }

    recordContactIntent();

    socket.emit('requestCallMeBack', {
      sellerId: String(targetSellerId),
      productId: String(product._id),
      itemDetails: `Requested callback regarding product: "${product?.name}"`,
    });

    showAlert(
      'Request Sent',
      'The seller has been instantly notified to contact you back.'
    );
  };

  const handleOfferPrompt = () => {
    if (!user) {
      router.push('/(auth)');
      return;
    }

    if (owner) return;

    if (!product?.isAvailable) {
      showAlert('Notice', 'This product has already been sold.');
      return;
    }

    if (!socket || !socket.connected) {
      showAlert('Connection Error', 'You are currently offline.');
      return;
    }

    if (!targetSellerId) {
      showAlert('Error', 'Seller information is unavailable.');
      return;
    }

    setPromptVisible(true);
  };

  const handleOfferSubmit = (amount: number) => {
    if (!socket || !socket.connected) {
      setPromptVisible(false);
      showAlert('Connection Error', 'You are currently offline.');
      return;
    }

    if (!targetSellerId || !product?._id) {
      setPromptVisible(false);
      showAlert('Error', 'Seller or product information is unavailable.');
      return;
    }

    recordContactIntent();

    socket.emit('sendOffer', {
      sellerId: String(targetSellerId),
      productId: String(product._id),
      itemDetails: `Offered deal on product: "${product?.name}"`,
      offerPrice: amount,
    });

    setPromptVisible(false);

    setTimeout(() => {
      showAlert(
        'Offer Sent',
        `Your offer of GHS ${amount} was transmitted successfully!`
      );
    }, 400);
  };

   const handleChatProvider = () => {
      if (!user) {
        router.push("/(auth)");
        return;
      }
      const targetSellerId = typeof product?.seller === 'object' ? product?.seller?._id : product?.seller;
      if (!targetSellerId) return Alert.alert("Error", "Cannot initialize chat with this provider.");
    
      router.push({
        pathname: '/chat',
        params: {
          userId: targetSellerId,
        },
      });
    };

  if (isLoading) {
    return <LoadingUi />
  }

  if (isError || !product || Object.keys(product).length === 0) {
    return <ErrorUi />
  }

  const validImages = product.images && product.images.length > 0 ? product.images : [];
  return (
    <SafeScreen>
      <KeyboardAvoidingView
        behavior={Platform.select({ ios: 'padding', default: 'height' })}
        enabled={Platform.OS !== 'web'}
        className="flex-1 bg-white"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Absolute Header Overlay */}
        <View className="absolute top-12 right-0 left-0 z-10 px-6 pb-4 flex-row items-center justify-between">
          <TouchableOpacity
            className="bg-black/50 w-12 h-12 rounded-full items-center justify-center"
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          {!owner && (
            <View className="flex-row items-center gap-3">
              <TouchableOpacity
                className="bg-black/50 w-12 h-12 rounded-full items-center justify-center"
                onPress={handleToggleFavorite}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={isFavorite ? 'heart' : 'heart-outline'}
                  size={24}
                  color={isFavorite ? '#EF4444' : '#FFFFFF'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                className="bg-black/50 w-12 h-12 rounded-full items-center justify-center"
                onPress={() => openReportModal('Product', String(product._id))}
                activeOpacity={0.7}
              >
                <Ionicons name="flag-outline" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

          )}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 140 }}
          showsVerticalScrollIndicator={Platform.OS === 'web'}
          keyboardShouldPersistTaps="handled"
        >
          {/* Image Gallery */}
          <View className="relative bg-gray-100 m-2">
            {validImages.length > 0 ? (
              <>
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={Platform.OS === 'web'}
                  onScroll={(e) => {
                    const index = Math.round(e.nativeEvent.contentOffset.x / galleryWidth);
                    setSelectedImageIndex(index);
                  }}
                  scrollEventThrottle={16}
                >
                  {validImages.map((image: string, index: number) => (
                    <TouchableOpacity
                      key={index}
                      activeOpacity={0.9}
                      style={{ width: galleryWidth, height: galleryHeight }}
                      onPress={() => {
                        setSelectedImageIndex(index);
                        setIsZoomVisible(true);
                      }}
                    >
                      <Image
                        source={{ uri: image }}
                        style={{ width: galleryWidth, height: galleryHeight }}
                        contentFit="cover"
                      />
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <ImageView
                  images={validImages.map((img: string) => ({ uri: img }))}
                  imageIndex={selectedImageIndex}
                  visible={isZoomVisible}
                  onRequestClose={() => setIsZoomVisible(false)}
                  doubleTapToZoomEnabled={true}
                  swipeToCloseEnabled={true}
                />
              </>
            ) : (
              <View
                style={{ width: galleryWidth, height: galleryHeight }}
                className="items-center justify-center bg-gray-200"
              >
                <Ionicons name="image-outline" size={64} color="#9CA3AF" />
              </View>
            )}

            {validImages.length > 1 && (
              <View className="absolute bottom-4 left-0 right-0 flex-row justify-center gap-2">
                {validImages.map((_: any, index: number) => (
                  <View
                    key={index}
                    className={`h-2 rounded-full ${index === selectedImageIndex ? 'bg-green-600 w-6' : 'bg-white/50 w-2'
                      }`}
                  />
                ))}
              </View>
            )}
          </View>

          {/* Product Info Content Wrapper */}
          <View className="p-6">
            {/* Badges: Category, Stocked Conditions, Status & Post Date */}
            <View className="mb-3 flex-row items-center flex-wrap gap-2">
              <View className="bg-green-50 px-3 py-1 rounded-full border border-green-100">
                <Text className="text-green-600 text-xs font-bold capitalize">
                  {product.category}
                  {product.productType ? ` • ${product.productType}` : ''}
                </Text>
              </View>

              {(() => {
                const conditionList =
                  Array.isArray(product.conditions) && product.conditions.length > 0
                    ? product.conditions
                    : product.condition
                      ? [product.condition]
                      : [];

                return conditionList.map((cond) => (
                  <View key={cond} className="bg-gray-100 px-3 py-1 rounded-full">
                    <Text className="text-gray-700 text-xs font-semibold">{cond}</Text>
                  </View>
                ));
              })()}

              <View
                className={`px-3 py-1 rounded-full ${product.isAvailable
                  ? 'bg-emerald-50 border border-emerald-100'
                  : 'bg-rose-50 border border-rose-100'
                  }`}
              >
                <Text                  className={`text-xs font-bold ${product.isAvailable ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                >
                  {product.isAvailable ? 'Available' : 'Sold Out'}
                </Text>
              </View>

              {/* Localized Post Date Badge */}
              {product.createdAt && (
                <View className="bg-blue-50 px-3 py-1 rounded-full border border-blue-100 flex-row items-center gap-1">
                  <Ionicons name="calendar-outline" size={12} color="#2563EB" />
                  <Text className="text-blue-600 text-xs font-medium">
                    {new Date(product.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                </View>
              )}
            </View>

            {/* Geography Context Layout */}
            <View className="flex-row items-center gap-2 bg-gray-50 p-3.5 rounded-xl mb-6 border border-gray-100/50">
              <Ionicons name="location-outline" size={20} color="#4B5563" />
              <Text className="text-gray-600 text-sm font-medium flex-1" numberOfLines={2}>
                {product.location}, {product.district} - {product.region}
              </Text>
            </View>

            {/* Product Name */}
            <Text className="text-gray-900 text-2xl font-bold mb-2">{product.name}</Text>

            {/* Price (Supports Fixed Price, Price Range, and Contact for Price) */}
            <View className="flex-row items-center mb-5">
              <Text
                className={`text-3xl font-black ${product.priceType === 'contact' ? 'text-teal-700' : 'text-green-600'
                  }`}
              >
                {formatProductPrice(product)}
              </Text>
            </View>

             {/* Price (Supports Fixed Price, Price Range, and Contact for Price) */}
            <View className="mb-5">
              <Text
                className={`text-3xl font-black ${
                  product.priceType === 'contact' ? 'text-teal-700' : 'text-green-600'
                }`}
              >
                {formatProductPrice(product)}
              </Text>

              {/* Full Local Measurement & Food Details Callout */}
              {product.agroFoodDetails &&
                (product.agroFoodDetails.unitOfMeasurement ||
                  product.agroFoodDetails.minimumOrderQuantity ||
                  product.agroFoodDetails.harvestOrExpiryDate) && (
                  <View className="mt-3 bg-amber-50/80 border border-amber-200/80 rounded-xl p-3.5 gap-1.5">
                    {Boolean(product.agroFoodDetails.unitOfMeasurement) && (
                      <View className="flex-row items-center gap-2">
                        <Ionicons name="scale-outline" size={16} color="#B45309" />
                        <Text className="text-amber-900 text-xs font-semibold flex-1">
                          Unit: {product.agroFoodDetails.unitOfMeasurement}
                        </Text>
                      </View>
                    )}

                    {Boolean(product.agroFoodDetails.minimumOrderQuantity) && (
                      <View className="flex-row items-center gap-2">
                        <Ionicons name="basket-outline" size={16} color="#B45309" />
                        <Text className="text-amber-900 text-xs font-medium flex-1">
                          Minimum Order: {product.agroFoodDetails.minimumOrderQuantity}{' '}
                          {product.agroFoodDetails.unitOfMeasurement
                            ? product.agroFoodDetails.unitOfMeasurement.split('(')[0].trim()
                            : 'unit(s)'}
                        </Text>
                      </View>
                    )}

                  {Boolean(product.agroFoodDetails.harvestOrExpiryDate) && (
                    <View className="flex-row items-center gap-2">
                      <Ionicons name="time-outline" size={16} color="#B45309" />
                      <Text className="text-amber-900 text-xs font-medium flex-1">
                        Harvest / Best Before: {formatDate(product.agroFoodDetails.harvestOrExpiryDate)}
                      </Text>
                    </View>
                  )}
                  </View>
                )}
            </View>


            {/* Seller Info & Follow Button (Renders for non-owners) */}
            {!owner && Boolean(targetSellerId) && (
              <View className="flex-row items-center justify-between bg-gray-50 border border-gray-100 rounded-2xl p-3.5 mb-5">
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() =>
                    router.push({
                      pathname: '/user/[id]',
                      params: { id: String(targetSellerId) },
                    })
                  }
                  className="flex-row items-center flex-1 pr-3"
                >
                  <View className="w-11 h-11 rounded-full bg-gray-200 overflow-hidden items-center justify-center mr-3 shrink-0">
                    {sellerObj?.profilePicture ? (
                      <Image
                        source={{ uri: sellerObj.profilePicture }}
                        style={{ width: '100%', height: '100%' }}
                        contentFit="cover"
                      />
                    ) : (
                      <Ionicons name="person" size={20} color="#4B5563" />
                    )}
                  </View>

                  <View className="flex-1">
                    <View className="flex-row items-center gap-1">
                      <Text className="text-sm font-bold text-gray-900" numberOfLines={1}>
                        {sellerDisplayName}
                      </Text>
                      {sellerObj?.verified && (
                        <Ionicons name="checkmark-circle" size={14} color="#2563EB" />
                      )}
                    </View>
                    <Text className="text-xs text-gray-500 mt-0.5">
                      {sellerFollowersCount}{' '}
                      {sellerFollowersCount === 1 ? 'Follower' : 'Followers'}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={isTogglingSeller}
                  onPress={() => toggleFollow(String(targetSellerId))}
                  className={`px-4 py-2 rounded-xl border ${isFollowingSeller
                    ? 'bg-gray-100 border-gray-200'
                    : 'bg-gray-900 border-gray-900'
                    }`}
                >
                  {isTogglingSeller ? (
                    <ActivityIndicator
                      size="small"
                      color={isFollowingSeller ? '#111827' : '#FFFFFF'}
                    />
                  ) : (
                    <Text
                      className={`text-xs font-bold ${isFollowingSeller ? 'text-gray-800' : 'text-white'
                        }`}
                    >
                      {isFollowingSeller ? 'Following' : 'Follow'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* Dynamic Category Specifications */}
            <View className="mb-5">
              <ProductSpecificationsCard product={product} />
            </View>

            {/* Description */}
            <View className="mb-6">
              <Text className="text-base font-bold text-gray-900 mb-2">Description</Text>
              <Text className="text-sm text-gray-700 leading-6 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                {product.description}
              </Text>
            </View>

            {/* Quick Seller Actions: Request Callback, Make an Offer & Bulk Purchase */}
            {!owner && product.isAvailable && (
              <View className="mb-6 gap-2.5">
                <View className="flex-row items-center gap-3">
                  <TouchableOpacity
                    onPress={handleCallMeBackEmit}
                    activeOpacity={0.8}
                    className="flex-1 flex-row items-center justify-center py-3 px-3 rounded-xl bg-blue-50 border border-blue-200"
                  >
                    <Ionicons name="call-outline" size={17} color="#2563EB" />
                    <Text className="text-blue-700 font-bold text-xs ml-1.5">
                      Request Callback
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleOfferPrompt}
                    activeOpacity={0.8}
                    className="flex-1 flex-row items-center justify-center py-3 px-3 rounded-xl bg-amber-50 border border-amber-200"
                  >
                    <Ionicons name="pricetag-outline" size={17} color="#D97706" />
                    <Text className="text-amber-700 font-bold text-xs ml-1.5">
                      Make an Offer
                    </Text>
                  </TouchableOpacity>
                </View>

                {hasBulkOptions && (
                  <TouchableOpacity
                    onPress={() => setBulkModalVisible(true)}
                    activeOpacity={0.85}
                    className="flex-row items-center justify-between py-3.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200"
                  >
                    <View className="flex-row items-center gap-2 flex-1 pr-2">
                      <Ionicons name="layers-outline" size={18} color="#059669" />
                      <View>
                        <Text className="text-emerald-800 font-extrabold text-xs">
                          {selectedBulkBundle
                            ? `Bulk Selected: ${selectedBulkBundle.quantity} pcs (GHS ${selectedBulkBundle.price.toLocaleString()})`
                            : 'Buy in Bulk / Wholesale'}
                        </Text>
                        <Text className="text-emerald-600 text-[11px] font-medium">
                          {selectedBulkBundle
                            ? 'Tap to change bundle quantity'
                            : `${product.bulkOptions?.length} wholesale bundle options available`}
                        </Text>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#059669" />
                  </TouchableOpacity>
                )}
              </View>
            )}

               {/* Chat Seller */}
               {!owner && product.priceType !== 'contact' && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleChatProvider}
                  className="flex-1 bg-blue-600 py-3.5 rounded-xl flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
                  <Text className="text-white font-bold text-sm">Chat</Text>
                </TouchableOpacity>
              )}
                
          

            {/* Product Reviews Section */}
            <View className="mb-6">
              <ItemReviewsSection
                targetId={String(product._id)}
                targetType="Product"
                averageRating={product.averageRating || 0}
                totalReviewsCount={product.totalReviews || 0}
                isOwner={owner}
              />
            </View>

            {/* Product Comments / Q&A Section */}
            {!owner && (
              <View className="mb-6">
                <ProductComments productId={String(product._id)} />
              </View>
            )}

            {/* Related Listings Section */}
            {relatedProducts.length > 0 && (
              <View className="mt-2">
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-base font-extrabold text-gray-900">
                    Related Listings
                  </Text>

                  <TouchableOpacity
                    onPress={() =>
                      setRelatedViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))
                    }
                    activeOpacity={0.75}
                    accessibilityLabel={`Switch to ${relatedViewMode === 'grid' ? 'list' : 'grid'} view`}
                    className="flex-row items-center gap-1.5 bg-gray-100 px-3 py-1.5 rounded-lg border border-gray-200/70"
                  >
                    <Ionicons
                      name={relatedViewMode === 'grid' ? 'list-outline' : 'grid-outline'}
                      size={16}
                      color="#111827"
                    />
                  </TouchableOpacity>
                </View>

                 <View
                  className={
                    relatedViewMode === 'grid'
                      ? 'flex-row flex-wrap justify-between'
                      : 'space-y-3'
                  }
                >
                  {relatedProducts.map((relItem) => (
                    <RelatedProductCard
                      key={relItem._id}
                      item={relItem}
                      viewMode={relatedViewMode}
                      onPress={() =>
                        router.push({
                          pathname: '/product/[id]',
                          params: {
                            id: relItem._id,
                            sellerID:
                              typeof relItem.seller === 'object'
                                ? relItem.seller?._id
                                : relItem.seller,
                          },
                        })
                      }
                    />
                  ))}
                </View>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Bottom Sticky Action Bar */}
        <View className="absolute bottom-0 left-0 right-0 pb-14 bg-white border-t border-gray-100 px-5 py-3.5 flex-row items-center gap-2.5">
          {owner ? (
            <>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  router.push({
                    pathname: '/sell' as any,
                    params: { productData: JSON.stringify(product) },
                  })
                }
                className="flex-1 bg-gray-900 py-3.5 rounded-xl flex-row items-center justify-center gap-2"
              >
                <Ionicons name="create-outline" size={18} color="#FFFFFF" />
                <Text className="text-white font-bold text-sm">Edit Listing</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={toggleMutation.isPending}
                onPress={handleStatusUpdate}
                className={`flex-1 py-3.5 rounded-xl flex-row items-center justify-center gap-2 ${
                  product.isAvailable ? 'bg-rose-600' : 'bg-emerald-600'
                }`}
              >
                {toggleMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons
                      name={
                        product.isAvailable
                          ? 'close-circle-outline'
                          : 'checkmark-circle-outline'
                      }
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text className="text-white font-bold text-sm">
                      {product.isAvailable ? 'Mark Sold' : 'Mark Available'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleCallSeller}
                className="flex-1 bg-gray-900 py-3.5 rounded-xl flex-row items-center justify-center gap-1.5"
              >
                <Ionicons name="call-outline" size={18} color="#FFFFFF" />
                <Text className="text-white font-bold text-sm">Call</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleWhatsAppSeller()}
                className="flex-1 bg-green-600 py-3.5 rounded-xl flex-row items-center justify-center gap-1.5"
              >
                <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
                <Text className="text-white font-bold text-sm">WhatsApp</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Make Offer Dialogue */}
        <OfferDialog
          visible={promptVisible}
          onClose={() => setPromptVisible(false)}
          onSubmit={handleOfferSubmit}
        />

        {/* Bulk Quantity Selection Modal */}
        {hasBulkOptions && (
          <BulkOrderModal
            visible={bulkModalVisible}
            productName={product.name}
            singleUnitPrice={product.price || 0}
            bulkOptions={product.bulkOptions || []}
            onClose={() => setBulkModalVisible(false)}
            onConfirmBulk={(bundle) => {
              setSelectedBulkBundle(bundle);
              handleWhatsAppSeller(bundle);
            }}
          />
        )}
      </KeyboardAvoidingView>
    </SafeScreen>
  );
};

export default ProductDetailsScreen;






// import { View, Text, Alert, TouchableOpacity, KeyboardAvoidingView, ScrollView, Platform, Dimensions, Linking, ActivityIndicator } from 'react-native'
// import React, { useState, useMemo, useRef } from 'react'
// import useProducts from '../../hooks/useProducts'
// import { router, useLocalSearchParams } from 'expo-router'
// import { useProduct } from '../../hooks/useProduct'
// import { useToggleAvailability } from '../../hooks/useProductToggleAvailability'
// import ErrorUi from '../../components/ErrorUi'
// import LoadingUi from '../../components/LoadingUi'
// import SafeScreen from '../../components/SafeScreen'
// import { Ionicons } from '@expo/vector-icons'
// import { Image } from 'expo-image'
// import ImageView from '../../components/CrossPlatformImageView';
// import { useAuth } from '../../contexts/authContext';
// import { getSocket } from '../../sockets/sockets'
// import { useReportModalStore } from '../../stores/useReportModalStore'
// import ProductComments from '../../components/comments/ProductComments'
// import OfferDialog from '../../components/dialogues/OfferDialogue'
// import ItemReviewsSection from '../../components/reviews/ItemsReviewsSection'
// import RelatedProductCard from '../../components/product/RelatedProductCard'
// import { useWindowDimensions } from 'react-native'
// import useFollow from '../../hooks/useFollow';
// import { useTrackContactClick } from '../../hooks/useTrackContactClick'
// import { ProductSpecificationsCard } from '../../components/product/ProductSpecificationsCard';
// import { formatProductPrice } from '../../components/ProductCard'


// // const { width } = Dimensions.get("window")

// const ProductDetailsScreen = () => {
//   const { id, sellerID } = useLocalSearchParams<{ id: string; sellerID: string }>();
//   const { width: windowWidth, height: windowHeight } = useWindowDimensions();
//   const socketInstance = getSocket();
//   const socket = socketInstance?.socket || socketInstance;


//   const { data: product, isError, isLoading } = useProduct(id)
//   const { results: allProducts = [] } = useProducts({ limit: 30 });

//   const { mutate: trackContactClick } = useTrackContactClick();
//   const contactedRef = useRef(false);

//   const { user } = useAuth()
//   const toggleMutation = useToggleAvailability()
//   const openReportModal = useReportModalStore((state) => state.openReportModal);

//   const [selectedImageIndex, setSelectedImageIndex] = useState(0)
//   const [isFavorite, setIsFavorite] = useState(false)
//   const [isZoomVisible, setIsZoomVisible] = useState(false);

//   // 💡 Controlled State for our custom Dialogue component
//   const [promptVisible, setPromptVisible] = useState<boolean>(false);
//   const [relatedViewMode, setRelatedViewMode] = useState<'grid' | 'list'>('grid');

//   const parsedSellerId = Array.isArray(sellerID) ? sellerID[0] : sellerID;


//   const galleryWidth = Math.max(windowWidth - 16, 200);
//   const galleryHeight =
//     Platform.OS === 'web' && windowWidth >= 768
//       ? Math.min(Math.max(Math.round(windowWidth * 0.42), 420), Math.round(windowHeight * 0.65), 620)
//       : 400;


//   const currentUserId = user?._id || user?.id;
//   const productSellerId =
//     typeof product?.seller === 'object' ? product.seller?._id : product?.seller;

//   const owner =
//     Boolean(currentUserId) &&
//     (String(currentUserId) === String(parsedSellerId) ||
//       String(currentUserId) === String(productSellerId));



//   const targetSellerId = productSellerId || parsedSellerId;
//   const sellerObj =
//     product?.seller && typeof product.seller === 'object' ? product.seller : null;
//   const sellerDisplayName = sellerObj?.firstName
//     ? `${sellerObj.firstName} ${sellerObj.lastName || ''}`.trim()
//     : 'Seller';

//   const {
//     toggleFollow,
//     togglingUserId,
//     isFollowingUser,
//     followersCount: sellerFollowersCount,
//   } = useFollow(targetSellerId);

//   const isFollowingSeller = isFollowingUser(targetSellerId);
//   const isTogglingSeller = togglingUserId === targetSellerId;


//   const relatedProducts = useMemo(() => {
//     if (!product || !Array.isArray(allProducts)) return [];

//     const currentCategory =
//       typeof product.category === 'object'
//         ? (product.category as any)?._id || (product.category as any)?.name
//         : product.category;
//     const normalizedCategory = String(currentCategory || '').trim().toLowerCase();
//     const normalizedRegion = String(product.region || '').trim().toLowerCase();

//     return allProducts
//       .filter((item) => {
//         // 1. Exclude the currently opened product
//         if (String(item._id) === String(product._id)) return false;

//         // 2. Match strictly on category or region
//         const itemCategory =
//           typeof item.category === 'object'
//             ? (item.category as any)?._id || (item.category as any)?.name
//             : item.category;

//         const sameCategory =
//           Boolean(normalizedCategory) &&
//           String(itemCategory || '').trim().toLowerCase() === normalizedCategory;

//         const sameRegion =
//           Boolean(normalizedRegion) &&
//           String(item.region || '').trim().toLowerCase() === normalizedRegion;

//         return sameCategory || sameRegion;
//       })
//       .sort((a, b) => {
//         // Rank: Both match (3) > Category match (2) > Region match (1)
//         const getScore = (item: any) => {
//           const itemCategory =
//             typeof item.category === 'object'
//               ? item.category?._id || item.category?.name
//               : item.category;

//           const catMatch =
//             Boolean(normalizedCategory) &&
//               String(itemCategory || '').trim().toLowerCase() === normalizedCategory
//               ? 2
//               : 0;
//           const regMatch =
//             Boolean(normalizedRegion) &&
//               String(item.region || '').trim().toLowerCase() === normalizedRegion
//               ? 1
//               : 0;
//           return catMatch + regMatch;
//         };

//         return getScore(b) - getScore(a);
//       })
//       .slice(0, 6);
//   }, [allProducts, product]);

//   const recordContactIntent = () => {
//     if (!owner && product?._id && !contactedRef.current) {
//       contactedRef.current = true;
//       trackContactClick(product._id);
//     }
//   };

//   const handleCallSeller = () => {
//     if (!product?.isAvailable) {
//       Alert.alert("Notice", "This product has already been sold.");
//       return;
//     }
//     if (!product?.phoneNumber) {
//       Alert.alert("Error", "Seller phone number is unavailable.");
//       return;
//     }
//     recordContactIntent()
//     Linking.openURL(`tel:${product.phoneNumber}`);
//   }

//   const handleWhatsAppSeller = () => {
//     if (!product?.isAvailable) {
//       Alert.alert("Notice", "This product has already been sold.");
//       return;
//     }

//     const targetWhatsApp = product?.whatsappNumber || product?.phoneNumber;
//     if (!targetWhatsApp) {
//       Alert.alert("Error", "Seller WhatsApp number is unavailable.");
//       return;
//     }

//     // Format phone number for WhatsApp (converts '0XXXXXXXXX' to '233XXXXXXXXX')
//     let cleanPhone = targetWhatsApp.replace(/\D/g, '');
//     if (cleanPhone.startsWith('0')) {
//       cleanPhone = `233${cleanPhone.slice(1)}`;
//     }

//     const formattedPrice = formatProductPrice(product);
//     const priceText =
//       product?.priceType === 'contact'
//         ? ' (Contact for Price)'
//         : product?.price
//           ? ` (${formattedPrice})`
//           : '';
//     const message = `Hello, I'm interested in your listing "${product?.name}"${priceText} on the marketplace. Is it still available?`;
//     const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

//     if (Platform.OS === 'web') {
//       recordContactIntent();
//       Linking.openURL(whatsappUrl);
//       return;
//     }

//     Linking.canOpenURL(whatsappUrl)
//       .then((supported) => {
//         if (supported) {
//           recordContactIntent();
//           return Linking.openURL(whatsappUrl);
//         } else {
//           Alert.alert("Error", "WhatsApp is not installed on your device.");
//         }
//       })
//       .catch(() => {
//         Alert.alert("Error", "Unable to open WhatsApp.");
//       });
//   };


//   const handleToggleFavorite = () => {
//     setIsFavorite(!isFavorite)
//     Alert.alert(
//       "Favorites",
//       !isFavorite ? "Product added to your favorites!" : "Product removed from favorites."
//     )
//   }

//   const handleStatusUpdate = () => {
//     if (!id) return;

//     toggleMutation.mutate(id, {
//       onSuccess: (data) => {
//         Alert.alert("Success", data.message || "Listing status successfully updated!");
//       },
//       onError: (error: any) => {
//         const errorMsg = error?.response?.data?.message || "Something went wrong while updating status.";
//         Alert.alert("Action Denied", errorMsg);
//       }
//     });
//   }
//   const showAlert = (title: string, message: string) => {
//     if (Platform.OS === 'web') {
//       window.alert(`${title}\n\n${message}`);
//     } else {
//       Alert.alert(title, message);
//     }
//   };

//   const handleCallMeBackEmit = () => {
//     if (!user) {
//       router.push('/(auth)');
//       return;
//     }

//     if (owner) return;

//     if (!product?.isAvailable) {
//       showAlert('Notice', 'This product has already been sold.');
//       return;
//     }

//     if (!socket || !socket.connected) {
//       showAlert('Connection Error', 'You are currently offline.');
//       return;
//     }

//     if (!targetSellerId) {
//       showAlert('Error', 'Seller information is unavailable.');
//       return;
//     }

//     recordContactIntent();

//     socket.emit('requestCallMeBack', {
//       sellerId: String(targetSellerId),
//       productId: String(product._id),
//       itemDetails: `Requested callback regarding product: "${product?.name}"`,
//     });

//     showAlert(
//       'Request Sent',
//       'The seller has been instantly notified to contact you back.'
//     );
//   };

//   const handleOfferPrompt = () => {
//     if (!user) {
//       router.push('/(auth)');
//       return;
//     }

//     if (owner) return;

//     if (!product?.isAvailable) {
//       showAlert('Notice', 'This product has already been sold.');
//       return;
//     }

//     if (!socket || !socket.connected) {
//       showAlert('Connection Error', 'You are currently offline.');
//       return;
//     }

//     if (!targetSellerId) {
//       showAlert('Error', 'Seller information is unavailable.');
//       return;
//     }

//     setPromptVisible(true);
//   };

//   const handleOfferSubmit = (amount: number) => {
//     if (!socket || !socket.connected) {
//       setPromptVisible(false);
//       showAlert('Connection Error', 'You are currently offline.');
//       return;
//     }

//     if (!targetSellerId || !product?._id) {
//       setPromptVisible(false);
//       showAlert('Error', 'Seller or product information is unavailable.');
//       return;
//     }

//     recordContactIntent();

//     socket.emit('sendOffer', {
//       sellerId: String(targetSellerId),
//       productId: String(product._id),
//       itemDetails: `Offered deal on product: "${product?.name}"`,
//       offerPrice: amount,
//     });

//     setPromptVisible(false);

//     setTimeout(() => {
//       showAlert(
//         'Offer Sent',
//         `Your offer of GHS ${amount} was transmitted successfully!`
//       );
//     }, 400);
//   };

  //  const handleChatProvider = () => {
  //     if (!user) {
  //       router.push("/(auth)");
  //       return;
  //     }
  //     const targetSellerId = typeof product?.seller === 'object' ? product?.seller?._id : product?.seller;
  //     if (!targetSellerId) return Alert.alert("Error", "Cannot initialize chat with this provider.");
  
  //     router.push({
  //       pathname: '/chat',
  //       params: {
  //         userId: targetSellerId,
  //       },
  //     });
  //   };

//   if (isLoading) {
//     return <LoadingUi />
//   }

//   if (isError || !product || Object.keys(product).length === 0) {
//     return <ErrorUi />
//   }

//   const validImages = product.images && product.images.length > 0 ? product.images : [];
//   return (
//     <SafeScreen>
//       <KeyboardAvoidingView
//         behavior={Platform.select({ ios: 'padding', default: 'height' })}
//         enabled={Platform.OS !== 'web'}
//         className="flex-1 bg-white"
//         keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
//       >
//         {/* Absolute Header Overlay */}
//         <View className="absolute top-12 right-0 left-0 z-10 px-6 pb-4 flex-row items-center justify-between">
//           <TouchableOpacity
//             className="bg-black/50 w-12 h-12 rounded-full items-center justify-center"
//             onPress={() => router.back()}
//             activeOpacity={0.7}
//           >
//             <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
//           </TouchableOpacity>

//           {!owner && (
//             <View className="flex-row items-center gap-3">
//               <TouchableOpacity
//                 className="bg-black/50 w-12 h-12 rounded-full items-center justify-center"
//                 onPress={handleToggleFavorite}
//                 activeOpacity={0.7}
//               >
//                 <Ionicons
//                   name={isFavorite ? 'heart' : 'heart-outline'}
//                   size={24}
//                   color={isFavorite ? '#EF4444' : '#FFFFFF'}
//                 />
//               </TouchableOpacity>

//               <TouchableOpacity
//                 className="bg-black/50 w-12 h-12 rounded-full items-center justify-center"
//                 onPress={() => openReportModal('Product', String(product._id))}
//                 activeOpacity={0.7}
//               >
//                 <Ionicons name="flag-outline" size={22} color="#FFFFFF" />
//               </TouchableOpacity>
//             </View>

//           )}
//         </View>

//         <ScrollView
//           style={{ flex: 1 }}
//           className="flex-1"
//           contentContainerStyle={{ flexGrow: 1, paddingBottom: 140 }}
//           showsVerticalScrollIndicator={Platform.OS === 'web'}
//           keyboardShouldPersistTaps="handled"
//         >
//           {/* Image Gallery */}
//           <View className="relative bg-gray-100 m-2">
//             {validImages.length > 0 ? (
//               <>
//                 <ScrollView
//                   horizontal
//                   pagingEnabled
//                   showsHorizontalScrollIndicator={Platform.OS === 'web'}
//                   onScroll={(e) => {
//                     const index = Math.round(e.nativeEvent.contentOffset.x / galleryWidth);
//                     setSelectedImageIndex(index);
//                   }}
//                   scrollEventThrottle={16}
//                 >
//                   {validImages.map((image: string, index: number) => (
//                     <TouchableOpacity
//                       key={index}
//                       activeOpacity={0.9}
//                       style={{ width: galleryWidth, height: galleryHeight }}
//                       onPress={() => {
//                         setSelectedImageIndex(index);
//                         setIsZoomVisible(true);
//                       }}
//                     >
//                       <Image
//                         source={{ uri: image }}
//                         style={{ width: galleryWidth, height: galleryHeight }}
//                         contentFit="cover"
//                       />
//                     </TouchableOpacity>
//                   ))}
//                 </ScrollView>

//                 <ImageView
//                   images={validImages.map((img: string) => ({ uri: img }))}
//                   imageIndex={selectedImageIndex}
//                   visible={isZoomVisible}
//                   onRequestClose={() => setIsZoomVisible(false)}
//                   doubleTapToZoomEnabled={true}
//                   swipeToCloseEnabled={true}
//                 />
//               </>
//             ) : (
//               <View
//                 style={{ width: galleryWidth, height: galleryHeight }}
//                 className="items-center justify-center bg-gray-200"
//               >
//                 <Ionicons name="image-outline" size={64} color="#9CA3AF" />
//               </View>
//             )}

//             {validImages.length > 1 && (
//               <View className="absolute bottom-4 left-0 right-0 flex-row justify-center gap-2">
//                 {validImages.map((_: any, index: number) => (
//                   <View
//                     key={index}
//                     className={`h-2 rounded-full ${index === selectedImageIndex ? 'bg-green-600 w-6' : 'bg-white/50 w-2'
//                       }`}
//                   />
//                 ))}
//               </View>
//             )}
//           </View>

//           {/* Product Info Content Wrapper */}
//           <View className="p-6">
//             {/* Badges: Category, Stocked Conditions, Status & Post Date */}
//             <View className="mb-3 flex-row items-center flex-wrap gap-2">
//               <View className="bg-green-50 px-3 py-1 rounded-full border border-green-100">
//                 <Text className="text-green-600 text-xs font-bold capitalize">
//                   {product.category}
//                   {product.productType ? ` • ${product.productType}` : ''}
//                 </Text>
//               </View>

//               {(() => {
//                 const conditionList =
//                   Array.isArray(product.conditions) && product.conditions.length > 0
//                     ? product.conditions
//                     : product.condition
//                       ? [product.condition]
//                       : [];

//                 return conditionList.map((cond) => (
//                   <View key={cond} className="bg-gray-100 px-3 py-1 rounded-full">
//                     <Text className="text-gray-700 text-xs font-semibold">{cond}</Text>
//                   </View>
//                 ));
//               })()}

//               <View
//                 className={`px-3 py-1 rounded-full ${product.isAvailable
//                   ? 'bg-emerald-50 border border-emerald-100'
//                   : 'bg-rose-50 border border-rose-100'
//                   }`}
//               >
//                 <Text
//                   className={`text-xs font-bold ${product.isAvailable ? 'text-emerald-600' : 'text-rose-600'
//                     }`}
//                 >
//                   {product.isAvailable ? 'Available' : 'Sold Out'}
//                 </Text>
//               </View>

//               {/* Localized Post Date Badge */}
//               {product.createdAt && (
//                 <View className="bg-blue-50 px-3 py-1 rounded-full border border-blue-100 flex-row items-center gap-1">
//                   <Ionicons name="calendar-outline" size={12} color="#2563EB" />
//                   <Text className="text-blue-600 text-xs font-medium">
//                     {new Date(product.createdAt).toLocaleDateString(undefined, {
//                       year: 'numeric',
//                       month: 'short',
//                       day: 'numeric',
//                     })}
//                   </Text>
//                 </View>
//               )}
//             </View>

//             {/* Geography Context Layout */}
//             <View className="flex-row items-center gap-2 bg-gray-50 p-3.5 rounded-xl mb-6 border border-gray-100/50">
//               <Ionicons name="location-outline" size={20} color="#4B5563" />
//               <Text className="text-gray-600 text-sm font-medium flex-1" numberOfLines={2}>
//                 {product.location}, {product.district} - {product.region}
//               </Text>
//             </View>

//             {/* Product Name */}
//             <Text className="text-gray-900 text-2xl font-bold mb-2">{product.name}</Text>

//             {/* Price (Supports Fixed Price, Price Range, and Contact for Price) */}
//             <View className="flex-row items-center mb-5">
//               <Text
//                 className={`text-3xl font-black ${product.priceType === 'contact' ? 'text-teal-700' : 'text-green-600'
//                   }`}
//               >
//                 {formatProductPrice(product)}
//               </Text>
//             </View>

//             {/* Seller Info & Follow Button (Renders for non-owners) */}
//             {!owner && Boolean(targetSellerId) && (
//               <View className="flex-row items-center justify-between bg-gray-50 border border-gray-100 rounded-2xl p-3.5 mb-5">
//                 <TouchableOpacity
//                   activeOpacity={0.75}
//                   onPress={() =>
//                     router.push({
//                       pathname: '/user/[id]',
//                       params: { id: String(targetSellerId) },
//                     })
//                   }
//                   className="flex-row items-center flex-1 pr-3"
//                 >
//                   <View className="w-11 h-11 rounded-full bg-gray-200 overflow-hidden items-center justify-center mr-3 shrink-0">
//                     {sellerObj?.profilePicture ? (
//                       <Image
//                         source={{ uri: sellerObj.profilePicture }}
//                         style={{ width: '100%', height: '100%' }}
//                         contentFit="cover"
//                       />
//                     ) : (
//                       <Ionicons name="person" size={20} color="#4B5563" />
//                     )}
//                   </View>

//                   <View className="flex-1">
//                     <View className="flex-row items-center gap-1">
//                       <Text className="text-sm font-bold text-gray-900" numberOfLines={1}>
//                         {sellerDisplayName}
//                       </Text>
//                       {sellerObj?.verified && (
//                         <Ionicons name="checkmark-circle" size={14} color="#2563EB" />
//                       )}
//                     </View>
//                     <Text className="text-xs text-gray-500 mt-0.5">
//                       {sellerFollowersCount}{' '}
//                       {sellerFollowersCount === 1 ? 'Follower' : 'Followers'}
//                     </Text>
//                   </View>
//                 </TouchableOpacity>

//                 <TouchableOpacity
//                   activeOpacity={0.8}
//                   disabled={isTogglingSeller}
//                   onPress={() => toggleFollow(String(targetSellerId))}
//                   className={`px-4 py-2 rounded-xl border ${isFollowingSeller
//                     ? 'bg-gray-100 border-gray-200'
//                     : 'bg-gray-900 border-gray-900'
//                     }`}
//                 >
//                   {isTogglingSeller ? (
//                     <ActivityIndicator
//                       size="small"
//                       color={isFollowingSeller ? '#111827' : '#FFFFFF'}
//                     />
//                   ) : (
//                     <Text
//                       className={`text-xs font-bold ${isFollowingSeller ? 'text-gray-800' : 'text-white'
//                         }`}
//                     >
//                       {isFollowingSeller ? 'Following' : 'Follow'}
//                     </Text>
//                   )}
//                 </TouchableOpacity>
//               </View>
//             )}

//             {/* Dynamic Category Specifications */}
//             <View className="mb-5">
//               <ProductSpecificationsCard product={product} />
//             </View>

//             {/* Description */}
//             <View className="mb-6">
//               <Text className="text-base font-bold text-gray-900 mb-2">Description</Text>
//               <Text className="text-sm text-gray-700 leading-6 bg-gray-50 p-4 rounded-2xl border border-gray-100">
//                 {product.description}
//               </Text>
//             </View>

//             {/* Quick Seller Actions: Request Callback & Make an Offer */}
//             {!owner && product.isAvailable && (
//               <View className="flex-row items-center gap-3 mb-6">
//                 <TouchableOpacity
//                   onPress={handleCallMeBackEmit}
//                   activeOpacity={0.8}
//                   className="flex-1 flex-row items-center justify-center py-3 px-3 rounded-xl bg-blue-50 border border-blue-200"
//                 >
//                   <Ionicons name="call-outline" size={17} color="#2563EB" />
//                   <Text className="text-blue-700 font-bold text-xs ml-1.5">
//                     Request Callback
//                   </Text>
//                 </TouchableOpacity>

//                 <TouchableOpacity
//                   onPress={handleOfferPrompt}
//                   activeOpacity={0.8}
//                   className="flex-1 flex-row items-center justify-center py-3 px-3 rounded-xl bg-amber-50 border border-amber-200"
//                 >
//                   <Ionicons name="pricetag-outline" size={17} color="#D97706" />
//                   <Text className="text-amber-700 font-bold text-xs ml-1.5">
//                     Make an Offer
//                   </Text>
//                 </TouchableOpacity>
//               </View>
//             )}

//             {/* Product Reviews Section */}
//             <View className="mb-6">
//               <ItemReviewsSection
//                 targetId={String(product._id)}
//                 targetType="Product"
//                 averageRating={product.averageRating || 0}
//                 totalReviewsCount={product.totalReviews || 0}
//                 isOwner={owner}
//               />
//             </View>


//             {/* Product Comments / Q&A Section */}
//             {!owner && (
//                 <View className="mb-6">
//               <ProductComments productId={String(product._id)} />
//             </View>
//             )}
           

//             {/* Related Listings Section */}
//             {relatedProducts.length > 0 && (
//               <View className="mt-2">
//                 <View className="flex-row items-center justify-between mb-3">
//                   <Text className="text-base font-extrabold text-gray-900">
//                     Related Listings
//                   </Text>

//                   <TouchableOpacity
//                     onPress={() =>
//                       setRelatedViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))
//                     }
//                     activeOpacity={0.75}
//                     accessibilityLabel={`Switch to ${relatedViewMode === 'grid' ? 'list' : 'grid'} view`}
//                     className="flex-row items-center gap-1.5 bg-gray-100 px-3 py-1.5 rounded-lg border border-gray-200/70"
//                   >
//                     <Ionicons
//                       name={relatedViewMode === 'grid' ? 'list-outline' : 'grid-outline'}
//                       size={16}
//                       color="#111827"
//                     />
//                   </TouchableOpacity>
//                 </View>

//                 <View
//                   className={
//                     relatedViewMode === 'grid'
//                       ? 'flex-row flex-wrap justify-between'
//                       : 'space-y-3'
//                   }
//                 >
//                   {relatedProducts.map((relItem) => (
//                     <RelatedProductCard
//                       key={relItem._id}
//                       item={relItem}
//                       viewMode={relatedViewMode}
//                       onPress={() =>
//                         router.push({
//                           pathname: '/product/[id]',
//                           params: {
//                             id: relItem._id,
//                             sellerID:
//                               typeof relItem.seller === 'object'
//                                 ? relItem.seller?._id
//                                 : relItem.seller,
//                           },
//                         })
//                       }
//                     />
//                   ))}
//                 </View>
//               </View>
//             )}
//           </View>
//         </ScrollView>

//         {/* Bottom Sticky Action Bar */}
//         <View className="absolute bottom-0 left-0 right-0 pb-14 bg-white border-t border-gray-100 px-5 py-3.5 flex-row items-center gap-2.5">
//           {owner ? (
//             <>
//               <TouchableOpacity
//                 activeOpacity={0.85}
//                 onPress={() =>
//                   router.push({
//                     pathname: '/sell' as any,
//                     params: { productData: JSON.stringify(product) },
//                   })
//                 }
//                 className="flex-1 bg-gray-900 py-3.5 rounded-xl flex-row items-center justify-center gap-2"
//               >
//                 <Ionicons name="create-outline" size={18} color="#FFFFFF" />
//                 <Text className="text-white font-bold text-sm">Edit Listing</Text>
//               </TouchableOpacity>

//               <TouchableOpacity
//                 activeOpacity={0.85}
//                 disabled={toggleMutation.isPending}
//                 onPress={handleStatusUpdate}
//                 className={`flex-1 py-3.5 rounded-xl flex-row items-center justify-center gap-2 ${product.isAvailable ? 'bg-amber-600' : 'bg-emerald-600'
//                   }`}
//               >
//                 {toggleMutation.isPending ? (
//                   <ActivityIndicator size="small" color="#FFFFFF" />
//                 ) : (
//                   <>
//                     <Ionicons
//                       name={
//                         product.isAvailable
//                           ? 'checkmark-done-outline'
//                           : 'refresh-outline'
//                       }
//                       size={18}
//                       color="#FFFFFF"
//                     />
//                     <Text className="text-white font-bold text-sm">
//                       {product.isAvailable ? 'Mark as Sold' : 'Relist Item'}
//                     </Text>
//                   </>
//                 )}
//               </TouchableOpacity>
//             </>
//           ) : (
//             <>
//               <TouchableOpacity
//                 activeOpacity={0.85}
//                 onPress={handleCallSeller}
//                 className="flex-1 bg-gray-900 py-3.5 rounded-xl flex-row items-center justify-center gap-1.5"
//               >
//                 <Ionicons name="call" size={18} color="#FFFFFF" />
//                 <Text className="text-white font-bold text-sm">Call</Text>
//               </TouchableOpacity>

//               <TouchableOpacity
//                 activeOpacity={0.85}
//                 onPress={handleWhatsAppSeller}
//                 className="flex-1 bg-green-600 py-3.5 rounded-xl flex-row items-center justify-center gap-1.5"
//               >
//                 <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
//                 <Text className="text-white font-bold text-sm">WhatsApp</Text>
//               </TouchableOpacity>

              // {product.priceType !== 'contact' && (
              //   <TouchableOpacity
              //     activeOpacity={0.85}
              //     onPress={handleChatProvider}
              //     className="flex-1 bg-blue-600 py-3.5 rounded-xl flex-row items-center justify-center gap-1.5"
              //   >
              //     <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
              //     <Text className="text-white font-bold text-sm">Chat</Text>
              //   </TouchableOpacity>
              // )}
//             </>
//           )}
//         </View>

        // {/* Make Offer Dialogue */}
        // <OfferDialog
        //   visible={promptVisible}
        //   onClose={() => setPromptVisible(false)}
        //   onSubmit={handleOfferSubmit}
        // />

//       </KeyboardAvoidingView>
//     </SafeScreen>
//   );
// };

// export default ProductDetailsScreen;
