/** "+243851696191" → "+243 851 696 191" */
export function formatPhone(n: string) {
  const m = n.match(/^\+(\d{3})(\d{3})(\d{3})(\d*)$/);
  return m ? `+${m[1]} ${m[2]} ${m[3]}${m[4] ? " " + m[4] : ""}` : n;
}

/** Click-to-chat link for one of the official numbers, with a prefilled message. */
export function whatsappLink(number: string, text?: string) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
