import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../contexts/authContext';
import {
  User,
  Product,
  Report,
  ServiceProvider,
  Job,
  JobSeekerProfile,
  ReportStatus,
  ReportTargetType,
  FeedbackItem,
  FeedbackStatus,
  PaginationMeta,
  DashboardStatsResponse,
  RegionalStatsResponse,
  RegionStat,
  ListingModerationType,
  ModerationStatus,
  ModeratableListing,
} from '../types';
import { Alert } from 'react-native';


// --- Response & Parameter Types ---

interface PaginatedUsersResponse {
  success: boolean;
  users: User[];
  pagination: PaginationMeta;
}

interface PaginatedProductsResponse {
  success: boolean;
  products: Product[];
  pagination: PaginationMeta;
}

interface PaginatedReportsResponse {
  success: boolean;
  reports: Report[];
  pagination: PaginationMeta;
}

interface PaginatedProvidersResponse {
  success: boolean;
  providers: ServiceProvider[];
  pagination: PaginationMeta;
}

interface PaginatedJobsResponse {
  success: boolean;
  jobs: Job[];
  pagination: PaginationMeta;
}

interface PaginatedJobSeekersResponse {
  success: boolean;
  jobSeekers: JobSeekerProfile[];
  pagination: PaginationMeta;
}

interface AdminListParams {
  page?: number;
  limit?: number;
  search?: string;
  enabled?: boolean;
}

interface AdminReportsParams {
  page?: number;
  limit?: number;
  status?: ReportStatus;
  targetType?: ReportTargetType;
  enabled?: boolean;
}

interface AdminProvidersParams {
  page?: number;
  limit?: number;
  search?: string;
  verified?: 'true' | 'false';
  enabled?: boolean;
}

interface UseAdminFeedbackParams {
  page?: number;
  limit?: number;
  status?: FeedbackStatus;
  enabled?: boolean;
}

interface PaginatedFeedbackResponse {
  success: boolean;
  feedback: FeedbackItem[];
  pagination: PaginationMeta;
}

interface PaginatedListingReviewResponse<T = ModeratableListing> {
  success: boolean;
  listings: T[];
  pagination: PaginationMeta;
}

interface AdminListingReviewParams {
  type: ListingModerationType;
  status?: ModerationStatus | 'all';
  page?: number;
  limit?: number;
  enabled?: boolean;
}

interface ReviewListingPayload {
  listingId: string;
  action: 'approved' | 'rejected';
  rejectionReason?: string;
}

const DEFAULT_STALE_TIME = 1000 * 30; // 30 seconds

// Internal helper: Ensures auth is initialized, user is an admin, and caller enabled the query
const useCanFetchAdmin = (externalEnabled = true) => {
  const { user, isInitializing } = useAuth();
  const isAdmin = !isInitializing && user?.role === 'admin';
  return isAdmin && externalEnabled;
};

// 1. Dashboard Overview Stats Hook (GET /admin/stats)
export const useAdminStats = (enabled = true) => {
  const canFetch = useCanFetchAdmin(enabled);

  return useQuery<DashboardStatsResponse['stats']>({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const { data } = await api.get<DashboardStatsResponse>('/admin/stats');
      return data.stats;
    },
    enabled: canFetch,
    staleTime: DEFAULT_STALE_TIME,
  });
};

// 2. Regional Stats Hook (GET /admin/regional-stats)
export const useAdminRegionalStats = (enabled = true) => {
  const canFetch = useCanFetchAdmin(enabled);

  return useQuery<{ summary: RegionalStatsResponse['summary']; regions: RegionStat[] }>({
    queryKey: ['admin-regional-stats'],
    queryFn: async () => {
      const { data } = await api.get<any>('/admin/regional-stats');
      return data.regionalStats ?? data;
    },
    enabled: canFetch,
    staleTime: DEFAULT_STALE_TIME,
  });
};


// 3. Manage Users & Cascading Delete Hook (GET /admin/users & DELETE /admin/users/:id)
export const useAdminUsers = (params: AdminListParams = {}) => {
  const queryClient = useQueryClient();
  const { page = 1, limit = 10, search = '', enabled = true } = params;
  const canFetch = useCanFetchAdmin(enabled);

  const usersQuery = useQuery<PaginatedUsersResponse>({
    queryKey: ['admin-users', { page, limit, search }],
    queryFn: async () => {
      const { data } = await api.get<PaginatedUsersResponse>('/admin/users', {
        params: { page, limit, search: search || undefined },
      });
      return data;
    },
    enabled: canFetch,
    staleTime: DEFAULT_STALE_TIME,
    placeholderData: (previousData) => previousData,
  });


  const toggleUserVerificationMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.patch<{
        success: boolean;
        message: string;
        user: User;
      }>(`/admin/users/${userId}/verify`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

    const toggleUserSuspensionMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.patch<{
        success: boolean;
        message: string;
        user: User;
      }>(`/admin/users/${userId}/suspend`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to update user suspension status';
      Alert.alert('Error', msg);
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.delete<{ success: boolean; message: string }>(
        `/admin/users/${userId}`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-job-seekers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-listing-review'] });
    },
  });

   return {
    data: usersQuery.data,
    users: usersQuery.data?.users || [],
    pagination: usersQuery.data?.pagination,
    isLoading: usersQuery.isLoading,
    refetch: usersQuery.refetch,

    toggleUserVerification: toggleUserVerificationMutation.mutate,
    isTogglingUserVerification: toggleUserVerificationMutation.isPending,
    togglingUserId: toggleUserVerificationMutation.isPending
      ? toggleUserVerificationMutation.variables
      : null,

    toggleUserSuspension: toggleUserSuspensionMutation.mutate,
    isTogglingUserSuspension: toggleUserSuspensionMutation.isPending,
    suspendingUserId: toggleUserSuspensionMutation.isPending
      ? toggleUserSuspensionMutation.variables
      : null,

    deleteUser: deleteUserMutation.mutate,
    deleteUserAsync: deleteUserMutation.mutateAsync,
    isDeletingUser: deleteUserMutation.isPending,
    deletingUserId: deleteUserMutation.isPending ? deleteUserMutation.variables : null,
  };

}

// 4. Pre-Publish Listing Review Hook (GET /admin/listings/review & PATCH /admin/listings/review/:type/:id)
export const useAdminListingReview = <T extends ModeratableListing = ModeratableListing>(
  params: AdminListingReviewParams
) => {
  const queryClient = useQueryClient();
  const { type, status = 'pending', page = 1, limit = 10, enabled = true } = params;
  const canFetch = useCanFetchAdmin(enabled);

  const reviewQuery = useQuery<PaginatedListingReviewResponse<T>>({
    queryKey: ['admin-listing-review', { type, status, page, limit }],
    queryFn: async () => {
      const { data } = await api.get<PaginatedListingReviewResponse<T>>('/admin/listings/review', {
        params: { type, status, page, limit },
      });
      return data;
    },
    enabled: canFetch,
    staleTime: DEFAULT_STALE_TIME,
    placeholderData: (previousData) => previousData,
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ listingId, action, rejectionReason }: ReviewListingPayload) => {
      const { data } = await api.patch<{
        success: boolean;
        message: string;
        listing: T;
      }>(`/admin/listings/review/${type}/${listingId}`, {
        action,
        rejectionReason,
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-listing-review'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-job-seekers'] });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to review listing.';
      if (typeof window !== 'undefined' && window.alert) {
        window.alert(`Review Error: ${msg}`);
      }
      Alert.alert('Review Error', msg);
    },
  });


  return {
    listings: reviewQuery.data?.listings || [],
    pagination: reviewQuery.data?.pagination,
    isLoadingListings: reviewQuery.isLoading,
    isListingsError: reviewQuery.isError,
    refetchListings: reviewQuery.refetch,

    reviewListing: reviewMutation.mutate,
    reviewListingAsync: reviewMutation.mutateAsync,
    isReviewingListing: reviewMutation.isPending,
    reviewingListingId: reviewMutation.isPending ? reviewMutation.variables?.listingId : null,
    reviewingAction: reviewMutation.isPending ? reviewMutation.variables?.action : null,
  };
};

// 5. Manage Products & Delete Hook (GET /admin/all-products & DELETE /admin/delete/:id)
export const useAdminProducts = (params: AdminListParams = {}) => {
  const queryClient = useQueryClient();
  const { page = 1, limit = 10, search = '', enabled = true } = params;
  const canFetch = useCanFetchAdmin(enabled);

  const productsQuery = useQuery<PaginatedProductsResponse>({
    queryKey: ['admin-products', { page, limit, search }],
    queryFn: async () => {
      const { data } = await api.get<PaginatedProductsResponse>('/admin/all-products', {
        params: { page, limit, search: search || undefined },
      });
      return data;
    },
    enabled: canFetch,
    staleTime: DEFAULT_STALE_TIME,
    placeholderData: (previousData) => previousData,
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (productId: string) => {
      const { data } = await api.delete<{ success: boolean; message: string }>(
        `/admin/delete/${productId}`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  return {
    products: productsQuery.data?.products || [],
    pagination: productsQuery.data?.pagination,
    isLoadingProducts: productsQuery.isLoading,
    isProductsError: productsQuery.isError,
    refetchProducts: productsQuery.refetch,

    deleteProduct: deleteProductMutation.mutate,
    deleteProductAsync: deleteProductMutation.mutateAsync,
    isDeletingProduct: deleteProductMutation.isPending,
    deletingProductId: deleteProductMutation.isPending ? deleteProductMutation.variables : null,
  };
};

// 6. Manage Reports & Status Updates Hook (GET /admin/reports & PATCH /admin/reports/:id)
export const useAdminReports = (params: AdminReportsParams = {}) => {
  const queryClient = useQueryClient();
  const { page = 1, limit = 10, status, targetType, enabled = true } = params;
  const canFetch = useCanFetchAdmin(enabled);

  const reportsQuery = useQuery<PaginatedReportsResponse>({
    queryKey: ['admin-reports', { page, limit, status, targetType }],
    queryFn: async () => {
      const { data } = await api.get<PaginatedReportsResponse>('/admin/reports', {
        params: { page, limit, status, targetType },
      });
      return data;
    },
    enabled: canFetch,
    staleTime: DEFAULT_STALE_TIME,
    placeholderData: (previousData) => previousData,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ reportId, status }: { reportId: string; status: ReportStatus }) => {
      const { data } = await api.patch<{ success: boolean; message: string; report: Report }>(
        `/admin/reports/${reportId}`,
        { status }
      );
      return data.report;
    },
       onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  return {
    reports: reportsQuery.data?.reports || [],
    pagination: reportsQuery.data?.pagination,
    isLoadingReports: reportsQuery.isLoading,
    refetchReports: reportsQuery.refetch,

    updateReportStatus: updateStatusMutation.mutate,
    isUpdatingStatus: updateStatusMutation.isPending,
    updatingReportId: updateStatusMutation.isPending
      ? updateStatusMutation.variables?.reportId
      : null,
  };
};

// 7. Manage Service Providers Hook (GET /admin/providers, PATCH /verify, DELETE /:id)
export const useAdminProviders = (params: AdminProvidersParams = {}) => {
  const queryClient = useQueryClient();
  const { page = 1, limit = 10, search = '', verified, enabled = true } = params;
  const canFetch = useCanFetchAdmin(enabled);

  const providersQuery = useQuery<PaginatedProvidersResponse>({
    queryKey: ['admin-providers', { page, limit, search, verified }],
    queryFn: async () => {
      const { data } = await api.get<PaginatedProvidersResponse>('/admin/providers', {
        params: { page, limit, search: search || undefined, verified },
      });
      return data;
    },
    enabled: canFetch,
    staleTime: DEFAULT_STALE_TIME,
    placeholderData: (previousData) => previousData,
  });

  const toggleVerificationMutation = useMutation({
    mutationFn: async (providerId: string) => {
      const { data } = await api.patch<{
        success: boolean;
        message: string;
        provider: ServiceProvider;
      }>(`/admin/providers/${providerId}/verify`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
    },
  });

  const deleteProviderMutation = useMutation({
    mutationFn: async (providerId: string) => {
      const { data } = await api.delete<{ success: boolean; message: string }>(
        `/admin/providers/${providerId}`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  return {
    providers: providersQuery.data?.providers || [],
    pagination: providersQuery.data?.pagination,
    isLoadingProviders: providersQuery.isLoading,
    refetchProviders: providersQuery.refetch,

    toggleVerification: toggleVerificationMutation.mutate,
    isTogglingVerification: toggleVerificationMutation.isPending,
    togglingProviderId: toggleVerificationMutation.isPending
      ? toggleVerificationMutation.variables
      : null,

    deleteProvider: deleteProviderMutation.mutate,
    isDeletingProvider: deleteProviderMutation.isPending,
    deletingProviderId: deleteProviderMutation.isPending
      ? deleteProviderMutation.variables
      : null,
  };
};

// 8. Manage Jobs Hook (GET /admin/jobs & DELETE /admin/jobs/:id)
export const useAdminJobs = (params: AdminListParams = {}) => {
  const queryClient = useQueryClient();
  const { page = 1, limit = 10, search = '', enabled = true } = params;
  const canFetch = useCanFetchAdmin(enabled);

  const jobsQuery = useQuery<PaginatedJobsResponse>({
    queryKey: ['admin-jobs', { page, limit, search }],
    queryFn: async () => {
      const { data } = await api.get<PaginatedJobsResponse>('/admin/jobs', {
        params: { page, limit, search: search || undefined },
      });
      return data;
    },
    enabled: canFetch,
    staleTime: DEFAULT_STALE_TIME,
    placeholderData: (previousData) => previousData,
  });

  const deleteJobMutation = useMutation({
    mutationFn: async (jobId: string) => {
      const { data } = await api.delete<{ success: boolean; message: string }>(
        `/admin/jobs/${jobId}`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  return {
    jobs: jobsQuery.data?.jobs || [],
    pagination: jobsQuery.data?.pagination,
    isLoadingJobs: jobsQuery.isLoading,
    refetchJobs: jobsQuery.refetch,

    deleteJob: deleteJobMutation.mutate,
    isDeletingJob: deleteJobMutation.isPending,
    deletingJobId: deleteJobMutation.isPending ? deleteJobMutation.variables : null,
  };
};

// 9. Manage Job Seekers Hook (GET /admin/job-seekers & DELETE /admin/job-seekers/:id)
export const useAdminJobSeekers = (params: AdminListParams = {}) => {
  const queryClient = useQueryClient();
  const { page = 1, limit = 10, search = '', enabled = true } = params;
  const canFetch = useCanFetchAdmin(enabled);

  const seekersQuery = useQuery<PaginatedJobSeekersResponse>({
    queryKey: ['admin-job-seekers', { page, limit, search }],
    queryFn: async () => {
      const { data } = await api.get<PaginatedJobSeekersResponse>('/admin/job-seekers', {
        params: { page, limit, search: search || undefined },
      });
      return data;
    },
    enabled: canFetch,
    staleTime: DEFAULT_STALE_TIME,
    placeholderData: (previousData) => previousData,
  });

  const deleteJobSeekerMutation = useMutation({
    mutationFn: async (seekerId: string) => {
      const { data } = await api.delete<{ success: boolean; message: string }>(
        `/admin/job-seekers/${seekerId}`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-job-seekers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  return {
    jobSeekers: seekersQuery.data?.jobSeekers || [],
    pagination: seekersQuery.data?.pagination,
    isLoadingJobSeekers: seekersQuery.isLoading,
    refetchJobSeekers: seekersQuery.refetch,

    deleteJobSeeker: deleteJobSeekerMutation.mutate,
    isDeletingJobSeeker: deleteJobSeekerMutation.isPending,
    deletingJobSeekerId: deleteJobSeekerMutation.isPending
      ? deleteJobSeekerMutation.variables
      : null,
  };
};

// 10. Manage Feedback Hook (GET /admin/feedback & PATCH /admin/feedback/:id/status)
export const useAdminFeedback = (params: UseAdminFeedbackParams = {}) => {
  const queryClient = useQueryClient();
  const { page = 1, limit = 10, status, enabled = true } = params;
  const canFetch = useCanFetchAdmin(enabled);

  const feedbackQuery = useQuery<PaginatedFeedbackResponse>({
    queryKey: ['admin-feedback', { page, limit, status }],
    queryFn: async () => {
      const { data } = await api.get<PaginatedFeedbackResponse>('/admin/feedback', {
        params: { page, limit, status },
      });
      return data;
    },
    enabled: canFetch,
    staleTime: DEFAULT_STALE_TIME,
    placeholderData: (previousData) => previousData,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({
      feedbackId,
      status,
    }: {
      feedbackId: string;
      status: FeedbackStatus;
    }) => {
      const { data } = await api.patch<{
        success: boolean;
        message: string;
        feedback: FeedbackItem;
      }>(`/admin/feedback/${feedbackId}/status`, { status });
      return data.feedback;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-feedback'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  return {
    feedbackList: feedbackQuery.data?.feedback || [],
    pagination: feedbackQuery.data?.pagination,
    isLoadingFeedback: feedbackQuery.isLoading,
    refetchFeedback: feedbackQuery.refetch,

    updateFeedbackStatus: updateStatusMutation.mutate,
    isUpdatingFeedbackStatus: updateStatusMutation.isPending,
    updatingFeedbackId: updateStatusMutation.isPending
      ? updateStatusMutation.variables?.feedbackId
      : null,
    updatingFeedbackStatusValue: updateStatusMutation.isPending
      ? updateStatusMutation.variables?.status
      : null,
  };
};

// 12. Delete Abusive Provider Review Hook (DELETE /admin/reviews/:id)
export const useAdminDeleteReview = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reviewId: string) => {
      const { data } = await api.delete<{ success: boolean; message: string }>(
        `/admin/reviews/${reviewId}`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['provider-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
    },
  });
};

