import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../../types';

interface SpecRow {
  label: string;
  value: string;
  valueColorClass?: string;
}

interface SpecArrayGroup {
  label: string;
  items: string[];
}

const extractAllProductSpecs = (
  product: Product
): {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  rows: SpecRow[];
  arrays: SpecArrayGroup[];
} => {
  let title = 'Item Specifications';
  let icon: keyof typeof Ionicons.glyphMap = 'list-outline';
  const rows: SpecRow[] = [];
  const arrays: SpecArrayGroup[] = [];

  const addRow = (label: string, val: any, valueColorClass?: string) => {
    if (val === undefined || val === null || val === '') return;
    if (typeof val === 'boolean') {
      rows.push({
        label,
        value: val ? 'Yes' : 'No',
        valueColorClass: val ? 'text-emerald-600' : 'text-gray-700',
      });
    } else {
      rows.push({ label, value: String(val), valueColorClass });
    }
  };

  const addArray = (label: string, arr?: string[]) => {
    if (Array.isArray(arr) && arr.length > 0) {
      arrays.push({ label, items: arr });
    }
  };

  // 1. Cars & Vehicles
  if (product.carDetails) {
    title = 'Vehicle Specifications';
    icon = 'car-sport-outline';
    const c = product.carDetails;
    addRow('Model', c.model);
    addRow('Year of Manufacture', c.yearOfManufacture);
    addRow('Fuel Type', c.fuelType);
    addRow('Transmission', c.transmission);
    if (c.mileage !== undefined) addRow('Mileage', `${Number(c.mileage).toLocaleString()} km`);
    addRow('Engine Size', c.engineSize);
    if (c.isRegistered !== undefined) {
      addRow(
        'Registration',
        c.isRegistered ? 'Registered' : 'Unregistered',
        c.isRegistered ? 'text-emerald-600' : 'text-amber-600'
      );
    }
    if (c.exchangePossible) addRow('Exchange Possible', 'Yes', 'text-purple-600');
    addArray('Key Features', c.keyFeatures);
  }

  // 2. Motorcycles
  if (product.motorcycleDetails) {
    title = 'Motorcycle Specifications';
    icon = 'bicycle-outline';
    const m = product.motorcycleDetails;
    addRow('Model', m.model);
    addRow('Year of Manufacture', m.yearOfManufacture);
    if (m.engineCapacityCC !== undefined) addRow('Engine Capacity', `${m.engineCapacityCC} cc`);
    addRow('Transmission', m.transmission);
    if (m.mileage !== undefined) addRow('Mileage', `${Number(m.mileage).toLocaleString()} km`);
    if (m.isRegistered !== undefined) {
      addRow(
        'Registration',
        m.isRegistered ? 'Registered' : 'Unregistered',
        m.isRegistered ? 'text-emerald-600' : 'text-amber-600'
      );
    }
    if (m.exchangePossible) addRow('Exchange Possible', 'Yes', 'text-purple-600');
  }

  // 3. Vehicle Parts
  if (product.vehiclePartDetails) {
    title = 'Part Specifications';
    icon = 'construct-outline';
    const v = product.vehiclePartDetails;
    addRow('Part Category', v.partCategory);
    addRow('Compatible Make & Model', v.compatibleMakeAndModel);
    addRow('Part Number', v.partNumber);
    addRow('Original OEM Part', v.isOem);
  }

  // 4. Computing
  if (product.computingDetails) {
    title = 'Computer Specifications';
    icon = 'laptop-outline';
    const comp = product.computingDetails;
    addRow('Device Type', comp.deviceType);
    addRow('Model', comp.model);
    addRow('Processor', comp.processor);
    addRow('RAM', comp.ram);
    addRow('Storage Capacity', comp.storageCapacity);
    addRow('Storage Type', comp.storageType);
    addRow('Screen Size', comp.screenSize);
    addRow('Graphics Card', comp.graphicsCard);
    addRow('Operating System', comp.operatingSystem);
    addRow('Battery Health', comp.batteryHealth);
    if (comp.exchangePossible) addRow('Exchange Possible', 'Yes', 'text-purple-600');
  }

  // 5. Mobile Devices
  if (product.mobileDeviceDetails) {
    title = 'Device Specifications';
    icon = 'phone-portrait-outline';
    const mob = product.mobileDeviceDetails;
    addRow('Model', mob.model);
    addRow('Storage Capacity', mob.storageCapacity);
    addRow('RAM', mob.ram);
    addRow('Screen Size', mob.screenSize);
    addRow('Battery Health', mob.batteryHealth);
    addRow('SIM Type', mob.simType);
    addRow('Network', mob.network);
    addRow('Factory Unlocked', mob.isUnlocked);
    addRow('Box & Accessories', mob.hasBoxAndAccessories);
    if (mob.exchangePossible) addRow('Exchange Possible', 'Yes', 'text-purple-600');
  }

  // 6. TV & Audio
  if (product.tvAudioDetails) {
    title = 'Audio & Display Specifications';
    icon = 'tv-outline';
    const tv = product.tvAudioDetails;
    addRow('Model', tv.model);
    addRow('Screen Size', tv.screenSize);
    addRow('Display Technology', tv.displayTechnology);
    addRow('Smart TV', tv.isSmartTv);
    addRow('Wattage', tv.wattage);
    addRow('Channels', tv.channels);
    addArray('Connectivity', tv.connectivity);
  }

  // 7. Cameras & Consoles
  if (product.cameraConsoleDetails) {
    title = 'Device Specifications';
    icon = 'camera-outline';
    const cc = product.cameraConsoleDetails;
    addRow('Model', cc.model);
    addRow('Resolution', cc.resolution);
    addRow('Storage Capacity', cc.storageCapacity);
    if (cc.exchangePossible) addRow('Exchange Possible', 'Yes', 'text-purple-600');
    addArray('Included Accessories', cc.includedAccessories);
  }

  // 8. Tech Accessories
  if (product.techAccessoryDetails) {
    title = 'Accessory Specifications';
    icon = 'hardware-chip-outline';
    const acc = product.techAccessoryDetails;
    addRow('Accessory Type', acc.accessoryType);
    addRow('Compatible With', acc.compatibleWith);
    addRow('Connectivity', acc.connectivity);
    addRow('Wattage / Capacity', acc.wattageOrCapacity);
  }

  // 9. Property & Real Estate
  if (product.propertyDetails) {
    title = 'Property Specifications';
    icon = 'home-outline';
    const p = product.propertyDetails;
    addRow('Listing Type', p.listingType, 'text-emerald-600');
    addRow('Property Subtype', p.propertySubtype);
    addRow('Bedrooms', p.bedrooms);
    addRow('Bathrooms', p.bathrooms);
    addRow('Furnishing Status', p.furnishingStatus);
    if (p.floorAreaSqm !== undefined) addRow('Floor Area', `${p.floorAreaSqm} sqm`);
    addRow('Payment Period', p.paymentPeriod);
    addRow('Negotiable', p.isNegotiable);
    addArray('Amenities', p.amenities);
  }

  // 10. Land & Plots
  if (product.landDetails) {
    title = 'Land & Plot Specifications';
    icon = 'map-outline';
    const l = product.landDetails;
    addRow('Land Type', l.landType, 'text-emerald-600');
    addRow('Plot Dimensions', l.plotDimensions);
    addRow('Number of Plots', l.numberOfPlots);
    addRow('Documentation', l.documentationType);
    addRow('Serviced (Water/Power)', l.isServiced);
    addRow('Negotiable', l.isNegotiable);
  }

  // 11. Fashion & Beauty
  if (product.clothingDetails) {
    title = 'Apparel Specifications';
    icon = 'shirt-outline';
    const cl = product.clothingDetails;
    addRow('Gender', cl.gender);
    addRow('Clothing Type', cl.clothingType);
    addRow('Fit', cl.fit);
    addRow('Material', cl.material);
    addRow('Occasion', cl.occasion);
    addArray('Available Sizes', cl.sizes);
  }

  if (product.dressDetails) {
    title = 'Dress Specifications';
    icon = 'shirt-outline';
    const dr = product.dressDetails;
    addRow('Dress Style', dr.dressStyle);
    addRow('Length', dr.length);
    addRow('Sleeve Length', dr.sleeveLength);
    addRow('Neckline', dr.neckline);
    addRow('Material', dr.material);
    addRow('Occasion', dr.occasion);
    addArray('Available Sizes', dr.sizes);
  }

  if (product.shirtDetails) {
    title = 'Shirt Specifications';
    icon = 'shirt-outline';
    const sh = product.shirtDetails;
    addRow('Gender', sh.gender);
    addRow('Shirt Type', sh.shirtType);
    addRow('Fit', sh.fit);
    addRow('Sleeve Length', sh.sleeveLength);
    addRow('Collar Type', sh.collarType);
    addRow('Material', sh.material);
    addRow('Pattern', sh.pattern);
    addArray('Available Sizes', sh.sizes);
  }

  if (product.shoeDetails) {
    title = 'Footwear Specifications';
    icon = 'footsteps-outline';
    const s = product.shoeDetails;
    addRow('Gender', s.gender);
    addRow('Shoe Type', s.shoeType);
    addRow('Upper Material', s.upperMaterial);
    addRow('Sole Material', s.soleMaterial);
    addRow('Closure Type', s.closureType);
    addRow('Heel Height', s.heelHeight);
    addArray('Available Sizes', s.sizes);
  }

  if (product.bagDetails) {
    title = 'Bag Specifications';
    icon = 'bag-handle-outline';
    const b = product.bagDetails;
    addRow('Gender', b.gender);
    addRow('Bag Type', b.bagType);
    addRow('Material', b.material);
    addRow('Size', b.size);
    addRow('Closure Type', b.closureType);
    addRow('Compartments', b.compartments);
    addRow('Water Resistant', b.isWaterResistant);
  }

  if (product.watchDetails) {
    title = 'Watch Specifications';
    icon = 'watch-outline';
    const w = product.watchDetails;
    addRow('Gender', w.gender);
    addRow('Watch Type', w.watchType);
    addRow('Movement', w.movement);
    addRow('Strap Material', w.strapMaterial);
    addRow('Case Material', w.caseMaterial);
    addRow('Dial Color', w.dialColor);
    addRow('Water Resistance', w.waterResistance);
    addArray('Features', w.features);
  }

  if (product.watchJewelryDetails) {
    title = 'Watch & Jewelry Specifications';
    icon = 'diamond-outline';
    const wj = product.watchJewelryDetails;
    addRow('Gender', wj.gender);
    addRow('Item Type', wj.itemType);
    addRow('Material', wj.material);
    addRow('Movement', wj.movement);
    addRow('Water Resistance', wj.waterResistance);
  }

    if (product.beautyFragranceDetails) {
    title = 'Product Specifications';
    icon = 'sparkles-outline';
    const bf = product.beautyFragranceDetails;
    addRow('Product Subtype', bf.productSubtype);
    addRow('Target Gender', bf.targetGender);
    addRow('Volume / Weight', bf.volumeOrWeight);
    addRow('Hair Length / Texture', bf.hairLengthOrTexture);
    addRow('Skin / Hair Type', bf.skinOrHairType);
    addRow('Scent Notes', bf.scentNotes);
  }

  // 12. Home, Appliances & Heavy Equipment
  if (product.applianceDetails) {
    title = 'Appliance Specifications';
    icon = 'flash-outline';
    const ap = product.applianceDetails;
    addRow('Appliance Type', ap.applianceType);
    addRow('Model', ap.model);
    addRow('Capacity', ap.capacity);
    addRow('Power Rating', ap.powerRating);
    addRow('Energy Rating', ap.energyRating);
  }

  if (product.furnitureHomeDetails) {
    title = 'Item Specifications';
    icon = 'bed-outline';
    const fn = product.furnitureHomeDetails;
    addRow('Item Type', fn.itemType);
    addRow('Material', fn.material);
    addRow('Dimensions', fn.dimensions);
    addRow('Room Type', fn.roomType);
  }

  if (product.heavyEquipmentDetails) {
    title = 'Equipment Specifications';
    icon = 'construct-outline';
    const he = product.heavyEquipmentDetails;
    addRow('Equipment Type', he.equipmentType);
    addRow('Model', he.model);
    addRow('Year of Manufacture', he.yearOfManufacture);
    addRow('Power Source', he.powerSource);
    addRow('Power Rating', he.powerRating);
    if (he.operatingHours !== undefined) addRow('Operating Hours', `${he.operatingHours} hrs`);
    addRow('Voltage', he.voltage);
  }

  // 13. Health, Pets, Agro, Kids, Sports & Media
  if (product.healthWellnessDetails) {
    title = 'Product Specifications';
    icon = 'fitness-outline';
    const hw = product.healthWellnessDetails;
    addRow('Item Subtype', hw.itemSubtype);
    addRow('Form / Size', hw.formOrSize);
    addRow('Dosage / Capacity', hw.dosageOrCapacity);
  }

  if (product.petAnimalDetails) {
    title = 'Animal Details';
    icon = 'paw-outline';
    const pa = product.petAnimalDetails;
    addRow('Breed', pa.breed);
    addRow('Age', pa.age);
    addRow('Gender', pa.gender);
    addRow('Vaccinated', pa.isVaccinated);
    addRow('Pedigree Papers', pa.hasPedigreePapers);
  }

  if (product.petSupplyDetails) {
    title = 'Supply Specifications';
    icon = 'paw-outline';
    const ps = product.petSupplyDetails;
    addRow('Target Animal', ps.targetAnimal);
    addRow('Supply Type', ps.supplyType);
    addRow('Weight / Size', ps.weightOrSize);
  }

  if (product.agroFoodDetails) {
    title = 'Commodity Specifications';
    icon = 'leaf-outline';
    const ag = product.agroFoodDetails;
    addRow('Commodity Type', ag.commodityType);
    addRow('Unit of Measurement', ag.unitOfMeasurement);
    addRow('Minimum Order Qty', ag.minimumOrderQuantity);
    addRow('Organic', ag.isOrganic);
  }

  if (product.kidsBabyDetails) {
    title = 'Kids & Baby Specifications';
    icon = 'happy-outline';
    const kb = product.kidsBabyDetails;
    addRow('Age Range', kb.ageRange);
    addRow('Gender', kb.gender);
    addRow('Material', kb.material);
    addArray('Safety Features', kb.safetyFeatures);
  }

  if (product.sportsOutdoorDetails) {
    title = 'Gear Specifications';
    icon = 'basketball-outline';
    const sp = product.sportsOutdoorDetails;
    addRow('Equipment Subtype', sp.equipmentSubtype);
    addRow('Weight / Size', sp.weightOrSize);
    addRow('Material', sp.material);
    addRow('Skill Level', sp.skillLevel);
  }

  if (product.mediaArtDetails) {
    title = 'Details';
    icon = 'book-outline';
    const ma = product.mediaArtDetails;
    addRow('Author / Artist', ma.authorOrArtist);
    addRow('Genre / Style', ma.genreOrStyle);
    addRow('Format / Medium', ma.formatOrMedium);
    addRow('Dimensions', ma.dimensions);
    addRow('Publication Year', ma.publicationYear);
  }

  return { title, icon, rows, arrays };
};

interface ProductSpecificationsCardProps {
  product: Product;
}

export const ProductSpecificationsCard: React.FC<ProductSpecificationsCardProps> = ({
  product,
}) => {
  const { title, icon, rows, arrays } = extractAllProductSpecs(product);

  if (rows.length === 0 && arrays.length === 0) return null;

  return (
    <View className="bg-gray-50 border border-gray-200/80 rounded-2xl p-4 mb-6">
      <View className="flex-row items-center gap-2 mb-3">
        <Ionicons name={icon} size={20} color="#16A34A" />
        <Text className="text-gray-900 text-base font-bold">{title}</Text>
      </View>

      {/* 2-Column Mini-Card Grid */}
      {rows.length > 0 && (
        <View className="flex-row flex-wrap gap-2.5">
          {rows.map((row, index) => (
            <View
              key={`${row.label}-${index}`}
              className="w-[48%] bg-white border border-gray-100 rounded-xl p-3"
            >
              <Text className="text-[11px] text-gray-400 font-medium">
                {row.label}
              </Text>
              <Text
                className={`text-sm font-bold mt-0.5 ${
                  row.valueColorClass || 'text-gray-900'
                }`}
              >
                {row.value}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Array Pill Lists (Key Features, Amenities, Sizes, Accessories) */}
      {arrays.map((group, gIdx) => (
        <View
          key={`${group.label}-${gIdx}`}
          className="mt-3 pt-3 border-t border-gray-200/70"
        >
          <Text className="text-[11px] text-gray-400 font-medium mb-2">
            {group.label}
          </Text>
          <View className="flex-row flex-wrap gap-1.5">
            {group.items.map((item, idx) => (
              <View
                key={`${item}-${idx}`}
                className="bg-white border border-gray-200 px-2.5 py-1 rounded-full"
              >
                <Text className="text-xs font-semibold text-gray-800">
                  {item}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
};
