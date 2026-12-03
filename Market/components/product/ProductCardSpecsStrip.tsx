import React from 'react';
import { View, Text } from 'react-native';
import { Product } from '../../types';

export interface SpecChip {
    label: string;
    bgClass: string;
    textClass: string;
}

export const getProductCardMeta = (item: Product): {
    imageBadge?: { label: string; bgClass: string };
    specs: SpecChip[];
} => {
    const specs: SpecChip[] = [];
    let imageBadge: { label: string; bgClass: string } | undefined;

    // 1. Cars & Vehicles
    if (item.carDetails) {
        const car = item.carDetails;
        if (car.isRegistered !== undefined) {
            imageBadge = {
                label: car.isRegistered ? 'Registered' : 'Unregistered',
                bgClass: car.isRegistered ? 'bg-emerald-600/90' : 'bg-amber-600/90',
            };
        }
        if (car.yearOfManufacture) specs.push({ label: String(car.yearOfManufacture), bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (car.transmission) specs.push({ label: car.transmission, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        if (car.fuelType) specs.push({ label: car.fuelType, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (car.mileage !== undefined) specs.push({ label: `${Number(car.mileage).toLocaleString()} km`, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (car.engineSize) specs.push({ label: car.engineSize, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (car.exchangePossible) specs.push({ label: 'Exchange', bgClass: 'bg-purple-50', textClass: 'text-purple-700' });
        return { imageBadge, specs };
    }

    // 2. Motorcycles
    if (item.motorcycleDetails) {
        const moto = item.motorcycleDetails;
        if (moto.isRegistered !== undefined) {
            imageBadge = {
                label: moto.isRegistered ? 'Registered' : 'Unregistered',
                bgClass: moto.isRegistered ? 'bg-emerald-600/90' : 'bg-amber-600/90',
            };
        }
        if (moto.yearOfManufacture) specs.push({ label: String(moto.yearOfManufacture), bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (moto.engineCapacityCC) specs.push({ label: `${moto.engineCapacityCC}cc`, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (moto.transmission) specs.push({ label: moto.transmission, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        if (moto.exchangePossible) specs.push({ label: 'Exchange', bgClass: 'bg-purple-50', textClass: 'text-purple-700' });
        return { imageBadge, specs };
    }

    // 3. Property & Real Estate
    if (item.propertyDetails) {
        const prop = item.propertyDetails;
        if (prop.listingType) {
            imageBadge = {
                label: prop.listingType,
                bgClass: prop.listingType === 'For Sale' ? 'bg-blue-600/90' : 'bg-emerald-600/90',
            };
        }
        if (prop.bedrooms !== undefined) specs.push({ label: `${prop.bedrooms} Bed`, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (prop.bathrooms !== undefined) specs.push({ label: `${prop.bathrooms} Bath`, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (prop.furnishingStatus) specs.push({ label: prop.furnishingStatus, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        if (prop.paymentPeriod) specs.push({ label: prop.paymentPeriod, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        return { imageBadge, specs };
    }

    // 4. Land & Plots
    if (item.landDetails) {
        const land = item.landDetails;
        if (land.landType) {
            imageBadge = { label: land.landType, bgClass: 'bg-emerald-600/90' };
        }
        if (land.plotDimensions) specs.push({ label: land.plotDimensions, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (land.numberOfPlots) specs.push({ label: `${land.numberOfPlots} Plot${land.numberOfPlots > 1 ? 's' : ''}`, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (land.isServiced) specs.push({ label: 'Serviced', bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        return { imageBadge, specs };
    }

    // 5. Computing
    if (item.computingDetails) {
        const comp = item.computingDetails;
        if (comp.processor) specs.push({ label: comp.processor, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (comp.ram) specs.push({ label: `${comp.ram} RAM`, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (comp.storageCapacity) specs.push({ label: `${comp.storageCapacity}${comp.storageType ? ` ${comp.storageType}` : ''}`, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        if (comp.exchangePossible) specs.push({ label: 'Exchange', bgClass: 'bg-purple-50', textClass: 'text-purple-700' });
        return { specs };
    }

    // 6. Phones & Tablets
    if (item.mobileDeviceDetails) {
        const mob = item.mobileDeviceDetails;
        if (mob.storageCapacity) specs.push({ label: mob.storageCapacity, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (mob.ram) specs.push({ label: `${mob.ram} RAM`, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (mob.batteryHealth) specs.push({ label: `Bat ${mob.batteryHealth}`, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        if (mob.exchangePossible) specs.push({ label: 'Exchange', bgClass: 'bg-purple-50', textClass: 'text-purple-700' });
        return { specs };
    }

    // 7. TVs, Audio, Cameras, Consoles & Accessories
    if (item.tvAudioDetails) {
        const tv = item.tvAudioDetails;
        if (tv.screenSize) specs.push({ label: tv.screenSize, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (tv.displayTechnology) specs.push({ label: tv.displayTechnology, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (tv.wattage) specs.push({ label: tv.wattage, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        if (tv.isSmartTv) specs.push({ label: 'Smart TV', bgClass: 'bg-purple-50', textClass: 'text-purple-700' });
        return { specs };
    }

    if (item.cameraConsoleDetails) {
        const cc = item.cameraConsoleDetails;
        if (cc.storageCapacity) specs.push({ label: cc.storageCapacity, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (cc.resolution) specs.push({ label: cc.resolution, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (cc.exchangePossible) specs.push({ label: 'Exchange', bgClass: 'bg-purple-50', textClass: 'text-purple-700' });
        return { specs };
    }

    if (item.techAccessoryDetails) {
        const acc = item.techAccessoryDetails;
        if (acc.wattageOrCapacity) specs.push({ label: acc.wattageOrCapacity, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (acc.connectivity) specs.push({ label: acc.connectivity, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        return { specs };
    }

    // 8. Fashion & Beauty
    const apparel = item.clothingDetails || item.dressDetails || item.shirtDetails;
    if (apparel) {
        if ('gender' in apparel && apparel.gender) specs.push({ label: apparel.gender, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (apparel.sizes && apparel.sizes.length > 0) specs.push({ label: `Sizes: ${apparel.sizes.slice(0, 3).join(', ')}`, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (apparel.material) specs.push({ label: apparel.material, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        return { specs };
    }

    if (item.shoeDetails) {
        const shoe = item.shoeDetails;
        if (shoe.gender) specs.push({ label: shoe.gender, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (shoe.sizes && shoe.sizes.length > 0) specs.push({ label: `Sizes: ${shoe.sizes.slice(0, 3).join(', ')}`, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (shoe.upperMaterial) specs.push({ label: shoe.upperMaterial, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        return { specs };
    }

    if (item.bagDetails) {
        const bag = item.bagDetails;
        if (bag.gender) specs.push({ label: bag.gender, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (bag.size) specs.push({ label: bag.size, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (bag.material) specs.push({ label: bag.material, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        return { specs };
    }

    const watch = item.watchDetails || item.watchJewelryDetails;
    if (watch) {
        if (watch.gender) specs.push({ label: watch.gender, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        const watchMaterial =
            'material' in watch
                ? watch.material
                : 'strapMaterial' in watch
                    ? watch.strapMaterial
                    : undefined;
        if (watchMaterial) specs.push({ label: watchMaterial, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        if (watch.movement) specs.push({ label: watch.movement, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        return { specs };
    }



    if (item.beautyFragranceDetails) {
        const beauty = item.beautyFragranceDetails;
        if (beauty.volumeOrWeight) specs.push({ label: beauty.volumeOrWeight, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (beauty.hairLengthOrTexture) specs.push({ label: beauty.hairLengthOrTexture, bgClass: 'bg-purple-50', textClass: 'text-purple-700' });
        if (beauty.targetGender) specs.push({ label: beauty.targetGender, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        return { specs };
    }

    // 9. Home, Appliances & Heavy Equipment
    if (item.applianceDetails) {
        const app = item.applianceDetails;
        if (app.capacity) specs.push({ label: app.capacity, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (app.powerRating) specs.push({ label: app.powerRating, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        return { specs };
    }

    if (item.furnitureHomeDetails) {
        const furn = item.furnitureHomeDetails;
        if (furn.material) specs.push({ label: furn.material, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        if (furn.dimensions) specs.push({ label: furn.dimensions, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        return { specs };
    }
    if (item.heavyEquipmentDetails) {
        const heavy = item.heavyEquipmentDetails;
        if (heavy.yearOfManufacture) specs.push({ label: String(heavy.yearOfManufacture), bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (heavy.powerSource) specs.push({ label: heavy.powerSource, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (heavy.powerRating) specs.push({ label: heavy.powerRating, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        return { specs };
    }

    // 10. Pets, Agro, Health, Kids, Sports & Media
    if (item.petAnimalDetails) {
        const pet = item.petAnimalDetails;
        if (pet.isVaccinated) {
            imageBadge = { label: 'Vaccinated', bgClass: 'bg-emerald-600/90' };
        }
        if (pet.breed) specs.push({ label: pet.breed, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (pet.age) specs.push({ label: pet.age, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (pet.gender) specs.push({ label: pet.gender, bgClass: 'bg-purple-50', textClass: 'text-purple-700' });
        return { imageBadge, specs };
    }

    if (item.agroFoodDetails) {
        const agro = item.agroFoodDetails;
        if (agro.isOrganic) {
            imageBadge = { label: 'Organic', bgClass: 'bg-emerald-600/90' };
        }
        if (agro.unitOfMeasurement) specs.push({ label: agro.unitOfMeasurement, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (agro.minimumOrderQuantity) specs.push({ label: `Min: ${agro.minimumOrderQuantity}`, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        return { imageBadge, specs };
    }

    if (item.kidsBabyDetails) {
        const kids = item.kidsBabyDetails;
        if (kids.ageRange) specs.push({ label: kids.ageRange, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (kids.gender) specs.push({ label: kids.gender, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        return { specs };
    }

    if (item.sportsOutdoorDetails) {
        const sport = item.sportsOutdoorDetails;
        if (sport.weightOrSize) specs.push({ label: sport.weightOrSize, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (sport.skillLevel) specs.push({ label: sport.skillLevel, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        return { specs };
    }

    if (item.mediaArtDetails) {
        const media = item.mediaArtDetails;
        if (media.formatOrMedium) specs.push({ label: media.formatOrMedium, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (media.genreOrStyle) specs.push({ label: media.genreOrStyle, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        return { specs };
    }

    if (item.healthWellnessDetails) {
        const hw = item.healthWellnessDetails;
        if (hw.formOrSize) specs.push({ label: hw.formOrSize, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        if (hw.dosageOrCapacity) specs.push({ label: hw.dosageOrCapacity, bgClass: 'bg-emerald-50', textClass: 'text-emerald-700' });
        return { specs };
    }

    if (item.petSupplyDetails) {
        const ps = item.petSupplyDetails;
        if (ps.targetAnimal) specs.push({ label: ps.targetAnimal, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        if (ps.weightOrSize) specs.push({ label: ps.weightOrSize, bgClass: 'bg-blue-50', textClass: 'text-blue-700' });
        return { specs };
    }

    if (item.vehiclePartDetails) {
        const vp = item.vehiclePartDetails;
        if (vp.isOem) {
            imageBadge = { label: 'OEM Part', bgClass: 'bg-emerald-600/90' };
        }
        if (vp.compatibleMakeAndModel) specs.push({ label: vp.compatibleMakeAndModel, bgClass: 'bg-gray-100', textClass: 'text-gray-700' });
        return { imageBadge, specs };
    }

    return { specs };
};

interface ProductCardSpecsStripProps {
    specs: SpecChip[];
    maxChips?: number;
}

export const ProductCardSpecsStrip: React.FC<ProductCardSpecsStripProps> = ({
    specs,
    maxChips = 4,
}) => {
    if (!specs || specs.length === 0) return null;

    return (
        <View className="flex-row flex-wrap gap-1 mt-1 mb-1">
            {specs.slice(0, maxChips).map((spec, idx) => (
                <View key={idx} className={`${spec.bgClass} px-1.5 py-0.5 rounded`}>
                    <Text className={`text-[9px] font-semibold ${spec.textClass}`} numberOfLines={1}>
                        {spec.label}
                    </Text>
                </View>
            ))}
        </View>
    );
};
