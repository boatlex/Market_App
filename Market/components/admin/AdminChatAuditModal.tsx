import React, { useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useAdminConversationAudit,
  AuditMessage,
  AuditParticipant,
} from '../../hooks/useAdminChatAudit';
import { capitalizeFirstLetter, formatDate } from '../../lib/utils';

interface AdminChatAuditModalProps {
  visible: boolean;
  onClose: () => void;
  conversationId?: string;
  userAId?: string;
  userBId?: string;
  title?: string;
}

const getParticipantName = (user?: Partial<AuditParticipant> | null) => {
  if (!user) return 'Unknown User';
  return `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email || 'Member';
};

export const AdminChatAuditModal: React.FC<AdminChatAuditModalProps> = ({
  visible,
  onClose,
  conversationId,
  userAId,
  userBId,
  title = 'Chat Moderation Log',
}) => {
  const insets = useSafeAreaInsets();

  const { data, isLoading, isError, refetch } = useAdminConversationAudit({
    conversationId,
    userAId,
    userBId,
    enabled: visible,
  });

  const participants = data?.conversation?.participants || [];
  const clearedByRecords = data?.conversation?.clearedBy || [];
  const messages = data?.messages || [];

  const participantMap = useMemo(() => {
    const map = new Map<string, AuditParticipant>();
    participants.forEach((p) => {
      map.set(String(p._id), p);
    });
    return map;
  }, [participants]);

  const primaryUserId = useMemo(() => {
    if (userAId) return String(userAId);
    return participants[0]?._id ? String(participants[0]._id) : '';
  }, [userAId, participants]);

  const formatTimestamp = (dateStr?: string | null) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return `${formatDate(dateStr)} • ${date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    } catch {
      return formatDate(dateStr);
    }
  };

  const renderMessageItem = ({ item }: { item: AuditMessage }) => {
    const senderObj = typeof item.senderId === 'object' ? item.senderId : null;
    const senderIdStr = senderObj ? String(senderObj._id) : String(item.senderId);
    const resolvedSender = senderObj || participantMap.get(senderIdStr);
    const senderName = getParticipantName(resolvedSender);
    const isRightSide = Boolean(primaryUserId) && senderIdStr === primaryUserId;

    return (
      <View
        className={`mb-3 px-4 ${isRightSide ? 'items-end' : 'items-start'}`}
      >
        {/* Sender Label */}
        <Text className="text-[11px] font-semibold text-gray-500 mb-1 px-1">
          {senderName}
        </Text>

        {/* Message Card */}
        <View
          className={`max-w-[85%] rounded-2xl p-3 border ${
            item.isDeleted
              ? 'bg-red-50 border-red-300'
              : isRightSide
                ? 'bg-slate-900 border-slate-800'
                : 'bg-gray-100 border-gray-200'
          }`}
        >
          {/* Deleted by user badge */}
          {item.isDeleted && (
            <View className="flex-row items-center self-start bg-red-100 border border-red-200 px-2 py-0.5 rounded-full mb-2">
              <Ionicons name="trash-outline" size={12} color="#DC2626" />
              <Text className="text-[10px] font-bold text-red-700 ml-1">
                Deleted by user
                {item.deletedAt ? ` (${formatTimestamp(item.deletedAt)})` : ''}
              </Text>
            </View>
          )}

          {/* Quoted Reply Preview */}
          {item.replyTo && (
            <View
              className={`mb-2 pl-2.5 py-1 border-l-2 rounded-r-md ${
                item.isDeleted
                  ? 'border-red-400 bg-red-100/60'
                  : isRightSide
                    ? 'border-blue-400 bg-slate-800'
                    : 'border-blue-500 bg-gray-200/70'
              }`}
            >
              <Text
                className={`text-[10px] font-bold ${
                  item.isDeleted
                    ? 'text-red-800'
                    : isRightSide
                      ? 'text-blue-300'
                      : 'text-blue-700'
                }`}
              >
                Reply to {getParticipantName(item.replyTo.senderId as any)}
                {item.replyTo.isDeleted ? ' (Deleted)' : ''}
              </Text>
              <Text
                numberOfLines={2}
                className={`text-xs mt-0.5 ${
                  item.isDeleted
                    ? 'text-red-900'
                    : isRightSide
                      ? 'text-gray-300'
                      : 'text-gray-600'
                }`}
              >
                {item.replyTo.content ||
                  (item.replyTo.messageType !== 'text'
                    ? `[${item.replyTo.messageType.toUpperCase()}]`
                    : '')}
              </Text>
            </View>
          )}

          {/* Media / Attachment Preview */}
          {item.attachment && item.messageType === 'image' && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => Linking.openURL(item.attachment!)}
              className="mb-1.5 rounded-xl overflow-hidden bg-black/10"
            >
              <Image
                source={{ uri: item.attachment }}
                style={{ width: 210, height: 160 }}
                contentFit="cover"
              />
            </TouchableOpacity>
          )}

          {item.attachment && item.messageType === 'voice' && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => Linking.openURL(item.attachment!)}
              className="flex-row items-center bg-blue-600/15 px-3 py-2 rounded-xl mb-1.5"
            >
              <Ionicons
                name="play-circle"
                size={20}
                color={item.isDeleted ? '#DC2626' : isRightSide ? '#93C5FD' : '#2563EB'}
              />
              <Text
                className={`text-xs font-semibold ml-2 ${
                  item.isDeleted
                    ? 'text-red-800'
                    : isRightSide
                      ? 'text-blue-200'
                      : 'text-blue-700'
                }`}
              >
                Open Voice Note ({item.voiceDuration || 0}s)
              </Text>
            </TouchableOpacity>
          )}

          {item.attachment && item.messageType === 'document' && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => Linking.openURL(item.attachment!)}
              className="flex-row items-center bg-amber-500/15 px-3 py-2 rounded-xl mb-1.5"
            >
              <Ionicons
                name="document-text-outline"
                size={18}
                color={item.isDeleted ? '#DC2626' : isRightSide ? '#FCD34D' : '#D97706'}
              />
              <Text
                numberOfLines={1}
                className={`text-xs font-semibold ml-2 flex-1 ${
                  item.isDeleted
                    ? 'text-red-800'
                    : isRightSide
                      ? 'text-amber-200'
                      : 'text-amber-800'
                }`}
              >
                {item.fileName || 'Open Document'}
              </Text>
            </TouchableOpacity>
          )}

          {/* Decrypted Text Content */}
          {Boolean(item.content) && (
            <Text
              className={`text-sm leading-5 ${
                item.isDeleted
                  ? 'text-red-950'
                  : isRightSide
                    ? 'text-white'
                    : 'text-gray-900'
              }`}
            >
              {item.content?.startsWith('[MEME]|')
                ? `[Meme] ${item.content.split('|').slice(2, 4).filter(Boolean).join(' — ')}`
                : item.content}
            </Text>
          )}

          {/* Message Timestamp & Read Status */}
          <Text
            className={`text-[10px] mt-1.5 text-right ${
              item.isDeleted
                ? 'text-red-700'
                : isRightSide
                  ? 'text-slate-400'
                  : 'text-gray-500'
            }`}
          >
            {formatTimestamp(item.createdAt)}
            {item.read ? ' • Read' : ''}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View
        style={{ paddingTop: Platform.OS === 'ios' ? 12 : insets.top }}
        className="flex-1 bg-white"
      >
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200">
          <View className="flex-row items-center flex-1 pr-2">
            <View className="w-9 h-9 rounded-full bg-slate-900 items-center justify-center mr-2.5">
              <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-extrabold text-gray-900" numberOfLines={1}>
                {title}
              </Text>
              {data?.conversation && (
                <Text className="text-xs text-gray-500">
                  {data.totalMessages ?? messages.length} total •{' '}
                  {data.deletedCount ?? 0} deleted
                </Text>
              )}
            </View>
          </View>

          <TouchableOpacity
            onPress={onClose}
            hitSlop={8}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
          >
                     <Ionicons name="close" size={20} color="#111827" />
          </TouchableOpacity>
        </View>

        {/* Participants Summary Bar */}
        {participants.length > 0 && (
          <View className="bg-gray-50 border-b border-gray-200 px-4 py-2.5">
            <View className="flex-row flex-wrap items-center gap-2">
              {participants.map((p) => {
                const name = getParticipantName(p);
                const initial = capitalizeFirstLetter(name.charAt(0) || 'U');
                return (
                  <View
                    key={String(p._id)}
                    className="flex-row items-center bg-white border border-gray-200 rounded-full px-2.5 py-1"
                  >
                    <View className="w-5 h-5 rounded-full bg-blue-100 items-center justify-center mr-1.5">
                      <Text className="text-[10px] font-bold text-blue-700">
                        {initial}
                      </Text>
                    </View>
                    <Text className="text-xs font-semibold text-gray-800">
                      {name}
                    </Text>
                    {p.phone ? (
                      <Text className="text-[11px] text-gray-500 ml-1">
                        ({p.phone})
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>

            {/* Cleared Chat Audit Banner */}
            {clearedByRecords.length > 0 && (
              <View className="mt-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 gap-1">
                {clearedByRecords.map((record, idx) => {
                  const clearer = participantMap.get(String(record.userId));
                  return (
                    <View key={idx} className="flex-row items-center">
                      <Ionicons name="warning-outline" size={14} color="#D97706" />
                      <Text className="text-xs text-amber-900 ml-1.5 flex-1">
                        <Text className="font-bold">Cleared chat</Text> by{' '}
                        {getParticipantName(clearer)} on{' '}
                        {formatTimestamp(record.clearedAt)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Body */}
        {isLoading ? (
          <View className="flex-1 items-center justify-center px-6">
            <ActivityIndicator size="small" color="#0F172A" />
            <Text className="text-xs text-gray-500 mt-2">
              Decrypting conversation logs...
            </Text>
          </View>
        ) : isError ? (
          <View className="flex-1 items-center justify-center px-6">
            <Ionicons name="alert-circle-outline" size={36} color="#EF4444" />
            <Text className="text-sm font-medium text-gray-700 mt-2 text-center">
              Unable to load conversation logs.
            </Text>
            <TouchableOpacity
              onPress={() => refetch()}
              className="mt-3 px-4 py-2 rounded-full bg-slate-900"
            >
              <Text className="text-xs font-bold text-white">Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={messages}
            keyExtractor={(item) => item._id}
            renderItem={renderMessageItem}
            showsVerticalScrollIndicator={Platform.OS === 'web'}
            contentContainerStyle={{
              paddingVertical: 14,
              paddingBottom: insets.bottom + 24,
              flexGrow: 1,
              maxWidth: 860,
              width: '100%',
              alignSelf: 'center',
            }}
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center pt-20 px-6">
                <Ionicons name="chatbubbles-outline" size={40} color="#D1D5DB" />
                <Text className="text-sm text-gray-400 font-medium mt-2 text-center">
                  No direct messages exist between these users.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </Modal>
  );
};

export default AdminChatAuditModal;

