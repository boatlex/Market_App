import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Product } from '../types';

export const useTrendingProducts = (region?: string, limit = 10) => {
  return useQuery<Product[]>({
    queryKey: ['products', 'trending', region || 'all', limit],
    queryFn: async () => {
      const { data } = await api.get('/products/trending', {
        params: {
          limit,
          ...(region ? { region } : {}),
        },
      });
      return data?.products || [];
    },
    staleTime: 1000 * 60 * 3, // Cache for 3 minutes
  });
};
