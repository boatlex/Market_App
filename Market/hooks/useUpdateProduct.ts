import { Platform } from "react-native";
import { api } from "../lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PromoTierKey } from "../constants/promo/promoConfig";
import {
    ProductSubschemaFields,
    PRODUCT_DETAIL_KEYS,
} from "./usecreateProduct";
import { BulkOption } from "../types";

interface PickerImage {
    uri: string;
    type?: string;
    name?: string;
    file?: File | Blob;
}

export interface UpdateProductVariables extends ProductSubschemaFields {
    productId: string;
    name?: string;
    description?: string;
    price?: number | string;
    maxPrice?: number | string;
    priceType?: "fixed" | "range" | "contact";
    phoneNumber?: string;
    whatsappNumber?: string;
    category?: string;
    productType?: string;
    subSubCategory?: string;
    condition?: string;
    conditions?: string[];
    region?: string;
    district?: string;
    location?: string;
    images?: PickerImage[];
    existingImages?: string[];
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

export const useUpdateProduct = () => {
    const queryClient = useQueryClient();

    const updateProductMutation = useMutation({
        mutationFn: async ({ productId, ...data }: UpdateProductVariables) => {
            const formData = new FormData();

            if (data.name) formData.append("name", data.name);
            if (data.description) formData.append("description", data.description);
            if (data.price !== undefined) formData.append("price", String(data.price));
            if (data.maxPrice !== undefined) {
                formData.append("maxPrice", String(data.maxPrice));
            }
            if (data.priceType) {
                formData.append("priceType", data.priceType);
            }
            if (data.phoneNumber) formData.append("phoneNumber", data.phoneNumber);
            if (data.whatsappNumber !== undefined) {
                formData.append("whatsappNumber", data.whatsappNumber || "");
            }
            if (data.category) formData.append("category", data.category);
            if (data.productType) formData.append("productType", data.productType);
            if (data.subSubCategory !== undefined) {
                formData.append("subSubCategory", data.subSubCategory);
            }
            if (data.condition) formData.append("condition", data.condition);
            if (data.conditions && data.conditions.length > 0) {
                formData.append("conditions", JSON.stringify(data.conditions));
            }
            if (data.region) formData.append("region", data.region);
            if (data.district) formData.append("district", data.district);
            if (data.location) formData.append("location", data.location);

            if (data.warranty !== undefined) formData.append("warranty", data.warranty);
            if (data.brand !== undefined) formData.append("brand", data.brand);
            if (data.color !== undefined) formData.append("color", data.color);

            // Promo & Paystack Verification Fields
            if (data.promoTier !== undefined) {
                formData.append("promoTier", data.promoTier);
                if (data.promoTier !== "none") {
                    if (data.promoDays !== undefined) {
                        formData.append("promoDays", String(data.promoDays));
                    }
                    if (data.promoAmount !== undefined) {
                        formData.append("promoAmount", String(data.promoAmount));
                    }
                    if (data.promoPaymentReference) {
                        formData.append("promoPaymentReference", data.promoPaymentReference);
                    }
                }
            }

            // Serialize whichever detail subschema was updated
            for (const key of PRODUCT_DETAIL_KEYS) {
                const detailValue = data[key];
                if (detailValue !== undefined) {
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

            if (data.existingImages) {
                formData.append("existingImages", JSON.stringify(data.existingImages));
            }

            if (data.images && data.images.length > 0) {
                for (let index = 0; index < data.images.length; index++) {
                    const img = data.images[index];
                    const fileType = img.type || "image/jpeg";
                    const fileName = img.name || `update_${index}_${Date.now()}.jpg`;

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
            }

            const response = await api.put(`/products/${productId}`, formData, {
                headers:
                    Platform.OS === "web"
                        ? { "Content-Type": undefined }
                        : { "Content-Type": "multipart/form-data" },
                transformRequest: Platform.OS === "web" ? (d) => d : undefined,
            });

            return response.data;
        },
        onSuccess: async (response, variables) => {
            const updatedProduct = response?.product;

            if (updatedProduct) {
                // 1. Immediately update the single product detail cache
                queryClient.setQueryData(["products", variables.productId], updatedProduct);

                // 2. Immediately replace the updated item in my-listings cache
                queryClient.setQueryData(["products", "my-listings"], (old: any) => {
                    if (!old?.products) return old;
                    return {
                        ...old,
                        products: old.products.map((p: any) =>
                            String(p._id) === String(updatedProduct._id) ? updatedProduct : p
                        ),
                    };
                });

                // 3. Immediately replace the updated item in my-all-ads cache
                queryClient.setQueryData(["my-all-ads"], (old: any) => {
                    if (!old?.products) return old;
                    return {
                        ...old,
                        products: old.products.map((p: any) =>
                            String(p._id) === String(updatedProduct._id) ? updatedProduct : p
                        ),
                    };
                });
            }

            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["products"] }),
                queryClient.invalidateQueries({ queryKey: ["products", variables.productId] }),
                queryClient.invalidateQueries({ queryKey: ["products", "my-listings"] }),
                queryClient.invalidateQueries({ queryKey: ["my-all-ads"] }),
                queryClient.invalidateQueries({ queryKey: ["promo-quota"] }),
                queryClient.invalidateQueries({ queryKey: ["unconsumed-promo"] }),
                queryClient.invalidateQueries({ queryKey: ["my-promo-history"] }),
            ]);

        },
    });

    return {
        updateProductAsync: updateProductMutation.mutateAsync,
        isUpdatingProduct: updateProductMutation.isPending,
    };
};
