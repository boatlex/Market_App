import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type PaymentStatusFilter = 'all' | 'success' | 'pending' | 'failed';
export type PaymentTypeFilter = 'all' | 'product' | 'job' | 'service' | 'seekJob' | 'advert';

interface AdminPromoPaymentsHeaderProps {
    summary?: {
        totalRevenueGhs: number;
        successfulCount: number;
        pendingCount: number;
        unconsumedPaidCount: number;
    };
    search: string;
    onChangeSearch: (text: string) => void;
    status: PaymentStatusFilter;
    onChangeStatus: (status: PaymentStatusFilter) => void;
    listingType: PaymentTypeFilter;
    onChangeListingType: (type: PaymentTypeFilter) => void;
    isConsumed?: 'all' | 'true' | 'false';
    onChangeIsConsumed?: (val: 'all' | 'true' | 'false') => void;

}

const STATUS_CHIPS: { key: PaymentStatusFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'success', label: 'Paid' },
    { key: 'pending', label: 'Pending' },
    { key: 'failed', label: 'Failed' },
];

const TYPE_CHIPS: { key: PaymentTypeFilter; label: string }[] = [
    { key: 'all', label: 'All Types' },
    { key: 'product', label: 'Products' },
    { key: 'job', label: 'Jobs' },
    { key: 'service', label: 'Services' },
    { key: 'seekJob', label: 'Seek Job' },
    { key: 'advert', label: 'Adverts' },
];

export const AdminPromoPaymentsHeader: React.FC<AdminPromoPaymentsHeaderProps> = ({
    summary,
    search,
    onChangeSearch,
    status,
    onChangeStatus,
    listingType,
    onChangeListingType,
}) => {
    return (
        <View className="w-full max-w-2xl self-center px-4 mb-3">
            {/* 3 Revenue & Credit KPI Cards */}
            <View className="flex-row gap-2.5 mb-3">
                <View className="flex-1 bg-emerald-600 rounded-2xl p-3.5">
                    <Text className="text-[11px] font-semibold text-emerald-100">
                        Total Revenue
                    </Text>
                    <Text className="text-base font-black text-white mt-0.5" numberOfLines={1}>
                        GHS {Number(summary?.totalRevenueGhs || 0).toLocaleString()}
                    </Text>
                </View>

                <View className="flex-1 bg-white border border-gray-100 rounded-2xl p-3.5 shadow-xs">
                    <Text className="text-[11px] font-semibold text-gray-500">
                        Paid Orders
                    </Text>
                    <Text className="text-base font-black text-gray-900 mt-0.5">
                        {summary?.successfulCount ?? 0}
                    </Text>
                </View>

                <View className="flex-1 bg-white border border-gray-100 rounded-2xl p-3.5 shadow-xs">
                    <Text className="text-[11px] font-semibold text-amber-600">
                        Unused Credits
                    </Text>
                    <Text className="text-base font-black text-amber-700 mt-0.5">
                        {summary?.unconsumedPaidCount ?? 0}
                    </Text>
                </View>
            </View>

            {/* Search Input */}
            <View className="flex-row items-center bg-white border border-gray-200 rounded-2xl px-3.5 py-2.5 mb-2.5">
                <Ionicons name="search-outline" size={18} color="#9CA3AF" />
                <TextInput
                    value={search}
                    onChangeText={onChangeSearch}
                    placeholder="Search reference, user name, or email..."
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="none"
                    className="flex-1 text-xs text-gray-900 ml-2"
                />
                {search.length > 0 && (
                    <TouchableOpacity onPress={() => onChangeSearch('')}>
                        <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                    </TouchableOpacity>
                )}
            </View>

            {/* Status Chips */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, paddingBottom: 6 }}
            >
                {STATUS_CHIPS.map((chip) => {
                    const active = status === chip.key;
                    return (
                        <TouchableOpacity
                            key={chip.key}
                            onPress={() => onChangeStatus(chip.key)}
                            className={`px-3 py-1.5 rounded-full border ${active ? 'bg-gray-900 border-gray-900' : 'bg-white border-gray-200'
                                }`}
                        >
                            <Text
                                className={`text-xs font-bold ${active ? 'text-white' : 'text-gray-700'
                                    }`}
                            >
                                {chip.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {/* Listing Type Chips */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
            >
                {TYPE_CHIPS.map((chip) => {
                    const active = listingType === chip.key;
                    return (
                        <TouchableOpacity
                            key={chip.key}
                            onPress={() => onChangeListingType(chip.key)}
                            className={`px-3 py-1.5 rounded-full border ${active ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-200'
                                }`}
                        >
                            <Text
                                className={`text-xs font-bold ${active ? 'text-white' : 'text-gray-600'
                                    }`}
                            >
                                {chip.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
};
