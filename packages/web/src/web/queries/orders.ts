import { useMutation, useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useCreateOrder() {
  return useMutation(orpc.orders.create.mutationOptions());
}

export function useSendContact() {
  return useMutation(orpc.contact.send.mutationOptions());
}

export function useSubscribeNewsletter() {
  return useMutation(orpc.newsletter.subscribe.mutationOptions());
}

export function usePaymentPlan(items: { productId: number; qty: number }[], deliveryMethod: string) {
  return useQuery(
    orpc.orders.paymentPlan.queryOptions({
      input: { items, deliveryMethod },
      enabled: items.length > 0,
      staleTime: 30_000,
    }),
  );
}

export function usePublicPaymentAccounts() {
  return useQuery(orpc.orders.paymentAccounts.queryOptions({ staleTime: 60_000 }));
}
