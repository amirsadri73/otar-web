const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const EN_DIGITS = "0123456789";
export const toFaDigits = (v: string | number | null | undefined): string => {
  if (v === null || v === undefined) return "";
  return String(v).replace(/[0-9]/g, (d) => FA_DIGITS[EN_DIGITS.indexOf(d)]);
};
export const toEnDigits = (v: string): string => v.replace(/[۰-۹]/g, (d) => EN_DIGITS[FA_DIGITS.indexOf(d)]);

/** daysOfWeek from the API is a bitmask. Verified: 31 = Sat–Wed, 127 = all 7 days.
 *  Bit 1 = Saturday, 2 = Sunday, 4 = Monday, 8 = Tuesday, 16 = Wednesday,
 *  32 = Thursday, 64 = Friday. */
export const WEEKDAYS_FA = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
export function daysFromBitmask(mask: number): string[] {
  return WEEKDAYS_FA.filter((_, i) => mask & (1 << i));
}
export function daysLabel(mask: number): string {
  const days = daysFromBitmask(mask);
  if (days.length === 7) return "تمام هفته";
  if (days.length === 0) return "";
  if (days.length <= 2) return days.join(" و ");
  return `${days[0]} تا ${days[days.length - 1]}`;
}
export function bitmaskFromDays(days: number[]): number {
  return days.reduce((m, d) => m | (1 << d), 0);
}
export const shortTime = (t?: string | null): string => (t ? t.slice(0, 5) : "");
export function timeAgoFa(iso?: string | null): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  // Flutter scale (verified in-app 2026-12-06): «اکنون» for a just-posted
  // comment, then «۴ دقیقه پیش», hours, days.
  if (diff < 60_000) return "اکنون";
  const m = Math.floor(diff / 60_000);
  if (m < 60) return `${toFaDigits(m)} دقیقه پیش`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${toFaDigits(h)} ساعت پیش`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${toFaDigits(d)} روز پیش`;
  return new Date(iso).toLocaleDateString("fa-IR");
}
export const mapsLink = (lat?: number | null, lng?: number | null) =>
  lat != null && lng != null ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}` : "https://www.google.com/maps";
