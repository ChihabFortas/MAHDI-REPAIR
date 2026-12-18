/** Small formatting helpers shared by the bot, the API and the posts. */

export const TZ = "Africa/Algiers";

/** 6500 → "6 500 DA" */
export function money(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " DA";
}

/**
 * Algerian mobile number: keep digits, turn 213… into 0…, must be 05/06/07 + 8 digits.
 * Returns the normalised number, or null when it is not valid.
 */
export function normPhone(raw: string): string | null {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.startsWith("00213")) d = d.slice(2);
  if (d.startsWith("213")) d = "0" + d.slice(3);
  return /^0[5-7]\d{8}$/.test(d) ? d : null;
}

/** Lower-case and remove accents / Arabic diacritics, for search. */
export function norm(s: string): string {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ًͯ-ٰٟ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();
}

/** Round to the nearest 100 DA. */
export const round100 = (v: number) => Math.round(v / 100) * 100;

/** Repair estimate range: base × brand factor, ×0.9 … ×1.15, rounded to 100. */
export function estimateRange(base: number, factor: number): [number, number] | null {
  if (!base) return null; // "other issue": price after diagnosis
  return [round100(base * factor * 0.9), round100(base * factor * 1.15)];
}

/** Today's date in Algiers as YYMMDD (used by order numbers). */
export function algiersYYMMDD(d: Date = new Date()): string {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "2-digit", month: "2-digit", day: "2-digit" })
    .formatToParts(d);
  const get = (t: string) => p.find((x) => x.type === t)!.value;
  return get("year") + get("month") + get("day");
}
