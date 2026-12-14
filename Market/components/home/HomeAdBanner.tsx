import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  Linking,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { usePublicAds } from '../../hooks/useAds';
import { api } from '../../lib/api';

export interface HomeAdItem {
  id: string;
  title: string;
  subtitle?: string;
  ctaText?: string;
  imageUrl?: string;
  backgroundColor?: string;
  badgeText?: string;
  targetRoute?: string;
  externalUrl?: string;
}

interface HomeAdBannerProps {
  ads?: HomeAdItem[];
  autoPlayInterval?: number;
  onPressAd?: (ad: HomeAdItem) => void;
}

const DEFAULT_ADS: HomeAdItem[] = [
  {
    id: 'promo-1',
    badgeText: 'Sell Fast',
    title: 'Post Your Ad in Seconds',
    subtitle: 'Reach thousands of buyers across Ghana for free.',
    ctaText: 'Post Ad',
    backgroundColor: '#16A34A',
    targetRoute: '/(tabs)/sell',
  },
  {
    id: 'promo-2',
    badgeText: 'Featured',
    title: 'Boost Your Listing to the Top',
    subtitle: 'Get up to 5x more views across Accra & nationwide.',
    ctaText: 'Promote Now',
    backgroundColor: '#1D4ED8',
    targetRoute: '/(tabs)/sell',
  },
  {
    id: 'promo-3',
    badgeText: 'Services',
    title: 'Hire Verified Local Pros',
    subtitle: 'Electricians, plumbers, designers & mechanics near you.',
    ctaText: 'Explore Services',
    backgroundColor: '#0F766E',
    targetRoute: '/(tabs)/services',
  },
  {
    id: 'promo-4',
    badgeText: 'Hiring',
    title: 'Post a Job & Hire Fast',
    subtitle: 'Reach qualified candidates across Ghana today.',
    ctaText: 'Post Job',
    backgroundColor: '#4338CA',
    targetRoute: '/(tabs)/jobs', // swap to your direct post-job route (e.g. '/post-job') if you have one
  },
];


export default function HomeAdBanner({
  ads,
  autoPlayInterval = 4500,
  onPressAd,
}: HomeAdBannerProps) {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const flatListRef = useRef<FlatList<HomeAdItem>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isUserInteracting, setIsUserInteracting] = useState(false);

  const horizontalPadding = 32; // px-4 on each side
  const cardWidth = Math.max(260, windowWidth - horizontalPadding);

  const { data: liveAds } = usePublicAds();

  const mappedLiveAds: HomeAdItem[] = (liveAds || []).map((ad) => ({
    id: ad._id,
    title: ad.title,
    subtitle: ad.subtitle,
    badgeText: ad.badgeText,
    ctaText: ad.ctaText,
    imageUrl: ad.imageUrl,
    backgroundColor: ad.backgroundColor,
    targetRoute: ad.targetRoute,
    externalUrl: ad.externalUrl,
  }));

  const activeAds: HomeAdItem[] =
    ads ?? [...mappedLiveAds, ...DEFAULT_ADS];




  useEffect(() => {
    setActiveIndex(0);
    flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [activeAds.length]);

  useEffect(() => {
    if (activeAds.length <= 1 || isUserInteracting) return;

    const interval = setInterval(() => {
      setActiveIndex((prev) => {
        const nextIndex = (prev + 1) % activeAds.length;
        flatListRef.current?.scrollToIndex({
          index: nextIndex,
          animated: true,
        });
        return nextIndex;
      });
    }, autoPlayInterval);

    return () => clearInterval(interval);
  }, [activeAds.length, autoPlayInterval, isUserInteracting]);

  if (!activeAds || activeAds.length === 0) return null;

  const handleAdPress = async (ad: HomeAdItem) => {
    if (!ad.id.startsWith('promo-')) {
      api.post(`/ads/${ad.id}/click`).catch(() => { });
    }

    if (onPressAd) {
      onPressAd(ad);
      return;
    }

    if (ad.externalUrl) {
      const canOpen = await Linking.canOpenURL(ad.externalUrl);
      if (canOpen) {
        await Linking.openURL(ad.externalUrl);
      }
      return;
    }

    if (ad.targetRoute) {
      router.push(ad.targetRoute as any);
    }
  };

  const handleMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const newIndex = Math.round(offsetX / cardWidth);
    if (newIndex >= 0 && newIndex < activeAds.length) {
      setActiveIndex(newIndex);
    }
    setIsUserInteracting(false);
  };

  return (
    <View className="w-full px-4 my-1.5">
      <FlatList
        ref={flatListRef}
        data={activeAds}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth}
        decelerationRate="fast"
        onScrollBeginDrag={() => setIsUserInteracting(true)}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        getItemLayout={(_, index) => ({
          length: cardWidth,
          offset: cardWidth * index,
          index,
        })}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => handleAdPress(item)}
            style={{
              width: cardWidth,
              height: 148,
              backgroundColor: item.backgroundColor || '#1E40AF',
            }}
            className="rounded-2xl overflow-hidden flex-row items-center justify-between p-4 relative"
          >
            {item.imageUrl ? (
              <>
                <Image
                  source={{ uri: item.imageUrl }}
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                  resizeMode="cover"
                />
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(15, 23, 42, 0.52)',
                  }}
                />
              </>
            ) : null}

            <View className="flex-1 pr-3 z-10">
              <View className="flex-row items-center gap-1.5 mb-1.5">
                <View className="bg-white/20 px-2 py-0.5 rounded-md">
                  <Text className="text-[10px] font-bold uppercase tracking-wider text-white">
                    {item.badgeText || 'Sponsored'}
                  </Text>
                </View>
              </View>

              <Text className="text-white text-base font-extrabold leading-5" numberOfLines={2}>
                {item.title}
              </Text>

              {item.subtitle ? (
                <Text className="text-blue-100 text-xs mt-1 leading-4" numberOfLines={2}>
                  {item.subtitle}
                </Text>
              ) : null}

              {item.ctaText ? (
                <View className="self-start mt-2.5 bg-white px-3 py-1 rounded-full flex-row items-center gap-1">
                  <Text className="text-gray-900 text-xs font-bold">{item.ctaText}</Text>
                  <Ionicons name="arrow-forward" size={12} color="#111827" />
                </View>
              ) : null}
            </View>

            {!item.imageUrl && (
              <View className="w-16 h-16 rounded-2xl bg-white/15 items-center justify-center">
                <Ionicons name="megaphone-outline" size={30} color="#FFFFFF" />
              </View>
            )}
          </TouchableOpacity>
        )}
      />

      {activeAds.length > 1 && (
        <View className="flex-row items-center justify-center gap-1.5 mt-2">
          {activeAds.map((ad, idx) => (
            <View
              key={ad.id}
              className={`h-1.5 rounded-full ${idx === activeIndex ? 'w-5 bg-blue-600' : 'w-1.5 bg-gray-300'
                }`}
            />
          ))}
        </View>
      )}
    </View>
  );
}
