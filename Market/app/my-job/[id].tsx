import {
  View,
  Text,
  Alert,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Linking,
  ActivityIndicator,
  Platform,
} from 'react-native';
import React, { useState, useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import ErrorUi from '../../components/ErrorUi';
import LoadingUi from '../../components/LoadingUi';
import SafeScreen from '../../components/SafeScreen';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import ImageView from '../../components/CrossPlatformImageView';
import { useAuth } from '../../contexts/authContext';
import { useGetJob } from '../../hooks/usegetJob';
import { useToggleJobStatus } from '../../hooks/useToggleJobStatus';
import { useReportModalStore } from '../../stores/useReportModalStore';
import ItemReviewsSection from '../../components/reviews/ItemsReviewsSection';
import RelatedJobCard from '../../components/createJob/RelatedJobCard';
import { useGetJobs } from '../../hooks/useGetJobs';
import useFollow from '../../hooks/useFollow';
import SafetyTipsCard from '../../components/common/SafetyTipsCard';

const { width } = Dimensions.get('window');

const JobDetailsScreen = () => {
  const { id, employerId } = useLocalSearchParams<{ id: string; employerId: string }>();

  const { data: job, isError, isLoading } = useGetJob(id);
  const { data: jobs = [] } = useGetJobs();
  const { user } = useAuth();
  const toggleMutation = useToggleJobStatus();
  const openReportModal = useReportModalStore((state) => state.openReportModal);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isZoomVisible, setIsZoomVisible] = useState(false);
  const [relatedViewMode, setRelatedViewMode] = useState<'grid' | 'list'>('grid');

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const currentUserId = user?._id || user?.id;
  const parsedEmployerId = Array.isArray(employerId) ? employerId[0] : employerId;
  const employerObjId =
    typeof job?.employer === 'object' ? (job.employer as any)?._id : job?.employer;
  const owner =
    Boolean(currentUserId) &&
    (String(currentUserId) === String(parsedEmployerId) ||
      String(currentUserId) === String(employerObjId));

  const employerObj =
    job?.employer && typeof job.employer === 'object' ? (job.employer as any) : null;
  const targetEmployerId = employerObjId || parsedEmployerId;
  const employerDisplayName =
    job?.companyName ||
    (employerObj?.firstName
      ? `${employerObj.firstName} ${employerObj.lastName || ''}`.trim()
      : 'Employer');

  const {
    toggleFollow,
    togglingUserId,
    isFollowingUser,
    followersCount: employerFollowersCount,
  } = useFollow(targetEmployerId);

  const isFollowingEmployer = isFollowingUser(targetEmployerId);
  const isTogglingEmployer = togglingUserId === targetEmployerId;

  const relatedJobs = useMemo(() => {
    if (!job) return [];

    const jobsList = Array.isArray(jobs) ? jobs : (jobs as any)?.jobs || [];
    if (!Array.isArray(jobsList)) return [];

    const currentCategory = job.category?.trim().toLowerCase();
    const currentRegion = job.region?.trim().toLowerCase();

    return jobsList
      .filter((item) => {
        if (String(item._id) === String(job._id)) return false;

        const sameCategory =
          Boolean(currentCategory) &&
          item.category?.trim().toLowerCase() === currentCategory;

        const sameRegion =
          Boolean(currentRegion) &&
          item.region?.trim().toLowerCase() === currentRegion;

        return sameCategory || sameRegion;
      })
      .sort((a, b) => {
        const getScore = (item: any) => {
          const catMatch =
            Boolean(currentCategory) &&
              item.category?.trim().toLowerCase() === currentCategory
              ? 2
              : 0;
          const regMatch =
            Boolean(currentRegion) &&
              item.region?.trim().toLowerCase() === currentRegion
              ? 1
              : 0;
          return catMatch + regMatch;
        };
        return getScore(b) - getScore(a);
      })
      .slice(0, 6);
  }, [jobs, job]);

  const handleCallEmployer = () => {
    if (!user) {
      router.push('/(auth)');
      return;
    }
    if (!job?.isOpen) {
      showAlert('Notice', 'Applications for this job listing have been closed.');
      return;
    }
    if (!job?.phoneNumber) {
      showAlert('Unavailable', 'The employer did not specify a contact phone number.');
      return;
    }
    Linking.openURL(`tel:${job.phoneNumber}`);
  };

  const handleEmailApply = () => {
    if (!user) {
      router.push('/(auth)');
      return;
    }
    if (!job?.isOpen) {
      showAlert('Notice', 'Applications for this job listing have been closed.');
      return;
    }
    if (!job?.emailForApplications) {
      showAlert('Unavailable', 'Direct email applications are not enabled for this position.');
      return;
    }
    Linking.openURL(`mailto:${job.emailForApplications}?subject=Application for ${job.title}`);
  };

  const handleToggleFavorite = () => {
    if (!user) {
      router.push('/(auth)');
      return;
    }
    setIsFavorite(!isFavorite);
    showAlert(
      'Favorites',
      !isFavorite ? 'Vacancy added to your bookmarks!' : 'Vacancy removed from bookmarks.'
    );
  };

  const handleStatusUpdate = () => {
    if (!id) return;

    toggleMutation.mutate(id, {
      onSuccess: (data: any) => {
        showAlert('Success', data?.message || 'Job pipeline status successfully updated!');
      },
      onError: (error: any) => {
        const errorMsg =
          error?.response?.data?.message || 'Something went wrong while updating vacancy status.';
        showAlert('Action Denied', errorMsg);
      },
    });
  };

  if (isLoading) return <LoadingUi />;
  if (isError || !job || Object.keys(job).length === 0) return <ErrorUi />;

  const validImage = job.jobImage ? job.jobImage : null;

  return (
    <SafeScreen>
      {/* Absolute Floating Header Overlay */}
      <View className='absolute top-12 right-0 left-0 z-10 px-6 pb-4 flex-row items-center justify-between'>
        <TouchableOpacity
          className='bg-black/50 w-12 h-12 rounded-full items-center justify-center'
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name='arrow-back' size={24} color={"#FFFFFF"} />
        </TouchableOpacity>
        {!owner && (
          <TouchableOpacity
            className='bg-black/50 w-12 h-12 rounded-full items-center justify-center'
            onPress={handleToggleFavorite}
            activeOpacity={0.7}
          >
            <Ionicons name={isFavorite ? 'bookmark' : 'bookmark-outline'} size={22} color={isFavorite ? "#3B82F6" : "#FFFFFF"} />
          </TouchableOpacity>
        )}

      </View>

      <ScrollView
        className='flex-1 bg-white'
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner Frame Display Layout */}
        <View className='relative bg-gray-100 m-2 rounded-2xl overflow-hidden shadow-sm'>
          {validImage ? (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setIsZoomVisible(true)}
            >
              <Image
                source={{ uri: validImage }}
                style={{ width: width - 16, height: 260 }}
                contentFit='cover'
                transition={200}
                cachePolicy="disk"
              />
            </TouchableOpacity>
          ) : (
            <View style={{ width: width - 16, height: 260 }} className="items-center justify-center bg-gray-200">
              <Ionicons name="briefcase-outline" size={64} color="#9CA3AF" />
            </View>
          )}

          {/* Lightbox Structural Overlay Mapper Layer */}
          {validImage && (
            <ImageView
              images={[{ uri: validImage }]}
              imageIndex={0}
              visible={isZoomVisible}
              onRequestClose={() => setIsZoomVisible(false)}
              doubleTapToZoomEnabled={true}
              swipeToCloseEnabled={true}
            />
          )}
        </View>

        {/* Core Content Parameters layout mapping frame */}
        <View className='p-6'>

          {/* Metadata Badges Pillar */}
          <View className='mb-4 flex-row flex-wrap items-center gap-2'>
            <View className='bg-blue-50 px-3 py-1 rounded-full border border-blue-100'>
              <Text className='text-blue-600 text-xs font-bold capitalize'>{job.workMode}</Text>
            </View>
            <View className='bg-purple-50 px-3 py-1 rounded-full border border-purple-100'>
              <Text className='text-purple-600 text-xs font-bold'>{job.jobType || 'Full-time'}</Text>
            </View>
            <View className={`px-3 py-1 rounded-full ${job.isOpen ? 'bg-emerald-50 border border-emerald-100' : 'bg-rose-50 border border-rose-100'}`}>
              <Text className={`text-xs font-bold ${job.isOpen ? 'text-emerald-600' : 'text-rose-600'}`}>
                {job.isOpen ? 'Active Hiring' : 'Closed'}
              </Text>
            </View>
          </View>

          {/* Localized Post Registration Date Badge */}
          {job.createdAt && (
            <View className='bg-blue-50 px-3 py-1 rounded-full border border-blue-100 flex-row items-center gap-1'>
              <Ionicons name="calendar-outline" size={12} color="#2563EB" />
              <Text className='text-blue-600 text-xs font-medium'>
                Posted {new Date(job.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                })}
              </Text>
            </View>
          )}


          {/* Job Nomenclature Headers */}
          <Text className='text-gray-900 text-2xl font-extrabold mb-1'>{job.title}</Text>
          <Text className='text-gray-500 text-base font-semibold mb-4'>{job.companyName}</Text>


          {/* Employer Follow / Following Card (Renders for non-owners) */}
          {!owner && Boolean(targetEmployerId) && (
            <View className="flex-row items-center justify-between bg-gray-50 border border-gray-100 rounded-2xl p-3.5 my-4">
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() =>
                  router.push({
                    pathname: '/user/[id]',
                    params: { id: String(targetEmployerId) as any },
                  })
                }
                className="flex-row items-center flex-1 pr-3"
              >
                <View className="w-11 h-11 rounded-full bg-gray-200 overflow-hidden items-center justify-center mr-3 shrink-0">
                  {employerObj?.profilePicture ? (
                    <Image
                      source={{ uri: employerObj.profilePicture }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                    />
                  ) : (
                    <Ionicons name="business" size={20} color="#4B5563" />
                  )}
                </View>

                <View className="flex-1">
                  <View className="flex-row items-center gap-1">
                    <Text className="text-sm font-bold text-gray-900" numberOfLines={1}>
                      {employerDisplayName}
                    </Text>
                    {employerObj?.verified && (
                      <Ionicons name="checkmark-circle" size={14} color="#2563EB" />
                    )}
                  </View>
                  <Text className="text-xs text-gray-500 mt-0.5">
                    {employerFollowersCount}{' '}
                    {employerFollowersCount === 1 ? 'Follower' : 'Followers'}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isTogglingEmployer}
                onPress={() => {
                  if (!user) {
                    router.push('/(auth)');
                    return;
                  }
                  router.push({
                    pathname: '/user/[id]',
                    params: { id: String(targetEmployerId) as any },
                  });
                }}

                className={`px-4 py-2.5 rounded-xl border flex-row items-center gap-1.5 ${isFollowingEmployer
                  ? 'bg-white border-gray-300'
                  : 'bg-blue-600 border-blue-600'
                  }`}
              >
                {isTogglingEmployer ? (
                  <ActivityIndicator
                    size="small"
                    color={isFollowingEmployer ? '#111827' : '#FFFFFF'}
                  />
                ) : (
                  <>
                    <Ionicons
                      name={isFollowingEmployer ? 'checkmark' : 'person-add-outline'}
                      size={15}
                      color={isFollowingEmployer ? '#111827' : '#FFFFFF'}
                    />
                    <Text
                      className={`text-xs font-bold ${isFollowingEmployer ? 'text-gray-900' : 'text-white'
                        }`}
                    >
                      {isFollowingEmployer ? 'Following' : 'Follow'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}


          {/* Salary Parameter Formatting Blocks */}
          <View className='mb-5 p-4 bg-gray-50 rounded-2xl flex-row items-center justify-between border border-gray-100'>
            <View>
              <Text className='text-xs text-gray-400 font-bold uppercase tracking-wider mb-0.5'>Remuneration Budget</Text>
              <Text className='text-green-600 text-2xl font-black'>
                {job.salary?.min && job.salary?.max
                  ? `${job.salary.currency} ${job.salary.min.toLocaleString()} - ${job.salary.max.toLocaleString()}`
                  : 'Negotiable'}
              </Text>
            </View>
            <Text className='text-gray-500 bg-gray-200/60 px-2.5 py-1 rounded-md text-xs font-bold uppercase'>
              {job.salary?.period || 'monthly'}
            </Text>
          </View>

          {/* Geography Context Layout */}
          <View className='flex-row items-center gap-2 bg-gray-50 p-3.5 rounded-xl mb-6 border border-gray-100/50'>
            <Ionicons name="location-outline" size={20} color="#4B5563" />
            <Text className='text-gray-600 text-sm font-medium flex-1' numberOfLines={2}>
              {job.location}, {job.district} - {job.region}
            </Text>
          </View>

          {/* Description Markdown Text Segment */}
          <View className='mb-6'>
            <Text className='text-gray-900 text-base font-bold mb-2'>Role Description</Text>
            <Text className='text-gray-600 text-sm leading-relaxed'>{job.description}</Text>
          </View>

          {/* Array Field Iteration: Job Requirements mapping */}
          {job.requirements && job.requirements.length > 0 && (
            <View className='mb-6'>
              <Text className='text-gray-900 text-base font-bold mb-2.5'>Requirements & Criteria</Text>
              {job.requirements.map((req: string, idx: number) => (
                <View key={idx} className='flex-row items-start mb-2 pl-1'>
                  <Text className='text-blue-500 text-base mr-2 mt-[-2px]'>•</Text>
                  <Text className='text-gray-600 text-sm flex-1 leading-normal'>{req}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Array Field Iteration: Job Benefits mapping */}
          {job.benefits && job.benefits.length > 0 && (
            <View className='mb-6'>
              <Text className='text-gray-900 text-base font-bold mb-2.5'>Perks & Compensation</Text>
              {job.benefits.map((benefit: string, idx: number) => (
                <View key={idx} className="flex-row items-center gap-2 mb-2 bg-emerald-50/50 border border-emerald-100/50 p-2.5 rounded-xl">
                  <Ionicons name="checkmark-circle" size={16} color="#059669" />
                  <Text className='text-gray-600 text-sm flex-1 leading-normal'>{benefit}</Text>
                </View>
              ))}
            </View>
          )}
          {/* Employer / Job Reviews & Ratings */}
          {!owner && (

            < ItemReviewsSection
              targetId={job._id}
              targetType="Job"
              averageRating={job.averageRating}
              totalReviewsCount={job.totalReviews}
              isOwner={owner}
              title="Employer & Job Reviews"
            />
          )}

          {/* Administrative Control Dashboard panel */}

          {owner && (
            <View className="mb-6 p-4 bg-slate-50 border border-slate-200/70 rounded-3xl shadow-sm">
              <Text className="text-slate-900 font-extrabold text-sm mb-3">
                Recruiter Management Dashboard
              </Text>

              {/* BUTTON 1: Navigates straight to the incoming Candidate Pipelines Tracker */}
              <TouchableOpacity
                onPress={() => {
                  router.push({
                    pathname: `/jobs/${job._id}/applications` as any,
                    params: {
                      jobId: job._id,
                      jobTitle: job.title
                    }
                  });
                }}
                activeOpacity={0.8}
                className="w-full bg-blue-600 h-12 rounded-xl flex-row items-center justify-center gap-2 mb-3 shadow-sm shadow-blue-500/10 active:bg-blue-700"
              >
                <Ionicons name="people-outline" size={18} color="#FFFFFF" />


                <Text className="text-white font-extrabold text-sm uppercase tracking-wide">
                  {`Review Applications (${(job as any)?.applications?.length || 0})`}
                </Text>

              </TouchableOpacity>

              {/* BUTTON 2: Existing toggle mechanism to invert pipeline state visibility parameters */}
              <TouchableOpacity
                disabled={toggleMutation.isPending}
                onPress={handleStatusUpdate}
                activeOpacity={0.8}
                className={`w-full h-12 rounded-xl flex-row items-center justify-center gap-2 border ${job.isOpen
                  ? 'bg-amber-50 border-amber-200 active:bg-amber-100'
                  : 'bg-emerald-50 border-emerald-200 active:bg-emerald-100'
                  }`}
              >
                {toggleMutation.isPending ? (
                  <ActivityIndicator size="small" color={job.isOpen ? "#B45309" : "#047857"} />
                ) : (
                  <>
                    <Ionicons
                      name={job.isOpen ? "lock-closed-outline" : "refresh-outline"}
                      size={18}
                      color={job.isOpen ? "#B45309" : "#047857"}
                    />
                    <Text className={`font-black text-sm uppercase tracking-wide ${job.isOpen ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {job.isOpen ? "Close This Job Post" : "Re-open Vacancy Pipeline"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {!owner && (
            <View className='flex-1'>
              <TouchableOpacity
                onPress={() => {
                  if (!user) {
                    router.push('/(auth)');
                    return;
                  }
                  if (!targetEmployerId) {
                    showAlert('Error', 'Employer information is unavailable.');
                    return;
                  }
                  router.push({
                    pathname: "/chat" as any,
                    params: { userId: String(targetEmployerId) }
                  })
                }
                }


                activeOpacity={0.8}
                className="flex-1 h-12 bg-blue-600 rounded-xl flex-row items-center justify-center gap-2"
              >
                <Ionicons name="chatbubble-ellipses-outline" size={18} color="#FFFFFF" />
                <Text className="text-white font-bold text-sm">Chat</Text>
              </TouchableOpacity>
            </View>
          )
          }
             

              {/* Contextual Job Seeker Safety Warning + Report Link */}
          {!owner && (
            <SafetyTipsCard
              context="job"
              recipientName={employerDisplayName !== 'Employer' ? employerDisplayName : undefined}
              dismissible
              containerClassName="mb-4"
              onReportPress={() => {
                if (!user) {
                  router.push('/(auth)');
                  return;
                }
                openReportModal('Job', String(job._id));
              }}
              reportLabel="Report this job posting"
            />
          )}

          

          {/*clean Trust & Safety report block directly below the content wrapper */}
          {!owner && (
            <View className="px-6 mt-2">
              <TouchableOpacity
                onPress={() => {
                  if (!user) {
                    router.push('/(auth)');
                    return;
                  }
                  openReportModal('Job', job._id)
                }
                }

                activeOpacity={0.7}
                className="flex-row items-center justify-between p-4 bg-red-50/60 border border-red-100 rounded-2xl"
              >
                <View className="flex-row items-center flex-1 mr-3">
                  <View className="w-9 h-9 rounded-full bg-red-100 items-center justify-center mr-3">
                    <Ionicons name="alert-circle-outline" size={18} color="#EF4444" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-gray-900">Report this listing</Text>
                    <Text className="text-xs text-gray-500 mt-0.5">Flag this item if you suspect fraud, scams,</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
          )}

        </View>

        {/* Related Ads */}
        {relatedJobs.length > 0 && (
          <View className="mt-6 pt-6 border-t border-gray-100">
            {/* Header & Single / 2-Column Toggle Bar */}
            <View className="flex-row items-center justify-between mb-4">
              <View>
                <Text className="text-gray-900 text-lg font-bold">Related Ads</Text>
                <Text className="text-gray-400 text-xs">
                  More providers in {job.category || job.region || 'this area'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() =>
                  setRelatedViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))
                }
                activeOpacity={0.7}
                className="bg-gray-100 p-2 rounded-xl border border-gray-200/70"
              >
                <Ionicons
                  name={relatedViewMode === 'grid' ? 'list-outline' : 'grid-outline'}
                  size={20}
                  color="#2563EB"
                />
              </TouchableOpacity>
            </View>

            {/* Related Job Cards */}
            <View className="flex-row flex-wrap justify-between">
              {relatedJobs.map((relatedItem) => (
                <RelatedJobCard
                  key={relatedItem._id}
                  item={relatedItem}
                  viewMode={relatedViewMode}
                  onPress={() =>
                    router.push({
                      pathname: '/my-job/[id]',
                      params: {
                        id: relatedItem._id,
                        employerId:
                          typeof relatedItem.employer === 'object'
                            ? relatedItem.employer?._id
                            : relatedItem.employer,
                      },
                    })
                  }

                />
              ))}
            </View>
          </View>
        )}

      </ScrollView>

      {/* Floating Application Action Controls Footer */}
      {!owner && (
        <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 pb-20 flex-row gap-3 shadow-lg">
          {job.phoneNumber && (
            <TouchableOpacity
              onPress={handleCallEmployer}
              className="flex-1 bg-gray-100 h-14 rounded-2xl flex-row items-center justify-center gap-2 border border-gray-200"
            >
              <Ionicons name="call" size={18} color="#374151" />
              <Text className="text-gray-800 font-bold text-base">Call Office</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => {
              if (!job?.isOpen) {
                Alert.alert("Notice", "Applications for this job listing have been closed.");
                return;
              }

              router.push({
                pathname: '/apply/[jobId]' as any,
                params: {
                  jobId: job._id,
                  jobTitle: job.title,
                  companyName: job.companyName,
                  employerId: typeof job.employer === 'object' ? (job.employer as any)._id : job.employer
                }
              });
            }}
            activeOpacity={0.85}
            className="flex-1 bg-blue-600 h-14 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm shadow-blue-500/20 active:bg-blue-700"
          >
            <Ionicons name="paper-plane" size={18} color="white" />
            <Text className="text-white font-bold text-base">Apply Now</Text>
          </TouchableOpacity>

        </View>
      )}
    </SafeScreen>
  )
}

export default JobDetailsScreen;
