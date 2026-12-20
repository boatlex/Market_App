import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export interface AdminPromoHistoryFilters {
  page?: number;
  limit?: number;
  status?: 'all' | 'success' | 'pending' | 'failed';
  listingType?: 'all' | 'product' | 'job' | 'service' | 'seekJob' | 'advert';
  promoTier?: 'all' | 'regular' | 'premium';
  isConsumed?: 'all' | 'true' | 'false';
  search?: string;
  enabled?: boolean;
}

export const useAdminPromoHistory = (filters: AdminPromoHistoryFilters = {}) => {
  const {
    page = 1,
    limit = 20,
    status = 'all',
    listingType = 'all',
    promoTier = 'all',
    isConsumed = 'all',
    search = '',
    enabled = true,
  } = filters;

  return useQuery({
    queryKey: [
      'admin-promo-history',
      { page, limit, status, listingType, promoTier, isConsumed, search },
    ],
    queryFn: async () => {
      const { data } = await api.get('/payments/admin/promo-history', {
        params: {
          page,
          limit,
          ...(status !== 'all' && { status }),
          ...(listingType !== 'all' && { listingType }),
          ...(promoTier !== 'all' && { promoTier }),
          ...(isConsumed !== 'all' && { isConsumed }),
          ...(search.trim() && { search: search.trim() }),
        },
      });
      return data;
    },
    enabled,
    staleTime: 30_000,
  });
};
