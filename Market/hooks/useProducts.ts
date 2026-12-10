import { api } from '../lib/api';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Product } from '../types';

interface GetProductsResponse {
  success: boolean;
  products: Product[];
  pagination: {
    totalProducts: number;
    currentPage: number;
    totalPages: number;
    hasNextPage: boolean;
  };
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  productType?: string;
  subSubCategory?: string;    
  unitOfMeasurement?: string;
  region?: string;
  district?: string;
  condition?: string;
  minPrice?: string;
  maxPrice?: string;
  isAvailable?: string;

  // Vehicles
  fuelType?: string;
  transmission?: string;
  maxMileage?: string;
  minYear?: string;
  maxYear?: string;
  isRegistered?: string;
  exchangePossible?: string;

  // Property & Real Estate
  listingType?: string;
  bedrooms?: string;
  furnishingStatus?: string;
  landType?: string;

  // Electronics, Phones & Tablets
  ram?: string;
  storageCapacity?: string;
  network?: string;

  // Fashion & Apparel
  gender?: string;
  size?: string;

  // Heavy Equipment
  powerSource?: string;
    isOem?: string;
}

const useProducts = (filters: ProductFilters) => {
  const {
    data,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['products', filters],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const activeParams = Object.entries(filters).reduce((acc, [key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          acc[key] = value;
        }
        return acc;
      }, {} as Record<string, any>);

      const { data } = await api.get<GetProductsResponse>('/products', {
        params: { ...activeParams, page: pageParam, limit: activeParams.limit || 10 },
      });
      return data;
    },
    getNextPageParam: (lastPage) => {
      return lastPage.pagination.hasNextPage ? lastPage.pagination.currentPage + 1 : undefined;
    },
  });

  const results = data?.pages.flatMap((page) => page.products) || [];

  return {
    results,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  };
};

export default useProducts;
