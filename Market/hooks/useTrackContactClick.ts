import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";

export const useTrackContactClick = () => {
  return useMutation({
    mutationFn: async (productId: string) => {
      await api.post(`/products/${productId}/contact-click`);
    },
  });
};
