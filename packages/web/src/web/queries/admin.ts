import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useAdminStats() {
  return useQuery(orpc.admin.stats.queryOptions());
}

export function useAdminUsers() {
  return useQuery(orpc.admin.listUsers.queryOptions());
}

function invalidate(qc: ReturnType<typeof useQueryClient>, key: readonly unknown[]) {
  qc.invalidateQueries({ queryKey: key });
}

export function useSetUserStatus() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.setUserStatus.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listUsers.key()) }));
}

export function useSetUserRole() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.setUserRole.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listUsers.key()) }));
}

export function useAdminSellers() {
  return useQuery(orpc.admin.listSellers.queryOptions());
}

export function useVerifySeller() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.verifySeller.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listSellers.key()) }));
}

export function useSetCommission() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.setCommission.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listSellers.key()) }));
}

export function useModerateProduct() {
  const qc = useQueryClient();
  return useMutation(
    orpc.admin.moderateProduct.mutationOptions({
      onSuccess: () => {
        invalidate(qc, orpc.products.list.key());
      },
    }),
  );
}

export function useAdminOrders() {
  return useQuery(orpc.admin.listOrders.queryOptions());
}

export function useSetOrderStatus() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.setOrderStatus.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listOrders.key()) }));
}

export function useAdminTransactions() {
  return useQuery(orpc.admin.listTransactions.queryOptions());
}

export function useAdminRefunds() {
  return useQuery(orpc.admin.listRefunds.queryOptions());
}

export function useDecideRefund() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.decideRefund.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listRefunds.key()) }));
}

export function useAdminReviews() {
  return useQuery(orpc.admin.listReviews.queryOptions());
}

export function useModerateReview() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.moderateReview.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listReviews.key()) }));
}

export function useAdminReports() {
  return useQuery(orpc.admin.listReports.queryOptions());
}

export function useResolveReport() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.resolveReport.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listReports.key()) }));
}

export function useAdminPromotions() {
  return useQuery(orpc.admin.listPromotions.queryOptions());
}

export function useCreatePromotion() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.createPromotion.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listPromotions.key()) }));
}

export function useDeletePromotion() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.deletePromotion.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listPromotions.key()) }));
}

export function useAdminBanners() {
  return useQuery(orpc.admin.listBanners.queryOptions());
}

export function useCreateBanner() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.createBanner.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listBanners.key()) }));
}

export function useDeleteBanner() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.deleteBanner.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.listBanners.key()) }));
}

export function useSendNotification() {
  return useMutation(orpc.admin.sendNotification.mutationOptions());
}

export function useAuditLog() {
  return useQuery(orpc.admin.auditLog.queryOptions());
}

export function useConfirmPayment() {
  const qc = useQueryClient();
  return useMutation(
    orpc.admin.confirmPayment.mutationOptions({
      onSuccess: () => {
        invalidate(qc, orpc.admin.listOrders.key());
        invalidate(qc, orpc.admin.listTransactions.key());
      },
    }),
  );
}

export function useRejectPayment() {
  const qc = useQueryClient();
  return useMutation(
    orpc.admin.rejectPayment.mutationOptions({
      onSuccess: () => {
        invalidate(qc, orpc.admin.listOrders.key());
        invalidate(qc, orpc.admin.listTransactions.key());
      },
    }),
  );
}

export function usePaymentAccounts() {
  return useQuery(orpc.admin.getPaymentAccounts.queryOptions());
}

export function useSetPaymentAccounts() {
  const qc = useQueryClient();
  return useMutation(
    orpc.admin.setPaymentAccounts.mutationOptions({ onSuccess: () => invalidate(qc, orpc.admin.getPaymentAccounts.key()) }),
  );
}

export function useBackups() {
  return useQuery(orpc.admin.backupsList.queryOptions());
}

export function useRunBackup() {
  const qc = useQueryClient();
  return useMutation(orpc.admin.backupsRun.mutationOptions({ onSuccess: () => qc.invalidateQueries({ queryKey: orpc.admin.backupsList.key() }) }));
}
