import React from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormInput } from './FormInput';
import { FormDropdown } from './FormDropdown';
import { FuelType, TransmissionType } from '../types';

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
    setShowConditionModal: (show: boolean) => void;
}

const FUEL_TYPE_OPTIONS: FuelType[] = ['Petrol', 'Diesel', 'Electric (EV)', 'Hybrid'];
const TRANSMISSION_OPTIONS: TransmissionType[] = ['Automatic', 'Manual'];

const isVehicleCategory = (category?: string, productType?: string) => {
    const combined = `${category || ''} ${productType || ''}`.toLowerCase();
    return (
        combined.includes('vehicle') ||
        combined.includes('car') ||
        combined.includes('auto') ||
        combined.includes('motor')
    );
};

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
    setShowConditionModal
}: FilterModalProps) => {

    const showCarFilters = isVehicleCategory(tempFilters.category, tempFilters.productType);

    const updateFilterField = (field: string, value: string) => {
        setTempFilters((prev: any) => {
            const updated = { ...prev, [field]: value };
            if (field === 'region') updated.district = '';
            return updated;
        });
    };

    const toggleChipValue = (field: string, value: string) => {
        setTempFilters((prev: any) => ({
            ...prev,
            [field]: prev[field] === value ? '' : value,
        }));
    };

    const hasActiveCarFilters = Boolean(
        tempFilters.fuelType ||
        tempFilters.transmission ||
        tempFilters.maxMileage ||
        tempFilters.minYear ||
        tempFilters.maxYear ||
        tempFilters.isRegistered ||
        tempFilters.exchangePossible
    );

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View className="flex-1 bg-black/50 justify-end">
                <View className="bg-white rounded-t-3xl h-[85%] p-5">

                    {/* Header Controls */}
                    <View className="flex-row justify-between items-center mb-6">
                        <Text className="text-xl font-bold text-black">Filter Marketplace</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={26} color="#000" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} className="flex-1 space-y-4">

                        {/* Budget Filtering Input Wrappers */}
                        <Text className="text-black text-sm font-semibold mb-1">Price Range (GHS)</Text>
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
                            placeholder={tempFilters.region ? 'All Districts' : 'Select a Region First'}
                            value={tempFilters.district}
                            onPress={() => {
                                if (!tempFilters.region) {
                                    alert('Please choose a Region first.');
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

                        {/* Item Condition Selector */}
                        <FormDropdown
                            label="Item Condition"
                            placeholder="All Conditions"
                            value={tempFilters.condition}
                            onPress={() => setShowConditionModal(true)}
                        />

                        {/* Conditional Car Specifications Filter Section */}
                        {showCarFilters && (
                            <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 my-2 space-y-3">
                                <View className="flex-row items-center justify-between">
                                    <View className="flex-row items-center">
                                        <Ionicons name="car-sport-outline" size={18} color="#16a34a" />
                                        <Text className="text-sm font-bold text-gray-900 ml-1.5">
                                            Vehicle Specifications
                                        </Text>
                                    </View>
                                    {hasActiveCarFilters && (
                                        <TouchableOpacity
                                            onPress={() =>
                                                setTempFilters((prev: any) => ({
                                                    ...prev,
                                                    fuelType: '',
                                                    transmission: '',
                                                    maxMileage: '',
                                                    minYear: '',
                                                    maxYear: '',
                                                    isRegistered: '',
                                                    exchangePossible: '',
                                                }))
                                            }
                                        >
                                            <Text className="text-xs font-semibold text-red-500">
                                                Clear Car Filters
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                </View>

                                                            {/* Transmission Pills */}
                                <View>
                                    <Text className="text-xs font-semibold text-gray-700 mb-2">
                                        Transmission
                                    </Text>
                                    <View className="flex-row space-x-2">
                                        {TRANSMISSION_OPTIONS.map((gear) => {
                                            const active = tempFilters.transmission === gear;
                                            return (
                                                <TouchableOpacity
                                                    key={gear}
                                                    onPress={() => toggleChipValue('transmission', gear)}
                                                    className={`flex-1 h-10 rounded-xl items-center justify-center border ${
                                                        active
                                                            ? 'bg-green-50 border-green-500'
                                                            : 'bg-white border-gray-200'
                                                    }`}
                                                >
                                                    <Text
                                                        className={`text-xs font-semibold ${
                                                            active ? 'text-green-600' : 'text-gray-700'
                                                        }`}
                                                    >
                                                        {gear}
                                                    </Text>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>
                                </View>

                                {/* Fuel Type Pills */}
                                <View>
                                    <Text className="text-xs font-semibold text-gray-700 mb-2">
                                        Fuel Type
                                    </Text>
                                    <View className="flex-row flex-wrap gap-2">
                                        {FUEL_TYPE_OPTIONS.map((fuel) => {
                                            const active = tempFilters.fuelType === fuel;
                                            return (
                                                <TouchableOpacity
                                                    key={fuel}
                                                    onPress={() => toggleChipValue('fuelType', fuel)}
                                                    className={`px-3.5 py-2 rounded-xl border ${
                                                        active
                                                            ? 'bg-green-50 border-green-500'
                                                            : 'bg-white border-gray-200'
                                                    }`}
                                                >
                                                    <Text
                                                        className={`text-xs font-semibold ${
                                                            active ? 'text-green-600' : 'text-gray-700'
                                                        }`}
                                                    >
                                                        {fuel}
                                                    </Text>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>
                                </View>

                                {/* Maximum Mileage (km) */}
                                <View>
                                    <Text className="text-xs font-semibold text-gray-700 mb-1">
                                        Max Mileage (km)
                                    </Text>
                                    <FormInput
                                        label=""
                                        placeholder="e.g. 100000"
                                        keyboardType="numeric"
                                        value={tempFilters.maxMileage || ''}
                                        onChangeText={(text) =>
                                            updateFilterField('maxMileage', text.replace(/[^0-9]/g, ''))
                                        }
                                    />
                                </View>

                                {/* Year of Manufacture Range */}
                                <View>
                                    <Text className="text-xs font-semibold text-gray-700 mb-1">
                                        Year of Manufacture
                                    </Text>
                                    <View className="flex-row space-x-3">
                                        <View className="flex-1">
                                            <FormInput
                                                label=""
                                                placeholder="From (e.g. 2015)"
                                                keyboardType="numeric"
                                                maxLength={4}
                                                value={tempFilters.minYear}
                                                onChangeText={(text) =>
                                                    updateFilterField('minYear', text.replace(/[^0-9]/g, ''))
                                                }
                                            />
                                        </View>
                                        <View className="flex-1">
                                            <FormInput
                                                label=""
                                                placeholder="To (e.g. 2026)"
                                                keyboardType="numeric"
                                                maxLength={4}
                                                value={tempFilters.maxYear}
                                                onChangeText={(text) =>
                                                    updateFilterField('maxYear', text.replace(/[^0-9]/g, ''))
                                                }
                                            />
                                        </View>
                                    </View>
                                </View>

                                {/* Registration Status */}
                                <View>
                                    <Text className="text-xs font-semibold text-gray-700 mb-2">
                                        Registration Status
                                    </Text>
                                    <View className="flex-row space-x-2">
                                        {[
                                            { label: 'Any', value: '' },
                                            { label: 'Registered', value: 'true' },
                                            { label: 'Unregistered', value: 'false' },
                                        ].map((opt) => {
                                            const active = (tempFilters.isRegistered || '') === opt.value;
                                            return (
                                                <TouchableOpacity
                                                    key={opt.label}
                                                    onPress={() => updateFilterField('isRegistered', opt.value)}
                                                    className={`flex-1 h-10 rounded-xl items-center justify-center border ${
                                                        active
                                                            ? 'bg-green-50 border-green-500'
                                                            : 'bg-white border-gray-200'
                                                    }`}
                                                >
                                                    <Text
                                                        className={`text-xs font-semibold ${
                                                            active ? 'text-green-600' : 'text-gray-700'
                                                        }`}
                                                    >
                                                        {opt.label}
                                                    </Text>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>
                                </View>

                                                               {/* Exchange Possible Toggle */}
                                <TouchableOpacity
                                    onPress={() =>
                                        updateFilterField(
                                            'exchangePossible',
                                            tempFilters.exchangePossible === 'true' ? '' : 'true'
                                        )
                                    }
                                    className={`flex-row items-center justify-between p-3 rounded-xl border ${
                                        tempFilters.exchangePossible === 'true'
                                            ? 'bg-green-50 border-green-500'
                                            : 'bg-white border-gray-200'
                                    }`}
                                >
                                    <Text
                                        className={`text-xs font-semibold ${
                                            tempFilters.exchangePossible === 'true'
                                                ? 'text-green-700'
                                                : 'text-gray-700'
                                        }`}
                                    >
                                        Exchange Possible Only
                                    </Text>
                                    <Ionicons
                                        name={
                                            tempFilters.exchangePossible === 'true'
                                                ? 'checkbox'
                                                : 'square-outline'
                                        }
                                        size={20}
                                        color={
                                            tempFilters.exchangePossible === 'true' ? '#16a34a' : '#9CA3AF'
                                        }
                                    />
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Item Listing Status (isAvailable) Segmented Controls */}
                        <View className="mb-6">
                            <Text className="text-black text-sm font-semibold mb-2">Item Listing Status</Text>
                            <View className="flex-row space-x-2">
                                {/* Option A: All Listings */}
                                <TouchableOpacity
                                    onPress={() => updateFilterField('isAvailable', '')}
                                    className={`flex-1 h-11 rounded-xl items-center justify-center border ${
                                        tempFilters.isAvailable === '' || tempFilters.isAvailable === undefined
                                            ? 'bg-green-50 border-green-500'
                                            : 'bg-white border-gray-200'
                                    }`}
                                >
                                    <Text
                                        className={`font-semibold text-xs ${
                                            tempFilters.isAvailable === '' || tempFilters.isAvailable === undefined
                                                ? 'text-green-600'
                                                : 'text-gray-700'
                                        }`}
                                    >
                                        All Items
                                    </Text>
                                </TouchableOpacity>

                                {/* Option B: Available Only */}
                                <TouchableOpacity
                                    onPress={() => updateFilterField('isAvailable', 'true')}
                                    className={`flex-1 h-11 rounded-xl items-center justify-center border ${
                                        tempFilters.isAvailable === 'true'
                                            ? 'bg-green-50 border-green-500'
                                            : 'bg-white border-gray-200'
                                    }`}
                                >
                                    <Text
                                        className={`font-semibold text-xs ${
                                            tempFilters.isAvailable === 'true' ? 'text-green-600' : 'text-gray-700'
                                        }`}
                                    >
                                        Available
                                    </Text>
                                </TouchableOpacity>

                                {/* Option C: Sold Out */}
                                <TouchableOpacity
                                    onPress={() => updateFilterField('isAvailable', 'false')}
                                    className={`flex-1 h-11 rounded-xl items-center justify-center border ${
                                        tempFilters.isAvailable === 'false'
                                            ? 'bg-green-50 border-green-500'
                                            : 'bg-white border-gray-200'
                                    }`}
                                >
                                    <Text
                                        className={`font-semibold text-xs ${
                                            tempFilters.isAvailable === 'false' ? 'text-green-600' : 'text-gray-700'
                                        }`}
                                    >
                                        Sold Out
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>

                    {/* Footer Action Buttons */}
                    <View className="flex-row space-x-3 pt-3 border-t border-gray-100">
                        <TouchableOpacity
                            onPress={onResetFilters}
                            className="flex-1 h-12 rounded-xl bg-gray-100 items-center justify-center"
                        >
                            <Text className="text-gray-700 font-bold text-sm">Reset All</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={onApplyFilters}
                            className="flex-1 h-12 rounded-xl bg-green-600 items-center justify-center"
                        >
                            <Text className="text-white font-bold text-sm">Apply Filters</Text>
                        </TouchableOpacity>
                    </View>

                </View>
            </View>
        </Modal>
    );
};



// import React from 'react';
// import { View, Text, Modal, TouchableOpacity, ScrollView } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import { FormInput } from './FormInput';
// import { FormDropdown } from './FormDropdown';

// interface FilterModalProps {
//     visible: boolean;
//     onClose: () => void;
//     tempFilters: any;
//     setTempFilters: React.Dispatch<React.SetStateAction<any>>;
//     onApplyFilters: () => void;
//     onResetFilters: () => void;
//     setShowRegionModal: (show: boolean) => void;
//     setShowDistrictModal: (show: boolean) => void;
//     setShowCategoryModal: (show: boolean) => void;
//     setShowConditionModal: (show: boolean) => void;
// }

// export const FilterModal = ({
//     visible,
//     onClose,
//     tempFilters,
//     setTempFilters,
//     onApplyFilters,
//     onResetFilters,
//     setShowRegionModal,
//     setShowDistrictModal,
//     setShowCategoryModal,
//     setShowConditionModal 
// }: FilterModalProps) => {
    
//     const updateFilterField = (field: string, value: string) => {
//         setTempFilters((prev: any) => {
//             const updated = { ...prev, [field]: value };
//             if (field === "region") updated.district = "";  
//             return updated;
//         });
//     };

//     return (
//         <Modal visible={visible} animationType="slide" transparent>
//             <View className="flex-1 bg-black/50 justify-end">
//                 <View className="bg-white rounded-t-3xl h-[85%] p-5">
                    
//                     {/* Header Controls */}
//                     <View className="flex-row justify-between items-center mb-6">
//                         <Text className="text-xl font-bold text-black">Filter Marketplace</Text>
//                         <TouchableOpacity onPress={onClose}>
//                             <Ionicons name="close" size={26} color="#000" />
//                         </TouchableOpacity>
//                     </View>

//                     <ScrollView showsVerticalScrollIndicator={false} className="flex-1 space-y-4">
                        
//                         {/* Budget Filtering Input Wrappers */}
//                         <Text className="text-black text-sm font-semibold mb-1">Price Range (GHS)</Text>
//                         <View className="flex-row space-x-3 mb-2">
//                             <View className="flex-1">
//                                 <FormInput 
//                                     label=""
//                                     placeholder="Min Price"
//                                     keyboardType="numeric"
//                                     value={tempFilters.minPrice}
//                                     onChangeText={(text) => updateFilterField("minPrice", text)}
//                                 />
//                             </View>
//                             <View className="flex-1">
//                                 <FormInput 
//                                     label=""
//                                     placeholder="Max Price"
//                                     keyboardType="numeric"
//                                     value={tempFilters.maxPrice}
//                                     onChangeText={(text) => updateFilterField("maxPrice", text)}
//                                 />
//                             </View>
//                         </View>

//                         {/* Location Context Targets */}
//                         <FormDropdown 
//                             label="Region"
//                             placeholder="All Regions"
//                             value={tempFilters.region}
//                             onPress={() => setShowRegionModal(true)}
//                         />

//                         <FormDropdown 
//                             label="District"
//                             placeholder={tempFilters.region ? "All Districts" : "Select a Region First"}
//                             value={tempFilters.district}
//                             onPress={() => {
//                                 if (!tempFilters.region) {
//                                     alert("Please choose a Region first.");
//                                     return;
//                                 }
//                                 setShowDistrictModal(true);
//                             }}
//                         />

//                         {/* Marketplace Categorization Selectors */}
//                         <FormDropdown 
//                             label="Category"
//                             placeholder="All Categories"
//                             value={tempFilters.category}
//                             onPress={() => setShowCategoryModal(true)}
//                         />

//                         {/* Item Condition Selector */}
//                         <FormDropdown 
//                             label="Item Condition"
//                             placeholder="All Conditions"
//                             value={tempFilters.condition}
//                             onPress={() => setShowConditionModal(true)}
//                         />

//                         {/* Item Listing Status (isAvailable) Segmented Controls */}
//                         <View className="mb-2">
//                             <Text className="text-black text-sm font-semibold mb-2">Item Listing Status</Text>
//                             <View className="flex-row space-x-2">
                                
//                                 {/* Option A: All Listings */}
//                                 <TouchableOpacity
//                                     onPress={() => updateFilterField("isAvailable", "")}
//                                     className={`flex-1 h-11 rounded-xl items-center justify-center border ${
//                                         tempFilters.isAvailable === "" || tempFilters.isAvailable === undefined
//                                             ? 'bg-green-50 border-green-500' 
//                                             : 'bg-white border-gray-200'
//                                     }`}
//                                 >
//                                     <Text className={`font-semibold text-xs ${tempFilters.isAvailable === "" || tempFilters.isAvailable === undefined ? 'text-green-600' : 'text-gray-700'}`}>
//                                         All Items
//                                     </Text>
//                                 </TouchableOpacity>

//                                 {/* Option B: Available Only */}
//                                 <TouchableOpacity
//                                     onPress={() => updateFilterField("isAvailable", "true")}
//                                     className={`flex-1 h-11 rounded-xl items-center justify-center border ${
//                                         tempFilters.isAvailable === "true" 
//                                             ? 'bg-green-50 border-green-500' 
//                                             : 'bg-white border-gray-200'
//                                     }`}
//                                 >
//                                     <Text className={`font-semibold text-xs ${tempFilters.isAvailable === "true" ? 'text-green-600' : 'text-gray-700'}`}>
//                                         Available
//                                     </Text>
//                                 </TouchableOpacity>

//                                 {/* Option C: Sold Out */}
//                                 <TouchableOpacity
//                                     onPress={() => updateFilterField("isAvailable", "false")}
//                                     className={`flex-1 h-11 rounded-xl items-center justify-center border ${
//                                         tempFilters.isAvailable === "false" 
//                                             ? 'bg-green-50 border-green-500' 
//                                             : 'bg-white border-gray-200'
//                                     }`}
//                                 >
//                                     <Text className={`font-semibold text-xs ${tempFilters.isAvailable === "false" ? 'text-green-600' : 'text-gray-700'}`}>
//                                         Sold Out
//                                     </Text>
//                                 </TouchableOpacity>

//                             </View>
//                         </View>
//                     </ScrollView>

//                     {/* Footer Action Buttons */}
//                     <View className="flex-row space-x-3 pt-4 border-t border-gray-100 mb-10">
//                         <TouchableOpacity
//                             onPress={onResetFilters}
//                             activeOpacity={0.7}
//                             className="flex-1 h-12 mr-2 rounded-2xl items-center justify-center bg-gray-100 border border-gray-200"
//                         >
//                             <Text className="text-gray-700 font-bold text-base">Reset</Text>
//                         </TouchableOpacity>

//                         <TouchableOpacity
//                             onPress={onApplyFilters}
//                             activeOpacity={0.8}
//                             className="flex-[2] h-12 rounded-2xl items-center justify-center bg-emerald-600 shadow-sm"
//                         >
//                             <Text className="text-white font-bold text-base">Apply Filters</Text>
//                         </TouchableOpacity>
//                     </View>

//                 </View>
//             </View>
//         </Modal>
//     );
// };
