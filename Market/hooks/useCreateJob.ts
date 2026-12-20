import { Platform } from "react-native";
import { api } from "../lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PromoTierKey } from "../constants/promo/promoConfig";

export interface PickerImage {
    uri: string;
    isRemote?: boolean;
    type?: string;
    name?: string;
    file?: File | Blob;
}

export interface CreateJobVariables {
    companyName: string;
    title: string;
    description: string;
    category: string;
    jobType: string;
    workMode: string;
    salary: {
        currency: string;
        min: number;
        max: number;
        period: string;
    };
    phoneNumber?: string;
    emailForApplications?: string;
    region: string;
    district: string;
    location: string;
    requirements: string[];
    responsibilities: string[];
    benefits: string[];
    applicationDeadline?: string;
    jobImage: PickerImage;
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

export const useCreateJob = () => {
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: async (variables: CreateJobVariables) => {
            const formData = new FormData();

            if (variables.jobImage && variables.jobImage.uri) {
                const localFile = variables.jobImage;
                const fileType = localFile.type || "image/jpeg";
                const fileName = localFile.name || `new_job_banner_${Date.now()}.jpg`;

                if (Platform.OS === "web") {
                    const webFile =
                        localFile.file instanceof File
                            ? localFile.file
                            : await uriToWebFile(localFile.uri, fileName, fileType);
                    formData.append("image", webFile, fileName);
                } else {
                    formData.append("image", {
                        uri: localFile.uri,
                        type: fileType,
                        name: fileName,
                    } as any);
                }
            }

            formData.append("companyName", variables.companyName);
            formData.append("title", variables.title);
            formData.append("description", variables.description);
            formData.append("category", variables.category);
            formData.append("jobType", variables.jobType);
            formData.append("workMode", variables.workMode);

            formData.append("salaryMin", String(variables.salary.min));
            formData.append("salaryMax", String(variables.salary.max));
            formData.append("currency", variables.salary.currency || "GHS");
            formData.append("salaryPeriod", variables.salary.period || "monthly");

            if (variables.phoneNumber) formData.append("phoneNumber", variables.phoneNumber);
            if (variables.emailForApplications) {
                formData.append("emailForApplications", variables.emailForApplications);
            }

            formData.append("region", variables.region);
            formData.append("district", variables.district);
            formData.append("location", variables.location);

            formData.append("requirements", JSON.stringify(variables.requirements));
            formData.append("responsibilities", JSON.stringify(variables.responsibilities));
            formData.append("benefits", JSON.stringify(variables.benefits));

            if (variables.applicationDeadline) {
                formData.append("applicationDeadline", variables.applicationDeadline);
            }

            // Promo & Paystack Verification Fields
            if (variables.promoTier && variables.promoTier !== "none") {
                formData.append("promoTier", variables.promoTier);
                if (variables.promoDays) {
                    formData.append("promoDays", String(variables.promoDays));
                }
                if (variables.promoAmount !== undefined) {
                    formData.append("promoAmount", String(variables.promoAmount));
                }
                if (variables.promoPaymentReference) {
                    formData.append("promoPaymentReference", variables.promoPaymentReference);
                }
            }

            const response = await api.post("/jobs", formData, {
                headers:
                    Platform.OS === "web"
                        ? { "Content-Type": undefined }
                        : { "Content-Type": "multipart/form-data" },
                transformRequest: Platform.OS === "web" ? (d) => d : undefined,
            });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["jobs"] });
            queryClient.invalidateQueries({ queryKey: ["my-all-ads"] });
            queryClient.invalidateQueries({ queryKey: ['promo-quota'] })
            queryClient.invalidateQueries({ queryKey: ['unconsumed-promo'] });
            queryClient.invalidateQueries({ queryKey: ["my-promo-history"] });
        },
    });

    return {
        createJobAsync: mutation.mutateAsync,
        isCreatingJob: mutation.isPending,
        isErrorCreatingJob: mutation.isError,
        error: mutation.error,
    };
};
