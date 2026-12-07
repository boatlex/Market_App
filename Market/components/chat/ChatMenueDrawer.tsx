import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  FlatList,
  TextInput,
  Image,
  ActivityIndicator,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useConversations, ActiveConversation } from '../../hooks/useConversations';
import { useOnlineUsers } from '../../hooks/useOnlineUsers';
import { capitalizeFirstLetter, formatDate } from '../../lib/utils';

interface ChatMenuDrawerProps {
  visible: boolean;
  onClose?: () => void;
  /** Currently open 1-on-1 chat user ID (highlights active conversation & enables peer actions) */
  targetUserId?: string;
  targetUserName?: string;
  isBlocked?: boolean;
  onToggleBlockUser?: () => void;
  onClearChat?: () => void;
  onReportUser?: () => void;
}

export default function ChatMenuDrawer({
  visible,
  onClose,
  targetUserId,
  targetUserName = 'User',
  isBlocked = false,
  onToggleBlockUser,
  onClearChat,
  onReportUser,
}: ChatMenuDrawerProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { conversations = [], isLoading, refetch } = useConversations();
  const { isUserOnline } = useOnlineUsers();
  const [searchQuery, setSearchQuery] = useState('');
  const handleClose = () => {
    if (typeof onClose === 'function') {
      onClose();
    }
  };

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;

    return conversations.filter((item) => {
      const fullName = `${item?.user?.firstName || ''} ${item?.user?.lastName || ''}`.toLowerCase();
      const lastMsg = (item?.lastMessage?.content || '').toLowerCase();
      return fullName.includes(q) || lastMsg.includes(q);
    });
  }, [conversations, searchQuery]);

  const totalUnread = useMemo(
    () => conversations.reduce((sum, item) => sum + (item?.unreadCount ?? 0), 0),
    [conversations]
  );

  const confirmAction = (title: string, message: string, onConfirm?: () => void) => {
    if (!onConfirm) return;
    handleClose();

    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n\n${message}`)) {
        onConfirm();
      }
      return;
    }

    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: 'destructive', onPress: onConfirm },
    ]);
  };

  const handleSelectConversation = (userId?: string) => {
    if (!userId) return;
    handleClose();
    if (String(userId) === String(targetUserId)) return;

    router.push({
      pathname: '/chat' as any,
      params: { userId: String(userId) },
    });
  };

  const renderConversationRow = ({ item }: { item: ActiveConversation }) => {
    const firstName = item?.user?.firstName || '';
    const lastName = item?.user?.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim() || 'Unknown User';
    const initial = capitalizeFirstLetter((firstName || lastName || 'U').charAt(0));
    const peerId = item?.user?._id;
    const isActiveChat = Boolean(targetUserId) && String(peerId) === String(targetUserId);
    const online = isUserOnline(peerId);
    const unread = item?.unreadCount ?? 0;



    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => handleSelectConversation(peerId)}
        className={`flex-row items-center p-2.5 rounded-xl mb-1.5 ${
          isActiveChat ? 'bg-blue-50 border border-blue-200' : 'active:bg-gray-50'
        }`}
      >
        {/* Avatar + Online Indicator */}
        <View className="relative mr-3 shrink-0">
          <View className="w-11 h-11 rounded-full bg-gray-200 overflow-hidden items-center justify-center">
            {item?.user?.profilePicture ? (
              <Image
                source={{ uri: item.user.profilePicture }}
                className="w-full h-full"
              />
            ) : (
              <View className="w-full h-full bg-blue-100 items-center justify-center">
                <Text className="text-blue-700 font-bold text-sm">{initial}</Text>
              </View>
            )}
          </View>

          {online && (
            <View className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 border-white" />
          )}
        </View>

        {/* Name & Last Message */}
        <View className="flex-1 pr-2">
          <View className="flex-row items-center justify-between">
            <Text
              numberOfLines={1}
              className={`text-xs flex-1 mr-1 ${
                unread > 0 || isActiveChat
                  ? 'font-extrabold text-gray-900'
                  : 'font-bold text-gray-800'
              }`}
            >
              {fullName}
            </Text>

            <Text className="text-[10px] text-gray-400 shrink-0">
              {item?.lastMessage?.createdAt ? formatDate(item.lastMessage.createdAt) : ''}
            </Text>
          </View>

          <View className="flex-row items-center justify-between mt-0.5">
            <Text
              numberOfLines={1}
              className={`text-[11px] flex-1 mr-1 ${
                unread > 0 ? 'text-gray-900 font-semibold' : 'text-gray-500'
              }`}
            >
              {item?.lastMessage?.content || 'No messages yet'}
            </Text>

            {unread > 0 && (
              <View className="bg-blue-600 rounded-full h-4 min-w-[16px] px-1 items-center justify-center">
                <Text className="text-[9px] text-white font-bold">{unread}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View className="flex-1 flex-row justify-end bg-black/45">
        {/* Backdrop Tap to Close */}
        <Pressable className="flex-1" onPress={handleClose} />

        {/* Right-Aligned Drawer Panel */}
        <View
          style={{
            paddingTop: Math.max(insets.top + 12, 20),
            paddingBottom: Math.max(insets.bottom + 14, 20),
          }}
          className="w-80 max-w-[86%] bg-white h-full px-4 shadow-2xl border-l border-gray-100"
        >
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3 border-b border-gray-100">
            <View className="flex-row items-center gap-2 flex-1 pr-2">
              <Text className="text-lg font-extrabold text-gray-900">Chats</Text>
              {totalUnread > 0 && (
                <View className="bg-blue-50 px-2 py-0.5 rounded-full">
                  <Text className="text-[11px] font-bold text-blue-600">
                    {totalUnread} unread
                  </Text>
                </View>
              )}
            </View>

            <View className="flex-row items-center gap-1.5">
              <TouchableOpacity
                onPress={() => refetch()}
                activeOpacity={0.75}
                className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
              >
                <Ionicons name="refresh-outline" size={16} color="#374151" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleClose}
                activeOpacity={0.75}
                className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#374151" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Search Bar */}
          <View className="flex-row items-center bg-gray-100 rounded-xl px-3 py-2 my-3">
            <Ionicons name="search-outline" size={16} color="#9CA3AF" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search chats..."
              placeholderTextColor="#9CA3AF"
              className="flex-1 ml-2 text-xs text-gray-900"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>

          {/* All User Conversations List */}
          <FlatList
            data={filteredConversations}
            keyExtractor={(item, index) =>
              item?.user?._id ? String(item.user._id) : `drawer-chat-${index}`
            }
            renderItem={renderConversationRow}
            showsVerticalScrollIndicator={Platform.OS === 'web'}
            className="flex-1"
            ListEmptyComponent={
              <View className="py-12 items-center justify-center px-4">
                {isLoading ? (
                  <ActivityIndicator size="small" color="#2563EB" />
                ) : (
                  <>
                    <Ionicons name="chatbubbles-outline" size={28} color="#9CA3AF" />
                    <Text className="text-xs font-bold text-gray-700 mt-2 text-center">
                      {searchQuery.trim()
                        ? 'No matching conversations'
                        : 'No conversations yet'}
                    </Text>
                  </>
                )}
              </View>
            }
          />

                     {/* Bottom Actions: Active Peer Quick Actions + All Messages Link */}
          <View className="pt-3 mt-2 border-t border-gray-100 gap-2">
            {Boolean(targetUserId) && (
              <View className="flex-row flex-wrap items-center gap-2">
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => {
                    handleClose();
                    router.push({
                      pathname: '/user/[id]',
                      params: { id: String(targetUserId) },
                    });
                  }}
                  className="flex-1 min-w-[45%] flex-row items-center justify-center py-2.5 px-2 rounded-xl bg-gray-100 gap-1"
                >
                  <Ionicons name="person-outline" size={14} color="#111827" />
                  <Text className="text-xs font-bold text-gray-900">Profile</Text>
                </TouchableOpacity>

                {onToggleBlockUser && (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() =>
                      confirmAction(
                        isBlocked ? 'Unblock User' : 'Block User',
                        isBlocked
                          ? `Allow ${targetUserName} to send you messages again?`
                          : `Block ${targetUserName}? They will no longer be able to message you.`,
                        onToggleBlockUser
                      )
                    }
                    className={`flex-1 min-w-[45%] flex-row items-center justify-center py-2.5 px-2 rounded-xl border gap-1 ${
                      isBlocked
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-rose-50 border-rose-200'
                    }`}
                  >
                    <Ionicons
                      name={isBlocked ? 'checkmark-circle-outline' : 'ban-outline'}
                      size={14}
                      color={isBlocked ? '#059669' : '#E11D48'}
                    />
                    <Text
                      className={`text-xs font-bold ${
                        isBlocked ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isBlocked ? 'Unblock' : 'Block'}
                    </Text>
                  </TouchableOpacity>
                )}

                {onClearChat && (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() =>
                      confirmAction(
                        'Clear Chat',
                        `Delete all messages with ${targetUserName}?`,
                        onClearChat
                      )
                    }
                    className="flex-1 min-w-[45%] flex-row items-center justify-center py-2.5 px-2 rounded-xl bg-amber-50 border border-amber-200 gap-1"
                  >
                    <Ionicons name="trash-outline" size={14} color="#D97706" />
                    <Text className="text-xs font-bold text-amber-800">Clear</Text>
                  </TouchableOpacity>
                )}

                {onReportUser && (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      handleClose();
                      onReportUser();
                    }}
                    className="flex-1 min-w-[45%] flex-row items-center justify-center py-2.5 px-2 rounded-xl bg-red-50 border border-red-200 gap-1"
                  >
                    <Ionicons name="flag-outline" size={14} color="#DC2626" />
                    <Text className="text-xs font-bold text-red-700">Report</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                handleClose();
                router.push('/(tabs)/messages' as any);
              }}
              className="bg-gray-900 py-3 rounded-xl flex-row items-center justify-center gap-1.5"
            >
              <Ionicons name="chatbubbles-outline" size={16} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">Open Full Inbox</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
