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

        const firstInvalidKey =
            PRODUCT_FIELD_ORDER.find((key) => Boolean(fieldErrors[key])) ||
            Object.keys(fieldErrors)[0];

        const targetY = fieldPositions.current[firstInvalidKey];
        if (targetY !== undefined && scrollViewRef.current) {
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

                {/* Media Picker Section */}
                <ValidatedField
                    fieldKey="images"
                    error={fieldErrors.images}
                    onRegisterY={handleRegisterY}
                >
                    <View>
                        <Text className="text-black text-sm font-semibold mb-2">
                            Product Photos ({images?.length || 0}/3)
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
                    />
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
                    <FormInput
                        label="Description *"
                        placeholder="Describe features, defects, specs, and reason for selling..."
                        value={formData.description}
                        onChangeText={(text) => handleInputChange('description', text)}
                        multiline
                        numberOfLines={4}
                        style={{ minHeight: 100, textAlignVertical: 'top' }}
                    />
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
        </ScrollView>
    );
};









// import React, { useState, useEffect } from 'react';
// import { FormValidationBanner } from './product/FormValidationBanner';
// import {
//     View,
//     Text,
//     ScrollView,
//     TouchableOpacity,
//     Image,
//     ActivityIndicator,
//     Platform,
//     Keyboard,
// } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import { FormInput } from './FormInput';
// import { FormDropdown } from './FormDropdown';
// import { ProductDetailKey } from '../constants/products';
// import { CategorySubschemaFields } from './product/CategorySubSchemaFields';

// interface ProductFormFieldsProps {
//     formData: any;
//     handleInputChange: (field: string, value: any) => void;
//     handleDetailChange: (detailField: string, value: any) => void;
//     activeDetailKey: ProductDetailKey | null;
//     images: any[];
//     pickImages: () => Promise<void>;
//     takePhoto: () => Promise<void>;
//     handleCloseModal: () => void;
//     removeImage: (index: number) => void;
//     setShowCategoryModal: (show: boolean) => void;
//     setShowSubCategoryModal: (show: boolean) => void;
//     setShowConditionModal: (show: boolean) => void;
//     setShowRegionModal: (show: boolean) => void;
//     setShowDistrictModal: (show: boolean) => void;
//     handleSubmit: () => Promise<void>;
//     isSubmitting: boolean;
//     isEditing: boolean;
//     showDeliveryConfig: boolean;
//     setShowDeliveryConfig: (val: boolean) => void;
//     showWarrantyConfig: boolean;
//     setShowWarrantyConfig: (val: boolean) => void;
//     showDiscountConfig: boolean;
//     setShowDiscountConfig: (val: boolean) => void;
//     validationErrors?: string[];
//     clearValidationErrors?: () => void;
// }

// export const ProductFormFields = ({
//     formData,
//     handleInputChange,
//     handleDetailChange,
//     activeDetailKey,
//     images,
//     pickImages,
//     takePhoto,
//     removeImage,
//     setShowCategoryModal,
//     setShowSubCategoryModal,
//     setShowConditionModal,
//     setShowRegionModal,
//     setShowDistrictModal,
//     handleSubmit,
//     isSubmitting,
//     isEditing,
//     showDeliveryConfig,
//     setShowDeliveryConfig,
//     showWarrantyConfig,
//     setShowWarrantyConfig,
//     showDiscountConfig,
//     setShowDiscountConfig,
//     handleCloseModal,
//     validationErrors = [],
//     clearValidationErrors,
// }: ProductFormFieldsProps) => {
//     const [keyboardHeight, setKeyboardHeight] = useState(0);

//     useEffect(() => {
//         const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
//         const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

//         const showSub = Keyboard.addListener(showEvent, (e) => {
//             setKeyboardHeight(e.endCoordinates.height);
//         });
//         const hideSub = Keyboard.addListener(hideEvent, () => {
//             setKeyboardHeight(0);
//         });

//         return () => {
//             showSub.remove();
//             hideSub.remove();
//         };
//     }, []);

//     return (
//         <ScrollView
//             className="flex-1 bg-white"
//             keyboardShouldPersistTaps="handled"
//             automaticallyAdjustKeyboardInsets={true}
//             showsVerticalScrollIndicator={Platform.OS === 'web'}
//             contentContainerStyle={{
//                 paddingHorizontal: 20,
//                 paddingTop: 16,
//                 paddingBottom: keyboardHeight > 0 ? keyboardHeight + 160 : 140,
//                 alignItems: 'center',
//             }}
//         >
//             <View className="w-full max-w-2xl self-center space-y-4">
//                 {/* Inline Cancel / Title Action Bar Header */}
//                 <View className="flex-row items-center justify-between pb-3 mb-2 border-b border-gray-100">
//                     <View>
//                         <Text className="text-gray-900 font-extrabold text-xl">
//                             {isEditing ? 'Modify Listing' : 'Listing Particulars'}
//                         </Text>
//                         <Text className="text-gray-400 text-xs mt-0.5 font-medium">
//                             Please provide exact marketplace specs
//                         </Text>
//                     </View>
//                     <TouchableOpacity
//                         onPress={handleCloseModal}
//                         activeOpacity={0.7}
//                         className="bg-gray-100 px-3 py-1.5 rounded-full flex-row items-center"
//                     >
//                         <Ionicons name="close-outline" size={16} color="#4B5563" />
//                         <Text className="text-gray-600 font-semibold text-xs ml-0.5">Cancel</Text>
//                     </TouchableOpacity>
//                 </View>

//                 {/* Media Picker Section */}
//                 <View className="mb-4">
//                     <Text className="text-black text-sm font-semibold mb-2">
//                         Product Photos ({images?.length || 0}/3)
//                     </Text>
//                     <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} className="flex-row">
//                         <TouchableOpacity
//                             onPress={takePhoto}
//                             className="w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-2"
//                         >
//                             <Ionicons name="camera" size={24} color="#4B5563" />
//                             <Text className="text-[10px] text-gray-500 mt-0.5 font-semibold">Take Photo</Text>
//                         </TouchableOpacity>

//                         <TouchableOpacity
//                             onPress={pickImages}
//                             className="w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-4"
//                         >
//                             <Ionicons name="images" size={24} color="#4B5563" />
//                             <Text className="text-[10px] text-gray-500 mt-0.5 font-semibold">Add Gallery</Text>
//                         </TouchableOpacity>

//                         {images &&
//                             images.map((img: any, index: number) => (
//                                 <View
//                                     key={index}
//                                     className="w-20 h-20 mr-3 relative rounded-xl overflow-hidden bg-gray-100"
//                                 >
//                                     <Image
//                                         source={{ uri: img.uri }}
//                                         style={{ width: '100%', height: '100%' }}
//                                     />
//                                     <TouchableOpacity
//                                         onPress={() => removeImage(index)}
//                                         className="absolute top-1 right-1 bg-black/60 rounded-full w-5 h-5 items-center justify-center"
//                                     >
//                                         <Ionicons name="close-circle" size={16} color="#FFF" />
//                                     </TouchableOpacity>
//                                 </View>
//                             ))}
//                     </ScrollView>
//                 </View>

//                 {/* Core Listing Fields */}
//                 <FormInput
//                     label="Title *"
//                     placeholder="e.g., iPhone 15 Pro Max 256GB"
//                     value={formData.name}
//                     onChangeText={(text) => handleInputChange('name', text)}
//                 />

//                 <FormDropdown
//                     label="Category *"
//                     placeholder="Select Category"
//                     value={formData.category}
//                     onPress={() => setShowCategoryModal(true)}
//                 />

//                 {formData.category ? (
//                     <FormDropdown
//                         label="Sub-Category *"
//                         placeholder="Select Sub-Category"
//                         value={formData.productType}
//                         onPress={() => setShowSubCategoryModal(true)}
//                     />
//                 ) : null}

//                 {/* Dynamic Category & Sub-Category Specifications */}
//                 <CategorySubschemaFields
//                     activeDetailKey={activeDetailKey}
//                     details={formData.subschemaDetails || {}}
//                     onChange={handleDetailChange}
//                 />

//                 <FormDropdown
//                     label="Condition *"
//                     placeholder="Select Condition"
//                     value={formData.condition}
//                     onPress={() => setShowConditionModal(true)}
//                 />

//                 <FormInput
//                     label="Price (GHS) *"
//                     placeholder="e.g., 1500"
//                     keyboardType="numeric"
//                     value={formData.price}
//                     onChangeText={(text) => handleInputChange('price', text)}
//                 />

//                 <FormInput
//                     label="Description *"
//                     placeholder="Describe your item in detail..."
//                     multiline
//                     numberOfLines={4}
//                     value={formData.description}
//                     onChangeText={(text) => handleInputChange('description', text)}
//                 />

//                 {/* Contact Information */}
//                 <FormInput
//                     label="Phone Number *"
//                     placeholder="e.g., 0244000000"
//                     keyboardType="phone-pad"
//                     maxLength={10}
//                     value={formData.phoneNumber}
//                     onChangeText={(text) =>
//                         handleInputChange('phoneNumber', text.replace(/\D/g, '').slice(0, 10))
//                     }
//                 />

//                 <FormInput
//                     label="WhatsApp Number (Optional)"
//                     placeholder="e.g., 0244000000"
//                     keyboardType="phone-pad"
//                     maxLength={10}
//                     value={formData.whatsappNumber}
//                     onChangeText={(text) =>
//                         handleInputChange('whatsappNumber', text.replace(/\D/g, '').slice(0, 10))
//                     }
//                 />

//                 {/* Location Fields */}
//                 <FormDropdown
//                     label="Region *"
//                     placeholder="Select Region"
//                     value={formData.region}
//                     onPress={() => setShowRegionModal(true)}
//                 />

//                 {formData.region ? (
//                     <FormDropdown
//                         label="District *"
//                         placeholder="Select District"
//                         value={formData.district}
//                         onPress={() => setShowDistrictModal(true)}
//                     />
//                 ) : null}

//                 <FormInput
//                     label="Exact Location / Town *"
//                     placeholder="e.g., East Legon, Madina, Kumasi Adum"
//                     value={formData.location}
//                     onChangeText={(text) => handleInputChange('location', text)}
//                 />

//                 {/* Optional Add-ons Section */}
//                 <View className="pt-2 space-y-3">
//                     {/* Brand & Color Toggle */}
//                     <TouchableOpacity
//                         onPress={() => setShowDiscountConfig(!showDiscountConfig)}
//                         className="flex-row items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-200"
//                     >
//                         <Text className="text-sm font-semibold text-gray-800">
//                             Brand & Color (Optional)
//                         </Text>
//                         <Ionicons
//                             name={showDiscountConfig ? 'chevron-up' : 'chevron-down'}
//                             size={18}
//                             color="#4B5563"
//                         />
//                     </TouchableOpacity>

//                     {showDiscountConfig && (
//                         <View className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
//                             <FormInput
//                                 label="Brand"
//                                 placeholder="e.g., Apple, Samsung, Toyota, Nike"
//                                 value={formData.brand}
//                                 onChangeText={(text) => handleInputChange('brand', text)}
//                             />
//                             <FormInput
//                                 label="Color"
//                                 placeholder="e.g., Black, Silver, White"
//                                 value={formData.color}
//                                 onChangeText={(text) => handleInputChange('color', text)}
//                             />
//                         </View>
//                     )}

//                     {/* Warranty Toggle */}
//                     <TouchableOpacity
//                         onPress={() => setShowWarrantyConfig(!showWarrantyConfig)}
//                         className="flex-row items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-200"
//                     >
//                         <Text className="text-sm font-semibold text-gray-800">
//                             Warranty Details (Optional)
//                         </Text>
//                         <Ionicons
//                             name={showWarrantyConfig ? 'chevron-up' : 'chevron-down'}
//                             size={18}
//                             color="#4B5563"
//                         />
//                     </TouchableOpacity>

//                     {showWarrantyConfig && (
//                         <View className="p-3.5 bg-gray-50 rounded-xl border border-gray-200">
//                             <FormInput
//                                 label="Warranty Period / Terms"
//                                 placeholder="e.g., 1 Year Manufacturer Warranty"
//                                 value={formData.warranty}
//                                 onChangeText={(text) => handleInputChange('warranty', text)}
//                             />
//                         </View>
//                     )}

//                     {/* Delivery Timeline Toggle */}
//                     <TouchableOpacity
//                         onPress={() => setShowDeliveryConfig(!showDeliveryConfig)}
//                         className="flex-row items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-200"
//                     >
//                         <Text className="text-sm font-semibold text-gray-800">
//                             Delivery Timeline (Optional)
//                         </Text>
//                         <Ionicons
//                             name={showDeliveryConfig ? 'chevron-up' : 'chevron-down'}
//                             size={18}
//                             color="#4B5563"
//                         />
//                     </TouchableOpacity>

//                     {showDeliveryConfig && (
//                         <View className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
//                             <FormInput
//                                 label="Delivery From (Date YYYY-MM-DD)"
//                                 placeholder="e.g., 2026-12-05"
//                                 value={formData.deliveryFrom}
//                                 onChangeText={(text) => handleInputChange('deliveryFrom', text)}
//                             />
//                             <FormInput
//                                 label="Delivery To (Date YYYY-MM-DD)"
//                                 placeholder="e.g., 2026-12-10"
//                                 value={formData.deliveryTo}
//                                 onChangeText={(text) => handleInputChange('deliveryTo', text)}
//                             />
//                         </View>
//                     )}
//                 </View>

//                 {/* Validation Warnings Banner */}
//                 <FormValidationBanner
//                     errors={validationErrors}
//                     onDismiss={clearValidationErrors}
//                 />
//                 {/* Submit Button */}
//                 <TouchableOpacity
//                     onPress={handleSubmit}
//                     disabled={isSubmitting}
//                     activeOpacity={0.85}
//                     className={`mt-6 py-4 rounded-xl items-center justify-center ${isSubmitting ? 'bg-gray-400' : 'bg-gray-900'
//                         }`}
//                 >
//                     {isSubmitting ? (
//                         <ActivityIndicator color="#FFFFFF" />
//                     ) : (
//                         <Text className="text-white font-bold text-base">
//                             {isEditing ? 'Save Changes' : 'Publish Listing'}
//                         </Text>
//                     )}
//                 </TouchableOpacity>
//             </View>
//         </ScrollView>
//     );
// };







// import React, { useState, useEffect } from 'react';
// import {
//     View,
//     Text,
//     ScrollView,
//     TouchableOpacity,
//     Image,
//     ActivityIndicator,
//     TextInput,
//     Platform,
//     Switch,
//     Keyboard,
// } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import { FormInput } from './FormInput';
// import { FormDropdown } from './FormDropdown';
// import { CarDetails, FuelType,TransmissionType } from '../types';

// interface ProductFormFieldsProps {
//     formData: any;
//     handleInputChange: (field: string, value: any) => void;
//     images: any[];
//     pickImages: () => Promise<void>;
//     takePhoto: () => Promise<void>;
//     handleCloseModal: () => void;
//     removeImage: (index: number) => void;
//     setShowCategoryModal: (show: boolean) => void;
//     setShowSubCategoryModal: (show: boolean) => void;
//     setShowConditionModal: (show: boolean) => void;
//     setShowRegionModal: (show: boolean) => void;
//     setShowDistrictModal: (show: boolean) => void;
//     handleSubmit: () => Promise<void>;
//     isSubmitting: boolean;
//     isEditing: boolean;
//     showDeliveryConfig: boolean;
//     setShowDeliveryConfig: (val: boolean) => void;
//     showWarrantyConfig: boolean;
//     setShowWarrantyConfig: (val: boolean) => void;
//     showDiscountConfig: boolean;
//     setShowDiscountConfig: (val: boolean) => void;
// }

// const FUEL_TYPE_OPTIONS: FuelType[] = ['Petrol', 'Diesel', 'Electric (EV)', 'Hybrid'];

// const COMMON_CAR_FEATURES = [
//     'Air Conditioning',
//     'Reverse Camera',
//     'Sunroof',
//     'Leather Seats',
//     'Push Start',
//     'Bluetooth / CarPlay',
//     'Alloy Wheels',
//     '4WD / AWD',
//     'Navigation System',
//     'Parking Sensors',
// ];

// const isVehicleCategory = (category?: string, productType?: string) => {
//     const combined = `${category || ''} ${productType || ''}`.toLowerCase();
//     return (
//         combined.includes('vehicle') ||
//         combined.includes('car') ||
//         combined.includes('auto') ||
//         combined.includes('motor')
//     );
// };

// export const ProductFormFields = ({
//     formData,
//     handleInputChange,
//     images,
//     pickImages,
//     takePhoto,
//     removeImage,
//     setShowCategoryModal,
//     setShowSubCategoryModal,
//     setShowConditionModal,
//     setShowRegionModal,
//     setShowDistrictModal,
//     handleSubmit,
//     isSubmitting,
//     isEditing,
//     showDeliveryConfig,
//     setShowDeliveryConfig,
//     showWarrantyConfig,
//     setShowWarrantyConfig,
//     showDiscountConfig,
//     setShowDiscountConfig,
//     handleCloseModal,
// }: ProductFormFieldsProps) => {
//     const [customFeature, setCustomFeature] = useState('');
//     const [keyboardHeight, setKeyboardHeight] = useState(0);

//     useEffect(() => {
//         const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
//         const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

//         const showSub = Keyboard.addListener(showEvent, (e) => {
//             setKeyboardHeight(e.endCoordinates.height);
//         });
//         const hideSub = Keyboard.addListener(hideEvent, () => {
//             setKeyboardHeight(0);
//         });

//         return () => {
//             showSub.remove();
//             hideSub.remove();
//         };
//     }, []);

//     const isCarListing = isVehicleCategory(formData.category, formData.productType);
//     const carDetails: CarDetails = formData.carDetails || {
//         model: '',
//         yearOfManufacture: undefined,
//         fuelType: undefined,
//         engineSize: '',
//         isRegistered: undefined,
//         exchangePossible: false,
//         keyFeatures: [],
//     };

//     const updateCarField = <K extends keyof CarDetails>(field: K, value: CarDetails[K]) => {
//         handleInputChange('carDetails', {
//             ...carDetails,
//             [field]: value,
//         });
//     };

//     const toggleCarFeature = (feature: string) => {
//         const current = carDetails.keyFeatures || [];
//         const exists = current.includes(feature);
//         const next = exists
//             ? current.filter((f) => f !== feature)
//             : [...current, feature];
//         updateCarField('keyFeatures', next);
//     };

//     const handleAddCustomFeature = () => {
//         const trimmed = customFeature.trim();
//         if (!trimmed) return;
//         const current = carDetails.keyFeatures || [];
//         if (!current.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
//             updateCarField('keyFeatures', [...current, trimmed]);
//         }
//         setCustomFeature('');
//     };

//     return (
//         <ScrollView
//             className="flex-1 bg-white"
//             keyboardShouldPersistTaps="handled"
//             automaticallyAdjustKeyboardInsets={true}
//             showsVerticalScrollIndicator={Platform.OS === 'web'}
//             contentContainerStyle={{
//                 paddingHorizontal: 20,
//                 paddingTop: 16,
//                 paddingBottom: keyboardHeight > 0 ? keyboardHeight + 160 : 140,
//                 alignItems: 'center',
//             }}
//         >
//             <View className="w-full max-w-2xl self-center space-y-4">
//                 {/* Inline Cancel / Title Action Bar Header */}
//                 <View className="flex-row items-center justify-between pb-3 mb-2 border-b border-gray-100">
//                     <View>
//                         <Text className="text-gray-900 font-extrabold text-xl">
//                             {isEditing ? 'Modify Listing' : 'Listing Particulars'}
//                         </Text>
//                         <Text className="text-gray-400 text-xs mt-0.5 font-medium">
//                             Please provide exact marketplace specs
//                         </Text>
//                     </View>
//                     <TouchableOpacity
//                         onPress={handleCloseModal}
//                         activeOpacity={0.7}
//                         className="bg-gray-100 px-3 py-1.5 rounded-full flex-row items-center"
//                     >
//                         <Ionicons name="close-outline" size={16} color="#4B5563" />
//                         <Text className="text-gray-600 font-semibold text-xs ml-0.5">Cancel</Text>
//                     </TouchableOpacity>
//                 </View>

//                 {/* Media Picker Section */}
//                 <View className="mb-4">
//                     <Text className="text-black text-sm font-semibold mb-2">
//                         Product Photos ({images?.length || 0}/3)
//                     </Text>
//                     <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} className="flex-row">
//                         <TouchableOpacity
//                             onPress={takePhoto}
//                             className="w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-2"
//                         >
//                             <Ionicons name="camera" size={24} color="#4B5563" />
//                             <Text className="text-[10px] text-gray-500 mt-0.5 font-semibold">Take Photo</Text>
//                         </TouchableOpacity>

//                         <TouchableOpacity
//                             onPress={pickImages}
//                             className="w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-4"
//                         >
//                             <Ionicons name="images" size={24} color="#4B5563" />
//                             <Text className="text-[10px] text-gray-500 mt-0.5 font-semibold">Add Gallery</Text>
//                         </TouchableOpacity>

//                         {images &&
//                             images.map((img: any, index: number) => (
//                                 <View key={index} className="w-20 h-20 mr-3 relative rounded-xl overflow-hidden bg-gray-100">
//                                     <Image source={{ uri: img.uri }} style={{ width: '100%', height: '100%' }} />
//                                     <TouchableOpacity
//                                         onPress={() => removeImage(index)}
//                                         className="absolute top-1 right-1 bg-black/60 rounded-full w-5 h-5 items-center justify-center"
//                                     >
//                                         <Ionicons name="close-circle" size={16} color="#FFF" />
//                                     </TouchableOpacity>
//                                 </View>
//                             ))}
//                     </ScrollView>
//                 </View>

//                 {/* Form Inputs */}
//                 <FormInput
//                     label="Product Name"
//                     required
//                     placeholder="Enter item name..."
//                     value={formData.name}
//                     onChangeText={(text) => handleInputChange('name', text)}
//                 />

//                 <FormInput
//                     label="Price (GHS)"
//                     required
//                     placeholder="0.00"
//                     keyboardType="numeric"
//                     value={formData.price}
//                     onChangeText={(text) => handleInputChange('price', text)}
//                 />

//                 <FormInput
//                     label="Phone Number"
//                     required
//                     placeholder="e.g. 0244000000"
//                     keyboardType="phone-pad"
//                     maxLength={10}
//                     value={formData.phoneNumber}
//                     onChangeText={(text) => handleInputChange('phoneNumber', text)}
//                 />

//                 <FormInput
//                     label="WhatsApp Number (Optional)"
//                     placeholder="e.g. 0244000000"
//                     keyboardType="phone-pad"
//                     maxLength={10}
//                     value={formData.whatsappNumber || ''}
//                     onChangeText={(text) => handleInputChange('whatsappNumber', text)}
//                 />

//                                 <FormDropdown
//                     label="Category"
//                     required
//                     placeholder="Select a Category"
//                     value={formData.category}
//                     onPress={() => {
//                         Keyboard.dismiss();
//                         setShowCategoryModal(true);
//                     }}
//                 />

//                 <FormDropdown
//                     label="Product Type / Subcategory"
//                     required
//                     placeholder={formData.category ? 'Select Subcategory' : 'Please select a Category first'}
//                     value={formData.productType}
//                     onPress={() => {
//                         Keyboard.dismiss();
//                         setShowSubCategoryModal(true);
//                     }}
//                 />

//                 {/* Conditional Car Specifications Section */}
//                 {isCarListing && (
//                     <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 my-2 space-y-4">
//                         <View className="flex-row items-center">
//                             <Ionicons name="car-sport-outline" size={20} color="#2563eb" />
//                             <View className="ml-2">
//                                 <Text className="text-sm font-bold text-gray-900">
//                                     Vehicle Specifications
//                                 </Text>
//                                 <Text className="text-[11px] text-gray-500">
//                                     Help buyers filter and verify key vehicle details
//                                 </Text>
//                             </View>
//                         </View>

//                         <FormInput
//                             label="Car Model"
//                             placeholder="e.g. Camry, Civic, Corolla, C300"
//                             value={carDetails.model || ''}
//                             onChangeText={(text) => updateCarField('model', text)}
//                         />

//                         <View className="flex-row space-x-3">
//                             <View className="flex-1">
//                                 <FormInput
//                                     label="Year of Manufacture"
//                                     placeholder="e.g. 2019"
//                                     keyboardType="numeric"
//                                     maxLength={4}
//                                     value={
//                                         carDetails.yearOfManufacture
//                                             ? String(carDetails.yearOfManufacture)
//                                             : ''
//                                     }
//                                     onChangeText={(text) => {
//                                         const cleaned = text.replace(/[^0-9]/g, '');
//                                         updateCarField(
//                                             'yearOfManufacture',
//                                             cleaned ? Number(cleaned) : undefined
//                                         );
//                                     }}
//                                 />
//                             </View>
//                             <View className="flex-1">
//                                 <FormInput
//                                     label="Engine Size"
//                                     placeholder="e.g. 2.0L, 1.8L, 75 kWh"
//                                     value={carDetails.engineSize || ''}
//                                     onChangeText={(text) => updateCarField('engineSize', text)}
//                                 />
//                             </View>

//                         </View>
//                             {/* Transmission Selector */}
//                         <View>
//                             <Text className="text-black text-xs font-semibold mb-2">
//                                 Transmission
//                             </Text>
//                             <View className="flex-row space-x-2">
//                                 {(['Automatic', 'Manual'] as TransmissionType[]).map((gear) => {
//                                     const active = carDetails.transmission === gear;
//                                     return (
//                                         <TouchableOpacity
//                                             key={gear}
//                                             onPress={() =>
//                                                 updateCarField(
//                                                     'transmission',
//                                                     active ? undefined : gear
//                                                 )
//                                             }
//                                             className={`flex-1 py-2.5 rounded-xl items-center justify-center border ${
//                                                 active
//                                                     ? 'bg-blue-50 border-blue-600'
//                                                     : 'bg-white border-gray-200'
//                                             }`}
//                                         >
//                                             <Text
//                                                 className={`text-xs font-semibold ${
//                                                     active ? 'text-blue-700' : 'text-gray-700'
//                                                 }`}
//                                             >
//                                                 {gear}
//                                             </Text>
//                                         </TouchableOpacity>
//                                     );
//                                 })}
//                             </View>
//                         </View>

//                         {/* Mileage (km) Input */}
//                         <FormInput
//                             label="Mileage (km)"
//                             placeholder="e.g. 65000"
//                             keyboardType="numeric"
//                             value={carDetails.mileage !== undefined ? String(carDetails.mileage) : ''}
//                             onChangeText={(text) => {
//                                 const cleaned = text.replace(/[^0-9]/g, '');
//                                 updateCarField('mileage', cleaned ? Number(cleaned) : undefined);
//                             }}
//                         />

//                         {/* Fuel Type Selector */}
//                         <View>
//                             <Text className="text-black text-xs font-semibold mb-2">
//                                 Fuel / Power Type
//                             </Text>
//                             <View className="flex-row flex-wrap gap-2">
//                                 {FUEL_TYPE_OPTIONS.map((fuel) => {
//                                     const active = carDetails.fuelType === fuel;
//                                     return (
//                                         <TouchableOpacity
//                                             key={fuel}
//                                             onPress={() =>
//                                                 updateCarField(
//                                                     'fuelType',
//                                                     active ? undefined : fuel
//                                                 )
//                                             }
//                                             className={`px-3.5 py-2 rounded-xl border ${
//                                                 active
//                                                     ? 'bg-blue-50 border-blue-600'
//                                                     : 'bg-white border-gray-200'
//                                             }`}
//                                         >
//                                             <Text
//                                                 className={`text-xs font-semibold ${
//                                                     active ? 'text-blue-700' : 'text-gray-700'
//                                                 }`}
//                                             >
//                                                 {fuel}
//                                             </Text>
//                                         </TouchableOpacity>
//                                     );
//                                 })}
//                             </View>
//                         </View>

//                         {/* Registered Car Selector */}
//                         <View>
//                             <Text className="text-black text-xs font-semibold mb-2">
//                                 Registered Car?
//                             </Text>
//                             <View className="flex-row space-x-2">
//                                 {[
//                                     { label: 'Yes (Registered)', value: true },
//                                     { label: 'No (Unregistered / Home-used)', value: false },
//                                 ].map((opt) => {
//                                     const active = carDetails.isRegistered === opt.value;
//                                     return (
//                                         <TouchableOpacity
//                                             key={opt.label}
//                                             onPress={() =>
//                                                 updateCarField(
//                                                     'isRegistered',
//                                                     active ? undefined : opt.value
//                                                 )
//                                             }
//                                             className={`flex-1 py-2.5 px-2 rounded-xl items-center justify-center border ${
//                                                 active
//                                                     ? 'bg-blue-50 border-blue-600'
//                                                     : 'bg-white border-gray-200'
//                                             }`}
//                                         >
//                                             <Text
//                                                 className={`text-xs font-semibold text-center ${
//                                                     active ? 'text-blue-700' : 'text-gray-700'
//                                                 }`}
//                                             >
//                                                 {opt.label}
//                                             </Text>
//                                         </TouchableOpacity>
//                                     );
//                                 })}
//                             </View>
//                         </View>

//                         {/* Exchange Possible Switch */}
//                         <View className="flex-row items-center justify-between bg-white border border-gray-200 rounded-xl px-3.5 py-2.5">
//                             <View className="flex-1 pr-3">
//                                 <Text className="text-xs font-semibold text-gray-900">
//                                     Exchange Possible
//                                 </Text>
//                                 <Text className="text-[11px] text-gray-500">
//                                     Open to swapping with another vehicle + top-up
//                                 </Text>
//                             </View>
//                             <Switch
//                                 value={Boolean(carDetails.exchangePossible)}
//                                 onValueChange={(val) => updateCarField('exchangePossible', val)}
//                                 trackColor={{ false: '#D1D5DB', true: '#93C5FD' }}
//                                 thumbColor={carDetails.exchangePossible ? '#2563EB' : '#F3F4F6'}
//                             />
//                         </View>

//                                                {/* Key Features Chips + Custom Feature Input */}
//                         <View>
//                             <Text className="text-black text-xs font-semibold mb-2">
//                                 Key Features
//                             </Text>
//                             <View className="flex-row flex-wrap gap-2 mb-2.5">
//                                 {Array.from(
//                                     new Set([
//                                         ...COMMON_CAR_FEATURES,
//                                         ...(carDetails.keyFeatures || []),
//                                     ])
//                                 ).map((feature) => {
//                                     const selected = (carDetails.keyFeatures || []).includes(
//                                         feature
//                                     );
//                                     return (
//                                         <TouchableOpacity
//                                             key={feature}
//                                             onPress={() => toggleCarFeature(feature)}
//                                             className={`flex-row items-center px-3 py-1.5 rounded-full border ${
//                                                 selected
//                                                     ? 'bg-blue-50 border-blue-600'
//                                                     : 'bg-white border-gray-200'
//                                             }`}
//                                         >
//                                             <Ionicons
//                                                 name={
//                                                     selected
//                                                         ? 'checkmark-circle'
//                                                         : 'add-circle-outline'
//                                                 }
//                                                 size={14}
//                                                 color={selected ? '#2563EB' : '#6B7280'}
//                                             />
//                                             <Text
//                                                 className={`text-xs font-medium ml-1 ${
//                                                     selected
//                                                         ? 'text-blue-700 font-semibold'
//                                                         : 'text-gray-700'
//                                                 }`}
//                                             >
//                                                 {feature}
//                                             </Text>
//                                         </TouchableOpacity>
//                                     );
//                                 })}
//                             </View>

//                             <View className="flex-row items-center gap-2">
//                                 <TextInput
//                                     value={customFeature}
//                                     onChangeText={setCustomFeature}
//                                     placeholder="Add another feature (e.g. Panoramic Roof)..."
//                                     placeholderTextColor="#9CA3AF"
//                                     onSubmitEditing={handleAddCustomFeature}
//                                     className="flex-1 bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900"
//                                 />
//                                 <TouchableOpacity
//                                     onPress={handleAddCustomFeature}
//                                     className="bg-gray-900 px-3.5 py-2.5 rounded-xl"
//                                 >
//                                     <Text className="text-xs font-bold text-white">Add</Text>
//                                 </TouchableOpacity>
//                             </View>
//                         </View>
//                     </View>
//                 )}

//                 <FormDropdown
//                     label="Condition"
//                     required
//                     placeholder="Select Condition Status"
//                     value={formData.condition}
//                     onPress={() => {
//                         Keyboard.dismiss();
//                         setShowConditionModal(true);
//                     }}
//                 />

//                 <FormDropdown
//                     label="Region"
//                     required
//                     placeholder="Select Region"
//                     value={formData.region}
//                     onPress={() => {
//                         Keyboard.dismiss();
//                         setShowRegionModal(true);
//                     }}
//                 />

//                 <FormDropdown
//                     label="District"
//                     required
//                     placeholder={formData.region ? 'Select District' : 'Please select a Region first'}
//                     value={formData.district}
//                     onPress={() => {
//                         Keyboard.dismiss();
//                         setShowDistrictModal(true);
//                     }}
//                 />

//                 <FormInput
//                     label="Specific Address / Landmark"
//                     required
//                     placeholder="e.g. Near Total Station, Accra"
//                     value={formData.location}
//                     onChangeText={(text) => handleInputChange('location', text)}
//                 />

//                 <FormInput
//                     label="Description"
//                     placeholder="Provide full description details about the listing..."
//                     multiline
//                     value={formData.description}
//                     onChangeText={(text) => handleInputChange('description', text)}
//                 />

//                 {/* Additional Optional Feature Toggles */}
//                 <TouchableOpacity
//                     onPress={() => setShowWarrantyConfig(!showWarrantyConfig)}
//                     className="flex-row items-center justify-between p-3.5 bg-gray-50 border border-gray-100 rounded-xl mt-2"
//                 >
//                     <Text className="text-gray-700 font-bold text-sm">Add Product Warranty</Text>
//                     <Ionicons
//                         name={showWarrantyConfig ? 'checkbox' : 'square-outline'}
//                         size={22}
//                         color={showWarrantyConfig ? '#2563eb' : '#9CA3AF'}
//                     />
//                 </TouchableOpacity>

//                 {showWarrantyConfig && (
//                     <FormInput
//                         label="Warranty Period"
//                         placeholder="e.g. 6 Months, 1 Year"
//                         value={formData.warranty}
//                         onChangeText={(text) => handleInputChange('warranty', text)}
//                     />
//                 )}

//                 <TouchableOpacity
//                     onPress={() => setShowDiscountConfig(!showDiscountConfig)}
//                     activeOpacity={0.7}
//                     className="flex-row items-center justify-between p-3.5 bg-gray-50 border border-gray-100 rounded-xl"
//                 >
//                     <View className="flex-row items-center space-x-2">
//                         <Ionicons name="pricetag-outline" size={20} color="#4B5563" />
//                         <Text className="text-gray-700 font-bold ml-2 text-sm">Specify Brand & Color</Text>
//                     </View>
//                     <Ionicons
//                         name={showDiscountConfig ? 'checkbox' : 'square-outline'}
//                         size={22}
//                         color={showDiscountConfig ? '#2563eb' : '#9CA3AF'}
//                     />
//                 </TouchableOpacity>

//                 {showDiscountConfig && (
//                     <View style={{ gap: 12 }}>
//                         <FormInput
//                             label="Brand"
//                             placeholder="e.g. Apple, Samsung, Nike"
//                             value={formData.brand}
//                             onChangeText={(text) => handleInputChange('brand', text)}
//                         />
//                         <FormInput
//                             label="Color"
//                             placeholder="e.g. Black, Silver, Blue"
//                             value={formData.color}
//                             onChangeText={(text) => handleInputChange('color', text)}
//                         />
//                     </View>
//                 )}

//                 {/* Delivery Logistical Configuration Toggle */}
//                 <TouchableOpacity
//                     onPress={() => setShowDeliveryConfig(!showDeliveryConfig)}
//                     activeOpacity={0.7}
//                     className="flex-row items-center justify-between p-3.5 bg-gray-50 border border-gray-100 rounded-xl"
//                 >
//                     <View className="flex-row items-center space-x-2">
//                         <Ionicons name="bus-outline" size={20} color="#4B5563" />
//                         <Text className="text-gray-700 font-bold ml-2 text-sm">Estimated Delivery Framework</Text>
//                     </View>
//                     <Ionicons
//                         name={showDeliveryConfig ? 'checkbox' : 'square-outline'}
//                         size={22}
//                         color={showDeliveryConfig ? '#2563eb' : '#9CA3AF'}
//                     />
//                 </TouchableOpacity>
//                 {showDeliveryConfig && (
//                     <View className="flex-row space-x-3 w-full">
//                         <View className="flex-1">
//                             <FormInput
//                                 label="Est. From (Days)"
//                                 placeholder="e.g. 1"
//                                 keyboardType="numeric"
//                                 value={formData.deliveryFrom}
//                                 onChangeText={(text) => handleInputChange('deliveryFrom', text)}
//                             />
//                         </View>
//                         <View className="flex-1">
//                             <FormInput
//                                 label="Est. To (Days)"
//                                 placeholder="e.g. 3"
//                                 keyboardType="numeric"
//                                 value={formData.deliveryTo}
//                                 onChangeText={(text) => handleInputChange('deliveryTo', text)}
//                             />
//                         </View>
//                     </View>
//                 )}

//                 {/* Primary Multi-image Operational Publishing Action Button */}
//                 <TouchableOpacity
//                     onPress={handleSubmit}
//                     disabled={isSubmitting}
//                     activeOpacity={0.8}
//                     className={`w-full py-4 rounded-xl items-center flex-row justify-center mt-6 mb-12 ${
//                         isSubmitting ? 'bg-blue-400' : 'bg-blue-600'
//                     }`}
//                 >
//                     {isSubmitting ? (
//                         <ActivityIndicator size="small" color="#FFFFFF" />
//                     ) : (
//                         <Text className="text-white font-bold text-base">
//                             {isEditing ? 'Save Changes' : 'Publish Listing'}
//                         </Text>
//                     )}
//                 </TouchableOpacity>
//             </View>
//         </ScrollView>
//     );
// };
