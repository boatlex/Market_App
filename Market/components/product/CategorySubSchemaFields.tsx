import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Switch,
} from 'react-native';
import { ProductDetailKey } from '../../constants/products';

interface CategorySubschemaFieldsProps {
    activeDetailKey: ProductDetailKey | null;
    details: Record<string, any>;
    onChange: (field: string, value: any) => void;
    category?: string; 
}


const ChipGroup = ({
    label,
    options,
    value,
    onSelect,
}: {
    label: string;
    options: string[];
    value?: string;
    onSelect: (val: string) => void;
}) => (
    <View className="mb-3">
        <Text className="text-[13px] font-semibold text-gray-700 mb-1.5">
            {label}
        </Text>
        <View className="flex-row flex-wrap gap-2">
            {options.map((opt) => {
                const selected = value === opt;
                return (
                    <TouchableOpacity
                        key={opt}
                        onPress={() => onSelect(selected ? '' : opt)}
                        className={`px-3 py-1.5 rounded-full border ${selected
                                ? 'bg-gray-900 border-gray-900'
                                : 'bg-white border-gray-300'
                            }`}
                    >
                        <Text
                            className={`text-[13px] font-medium ${selected ? 'text-white' : 'text-gray-700'
                                }`}
                        >
                            {opt}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    </View>
);

const TagArrayInput = ({
    label,
    placeholder,
    items = [],
    onUpdate,
}: {
    label: string;
    placeholder: string;
    items?: string[];
    onUpdate: (nextItems: string[]) => void;
}) => {
    const [draft, setDraft] = useState('');

    const handleAdd = () => {
        const trimmed = draft.trim();
        if (!trimmed) return;
        if (!items.includes(trimmed)) {
            onUpdate([...items, trimmed]);
        }
        setDraft('');
    };

    const handleRemove = (target: string) => {
        onUpdate(items.filter((item) => item !== target));
    };

    return (
        <View className="mb-3">
            <Text className="text-[13px] font-semibold text-gray-700 mb-1.5">
                {label}
            </Text>
            <View className="flex-row items-center gap-2">
                <TextInput
                    className="flex-1 bg-white border border-gray-300 rounded-xl px-3 py-2.5 text-sm text-gray-900"
                    placeholder={placeholder}
                    placeholderTextColor="#9CA3AF"
                    value={draft}
                    onChangeText={setDraft}
                    onSubmitEditing={handleAdd}
                />
                <TouchableOpacity
                    onPress={handleAdd}
                    className="bg-gray-900 px-4 py-3 rounded-xl"
                >
                    <Text className="text-white font-semibold text-[13px]">
                        Add
                    </Text>
                </TouchableOpacity>
            </View>
            {items.length > 0 && (
                <View className="flex-row flex-wrap gap-2 mt-2">
                    {items.map((tag) => (
                        <TouchableOpacity
                            key={tag}
                            onPress={() => handleRemove(tag)}
                            className="bg-gray-200 px-2.5 py-1.5 rounded-2xl"
                        >
                            <Text className="text-xs text-gray-900 font-medium">
                                {tag}  ✕
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );
};

const ToggleRow = ({
    label,
    value,
    onValueChange,
}: {
    label: string;
    value?: boolean;
    onValueChange: (val: boolean) => void;
}) => (
    <View className="flex-row items-center justify-between py-2 mb-1.5">
        <Text className="text-sm font-medium text-gray-700">{label}</Text>
        <Switch
            value={Boolean(value)}
            onValueChange={onValueChange}
            trackColor={{ false: '#D1D5DB', true: '#10B981' }}
            thumbColor="#FFFFFF"
        />
    </View>
);

export const CategorySubschemaFields: React.FC<CategorySubschemaFieldsProps> = ({
    activeDetailKey,
    details,
    onChange,
    category,
}) => {
    if (!activeDetailKey) return null;

    const renderInput = (
        label: string,
        field: string,
        placeholder: string,
        keyboardType: 'default' | 'numeric' = 'default'
    ) => (
        <View className="mb-3">
            <Text className="text-[13px] font-semibold text-gray-700 mb-1.5">
                {label}
            </Text>
            <TextInput
                className="bg-white border border-gray-300 rounded-xl px-3 py-2.5 text-sm text-gray-900"
                placeholder={placeholder}
                placeholderTextColor="#9CA3AF"
                keyboardType={keyboardType}
                value={details[field] !== undefined ? String(details[field]) : ''}
                onChangeText={(text) =>
                    onChange(
                        field,
                        keyboardType === 'numeric'
                            ? text === ''
                                ? undefined
                                : Number(text.replace(/[^0-9.]/g, ''))
                            : text
                    )
                }
            />
        </View>
    );

    const renderSectionContent = () => {
        switch (activeDetailKey) {
            case 'carDetails':
                return (
                    <>
                        {renderInput('Model', 'model', 'e.g., Toyota Corolla, Honda CR-V')}
                        {renderInput('Year of Manufacture', 'yearOfManufacture', 'e.g., 2018', 'numeric')}
                        <ChipGroup
                            label="Fuel Type"
                            options={['Petrol', 'Diesel', 'Electric (EV)', 'Hybrid']}
                            value={details.fuelType}
                            onSelect={(v) => onChange('fuelType', v)}
                        />
                        <ChipGroup
                            label="Transmission"
                            options={['Automatic', 'Manual']}
                            value={details.transmission}
                            onSelect={(v) => onChange('transmission', v)}
                        />
                        {renderInput('Mileage (km)', 'mileage', 'e.g., 65000', 'numeric')}
                        {renderInput('Engine Size', 'engineSize', 'e.g., 2.0L, 1800cc')}
                        <ToggleRow
                            label="Registered in Ghana"
                            value={details.isRegistered}
                            onValueChange={(v) => onChange('isRegistered', v)}
                        />
                        <ToggleRow
                            label="Exchange Possible"
                            value={details.exchangePossible}
                            onValueChange={(v) => onChange('exchangePossible', v)}
                        />
                        <TagArrayInput
                            label="Key Features"
                            placeholder="e.g., Reverse Camera, Leather Seats"
                            items={details.keyFeatures}
                            onUpdate={(arr) => onChange('keyFeatures', arr)}
                        />
                    </>
                );

            case 'motorcycleDetails':
                return (
                    <>
                        {renderInput('Model', 'model', 'e.g., Royal 150, Haojue Express')}
                        {renderInput('Year of Manufacture', 'yearOfManufacture', 'e.g., 2022', 'numeric')}
                        {renderInput('Engine Capacity (CC)', 'engineCapacityCC', 'e.g., 150', 'numeric')}
                        <ChipGroup
                            label="Transmission"
                            options={['Manual', 'Automatic', 'Semi-Automatic']}
                            value={details.transmission}
                            onSelect={(v) => onChange('transmission', v)}
                        />
                        {renderInput('Mileage (km)', 'mileage', 'e.g., 12000', 'numeric')}
                        <ToggleRow
                            label="Registered"
                            value={details.isRegistered}
                            onValueChange={(v) => onChange('isRegistered', v)}
                        />
                        <ToggleRow
                            label="Exchange Possible"
                            value={details.exchangePossible}
                            onValueChange={(v) => onChange('exchangePossible', v)}
                        />
                    </>
                );

            case 'vehiclePartDetails':
                return (
                    <>
                        {renderInput('Part Category', 'partCategory', 'e.g., Engine, Tyres, Headlights')}
                        {renderInput('Compatible Make & Model', 'compatibleMakeAndModel', 'e.g., Toyota Camry 2015-2020')}
                        {renderInput('Part Number (Optional)', 'partNumber', 'e.g., OEM-89465')}
                        <ToggleRow
                            label="Original OEM Part"
                            value={details.isOem}
                            onValueChange={(v) => onChange('isOem', v)}
                        />
                    </>
                );

            case 'computingDetails':
                return (
                    <>
                        {renderInput('Device Type', 'deviceType', 'e.g., Laptop, Desktop, All-in-One')}
                        {renderInput('Model', 'model', 'e.g., MacBook Pro M2, HP EliteBook 840')}
                        {renderInput('Processor', 'processor', 'e.g., Intel Core i7, Apple M2')}
                        {renderInput('RAM', 'ram', 'e.g., 16GB')}
                        {renderInput('Storage Capacity', 'storageCapacity', 'e.g., 512GB, 1TB')}
                        <ChipGroup
                            label="Storage Type"
                            options={['SSD', 'NVMe', 'HDD', 'Hybrid', 'eMMC']}
                            value={details.storageType}
                            onSelect={(v) => onChange('storageType', v)}
                        />
                        {renderInput('Screen Size', 'screenSize', 'e.g., 14 inches, 15.6 inches')}
                        {renderInput('Graphics Card (Optional)', 'graphicsCard', 'e.g., NVIDIA RTX 3060')}
                        {renderInput('Operating System', 'operatingSystem', 'e.g., Windows 11, macOS')}
                        <ToggleRow
                            label="Exchange Possible"
                            value={details.exchangePossible}
                            onValueChange={(v) => onChange('exchangePossible', v)}
                        />
                    </>
                );

            case 'mobileDeviceDetails':
                return (
                    <>
                        {renderInput('Model', 'model', 'e.g., iPhone 15 Pro Max, Galaxy S24 Ultra')}
                        {renderInput('Storage Capacity', 'storageCapacity', 'e.g., 256GB')}
                        {renderInput('RAM', 'ram', 'e.g., 8GB, 12GB')}
                        {renderInput('Battery Health (Optional)', 'batteryHealth', 'e.g., 94%')}
                        <ChipGroup
                            label="SIM Type"
                            options={['Single SIM', 'Dual SIM', 'eSIM', 'Dual SIM + eSIM', 'Wi-Fi Only']}
                            value={details.simType}
                            onSelect={(v) => onChange('simType', v)}
                        />
                        <ChipGroup
                            label="Network"
                            options={['5G', '4G LTE', '3G', 'Wi-Fi/Bluetooth']}
                            value={details.network}
                            onSelect={(v) => onChange('network', v)}
                        />
                        <ToggleRow
                            label="Factory Unlocked"
                            value={details.isUnlocked}
                            onValueChange={(v) => onChange('isUnlocked', v)}
                        />
                        <ToggleRow
                            label="Includes Box & Original Accessories"
                            value={details.hasBoxAndAccessories}
                            onValueChange={(v) => onChange('hasBoxAndAccessories', v)}
                        />
                        <ToggleRow
                            label="Exchange Possible"
                            value={details.exchangePossible}
                            onValueChange={(v) => onChange('exchangePossible', v)}
                        />
                    </>
                );

            case 'tvAudioDetails':
                return (
                    <>
                        {renderInput('Model', 'model', 'e.g., LG C3 OLED, JBL PartyBox 310')}
                        {renderInput('Screen Size (TVs)', 'screenSize', 'e.g., 55 inches, 65 inches')}
                        {renderInput('Display Technology', 'displayTechnology', 'e.g., 4K UHD, QLED, OLED')}
                        {renderInput('Wattage / Power Output', 'wattage', 'e.g., 500W, 1000W')}
                        <ToggleRow
                            label="Smart TV"
                            value={details.isSmartTv}
                            onValueChange={(v) => onChange('isSmartTv', v)}
                        />
                        <TagArrayInput
                            label="Connectivity"
                            placeholder="e.g., Bluetooth, HDMI, Wi-Fi, USB"
                            items={details.connectivity}
                            onUpdate={(arr) => onChange('connectivity', arr)}
                        />
                    </>
                );

            case 'cameraConsoleDetails':
                return (
                    <>
                        {renderInput('Model', 'model', 'e.g., PlayStation 5, Canon EOS R6')}
                        {renderInput('Resolution (Cameras)', 'resolution', 'e.g., 24MP, 4K 60fps')}
                        {renderInput('Storage Capacity (Consoles)', 'storageCapacity', 'e.g., 825GB, 1TB')}
                        <TagArrayInput
                            label="Included Accessories"
                            placeholder="e.g., Extra Pad, 50mm Lens, Carry Bag"
                            items={details.includedAccessories}
                            onUpdate={(arr) => onChange('includedAccessories', arr)}
                        />
                        <ToggleRow
                            label="Exchange Possible"
                            value={details.exchangePossible}
                            onValueChange={(v) => onChange('exchangePossible', v)}
                        />
                    </>
                );

            case 'techAccessoryDetails':
                return (
                    <>
                        {renderInput('Accessory Type', 'accessoryType', 'e.g., Fast Charger, Power Bank, Phone Case')}
                        {renderInput('Compatible With', 'compatibleWith', 'e.g., iPhone 14/15, MacBook, Universal')}
                        {renderInput('Connectivity', 'connectivity', 'e.g., USB-C, Wireless, Bluetooth')}
                        {renderInput('Wattage or Capacity', 'wattageOrCapacity', 'e.g., 65W, 20000mAh')}
                    </>
                );

            case 'propertyDetails':
                return (
                    <>
                        <ChipGroup
                            label="Listing Type *"
                            options={['For Rent', 'For Sale', 'Short Stay']}
                            value={details.listingType}
                            onSelect={(v) => onChange('listingType', v)}
                        />
                        {renderInput('Property Subtype', 'propertySubtype', 'e.g., Self-Contained, Chamber & Hall, Detached House')}
                        {renderInput('Bedrooms', 'bedrooms', 'e.g., 3', 'numeric')}
                        {renderInput('Bathrooms', 'bathrooms', 'e.g., 2', 'numeric')}
                        <ChipGroup
                            label="Furnishing Status"
                            options={['Furnished', 'Semi-Furnished', 'Unfurnished']}
                            value={details.furnishingStatus}
                            onSelect={(v) => onChange('furnishingStatus', v)}
                        />
                        <ChipGroup
                            label="Payment Period"
                            options={['Monthly', 'Yearly', '2 Years Advance', 'Outright Purchase', 'Daily']}
                            value={details.paymentPeriod}
                            onSelect={(v) => onChange('paymentPeriod', v)}
                        />
                        {renderInput('Floor Area (sqm)', 'floorAreaSqm', 'e.g., 180', 'numeric')}
                        <ToggleRow
                            label="Price Negotiable"
                            value={details.isNegotiable}
                            onValueChange={(v) => onChange('isNegotiable', v)}
                        />
                        <TagArrayInput
                            label="Amenities"
                            placeholder="e.g., Polytank, Walled & Gated, AC, Security"
                            items={details.amenities}
                            onUpdate={(arr) => onChange('amenities', arr)}
                        />
                    </>
                );

            case 'landDetails':
                return (
                    <>
                        <ChipGroup
                            label="Land Type"
                            options={['Residential', 'Commercial', 'Industrial', 'Agricultural', 'Mixed-Use']}
                            value={details.landType}
                            onSelect={(v) => onChange('landType', v)}
                        />
                        {renderInput('Plot Dimensions', 'plotDimensions', 'e.g., 70x100 ft, 1 Acre')}
                        {renderInput('Number of Plots', 'numberOfPlots', 'e.g., 1', 'numeric')}
                        {renderInput('Documentation Type', 'documentationType', 'e.g., Indenture, Land Title Certificate')}
                        <ToggleRow
                            label="Serviced Land (Water & Electricity)"
                            value={details.isServiced}
                            onValueChange={(v) => onChange('isServiced', v)}
                        />
                        <ToggleRow
                            label="Price Negotiable"
                            value={details.isNegotiable}
                            onValueChange={(v) => onChange('isNegotiable', v)}
                        />
                    </>
                );

            case 'clothingDetails':
            case 'dressDetails':
            case 'shirtDetails':
                return (
                    <>
                        <ChipGroup
                            label="Gender"
                            options={['Men', 'Women', 'Unisex', 'Boys', 'Girls', 'Baby']}
                            value={details.gender}
                            onSelect={(v) => onChange('gender', v)}
                        />
                        {renderInput('Shoe Type', 'shoeType', 'e.g., Sneakers, Heels, Loafers, Sandals')}
                        <TagArrayInput
                            label="Available Sizes (EU / UK / US)"
                            placeholder="e.g., 42, 43, 44"
                            items={details.sizes}
                            onUpdate={(arr) => onChange('sizes', arr)}
                        />
                        {renderInput('Upper Material', 'upperMaterial', 'e.g., Genuine Leather, Suede, Mesh')}
                        {renderInput('Closure Type', 'closureType', 'e.g., Lace-Up, Slip-On, Buckle')}
                    </>
                );

            case 'bagDetails':
                return (
                    <>
                        <ChipGroup
                            label="Gender"
                            options={['Men', 'Women', 'Unisex', 'Kids']}
                            value={details.gender}
                            onSelect={(v) => onChange('gender', v)}
                        />
                        {renderInput('Bag Type', 'bagType', 'e.g., Handbag, Backpack, Crossbody, Laptop Bag')}
                        {renderInput('Material', 'material', 'e.g., Leather, Canvas, Nylon')}
                        <ChipGroup
                            label="Size"
                            options={['Mini', 'Small', 'Medium', 'Large', 'Extra Large']}
                            value={details.size}
                            onSelect={(v) => onChange('size', v)}
                        />
                    </>
                );

            case 'watchDetails':
            case 'watchJewelryDetails':
                return (
                    <>
                        <ChipGroup
                            label="Gender"
                            options={['Men', 'Women', 'Unisex', 'Kids']}
                            value={details.gender}
                            onSelect={(v) => onChange('gender', v)}
                        />
                        {renderInput(
                            'Item Type',
                            activeDetailKey === 'watchDetails' ? 'watchType' : 'itemType',
                            'e.g., Analog Watch, Smartwatch, Gold Necklace, Bracelet'
                        )}
                        {renderInput('Material', 'material', 'e.g., Stainless Steel, 18K Gold, Leather')}
                        {renderInput('Movement (Watches)', 'movement', 'e.g., Quartz, Automatic, Digital')}
                        {renderInput('Water Resistance', 'waterResistance', 'e.g., 50m (5ATM), Splash Resistant')}
                    </>
                );

            case 'beautyFragranceDetails':
                return (
                    <>
                        {renderInput('Product Subtype', 'productSubtype', 'e.g., Body Lotion, Human Hair Wig, Eau de Parfum')}
                        <ChipGroup
                            label="Target Gender"
                            options={['Men', 'Women', 'Unisex']}
                            value={details.targetGender}
                            onSelect={(v) => onChange('targetGender', v)}
                        />
                        {renderInput('Volume / Weight', 'volumeOrWeight', 'e.g., 100ml, 250g')}
                        {renderInput('Hair Length / Texture (Wigs)', 'hairLengthOrTexture', 'e.g., 24 inches, Bone Straight')}
                        {renderInput('Skin or Hair Type', 'skinOrHairType', 'e.g., All Skin Types, Dry Skin')}
                        {renderInput('Scent Notes (Perfumes)', 'scentNotes', 'e.g., Oud, Vanilla, Floral')}
                    </>
                );

            case 'applianceDetails':
                return (
                    <>
                        {renderInput('Appliance Type', 'applianceType', 'e.g., Double-Door Fridge, Washing Machine, Blender')}
                        {renderInput('Model', 'model', 'e.g., Nasco NAS-250')}
                        {renderInput('Capacity', 'capacity', 'e.g., 300 Litres, 8kg')}
                        {renderInput('Power Rating', 'powerRating', 'e.g., 1500W')}
                    </>
                );

            case 'furnitureHomeDetails':
                return (
                    <>
                        {renderInput('Item Type', 'itemType', 'e.g., 7-Seater Sofa, King Bed Frame, Dining Table')}
                        {renderInput('Material', 'material', 'e.g., Mahogany Wood, Leather, Fabric')}
                        {renderInput('Dimensions', 'dimensions', 'e.g., 6x6 ft')}
                        {renderInput('Room Type', 'roomType', 'e.g., Living Room, Bedroom, Office')}
                    </>
                );

            case 'heavyEquipmentDetails':
                return (
                    <>
                        {renderInput('Equipment Type', 'equipmentType', 'e.g., Diesel Generator, Excavator, Tractor')}
                        {renderInput('Model', 'model', 'e.g., CAT 320, Perkins 100kVA')}
                        {renderInput('Year of Manufacture', 'yearOfManufacture', 'e.g., 2019', 'numeric')}
                        <ChipGroup
                            label="Power Source"
                            options={['Diesel', 'Petrol', 'Electric (Corded)', 'Battery/Cordless', 'Hydraulic', 'Manual']}
                            value={details.powerSource}
                            onSelect={(v) => onChange('powerSource', v)}
                        />
                        {renderInput('Power Rating / Capacity', 'powerRating', 'e.g., 100kVA, 250HP')}
                        {renderInput('Operating Hours', 'operatingHours', 'e.g., 3200', 'numeric')}
                    </>
                );

            case 'healthWellnessDetails':
                return (
                    <>
                        {renderInput('Item Subtype', 'itemSubtype', 'e.g., Multivitamin, Blood Pressure Monitor, Knee Brace')}
                        {renderInput('Form or Size', 'formOrSize', 'e.g., 60 Capsules, Size L')}
                        {renderInput('Dosage or Capacity', 'dosageOrCapacity', 'e.g., 500mg')}
                    </>
                );

            case 'petAnimalDetails':
                return (
                    <>
                        {renderInput('Breed', 'breed', 'e.g., German Shepherd, Boerboel, Layer Chicken')}
                        {renderInput('Age', 'age', 'e.g., 8 Weeks, 6 Months')}
                        <ChipGroup
                            label="Gender"
                            options={['Male', 'Female', 'Mixed Group']}
                            value={details.gender}
                            onSelect={(v) => onChange('gender', v)}
                        />
                        <ToggleRow
                            label="Vaccinated"
                            value={details.isVaccinated}
                            onValueChange={(v) => onChange('isVaccinated', v)}
                        />
                        <ToggleRow
                            label="Pedigree Papers Available"
                            value={details.hasPedigreePapers}
                            onValueChange={(v) => onChange('hasPedigreePapers', v)}
                        />
                    </>
                );

            case 'petSupplyDetails':
                return (
                    <>
                        {renderInput('Target Animal', 'targetAnimal', 'e.g., Dog, Cat, Poultry')}
                        {renderInput('Supply Type', 'supplyType', 'e.g., Dry Food, Cage, Dewormer')}
                        {renderInput('Weight or Size', 'weightOrSize', 'e.g., 15kg Bag, Large')}
                    </>
                );

            case 'agroFoodDetails':
                return (
                    <>
                        {category !== 'Foods' &&
                            renderInput(
                                'Commodity Type',
                                'commodityType',
                                'e.g., Maize, Yam, Cocoa, Broilers, Fertilizer'
                            )}

                        {category !== 'Foods' &&
                            renderInput(
                                'Unit of Measurement',
                                'unitOfMeasurement',
                                'e.g., 50kg Bag, Crate, Per Kg, Per Bird'
                            )}

                        {renderInput(
                            'Minimum Order Quantity',
                            'minimumOrderQuantity',
                            'e.g., 5',
                            'numeric'
                        )}

                        {category === 'Foods' &&
                            renderInput(
                                'Harvest / Best Before Date (Optional)',
                                'harvestOrExpiryDate',
                                'e.g., Freshly harvested, Dec 2026'
                            )}

                        <ToggleRow
                            label="Organic Produce"
                            value={details.isOrganic}
                            onValueChange={(v) => onChange('isOrganic', v)}
                        />
                    </>
                );


            case 'kidsBabyDetails':
                return (
                    <>
                        {renderInput('Age Range', 'ageRange', 'e.g., 0-6 Months, 1-3 Years, 5+ Years')}
                        <ChipGroup
                            label="Gender"
                            options={['Boys', 'Girls', 'Unisex']}
                            value={details.gender}
                            onSelect={(v) => onChange('gender', v)}
                        />
                        {renderInput('Material', 'material', 'e.g., BPA-Free Plastic, Cotton, Wood')}
                        <TagArrayInput
                            label="Safety Features"
                            placeholder="e.g., 5-Point Harness, Foldable, Non-Toxic"
                            items={details.safetyFeatures}
                            onUpdate={(arr) => onChange('safetyFeatures', arr)}
                        />
                    </>
                );

            case 'sportsOutdoorDetails':
                return (
                    <>
                        {renderInput('Equipment Subtype', 'equipmentSubtype', 'e.g., Treadmill, Dumbbell, Acoustic Guitar, Mountain Bike')}
                        {renderInput('Weight or Size', 'weightOrSize', 'e.g., 20kg, 26-inch Frame')}
                        {renderInput('Material', 'material', 'e.g., Steel, Aluminum, Mahogany Wood')}
                        <ChipGroup
                            label="Skill Level"
                            options={['Beginner', 'Intermediate', 'Professional', 'All Levels']}
                            value={details.skillLevel}
                            onSelect={(v) => onChange('skillLevel', v)}
                        />
                    </>
                );

            case 'mediaArtDetails':
                return (
                    <>
                        {renderInput('Author or Artist', 'authorOrArtist', 'e.g., Chinua Achebe, Local Artist')}
                        {renderInput('Genre or Style', 'genreOrStyle', 'e.g., Textbook, Novel, Oil Painting, Sculpture')}
                        {renderInput('Format or Medium', 'formatOrMedium', 'e.g., Hardcover, Paperback, Canvas')}
                        {renderInput('Dimensions (Optional)', 'dimensions', 'e.g., 24x36 inches')}
                    </>
                );

            default:
                return null;
        }
    };

    return (
        <View className="mt-3 mb-4 p-3.5 bg-gray-50 rounded-xl border border-gray-200">
            <Text className="text-base font-bold text-gray-900">
                Item Specifications
            </Text>
            <Text className="text-xs text-gray-500 mt-0.5 mb-3.5">
                Add specific details to help buyers find your listing faster
            </Text>
            {renderSectionContent()}
        </View>
    );
};
