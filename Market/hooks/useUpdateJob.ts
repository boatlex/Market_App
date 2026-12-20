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

export interface UpdateJobVariables {
    _id: string;
    companyName?: string;
    title?: string;
    description?: string;
    category?: string;
    jobType?: string;
    workMode?: string;
    salaryMin?: number | string | null;
    salaryMax?: number | string | null;
    currency?: string;
    salaryPeriod?: string;
    phoneNumber?: string;
    emailForApplications?: string;
    region?: string;
    district?: string;
    location?: string;
    requirements?: string[];
    responsibilities?: string[];
    benefits?: string[];
    applicationDeadline?: string | Date | null;
    jobImage?: PickerImage | null;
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

export const useUpdateJob = () => {
    const queryClient = useQueryClient();

    const updateJobMutation = useMutation({
        mutationFn: async (data: UpdateJobVariables) => {
            const formData = new FormData();
            const { _id, jobImage, ...updateFields } = data;

            if (updateFields.companyName !== undefined) formData.append("companyName", updateFields.companyName);
            if (updateFields.title !== undefined) formData.append("title", updateFields.title);
            if (updateFields.description !== undefined) formData.append("description", updateFields.description);
            if (updateFields.category !== undefined) formData.append("category", updateFields.category);
            if (updateFields.jobType !== undefined) formData.append("jobType", updateFields.jobType);
            if (updateFields.workMode !== undefined) formData.append("workMode", updateFields.workMode);
            if (updateFields.phoneNumber !== undefined) formData.append("phoneNumber", updateFields.phoneNumber);
            if (updateFields.emailForApplications !== undefined) formData.append("emailForApplications", updateFields.emailForApplications);
            if (updateFields.region !== undefined) formData.append("region", updateFields.region);
            if (updateFields.district !== undefined) formData.append("district", updateFields.district);
            if (updateFields.location !== undefined) formData.append("location", updateFields.location);
            if (updateFields.currency !== undefined) formData.append("currency", updateFields.currency);
            if (updateFields.salaryPeriod !== undefined) formData.append("salaryPeriod", updateFields.salaryPeriod);

            if (updateFields.salaryMin !== undefined) {
                formData.append("salaryMin", updateFields.salaryMin !== null ? String(updateFields.salaryMin) : "0");
            }
            if (updateFields.salaryMax !== undefined) {
                formData.append("salaryMax", updateFields.salaryMax !== null ? String(updateFields.salaryMax) : "0");
            }

            if (updateFields.applicationDeadline !== undefined) {
                if (updateFields.applicationDeadline === null) {
                    formData.append("applicationDeadline", "");
                } else {
                    const dateStr = updateFields.applicationDeadline instanceof Date
                        ? updateFields.applicationDeadline.toISOString()
                        : updateFields.applicationDeadline;
                    formData.append("applicationDeadline", dateStr);
                }
            }

            if (updateFields.requirements !== undefined) {
                formData.append("requirements", JSON.stringify(updateFields.requirements));
            }
            if (updateFields.responsibilities !== undefined) {
                formData.append("responsibilities", JSON.stringify(updateFields.responsibilities));
            }
            if (updateFields.benefits !== undefined) {
                formData.append("benefits", JSON.stringify(updateFields.benefits));
            }

            // Promo & Paystack Verification Fields
            if (updateFields.promoTier !== undefined) {
                formData.append("promoTier", updateFields.promoTier);
                if (updateFields.promoTier !== "none") {
                    if (updateFields.promoDays !== undefined) {
                        formData.append("promoDays", String(updateFields.promoDays));
                    }
                    if (updateFields.promoAmount !== undefined) {
                        formData.append("promoAmount", String(updateFields.promoAmount));
                    }
                    if (updateFields.promoPaymentReference) {
                        formData.append("promoPaymentReference", updateFields.promoPaymentReference);
                    }
                }
            }

            if (jobImage) {
                if (jobImage.isRemote) {
                    formData.append("jobImage", jobImage.uri);
                } else {
                    const fileType = jobImage.type || "image/jpeg";
                    const fileName = jobImage.name || `job_update_${Date.now()}.jpg`;

                    if (Platform.OS === "web") {
                        const webFile =
                            jobImage.file instanceof File
                                ? jobImage.file
                                : await uriToWebFile(jobImage.uri, fileName, fileType);
                        formData.append("image", webFile, fileName);
                    } else {
                        formData.append("image", {
                            uri: jobImage.uri,
                            type: fileType,
                            name: fileName,
                        } as any);
                    }
                }
            }

            const response = await api.put(`/jobs/${_id}`, formData, {
                headers:
                    Platform.OS === "web"
                        ? { "Content-Type": undefined }
                        : { "Content-Type": "multipart/form-data" },
                transformRequest: Platform.OS === "web" ? (d) => d : undefined,
            });

            return response.data;
        },
        onSuccess: (data, variables) => {
            queryClient.invalidateQueries({ queryKey: ["jobs"] });
            queryClient.invalidateQueries({ queryKey: ["jobs", variables._id] });
            queryClient.invalidateQueries({ queryKey: ["jobs", "my-posted-jobs"] });
            queryClient.invalidateQueries({ queryKey: ["my-all-ads"] });
            queryClient.invalidateQueries({ queryKey: ["promo-quota"] });
            queryClient.invalidateQueries({ queryKey: ["unconsumed-promo"] });
            queryClient.invalidateQueries({ queryKey: ["my-promo-history"] });
        },

    });

    return {
        updateJobAsync: updateJobMutation.mutateAsync,
        isUpdatingJob: updateJobMutation.isPending,
        isErrorUpdatingJob: updateJobMutation.isError,
        errorUpdatingJob: updateJobMutation.error,
    };
};
