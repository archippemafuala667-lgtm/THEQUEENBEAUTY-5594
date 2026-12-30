interface Badge25Props {
  className?: string;
}

/**
 * Recurring decorative badge required by the brief: a discreet circle with "25"
 * (a nod to "The Queen" est. flourish), placed in a corner of hero/footer sections.
 */
export function Badge25({ className = "" }: Badge25Props) {
  return (
    <div
      className={`pointer-events-none select-none flex flex-col items-center justify-center rounded-full border border-[var(--season-primary)]/50 text-[var(--season-primary)] bg-black/5 backdrop-blur-sm w-14 h-14 shrink-0 ${className}`}
      aria-hidden="true"
    >
      <span className="font-display text-lg leading-none">25</span>
      <span className="text-[7px] tracking-[0.2em] uppercase leading-none mt-0.5">Queen</span>
    </div>
  );
}
