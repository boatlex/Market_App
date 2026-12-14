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

const COLOR_SWATCHES = ['#1D4ED8', '#0F766E', '#4338CA', '#B91C1C', '#111827'];
const DURATION_OPTIONS = [
  { label: 'No Expiry', value: '' },
  { label: '7 Days', value: '7' },
  { label: '14 Days', value: '14' },
  { label: '30 Days', value: '30' },
];

interface AdminCreateAdFormProps {
  onSubmit: (payload: CreateAdPayload) => Promise<any>;
  isSubmitting: boolean;
}

export function AdminCreateAdForm({ onSubmit, isSubmitting }: AdminCreateAdFormProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('Sponsored');
  const [ctaText, setCtaText] = useState('Learn More');
  const [linkInput, setLinkInput] = useState('');
  const [backgroundColor, setBackgroundColor] = useState('#1D4ED8');
  const [durationDays, setDurationDays] = useState('14');
  const [pickedImage, setPickedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: Platform.OS !== 'web',
      aspect:[5,2],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      setPickedImage(result.assets[0]);
    }
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      const msg = 'Please enter an advertisement headline.';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Missing Title', msg);
      return;
    }

    const trimmedLink = linkInput.trim();
    const isExternal =
      trimmedLink.startsWith('http://') || trimmedLink.startsWith('https://');

    await onSubmit({
      title: title.trim(),
      subtitle: subtitle.trim(),
      badgeText: badgeText.trim() || 'Sponsored',
      ctaText: ctaText.trim() || 'Learn More',
      backgroundColor,
      durationDays: durationDays || undefined,
      externalUrl: isExternal ? trimmedLink : undefined,
      targetRoute: !isExternal && trimmedLink ? trimmedLink : undefined,
      imageAsset: pickedImage,
    });

    setTitle('');
    setSubtitle('');
    setLinkInput('');
    setPickedImage(null);
  };

  return (
    <View className="bg-white border border-gray-200 rounded-2xl p-4 mb-4">
      <Text className="text-base font-bold text-gray-900 mb-3">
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
              className={`w-6 h-6 rounded-full ${
                backgroundColor === hex ? 'border-2 border-gray-900' : ''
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

      {/* Duration Pills */}
      <View className="flex-row items-center gap-1.5 mb-3 flex-wrap">
        <Text className="text-xs font-semibold text-gray-600 mr-1">Run for:</Text>
        {DURATION_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.label}
            onPress={() => setDurationDays(opt.value)}
            className={`px-2.5 py-1 rounded-lg border ${
              durationDays === opt.value
                ? 'bg-gray-900 border-gray-900'
                : 'bg-gray-50 border-gray-200'
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                durationDays === opt.value ? 'text-white' : 'text-gray-700'
              }`}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        disabled={isSubmitting}
        onPress={handleCreate}
        className="bg-blue-600 py-3 rounded-xl items-center justify-center"
      >
        {isSubmitting ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text className="text-white text-sm font-bold">Publish Advertisement</Text>
        )}
      </TouchableOpacity>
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

export function AdminAdCard({
  ad,
  onToggle,
  isToggling,
  onDelete,
  isDeleting,
}: AdminAdCardProps) {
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
            className="w-16 h-14 rounded-xl items-center justify-center"
          >
            <Ionicons name="megaphone-outline" size={22} color="#FFFFFF" />
          </View>
        )}

        <View className="flex-1">
          <View className="flex-row items-center gap-1.5 flex-wrap">
            <Text className="text-sm font-bold text-gray-900 flex-shrink" numberOfLines={1}>
              {ad.title}
            </Text>
            <View
              className={`px-2 py-0.5 rounded-md ${
                isExpired
                  ? 'bg-gray-100'
                  : ad.isActive
                  ? 'bg-emerald-100'
                  : 'bg-amber-100'
              }`}
            >
              <Text
                className={`text-[10px] font-bold ${
                  isExpired
                    ? 'text-gray-600'
                    : ad.isActive
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {isExpired ? 'Expired' : ad.isActive ? 'Live' : 'Paused'}
              </Text>
            </View>
          </View>

          <Text className="text-xs text-gray-500 mt-0.5" numberOfLines={1}>
            {ad.externalUrl || ad.targetRoute || 'No link attached'}
          </Text>

          <Text className="text-[11px] text-gray-400 mt-0.5">
            {ad.clicks ?? 0} clicks
            {ad.expiresAt
              ? ` • Ends ${new Date(ad.expiresAt).toLocaleDateString()}`
              : ' • No expiry'}
          </Text>
        </View>

        <View className="flex-row items-center gap-1.5">
                <TouchableOpacity
            disabled={isToggling || isDeleting}
            onPress={() => onToggle(ad._id)}
            className={`px-2.5 py-2 rounded-xl ${
              ad.isActive ? 'bg-amber-50' : 'bg-emerald-600'
            }`}
          >
            {isToggling ? (
              <ActivityIndicator
                size="small"
                color={ad.isActive ? '#D97706' : '#FFFFFF'}
              />
            ) : (
              <Text
                className={`text-xs font-bold ${
                  ad.isActive ? 'text-amber-700' : 'text-white'
                }`}
              >
                {ad.isActive ? 'Pause' : 'Activate'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            disabled={isToggling || isDeleting}
            onPress={confirmDelete}
            className="w-9 h-9 rounded-xl bg-red-50 items-center justify-center"
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color="#DC2626" />
            ) : (
              <Ionicons name="trash-outline" size={18} color="#DC2626" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

