import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Platform } from 'react-native';
import { api } from '../lib/api';

interface BlockStatusResponse {
  status?: string;
  success?: boolean;
  isBlockedByMe: boolean;
  hasBlockedMe: boolean;
}

interface ToggleBlockResponse {
  status?: string;
  success?: boolean;
  isBlocked: boolean;
  message: string;
}

export const useBlockUser = (targetUserId?: string) => {
  const queryClient = useQueryClient();

  const statusQuery = useQuery<BlockStatusResponse>({
    queryKey: ['block-status', targetUserId],
    queryFn: async () => {
      const { data } = await api.get<BlockStatusResponse>(
        `/users/${targetUserId}/block-status`
      );
      return data;
    },
    enabled: Boolean(targetUserId),
  });

  const toggleBlockMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<ToggleBlockResponse>(
        `/users/${targetUserId}/block`
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData<BlockStatusResponse>(
        ['block-status', targetUserId],
        (old) => ({
          ...old,
          isBlockedByMe: data.isBlocked,
          hasBlockedMe: old?.hasBlockedMe ?? false,
        })
      );

      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['public-user-profile', targetUserId] });

      if (data?.message) {
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          window.alert(data.message);
        } else {
          Alert.alert(data.isBlocked ? 'User Blocked' : 'User Unblocked', data.message);
        }
      }
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to update block status.';
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert(msg);
      } else {
        Alert.alert('Error', msg);
      }
    },
  });

  return {
    isBlockedByMe: Boolean(statusQuery.data?.isBlockedByMe),
    hasBlockedMe: Boolean(statusQuery.data?.hasBlockedMe),
    isLoadingBlockStatus: statusQuery.isLoading,
    toggleBlockUser: toggleBlockMutation.mutate,
    toggleBlockUserAsync: toggleBlockMutation.mutateAsync,
    isTogglingBlock: toggleBlockMutation.isPending,
  };
};
