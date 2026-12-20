import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ReportStatus,
  FeedbackStatus,
  ListingModerationType,
  ModerationStatus,
  DashboardStatsResponse,
} from '../../types';

export type AdminTab =
  | 'review'
  | 'reports'
  | 'feedback'
  | 'products'
  | 'providers'
  | 'jobs'
  | 'jobseekers'
  | 'users'
  | 'ads'
  | 'payment'
  

const ADMIN_TABS: { key: AdminTab; label: string }[] = [
  { key: 'review', label: 'Review Listings' },
  { key: 'reports', label: 'Reports' },
  { key: 'feedback', label: 'Feedback' },
  { key: 'products', label: 'Products' },
  { key: 'providers', label: 'Providers' },
  { key: 'jobs', label: 'Jobs' },
  { key: 'jobseekers', label: 'Job Seekers' },
  { key: 'users', label: 'Users' },
    { key: 'ads', label: 'Ads' },
    { key: 'payment', label: 'Payments' },
];

const REVIEW_TYPE_FILTERS: { label: string; value: ListingModerationType }[] = [
  { label: 'Products', value: 'product' },
  { label: 'Services', value: 'provider' },
  { label: 'Jobs', value: 'job' },
  { label: 'Seek Job', value: 'seek_job' },
];

const MODERATION_STATUS_FILTERS: { label: string; value: ModerationStatus | 'all' }[] = [
  { label: 'Pending Review', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
];

const STATUS_FILTERS: { label: string; value?: ReportStatus }[] = [
  { label: 'All', value: undefined },
  { label: 'Pending', value: 'pending' },
  { label: 'Under Review', value: 'under_review' },
  { label: 'Resolved', value: 'resolved' },
  { label: 'Dismissed', value: 'dismissed' },
];

const FEEDBACK_STATUS_FILTERS: { label: string; value?: FeedbackStatus }[] = [
  { label: 'All', value: undefined },
  { label: 'New', value: 'new' },
  { label: 'Reviewed', value: 'reviewed' },
  { label: 'Resolved', value: 'resolved' },
];

interface AdminTabsHeaderProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  stats?: DashboardStatsResponse['stats'];
  isLoadingStats: boolean;

  // Review Listings filters
  reviewType: ListingModerationType;
  onChangeReviewType: (type: ListingModerationType) => void;
  reviewStatus: ModerationStatus | 'all';
  onChangeReviewStatus: (status: ModerationStatus | 'all') => void;

  // Reports filter
  reportStatus?: ReportStatus;
  onChangeReportStatus: (status?: ReportStatus) => void;

  // Feedback filter
  feedbackStatus?: FeedbackStatus;
  onChangeFeedbackStatus: (status?: FeedbackStatus) => void;

  // Products search
  productSearch: string;
  onChangeProductSearch: (text: string) => void;

  // Providers search & verification filter
  providerSearch: string;
  onChangeProviderSearch: (text: string) => void;
  providerVerified?: 'true' | 'false';
  onChangeProviderVerified: (verified?: 'true' | 'false') => void;

  // Jobs search
  jobSearch: string;
  onChangeJobSearch: (text: string) => void;

  // Job seekers search
  seekerSearch: string;
  onChangeSeekerSearch: (text: string) => void;

  // Users search
  userSearch: string;
  onChangeUserSearch: (text: string) => void;
}

export default function AdminTabsHeader({
  activeTab,
  onSelectTab,
  stats,
  isLoadingStats,
  reviewType,
  onChangeReviewType,
  reviewStatus,
  onChangeReviewStatus,
  reportStatus,
  onChangeReportStatus,
  feedbackStatus,
  onChangeFeedbackStatus,
  productSearch,
  onChangeProductSearch,
  providerSearch,
  onChangeProviderSearch,
  providerVerified,
  onChangeProviderVerified,
  jobSearch,
  onChangeJobSearch,
  seekerSearch,
  onChangeSeekerSearch,
  userSearch,
  onChangeUserSearch,
}: AdminTabsHeaderProps) {
  const renderSearchBar = (
    value: string,
    onChangeText: (text: string) => void,
    placeholder: string
  ) => (
    <View className="flex-row items-center bg-white border border-gray-200 rounded-2xl px-3.5 py-2.5 mb-3 shadow-xs">
      <Ionicons name="search-outline" size={18} color="#9CA3AF" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        className="flex-1 ml-2.5 text-sm text-gray-900"
        autoCapitalize="none"
        autoCorrect={false}
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChangeText('')} hitSlop={8}>
          <Ionicons name="close-circle" size={18} color="#9CA3AF" />
        </TouchableOpacity>
      )}
    </View>
  );

  const renderTabControls = () => {
    switch (activeTab) {
      case 'review':
        return (
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-2.5"
              contentContainerStyle={{ gap: 8 }}
            >
              {REVIEW_TYPE_FILTERS.map((opt) => {
                const isSelected = reviewType === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => onChangeReviewType(opt.value)}
                    className={`px-3.5 py-1.5 rounded-xl border ${
                      isSelected
                        ? 'bg-gray-900 border-gray-900'
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-white' : 'text-gray-700'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-3"
              contentContainerStyle={{ gap: 8 }}
            >
              {MODERATION_STATUS_FILTERS.map((opt) => {
                const isSelected = reviewStatus === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => onChangeReviewStatus(opt.value)}
                    className={`px-3.5 py-1.5 rounded-full border ${
                      isSelected
                        ? 'bg-blue-600 border-blue-600'
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-white' : 'text-gray-700'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        );

      case 'reports':
        return (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-3"
            contentContainerStyle={{ gap: 8 }}
          >
            {STATUS_FILTERS.map((filter) => {
              const isSelected = reportStatus === filter.value;
              return (
                <TouchableOpacity
                  key={filter.label}
                  onPress={() => onChangeReportStatus(filter.value)}
                  className={`px-3.5 py-1.5 rounded-full border ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600'
                      : 'bg-white border-gray-200'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      isSelected ? 'text-white' : 'text-gray-700'
                    }`}
                  >
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        );

      case 'feedback':
        return (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-3"
            contentContainerStyle={{ gap: 8 }}
          >
            {FEEDBACK_STATUS_FILTERS.map((filter) => {
              const isSelected = feedbackStatus === filter.value;
              return (
                <TouchableOpacity
                  key={filter.label}
                  onPress={() => onChangeFeedbackStatus(filter.value)}
                  className={`px-3.5 py-1.5 rounded-full border ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600'
                      : 'bg-white border-gray-200'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      isSelected ? 'text-white' : 'text-gray-700'
                    }`}
                  >
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        );

      case 'products':
        return renderSearchBar(
          productSearch,
          onChangeProductSearch,
          'Search products by name, category, or type...'
        );

      case 'providers':
        return (
          <View>
            {renderSearchBar(
              providerSearch,
              onChangeProviderSearch,
              'Search providers by business or service...'
            )}
            <View className="flex-row gap-2 mb-3">
              {[
                { label: 'All', value: undefined },
                { label: 'Verified', value: 'true' as const },
                { label: 'Unverified', value: 'false' as const },
              ].map((opt) => {
                const isSelected = providerVerified === opt.value;
                              return (
                  <TouchableOpacity
                    key={opt.label}
                    onPress={() => onChangeProviderVerified(opt.value)}
                    className={`px-3.5 py-1.5 rounded-full border ${
                      isSelected
                        ? 'bg-blue-600 border-blue-600'
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-white' : 'text-gray-700'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );

      case 'jobs':
        return renderSearchBar(
          jobSearch,
          onChangeJobSearch,
          'Search jobs by title, company, or location...'
        );

      case 'jobseekers':
        return renderSearchBar(
          seekerSearch,
          onChangeSeekerSearch,
          'Search job seekers by name, headline, or skills...'
        );

      case 'users':
        return renderSearchBar(
          userSearch,
          onChangeUserSearch,
          'Search users by name or email...'
        );
        
     
        case 'ads':
      case 'payment':
      default:
        return null;
    }
  };

  return (
    <View className="w-full max-w-2xl self-center px-4">
      {/* Intro Subtitle */}
      <View className="mb-4">
        <Text className="text-xl font-bold text-gray-900">
          Marketplace Moderation
        </Text>
        <Text className="text-xs text-gray-500 mt-1">
          Review listings, moderate reports, and manage platform users.
        </Text>
      </View>

         {/* Overview Stats Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={Platform.OS === 'web'}
        className="mb-4"
        contentContainerStyle={{
          gap: 10,
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 2,
        }}
      >
        {isLoadingStats ? (
          <View className="py-4 px-6 bg-white rounded-3xl border border-gray-100 shadow-xs">
            <ActivityIndicator size="small" color="#2563EB" />
          </View>
        ) : (
          [
            {
              label: 'Pending Review',
              value: stats?.pendingListings ?? 0,
              color: 'text-amber-600',
            },
            {
              label: 'Reports',
              value: stats?.totalReports ?? 0,
              color: 'text-red-600',
            },
            {
              label: 'Users',
              value: stats?.totalUsers ?? 0,
              color: 'text-blue-600',
            },
            {
              label: 'Products',
              value: stats?.totalProducts ?? 0,
              color: 'text-emerald-600',
            },
            {
              label: 'Providers',
              value: stats?.totalProviders ?? 0,
              color: 'text-purple-600',
            },
            {
              label: 'Jobs',
              value: stats?.totalJobs ?? 0,
              color: 'text-indigo-600',
            },
            {
              label: 'Job Seekers',
              value: stats?.totalJobSeekers ?? 0,
              color: 'text-cyan-600',
            },
          ].map((stat) => (
            <View
              key={stat.label}
              className="bg-white border border-gray-100 rounded-2xl px-4 py-3 min-w-[105px] items-center justify-center shadow-xs"
            >
              <Text className={`text-xl font-bold text-center ${stat.color}`}>
                {stat.value}
              </Text>
              <Text className="text-xs text-gray-500 text-center mt-0.5">
                {stat.label}
              </Text>
            </View>
          ))
        )}
      </ScrollView>


      {/* Navigation Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={Platform.OS==='web'}
        className="mb-3"
        contentContainerStyle={{ gap: 8 }}
      >
        {ADMIN_TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => onSelectTab(tab.key)}
              className={`px-4 py-2 rounded-full border ${
                isActive
                  ? 'bg-blue-600 border-blue-600'
                  : 'bg-white border-gray-200'
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  isActive ? 'text-white' : 'text-gray-700'
                }`}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Active Tab Filters / Search */}
      {renderTabControls()}
    </View>
  );
}
