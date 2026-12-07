import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export interface BulkOptionItem {
  _id?: string;
  quantity: number;
  price: number;
  label?: string;
}

interface BulkOrderModalProps {
  visible: boolean;
  productName: string;
  singleUnitPrice: number;
  bulkOptions: BulkOptionItem[];
  onClose: () => void;
  onConfirmBulk: (selectedOption: BulkOptionItem) => void;
}

export const BulkOrderModal: React.FC<BulkOrderModalProps> = ({
  visible,
  productName,
  singleUnitPrice,
  bulkOptions,
  onClose,
  onConfirmBulk,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const activeOption = bulkOptions[selectedIndex] || null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <View className="bg-white rounded-t-3xl p-5 max-h-[80%]">
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3 border-b border-gray-100">
            <View className="flex-1 pr-3">
              <Text className="text-lg font-extrabold text-gray-900">
                Select Bulk Quantity
              </Text>
              <Text className="text-xs text-gray-500 mt-0.5" numberOfLines={1}>
                {productName}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
            >
              <Ionicons name="close" size={18} color="#374151" />
            </TouchableOpacity>
          </View>

          {/* Quantity Options List */}
          <ScrollView className="my-4" showsVerticalScrollIndicator={false}>
            <View className="gap-2.5">
              {bulkOptions.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                const perUnit = Math.round((item.price / item.quantity) * 100) / 100;
                const savings =
                  singleUnitPrice > 0
                    ? Math.max(0, singleUnitPrice * item.quantity - item.price)
                    : 0;

                return (
                  <TouchableOpacity
                    key={`${item.quantity}-${idx}`}
                    onPress={() => setSelectedIndex(idx)}
                    activeOpacity={0.8}
                    className={`p-4 rounded-2xl border-2 flex-row items-center justify-between ${
                      isSelected
                        ? 'bg-amber-50/70 border-amber-500'
                        : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <View className="flex-row items-center gap-3 flex-1">
                      <Ionicons
                        name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                        size={20}
                        color={isSelected ? '#D97706' : '#9CA3AF'}
                      />
                      <View>
                        <Text className="text-sm font-extrabold text-gray-900">
                          {item.quantity} Pieces {item.label ? `(${item.label})` : ''}
                        </Text>
                        <Text className="text-xs text-gray-500 mt-0.5">
                          GHS {perUnit.toLocaleString()} per piece
                        </Text>
                      </View>
                    </View>

                    <View className="items-end">
                      <Text className="text-base font-black text-gray-900">
                        GHS {item.price.toLocaleString()}
                      </Text>
                      {savings > 0 && (
                        <View className="bg-emerald-100 px-2 py-0.5 rounded-full mt-1">
                          <Text className="text-[10px] font-bold text-emerald-800">
                            Save GHS {savings.toLocaleString()}
                          </Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Confirm Button */}
          <TouchableOpacity
            disabled={!activeOption}
            onPress={() => {
              if (activeOption) {
                onConfirmBulk(activeOption);
                onClose();
              }
            }}
            activeOpacity={0.85}
            className="bg-gray-900 py-4 rounded-2xl items-center justify-center"
          >
            <Text className="text-white font-bold text-sm">
              {activeOption
                ? `Continue with ${activeOption.quantity} Pieces (GHS ${activeOption.price.toLocaleString()})`
                : 'Select a Quantity'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
