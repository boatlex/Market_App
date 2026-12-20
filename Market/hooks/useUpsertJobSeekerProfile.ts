import { Platform } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { JobSeekerProfile, WorkExperience, Education } from "../types";
import { PromoTierKey } from "../constants/promo/promoConfig";

export interface FormDataFile {
    uri: string;
    name: string;
    type: string;
    file?: File | Blob;
}

export interface UpsertProfileVariables {
    professionalHeadline: string;
    bio?: string;
    category: string;
    seekJobType: string;
    skills: string[];
    experience: WorkExperience[];
    education: Education[];
    preferredJobTypes: string[];
    expectedSalaryMin?: number;
    expectedSalaryCurrency: string;
    isSearchingForJob: boolean;
    region?: string;
    district?: string;
    location?: string;
    phoneNumber: string;
    workMode?: string;
    profilePictureFile?: FormDataFile | null;
    resumeFile?: FormDataFile | null;
    promoTier?: PromoTierKey;
    promoDays?: number;
    promoAmount?: number;
    promoPaymentReference?: string | null;
}

interface UpsertProfileResponse {
    message: string;
    profile: JobSeekerProfile;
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

export const useUpsertJobSeekerProfile = () => {
    const queryClient = useQueryClient();

    return useMutation<UpsertProfileResponse, Error, UpsertProfileVariables>({
        mutationFn: async (variables) => {
            const formData = new FormData();

            // Text primitives mappings
            formData.append("professionalHeadline", variables.professionalHeadline);
            formData.append("category", variables.category);
            formData.append("seekJobType", variables.seekJobType);
            if (variables.bio) formData.append("bio", variables.bio);
            formData.append("expectedSalaryMin", String(variables.expectedSalaryMin || 0));
            formData.append("expectedSalaryCurrency", variables.expectedSalaryCurrency);
            formData.append("isSearchingForJob", String(variables.isSearchingForJob));

            if (variables.region) formData.append("region", variables.region);
            if (variables.district) formData.append("district", variables.district);
            if (variables.location) formData.append("location", variables.location);
            if (variables.workMode) formData.append("workMode", variables.workMode);
            if (variables.phoneNumber) formData.append("phoneNumber", variables.phoneNumber);

            // Serialization blocks matching backend JSON.parse utilities
            formData.append("skills", JSON.stringify(variables.skills));
            formData.append("preferredJobTypes", JSON.stringify(variables.preferredJobTypes));
            formData.append("experience", JSON.stringify(variables.experience));
            formData.append("education", JSON.stringify(variables.education));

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

            // Image attachment pipeline mapping
            if (variables.profilePictureFile) {
                const img = variables.profilePictureFile;
                const fileType = img.type || "image/jpeg";
                const fileName = img.name || `profile_${Date.now()}.jpg`;

                if (Platform.OS === "web") {
                    const webFile =
                        img.file instanceof File
                            ? img.file
                            : await uriToWebFile(img.uri, fileName, fileType);
                    formData.append("image", webFile, fileName);
                } else {
                    formData.append("image", {
                        uri: img.uri,
                        type: fileType,
                        name: fileName,
                    } as any);
                }
            }

            // Resume attachment pipeline matching backend router upload.fields key
            if (variables.resumeFile) {
                const doc = variables.resumeFile;
                const docType = doc.type || "application/pdf";
                const docName = doc.name || `resume_${Date.now()}.pdf`;

                if (Platform.OS === "web") {
                    const webPdf =
                        doc.file instanceof File
                            ? doc.file
                            : await uriToWebFile(doc.uri, docName, docType);
                    formData.append("resume", webPdf, docName);
                } else {
                    formData.append("resume", {
                        uri: doc.uri,
                        type: docType,
                        name: docName,
                    } as any);
                }
            }

            const response = await api.put<UpsertProfileResponse>(
                "/jobseekerprofiles/profile",
                formData,
                {
                    headers:
                        Platform.OS === "web"
                            ? { "Content-Type": undefined }
                            : { "Content-Type": "multipart/form-data" },
                    transformRequest: Platform.OS === "web" ? (d) => d : undefined,
                }
            );

            return response.data;
        },
        onSuccess: (data) => {
            queryClient.setQueryData(["my-job-seeking-ads"], {
                success: true,
                resultsCount: 1,
                profile: data.profile,
            });
            queryClient.setQueryData(["my-profile"], { isNewUser: false, profile: data.profile });

            queryClient.invalidateQueries({ queryKey: ["search-candidates"], refetchType: "none" });
            queryClient.invalidateQueries({ queryKey: ["my-all-ads"] });
            queryClient.invalidateQueries({ queryKey: ['promo-quota'] })
            queryClient.invalidateQueries({ queryKey: ['unconsumed-promo'] });
            queryClient.invalidateQueries({ queryKey: ["my-promo-history"] });
        },
    });
};
