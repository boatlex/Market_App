import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormInput } from '../FormInput';
import { FuelType, TransmissionType } from '../../types';
import {
    GHANA_FOOD_MEASUREMENTS,
    SUB_SUB_CATEGORIES_BY_SUBCATEGORY,
} from '../../constants/products';


interface CategoryFilterSectionProps {
    tempFilters: any;
    setTempFilters: React.Dispatch<React.SetStateAction<any>>;
}

const FUEL_TYPE_OPTIONS: FuelType[] = ['Petrol', 'Diesel', 'Electric (EV)', 'Hybrid'];
const TRANSMISSION_OPTIONS: TransmissionType[] = ['Automatic', 'Manual'];

const ChipSelector = ({
    label,
    options,
    value,
    onToggle,
}: {
    label: string;
    options: { label: string; value: string }[];
    value?: string;
    onToggle: (val: string) => void;
}) => (
    <View>
        <Text className="text-xs font-semibold text-gray-700 mb-1.5">{label}</Text>
        <View className="flex-row flex-wrap gap-2">
            {options.map((opt) => {
                const selected = value === opt.value;
                return (
                    <TouchableOpacity
                        key={opt.value}
                        onPress={() => onToggle(opt.value)}
                        className={`px-3 py-1.5 rounded-full border ${
                            selected
                                ? 'bg-green-600 border-green-600'
                                : 'bg-white border-gray-300'
                        }`}
                    >
                        <Text
                            className={`text-xs font-semibold ${
                                selected ? 'text-white' : 'text-gray-700'
                            }`}
                        >
                            {opt.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    </View>
);

export const CategoryFilterSection: React.FC<CategoryFilterSectionProps> = ({
    tempFilters,
    setTempFilters,
}) => {
    const normalizedCat = String(tempFilters.category || '').trim().toLowerCase();
    const normalizedType = String(tempFilters.productType || '').trim().toLowerCase();

    if (!normalizedCat) return null;

    const updateField = (field: string, value: string) => {
        setTempFilters((prev: any) => ({ ...prev, [field]: value }));
    };

    const toggleChipValue = (field: string, value: string) => {
        setTempFilters((prev: any) => ({
            ...prev,
            [field]: prev[field] === value ? '' : value,
        }));
    };

    const clearCategoryFilters = () => {
        setTempFilters((prev: any) => ({
            ...prev,
            subSubCategory: '',
            unitOfMeasurement: '',
            fuelType: '',
            transmission: '',
            maxMileage: '',
            minYear: '',
            maxYear: '',
            isRegistered: '',
            exchangePossible: '',
            listingType: '',
            bedrooms: '',
            furnishingStatus: '',
            landType: '',
            ram: '',
            storageCapacity: '',
            network: '',
            gender: '',
            size: '',
            powerSource: '',
            isOem: '',
        }));
    };

    // 1. VEHICLES
    if (
        normalizedCat.includes('vehicle') ||
        normalizedCat.includes('car') ||
        normalizedCat.includes('auto') ||
        normalizedCat.includes('motor')
    ) {
        const hasActive = Boolean(
            tempFilters.fuelType ||
                tempFilters.transmission ||
                tempFilters.maxMileage ||
                tempFilters.minYear ||
                tempFilters.maxYear ||
                tempFilters.isRegistered ||
                tempFilters.exchangePossible
        );

        return (
            <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 my-2 space-y-3">
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                        <Ionicons name="car-sport-outline" size={18} color="#16a34a" />
                        <Text className="text-sm font-bold text-gray-900 ml-1.5">
                            Vehicle Specifications
                        </Text>
                    </View>
                    {hasActive && (
                        <TouchableOpacity onPress={clearCategoryFilters}>
                            <Text className="text-xs font-semibold text-red-500">
                                Clear Filters
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>

                <ChipSelector
                    label="Transmission"
                    options={TRANSMISSION_OPTIONS.map((t) => ({ label: t, value: t }))}
                    value={tempFilters.transmission}
                    onToggle={(v) => toggleChipValue('transmission', v)}
                />

                <ChipSelector
                    label="Fuel Type"
                    options={FUEL_TYPE_OPTIONS.map((f) => ({ label: f, value: f }))}
                    value={tempFilters.fuelType}
                    onToggle={(v) => toggleChipValue('fuelType', v)}
                />

                <View className="flex-row space-x-3">
                    <View className="flex-1">
                        <FormInput
                            label="Min Year"
                            placeholder="e.g., 2015"
                            keyboardType="numeric"
                            value={tempFilters.minYear || ''}
                            onChangeText={(t) => updateField('minYear', t)}
                        />
                    </View>
                    <View className="flex-1">
                        <FormInput
                            label="Max Year"
                            placeholder="e.g., 2024"
                            keyboardType="numeric"
                            value={tempFilters.maxYear || ''}
                            onChangeText={(t) => updateField('maxYear', t)}
                        />
                    </View>
                </View>

                <FormInput
                    label="Max Mileage (km)"
                    placeholder="e.g., 100000"
                    keyboardType="numeric"
                    value={tempFilters.maxMileage || ''}
                    onChangeText={(t) => updateField('maxMileage', t)}
                />

                <ChipSelector
                    label="Registration Status"
                    options={[
                        { label: 'Registered', value: 'true' },
                        { label: 'Unregistered', value: 'false' },
                    ]}
                    value={tempFilters.isRegistered}
                    onToggle={(v) => toggleChipValue('isRegistered', v)}
                />

                <ChipSelector
                    label="Exchange"
                    options={[{ label: 'Exchange Possible', value: 'true' }]}
                    value={tempFilters.exchangePossible}
                    onToggle={(v) => toggleChipValue('exchangePossible', v)}
                />
            </View>
        );
    }

    // 2. PROPERTY & REAL ESTATE
    if (normalizedCat.includes('property') || normalizedCat.includes('real estate')) {
        const isLand = normalizedType.includes('land') || normalizedType.includes('plot');
        const hasActive = Boolean(
            tempFilters.listingType ||
                tempFilters.bedrooms ||
                tempFilters.furnishingStatus ||
                tempFilters.landType
        );

        return (
            <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 my-2 space-y-3">
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                        <Ionicons name="home-outline" size={18} color="#16a34a" />
                        <Text className="text-sm font-bold text-gray-900 ml-1.5">
                            {isLand ? 'Land Specifications' : 'Property Specifications'}
                        </Text>
                    </View>
                    {hasActive && (
                        <TouchableOpacity onPress={clearCategoryFilters}>
                            <Text className="text-xs font-semibold text-red-500">
                                Clear Filters
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>

                {isLand ? (
                    <ChipSelector
                        label="Land Type"
                        options={[
                            { label: 'Residential', value: 'Residential' },
                            { label: 'Commercial', value: 'Commercial' },
                            { label: 'Industrial', value: 'Industrial' },
                            { label: 'Agricultural', value: 'Agricultural' },
                        ]}
                        value={tempFilters.landType}
                        onToggle={(v) => toggleChipValue('landType', v)}
                    />
                ) : (
                    <>
                        <ChipSelector
                            label="Listing Type"
                            options={[
                                { label: 'For Rent', value: 'For Rent' },
                                { label: 'For Sale', value: 'For Sale' },
                                { label: 'Short Stay', value: 'Short Stay' },
                            ]}
                            value={tempFilters.listingType}
                            onToggle={(v) => toggleChipValue('listingType', v)}
                        />

                        <ChipSelector
                            label="Bedrooms"
                            options={[
                                { label: '1 Bed', value: '1' },
                                { label: '2 Beds', value: '2' },
                                { label: '3 Beds', value: '3' },
                                { label: '3 Beds', value: '3' },
                                { label: '4 Beds', value: '4' },
                                { label: '5+ Beds', value: '5' },
                            ]}
                            value={tempFilters.bedrooms}
                            onToggle={(v) => toggleChipValue('bedrooms', v)}
                        />

                        <ChipSelector
                            label="Furnishing"
                            options={[
                                { label: 'Furnished', value: 'Furnished' },
                                { label: 'Semi-Furnished', value: 'Semi-Furnished' },
                                { label: 'Unfurnished', value: 'Unfurnished' },
                            ]}
                            value={tempFilters.furnishingStatus}
                            onToggle={(v) => toggleChipValue('furnishingStatus', v)}
                        />
                    </>
                )}
            </View>
        );
    }

        // FOODS (Sub-Subcategory & Ghanaian Local Measurements)
    if (normalizedCat === 'foods') {
        const subSubOptions = tempFilters.productType
            ? SUB_SUB_CATEGORIES_BY_SUBCATEGORY[tempFilters.productType] || []
            : [];

        const measurementOptions = GHANA_FOOD_MEASUREMENTS.map((unit) => {
            const shortLabel = unit.split('(')[0].trim();
            return { label: shortLabel, value: shortLabel };
        });

        const hasActive = Boolean(
            tempFilters.subSubCategory || tempFilters.unitOfMeasurement
        );

        return (
            <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 my-2 space-y-3">
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                        <Ionicons name="nutrition-outline" size={18} color="#16a34a" />
                        <Text className="text-sm font-bold text-gray-900 ml-1.5">
                            Food & Measurement Filters
                        </Text>
                    </View>
                    {hasActive && (
                        <TouchableOpacity onPress={clearCategoryFilters}>
                            <Text className="text-xs font-semibold text-red-500">
                                Clear Filters
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>

                {subSubOptions.length > 0 && (
                    <ChipSelector
                        label={`Specific ${tempFilters.productType} Type`}
                        options={subSubOptions.map((item) => ({
                            label: item,
                            value: item,
                        }))}
                        value={tempFilters.subSubCategory}
                        onToggle={(v) => toggleChipValue('subSubCategory', v)}
                    />
                )}

                <ChipSelector
                    label="Ghana Local & Standard Units"
                    options={measurementOptions}
                    value={tempFilters.unitOfMeasurement}
                    onToggle={(v) => toggleChipValue('unitOfMeasurement', v)}
                />
            </View>
        );
    }


    // 3. ELECTRONICS, PHONES & TABLETS
    if (normalizedCat.includes('electronic') || normalizedCat.includes('phone')) {
        const hasActive = Boolean(
            tempFilters.ram ||
                tempFilters.storageCapacity ||
                tempFilters.network ||
                tempFilters.exchangePossible
        );

        return (
            <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 my-2 space-y-3">
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                        <Ionicons name="phone-portrait-outline" size={18} color="#16a34a" />
                        <Text className="text-sm font-bold text-gray-900 ml-1.5">
                            Device Specifications
                        </Text>
                    </View>
                    {hasActive && (
                        <TouchableOpacity onPress={clearCategoryFilters}>
                            <Text className="text-xs font-semibold text-red-500">
                                Clear Filters
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>

                <ChipSelector
                    label="Storage Capacity"
                    options={['64GB', '128GB', '256GB', '512GB', '1TB'].map((s) => ({
                        label: s,
                        value: s,
                    }))}
                    value={tempFilters.storageCapacity}
                    onToggle={(v) => toggleChipValue('storageCapacity', v)}
                />

                <ChipSelector
                    label="RAM"
                    options={['4GB', '6GB', '8GB', '12GB', '16GB', '32GB'].map((r) => ({
                        label: r,
                        value: r,
                    }))}
                    value={tempFilters.ram}
                    onToggle={(v) => toggleChipValue('ram', v)}
                />

                {normalizedCat.includes('phone') && (
                    <ChipSelector
                        label="Network"
                        options={['5G', '4G LTE', 'Wi-Fi/Bluetooth'].map((n) => ({
                            label: n,
                            value: n,
                        }))}
                        value={tempFilters.network}
                        onToggle={(v) => toggleChipValue('network', v)}
                    />
                )}

                <ChipSelector
                    label="Exchange"
                    options={[{ label: 'Exchange Possible', value: 'true' }]}
                    value={tempFilters.exchangePossible}
                    onToggle={(v) => toggleChipValue('exchangePossible', v)}
                />
            </View>
        );
    }

    // 4. FASHION & BEAUTY / BABIES & KIDS
    if (normalizedCat.includes('fashion') || normalizedCat.includes('babies')) {
        const hasActive = Boolean(tempFilters.gender || tempFilters.size);

        return (
            <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 my-2 space-y-3">
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                        <Ionicons name="shirt-outline" size={18} color="#16a34a" />
                        <Text className="text-sm font-bold text-gray-900 ml-1.5">
                            Apparel & Sizing
                        </Text>
                    </View>
                    {hasActive && (
                        <TouchableOpacity onPress={clearCategoryFilters}>
                            <Text className="text-xs font-semibold text-red-500">
                                Clear Filters
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>

                <ChipSelector
                    label="Gender"
                    options={['Men', 'Women', 'Unisex', 'Boys', 'Girls'].map((g) => ({
                        label: g,
                        value: g,
                    }))}
                    value={tempFilters.gender}
                    onToggle={(v) => toggleChipValue('gender', v)}
                />

                <FormInput
                    label="Size (Clothing or Shoe Size)"
                    placeholder="e.g., M, L, XL, 42, 43"
                    value={tempFilters.size || ''}
                    onChangeText={(t) => updateField('size', t)}
                />
            </View>
        );
    }

    // 5. HEAVY EQUIPMENT
    if  ( normalizedCat.includes('heavy equipment') ||
        normalizedCat.includes('enterprise')) {
        const hasActive = Boolean(tempFilters.powerSource);

        return (
            <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 my-2 space-y-3">
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                        <Ionicons name="construct-outline" size={18} color="#16a34a" />
                        <Text className="text-sm font-bold text-gray-900 ml-1.5">
                            Equipment Specifications
                        </Text>
                    </View>
                    {hasActive && (
                        <TouchableOpacity onPress={clearCategoryFilters}>
                            <Text className="text-xs font-semibold text-red-500">
                                Clear Filters
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>

                <ChipSelector
                    label="Power Source"
                    options={['Diesel', 'Petrol', 'Electric (Corded)', 'Battery/Cordless', 'Hydraulic'].map(
                        (p) => ({ label: p, value: p })
                    )}
                    value={tempFilters.powerSource}
                    onToggle={(v) => toggleChipValue('powerSource', v)}
                />
            </View>
        );
    }

    return null;
};
