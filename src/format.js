const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

// Stored timestamps are UTC instants written as "YYYY-MM-DD HH:mm:ss" with no
// offset. They are read back in the product's timezone, never the host's, so the
// same row renders the same way on a Cairo laptop and on a UTC server.
export const APP_TZ = 'Africa/Cairo';
const NAIVE = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function toDate(input) {
  if (input instanceof Date) return input;
  const s = String(input);
  if (NAIVE.test(s)) return new Date(s.replace(' ', 'T') + 'Z');
  if (DATE_ONLY.test(s)) return new Date(s + 'T00:00:00Z');
  return new Date(s);
}

const partsFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: APP_TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
});

export function tzParts(input) {
  const o = {};
  for (const part of partsFmt.formatToParts(toDate(input))) o[part.type] = part.value;
  const y = Number(o.year), m = Number(o.month), d = Number(o.day);
  return {
    y, m, d,
    hh: Number(o.hour) % 24,
    mm: Number(o.minute),
    weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay(),
  };
}

export function tzIso(input) {
  const { y, m, d } = tzParts(input);
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function money(value, currency = 'ج') {
  const n = Number(value || 0);
  return `${nf.format(n)} ${currency}`;
}

export function money2(value, currency = 'ج') {
  const n = Number(value || 0);
  return `${nf2.format(n)} ${currency}`;
}

export function num(value) {
  return nf.format(Number(value || 0));
}

export function pct(value) {
  return `${nf.format(Number(value || 0))}%`;
}

export function isoDate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function arDate(input) {
  const p = tzParts(input);
  return `${p.d} ${MONTHS[p.m - 1]} ${p.y}`;
}

export function arShortDate(input) {
  const p = tzParts(input);
  return `${p.d} ${MONTHS[p.m - 1]}`;
}

export function arDay(input) {
  return DAYS[tzParts(input).weekday];
}

export function arDateTime(input) {
  const p = tzParts(input);
  const hh = String(p.hh).padStart(2, '0');
  const mm = String(p.mm).padStart(2, '0');
  return `${arShortDate(input)} · ${hh}:${mm}`;
}

export function daysAgo(n) {
  const d = new Date();
  d.setUTCHours(9, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

export { MONTHS, DAYS };

export function todayIso(offset = 0) {
  const d = new Date();
  d.setUTCHours(9, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function arDayMonth(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

export function arWeekday(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return DAYS[new Date(y, m - 1, d).getDay()];
}

// 18:00 -> "6 م"
export function arClock(time) {
  const [h, mm] = String(time).split(':').map(Number);
  const suffix = h < 12 ? 'ص' : 'م';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return mm === 0 ? `${hour} ${suffix}` : `${hour}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export function ageFromYear(year) {
  return new Date().getFullYear() - Number(year);
}

// Arabic agrees with the number in four ways, not two: one, the dual, the 3-to-10
// plural and the 11-and-up singular. The dual already means two, so it stands on
// its own without a number in front of it.
export function arCount(n, one, two, few, many) {
  const v = Math.abs(Number(n) || 0);
  if (v === 2) return two;
  return `${v} ${v >= 3 && v <= 10 ? few : v === 1 ? one : many}`;
}
