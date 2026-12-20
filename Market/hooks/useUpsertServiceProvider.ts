import { Platform } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { ServiceProvider, PricingBasis, AvailabilityStatus } from "../types";
import { PromoTierKey } from "../constants/promo/promoConfig";

export interface FormDataFile {
    uri: string;
    name: string;
    type: string;
    file?: File | Blob;
}

export interface UpsertServiceProviderVariables {
    serviceId?: string;
    businessName: string;
    category: string;
    serviceType: string;
    description: string;
    rate: number | string;
    basis: PricingBasis;
    currency?: string;
    phoneNumber: string;
    whatsappNumber?: string;
    region: string;
    district: string;
    location: string;
    availabilityStatus?: AvailabilityStatus;
    portfolioImageFiles?: FormDataFile[] | null;
    promoTier?: PromoTierKey;
    promoDays?: number;
    promoAmount?: number;
    promoPaymentReference?: string | null;
}

interface UpsertServiceProviderResponse {
    success: boolean;
    message: string;
    profile: ServiceProvider;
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

export const useUpsertServiceProvider = () => {
    const queryClient = useQueryClient();

    return useMutation<UpsertServiceProviderResponse, Error, UpsertServiceProviderVariables>({
        mutationFn: async (variables) => {
            const formData = new FormData();

            if (variables.serviceId) {
                formData.append("serviceId", variables.serviceId);
            }

            // Text primitives structural mappings
            formData.append("businessName", variables.businessName);
            formData.append("category", variables.category);
            formData.append("serviceType", variables.serviceType);
            formData.append("description", variables.description);
            formData.append("rate", String(variables.rate));
            formData.append("basis", variables.basis);
            formData.append("currency", variables.currency || "GHS");
            formData.append("phoneNumber", variables.phoneNumber);

            if (variables.whatsappNumber) formData.append("whatsappNumber", variables.whatsappNumber);
            formData.append("region", variables.region);
            formData.append("district", variables.district);
            formData.append("location", variables.location);
            formData.append("availabilityStatus", variables.availabilityStatus || "Available");

            // Promo & Paystack Verification Fields
            if (variables.promoTier !== undefined) {
                formData.append("promoTier", variables.promoTier);
                if (variables.promoTier !== "none") {
                    if (variables.promoDays !== undefined) {
                        formData.append("promoDays", String(variables.promoDays));
                    }
                    if (variables.promoAmount !== undefined) {
                        formData.append("promoAmount", String(variables.promoAmount));
                    }
                    if (variables.promoPaymentReference) {
                        formData.append("promoPaymentReference", variables.promoPaymentReference);
                    }
                }
            }

            // Multi-file trade portfolio images serialization block
            if (variables.portfolioImageFiles && variables.portfolioImageFiles.length > 0) {
                for (let index = 0; index < variables.portfolioImageFiles.length; index++) {
                    const img = variables.portfolioImageFiles[index];
                    const fileType = img.type || "image/jpeg";
                    const fileName = img.name || `portfolio_${index}_${Date.now()}.jpg`;

                    if (Platform.OS === "web") {
                        const webFile =
                            img.file instanceof File
                                ? img.file
                                : await uriToWebFile(img.uri, fileName, fileType);
                        formData.append("portfolioImages", webFile, fileName);
                    } else {
                        formData.append("portfolioImages", {
                            uri: img.uri,
                            type: fileType,
                            name: fileName,
                        } as any);
                    }
                }
            }

            const requestUrl = "/serviceproviders/profile";
            const requestConfig = {
                headers:
                    Platform.OS === "web"
                        ? { "Content-Type": undefined }
                        : { "Content-Type": "multipart/form-data" },
                transformRequest: Platform.OS === "web" ? (d: any) => d : undefined,
            };

            const response = variables.serviceId
                ? await api.put<UpsertServiceProviderResponse>(requestUrl, formData, requestConfig)
                : await api.post<UpsertServiceProviderResponse>(requestUrl, formData, requestConfig);

            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["my-provider-profile"] });
            queryClient.invalidateQueries({ queryKey: ["search-service-providers"] });
            queryClient.invalidateQueries({ queryKey: ["my-all-ads"] });
            queryClient.invalidateQueries({ queryKey: ['promo-quota'] });
            queryClient.invalidateQueries({ queryKey: ['unconsumed-promo'] });
            queryClient.invalidateQueries({ queryKey: ["my-promo-history"] });
        },
    });
};
