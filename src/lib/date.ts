/**
 * Date utilities strictly using India Standard Time (Asia/Kolkata)
 * and DD/MM/YYYY display formatting across the application.
 */

export function getTodayIST(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date()); // YYYY-MM-DD
}

export function getCurrentMonthIST(): string {
  return getTodayIST().slice(0, 7); // YYYY-MM
}

export function formatDateDDMMYYYY(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const clean = String(isoDate).trim().slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return clean;
  const [y, m, d] = parts;
  if (!y || !m || !d) return clean;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
}

export function formatDateTimeIST(value?: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (typeof value === 'string') {
    date = new Date(value);
  } else if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (value instanceof Date) {
    date = value;
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function addDaysISO(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function daysBetween(startISO?: string | null, endISO?: string | null): number {
  if (!startISO || !endISO) return 0;
  const [sy, sm, sd] = startISO.slice(0, 10).split('-').map(Number);
  const [ey, em, ed] = endISO.slice(0, 10).split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return 0;
  const s = Date.UTC(sy, sm - 1, sd);
  const e = Date.UTC(ey, em - 1, ed);
  return Math.floor((e - s) / (1000 * 60 * 60 * 24));
}

export function getCoachAgeingDays(incomingDate: string, dispatchDate?: string, referenceDate?: string): number {
  const end = dispatchDate && dispatchDate.trim() ? dispatchDate : (referenceDate || getTodayIST());
  return Math.max(0, daysBetween(incomingDate, end));
}

export function isSunday(isoDate: string): boolean {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0;
}

export function getMonthDays(monthYYYYMM: string): string[] {
  const [y, m] = monthYYYYMM.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out: string[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    out.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return out;
}

export function isValidSafeUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeId(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 96) || `id_${Date.now()}`;
}

export function genId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
