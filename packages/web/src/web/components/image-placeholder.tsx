import { Sparkles, Shirt, Gem, Cookie, Palette, ImageIcon } from "lucide-react";

const ICONS: Record<string, typeof Sparkles> = {
  parfums: Sparkles,
  vetements: Shirt,
  maquillage: Palette,
  bijoux: Gem,
  patisserie: Cookie,
};

interface ImagePlaceholderProps {
  category?: string | null;
  imageUrl?: string | null;
  name?: string;
  className?: string;
  iconClassName?: string;
}

/**
 * Signature "styled placeholder" for products without a real photo yet — soft
 * gold/rose gradient, thin gold frame, category icon + initial letter. If an
 * imageUrl is present (e.g. from a CSV import), the real image is shown instead.
 * This is intentional: the brief asks for placeholders that can be swapped in
 * easily later via CSV/CMS, without needing generated stock photography.
 */
export function ImagePlaceholder({ category, imageUrl, name, className = "", iconClassName = "" }: ImagePlaceholderProps) {
  if (imageUrl && /^(https?:\/\/|\/[^/])/.test(imageUrl)) {
    return (
      <img
        src={imageUrl}
        alt={name ?? "Produit"}
        className={`w-full h-full object-cover ${className}`}
        loading="lazy"
      />
    );
  }

  const Icon = (category && ICONS[category]) || ImageIcon;
  const initial = name?.trim()?.[0]?.toUpperCase();

  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden border border-[var(--season-primary)]/30 ${className}`}
      style={{
        background: `linear-gradient(135deg, var(--season-primary-light) 0%, #fff 55%, var(--season-secondary) 130%)`,
      }}
    >
      <div className="absolute inset-2 border border-[var(--season-primary)]/40 rounded-md pointer-events-none" />
      <Icon className={`opacity-70 text-[var(--season-ink)] ${iconClassName || "w-8 h-8"}`} strokeWidth={1.25} />
      {initial && (
        <span className="mt-1 font-display text-[var(--season-ink)]/50 text-2xl leading-none">{initial}</span>
      )}
      <span className="absolute bottom-1.5 text-[9px] uppercase tracking-widest text-[var(--season-ink)]/40">
        Photo à venir
      </span>
    </div>
  );
}
