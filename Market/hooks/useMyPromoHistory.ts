import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export interface MyPromoHistoryFilters {
  page?: number;
  limit?: number;
  status?: 'all' | 'success' | 'pending' | 'failed';
  listingType?: 'all' | 'product' | 'job' | 'service' | 'seekJob' | 'advert';
}

export const useMyPromoHistory = (filters: MyPromoHistoryFilters = {}) => {
  const { page = 1, limit = 15, status = 'all', listingType = 'all' } = filters;

  return useQuery({
    queryKey: ['my-promo-history', { page, limit, status, listingType }],
    queryFn: async () => {
      const { data } = await api.get('/payments/promo/my-history', {
        params: {
          page,
          limit,
          ...(status !== 'all' && { status }),
          ...(listingType !== 'all' && { listingType }),
        },
      });
      return data;
    },
    staleTime: 30_000,
  });
};
