import React, { useState, useEffect, useRef } from 'react';
import {
    FormValidationBanner,
    ValidatedField,
    PRODUCT_FIELD_ORDER,
} from './product/FormValidationBanner';
import { BulkOption } from '../types';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    Platform,
    Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormInput } from './FormInput';
import { FormDropdown } from './FormDropdown';
import { useRouter } from 'expo-router';
import {
    ProductDetailKey, PRODUCT_CONDITIONS, isBulkEligible,
    DEFAULT_BULK_QUANTITIES,
} from '../constants/products';
import { CategorySubschemaFields } from './product/CategorySubSchemaFields';

interface ProductFormFieldsProps {
    formData: any;
    handleInputChange: (field: string, value: any) => void;
    handleDetailChange: (detailField: string, value: any) => void;
    activeDetailKey: ProductDetailKey | null;
    images: any[];
    pickImages: () => Promise<void>;
    takePhoto: () => Promise<void>;
    handleCloseModal: () => void;
    removeImage: (index: number) => void;
    setShowCategoryModal: (show: boolean) => void;
    setShowSubCategoryModal: (show: boolean) => void;
    setShowConditionModal: (show: boolean) => void;
    setShowRegionModal: (show: boolean) => void;
    setShowDistrictModal: (show: boolean) => void;
    setShowSubSubCategoryModal: (show: boolean) => void;
    setShowFoodUnitModal: (show: boolean) => void;
    handleSubmit: () => Promise<void>;
    isSubmitting: boolean;
    isEditing: boolean;
    showDeliveryConfig: boolean;
    setShowDeliveryConfig: (val: boolean) => void;
    showWarrantyConfig: boolean;
    setShowWarrantyConfig: (val: boolean) => void;
    showDiscountConfig: boolean;
    setShowDiscountConfig: (val: boolean) => void;
    fieldErrors?: Record<string, string>;
    validationErrors?: string[];
    clearValidationErrors?: () => void;

    promoSection?: React.ReactNode;
    isPromoBlocked?: boolean;
    promoBlockedAmount?: number;
}

const PRICE_TYPE_OPTIONS: { label: string; value: 'fixed' | 'range' | 'contact' }[] = [
    { label: 'Fixed Price', value: 'fixed' },
    { label: 'Price Range', value: 'range' },
    { label: 'Contact for Price', value: 'contact' },
];

export const ProductFormFields = ({
    formData,
    handleInputChange,
    handleDetailChange,
    activeDetailKey,
    images,
    pickImages,
    takePhoto,
    removeImage,
    setShowCategoryModal,
    setShowSubCategoryModal,
    setShowConditionModal,
    setShowRegionModal,
    setShowDistrictModal,
    setShowSubSubCategoryModal,
    setShowFoodUnitModal,
    handleSubmit,
    isSubmitting,
    isEditing,
    showDeliveryConfig,
    setShowDeliveryConfig,
    showWarrantyConfig,
    setShowWarrantyConfig,
    showDiscountConfig,
    setShowDiscountConfig,
    handleCloseModal,
    fieldErrors = {},
    validationErrors = [],
    clearValidationErrors,

    promoSection,
    isPromoBlocked = false,
    promoBlockedAmount = 0,
}: ProductFormFieldsProps) => {
    const [keyboardHeight, setKeyboardHeight] = useState(0);
    const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
    const fieldPositions = useRef<Record<string, number>>({});

    const isFoodCategory = formData.category === 'Foods';
    const isEnterprise = formData.category === 'Enterprise';
    const currentPriceType: 'fixed' | 'range' | 'contact' = formData.priceType || 'fixed';
    const router = useRouter()
    const handleRegisterY = (key: string, y: number) => {
        fieldPositions.current[key] = y;
    };

    useEffect(() => {
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

        const showSub = Keyboard.addListener(showEvent, (e) => {
            setKeyboardHeight(e.endCoordinates.height);
        });
        const hideSub = Keyboard.addListener(hideEvent, () => {
            setKeyboardHeight(0);
        });

        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, []);

    // Automatically scroll directly to the topmost missing or invalid field
       useEffect(() => {
        if (!fieldErrors || Object.keys(fieldErrors).length === 0) return;
        if (!scrollViewRef.current) return;

        const errorKeys = Object.keys(fieldErrors).filter((k) => Boolean(fieldErrors[k]));
        if (errorKeys.length > 1) {
            scrollViewRef.current.scrollTo({ y: 0, animated: true });
            return;
        }

        const firstInvalidKey =
            PRODUCT_FIELD_ORDER.find((key) => Boolean(fieldErrors[key])) ||
            errorKeys[0];

        const targetY = fieldPositions.current[firstInvalidKey];
        if (targetY !== undefined) {
            scrollViewRef.current.scrollTo({
                y: Math.max(targetY - 24, 0),
                animated: true,
            });
        }
    }, [fieldErrors]);


    const toggleEnterpriseCondition = (cond: string) => {
        const existing: string[] = Array.isArray(formData.conditions) ? formData.conditions : [];
        const updated = existing.includes(cond)
            ? existing.filter((c) => c !== cond)
            : [...existing, cond];

        handleInputChange('conditions', updated);
        handleInputChange('condition', updated[0] || '');
    };

    const canSellInBulk = isBulkEligible(formData.category, formData.productType);
    const bulkList: BulkOption[] = Array.isArray(formData.bulkOptions)
        ? formData.bulkOptions
        : [];

    const toggleBulkEnabled = () => {
        const nextEnabled = !formData.allowsBulk;
        handleInputChange('allowsBulk', nextEnabled);
        if (nextEnabled && bulkList.length === 0) {
            handleInputChange('bulkOptions', [{ quantity: 12, price: 0, label: '1 Dozen' }]);
        }
    };

    const togglePresetQuantity = (qty: number) => {
        const exists = bulkList.some((item) => item.quantity === qty);
        if (exists) {
            handleInputChange(
                'bulkOptions',
                bulkList.filter((item) => item.quantity !== qty)
            );
        } else {
            const unitPrice = Number(formData.price) || 0;
            const suggestedPrice = unitPrice > 0 ? Math.round(unitPrice * qty * 0.9) : 0;
            const nextList = [...bulkList, { quantity: qty, price: suggestedPrice, label: '' }].sort(
                (a, b) => a.quantity - b.quantity
            );
            handleInputChange('bulkOptions', nextList);
        }
    };

    const addCustomBulkRow = () => {
        const maxQty = bulkList.reduce((max, item) => Math.max(max, item.quantity), 0);
        const nextQty = maxQty > 0 ? maxQty + 10 : 5;
        handleInputChange('bulkOptions', [
            ...bulkList,
            { quantity: nextQty, price: 0, label: '' },
        ]);
    };

    const updateBulkRow = (index: number, field: keyof BulkOption, value: string) => {
        const updated = bulkList.map((item, idx) => {
            if (idx !== index) return item;
            if (field === 'quantity' || field === 'price') {
                return { ...item, [field]: Number(value.replace(/[^0-9.]/g, '')) || 0 };
            }
            return { ...item, [field]: value };
        });
        handleInputChange('bulkOptions', updated);
    };

    const removeBulkRow = (index: number) => {
        const updated = bulkList.filter((_, idx) => idx !== index);
        handleInputChange('bulkOptions', updated);
        if (updated.length === 0) {
            handleInputChange('allowsBulk', false);
        }
    };


    return (
        <ScrollView
            ref={scrollViewRef}
            className="flex-1 bg-white"
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={true}
            showsVerticalScrollIndicator={Platform.OS === 'web'}
            contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 16,
                paddingBottom: keyboardHeight > 0 ? keyboardHeight + 160 : 140,
                alignItems: 'center',
            }}
        >
            <View className="w-full max-w-2xl self-center space-y-4">
                {/* Inline Cancel / Title Action Bar Header */}
                <View className="flex-row items-center justify-between pb-3 mb-2 border-b border-gray-100">
                    <View>
                        <Text className="text-gray-900 font-extrabold text-xl">
                            {isEditing ? 'Modify Listing' : 'Listing Particulars'}
                        </Text>
                        <Text className="text-gray-400 text-xs mt-0.5 font-medium">
                            Please provide exact marketplace specs
                        </Text>
                    </View>
                    <TouchableOpacity
                        onPress={handleCloseModal}
                        activeOpacity={0.7}
                        className="bg-gray-100 px-3 py-1.5 rounded-full flex-row items-center"
                    >
                        <Ionicons name="close-outline" size={16} color="#4B5563" />
                        <Text className="text-gray-600 font-semibold text-xs ml-0.5">Cancel</Text>
                    </TouchableOpacity>
                </View>

                   {/* Top Validation Error Banner */}
                {validationErrors.length > 0 && (
                    <FormValidationBanner
                        errors={validationErrors}
                        onDismiss={clearValidationErrors}
                    />
                )}


                {/* Media Picker Section */}
                <ValidatedField
                    fieldKey="images"
                    error={fieldErrors.images}
                    onRegisterY={handleRegisterY}
                >
                    <View>
                        <Text className="text-black text-sm font-semibold mb-2">
                            Product Photos ({images?.length || 0}/5)
                        </Text>
                        <ScrollView
                            horizontal={true}
                            showsHorizontalScrollIndicator={false}
                            className="flex-row"
                        >
                            <TouchableOpacity
                                onPress={takePhoto}
                                className="w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-2"
                            >
                                <Ionicons name="camera" size={24} color="#4B5563" />
                                <Text className="text-[10px] text-gray-500 mt-0.5 font-semibold">
                                    Take Photo
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={pickImages}
                                className="w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-4"
                            >
                                <Ionicons name="images" size={24} color="#4B5563" />
                                <Text className="text-[10px] text-gray-500 mt-0.5 font-semibold">
                                    Add Gallery
                                </Text>
                            </TouchableOpacity>

                            {images &&
                                images.map((img: any, index: number) => (
                                    <View
                                        key={index}
                                        className="w-20 h-20 mr-3 relative rounded-xl overflow-hidden bg-gray-100"
                                    >
                                        <Image
                                            source={{ uri: img.uri }}
                                            style={{ width: '100%', height: '100%' }}
                                        />
                                        <TouchableOpacity
                                            onPress={() => removeImage(index)}
                                            className="absolute top-1 right-1 bg-black/60 rounded-full w-5 h-5 items-center justify-center"
                                        >
                                            <Ionicons name="close-circle" size={16} color="#FFF" />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                        </ScrollView>
                        <Text className="mt-1.5 text-xs leading-4 text-gray-500">
                            First picture is the cover photo. Supported formats: JPEG, JPG, PNG, and WEBP (max 5 MB each).
                        </Text>

                    </View>
                </ValidatedField>

                {/* Core Listing Fields */}
                <ValidatedField
                    fieldKey="name"
                    error={fieldErrors.name}
                    onRegisterY={handleRegisterY}
                >
                    <FormInput
                        label="Title *"
                        placeholder={
                            isEnterprise
                                ? 'e.g., Kantanka Auto Spare Parts & Accessories Shop'
                                : 'e.g., iPhone 15 Pro Max 256GB'
                        }
                        value={formData.name}
                        onChangeText={(text) => handleInputChange('name', text)}
                        maxLength={70}
                    />
                    <View className='flex-row items-center justify-between'>
                        <Text className="mt-1.5 text-xs leading-4 text-gray-500">
                            Please write a clear title for your product
                        </Text>
                        <Text className="text-xs text-gray-400">
                            {(formData.name ?? '').length}/70
                        </Text>
                    </View>
                </ValidatedField>

                <ValidatedField
                    fieldKey="category"
                    error={fieldErrors.category}
                    onRegisterY={handleRegisterY}
                >
                    <FormDropdown
                        label="Category *"
                        placeholder="Select Category"
                        value={formData.category}
                        onPress={() => setShowCategoryModal(true)}
                    />
                </ValidatedField>

                {formData.category ? (
                    <ValidatedField
                        fieldKey="productType"
                        error={fieldErrors.productType}
                        onRegisterY={handleRegisterY}
                    >
                        <FormDropdown
                            label="Sub-Category *"
                            placeholder="Select Sub-Category"
                            value={formData.productType}
                            onPress={() => setShowSubCategoryModal(true)}
                        />
                    </ValidatedField>
                ) : null}

                {/* Ghanaian Local Food Measurement Dropdown (Only for Foods) */}
                {isFoodCategory ? (
                    <ValidatedField
                        fieldKey="unitOfMeasurement"
                        error={
                            fieldErrors.unitOfMeasurement ||
                            fieldErrors['subschemaDetails.unitOfMeasurement']
                        }
                        onRegisterY={handleRegisterY}
                    >
                        <FormDropdown
                            label="Unit of Measurement *"
                            placeholder="Select Unit (e.g., Olonka, Tuber, 50kg Bag, Kufuor Gallon)"
                            value={formData.subschemaDetails?.unitOfMeasurement || ''}
                            onPress={() => setShowFoodUnitModal(true)}
                        />
                    </ValidatedField>
                ) : null}


                {/* Dynamic Category & Sub-Category Specifications */}
                <ValidatedField
                    fieldKey="listingType"
                    error={fieldErrors.listingType}
                    onRegisterY={handleRegisterY}
                >
                    <CategorySubschemaFields
                        activeDetailKey={activeDetailKey}
                        details={formData.subschemaDetails || {}}
                        onChange={handleDetailChange}
                        category={formData.category}
                    />
                </ValidatedField>

                {/* Condition: Multi-Select Pills for Enterprise vs Single Dropdown for Regular Items */}
                <ValidatedField
                    fieldKey="condition"
                    error={fieldErrors.condition}
                    onRegisterY={handleRegisterY}
                >
                    {isEnterprise ? (
                        <View>
                            <Text className="text-black text-sm font-semibold mb-1.5">
                                Conditions Stocked (Select all that apply) *
                            </Text>
                            <View className="flex-row flex-wrap gap-2">
                                {PRODUCT_CONDITIONS.map((cond) => {
                                    const selectedList: string[] = Array.isArray(formData.conditions)
                                        ? formData.conditions
                                        : [];
                                    const isSelected = selectedList.includes(cond);
                                    return (
                                        <TouchableOpacity
                                            key={cond}
                                            onPress={() => toggleEnterpriseCondition(cond)}
                                            activeOpacity={0.75}
                                            className={`px-3 py-1.5 rounded-full border ${isSelected
                                                ? 'bg-gray-900 border-gray-900'
                                                : 'bg-gray-50 border-gray-300'
                                                }`}
                                        >
                                            <Text
                                                className={`text-xs font-semibold ${isSelected ? 'text-white' : 'text-gray-700'
                                                    }`}
                                            >
                                                {cond}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </View>
                    ) : (
                        <FormDropdown
                            label={isFoodCategory ? 'Food Source / Condition *' : 'Condition *'}
                            placeholder={
                                isFoodCategory
                                    ? 'e.g., Fresh from Farm, Local, Imported'
                                    : 'Select Condition'
                            }
                            value={formData.condition}
                            onPress={() => setShowConditionModal(true)}
                        />
                    )}
                </ValidatedField>

                {/* Description */}
                <ValidatedField
                    fieldKey="description"
                    error={fieldErrors.description}
                    onRegisterY={handleRegisterY}
                >
                    <View className="gap-1.5">
                        <FormInput
                            label="Description *"
                            placeholder="Describe features, defects, specs, and reason for selling..."
                            value={formData.description}
                            onChangeText={(text) => handleInputChange('description', text)}
                            multiline
                            numberOfLines={4}
                            maxLength={1000}
                            style={{ minHeight: 100, textAlignVertical: 'top' }}
                        />

                        <View className="flex-row items-start justify-between ">
                            <Text className="flex-1 text-xs text-gray-500">
                                Please provide a detailed description. Providing as many details as possible
                                will make your product more appealing to buyers.
                            </Text>
                            <Text className="text-xs text-gray-400">
                                {(formData.description ?? '').length}/1000
                            </Text>
                        </View>
                    </View>
                </ValidatedField>


                {/* Price Type Selector & Price Inputs */}
                <ValidatedField
                    fieldKey="price"
                    error={fieldErrors.price || fieldErrors.maxPrice}
                    onRegisterY={handleRegisterY}
                >
                    <View className="space-y-3">
                        <View>
                            <Text className="text-black text-sm font-semibold mb-1.5">
                                Pricing Option *
                            </Text>
                            <View className="flex-row gap-2">
                                {PRICE_TYPE_OPTIONS.map((opt) => {
                                    const active = currentPriceType === opt.value;
                                    return (
                                        <TouchableOpacity
                                            key={opt.value}
                                            onPress={() => handleInputChange('priceType', opt.value)}
                                            activeOpacity={0.75}
                                            className={`flex-1 py-2.5 px-2 rounded-xl border items-center ${active
                                                ? 'bg-gray-900 border-gray-900'
                                                : 'bg-gray-50 border-gray-200'
                                                }`}
                                        >
                                            <Text
                                                className={`text-xs font-semibold ${active ? 'text-white' : 'text-gray-700'
                                                    }`}
                                            >
                                                {opt.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </View>

                        {currentPriceType !== 'contact' && (
                            <View className="flex-row gap-3">
                                <View className="flex-1">
                                    <FormInput
                                        label={
                                            currentPriceType === 'range'
                                                ? 'Min Price (GHS) *'
                                                : 'Price (GHS) *'
                                        }
                                        placeholder="e.g., 1500"
                                        keyboardType="numeric"
                                        value={formData.price}
                                        onChangeText={(text) => handleInputChange('price', text)}
                                    />
                                </View>

                                {currentPriceType === 'range' && (
                                    <View className="flex-1">
                                        <FormInput
                                            label="Max Price (GHS) *"
                                            placeholder="e.g., 2500"
                                            keyboardType="numeric"
                                            value={formData.maxPrice}
                                            onChangeText={(text) =>
                                                handleInputChange('maxPrice', text)
                                            }
                                        />
                                    </View>
                                )}
                            </View>
                        )}
                    </View>
                </ValidatedField>



                {/* Bulk / Wholesale Options */}
                {canSellInBulk && (
                    <View className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 space-y-3">
                        <TouchableOpacity
                            onPress={toggleBulkEnabled}
                            activeOpacity={0.8}
                            className="flex-row items-center justify-between"
                        >
                            <View className="flex-1 pr-3">
                                <Text className="text-sm font-extrabold text-gray-900">
                                    Sell in Bulk / Wholesale (Optional)
                                </Text>
                                <Text className="text-xs text-gray-600 mt-0.5">
                                    Offer bulk bundles (e.g., 5, 12, 20, 40, 50 pcs)
                                </Text>
                            </View>
                            <Ionicons
                                name={formData.allowsBulk ? 'checkbox' : 'square-outline'}
                                size={24}
                                color={formData.allowsBulk ? '#D97706' : '#6B7280'}
                            />
                        </TouchableOpacity>

                        {formData.allowsBulk && (
                            <View className="pt-2 border-t border-amber-200/80 space-y-3">
                                <View>
                                    <Text className="text-xs font-bold text-gray-700 mb-1.5">
                                        Tap to add or remove preset quantities:
                                    </Text>
                                    <View className="flex-row flex-wrap gap-2">
                                        {DEFAULT_BULK_QUANTITIES.map((qty) => {
                                            const active = bulkList.some(
                                                (item) => item.quantity === qty
                                            );
                                            return (
                                                <TouchableOpacity
                                                    key={qty}
                                                    onPress={() => togglePresetQuantity(qty)}
                                                    className={`px-3 py-1.5 rounded-full border ${active
                                                        ? 'bg-amber-600 border-amber-600'
                                                        : 'bg-white border-gray-300'
                                                        }`}
                                                >
                                                    <Text
                                                        className={`text-xs font-bold ${active
                                                            ? 'text-white'
                                                            : 'text-gray-700'
                                                            }`}
                                                    >
                                                        {qty} pcs
                                                    </Text>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>
                                </View>

                                {bulkList.map((row, idx) => (
                                    <View
                                        key={idx}
                                        className="bg-white p-3 rounded-xl border border-gray-200 space-y-2"
                                    >
                                        <View className="flex-row items-center justify-between">
                                            <Text className="text-xs font-extrabold text-gray-800">
                                                Bundle #{idx + 1}
                                            </Text>
                                            <TouchableOpacity onPress={() => removeBulkRow(idx)}>
                                                <Ionicons
                                                    name="trash-outline"
                                                    size={16}
                                                    color="#EF4444"
                                                />
                                            </TouchableOpacity>
                                        </View>

                                        <View className="flex-row gap-2">
                                            <View className="flex-1">
                                                <FormInput
                                                    label="Qty (Pieces)"
                                                    placeholder="e.g., 12"
                                                    keyboardType="numeric"
                                                    value={row.quantity ? String(row.quantity) : ''}
                                                    onChangeText={(val) =>
                                                        updateBulkRow(idx, 'quantity', val)
                                                    }
                                                />
                                            </View>
                                            <View className="flex-1">
                                                <FormInput
                                                    label="Bundle Price (GHS)"
                                                    placeholder="e.g., 600"
                                                    keyboardType="numeric"
                                                    value={row.price ? String(row.price) : ''}
                                                    onChangeText={(val) =>
                                                        updateBulkRow(idx, 'price', val)
                                                    }
                                                />
                                            </View>
                                        </View>

                                        <FormInput
                                            label="Bundle Label (Optional)"
                                            placeholder="e.g., 1 Dozen, Half Bale, Full Box"
                                            value={row.label || ''}
                                            onChangeText={(val) =>
                                                updateBulkRow(idx, 'label', val)
                                            }
                                        />
                                    </View>
                                ))}

                                <TouchableOpacity
                                    onPress={addCustomBulkRow}
                                    activeOpacity={0.75}
                                    className="flex-row items-center justify-center py-2.5 rounded-xl border border-dashed border-amber-500 bg-white gap-1.5"
                                >
                                    <Ionicons
                                        name="add-circle-outline"
                                        size={18}
                                        color="#D97706"
                                    />
                                    <Text className="text-xs font-bold text-amber-700">
                                        Add Custom Bulk Quantity
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                )}

                {/* Contact Numbers */}
                <ValidatedField
                    fieldKey="phoneNumber"
                    error={fieldErrors.phoneNumber || fieldErrors.whatsappNumber}
                    onRegisterY={handleRegisterY}
                >
                    <View className="space-y-3">
                        <FormInput
                            label="Phone Number *"
                            placeholder="e.g., 0244123456"
                            keyboardType="phone-pad"
                            maxLength={10}
                            value={formData.phoneNumber}
                            onChangeText={(text) => handleInputChange('phoneNumber', text)}
                        />
                        <FormInput
                            label="WhatsApp Number (Optional)"
                            placeholder="e.g., 0244123456"
                            keyboardType="phone-pad"
                            maxLength={10}
                            value={formData.whatsappNumber}
                            onChangeText={(text) => handleInputChange('whatsappNumber', text)}
                        />
                    </View>
                </ValidatedField>

                {/* Location Fields */}
                <ValidatedField
                    fieldKey="region"
                    error={fieldErrors.region}
                    onRegisterY={handleRegisterY}
                >
                    <FormDropdown
                        label="Region *"
                        placeholder="Select Region"
                        value={formData.region}
                        onPress={() => setShowRegionModal(true)}
                    />
                </ValidatedField>

                {formData.region ? (
                    <ValidatedField
                        fieldKey="district"
                        error={fieldErrors.district}
                        onRegisterY={handleRegisterY}
                    >
                        <FormDropdown
                            label="District *"
                            placeholder="Select District"
                            value={formData.district}
                            onPress={() => setShowDistrictModal(true)}
                        />
                    </ValidatedField>
                ) : null}

                <ValidatedField
                    fieldKey="location"
                    error={fieldErrors.location}
                    onRegisterY={handleRegisterY}
                >
                    <FormInput
                        label="Town / Specific Area *"
                        placeholder="e.g., East Legon, Madina, Adum"
                        value={formData.location}
                        onChangeText={(text) => handleInputChange('location', text)}
                    />
                </ValidatedField>

                {/* Optional Config Toggles: Brand/Color, Warranty, Delivery */}
                <View className="pt-2 space-y-3">
                    <TouchableOpacity
                        onPress={() => setShowDiscountConfig(!showDiscountConfig)}
                        className="flex-row items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-200"
                    >
                        <Text className="text-sm font-semibold text-gray-800">
                            Brand & Color (Optional)
                        </Text>
                        <Ionicons
                            name={showDiscountConfig ? 'chevron-up' : 'chevron-down'}
                            size={18}
                            color="#4B5563"
                        />
                    </TouchableOpacity>
                    {showDiscountConfig && (
                        <View className="flex-row gap-3 px-1">
                            <View className="flex-1">
                                <FormInput
                                    label="Brand"
                                    placeholder="e.g., Apple, Nike"
                                    value={formData.brand}
                                    onChangeText={(text) => handleInputChange('brand', text)}
                                />
                            </View>
                            <View className="flex-1">
                                <FormInput
                                    label="Color"
                                    placeholder="e.g., Space Black"
                                    value={formData.color}
                                    onChangeText={(text) => handleInputChange('color', text)}
                                />
                            </View>
                        </View>
                    )}

                    <TouchableOpacity
                        onPress={() => setShowWarrantyConfig(!showWarrantyConfig)}
                        className="flex-row items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-200"
                    >
                        <Text className="text-sm font-semibold text-gray-800">
                            Warranty Details (Optional)
                        </Text>
                        <Ionicons
                            name={showWarrantyConfig ? 'chevron-up' : 'chevron-down'}
                            size={18}
                            color="#4B5563"
                        />
                    </TouchableOpacity>
                    {showWarrantyConfig && (
                        <View className="px-1">
                            <FormInput
                                label="Warranty Period"
                                placeholder="e.g., 6 months seller warranty"
                                value={formData.warranty}
                                onChangeText={(text) => handleInputChange('warranty', text)}
                            />
                        </View>
                    )}

                    <TouchableOpacity
                        onPress={() => setShowDeliveryConfig(!showDeliveryConfig)}
                        className="flex-row items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-200"
                    >
                        <Text className="text-sm font-semibold text-gray-800">
                            Delivery Timeline (Optional)
                        </Text>
                        <Ionicons
                            name={showDeliveryConfig ? 'chevron-up' : 'chevron-down'}
                            size={18}
                            color="#4B5563"
                        />
                    </TouchableOpacity>
                    {showDeliveryConfig && (
                        <View className="flex-row gap-3 px-1">
                            <View className="flex-1">
                                <FormInput
                                    label="From (Days)"
                                    placeholder="e.g., 1"
                                    keyboardType="numeric"
                                    value={formData.deliveryFrom}
                                    onChangeText={(text) =>
                                        handleInputChange('deliveryFrom', text)
                                    }
                                />
                            </View>
                            <View className="flex-1">
                                <FormInput
                                    label="To (Days)"
                                    placeholder="e.g., 3"
                                    keyboardType="numeric"
                                    value={formData.deliveryTo}
                                    onChangeText={(text) => handleInputChange('deliveryTo', text)}
                                />
                            </View>
                        </View>
                    )}
                </View>

                {/* Promo Boost Selector */}
                {promoSection}

                {/* Submit Button */}
                <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={isSubmitting}
                    activeOpacity={0.85}
                    className={`mt-4 py-4 rounded-2xl items-center justify-center flex-row ${isPromoBlocked
                        ? 'bg-amber-600'
                        : isSubmitting
                            ? 'bg-gray-400'
                            : 'bg-gray-900'
                        }`}
                >
                    {isSubmitting ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text className="text-white font-bold text-base">
                            {isPromoBlocked
                                ? `Pay GHS ${promoBlockedAmount} to Post`
                                : isEditing
                                    ? 'Save Changes'
                                    : 'Post Listing'}
                        </Text>
                    )}
                </TouchableOpacity>
            </View>
            <View className="mt-3 px-1">
                <Text className="text-xs text-gray-500 text-center pb-6 leading-relaxed">
                    By clicking on Post Listing, you accept the {' '}
                    <Text
                        onPress={() => router.push('/terms-and-condition' as any)}
                        className="text-green-600 font-bold underline"
                    >
                        Terms of Use
                    </Text>{' '}
                    and confirm that you will abide by the Safety Tips and declare that this posting does not include any Prohibited Item.
                </Text>
            </View>

        </ScrollView>
    );
};
