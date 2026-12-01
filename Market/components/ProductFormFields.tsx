import React, { useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    TextInput,
    Platform,
    Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormInput } from './FormInput';
import { FormDropdown } from './FormDropdown';
import { CarDetails, FuelType } from '../types';

interface ProductFormFieldsProps {
    formData: any;
    handleInputChange: (field: string, value: any) => void;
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
    handleSubmit: () => Promise<void>;
    isSubmitting: boolean;
    isEditing: boolean;
    showDeliveryConfig: boolean;
    setShowDeliveryConfig: (val: boolean) => void;
    showWarrantyConfig: boolean;
    setShowWarrantyConfig: (val: boolean) => void;
    showDiscountConfig: boolean;
    setShowDiscountConfig: (val: boolean) => void;
}

const FUEL_TYPE_OPTIONS: FuelType[] = ['Petrol', 'Diesel', 'Electric (EV)', 'Hybrid'];

const COMMON_CAR_FEATURES = [
    'Air Conditioning',
    'Reverse Camera',
    'Sunroof',
    'Leather Seats',
    'Push Start',
    'Bluetooth / CarPlay',
    'Alloy Wheels',
    '4WD / AWD',
    'Navigation System',
    'Parking Sensors',
];

const isVehicleCategory = (category?: string, productType?: string) => {
    const combined = `${category || ''} ${productType || ''}`.toLowerCase();
    return (
        combined.includes('vehicle') ||
        combined.includes('car') ||
        combined.includes('auto') ||
        combined.includes('motor')
    );
};

export const ProductFormFields = ({
    formData,
    handleInputChange,
    images,
    pickImages,
    takePhoto,
    removeImage,
    setShowCategoryModal,
    setShowSubCategoryModal,
    setShowConditionModal,
    setShowRegionModal,
    setShowDistrictModal,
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
}: ProductFormFieldsProps) => {
    const [customFeature, setCustomFeature] = useState('');

    const isCarListing = isVehicleCategory(formData.category, formData.productType);
    const carDetails: CarDetails = formData.carDetails || {
        model: '',
        yearOfManufacture: undefined,
        fuelType: undefined,
        engineSize: '',
        isRegistered: undefined,
        exchangePossible: false,
        keyFeatures: [],
    };

    const updateCarField = <K extends keyof CarDetails>(field: K, value: CarDetails[K]) => {
        handleInputChange('carDetails', {
            ...carDetails,
            [field]: value,
        });
    };

    const toggleCarFeature = (feature: string) => {
        const current = carDetails.keyFeatures || [];
        const exists = current.includes(feature);
        const next = exists
            ? current.filter((f) => f !== feature)
            : [...current, feature];
        updateCarField('keyFeatures', next);
    };

    const handleAddCustomFeature = () => {
        const trimmed = customFeature.trim();
        if (!trimmed) return;
        const current = carDetails.keyFeatures || [];
        if (!current.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
            updateCarField('keyFeatures', [...current, trimmed]);
        }
        setCustomFeature('');
    };

    return (
        <ScrollView
            className={`flex-1 px-5 py-4 bg-white ${
                showDeliveryConfig || showDiscountConfig || showWarrantyConfig
                    ? 'mb-28'
                    : 'mb-20'
            }`}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={Platform.OS === 'web'}
            contentContainerClassName="px-5 py-4 items-center"
        >
            <View className="w-full max-w-2xl self-center space-y-4 pb-28">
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
                <View className="mb-4">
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

                {/* Core Form Inputs */}
                <FormInput
                    label="Product Name"
                    required
                    placeholder="Enter item name..."
                    value={formData.name}
                    onChangeText={(text) => handleInputChange('name', text)}
                />

                <FormInput
                    label="Price (GHS)"
                    required
                    placeholder="0.00"
                    keyboardType="numeric"
                    value={formData.price}
                    onChangeText={(text) => handleInputChange('price', text)}
                />

                <FormInput
                    label="Phone Number"
                    required
                    placeholder="e.g. 0244000000"
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={formData.phoneNumber}
                    onChangeText={(text) => handleInputChange('phoneNumber', text)}
                />

                <FormInput
                    label="WhatsApp Number (Optional)"
                    placeholder="e.g. 0244000000"
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={formData.whatsappNumber || ''}
                    onChangeText={(text) => handleInputChange('whatsappNumber', text)}
                />

                <FormDropdown
                    label="Category"
                    required
                    placeholder="Select a Category"
                    value={formData.category}
                    onPress={() => setShowCategoryModal(true)}
                />
                <FormDropdown
                    label="Product Type / Subcategory"
                    required
                    placeholder={
                        formData.category
                            ? 'Select Subcategory'
                            : 'Please select a Category first'
                    }
                    value={formData.productType}
                    onPress={() => {
                        setShowSubCategoryModal(true);
                    }}
                />

                {/* Conditional Car Specifications Section */}
                {isCarListing && (
                    <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 my-2 space-y-4">
                        <View className="flex-row items-center">
                            <Ionicons name="car-sport-outline" size={20} color="#16a34a" />
                            <View className="ml-2">
                                <Text className="text-sm font-bold text-gray-900">
                                    Vehicle Specifications
                                </Text>
                                <Text className="text-[11px] text-gray-500">
                                    Help buyers filter and verify key vehicle details
                                </Text>
                            </View>
                        </View>

                        <FormInput
                            label="Car Model"
                            placeholder="e.g. Camry, Civic, Corolla, C300"
                            value={carDetails.model || ''}
                            onChangeText={(text) => updateCarField('model', text)}
                        />

                        <View className="flex-row space-x-3">
                            <View className="flex-1">
                                <FormInput
                                    label="Year of Manufacture"
                                    placeholder="e.g. 2019"
                                    keyboardType="numeric"
                                    maxLength={4}
                                    value={
                                        carDetails.yearOfManufacture
                                            ? String(carDetails.yearOfManufacture)
                                            : ''
                                    }
                                    onChangeText={(text) => {
                                        const cleaned = text.replace(/[^0-9]/g, '');
                                        updateCarField(
                                            'yearOfManufacture',
                                            cleaned ? Number(cleaned) : undefined
                                        );
                                    }}
                                />
                            </View>
                            <View className="flex-1">
                                <FormInput
                                    label="Engine Size"
                                    placeholder="e.g. 2.0L, 1.8L, 75 kWh"
                                    value={carDetails.engineSize || ''}
                                    onChangeText={(text) => updateCarField('engineSize', text)}
                                />
                            </View>
                        </View>

                        {/* Fuel Type Selector */}
                        <View>
                            <Text className="text-black text-xs font-semibold mb-2">
                                Fuel / Power Type
                            </Text>
                            <View className="flex-row flex-wrap gap-2">
                                {FUEL_TYPE_OPTIONS.map((fuel) => {
                                    const active = carDetails.fuelType === fuel;
                                    return (
                                        <TouchableOpacity
                                            key={fuel}
                                            onPress={() =>
                                                updateCarField(
                                                    'fuelType',
                                                    active ? undefined : fuel
                                                )
                                            }
                                            className={`px-3.5 py-2 rounded-xl border ${
                                                active
                                                    ? 'bg-green-50 border-green-600'
                                                    : 'bg-white border-gray-200'
                                            }`}
                                        >
                                            <Text
                                                className={`text-xs font-semibold ${
                                                    active ? 'text-green-700' : 'text-gray-700'
                                                }`}
                                            >
                                                {fuel}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </View>

                        {/* Registered Car Selector */}
                        <View>
                            <Text className="text-black text-xs font-semibold mb-2">
                                Registered Car?
                            </Text>
                            <View className="flex-row space-x-2">
                                {[
                                    { label: 'Yes (Registered)', value: true },
                                    { label: 'No (Unregistered / Home-used)', value: false },
                                ].map((opt) => {
                                    const active = carDetails.isRegistered === opt.value;
                                    return (
                                        <TouchableOpacity
                                            key={opt.label}
                                            onPress={() =>
                                                updateCarField(
                                                    'isRegistered',
                                                    active ? undefined : opt.value
                                                )
                                            }
                                            className={`flex-1 py-2.5 px-2 rounded-xl items-center justify-center border ${
                                                active
                                                    ? 'bg-green-50 border-green-600'
                                                    : 'bg-white border-gray-200'
                                            }`}
                                        >
                                            <Text
                                                className={`text-xs font-semibold text-center ${
                                                    active ? 'text-green-700' : 'text-gray-700'
                                                }`}
                                            >
                                                {opt.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </View>

                        {/* Exchange Possible Switch */}
                        <View className="flex-row items-center justify-between bg-white border border-gray-200 rounded-xl px-3.5 py-2.5">
                            <View className="flex-1 pr-3">
                                <Text className="text-xs font-semibold text-gray-900">
                                    Exchange Possible
                                </Text>
                                <Text className="text-[11px] text-gray-500">
                                    Open to swapping with another vehicle + top-up
                                </Text>
                            </View>
                            <Switch
                                value={Boolean(carDetails.exchangePossible)}
                                onValueChange={(val) => updateCarField('exchangePossible', val)}
                                trackColor={{ false: '#D1D5DB', true: '#86EFAC' }}
                                thumbColor={carDetails.exchangePossible ? '#16A34A' : '#F3F4F6'}
                            />
                        </View>

                        {/* Key Features Chips + Custom Feature Input */}
                        <View>
                            <Text className="text-black text-xs font-semibold mb-2">
                                Key Features
                            </Text>
                            <View className="flex-row flex-wrap gap-2 mb-2.5">
                                {Array.from(
                                    new Set([
                                        ...COMMON_CAR_FEATURES,
                                        ...(carDetails.keyFeatures || []),
                                    ])
                                ).map((feature) => {
                                    const selected = (carDetails.keyFeatures || []).includes(
                                        feature
                                    );
                                                                      return (
                                        <TouchableOpacity
                                            key={feature}
                                            onPress={() => toggleCarFeature(feature)}
                                            className={`flex-row items-center px-3 py-1.5 rounded-full border ${
                                                selected
                                                    ? 'bg-green-50 border-green-600'
                                                    : 'bg-white border-gray-200'
                                            }`}
                                        >
                                            <Ionicons
                                                name={
                                                    selected
                                                        ? 'checkmark-circle'
                                                        : 'add-circle-outline'
                                                }
                                                size={14}
                                                color={selected ? '#16A34A' : '#6B7280'}
                                            />
                                            <Text
                                                className={`text-xs font-medium ml-1 ${
                                                    selected
                                                        ? 'text-green-700 font-semibold'
                                                        : 'text-gray-700'
                                                }`}
                                            >
                                                {feature}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            {/* Add Custom Feature Row */}
                            <View className="flex-row items-center gap-2">
                                <TextInput
                                    value={customFeature}
                                    onChangeText={setCustomFeature}
                                    placeholder="Add another feature (e.g. Panoramic Roof)..."
                                    placeholderTextColor="#9CA3AF"
                                    onSubmitEditing={handleAddCustomFeature}
                                    className="flex-1 bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900"
                                />
                                <TouchableOpacity
                                    onPress={handleAddCustomFeature}
                                    className="bg-gray-900 px-3.5 py-2.5 rounded-xl"
                                >
                                    <Text className="text-xs font-bold text-white">Add</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}

                <FormDropdown
                    label="Condition"
                    required
                    placeholder="Select Condition Status"
                    value={formData.condition}
                    onPress={() => setShowConditionModal(true)}
                />

                <FormDropdown
                    label="Region"
                    required
                    placeholder="Select Region"
                    value={formData.region}
                    onPress={() => setShowRegionModal(true)}
                />

                              <FormDropdown
                    label="District"
                    required
                    placeholder={formData.region ? 'Select District' : 'Please select a Region first'}
                    value={formData.district}
                    onPress={() => {
                        setShowDistrictModal(true);
                    }}
                />

                <FormInput
                    label="Specific Location / Landmark"
                    required
                    placeholder="e.g. East Legon, Near Anc Mall"
                    value={formData.location}
                    onChangeText={(text) => handleInputChange('location', text)}
                />

                <View>
                    <Text className="text-black text-sm font-semibold mb-1.5">
                        Description <Text className="text-red-500">*</Text>
                    </Text>
                    <TextInput
                        value={formData.description}
                        onChangeText={(text) => handleInputChange('description', text)}
                        placeholder="Describe your item's condition, specs, and details..."
                        placeholderTextColor="#9CA3AF"
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                        className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 min-h-[110px]"
                    />
                </View>

                <FormInput
                    label="Brand (Optional)"
                    placeholder="e.g. Toyota, Samsung, Nike"
                    value={formData.brand || ''}
                    onChangeText={(text) => handleInputChange('brand', text)}
                />

                <FormInput
                    label="Color (Optional)"
                    placeholder="e.g. Black, Silver, White"
                    value={formData.color || ''}
                    onChangeText={(text) => handleInputChange('color', text)}
                />

                {/* Optional Warranty Toggle & Input */}
                <View className="bg-gray-50 border border-gray-200 rounded-2xl p-3.5">
                    <View className="flex-row items-center justify-between">
                        <Text className="text-xs font-semibold text-gray-800">
                            Include Warranty Info
                        </Text>
                        <Switch
                            value={showWarrantyConfig}
                            onValueChange={setShowWarrantyConfig}
                            trackColor={{ false: '#D1D5DB', true: '#86EFAC' }}
                            thumbColor={showWarrantyConfig ? '#16A34A' : '#F3F4F6'}
                        />
                    </View>
                    {showWarrantyConfig && (
                        <View className="mt-3">
                            <FormInput
                                label=""
                                placeholder="e.g. 6 Months Seller Warranty"
                                value={formData.warranty || ''}
                                onChangeText={(text) => handleInputChange('warranty', text)}
                            />
                        </View>
                    )}
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={isSubmitting}
                    activeOpacity={0.8}
                    className={`h-12 rounded-2xl items-center justify-center mt-4 ${
                        isSubmitting ? 'bg-green-400' : 'bg-green-600'
                    }`}
                >
                    {isSubmitting ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                        <Text className="text-white font-bold text-base">
                            {isEditing ? 'Save Changes' : 'Publish Listing'}
                        </Text>
                    )}
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
};







// import React from 'react';
// import { View, Text, ScrollView, TouchableOpacity, Image, ActivityIndicator, TextInput, Platform } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import { FormInput } from './FormInput';
// import { FormDropdown } from './FormDropdown';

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
    
//     return (
//         <ScrollView
//             className={`flex-1 px-5 py-4 bg-white ${showDeliveryConfig || showDiscountConfig || showWarrantyConfig ? 'mb-28' : 'mb-20'}`}
//             keyboardShouldPersistTaps='handled'
//             showsVerticalScrollIndicator={Platform.OS==='web'}
//             contentContainerClassName="px-5 py-4 items-center"
//         >
//             {/* Removed layout-crashing 'auto-cols-max' grid class name */}
//               <View className='w-full max-w-2xl self-center space-y-4 pb-28'>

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
//                     <Text className='text-black text-sm font-semibold mb-2'>
//                         Product Photos ({images?.length || 0}/3)
//                     </Text>
//                     <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} className="flex-row">
                        
//                         <TouchableOpacity
//                             onPress={takePhoto}
//                             className='w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-2'
//                         >
//                             <Ionicons name="camera" size={24} color="#4B5563" />
//                             <Text className='text-[10px] text-gray-500 mt-0.5 font-semibold'>Take Photo</Text>
//                         </TouchableOpacity>

//                         <TouchableOpacity
//                             onPress={pickImages}
//                             className='w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-4'
//                         >
//                             <Ionicons name="images" size={24} color="#4B5563" />
//                             <Text className='text-[10px] text-gray-500 mt-0.5 font-semibold'>Add Gallery</Text>
//                         </TouchableOpacity>

//                         {images && images.map((img: any, index: number) => (
//                             <View key={index} className='w-20 h-20 mr-3 relative rounded-xl overflow-hidden bg-gray-100'>
//                                 <Image source={{ uri: img.uri }} style={{ width: '100%', height: '100%' }} />
//                                 <TouchableOpacity
//                                     onPress={() => removeImage(index)}
//                                     className='absolute top-1 right-1 bg-black/60 rounded-full w-5 h-5 items-center justify-center'
//                                 >
//                                     <Ionicons name="close-circle" size={16} color="#FFF" />
//                                 </TouchableOpacity>
//                             </View>
//                         ))}
//                     </ScrollView>
//                 </View>

//                 {/* Form Inputs (FIXED: Bound explicitly to destructured context values) */}
//                 <FormInput
//                     label="Product Name"
//                     required
//                     placeholder="Enter item name..."
//                     value={formData.name}
//                     onChangeText={(text) => handleInputChange("name", text)}
//                 />

//                 <FormInput
//                     label="Price (GHS)"
//                     required
//                     placeholder="0.00"
//                     keyboardType="numeric"
//                     value={formData.price}
//                     onChangeText={(text) => handleInputChange("price", text)}
//                 />

//                 <FormInput
//                     label="Phone Number"
//                     required
//                     placeholder="e.g. 0244000000"
//                     keyboardType="phone-pad"
//                     maxLength={10}
//                     value={formData.phoneNumber}
//                     onChangeText={(text) => handleInputChange("phoneNumber", text)}
//                 />

//                 <FormDropdown
//                     label="Category"
//                     required
//                     placeholder="Select a Category"
//                     value={formData.category}
//                     onPress={() => setShowCategoryModal(true)}
//                 />

//                 <FormDropdown
//                     label="Product Type / Subcategory"
//                     required
//                     placeholder={formData.category ? "Select Subcategory" : "Please select a Category first"}
//                     value={formData.productType}
//                     onPress={() => {
//                         setShowSubCategoryModal(true);
//                     }}
//                 />

//                 <FormDropdown
//                     label="Condition"
//                     required
//                     placeholder="Select Condition Status"
//                     value={formData.condition}
//                     onPress={() => setShowConditionModal(true)}
//                 />

//                 <FormDropdown
//                     label="Region"
//                     required
//                     placeholder="Select Region"
//                     value={formData.region}
//                     onPress={() => setShowRegionModal(true)}
//                 />

//                 <FormDropdown
//                     label="District"
//                     required
//                     placeholder={formData.region ? "Select District" : "Please select a Region first"}
//                     value={formData.district}
//                     onPress={() => {
//                         setShowDistrictModal(true);
//                     }}
//                 />

//                 <FormInput
//                     label="Specific Address / Landmark"
//                     required
//                     placeholder="e.g. Near Total Station, Accra"
//                     value={formData.location}
//                     onChangeText={(text) => handleInputChange("location", text)}
//                 />

//                 <FormInput
//                     label="Description"
//                     placeholder="Provide full description details about the listing..."
//                     multiline
//                     value={formData.description}
//                     onChangeText={(text) => handleInputChange("description", text)}
//                 />

//                 {/* Additional Optional Feature Toggles */}
//                 <TouchableOpacity 
//                     onPress={() => setShowWarrantyConfig(!showWarrantyConfig)}
//                     className="flex-row items-center justify-between p-3.5 bg-gray-50 border border-gray-100 rounded-xl mt-2"
//                 >
//                     <Text className="text-gray-700 font-bold text-sm">Add Product Warranty</Text>
//                     <Ionicons name={showWarrantyConfig ? "checkbox" : "square-outline"} size={22} color={showWarrantyConfig ? "#2563eb" : "#9CA3AF"} />
//                 </TouchableOpacity>

//                 {showWarrantyConfig && (
//                     <FormInput
//                         label="Warranty Period"
//                         placeholder="e.g. 6 Months, 1 Year"
//                         value={formData.warranty}
//                         onChangeText={(text) => handleInputChange("warranty", text)}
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
//                     <Ionicons name={showDiscountConfig ? "checkbox" : "square-outline"} size={22} color={showDiscountConfig ? "#2563eb" : "#9CA3AF"} />
//                 </TouchableOpacity>

//                 {showDiscountConfig && (
//                     <View style={{ gap: 12 }}>
//                         <FormInput
//                             label="Brand"
//                             placeholder="e.g. Apple, Samsung, Nike"
//                             value={formData.brand}
//                             onChangeText={(text) => handleInputChange("brand", text)}
//                         />
//                         <FormInput
//                             label="Color"
//                             placeholder="e.g. Black, Silver, Blue"
//                             value={formData.color}
//                             onChangeText={(text) => handleInputChange("color", text)}
//                         />
//                     </View>
//                 )}

//                 {/* 3. Delivery Logistical Configuration Toggle */}
//                 <TouchableOpacity 
//                     onPress={() => setShowDeliveryConfig(!showDeliveryConfig)}
//                     activeOpacity={0.7}
//                     className="flex-row items-center justify-between p-3.5 bg-gray-50 border border-gray-100 rounded-xl"
//                 >
//                     <View className="flex-row items-center space-x-2">
//                         <Ionicons name="bus-outline" size={20} color="#4B5563" />
//                         <Text className="text-gray-700 font-bold ml-2 text-sm">Estimated Delivery Framework</Text>
//                     </View>
//                     <Ionicons name={showDeliveryConfig ? "checkbox" : "square-outline"} size={22} color={showDeliveryConfig ? "#2563eb" : "#9CA3AF"} />
//                 </TouchableOpacity>

//                 {showDeliveryConfig && (
//                     <View className="flex-row space-x-3 w-full">
//                         <View className="flex-1">
//                             <FormInput
//                                 label="Est. From (Days)"
//                                 placeholder="e.g. 1"
//                                 keyboardType="numeric"
//                                 value={formData.deliveryFrom}
//                                 onChangeText={(text) => handleInputChange("deliveryFrom", text)}
//                             />
//                         </View>
//                         <View className="flex-1">
//                             <FormInput
//                                 label="Est. To (Days)"
//                                 placeholder="e.g. 3"
//                                 keyboardType="numeric"
//                                 value={formData.deliveryTo}
//                                 onChangeText={(text) => handleInputChange("deliveryTo", text)}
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
//                         <ActivityIndicator size="small" color="#FFF" className="mr-2" />
//                     ) : null}
//                     <Text className="text-white font-bold text-base">
//                         {isSubmitting ? 'Uploading Assets...' : (isEditing ? 'Save Changes' : 'Publish Ad')}
//                     </Text>
//                 </TouchableOpacity>
//             </View>
//         </ScrollView>
//     );
// };
