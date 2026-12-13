import { api } from "../lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PromoTierKey } from "../constants/promo/promoConfig";
import { Platform } from "react-native";
import {
    CarDetails,
    ShoeDetails,
    BagDetails,
    WatchDetails,
    DressDetails,
    ShirtDetails,
    ComputingDetails,
    MobileDeviceDetails,
    TvAudioDetails,
    CameraConsoleDetails,
    TechAccessoryDetails,
    MotorcycleDetails,
    VehiclePartDetails,
    HeavyEquipmentDetails,
    PropertyDetails,
    LandDetails,
    ApplianceDetails,
    FurnitureHomeDetails,
    ClothingDetails,
    WatchJewelryDetails,
    BeautyFragranceDetails,
    HealthWellnessDetails,
    PetAnimalDetails,
    PetSupplyDetails,
    AgroFoodDetails,
    KidsBabyDetails,
    SportsOutdoorDetails,
    MediaArtDetails,
    BulkOption,
} from "../types";

interface PickerImage {
    uri: string;
    type?: string;
    name?: string;
    file?: File | Blob;
}

export interface ProductSubschemaFields {
    carDetails?: CarDetails;
    shoeDetails?: ShoeDetails;
    bagDetails?: BagDetails;
    watchDetails?: WatchDetails;
    dressDetails?: DressDetails;
    shirtDetails?: ShirtDetails;
    computingDetails?: ComputingDetails;
    mobileDeviceDetails?: MobileDeviceDetails;
    tvAudioDetails?: TvAudioDetails;
    cameraConsoleDetails?: CameraConsoleDetails;
    techAccessoryDetails?: TechAccessoryDetails;
    motorcycleDetails?: MotorcycleDetails;
    vehiclePartDetails?: VehiclePartDetails;
    heavyEquipmentDetails?: HeavyEquipmentDetails;
    propertyDetails?: PropertyDetails;
    landDetails?: LandDetails;
    applianceDetails?: ApplianceDetails;
    furnitureHomeDetails?: FurnitureHomeDetails;
    clothingDetails?: ClothingDetails;
    watchJewelryDetails?: WatchJewelryDetails;
    beautyFragranceDetails?: BeautyFragranceDetails;
    healthWellnessDetails?: HealthWellnessDetails;
    petAnimalDetails?: PetAnimalDetails;
    petSupplyDetails?: PetSupplyDetails;
    agroFoodDetails?: AgroFoodDetails;
    kidsBabyDetails?: KidsBabyDetails;
    sportsOutdoorDetails?: SportsOutdoorDetails;
    mediaArtDetails?: MediaArtDetails;
}

export interface CreateProductVariables extends ProductSubschemaFields {
    name: string;
    description: string;
    price: number | string;
    maxPrice?: number | string;
    priceType?: "fixed" | "range" | "contact";
    phoneNumber: string;
    whatsappNumber?: string;
    category: string;
    productType: string;
    subSubCategory?: string;
    region: string;
    district: string;
    location: string;
    condition: string;
    conditions?: string[];
    images: PickerImage[];
    warranty?: string;
    brand?: string;
    color?: string;
    delivery?: {
        from?: string;
        to?: string;
    };
    allowsBulk?: boolean;
    bulkOptions?: BulkOption[];
    promoTier?: PromoTierKey;
    promoDays?: number;
    promoAmount?: number;
    promoPaymentReference?: string | null;
}

export const PRODUCT_DETAIL_KEYS: (keyof ProductSubschemaFields)[] = [
    "carDetails",
    "shoeDetails",
    "bagDetails",
    "watchDetails",
    "dressDetails",
    "shirtDetails",
    "computingDetails",
    "mobileDeviceDetails",
    "tvAudioDetails",
    "cameraConsoleDetails",
    "techAccessoryDetails",
    "motorcycleDetails",
    "vehiclePartDetails",
    "heavyEquipmentDetails",
    "propertyDetails",
    "landDetails",
    "applianceDetails",
    "furnitureHomeDetails",
    "clothingDetails",
    "watchJewelryDetails",
    "beautyFragranceDetails",
    "healthWellnessDetails",
    "petAnimalDetails",
    "petSupplyDetails",
    "agroFoodDetails",
    "kidsBabyDetails",
    "sportsOutdoorDetails",
    "mediaArtDetails",
];

const uriToWebFile = async (uri: string, fileName: string, mimeType: string): Promise<File> => {
    if (uri.startsWith("data:")) {
        const [header, base64Data] = uri.split(",");
        const detectedMime = header.match(/:(.*?);/)?.[1] || mimeType;
        const byteString = atob(base64Data);
        const bytes = new Uint8Array(byteString.length);
        for (let i = 0; i < byteString.length; i++) {
            bytes[i] = byteString.charCodeAt(i);
        }
        return new File([bytes], fileName, { type: detectedMime });
    }
    const res = await fetch(uri);
    const blob = await res.blob();
    return new File([blob], fileName, { type: blob.type || mimeType });
};

export const useCreateProduct = () => {
    const queryClient = useQueryClient();

    const createProductMutation = useMutation({
        mutationFn: async (data: CreateProductVariables) => {
            const formData = new FormData();

            formData.append("name", data.name);
            formData.append("description", data.description);
            formData.append("price", String(data.price));
            if (data.maxPrice !== undefined && data.maxPrice !== "") {
                formData.append("maxPrice", String(data.maxPrice));
            }
            if (data.priceType) {
                formData.append("priceType", data.priceType);
            }
            formData.append("phoneNumber", data.phoneNumber);
            if (data.whatsappNumber) {
                formData.append("whatsappNumber", data.whatsappNumber);
            }
            formData.append("category", data.category);
            formData.append("productType", data.productType);
            if (data.subSubCategory) {
                formData.append("subSubCategory", data.subSubCategory);
            }
            formData.append("region", data.region);
            formData.append("district", data.district);
            formData.append("location", data.location);
            formData.append("condition", data.condition);
            if (data.conditions && data.conditions.length > 0) {
                formData.append("conditions", JSON.stringify(data.conditions));
            }

            if (data.warranty) formData.append("warranty", data.warranty);
            if (data.brand) formData.append("brand", data.brand);
            if (data.color) formData.append("color", data.color);

            // Promo & Paystack Verification Fields
            if (data.promoTier && data.promoTier !== "none") {
                formData.append("promoTier", data.promoTier);
                if (data.promoDays) {
                    formData.append("promoDays", String(data.promoDays));
                }
                if (data.promoAmount !== undefined) {
                    formData.append("promoAmount", String(data.promoAmount));
                }
                if (data.promoPaymentReference) {
                    formData.append("promoPaymentReference", data.promoPaymentReference);
                }
            }

            // Automatically append whichever subschema is populated
            for (const key of PRODUCT_DETAIL_KEYS) {
                const detailValue = data[key];
                if (detailValue && Object.keys(detailValue).length > 0) {
                    formData.append(key, JSON.stringify(detailValue));
                }
            }

            if (data.delivery) {
                formData.append("delivery", JSON.stringify(data.delivery));
            }

            // Bulk / Wholesale Options
            if (data.allowsBulk && data.bulkOptions && data.bulkOptions.length > 0) {
                formData.append("allowsBulk", "true");
                formData.append("bulkOptions", JSON.stringify(data.bulkOptions));
            } else {
                formData.append("allowsBulk", "false");
            }

            for (let index = 0; index < data.images.length; index++) {
                const img = data.images[index];
                const fileType = img.type || "image/jpeg";
                const fileName = img.name || `image_${index}_${Date.now()}.jpg`;

                if (Platform.OS === "web") {
                    const webFile =
                        img.file instanceof File
                            ? img.file
                            : await uriToWebFile(img.uri, fileName, fileType);
                    formData.append("images", webFile, fileName);
                } else {
                    formData.append("images", {
                        uri: img.uri,
                        type: fileType,
                        name: fileName,
                    } as any);
                }
            }

            const response = await api.post("/products", formData, {
                headers:
                    Platform.OS === "web"
                        ? { "Content-Type": undefined }
                        : { "Content-Type": "multipart/form-data" },
                transformRequest: Platform.OS === "web" ? (d) => d : undefined,
            });

            return response.data;
        },
        onSuccess: async (response) => {
            const newProduct = response?.product;

            if (newProduct) {
                queryClient.setQueryData(["products", "my-listings"], (old: any) => {
                    if (!old?.products) return old;
                    return {
                        ...old,
                        products: [newProduct, ...old.products],
                    };
                });

                queryClient.setQueryData(["my-all-ads"], (old: any) => {
                    if (!old?.products) return old;
                    return {
                        ...old,
                        products: [newProduct, ...old.products],
                    };
                });
            }

            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["products"] }),
                queryClient.invalidateQueries({ queryKey: ["products", "my-listings"] }),
                queryClient.invalidateQueries({ queryKey: ["my-all-ads"] }),
            ]);
        },
    });

    return {
        createProductAsync: createProductMutation.mutateAsync,
        isCreatingProduct: createProductMutation.isPending,
    };
};




// import { api } from "../lib/api";
// import { useMutation, useQueryClient } from "@tanstack/react-query";
// import { PromoTierKey } from "../constants/promo/promoConfig";
// import { Platform } from "react-native";
// import {
//     CarDetails,
//     ShoeDetails,
//     BagDetails,
//     WatchDetails,
//     DressDetails,
//     ShirtDetails,
//     ComputingDetails,
//     MobileDeviceDetails,
//     TvAudioDetails,
//     CameraConsoleDetails,
//     TechAccessoryDetails,
//     MotorcycleDetails,
//     VehiclePartDetails,
//     HeavyEquipmentDetails,
//     PropertyDetails,
//     LandDetails,
//     ApplianceDetails,
//     FurnitureHomeDetails,
//     ClothingDetails,
//     WatchJewelryDetails,
//     BeautyFragranceDetails,
//     HealthWellnessDetails,
//     PetAnimalDetails,
//     PetSupplyDetails,
//     AgroFoodDetails,
//     KidsBabyDetails,
//     SportsOutdoorDetails,
//     MediaArtDetails,
//     BulkOption,
// } from "../types";



// interface PickerImage {
//     uri: string;
//     type?: string;
//     name?: string;
//     file?: File | Blob;
// }

// export interface ProductSubschemaFields {
//     carDetails?: CarDetails;
//     shoeDetails?: ShoeDetails;
//     bagDetails?: BagDetails;
//     watchDetails?: WatchDetails;
//     dressDetails?: DressDetails;
//     shirtDetails?: ShirtDetails;
//     computingDetails?: ComputingDetails;
//     mobileDeviceDetails?: MobileDeviceDetails;
//     tvAudioDetails?: TvAudioDetails;
//     cameraConsoleDetails?: CameraConsoleDetails;
//     techAccessoryDetails?: TechAccessoryDetails;
//     motorcycleDetails?: MotorcycleDetails;
//     vehiclePartDetails?: VehiclePartDetails;
//     heavyEquipmentDetails?: HeavyEquipmentDetails;
//     propertyDetails?: PropertyDetails;
//     landDetails?: LandDetails;
//     applianceDetails?: ApplianceDetails;
//     furnitureHomeDetails?: FurnitureHomeDetails;
//     clothingDetails?: ClothingDetails;
//     watchJewelryDetails?: WatchJewelryDetails;
//     beautyFragranceDetails?: BeautyFragranceDetails;
//     healthWellnessDetails?: HealthWellnessDetails;
//     petAnimalDetails?: PetAnimalDetails;
//     petSupplyDetails?: PetSupplyDetails;
//     agroFoodDetails?: AgroFoodDetails;
//     kidsBabyDetails?: KidsBabyDetails;
//     sportsOutdoorDetails?: SportsOutdoorDetails;
//     mediaArtDetails?: MediaArtDetails;
// }

// export interface CreateProductVariables extends ProductSubschemaFields {
//     name: string;
//     description: string;
//     price: number | string;
//     maxPrice?: number | string;
//     priceType?: "fixed" | "range" | "contact";
//     phoneNumber: string;
//     whatsappNumber?: string;
//     category: string;
//     productType: string;
//     subSubCategory?: string;
//     region: string;
//     district: string;
//     location: string;
//     condition: string;
//     conditions?: string[];
//     images: PickerImage[];
//     warranty?: string;
//     brand?: string;
//     color?: string;
//     delivery?: {
//         from?: string;
//         to?: string;
//     };
//     allowsBulk?: boolean;
//     bulkOptions?: BulkOption[];
//     promoTier?: PromoTierKey;
//     promoDays?: number;
//     promoAmount?: number;
//     promoPaymentReference?: string | null;
// }

// export const PRODUCT_DETAIL_KEYS: (keyof ProductSubschemaFields)[] = [
//     "carDetails",
//     "shoeDetails",
//     "bagDetails",
//     "watchDetails",
//     "dressDetails",
//     "shirtDetails",
//     "computingDetails",
//     "mobileDeviceDetails",
//     "tvAudioDetails",
//     "cameraConsoleDetails",
//     "techAccessoryDetails",
//     "motorcycleDetails",
//     "vehiclePartDetails",
//     "heavyEquipmentDetails",
//     "propertyDetails",
//     "landDetails",
//     "applianceDetails",
//     "furnitureHomeDetails",
//     "clothingDetails",
//     "watchJewelryDetails",
//     "beautyFragranceDetails",
//     "healthWellnessDetails",
//     "petAnimalDetails",
//     "petSupplyDetails",
//     "agroFoodDetails",
//     "kidsBabyDetails",
//     "sportsOutdoorDetails",
//     "mediaArtDetails",
// ];

// export const useCreateProduct = () => {
//     const queryClient = useQueryClient();

//     const createProductMutation = useMutation({
//         mutationFn: async (data: CreateProductVariables) => {
//             const formData = new FormData();

//             formData.append("name", data.name);
//             formData.append("description", data.description);
//             formData.append("price", String(data.price));
//             if (data.maxPrice !== undefined && data.maxPrice !== "") {
//                 formData.append("maxPrice", String(data.maxPrice));
//             }
//             if (data.priceType) {
//                 formData.append("priceType", data.priceType);
//             }
//             formData.append("phoneNumber", data.phoneNumber);
//             if (data.whatsappNumber) {
//                 formData.append("whatsappNumber", data.whatsappNumber);
//             }
//             formData.append("category", data.category);
//             formData.append("productType", data.productType);
//             if (data.subSubCategory) {
//                 formData.append("subSubCategory", data.subSubCategory);
//             }
//             formData.append("region", data.region);
//             formData.append("district", data.district);
//             formData.append("location", data.location);
//             formData.append("condition", data.condition);
//             if (data.conditions && data.conditions.length > 0) {
//                 formData.append("conditions", JSON.stringify(data.conditions));
//             }

//             if (data.warranty) formData.append("warranty", data.warranty);
//             if (data.brand) formData.append("brand", data.brand);
//             if (data.color) formData.append("color", data.color);

//             // Promo & Paystack Verification Fields
//             if (data.promoTier && data.promoTier !== "none") {
//                 formData.append("promoTier", data.promoTier);
//                 if (data.promoDays) {
//                     formData.append("promoDays", String(data.promoDays));
//                 }
//                 if (data.promoAmount !== undefined) {
//                     formData.append("promoAmount", String(data.promoAmount));
//                 }
//                 if (data.promoPaymentReference) {
//                     formData.append("promoPaymentReference", data.promoPaymentReference);
//                 }
//             }

//             // Automatically append whichever subschema is populated
//             for (const key of PRODUCT_DETAIL_KEYS) {
//                 const detailValue = data[key];
//                 if (detailValue && Object.keys(detailValue).length > 0) {
//                     formData.append(key, JSON.stringify(detailValue));
//                 }
//             }

//             if (data.delivery) {
//                 formData.append("delivery", JSON.stringify(data.delivery));
//             }

//             // Bulk / Wholesale Options
//             if (data.allowsBulk && data.bulkOptions && data.bulkOptions.length > 0) {
//                 formData.append("allowsBulk", "true");
//                 formData.append("bulkOptions", JSON.stringify(data.bulkOptions));
//             } else {
//                 formData.append("allowsBulk", "false");
//             }



//             for (let index = 0; index < data.images.length; index++) {
//                 const img = data.images[index];
//                 const fileType = img.type || "image/jpeg";
//                 const fileName = img.name || `image_${index}_${Date.now()}.jpg`;

//                 if (Platform.OS === "web") {
//                     if (img.file instanceof File || img.file instanceof Blob) {
//                         formData.append("images", img.file, fileName);
//                     } else if (img.uri) {
//                         // Fallback: convert blob: or data: URI into a real Blob
//                         const res = await fetch(img.uri);
//                         const blob = await res.blob();
//                         formData.append("images", blob, fileName);
//                     }
//                 } else {
//                     formData.append("images", {
//                         uri: img.uri,
//                         type: fileType,
//                         name: fileName,
//                     } as any);
//                 }
//             }
//             const response = await api.post("/products", formData, {
//                 headers:
//                     Platform.OS === "web"
//                         ? { "Content-Type": undefined }
//                         : { "Content-Type": "multipart/form-data" },
//                 transformRequest: Platform.OS === "web" ? (d) => d : undefined,
//             });


//             return response.data;

//         },

//         onSuccess: async (response) => {
//             const newProduct = response?.product;

//             if (newProduct) {
//                 queryClient.setQueryData(["products", "my-listings"], (old: any) => {
//                     if (!old?.products) return old;
//                     return {
//                         ...old,
//                         products: [newProduct, ...old.products],
//                     };
//                 });

//                 queryClient.setQueryData(["my-all-ads"], (old: any) => {
//                     if (!old?.products) return old;
//                     return {
//                         ...old,
//                         products: [newProduct, ...old.products],
//                     };
//                 });
//             }

//             await Promise.all([
//                 queryClient.invalidateQueries({ queryKey: ["products"] }),
//                 queryClient.invalidateQueries({ queryKey: ["products", "my-listings"] }),
//                 queryClient.invalidateQueries({ queryKey: ["my-all-ads"] }),
//             ]);
//         },
//     });

//     return {
//         createProductAsync: createProductMutation.mutateAsync,
//         isCreatingProduct: createProductMutation.isPending,
//         isErrorCreating: createProductMutation.isError,
//         errorCreating: createProductMutation.error,
//     };
// };
