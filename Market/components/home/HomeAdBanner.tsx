import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { usePublicAds } from '../../hooks/useAds';
import { api } from '../../lib/api';
import { useAuth } from '../../contexts/authContext';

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
  promoTier?: 'none' | 'regular' | 'premium';
}

interface HomeAdBannerProps {
  ads?: HomeAdItem[];
  /** 'home' shows Premium + house ads only; 'feed' shows Premium + Regular + house ads */
  placement?: 'home' | 'feed';
  autoPlayInterval?: number;
  onPressAd?: (ad: HomeAdItem) => void;
}

const DEFAULT_ADS: HomeAdItem[] = [
  {
    id: 'promo-1',
    badgeText: 'Sell Fast',
    title: 'Post Your Ad in Seconds',
    subtitle: 'Reach thousands of buyers across Ghana.',
    ctaText: 'Post Ad',
    backgroundColor: '#16A34A',
    targetRoute: '/(tabs)/sell',
    promoTier: 'none',
  },
  {
    id: 'promo-2',
    badgeText: 'Get Job',
    title: 'Boost Your Listing to the Top',
    subtitle: 'Reach potential employers across the country.',
    ctaText: 'Promote Now',
    backgroundColor: '#1D4ED8',
    targetRoute: '/apply-for-job',
    promoTier: 'none',
  },
  {
    id: 'promo-3',
    badgeText: 'Services',
    title: 'Hire Verified Local Pros',
    subtitle: 'Electricians, plumbers, designers & mechanics near you.',
    ctaText: 'Explore Services',
    backgroundColor: '#0F766E',
    targetRoute: '/post-service',
    promoTier: 'none',
  },
  {
    id: 'promo-4',
    badgeText: 'Hiring',
    title: 'Post a Job & Hire Fast',
    subtitle: 'Reach qualified candidates across Ghana today.',
    ctaText: 'Post Job',
    backgroundColor: '#4338CA',
    targetRoute: '/post-jobs',
    promoTier: 'none',
  },
];

const PUBLIC_AD_PREFIXES = [
  '/product',
  '/my-job-application',
  '/my-job',
  '/my-jobs',
  '/seek-job',
  '/all-service',
  '/my-service',
];

const HomeAdBanner = React.memo(function HomeAdBanner({
  ads,
  placement = 'home',
  autoPlayInterval = 4000,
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
  const { user } = useAuth()
  const activeAds: HomeAdItem[] = useMemo(() => {
    if (ads) return ads;

    const filteredAndSortedLive: HomeAdItem[] = (liveAds || [])
      .filter((ad) => {
        if (placement === 'home') {
          return ad.promoTier === 'premium' || ad.promoTier === 'none' || !ad.promoTier;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = (tier?: string) =>
          tier === 'premium' ? 3 : tier === 'regular' ? 2 : 1;
        return rank(b.promoTier) - rank(a.promoTier);
      })
      .map((ad) => ({
        id: ad._id,
        title: ad.title,
        subtitle: ad.subtitle,
        badgeText: ad.badgeText,
        ctaText: ad.ctaText,
        imageUrl: ad.imageUrl,
        backgroundColor: ad.backgroundColor,
        targetRoute: ad.targetRoute,
        externalUrl: ad.externalUrl,
        promoTier: ad.promoTier || 'none',
      }));

    return [...filteredAndSortedLive, ...DEFAULT_ADS];
  }, [ads, liveAds, placement]);

  useEffect(() => {
    setActiveIndex(0);
    flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [activeAds.length]);

  const currentSlide = activeAds[activeIndex];
  const currentDwellMs =
    currentSlide?.promoTier === 'premium'
      ? Math.max(7000, autoPlayInterval * 1.6)
      : autoPlayInterval;

  useEffect(() => {
    if (activeAds.length <= 1 || isUserInteracting) return;

    const timer = setTimeout(() => {
      const nextIndex = (activeIndex + 1) % activeAds.length;
      setActiveIndex(nextIndex);
      flatListRef.current?.scrollToIndex({
        index: nextIndex,
        animated: true,
      });
    }, currentDwellMs);

    return () => clearTimeout(timer);
  }, [activeIndex, activeAds.length, currentDwellMs, isUserInteracting]);

 
const handleAdPress = useCallback(
  async (ad: HomeAdItem) => {
    if (!ad.id.startsWith('promo-')) {
      api.post(`/ads/${ad.id}/click`).catch(() => {});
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
      const isProtectedTarget =
        ad.targetRoute !== '/(tabs)' &&
        !PUBLIC_AD_PREFIXES.some((prefix) => ad.targetRoute!.startsWith(prefix));

      if (!user && isProtectedTarget) {
        router.push('/(auth)');
        return;
      }

      router.push(ad.targetRoute as any);
    }
  },
  [onPressAd, router, user]
);

const handleMomentumScrollEnd = useCallback(
  (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const newIndex = Math.round(offsetX / cardWidth);
    if (newIndex >= 0 && newIndex < activeAds.length) {
      setActiveIndex(newIndex);
    }
    setIsUserInteracting(false);
  },
  [activeAds.length, cardWidth]
);

const keyExtractor = useCallback((item: HomeAdItem) => item.id, []);

const getItemLayout = useCallback(
  (_: ArrayLike<HomeAdItem> | null | undefined, index: number) => ({
    length: cardWidth,
    offset: cardWidth * index,
    index,
  }),
  [cardWidth]
);
const renderItem = useCallback(
  ({ item }: { item: HomeAdItem }) => {
    const isPremium = item.promoTier === 'premium';

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => handleAdPress(item)}
        style={{
          width: cardWidth,
          height: isPremium ? 168 : 148,
          backgroundColor: item.backgroundColor || '#1E40AF',
        }}
        className={`rounded-2xl overflow-hidden justify-center p-4 md:px-8 relative ${isPremium ? 'border-2 border-amber-400' : ''
          }`}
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
                backgroundColor: isPremium
                  ? 'rgba(15, 23, 42, 0.45)'
                  : 'rgba(15, 23, 42, 0.52)',
              }}
            />
          </>
        ) : null}

        {/* Centered Inner Content Container */}
        <View className="w-full max-w-4xl self-center flex-row items-center justify-between z-10">
          <View className="flex-1 pr-3 md:items-center">
            <View className="flex-row items-center gap-1.5 mb-1.5">
              {isPremium ? (
                <View className="bg-amber-400 px-2.5 py-0.5 rounded-md flex-row items-center gap-1">
                  <Ionicons name="star" size={11} color="#78350F" />
                  <Text className="text-[10px] font-extrabold uppercase tracking-wider text-amber-950">
                    Featured Spotlight
                  </Text>
                </View>
              ) : (
                <View className="bg-white/20 px-2 py-0.5 rounded-md">
                  <Text className="text-[10px] font-bold uppercase tracking-wider text-white">
                    {item.badgeText || 'Sponsored'}
                  </Text>
                </View>
              )}
            </View>

            <Text
              className={`text-white font-extrabold md:text-center ${isPremium
                  ? 'text-lg md:text-2xl leading-6 md:leading-7'
                  : 'text-base md:text-xl leading-5 md:leading-6'
                }`}
              numberOfLines={2}
            >
              {item.title}
            </Text>

            {item.subtitle ? (
              <Text
                className="text-blue-100 text-xs md:text-sm mt-1 leading-4 md:text-center"
                numberOfLines={2}
              >
                {item.subtitle}
              </Text>
            ) : null}

            {item.ctaText ? (
              <View
                className={`self-start md:self-center mt-2.5 px-3.5 py-1.5 rounded-full flex-row items-center gap-1 ${isPremium ? 'bg-amber-400' : 'bg-white'
                  }`}
              >
                <Text
                  className={`text-xs font-extrabold ${isPremium ? 'text-amber-950' : 'text-gray-900'
                    }`}
                >
                  {item.ctaText}
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={12}
                  color={isPremium ? '#451A03' : '#111827'}
                />
              </View>
            ) : null}
          </View>

          {!item.imageUrl && (
            <View
              className={`w-16 h-16 rounded-2xl items-center justify-center md:hidden ${isPremium
                  ? 'bg-amber-400/25 border border-amber-300/40'
                  : 'bg-white/15'
                }`}
            >
              <Ionicons
                name={isPremium ? 'megaphone' : 'megaphone-outline'}
                size={30}
                color={isPremium ? '#FDE68A' : '#FFFFFF'}
              />
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  },
  [cardWidth, handleAdPress]
);


if (!activeAds || activeAds.length === 0) return null;

return (
  <View className="w-full px-4 my-1.5">
    <FlatList
      ref={flatListRef}
      data={activeAds}
      keyExtractor={keyExtractor}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      snapToInterval={cardWidth}
      decelerationRate="fast"
      onScrollBeginDrag={() => setIsUserInteracting(true)}
      onMomentumScrollEnd={handleMomentumScrollEnd}
      getItemLayout={getItemLayout}
      renderItem={renderItem}
    />

    {activeAds.length > 1 && (
      <View className="flex-row items-center justify-center gap-1.5 mt-2">
        {activeAds.map((ad, idx) => (
          <View
            key={ad.id}
            className={`h-1.5 rounded-full ${idx === activeIndex
                ? ad.promoTier === 'premium'
                  ? 'w-5 bg-amber-500'
                  : 'w-5 bg-blue-600'
                : 'w-1.5 bg-gray-300'
              }`}
          />
        ))}
      </View>
    )}
  </View>
);
});

export default HomeAdBanner;
