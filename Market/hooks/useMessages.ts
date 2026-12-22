import { Alert, Platform } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Message } from '../types';

export type { Message };

interface MessagesResponse {
  success: boolean;
  messages: Message[];
}

interface SendMessageResponse {
  success: boolean;
  message: Message;
}

export interface SendMessagePayload {
  type: 'text' | 'image' | 'voice' | 'document';
  content?: string;
  fileUri?: string;
  fileName?: string;
  fileType?: string;
  duration?: number;
  replyTo?: string;
}

const showAlert = (title: string, message: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

export const useMessages = (userToChatId: string) => {
  const queryClient = useQueryClient();
  const queryKey = ['messages', userToChatId];

  const isValidTarget = Boolean(userToChatId) && userToChatId !== 'undefined';

   // 1. Fetch Conversation History
  const { data: messages, isLoading, isError, refetch } = useQuery<Message[]>({
    queryKey,
    queryFn: async () => {
      const { data } = await api.get<MessagesResponse>(`/messages/${userToChatId}`);
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      return data.messages || [];
    },
    enabled: isValidTarget,
  });


  // 2. Multi-Format Messaging Dispatch Mutation Layer
  const sendMessageMutation = useMutation({
    mutationFn: async (payload: SendMessagePayload) => {
      if (!isValidTarget) {
        throw new Error('Recipient user ID is missing.');
      }

      if (
        payload.type === 'image' ||
        payload.type === 'voice' ||
        payload.type === 'document'
      ) {
        const formData = new FormData();
        formData.append('messageType', payload.type);

        if (payload.content) {
          formData.append('content', payload.content);
        }

        if (payload.fileName) {
          formData.append('fileName', payload.fileName);
        }

        if (payload.duration) {
          formData.append('voiceDuration', String(payload.duration));
        }

        if (payload.replyTo) {
          formData.append('replyTo', payload.replyTo);
        }

        if (payload.fileUri) {
          const fallbackName =
            payload.fileName ||
            (payload.type === 'image'
              ? 'photo.jpg'
              : payload.type === 'voice'
              ? 'audio.m4a'
              : 'document.pdf');
          const fallbackType =
            payload.fileType ||
            (payload.type === 'image'
              ? 'image/jpeg'
              : payload.type === 'voice'
              ? 'audio/m4a'
              : 'application/pdf');

          if (Platform.OS === 'web') {
            const fileResponse = await fetch(payload.fileUri);
            const fileBlob = await fileResponse.blob();
            formData.append('attachment', fileBlob, fallbackName);
          } else {
            formData.append('attachment', {
              uri: payload.fileUri,
              name: fallbackName,
              type: fallbackType,
            } as any);
          }
        }

        const { data } = await api.post<SendMessageResponse>(
          `/messages/send/${userToChatId}`,
          formData,
          Platform.OS === 'web'
            ? undefined
            : {
                headers: {
                  'Content-Type': 'multipart/form-data',
                },
              }
        );
        return data.message;
      }

      const { data } = await api.post<SendMessageResponse>(
        `/messages/send/${userToChatId}`,
        {
          content: payload.content,
          messageType: 'text',
          ...(payload.replyTo && { replyTo: payload.replyTo }),
        }
      );
      return data.message;
    },
    onSuccess: (newMessage) => {
      queryClient.setQueryData<Message[]>(queryKey, (oldMessages) => {
        if (!oldMessages) return [newMessage];
        if (oldMessages.some((msg) => msg._id === newMessage._id)) {
          return oldMessages;
        }
        return [...oldMessages, newMessage];
      });

      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to send message.';
      showAlert('Message Not Sent', msg);
    },
  });

  // 3. Delete Single Message
  const deleteMessageMutation = useMutation({
    mutationFn: async (messageId: string) => {
      await api.delete(`/messages/${messageId}`);
      return messageId;
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData<Message[]>(queryKey, (oldMessages) =>
        oldMessages ? oldMessages.filter((msg) => msg._id !== deletedId) : []
      );
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to delete message.';
      showAlert('Delete Failed', msg);
    },
  });

  // 4. Clear Full Conversation History
  const clearChatMutation = useMutation({
    mutationFn: async () => {
      if (!isValidTarget) {
        throw new Error('Recipient user ID is missing.');
      }
      const { data } = await api.delete<{ success: boolean; message: string }>(
        `/messages/clear/${userToChatId}`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.setQueryData<Message[]>(queryKey, []);
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to clear conversation.';
      showAlert('Error', msg);
    },
  });

  return {
    messages: messages || [],
    isLoading,
    isError,
    refetch,

    sendMessage: sendMessageMutation.mutate,
    isSending: sendMessageMutation.isPending,

    deleteMessage: deleteMessageMutation.mutate,
    isDeleting: deleteMessageMutation.isPending,

    clearChat: clearChatMutation.mutate,
    isClearingChat: clearChatMutation.isPending,
  };
};



// import { Alert, Platform } from 'react-native';
// import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
// import { api } from '../lib/api';
// import { Message } from '../types';

// export type { Message };

// interface MessagesResponse {
//   success: boolean;
//   messages: Message[];
// }

// interface SendMessageResponse {
//   success: boolean;
//   message: Message;
// }

// export interface SendMessagePayload {
//   type: 'text' | 'image' | 'voice' | 'document';
//   content?: string;
//   fileUri?: string;
//   fileName?: string;
//   fileType?: string;
//   duration?: number;
//   replyTo?: string;
// }

// export const useMessages = (userToChatId: string) => {
//   const queryClient = useQueryClient();
//   const queryKey = ['messages', userToChatId];

//   const isValidTarget = Boolean(userToChatId) && userToChatId !== 'undefined';

//   // 1. Fetch Conversations History
//   const { data: messages, isLoading, isError, refetch } = useQuery<Message[]>({
//     queryKey,
//     queryFn: async () => {
//       const { data } = await api.get<MessagesResponse>(`/messages/${userToChatId}`);
//       queryClient.invalidateQueries({ queryKey: ['conversations'] });
//       return data.messages || [];
//     },
//     enabled: isValidTarget,
//   });

//   // 2. Multi-Format Messaging Dispatch Mutation Layer
//   const sendMessageMutation = useMutation({
//     mutationFn: async (payload: SendMessagePayload) => {
//       if (!isValidTarget) {
//         throw new Error('Recipient user ID is missing.');
//       }

//       if (
//         payload.type === 'image' ||
//         payload.type === 'voice' ||
//         payload.type === 'document'
//       ) {
//         const formData = new FormData();
//         formData.append('messageType', payload.type);

//         if (payload.content) {
//           formData.append('content', payload.content);
//         }

//         if (payload.fileName) {
//           formData.append('fileName', payload.fileName);
//         }

//         if (payload.duration) {
//           formData.append('voiceDuration', String(payload.duration));
//         }

//         if (payload.replyTo) {
//           formData.append('replyTo', payload.replyTo);
//         }

//         if (payload.fileUri) {
//           const fallbackName =
//             payload.fileName ||
//             (payload.type === 'image'
//               ? 'photo.jpg'
//               : payload.type === 'voice'
//               ? 'audio.m4a'
//               : 'document.pdf');
//           const fallbackType =
//             payload.fileType ||
//             (payload.type === 'image'
//               ? 'image/jpeg'
//               : payload.type === 'voice'
//               ? 'audio/m4a'
//               : 'application/pdf');

//           if (Platform.OS === 'web') {
//             const fileResponse = await fetch(payload.fileUri);
//             const fileBlob = await fileResponse.blob();
//             formData.append('attachment', fileBlob, fallbackName);
//           } else {
//             formData.append('attachment', {
//               uri: payload.fileUri,
//               name: fallbackName,
//               type: fallbackType,
//             } as any);
//           }
//         }

//         const { data } = await api.post<SendMessageResponse>(
//           `/messages/send/${userToChatId}`,
//           formData,
//           {
//             headers: {
//               'Content-Type': 'multipart/form-data',
//             },
//           }
//         );
//         return data.message;
//       }

//       const { data } = await api.post<SendMessageResponse>(
//         `/messages/send/${userToChatId}`,
//         {
//           content: payload.content,
//           messageType: 'text',
//           ...(payload.replyTo && { replyTo: payload.replyTo }),
//         }
//       );
//       return data.message;
//     },
//     onSuccess: (newMessage) => {
//       queryClient.setQueryData<Message[]>(queryKey, (oldMessages) => {
//         if (!oldMessages) return [newMessage];
//         return [...oldMessages, newMessage];
//       });

//       queryClient.invalidateQueries({ queryKey: ['conversations'] });
//     },
//     onError: (error: any) => {
//       const msg =
//         error?.response?.data?.message ||
//         error?.message ||
//         'Failed to send message.';
//       if (Platform.OS === 'web' && typeof window !== 'undefined') {
//         window.alert(msg);
//       } else {
//         Alert.alert('Message Not Sent', msg);
//       }
//     },
//   });

//   // 3. Delete Single Message
//   const deleteMessageMutation = useMutation({
//     mutationFn: async (messageId: string) => {
//       await api.delete(`/messages/${messageId}`);
//       return messageId;
//     },
//     onSuccess: (deletedId) => {
//       queryClient.setQueryData<Message[]>(queryKey, (oldMessages) =>
//         oldMessages ? oldMessages.filter((msg) => msg._id !== deletedId) : []
//       );
//       queryClient.invalidateQueries({ queryKey: ['conversations'] });
//     },
//     onError: (error: any) => {
//       console.error('Delete message failed:', error?.response?.data || error?.message);
//     },
//   });

//   // 4. Clear Full Conversation History
//   const clearChatMutation = useMutation({
//     mutationFn: async () => {
//       if (!isValidTarget) {
//         throw new Error('Recipient user ID is missing.');
//       }
//       const { data } = await api.delete<{ success: boolean; message: string }>(
//         `/messages/clear/${userToChatId}`
//       );
//       return data;
//     },
//     onSuccess: () => {
//       queryClient.setQueryData<Message[]>(queryKey, []);
//       queryClient.invalidateQueries({ queryKey });
//       queryClient.invalidateQueries({ queryKey: ['conversations'] });
//     },
//     onError: (error: any) => {
//       const msg =
//         error?.response?.data?.message ||
//         error?.message ||
//         'Failed to clear conversation.';
//       if (Platform.OS === 'web' && typeof window !== 'undefined') {
//         window.alert(msg);
//       } else {
//         Alert.alert('Error', msg);
//       }
//     },
//   });

//   return {
//     messages: messages || [],
//     isLoading,
//     isError,
//     refetch,
//     sendMessage: sendMessageMutation.mutate,
//     isSending: sendMessageMutation.isPending,

//     deleteMessage: deleteMessageMutation.mutate,
//     isDeleting: deleteMessageMutation.isPending,

//     clearChat: clearChatMutation.mutate,
//     isClearingChat: clearChatMutation.isPending,
//   };
// };
