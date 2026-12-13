import React from 'react';
import {
    View,
    Text,
    Modal,
    TouchableOpacity,
    ScrollView,
    Platform,
    useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormInput } from './FormInput';
import { FormDropdown } from './FormDropdown';
import { CategoryFilterSection } from './product/CategoryFilterSection';
import { SUB_CATEGORIES_BY_CATEGORY } from '../constants/products';

interface FilterModalProps {
    visible: boolean;
    onClose: () => void;
    tempFilters: any;
    setTempFilters: React.Dispatch<React.SetStateAction<any>>;
    onApplyFilters: () => void;
    onResetFilters: () => void;
    setShowRegionModal: (show: boolean) => void;
    setShowDistrictModal: (show: boolean) => void;
    setShowCategoryModal: (show: boolean) => void;
    setShowSubCategoryModal: (show: boolean) => void;
    setShowConditionModal: (show: boolean) => void;
}

export const FilterModal = ({
    visible,
    onClose,
    tempFilters,
    setTempFilters,
    onApplyFilters,
    onResetFilters,
    setShowRegionModal,
    setShowDistrictModal,
    setShowCategoryModal,
    setShowSubCategoryModal,
    setShowConditionModal,
}: FilterModalProps) => {
    const { width } = useWindowDimensions();
    const isDesktop = Platform.OS === 'web' && width >= 768;

    const updateFilterField = (field: string, value: string) => {
        setTempFilters((prev: any) => {
            const updated = { ...prev, [field]: value };
            if (field === 'region') updated.district = '';
            return updated;
        });
    };

    const subCategories = tempFilters.category
        ? SUB_CATEGORIES_BY_CATEGORY[
              tempFilters.category as keyof typeof SUB_CATEGORIES_BY_CATEGORY
          ] || []
        : [];

    return (
        <Modal
            visible={visible}
            animationType={isDesktop ? 'fade' : 'slide'}
            transparent
            onRequestClose={onClose}
        >
            <View
                className={`flex-1 bg-black/50 ${
                    isDesktop ? 'justify-center items-center p-6' : 'justify-end'
                }`}
            >
                <View
                    className={`bg-white p-5 ${
                        isDesktop
                            ? 'w-full max-w-lg rounded-3xl max-h-[85%] shadow-2xl'
                            : 'rounded-t-3xl h-[85%] w-full'
                    }`}
                >
                    {/* Header Controls */}
                    <View className="flex-row justify-between items-center mb-6">
                        <Text className="text-xl font-bold text-black">Filter Marketplace</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={26} color="#000" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={Platform.OS === 'web'}
                        className="flex-1 space-y-4"
                    >
                        {/* Budget Filtering Input Wrappers */}
                        <Text className="text-black text-sm font-semibold mb-1">
                            Price Range (GHS)
                        </Text>
                        <View className="flex-row space-x-3 mb-2">
                            <View className="flex-1">
                                <FormInput
                                    label=""
                                    placeholder="Min Price"
                                    keyboardType="numeric"
                                    value={tempFilters.minPrice}
                                    onChangeText={(text) => updateFilterField('minPrice', text)}
                                />
                            </View>
                            <View className="flex-1">
                                <FormInput
                                    label=""
                                    placeholder="Max Price"
                                    keyboardType="numeric"
                                    value={tempFilters.maxPrice}
                                    onChangeText={(text) => updateFilterField('maxPrice', text)}
                                />
                            </View>
                        </View>

                        {/* Location Context Targets */}
                        <FormDropdown
                            label="Region"
                            placeholder="All Regions"
                            value={tempFilters.region}
                            onPress={() => setShowRegionModal(true)}
                        />

                        <FormDropdown
                            label="District"
                            placeholder={
                                tempFilters.region ? 'All Districts' : 'Select a Region First'
                            }
                            value={tempFilters.district}
                            onPress={() => {
                                if (!tempFilters.region) {
                                    if (Platform.OS === 'web') {
                                        window.alert('Please choose a Region first.');
                                    } else {
                                        alert('Please choose a Region first.');
                                    }
                                    return;
                                }
                                setShowDistrictModal(true);
                            }}
                        />

                        {/* Marketplace Categorization Selectors */}
                        <FormDropdown
                            label="Category"
                            placeholder="All Categories"
                            value={tempFilters.category}
                            onPress={() => setShowCategoryModal(true)}
                        />

                        {/* Sub-Category Selector (Appears when Category has Sub-Categories) */}
                        {subCategories.length > 0 && (
                            <FormDropdown
                                label="Sub-Category"
                                placeholder={`All ${tempFilters.category} Sub-Categories`}
                                value={tempFilters.productType}
                                onPress={() => setShowSubCategoryModal(true)}
                            />
                        )}

                        {/* Item Condition / Food Source Selector */}
                        <FormDropdown
                            label={
                                tempFilters.category === 'Foods'
                                    ? 'Food Source / State'
                                    : 'Item Condition'
                            }
                            placeholder={
                                tempFilters.category === 'Foods'
                                    ? 'All Sources (Fresh from Farm, Local, Imported...)'
                                    : 'All Conditions'
                            }
                            value={tempFilters.condition}
                            onPress={() => setShowConditionModal(true)}
                        />

                        {/* Dynamic Category Specifications Filter Section */}
                        <CategoryFilterSection
                            tempFilters={tempFilters}
                            setTempFilters={setTempFilters}
                        />
                    </ScrollView>

                    {/* Apply / Reset Footer Buttons */}
                    <View className="flex-row space-x-3 pt-4 border-t mb-10 border-gray-100">
                        <TouchableOpacity
                            onPress={onResetFilters}
                            className="flex-1 py-3.5 rounded-xl border border-gray-300 items-center"
                        >
                            <Text className="font-bold text-gray-700">Reset</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={onApplyFilters}
                            className="flex-1 py-3.5 rounded-xl bg-green-600 items-center"
                        >
                            <Text className="font-bold text-white">Apply Filters</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};
