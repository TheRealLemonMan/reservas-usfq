import type { Language } from '../types';

export const QUITO_TZ = 'America/Guayaquil';

export function buildTimeSlots(): string[] {
  const slots: string[] = [];
  for (let h = 8; h <= 17; h++) {
    for (let m = 0; m < 60; m += 10) {
      if (h === 17 && m > 20) break;
      const hh = String(h).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      slots.push(`${hh}:${mm}`);
    }
  }
  return slots;
}

export const QUITO_TIME_SLOTS = buildTimeSlots();

export function isWeekdayDateStr(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return utcDay >= 1 && utcDay <= 5;
}

/**
 * Builds an ISO-8601 string anchored explicitly to Quito time (-05:00).
 */
export function toQuitoIso(dateStr: string, timeStr: string): string | null {
  if (!dateStr || !timeStr) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) {
    return null;
  }
  const iso = `${dateStr}T${timeStr}:00-05:00`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function getTodayQuitoDateStr(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: QUITO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.year}-${map.month}-${map.day}`;
}

export function formatShortDate(iso: string, lang: Language): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const nowYear = new Date().getFullYear();
  const locale = lang === 'en' ? 'en-US' : 'es-EC';
  const sameYear = dt.getFullYear() === nowYear;
  return new Intl.DateTimeFormat(locale, {
    timeZone: QUITO_TZ,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(dt);
}

export function formatQuitoTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: QUITO_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(dt);
}

export function formatRangeDisplay(pickupIso: string, returnIso: string, lang: Language): string {
  const pDate = formatShortDate(pickupIso, lang);
  const rDate = formatShortDate(returnIso, lang);
  const pTime = formatQuitoTime(pickupIso);
  const rTime = formatQuitoTime(returnIso);
  if (pDate === rDate) {
    return `${pDate} · ${pTime}–${rTime}`;
  }
  return `${pDate} ${pTime} → ${rDate} ${rTime}`;
}

export function formatTimestamp(iso: string, lang: Language): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return `${formatShortDate(iso, lang)} · ${formatQuitoTime(iso)}`;
}

