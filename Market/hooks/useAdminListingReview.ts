import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../contexts/authContext';
import {
  PaginationMeta,
  ListingModerationType,
  ModerationStatus,
  ModeratableListing,
} from '../types';

const DEFAULT_STALE_TIME = 1000 * 30; // 30 seconds

const useCanFetchAdmin = (externalEnabled = true) => {
  const { user, isInitializing } = useAuth();
  const isAdmin = !isInitializing && user?.role === 'admin';
  return isAdmin && externalEnabled;
};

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

// Pre-Publish Listing Moderation Hook (GET /admin/listings/review & PATCH /admin/listings/review/:type/:id)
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
      queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-job-seekers'] });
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
