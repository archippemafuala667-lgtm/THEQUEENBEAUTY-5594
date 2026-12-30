export function formatPrice(price: number, priceLabel?: string | null, currency?: string | null) {
  if (priceLabel) return priceLabel;
  if (currency === "CDF") return `${price.toLocaleString("fr-FR")} FC`;
  return `${price.toFixed(price % 1 === 0 ? 0 : 2)}$`;
}

export function tagsToArray(tags?: string | null): string[] {
  if (!tags) return [];
  return tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}
