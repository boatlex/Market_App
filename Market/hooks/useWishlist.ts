import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { api } from '../lib/api';
import { Product } from '../types';
import { useAuth } from '../contexts/authContext';

interface WishListResponse {
  message: string;
  wishList: Product[];
}

const useWishList = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // 1. Fetch Wishlist Query (only runs when user is signed in)
  const { data: wishList, isLoading, isError, refetch } = useQuery<Product[]>({
    queryKey: ['wishlist', user?._id || user?.id],
    queryFn: async () => {
      const { data } = await api.get<WishListResponse>("/users/wishList");
      return data.wishList;
    },
    enabled: Boolean(user),
  });

  // 2. Add to Wishlist Mutation
  const addToWishListMutation = useMutation({
    mutationFn: async (productId: string) => {
      const { data } = await api.post<WishListResponse>("/users/wishList", { productId });
      return data.wishList;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['wishlist', user?._id || user?.id], data);
    },
  });

  // 3. Remove from Wishlist Mutation
  const removeFromWishListMutation = useMutation({
    mutationFn: async (productId: string) => {
      const { data } = await api.delete<WishListResponse>(`/users/wishList/${productId}`);
      return data.wishList;
    },
    onSuccess: (data, productId) => {
      queryClient.setQueryData(['wishlist', user?._id || user?.id], data);
      queryClient.invalidateQueries({ queryKey: ['product', productId] });
    },
  });

  // Helper: Check if a product is in the wishlist
  const isInWishList = (productId: string) => {
    if (!user) return false;
    return wishList?.some((product) => product._id === productId) ?? false;
  };

  // Helper: Toggle wishlist status
  const toggleWishList = (productId: string) => {
    if (!user) {
      router.push('/(auth)');
      return;
    }

    if (addToWishListMutation.isPending || removeFromWishListMutation.isPending) {
      return;
    }
    if (isInWishList(productId)) {
      removeFromWishListMutation.mutate(productId);
    } else {
      addToWishListMutation.mutate(productId);
    }
  };

  const addToWishList = (productId: string) => {
    if (!user) {
      router.push('/(auth)');
      return;
    }
    addToWishListMutation.mutate(productId);
  };

  const removeFromWishList = (productId: string) => {
    if (!user) {
      router.push('/(auth)');
      return;
    }
    removeFromWishListMutation.mutate(productId);
  };

  return {
    wishList: user ? wishList || [] : [],
    isError,
    isLoading: Boolean(user) && isLoading,
    toggleWishList,
    refetch,
    addToWishList,
    removeFromWishList,
    isInWishList,
    wishListCount: user ? wishList?.length || 0 : 0,
    isAddingToWishList: addToWishListMutation.isPending,
    isRemovingFromWishList: removeFromWishListMutation.isPending
      ? removeFromWishListMutation.variables
      : null,
  };
};

export default useWishList;
