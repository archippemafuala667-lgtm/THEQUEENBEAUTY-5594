import { useBackups, useRunBackup } from "../queries/admin";

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export function BackupsCard() {
  const { data, isLoading } = useBackups();
  const run = useRunBackup();
  const last = data?.[0];
  return (
    <section className="p-6 rounded-xl bg-white border border-[var(--season-primary)]/15">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="font-display text-lg" style={{ color: "var(--season-ink-strong)" }}>
            Sauvegardes
          </h3>
          <p className="text-xs text-[var(--season-ink-strong)]/55">
            {isLoading ? "Chargement..." : last ? `Dernière : ${fmtDate(last.createdAt)}` : "Aucune sauvegarde pour le moment."} Automatique chaque jour, chiffrée.
          </p>
        </div>
        <button
          onClick={() => run.mutate({})}
          disabled={run.isPending}
          className="rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
          style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
        >
          {run.isPending ? "Sauvegarde..." : "Sauvegarder maintenant"}
        </button>
      </div>
      {run.isError && <p className="text-xs text-red-700 mb-2">La sauvegarde a échoué.</p>}
      {data && data.length > 0 && (
        <ul className="text-xs divide-y divide-[var(--season-primary)]/10" style={{ color: "var(--season-ink-strong)" }}>
          {data.slice(0, 7).map((b) => (
            <li key={b.key} className="flex justify-between py-1.5">
              <span>{fmtDate(b.createdAt)}</span>
              <span className="text-[var(--season-ink-strong)]/50">{Math.max(1, Math.round(b.size / 1024))} Ko</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
