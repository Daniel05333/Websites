import { DateTime } from "luxon";
import { formatMoney } from "./pricing";
import { dict } from "./i18n";

export function fmtDate(d: Date | number, zone: string, locale: string) {
  return DateTime.fromMillis(+d, { zone }).setLocale(locale).toFormat("cccc d LLLL yyyy");
}
export function fmtShortDate(d: Date | number, zone: string, locale: string) {
  return DateTime.fromMillis(+d, { zone }).setLocale(locale).toFormat("ccc d LLL");
}
export function fmtTime(d: Date | number, zone: string) {
  return DateTime.fromMillis(+d, { zone }).toFormat("HH:mm");
}
export function fmtDuration(minutes: number, locale: string) {
  const t = dict(locale);
  if (minutes >= 24 * 60 && minutes % (24 * 60) === 0) {
    const d = minutes / (24 * 60);
    return `${d} ${d === 1 ? t.day : t.days}`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} ${t.minutes}`;
  return m ? `${h}${t.hoursShort} ${m}${t.minutes}` : `${h}${t.hoursShort}`;
}
export { formatMoney };
