import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export interface ProductFilters {
  category?: string;
  search?: string;
  tag?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "price_asc" | "price_desc" | "newest";
}

export function useProducts(filters?: ProductFilters) {
  return useQuery(orpc.products.list.queryOptions({ input: filters }));
}

export function useProduct(id: number) {
  return useQuery(orpc.products.get.queryOptions({ input: { id } }));
}

export function useRelatedProducts(id: number, category: string) {
  return useQuery(orpc.products.related.queryOptions({ input: { id, category }, enabled: !!category }));
}

export function useFeaturedProducts() {
  return useQuery(orpc.products.featured.queryOptions());
}

export function useImportCsv() {
  const queryClient = useQueryClient();
  return useMutation(
    orpc.products.importCsv.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.products.key() }),
    }),
  );
}

export function useDeleteAllProducts() {
  const queryClient = useQueryClient();
  return useMutation(
    orpc.products.deleteAll.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.products.key() }),
    }),
  );
}
