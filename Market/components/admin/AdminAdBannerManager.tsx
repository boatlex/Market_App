import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AdBannerItem, CreateAdPayload } from '../../hooks/useAds';
import { usePromoSelection } from '../../hooks/usePromoSelection';
import { usePaystackPromo } from '../../hooks/usePaystackPromo';
import { ListingPromoSelector } from '../promo/ListingPromoSelecter';
import { PaystackCheckoutModal } from '../promo/PaystackCheckoutModal';
import { useAuth } from '../../contexts/authContext';

const COLOR_SWATCHES = ['#1D4ED8', '#0F766E', '#4338CA', '#B91C1C', '#111827'];

interface AdminCreateAdFormProps {
  onSubmit: (payload: CreateAdPayload) => Promise<any>;
  isSubmitting: boolean;
  /** Allows admin to post free internal banners ('none'), while enforcing payment for Regular/Premium */
  isAdminFreeBypass?: boolean;
}

export const AdminCreateAdForm = ({
  onSubmit,
  isSubmitting,
  isAdminFreeBypass = true,
}: AdminCreateAdFormProps) => {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('Sponsored');
  const [ctaText, setCtaText] = useState('Learn More');
  const [linkInput, setLinkInput] = useState('');
  const [backgroundColor, setBackgroundColor] = useState('#1D4ED8');
  const [pickedImage, setPickedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);

  const {
    promoTier,
    promoDays,
    totalPromoCost,
    isPromoPaid,
    paymentReference,
    isPostBlockedByPromo,
    selectTier,
    selectDays,
    clearPromo,
    markPromoPaid,
  } = usePromoSelection('advert', isAdminFreeBypass);

  const {
    payForPromo,
    isProcessing: isProcessingPayment,
    checkoutUrl,
    verifyAndComplete,
    closeCheckout,
  } = usePaystackPromo((verifiedRef) => {
    // Handles same-tab redirect fallback on web
    markPromoPaid(verifiedRef);
  });

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: Platform.OS !== 'web',
      aspect: [5, 2],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      setPickedImage(result.assets[0]);
    }
  };

  const handlePayForAdvert = () => {
    if (promoTier === 'none') return;

    if (!title.trim()) {
      const msg = 'Please enter an advertisement headline before paying.';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Missing Title', msg);
      return;
    }

    payForPromo(
      {
        email: user?.email || '',
        amountGhs: totalPromoCost,
        listingType: 'advert',
        promoTier,
        promoDays,
      },
      (reference) => {
        markPromoPaid(reference);
      }
    );
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      const msg = 'Please enter an advertisement headline.';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Missing Title', msg);
      return;
    }

    if (isPostBlockedByPromo) {
      const msg = `Please complete the GHS ${totalPromoCost} payment for your ${promoDays}-day advert package first.`;
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Payment Required', msg);
      return;
    }

    const trimmedLink = linkInput.trim();
    const isExternal =
      trimmedLink.startsWith('http://') || trimmedLink.startsWith('https://');
    try {
      await onSubmit({
        title: title.trim(),
        subtitle: subtitle.trim(),
        badgeText: badgeText.trim() || 'Sponsored',
        ctaText: ctaText.trim() || 'Learn More',
        backgroundColor,
        durationDays: promoTier === 'none' ? undefined : String(promoDays),
        promoTier,
        promoDays: promoTier === 'none' ? undefined : promoDays,
        paymentReference: paymentReference || undefined,
        externalUrl: isExternal ? trimmedLink : undefined,
        targetRoute: !isExternal && trimmedLink ? trimmedLink : undefined,
        imageAsset: pickedImage,
      });

      setTitle('');
      setSubtitle('');
      setLinkInput('');
      setPickedImage(null);
      clearPromo();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to publish advertisement.';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Publish Error', msg);
    }
  }

  return (
    <View className="bg-white border border-gray-200 rounded-2xl p-4 md:p-6 mb-4">
      <Text className="text-base md:text-lg font-bold text-gray-900 mb-3">
        Create Home Screen Ad
      </Text>

      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="Headline (e.g. Summer Electronics Sale)"
        placeholderTextColor="#9CA3AF"
        className="bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 mb-2.5"
      />

      <TextInput
        value={subtitle}
        onChangeText={setSubtitle}
        placeholder="Short description (optional)"
        placeholderTextColor="#9CA3AF"
        className="bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 mb-2.5"
      />

      <View className="flex-row gap-2 mb-2.5">
        <TextInput
          value={badgeText}
          onChangeText={setBadgeText}
          placeholder="Badge (e.g. Sponsored)"
          placeholderTextColor="#9CA3AF"
          className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-900"
        />
        <TextInput
          value={ctaText}
          onChangeText={setCtaText}
          placeholder="Button (e.g. Shop Now)"
          placeholderTextColor="#9CA3AF"
          className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-900"
        />
      </View>

      <TextInput
        value={linkInput}
        onChangeText={setLinkInput}
        placeholder="Link: https://... OR app route like /(tabs)/services"
        placeholderTextColor="#9CA3AF"
        autoCapitalize="none"
        className="bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 mb-3"
      />

      {/* Image Picker + Color Swatches */}
      <View className="flex-row items-center justify-between mb-3">
        <TouchableOpacity
          onPress={handlePickImage}
          className="flex-row items-center gap-1.5 bg-blue-50 border border-blue-200 px-3 py-2 rounded-xl"
        >
          <Ionicons name="image-outline" size={16} color="#2563EB" />
          <Text className="text-xs font-bold text-blue-700">
            {pickedImage ? 'Change Banner Image' : 'Upload Banner Image'}
          </Text>
        </TouchableOpacity>

        <View className="flex-row items-center gap-1.5">
          {COLOR_SWATCHES.map((hex) => (
            <TouchableOpacity
              key={hex}
              onPress={() => setBackgroundColor(hex)}
              style={{ backgroundColor: hex }}
              className={`w-6 h-6 rounded-full ${backgroundColor === hex ? 'border-2 border-gray-900' : ''
                }`}
            />
          ))}
        </View>
      </View>

      {pickedImage && (
        <View className="mb-3 relative">
          <Image
            source={{ uri: pickedImage.uri }}
            className="w-full h-24 rounded-xl bg-gray-100"
            resizeMode="cover"
          />
          <TouchableOpacity
            onPress={() => setPickedImage(null)}
            className="absolute top-1.5 right-1.5 bg-black/60 rounded-full p-1"
          >
            <Ionicons name="close" size={14} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}

      {/* Advert Tier (Regular / Premium), Duration (7, 14, 30 Days) & Paystack Gate */}
      <ListingPromoSelector
        listingType="advert"
        promoTier={promoTier}
        promoDays={promoDays}
        isPromoPaid={isPromoPaid}
        isProcessingPayment={isProcessingPayment}
        allowFreePost={isAdminFreeBypass}
        onSelectTier={selectTier}
        onClearPromo={clearPromo}
        onSelectDays={selectDays}
        onPayPress={handlePayForAdvert}
      />

      <TouchableOpacity
        disabled={isSubmitting || isPostBlockedByPromo}
        onPress={handleCreate}
        className={`py-3.5 rounded-xl items-center justify-center ${isPostBlockedByPromo ? 'bg-gray-300' : 'bg-blue-600'
          }`}
      >
        {isSubmitting ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text className="text-white text-sm font-bold">
            {isPostBlockedByPromo
              ? `Pay GHS ${totalPromoCost} Above to Publish`
              : 'Publish Advertisement'}
          </Text>
        )}
      </TouchableOpacity>

      <PaystackCheckoutModal
        checkoutUrl={checkoutUrl}
        onSuccessRedirect={verifyAndComplete}
        onClose={closeCheckout}
      />
    </View>
  );
}

interface AdminAdCardProps {
  ad: AdBannerItem;
  onToggle: (adId: string) => void;
  isToggling: boolean;
  onDelete: (adId: string) => void;
  isDeleting: boolean;
}

export const AdminAdCard = ({
  ad,
  onToggle,
  isToggling,
  onDelete,
  isDeleting,
}: AdminAdCardProps) => {
  const isExpired = ad.expiresAt ? new Date(ad.expiresAt) <= new Date() : false;

  const confirmDelete = () => {
    const msg = `Delete advertisement "${ad.title}"?`;
    if (Platform.OS === 'web') {
      if (window.confirm(msg)) onDelete(ad._id);
      return;
    }
    Alert.alert('Delete Ad', msg, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(ad._id) },
    ]);
  };

  return (
    <View className="bg-white border border-gray-200 rounded-2xl p-3 mb-2.5">
      <View className="flex-row items-center gap-3">
        {ad.imageUrl ? (
          <Image
            source={{ uri: ad.imageUrl }}
            className="w-16 h-14 rounded-xl bg-gray-100"
            resizeMode="cover"
          />
        ) : (
          <View
            style={{ backgroundColor: ad.backgroundColor || '#1D4ED8' }}
            className="w-16 h-14 rounded-xl items-center justify-center px-1"
          >
            <Text className="text-[10px] font-bold text-white text-center" numberOfLines={2}>
              {ad.badgeText || 'AD'}
            </Text>
          </View>
        )}

        <View className="flex-1">
          <View className="flex-row items-center gap-1.5 flex-wrap">
            <Text className="text-sm font-bold text-gray-900" numberOfLines={1}>
              {ad.title}
            </Text>
            <View
              className={`px-2 py-0.5 rounded-full ${isExpired
                  ? 'bg-red-100'
                  : ad.isActive
                    ? 'bg-emerald-100'
                    : 'bg-gray-100'
                }`}
            >
              <Text
                className={`text-[10px] font-bold ${isExpired
                    ? 'text-red-700'
                    : ad.isActive
                      ? 'text-emerald-700'
                      : 'text-gray-600'
                  }`}
              >
                {isExpired ? 'Expired' : ad.isActive ? 'Active' : 'Paused'}
              </Text>
            </View>
          </View>

          {!!ad.subtitle && (
            <Text className="text-xs text-gray-500 mt-0.5" numberOfLines={1}>
              {ad.subtitle}
            </Text>
          )}

          {ad.expiresAt && (
            <Text className="text-[11px] text-gray-400 mt-0.5">
              Expires: {new Date(ad.expiresAt).toLocaleDateString()}
            </Text>
          )}
        </View>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => onToggle(ad._id)}
            disabled={isToggling || isExpired}
            className={`px-2.5 py-1.5 rounded-lg ${isExpired ? 'bg-gray-50 opacity-50' : 'bg-gray-100'
              }`}
          >
            {isToggling ? (
              <ActivityIndicator size="small" color="#111827" />
            ) : (
              <Text className="text-xs font-semibold text-gray-800">
                {ad.isActive ? 'Pause' : 'Activate'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={confirmDelete}
            disabled={isDeleting}
            className="p-1.5 rounded-lg bg-red-50"
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color="#DC2626" />
            ) : (
              <Ionicons name="trash-outline" size={16} color="#DC2626" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};


