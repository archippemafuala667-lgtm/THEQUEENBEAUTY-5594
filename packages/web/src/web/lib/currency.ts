// Single source of truth for currency normalisation. The catalogue mixes USD and CDF
// (Franc congolais) prices; carts, orders and commissions are all expressed in USD.
// Reference rate — adjust here when finance provides an official daily rate.
export const CDF_PER_USD = 2400;

export function toUsd(price: number, currency?: string | null): number {
  if (currency === "CDF") return Math.round((price / CDF_PER_USD) * 100) / 100;
  return price;
}
