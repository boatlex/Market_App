import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Message } from '../types';

export interface AuditParticipant {
  _id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  profilePicture?: string;
  role?: string;
}

export interface AuditClearRecord {
  userId: string;
  clearedAt: string;
}

export interface AuditSender {
  _id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  profilePicture?: string;
}

export interface AuditReplyMessage
  extends Pick<
    Message,
    '_id' | 'content' | 'messageType' | 'attachment' | 'fileName' | 'isDeleted' | 'deletedAt'
  > {
  senderId?: Pick<AuditSender, '_id' | 'firstName' | 'lastName'>;
}

export interface AuditMessage extends Omit<Message, 'senderId' | 'replyTo'> {
  senderId: string | AuditSender;
  replyTo?: AuditReplyMessage | null;
}

export interface AdminConversationAuditResponse {
  success: boolean;
  conversation: {
    _id: string;
    participants: AuditParticipant[];
    clearedBy: AuditClearRecord[];
    createdAt: string;
    updatedAt: string;
  } | null;
  totalMessages?: number;
  deletedCount?: number;
  messages: AuditMessage[];
}

export interface AdminConversationAuditParams {
  conversationId?: string;
  userAId?: string;
  userBId?: string;
  enabled?: boolean;
}

export const useAdminConversationAudit = ({
  conversationId,
  userAId,
  userBId,
  enabled = true,
}: AdminConversationAuditParams) => {
  const hasValidParams = Boolean(
    conversationId || (userAId && userBId && userAId !== userBId)
  );

  return useQuery<AdminConversationAuditResponse>({
    queryKey: [
      'admin-conversation-audit',
      {
        conversationId: conversationId || null,
        userAId: userAId || null,
        userBId: userBId || null,
      },
    ],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (conversationId) {
        params.conversationId = conversationId;
      } else if (userAId && userBId) {
        params.userAId = userAId;
        params.userBId = userBId;
      }

      const { data } = await api.get<AdminConversationAuditResponse>(
        '/messages/admin/inspect',
        { params }
      );
      return data;
    },
    enabled: Boolean(enabled) && hasValidParams,
    staleTime: 30_000,
  });
};
