import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useProductReviews(productId: number) {
  return useQuery(orpc.reviews.byProduct.queryOptions({ input: { productId }, enabled: !!productId }));
}

export function useCreateReview(productId: number) {
  const qc = useQueryClient();
  return useMutation(
    orpc.reviews.create.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.reviews.byProduct.key({ input: { productId } }) }),
    }),
  );
}
