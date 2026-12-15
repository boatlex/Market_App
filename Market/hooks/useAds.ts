import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../lib/api';

export interface AdBannerItem {
  _id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  ctaText?: string;
  imageUrl?: string;
  backgroundColor?: string;
  targetRoute?: string;
  externalUrl?: string;
  promoTier?: 'none' | 'regular' | 'premium';
  paymentReference?: string | null;
  priority: number;
  isActive: boolean;
  startsAt?: string | null;
  expiresAt?: string | null;
  clicks: number;
  createdAt: string;
}


export interface CreateAdPayload {
  title: string;
  subtitle?: string;
  badgeText?: string;
  ctaText?: string;
  backgroundColor?: string;
  durationDays?: string;
  promoTier?: 'none' | 'regular' | 'premium';
  promoDays?: 7 | 14 | 30;
  paymentReference?: string;
  externalUrl?: string;
  targetRoute?: string;
  imageAsset?: ImagePicker.ImagePickerAsset | null;
}


const showCrossPlatformAlert = (title: string, message: string) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}: ${message}`);
  } else {
    Alert.alert(title, message);
  }
};

export const usePublicAds = () => {
  return useQuery<AdBannerItem[]>({
    queryKey: ['public-ads'],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; ads: AdBannerItem[] }>('/ads');
      return data.ads || [];
    },
    staleTime: 1000 * 60 * 2,
  });
};

export const useAdminAds = (enabled = true) => {
  const queryClient = useQueryClient();

  const adsQuery = useQuery<AdBannerItem[]>({
    queryKey: ['admin-ads'],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; ads: AdBannerItem[] }>('/admin/ads');
      return data.ads || [];
    },
    enabled,
  });

  const createAdMutation = useMutation({
    mutationFn: async (input: FormData | CreateAdPayload) => {
      let formData: FormData;

      if (typeof FormData !== 'undefined' && input instanceof FormData) {
        formData = input;
      } else {
        const payload = input as CreateAdPayload;
        formData = new FormData();
        formData.append('title', payload.title.trim());
        if (payload.subtitle) formData.append('subtitle', payload.subtitle.trim());
        formData.append('badgeText', payload.badgeText?.trim() || 'Sponsored');
        formData.append('ctaText', payload.ctaText?.trim() || 'Learn More');
        formData.append('backgroundColor', payload.backgroundColor || '#1D4ED8');
        if (payload.durationDays) formData.append('durationDays', payload.durationDays);
        if (payload.promoTier) formData.append('promoTier', payload.promoTier);
        if (payload.promoDays) formData.append('promoDays', String(payload.promoDays));
        if (payload.paymentReference) formData.append('paymentReference', payload.paymentReference);
        if (payload.targetRoute) formData.append('targetRoute', payload.targetRoute.trim());
        if (payload.externalUrl) formData.append('externalUrl', payload.externalUrl.trim());

        if (payload.imageAsset) {
          const asset = payload.imageAsset;
          const fileName = asset.fileName || `ad-banner-${Date.now()}.jpg`;
          const mimeType = asset.mimeType || 'image/jpeg';

          if (Platform.OS === 'web') {
            // Prefer native Web File if Expo provides it; otherwise convert blob/data URI to File
            const webFile = (asset as any).file;
            if (webFile instanceof File) {
              formData.append('image', webFile, webFile.name || fileName);
            } else {
              const response = await fetch(asset.uri);
              const blob = await response.blob();
              const file = new File([blob], fileName, { type: blob.type || mimeType });
              formData.append('image', file);
            }
          } else {
            // iOS & Android native FormData file descriptor
            formData.append('image', {
              uri:
                Platform.OS === 'android' && !asset.uri.startsWith('file://') && !asset.uri.startsWith('content://')
                  ? `file://${asset.uri}`
                  : asset.uri,
              name: fileName,
              type: mimeType,
            } as any);
          }
        }
      }

      const { data } = await api.post('/admin/ads', formData, {
        headers:
          Platform.OS === 'web'
            ? undefined // Browser sets exact multipart boundary automatically
            : { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ads'] });
      queryClient.invalidateQueries({ queryKey: ['public-ads'] });
      showCrossPlatformAlert('Success', 'Advertisement published!');
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to create advertisement.';
      showCrossPlatformAlert('Upload Failed', msg);
    },
  });

  const toggleAdMutation = useMutation({
    mutationFn: async (adId: string) => {
      const { data } = await api.patch(`/admin/ads/${adId}/toggle`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ads'] });
      queryClient.invalidateQueries({ queryKey: ['public-ads'] });
    },
  });

  const deleteAdMutation = useMutation({
    mutationFn: async (adId: string) => {
      const { data } = await api.delete(`/admin/ads/${adId}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ads'] });
      queryClient.invalidateQueries({ queryKey: ['public-ads'] });
    },
  });

  return {
    ads: adsQuery.data || [],
    isLoadingAds: adsQuery.isLoading,
    refetchAds: adsQuery.refetch,
    createAd: createAdMutation.mutateAsync,
    isCreatingAd: createAdMutation.isPending,
    toggleAd: toggleAdMutation.mutate,
    isTogglingAd: toggleAdMutation.isPending,
    togglingAdId: toggleAdMutation.isPending ? toggleAdMutation.variables : null,
    deleteAd: deleteAdMutation.mutate,
    isDeletingAd: deleteAdMutation.isPending,
    deletingAdId: deleteAdMutation.isPending ? deleteAdMutation.variables : null,
  };
};
