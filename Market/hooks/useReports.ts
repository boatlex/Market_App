import { Platform } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Report, ReportTargetType, ReportReason, ReportStatus } from '../types';

interface FetchMyReportsResponse {
  success: boolean;
  reports: Report[];
  pagination: {
    totalReports: number;
    currentPage: number;
    totalPages: number;
    hasNextPage: boolean;
  };
}

interface FetchMyReportsParams {
  page: number;
  limit?: number;
  status?: ReportStatus;
}

export interface CreateReportPayload {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  description?: string;
  audioUri?: string;
  audioDuration?: number;
}

const useReports = (params?: FetchMyReportsParams) => {
  const queryClient = useQueryClient();
  const page = params?.page || 1;
  const limit = params?.limit || 10;
  const status = params?.status;

  // 1. Fetch Current User's Submitted Reports (Only runs when params are passed)
  const myReportsQuery = useQuery<FetchMyReportsResponse>({
    queryKey: ['my-reports', { page, status, limit }],
    queryFn: async () => {
      const { data } = await api.get<FetchMyReportsResponse>('/reports', {
        params: { page, limit, status },
      });
      return data;
    },
    enabled: !!params,
    placeholderData: (previousData) => previousData,
  });

  // 2. Submit New Report Mutation
  const createReportMutation = useMutation({
    mutationFn: async (payload: CreateReportPayload) => {
      // If an audio file was recorded, send as multipart/form-data
      if (payload.audioUri) {
        const formData = new FormData();
        formData.append('targetType', payload.targetType);
        formData.append('targetId', payload.targetId);
        formData.append('reason', payload.reason);

        if (payload.description) {
          formData.append('description', payload.description);
        }

        if (payload.audioDuration !== undefined) {
          formData.append('audioDuration', String(payload.audioDuration));
        }

        if (Platform.OS === 'web' || payload.audioUri.startsWith('blob:')) {
          // Fetch the browser Blob from the blob: URL and wrap it as a File
          const response = await fetch(payload.audioUri);
          const blob = await response.blob();
          const mimeType = blob.type || 'audio/webm';
          const ext = mimeType.includes('mp4') || mimeType.includes('m4a') ? 'm4a' : 'webm';
          const audioFile = new File([blob], `report-voice-${Date.now()}.${ext}`, {
            type: mimeType,
          });
          formData.append('audio', audioFile);
        } else {
          // Native iOS / Android file:// URI handling
          const fileExtension = payload.audioUri.split('.').pop() || 'm4a';
          formData.append('audio', {
            uri: payload.audioUri,
            name: `report-voice-${Date.now()}.${fileExtension}`,
            type: `audio/${fileExtension === 'm4a' ? 'mp4' : fileExtension}`,
          } as any);
        }

        const { data } = await api.post<{ success: boolean; message?: string; report: Report }>(
          '/reports',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );
        return data;
      }

      // Standard JSON submission when no audio is attached
      const { data } = await api.post<{ success: boolean; message?: string; report: Report }>(
        '/reports',
        {
          targetType: payload.targetType,
          targetId: payload.targetId,
          reason: payload.reason,
          description: payload.description,
        }
      );
      return data;
    },
       onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  return {
    // User's submitted reports stream
    reportsData: myReportsQuery.data,
    reports: myReportsQuery.data?.reports || [],
    pagination: myReportsQuery.data?.pagination,
    isLoadingReports: myReportsQuery.isLoading,
    isReportsError: myReportsQuery.isError,
    refetchReports: myReportsQuery.refetch,

    // Submit report actions
    createReport: createReportMutation.mutate,
    createReportAsync: createReportMutation.mutateAsync,
    isCreatingReport: createReportMutation.isPending,
    createReportError: createReportMutation.error,
    resetCreateReport: createReportMutation.reset,
  };
};

export default useReports;
