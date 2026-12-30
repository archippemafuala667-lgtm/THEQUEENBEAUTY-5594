import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useSellersList() {
  return useQuery(orpc.sellers.list.queryOptions());
}

export function useSellerBySlug(slug: string) {
  return useQuery(orpc.sellers.bySlug.queryOptions({ input: { slug }, enabled: !!slug }));
}

export function useApplySeller() {
  const qc = useQueryClient();
  return useMutation(
    orpc.sellers.apply.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.sellers.me.key() }),
    }),
  );
}

export function useMySeller() {
  return useQuery(orpc.sellers.me.queryOptions());
}

export function useUpdateSellerProfile() {
  const qc = useQueryClient();
  return useMutation(
    orpc.sellers.updateProfile.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.sellers.me.key() }),
    }),
  );
}

export function useMySellerProducts() {
  return useQuery(orpc.sellers.myProducts.queryOptions());
}

export function useCreateSellerProduct() {
  const qc = useQueryClient();
  return useMutation(
    orpc.sellers.createProduct.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.sellers.myProducts.key() }),
    }),
  );
}

export function useDeleteSellerProduct() {
  const qc = useQueryClient();
  return useMutation(
    orpc.sellers.deleteProduct.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.sellers.myProducts.key() }),
    }),
  );
}

export function useMySellerOrders() {
  return useQuery(orpc.sellers.myOrders.queryOptions());
}

export function useSellerRevenue() {
  return useQuery(orpc.sellers.revenue.queryOptions());
}
