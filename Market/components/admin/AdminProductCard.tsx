import React from 'react';
import { View, Text, Image, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../../types';
import { getProductCardMeta, ProductCardSpecsStrip } from '../product/ProductCardSpecsStrip';
import { formatProductPrice } from '../ProductCard';

interface AdminProductCardProps {
  product: Product;
  onDelete: (productId: string) => void;
  isDeleting: boolean;
}

export default function AdminProductCard({
  product,
  onDelete,
  isDeleting,
}: AdminProductCardProps) {
  const sellerName =
    typeof product.seller === 'object' && product.seller !== null
      ? `${product.seller.firstName} ${product.seller.lastName}`
      : 'Seller';

  const thumbnailUri =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images[0]
      : null;

  const { specs } = getProductCardMeta(product);
  const hasBulk = Boolean(
    product.allowsBulk && Array.isArray(product.bulkOptions) && product.bulkOptions.length > 0
  );

  const status = product.moderationStatus || 'pending';
  const statusBadgeStyle =
    status === 'approved'
      ? { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', label: 'Approved' }
      : status === 'rejected'
      ? { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', label: 'Rejected' }
      : { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', label: 'Pending Review' };

  const handleConfirmDelete = () => {
    Alert.alert(
      'Delete Product',
      `Are you sure you want to permanently delete "${product.name}"? This will also remove its images and comments.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(product._id),
        },
      ]
    );
  };

  return (
    <View className="flex-row items-center bg-white rounded-2xl p-3 mb-2.5 border border-gray-200 gap-3">
      {thumbnailUri ? (
        <Image
          source={{ uri: thumbnailUri }}
          className="w-14 h-14 rounded-xl bg-gray-100"
        />
      ) : (
        <View className="w-14 h-14 rounded-xl bg-gray-100 items-center justify-center">
          <Ionicons name="image-outline" size={22} color="#9CA3AF" />
        </View>
      )}

      <View className="flex-1">
        {/* Status, Promo & Bulk Badges */}
        <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
          <View className={`px-2 py-0.5 rounded-full border ${statusBadgeStyle.bg}`}>
            <Text className={`text-[10px] font-bold ${statusBadgeStyle.text}`}>
              {statusBadgeStyle.label}
            </Text>
          </View>

          {product.promoTier && product.promoTier !== 'none' && (
            <View
              className={`px-2 py-0.5 rounded-full ${
                product.promoTier === 'premium' ? 'bg-amber-100' : 'bg-blue-100'
              }`}
            >
              <Text
                className={`text-[10px] font-bold capitalize ${
                  product.promoTier === 'premium' ? 'text-amber-800' : 'text-blue-700'
                }`}
              >
                {product.promoTier}
              </Text>
            </View>
          )}

          {hasBulk && (
            <View className="bg-emerald-100 px-2 py-0.5 rounded-full">
              <Text className="text-[10px] font-bold text-emerald-800">
                Bulk ({product.bulkOptions?.length})
              </Text>
            </View>
          )}
        </View>

        <Text className="text-sm font-semibold text-gray-900" numberOfLines={1}>
          {product.name}
        </Text>
        <Text className="text-xs font-bold text-emerald-600 mt-0.5">
          {formatProductPrice(product)}
        </Text>
        <Text className="text-xs text-gray-500 mt-0.5" numberOfLines={1}>
          {[product.category, product.productType].filter(Boolean).join(' • ')} • By {sellerName}
        </Text>

        {/* Compact Subschema Spec Chips */}
        <ProductCardSpecsStrip specs={specs} maxChips={4} />
      </View>

      <TouchableOpacity
        className="w-9 h-9 rounded-xl bg-red-50 items-center justify-center"
        disabled={isDeleting}
        onPress={handleConfirmDelete}
      >
        {isDeleting ? (
          <ActivityIndicator size="small" color="#DC2626" />
        ) : (
          <Ionicons name="trash-outline" size={20} color="#DC2626" />
        )}
      </TouchableOpacity>
    </View>
  );
}
