/** What people type, whatever the keyboard: Arabic and Persian digits become 0 to 9. */
export const latin = (s: string) => s.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 15));
export const digits = (s: string) => latin(s).replace(/\D/g, '');
/** An amount in dollars, as cents, or null when it is not clearly one. "1,234" is a thousand; "12,50" is twelve and a half. */
export function cents(typed: string): number | null {
  const s = latin(typed).replace(/[$\s]/g, '').replace(/٫/g, '.').replace(/٬/g, ',');
  const n = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s) ? s.replace(/,/g, '') : /^\d+([.,]\d{1,2})?$/.test(s) ? s.replace(',', '.') : null;
  return n === null ? null : Math.round(Number(n) * 100);
}
