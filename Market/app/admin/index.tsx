import React, { useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import { useAuth } from '../../contexts/authContext';
import {
    View,
    Text,
    TouchableOpacity,
    FlatList,
    ActivityIndicator,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SafeScreen from '../../components/SafeScreen';
import useNotifications from '../../hooks/useNotifications';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import AdminTabsHeader, { AdminTab } from '../../components/admin/AdminTabsHeader';
import AdminOverviewChart from '../../components/admin/AdminOverviewChart';

import { useAdminAds } from '../../hooks/useAds';
import { AdminCreateAdForm, AdminAdCard } from '../../components/admin/AdminAdBannerManager';
import {
    useAdminStats,
    useAdminUsers,
    useAdminProducts,
    useAdminReports,
    useAdminProviders,
    useAdminJobs,
    useAdminJobSeekers,
    useAdminFeedback,
    useAdminListingReview,
} from '../../hooks/useAdmin';
import {
    ReportStatus,
    FeedbackStatus,
    PaginationMeta,
    ListingModerationType,
    ModerationStatus,
} from '../../types';
import AdminListingReviewCard from '../../components/admin/AdminListingReviewCard';
import AdminReportCard from '../../components/admin/AdminReportCard';
import AdminFeedbackCard from '../../components/admin/AdminFeedBackCard';
import AdminProductCard from '../../components/admin/AdminProductCard';
import AdminProviderCard from '../../components/admin/AdminProviderCard';
import AdminJobCard from '../../components/admin/AdminJobCard';
import AdminJobSeekerCard from '../../components/admin/AdminJobSeekerCard';
import AdminUserCard from '../../components/admin/AdminUserCard';
import RefreshButton from '../../components/admin/RefreshButton';
import {
    AdminPromoPaymentsHeader,
    PaymentStatusFilter,
    PaymentTypeFilter
} from '../../components/admin/AdminPromoPaymentHeader';
import { useAdminPromoHistory } from '../../hooks/useAdminPromoHistory';
import { AdminPromoPaymentCard } from '../../components/admin/AdminPromoPaymentCard';


export default function AdminScreen() {
    const { user, isInitializing: isAuthLoading } = useAuth();
    const router = useRouter();
    const { unreadCount } = useNotifications();

    const isAdmin = user?.role === 'admin';

    // 1. State hooks
    const [activeTab, setActiveTab] = useState<AdminTab>('review');
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const [reviewPage, setReviewPage] = useState(1);
    const [reviewType, setReviewType] = useState<ListingModerationType>('product');
    const [reviewStatus, setReviewStatus] = useState<ModerationStatus | 'all'>('pending');

    const [reportPage, setReportPage] = useState(1);
    const [reportStatus, setReportStatus] = useState<ReportStatus | undefined>('pending');

    const [feedbackPage, setFeedbackPage] = useState(1);
    const [feedbackStatus, setFeedbackStatus] = useState<FeedbackStatus | undefined>('new');

    const [productPage, setProductPage] = useState(1);
    const [productSearch, setProductSearch] = useState('');

    const [providerPage, setProviderPage] = useState(1);
    const [providerSearch, setProviderSearch] = useState('');
    const [providerVerified, setProviderVerified] = useState<'true' | 'false' | undefined>(undefined);

    const [jobPage, setJobPage] = useState(1);
    const [jobSearch, setJobSearch] = useState('');

    const [seekerPage, setSeekerPage] = useState(1);
    const [seekerSearch, setSeekerSearch] = useState('');

    const [paymentPage, setPaymentPage] = useState(1);
    const [paymentSearch, setPaymentSearch] = useState('');
    const [paymentStatus, setPaymentStatus] = useState<PaymentStatusFilter>('all');
    const [paymentType, setPaymentType] = useState<PaymentTypeFilter>('all');

    const [advertPaymentPage, setAdvertPaymentPage] = useState(1);
    const [advertPaymentSearch, setAdvertPaymentSearch] = useState('');
    const [advertPaymentStatus, setAdvertPaymentStatus] = useState<PaymentStatusFilter>('all');

    const [userPage, setUserPage] = useState(1);
    const [userSearch, setUserSearch] = useState('');
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [showChart, setShowChart] = useState(true);
    // 2. Query hooks (must run before any early return)
    const { data: stats, isLoading: isLoadingStats, refetch: refetchStats } = useAdminStats();

    const {
        listings: reviewListings,
        pagination: reviewPagination,
        isLoadingListings: isLoadingReviewListings,
        refetchListings: refetchReviewListings,
        reviewListing,
        isReviewingListing,
        reviewingListingId,
        reviewingAction,
    } = useAdminListingReview({
        type: reviewType,
        status: reviewStatus,
        page: reviewPage,
        limit: 10,
        enabled: activeTab === 'review',
    });

    const {
        reports,
        pagination: reportsPagination,
        isLoadingReports,
        refetchReports,
        updateReportStatus,
        isUpdatingStatus,
        updatingReportId,
    } = useAdminReports({
        page: reportPage,
        limit: 10,
        status: reportStatus,
        enabled: activeTab === 'reports',
    });

    const {
        feedbackList,
        pagination: feedbackPagination,
        isLoadingFeedback,
        refetchFeedback,
        updateFeedbackStatus,
        isUpdatingFeedbackStatus,
        updatingFeedbackId,
        updatingFeedbackStatusValue,
    } = useAdminFeedback({
        page: feedbackPage,
        limit: 10,
        status: feedbackStatus,
        enabled: activeTab === 'feedback',
    });

    const {
        products,
        pagination: productsPagination,
        isLoadingProducts,
        refetchProducts,
        deleteProduct,
        isDeletingProduct,
        deletingProductId,
    } = useAdminProducts({
        page: productPage,
        limit: 10,
        search: productSearch,
        enabled: activeTab === 'products',
    });

    const {
        providers,
        pagination: providersPagination,
        isLoadingProviders,
        refetchProviders,
        toggleVerification,
        isTogglingVerification,
        togglingProviderId,
        deleteProvider,
        isDeletingProvider,
        deletingProviderId,
    } = useAdminProviders({
        page: providerPage,
        limit: 10,
        search: providerSearch,
        verified: providerVerified,
        enabled: activeTab === 'providers',
    });

    const {
        jobs,
        pagination: jobsPagination,
        isLoadingJobs,
        refetchJobs,
        deleteJob,
        isDeletingJob,
        deletingJobId,
    } = useAdminJobs({
        page: jobPage,
        limit: 10,
        search: jobSearch,
        enabled: activeTab === 'jobs',
    });

    const {
        jobSeekers,
        pagination: seekersPagination,
        isLoadingJobSeekers,
        refetchJobSeekers,
        deleteJobSeeker,
        isDeletingJobSeeker,
        deletingJobSeekerId,
    } = useAdminJobSeekers({
        page: seekerPage,
        limit: 10,
        search: seekerSearch,
        enabled: activeTab === 'jobseekers',
    });

    const {
        users,
        pagination: usersPagination,
        isLoading: isLoadingUsers,
        refetch: refetchUsers,
        toggleUserVerification,
        isTogglingUserVerification,
        togglingUserId,
        toggleUserSuspension,
        isTogglingUserSuspension,
        suspendingUserId,
        deleteUser,
        isDeletingUser,
        deletingUserId,
    } = useAdminUsers({
        page: userPage,
        limit: 10,
        search: userSearch,
        enabled: activeTab === 'users',
    });


    const {
        ads,
        isLoadingAds,
        refetchAds,
        createAd,
        isCreatingAd,
        toggleAd,
        isTogglingAd,
        togglingAdId,
        deleteAd,
        isDeletingAd,
        deletingAdId,
    } = useAdminAds(activeTab === 'ads');

    const {
        data: promoHistoryData,
        isLoading: isLoadingPayments,
        refetch: refetchPayments,
    } = useAdminPromoHistory({
        page: paymentPage,
        limit: 10,
        status: paymentStatus,
        listingType: paymentType,
        search: paymentSearch,
        enabled: activeTab === 'payment',
    });

    const {
        data: advertHistoryData,
        isLoading: isLoadingAdvertPayments,
        refetch: refetchAdverts, // Matches your handleRefresh call!
    } = useAdminPromoHistory({
        page: advertPaymentPage,
        limit: 10,
        status: advertPaymentStatus,
        listingType: 'advert',
        search: advertPaymentSearch,
        enabled: activeTab === 'advert',
    });

    // 3. Auth & Role Guard
    if (isAuthLoading) {
        return (
            <SafeScreen>
                <View className="flex-1 bg-gray-50 items-center justify-center">
                    <ActivityIndicator size="large" color="#2563EB" />
                </View>
            </SafeScreen>
        );
    }

    if (user?.role !== 'admin') {
        return <Redirect href="/(tabs)" />;
    }

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/(tabs)');
        }
    };

    const handleRefresh = async () => {
        if (isRefreshing) return;
        setIsRefreshing(true);
        try {
            await Promise.all([
                refetchStats(),
                activeTab === 'review' ? refetchReviewListings() : Promise.resolve(),
                activeTab === 'reports' ? refetchReports() : Promise.resolve(),
                activeTab === 'feedback' ? refetchFeedback() : Promise.resolve(),
                activeTab === 'products' ? refetchProducts() : Promise.resolve(),
                activeTab === 'providers' ? refetchProviders() : Promise.resolve(),
                activeTab === 'jobs' ? refetchJobs() : Promise.resolve(),
                activeTab === 'jobseekers' ? refetchJobSeekers() : Promise.resolve(),
                activeTab === 'users' ? refetchUsers() : Promise.resolve(),
                activeTab === 'ads' ? refetchAds() : Promise.resolve(),
                activeTab === 'payment' ? refetchPayments() : Promise.resolve(),
                activeTab === 'advert' ? refetchAdverts() : Promise.resolve(),

            ]);
        } finally {
            setIsRefreshing(false);
        }
    };

    const getActiveListConfig = (): {
        data: any[];
        isLoading: boolean;
        pagination?: PaginationMeta;
        page: number;
        setPage: React.Dispatch<React.SetStateAction<number>>;
        emptyMessage: string;
    } => {
        switch (activeTab) {
            case 'review':
                return {
                    data: reviewListings,
                    isLoading: isLoadingReviewListings,
                    pagination: reviewPagination,
                    page: reviewPage,
                    setPage: setReviewPage,
                    emptyMessage: `No ${reviewStatus} listings to review in this category.`,
                };
            case 'reports':
                return {
                    data: reports,
                    isLoading: isLoadingReports,
                    pagination: reportsPagination,
                    page: reportPage,
                    setPage: setReportPage,
                    emptyMessage: 'No reports found for this filter.',
                };
            case 'feedback':
                return {
                    data: feedbackList,
                    isLoading: isLoadingFeedback,
                    pagination: feedbackPagination,
                    page: feedbackPage,
                    setPage: setFeedbackPage,
                    emptyMessage: 'No feedback found for this filter.',
                };
            case 'products':
                return {
                    data: products,
                    isLoading: isLoadingProducts,
                    pagination: productsPagination,
                    page: productPage,
                    setPage: setProductPage,
                    emptyMessage: productSearch ? 'No matching products found.' : 'No products available.',
                };
            case 'providers':
                return {
                    data: providers,
                    isLoading: isLoadingProviders,
                    pagination: providersPagination,
                    page: providerPage,
                    setPage: setProviderPage,
                    emptyMessage: 'No service providers found.',
                };
            case 'jobs':
                return {
                    data: jobs,
                    isLoading: isLoadingJobs,
                    pagination: jobsPagination,
                    page: jobPage,
                    setPage: setJobPage,
                    emptyMessage: jobSearch ? 'No matching jobs found.' : 'No jobs available.',
                };
            case 'jobseekers':
                return {
                    data: jobSeekers,
                    isLoading: isLoadingJobSeekers,
                    pagination: seekersPagination,
                    page: seekerPage,
                    setPage: setSeekerPage,
                    emptyMessage: seekerSearch ? 'No matching job seekers found.' : 'No job seekers found.',
                };
            case 'users':
                return {
                    data: users,
                    isLoading: isLoadingUsers,
                    pagination: usersPagination,
                    page: userPage,
                    setPage: setUserPage,
                    emptyMessage: userSearch ? 'No matching users found.' : 'No users found.',
                };

            case 'ads':
                return {
                    data: ads,
                    isLoading: isLoadingAds,
                    page: 1,
                    setPage: () => { },
                    emptyMessage: 'No advertisements created yet.',
                };

            case 'payment':
                return {
                    data: promoHistoryData?.payments || [],
                    isLoading: isLoadingPayments,
                    pagination: promoHistoryData?.pagination,
                    page: paymentPage,
                    setPage: setPaymentPage,
                    emptyMessage: paymentSearch
                        ? 'No matching payment records found.'
                        : 'No promo payments recorded yet.',
                };


            case 'advert':
                return {
                    data: advertHistoryData?.payments || [],
                    isLoading: isLoadingAdvertPayments,
                    pagination: advertHistoryData?.pagination,
                    page: advertPaymentPage,
                    setPage: setAdvertPaymentPage,
                    emptyMessage: advertPaymentSearch
                        ? 'No matching advert payment records found.'
                        : 'No advert payments recorded yet.',
                };


        }
    };

    const activeConfig = getActiveListConfig();

    const renderItem = ({ item }: { item: any }) => {
        const cardContent = (() => {
            switch (activeTab) {
                case 'review':
                    return (
                        <AdminListingReviewCard
                            item={item}
                            listingType={reviewType}
                            onApprove={(listingId) =>
                                reviewListing({ listingId, action: 'approved' })
                            }
                            onReject={(listingId, rejectionReason) =>
                                reviewListing({ listingId, action: 'rejected', rejectionReason })
                            }
                            isReviewing={isReviewingListing && reviewingListingId === item._id}
                            reviewingAction={
                                reviewingListingId === item._id ? reviewingAction : null
                            }
                        />
                    );
                case 'reports':
                    return (
                        <AdminReportCard
                            report={item}
                            onUpdateStatus={updateReportStatus}
                            isBusy={isUpdatingStatus && updatingReportId === item._id}
                        />
                    );
                case 'feedback':
                    return (
                        <AdminFeedbackCard
                            item={item}
                            onUpdateStatus={(feedbackId, nextStatus) =>
                                updateFeedbackStatus({ feedbackId, status: nextStatus })
                            }
                            isUpdating={isUpdatingFeedbackStatus && updatingFeedbackId === item._id}
                            updatingStatus={
                                updatingFeedbackId === item._id ? updatingFeedbackStatusValue : null
                            }
                        />
                    );
                case 'products':
                    return (
                        <AdminProductCard
                            product={item}
                            onDelete={(productId) => deleteProduct(productId)}
                            isDeleting={isDeletingProduct && deletingProductId === item._id}
                        />
                    );
                case 'providers':
                    return (
                        <AdminProviderCard
                            provider={item}
                            onToggleVerify={(providerId) => toggleVerification(providerId)}
                            isToggling={isTogglingVerification && togglingProviderId === item._id}
                            onDelete={(providerId) => deleteProvider(providerId)}
                            isDeleting={isDeletingProvider && deletingProviderId === item._id}
                        />
                    );
                case 'jobs':
                    return (
                        <AdminJobCard
                            job={item}
                            onDelete={(jobId) => deleteJob(jobId)}
                            isDeleting={isDeletingJob && deletingJobId === item._id}
                        />
                    );
                case 'jobseekers':
                    return (
                        <AdminJobSeekerCard
                            seeker={item}
                            onDelete={(seekerId) => deleteJobSeeker(seekerId)}
                            isDeleting={isDeletingJobSeeker && deletingJobSeekerId === item._id}
                        />
                    );
                case 'users':
                    return (
                        <AdminUserCard
                            user={item}
                            onToggleVerify={toggleUserVerification}
                            isToggling={isTogglingUserVerification && togglingUserId === (item._id || item.id)}
                            onToggleSuspend={toggleUserSuspension}
                            isSuspending={isTogglingUserSuspension && suspendingUserId === (item._id || item.id)}
                            onDelete={deleteUser}
                            isDeleting={isDeletingUser && deletingUserId === (item._id || item.id)}
                        />
                    );
                case 'ads':
                    return (
                        <AdminAdCard
                            ad={item}
                            onToggle={toggleAd}
                            isToggling={isTogglingAd && togglingAdId === item._id}
                            onDelete={deleteAd}
                            isDeleting={isDeletingAd && deletingAdId === item._id}
                        />
                    );

                case 'payment':
                    return <AdminPromoPaymentCard payment={item} />;

                // Inside renderItem switch(activeTab):
                case 'advert':
                    return <AdminPromoPaymentCard payment={item} />;

                default:
                    return null;
            }
        })();

        return <View className="w-full max-w-2xl self-center px-4">{cardContent}</View>;
    };

    const renderListFooter = () => {
        const pagination = activeConfig.pagination;
        if (!pagination || pagination.totalPages <= 1) return <View className="h-12" />;

        return (
            <View className="w-full max-w-2xl self-center px-4">
                <View className="flex-row items-center justify-between bg-white border border-gray-100 rounded-2xl px-4 py-3 mt-2 mb-12 shadow-xs">
                    <TouchableOpacity
                        disabled={activeConfig.page <= 1}
                        onPress={() => activeConfig.setPage((p) => Math.max(1, p - 1))}
                        className={`flex-row items-center px-3 py-1.5 rounded-xl ${activeConfig.page <= 1 ? 'opacity-40' : 'bg-gray-100'
                            }`}
                    >
                        <Ionicons name="chevron-back" size={16} color="#374151" />
                        <Text className="text-xs font-semibold text-gray-700 ml-1">Prev</Text>
                    </TouchableOpacity>

                    <Text className="text-xs font-medium text-gray-600">
                        Page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalItems})
                    </Text>

                    <TouchableOpacity
                        disabled={!pagination.hasNextPage}
                        onPress={() => activeConfig.setPage((p) => p + 1)}
                        className={`flex-row items-center px-3 py-1.5 rounded-xl ${!pagination.hasNextPage ? 'opacity-40' : 'bg-gray-100'
                            }`}
                    >
                        <Text className="text-xs font-semibold text-gray-700 mr-1">Next</Text>
                        <Ionicons name="chevron-forward" size={16} color="#374151" />
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeScreen>
            <View
                className="flex-1 bg-gray-50 overflow-hidden"
                style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
            >
                {/* Sticky Top Bar (Matches FeedbackScreen) */}
                <View className="px-5 pt-12 pb-4 bg-white border-b border-gray-100 flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1 pr-3">
                        <TouchableOpacity
                            onPress={handleBack}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            className="mr-3 p-1"
                        >
                            <Ionicons name="arrow-back" size={24} color="#111827" />
                        </TouchableOpacity>
                        <Text className="text-xl font-bold text-gray-900" numberOfLines={1}>
                            Admin Dashboard
                        </Text>
                    </View>

                    <View className="flex-row items-center gap-2.5">
                        <RefreshButton onRefresh={handleRefresh} isRefreshing={isRefreshing} />

                        <TouchableOpacity
                            onPress={() => setIsMenuOpen(true)}
                            activeOpacity={0.75}
                            style={{ width: 42, height: 42 }}
                            className="bg-gray-900 rounded-xl items-center justify-center relative"
                        >
                            <Ionicons name="menu" size={24} color="#FFFFFF" />
                            {unreadCount > 0 && (
                                <View className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 border border-white" />
                            )}
                        </TouchableOpacity>
                    </View>
                </View>

                <FlatList
                    data={activeConfig.data}
                    keyExtractor={(item, index) => item?._id || `${activeTab}-${index}`}
                    renderItem={renderItem}
                    ListHeaderComponent={
                        <View className="w-full">
                            {!isLoadingStats && stats && (
                                <View className="w-full max-w-2xl self-center px-4 mb-1">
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
                                                {showChart ? 'Hide Graph' : 'Show Graph'}
                                            </Text>
                                        </TouchableOpacity>
                                    </View>

                                    {showChart && (
                                        <AdminOverviewChart
                                            stats={stats}
                                            onSelectTab={(tab) => setActiveTab(tab)}
                                        />
                                    )}
                                </View>
                            )}
                            <AdminTabsHeader
                                activeTab={activeTab}
                                onSelectTab={setActiveTab}
                                stats={stats}
                                isLoadingStats={isLoadingStats}
                                reviewType={reviewType}
                                onChangeReviewType={(type) => {
                                    setReviewType(type);
                                    setReviewPage(1);
                                }}
                                reviewStatus={reviewStatus}
                                onChangeReviewStatus={(status) => {
                                    setReviewStatus(status);
                                    setReviewPage(1);
                                }}
                                reportStatus={reportStatus}
                                onChangeReportStatus={(status) => {
                                    setReportStatus(status);
                                    setReportPage(1);
                                }}
                                feedbackStatus={feedbackStatus}
                                onChangeFeedbackStatus={(status) => {
                                    setFeedbackStatus(status);
                                    setFeedbackPage(1);
                                }}
                                productSearch={productSearch}
                                onChangeProductSearch={(text) => {
                                    setProductSearch(text);
                                    setProductPage(1);
                                }}
                                providerSearch={providerSearch}
                                onChangeProviderSearch={(text) => {
                                    setProviderSearch(text);
                                    setProviderPage(1);
                                }}
                                providerVerified={providerVerified}
                                onChangeProviderVerified={(verified) => {
                                    setProviderVerified(verified);
                                    setProviderPage(1);
                                }}
                                jobSearch={jobSearch}
                                onChangeJobSearch={(text) => {
                                    setJobSearch(text);
                                    setJobPage(1);
                                }}
                                seekerSearch={seekerSearch}
                                onChangeSeekerSearch={(text) => {
                                    setSeekerSearch(text);
                                    setSeekerPage(1);
                                }}
                                userSearch={userSearch}
                                onChangeUserSearch={(text) => {
                                    setUserSearch(text);
                                    setUserPage(1);
                                }}
                            />
                            {activeTab === 'ads' && (
                                <View className="w-full max-w-2xl self-center px-4">
                                    <AdminCreateAdForm
                                        onSubmit={createAd}
                                        isSubmitting={isCreatingAd}
                                    />
                                </View>
                            )}

                            {activeTab === 'payment' && (
                                <AdminPromoPaymentsHeader
                                    summary={promoHistoryData?.summary}
                                    search={paymentSearch}
                                    onChangeSearch={(text) => {
                                        setPaymentSearch(text);
                                        setPaymentPage(1);
                                    }}
                                    status={paymentStatus}
                                    onChangeStatus={(nextStatus) => {
                                        setPaymentStatus(nextStatus);
                                        setPaymentPage(1);
                                    }}
                                    listingType={paymentType}
                                    onChangeListingType={(nextType) => {
                                        setPaymentType(nextType);
                                        setPaymentPage(1);
                                    }}
                                />
                            )}

                            {activeTab === 'advert' && (
                                <AdminPromoPaymentsHeader
                                    summary={advertHistoryData?.summary}
                                    search={advertPaymentSearch}
                                    onChangeSearch={(text) => {
                                        setAdvertPaymentSearch(text);
                                        setAdvertPaymentPage(1);
                                    }}
                                    status={advertPaymentStatus}
                                    onChangeStatus={(nextStatus) => {
                                        setAdvertPaymentStatus(nextStatus);
                                        setAdvertPaymentPage(1);
                                    }}
                                    listingType="advert"
                                    onChangeListingType={() => { }}
                                />
                            )}


                        </View>
                    }
                    ListFooterComponent={renderListFooter}
                    contentContainerStyle={{ paddingTop: 16, paddingBottom: 140 }}
                    showsVerticalScrollIndicator={Platform.OS === 'web'}
                    ItemSeparatorComponent={() => <View className="h-3" />}
                    keyboardShouldPersistTaps="handled"
                    ListEmptyComponent={
                        <View className="w-full max-w-2xl self-center px-4">
                            {activeConfig.isLoading ? (
                                <View className="py-16 items-center justify-center">
                                    <ActivityIndicator size="large" color="#2563EB" />
                                    <Text className="text-xs text-gray-500 mt-3">
                                        Loading {activeTab}...
                                    </Text>
                                </View>
                            ) : (
                                <View className="py-16 items-center justify-center bg-white rounded-3xl border border-gray-100 shadow-xs">
                                    <Ionicons name="folder-open-outline" size={36} color="#9CA3AF" />
                                    <Text className="text-sm text-gray-500 mt-2">
                                        {activeConfig.emptyMessage}
                                    </Text>
                                </View>
                            )}
                        </View>
                    }
                />

                <ProfileMenuDrawer
                    visible={isMenuOpen}
                    onClose={() => setIsMenuOpen(false)}
                    isAdmin={isAdmin}
                    unreadCount={unreadCount}
                />
            </View>
        </SafeScreen>
    );
}
