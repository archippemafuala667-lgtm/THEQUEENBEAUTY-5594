import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useMe() {
  return useQuery(orpc.users.me.queryOptions());
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation(
    orpc.users.updateProfile.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.users.me.key() }),
    }),
  );
}

export function useFavorites() {
  return useQuery(orpc.users.favorites.queryOptions());
}

export function useFavoriteIds() {
  return useQuery(orpc.users.myFavoriteIds.queryOptions());
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation(
    orpc.users.toggleFavorite.mutationOptions({
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: orpc.users.myFavoriteIds.key() });
        qc.invalidateQueries({ queryKey: orpc.users.favorites.key() });
      },
    }),
  );
}

export function useMyOrders() {
  return useQuery(orpc.users.myOrders.queryOptions());
}

export function useNotifications() {
  return useQuery(orpc.users.notifications.queryOptions());
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation(
    orpc.users.markNotificationRead.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.users.notifications.key() }),
    }),
  );
}
