import { api } from "../lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CarDetails } from "../types";

interface PickerImage {
    uri: string;
    type?: string;   
    name?: string;   
}

interface CreateProductVariables {
    name: string;
    description: string;
    price: number | string;
    phoneNumber: string;
    whatsappNumber?: string;
    category: string;
    productType: string;
    region: string;
    district: string; 
    location: string;
    condition: string;
    images: PickerImage[]; 
    warranty?: string;
    brand?: string;
    color?: string;
    carDetails?: CarDetails;
    delivery?: {
        from?: string;
        to?: string;
    };
}

export const useCreateProduct = () => {
    const queryClient = useQueryClient();

    const createProductMutation = useMutation({
        mutationFn: async (data: CreateProductVariables) => {
            const formData = new FormData();

            formData.append("name", data.name);
            formData.append("description", data.description);
            formData.append("price", String(data.price));
            formData.append("phoneNumber", data.phoneNumber);
            if (data.whatsappNumber) {
                formData.append("whatsappNumber", data.whatsappNumber);
            }
            formData.append("category", data.category);
            formData.append("productType", data.productType);
            formData.append("region", data.region);
            formData.append("district", data.district); 
            formData.append("location", data.location);  
            formData.append("condition", data.condition); 

            if (data.warranty) formData.append("warranty", data.warranty);
            if (data.brand) formData.append("brand", data.brand);
            if (data.color) formData.append("color", data.color);
            
            if (data.carDetails) {
                formData.append("carDetails", JSON.stringify(data.carDetails));
            }

            if (data.delivery) {
                formData.append("delivery", JSON.stringify(data.delivery));
            }

            data.images.forEach((img, index) => {
                const fileType = img.type || "image/jpeg";
                const fileName = img.name || `image_${index}_${Date.now()}.jpg`;

                formData.append("images", {
                    uri: img.uri,
                    type: fileType,
                    name: fileName,
                } as any); 
            });

            const response = await api.post("/products", formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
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
        isErrorCreating: createProductMutation.isError,
        errorCreating: createProductMutation.error,
    };
};
