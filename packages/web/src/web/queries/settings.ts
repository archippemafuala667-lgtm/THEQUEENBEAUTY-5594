import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useSeasonOverride() {
  return useQuery(orpc.settings.getSeasonOverride.queryOptions());
}

export function useSetSeasonOverride() {
  const queryClient = useQueryClient();
  return useMutation(
    orpc.settings.setSeasonOverride.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.settings.getSeasonOverride.key() }),
    }),
  );
}

export function useShippingFee() {
  return useQuery(orpc.settings.getShippingFee.queryOptions());
}

export function useSetShippingFee() {
  const queryClient = useQueryClient();
  return useMutation(
    orpc.settings.setShippingFee.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.settings.getShippingFee.key() }),
    }),
  );
}

export function useSocials() {
  return useQuery(orpc.settings.getSocials.queryOptions());
}
