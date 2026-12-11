import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
} from 'react-native';
import React, { useState } from 'react';
import SafeScreen from '../../components/SafeScreen';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import useMyAllAds from '../../hooks/useMyAllAds';
import { useAuth } from '../../contexts/authContext';
import useNotifications from '../../hooks/useNotifications';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import { CreateListingOptionsModal } from '../../components/CreateListingOptionsModal';
import ModerationStatusBadge from '../../components/common/ModerationStatusBadge';
import AdsAnalyticsChart from '../../components/profile/AdsAnalyticsChart';

const MyAddsScreen = () => {
  const { user } = useAuth();
  const router = useRouter();
  const { unreadCount } = useNotifications();

  const isAdmin = user?.role === 'admin';

  const [showCreateOptions, setShowCreateOptions] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showChart, setShowChart] = useState(true);

  const {
    ads: mixedListings,
    isLoading,
    isRefetching,
    isError,
    refetch,
    deleteAd,
    deletingAdId,
  } = useMyAllAds();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleEditPress = (item: any) => {
    const isJobPosting = !!item.employer && 'isOpen' in item;
    const isSeekingJob =
      'seekerId' in item || item.listingType === 'seeking_job' || 'professionalHeadline' in item;
    const isService =
      'businessName' in item || item.category === 'Services' || item.listingType === 'service';

    let pathname = '/sell';
    let passingKey = 'productData';

    if (isJobPosting) {
      pathname = '/post-jobs';
      passingKey = 'jobData';
    } else if (isSeekingJob) {
      pathname = '/apply-for-job';
      passingKey = 'seekingJobData';
    } else if (isService) {
      pathname = '/post-service';
      passingKey = 'serviceData';
    }

    router.push({
      pathname: pathname as any,
      params: { [passingKey]: JSON.stringify(item) },
    });
  };

  const handleCardPress = (item: any) => {
    const isJobPosting = !!item.employer && 'isOpen' in item;
    const isSeekingJob =
      'seekerId' in item || item.listingType === 'seeking_job' || 'professionalHeadline' in item;
    const isService =
      'businessName' in item || item.category === 'Services' || item.listingType === 'service';

    const ownerId =
      typeof item.seller === 'object'
        ? item.seller?._id
        : item.seller ||
        (typeof item.employer === 'object' ? item.employer?._id : item.employer) ||
        (typeof item.user === 'object' ? item.user?._id : item.user) ||
        item.seekerId ||
        user?._id ||
        user?.id;

    if (isJobPosting) {
      router.push({
        pathname: '/my-job/[id]' as any,
        params: {
          id: String(item._id),
          ...(ownerId ? { employerId: String(ownerId) } : {}),
        },
      });
      return;
    }

    if (isSeekingJob) {
      router.push({
        pathname: '/seek-job/[id]' as any,
        params: {
          id: String(item._id),
          ...(ownerId ? { seekerId: String(ownerId) } : {}),
        },
      });
      return;
    }

    if (isService) {
      router.push({
        pathname: '/my-service/[serviceId]' as any,
        params: {
          id: String(item._id),
          ...(ownerId ? { providerId: String(ownerId) } : {}),
        },
      });
      return;
    }

    // Default: Marketplace Product
    router.push({
      pathname: '/product/[id]' as any,
      params: {
        id: String(item._id),
        ...(ownerId ? { sellerID: String(ownerId) } : {}),
      },
    });
  };

  const handleDeletePress = (item: any) => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        'Are you sure you want to permanently delete this listing? This action cannot be undone.'
      );
      if (confirmed) {
        deleteAd(item);
      }
      return;
    }

    Alert.alert(
      'Confirm Deletion',
      'Are you sure you want to permanently delete this listing? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteAd(item),
        },
      ]
    );
  };

  const renderListingCard = ({ item }: { item: any }) => {
    const isJobPosting = !!item.employer && 'isOpen' in item;
    const isSeekingJob =
      'seekerId' in item || item.listingType === 'seeking_job' || 'professionalHeadline' in item;
    const isService =
      'businessName' in item || item.category === 'Services' || item.listingType === 'service';
    const isProduct = !isJobPosting && !isSeekingJob && !isService;

    let rawImage: string | null = null;


    if (isJobPosting) {
      rawImage = item.jobImage || null;
    } else if (isSeekingJob) {
      rawImage = item.profilePicture || item.avatar || item.resumeSnapshot || null;
    } else if (isService) {
      rawImage =
        Array.isArray(item.portfolioImages) && item.portfolioImages.length > 0
          ? item.portfolioImages[0]
          : null;
    } else {
      rawImage =
        Array.isArray(item.images) && item.images.length > 0
          ? item.images[0]
          : typeof item.images === 'string'
            ? item.images
            : null;
    }

    const safeImageUri =
      typeof rawImage === 'string' && rawImage.trim().length > 0 ? rawImage : null;

    const titleText = isJobPosting
      ? item.title
      : isSeekingJob
        ? item.professionalHeadline || item.title
        : isService
          ? item.businessName || item.name
          : item.name;

    const subtitleText = isJobPosting
      ? item.companyName
      : isSeekingJob
        ? `${item.applicantName || 'Job Seeker'}`
        : isService
          ? item.serviceType || 'Service Provider'
          : 'Marketplace Item';

    let financialMetric = 'Negotiable';
    if (isJobPosting) {
      if (item.salary?.min && item.salary?.max) {
        financialMetric = `${item.salary.currency || 'GHS'} ${Number(
          item.salary.min
        ).toLocaleString()} - ${Number(item.salary.max).toLocaleString()}`;
      }
    } else if (isSeekingJob) {
      const expectedMin = item.expectedSalary?.min ?? item.expectedSalary;
      if (expectedMin) {
        financialMetric = `Expected: GHS ${Number(expectedMin).toLocaleString()}`;
      }
    } else if (isService && item.pricing?.rate !== undefined) {
      financialMetric = `${item.pricing.currency || 'GHS'} ${Number(
        item.pricing.rate
      ).toLocaleString()} (${item.pricing.basis})`;
    } else if (item.price !== undefined) {
      financialMetric = `GHS ${parseFloat(item.price).toFixed(2)}`;
    }

    const isListingActive = isJobPosting
      ? item.isOpen
      : isSeekingJob
        ? item.isSearchingForJob
        : isService
          ? item.availabilityStatus === 'Available'
          : item.isAvailable;

    const statusTextLabel = isListingActive
      ? isJobPosting || isSeekingJob
        ? 'Active Pipeline'
        : 'Active Ad'
      : isJobPosting
        ? 'Closed / Filled'
        : 'Sold / Invisible';

    const isThisItemDeleting = deletingAdId === item._id;

    return (
      <View className="w-full max-w-2xl self-center">
        <View className="bg-white border border-gray-100 rounded-2xl p-3 mb-3.5 shadow-sm">
          {/* Tappable Card Body */}
          <TouchableOpacity
            onPress={() => handleCardPress(item)}
            activeOpacity={0.75}
            className="flex-row items-center"
          >
            {safeImageUri ? (
              <Image
                source={{ uri: safeImageUri }}
                style={{ width: 80, height: 80, borderRadius: 12 }}
                contentFit="cover"
                cachePolicy="disk"
              />
            ) : (
              <View
                style={{ width: 80, height: 80, borderRadius: 12 }}
                className="bg-gray-100 items-center justify-center"
              >
                <Ionicons name="image-outline" size={26} color="#9CA3AF" />
              </View>
            )}

            <View className="flex-1 ml-4 justify-between min-h-[80px] py-0.5">
              <View>
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-gray-950 font-bold text-base flex-1" numberOfLines={1}>
                    {titleText}
                  </Text>
                  {item.moderationStatus ? (
                    <ModerationStatusBadge status={item.moderationStatus} />
                  ) : null}
                </View>

                <Text className="text-gray-400 font-semibold text-xs" numberOfLines={1}>
                  {subtitleText}
                </Text>
                <Text className="text-blue-600 font-black text-sm mt-0.5">
                  {financialMetric}
                </Text>
              </View>

              <View className="flex-row items-center flex-wrap gap-y-1 mt-1">
                <Ionicons
                  name={isListingActive ? 'ellipse' : 'ellipse-outline'}
                  size={10}
                  color={isListingActive ? '#16a34a' : '#dc2626'}
                />
                <Text className="text-[11px] text-gray-500 font-bold ml-1">
                  {statusTextLabel}
                </Text>

                <View
                  className={`ml-2 px-1.5 py-0.5 rounded border ${isJobPosting
                      ? 'bg-purple-50 border-purple-100'
                      : isSeekingJob
                        ? 'bg-teal-50 border-teal-100'
                        : isService
                          ? 'bg-amber-50 border-amber-100'
                          : 'bg-blue-50 border-blue-100'
                    }`}
                >
                  <Text
                    className={`text-[9px] font-black tracking-wide ${isJobPosting
                        ? 'text-purple-600'
                        : isSeekingJob
                          ? 'text-teal-600'
                          : isService
                            ? 'text-amber-600'
                            : 'text-blue-600'
                      }`}
                  >
                    {isJobPosting
                      ? 'HIRING'
                      : isSeekingJob
                        ? 'SEEKING JOB'
                        : isService
                          ? 'SERVICE'
                          : 'PRODUCT'}
                  </Text>
                </View>
              </View>
              {/* Engagement Stats Row (Products Only) */}
              {isProduct && (
                <View className="flex-row items-center gap-3.5 mt-1.5 pt-1.5 border-t border-gray-100">
                  <View className="flex-row items-center gap-1">
                    <Ionicons name="eye-outline" size={13} color="#6B7280" />
                    <Text className="text-[11px] font-semibold text-gray-500">
                      {(item.views ?? 0).toLocaleString()}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-1">
                    <Ionicons name="heart-outline" size={13} color="#EF4444" />
                    <Text className="text-[11px] font-semibold text-gray-500">
                      {(item.wishlistCount ?? 0).toLocaleString()}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-1">
                    <Ionicons name="call-outline" size={13} color="#2563EB" />
                    <Text className="text-[11px] font-semibold text-gray-500">
                      {(item.contactClicks ?? 0).toLocaleString()}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" className="ml-1" />
          </TouchableOpacity>

          {/* Card Footer Actions */}
          <View className="flex-row items-center justify-end gap-2 mt-3 pt-2.5 border-t border-gray-100">
            <TouchableOpacity
              onPress={() => handleEditPress(item)}
              disabled={isThisItemDeleting}
              activeOpacity={0.75}
              className="px-3.5 py-2 rounded-xl bg-gray-100 flex-row items-center gap-1.5"
            >
              <Ionicons name="create-outline" size={15} color="#111827" />
              <Text className="text-gray-900 font-bold text-xs">Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleDeletePress(item)}
              disabled={isThisItemDeleting}
              activeOpacity={0.75}
              className="px-3.5 py-2 rounded-xl bg-red-50 flex-row items-center gap-1.5"
            >
              {isThisItemDeleting ? (
                <ActivityIndicator size="small" color="#DC2626" />
              ) : (
                <>
                  <Ionicons name="trash-outline" size={15} color="#DC2626" />
                  <Text className="text-red-600 font-bold text-xs">Delete</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeScreen>
      {/* Top Header (Full Edge-to-Edge Width on All Screen Sizes) */}
      <View className="w-full flex-row items-center justify-between px-4 md:px-6 py-3 bg-white border-b border-gray-100">
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={handleBack}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={20} color="#111827" />
          </TouchableOpacity>
          <View>
            <Text className="text-lg font-black text-gray-950">My Listings</Text>
            <Text className="text-xs text-gray-500">
              {mixedListings?.length || 0} total ads
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => setShowCreateOptions(true)}
            className="px-3 py-2 rounded-xl bg-blue-600 flex-row items-center gap-1"
          >
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text className="text-white font-bold text-xs">New Ad</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setIsMenuOpen(true)}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center relative"
          >
            <Ionicons name="menu-outline" size={20} color="#111827" />
            {unreadCount > 0 && (
              <View className="w-2.5 h-2.5 rounded-full bg-red-500 absolute top-1.5 right-1.5" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2563EB" />
          <Text className="text-gray-500 text-xs mt-2">Loading your listings...</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
          <Text className="text-gray-900 font-bold text-base mt-2">
            Failed to load listings
          </Text>
          <TouchableOpacity
            onPress={() => refetch()}
            className="mt-4 px-5 py-2.5 bg-blue-600 rounded-xl"
          >
            <Text className="text-white font-bold text-sm">Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={mixedListings || []}
          keyExtractor={(item) => String(item._id)}
          renderItem={renderListingCard}

          ListHeaderComponent={
            mixedListings && mixedListings.length > 0 ? (
              <View className="w-full max-w-2xl self-center">
                <View className="flex-row justify-end mb-2">
                  <TouchableOpacity
                    onPress={() => setShowChart((prev) => !prev)}
                    activeOpacity={0.75}
                    className="flex-row items-center gap-1.5 bg-white border border-gray-200 px-3 py-1.5 rounded-full"
                  >
                    <Ionicons
                      name={showChart ? 'stats-chart' : 'stats-chart-outline'}
                      size={13}
                      color="#2563EB"
                    />
                    <Text className="text-xs font-bold text-gray-700">
                      {showChart ? 'Hide Stats' : 'Show Stats'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {showChart && <AdsAnalyticsChart listings={mixedListings} />}
              </View>
            ) : undefined
          }
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 14,
            paddingBottom: 40,
            flexGrow: 1,
          }}
          refreshControl={
            <RefreshControl
              refreshing={Boolean(isRefetching)}
              onRefresh={() => {
                refetch();
              }}
              colors={['#2563EB']}
            />
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-16 px-6">
              <View className="w-16 h-16 rounded-full bg-blue-50 items-center justify-center mb-3">
                <Ionicons name="megaphone-outline" size={30} color="#2563EB" />
              </View>
              <Text className="text-gray-950 font-bold text-base text-center">
                You have not posted any listings yet
              </Text>
              <Text className="text-gray-500 text-xs text-center mt-1 mb-5">
                Post a product, service, or job opportunity to reach buyers across Ghana.
              </Text>
              <TouchableOpacity
                onPress={() => setShowCreateOptions(true)}
                className="px-5 py-3 bg-blue-600 rounded-xl flex-row items-center gap-1.5"
              >
                <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                <Text className="text-white font-bold text-sm">Create Your First Ad</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Modals & Drawers */}
      <CreateListingOptionsModal
        visible={showCreateOptions}
        onClose={() => setShowCreateOptions(false)}
      />

      <ProfileMenuDrawer
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        isAdmin={isAdmin}
        unreadCount={unreadCount}
      />
    </SafeScreen>
  );
};

export default MyAddsScreen;
