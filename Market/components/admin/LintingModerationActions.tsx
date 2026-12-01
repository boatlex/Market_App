import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import { ModerationStatus } from '../../types';

interface ListingModerationActionsProps {
  listingId: string;
  status: ModerationStatus;
  onApprove: (listingId: string) => void;
  onReject: (listingId: string, reason: string) => void;
  isReviewing: boolean;
  reviewingAction?: 'approved' | 'rejected' | null;
}

export default function ListingModerationActions({
  listingId,
  status,
  onApprove,
  onReject,
  isReviewing,
  reviewingAction,
}: ListingModerationActionsProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [reason, setReason] = useState('');

  const isApprovingThis = isReviewing && reviewingAction === 'approved';
  const isRejectingThis = isReviewing && reviewingAction === 'rejected';

  const handleConfirmReject = () => {
    const finalReason = reason.trim() || 'Violates marketplace content guidelines.';
    onReject(listingId, finalReason);
    setModalVisible(false);
    setReason('');
  };

  return (
    <>
      <View className="flex-row gap-2.5 mt-3">
        {status !== 'rejected' && (
          <TouchableOpacity
            disabled={isReviewing}
            activeOpacity={0.75}
            onPress={() => {
              setReason('');
              setModalVisible(true);
            }}
            className={`flex-1 bg-red-50 border border-red-200 py-2.5 rounded-xl items-center ${
              isReviewing && !isRejectingThis ? 'opacity-50' : ''
            }`}
          >
            {isRejectingThis ? (
              <ActivityIndicator size="small" color="#DC2626" />
            ) : (
              <Text className="text-xs font-bold text-red-700">Reject</Text>
            )}
          </TouchableOpacity>
        )}

        {status !== 'approved' && (
          <TouchableOpacity
            disabled={isReviewing}
            activeOpacity={0.75}
            onPress={() => onApprove(listingId)}
            className={`flex-1 bg-emerald-600 py-2.5 rounded-xl items-center ${
              isReviewing && !isApprovingThis ? 'opacity-50' : ''
            }`}
          >
            {isApprovingThis ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text className="text-xs font-bold text-white">Approve & Publish</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Rejection Reason Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-center px-5">
          <View className="bg-white rounded-2xl p-5">
            <Text className="text-lg font-bold text-gray-900 mb-1">Reject Listing</Text>
            <Text className="text-xs text-gray-500 mb-3">
              Provide a clear reason so the user knows why their post was not published.
            </Text>

            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="e.g., Prohibited item, misleading photos, or incomplete info..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={3}
              className="border border-gray-200 rounded-xl p-3 text-sm text-gray-900 bg-gray-50 min-h-[84px]"
              textAlignVertical="top"
            />

            <View className="flex-row gap-2.5 mt-4">
              <TouchableOpacity
                disabled={isReviewing}
                onPress={() => setModalVisible(false)}
                className="flex-1 py-2.5 rounded-xl bg-gray-100 items-center"
              >
                <Text className="text-xs font-bold text-gray-700">Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={isReviewing}
                onPress={handleConfirmReject}
                className="flex-1 py-2.5 rounded-xl bg-red-600 items-center"
              >
                {isRejectingThis ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text className="text-xs font-bold text-white">Confirm Reject</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
