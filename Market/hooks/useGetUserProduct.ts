import { api } from "../lib/api";
import { useQuery } from "@tanstack/react-query";
import { Product } from "../types";

interface UserProductsResponse {
    success: boolean;
    products: Product[];
}

export const useUserProducts = () => {
    return useQuery<UserProductsResponse>({
        queryKey: ["products", "my-listings"],
        queryFn: async () => {
            const response = await api.get("/products/user");
            return response.data;
        },
        retry: 1,
    });
};
