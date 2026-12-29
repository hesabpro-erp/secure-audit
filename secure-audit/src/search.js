// A list page's search has to find what the row prints, in the language the
// page prints it in. A code and its label are two different strings, and a
// seeded name is printed in Arabic on one page and in English on another, so
// every field contributes the stored text, the code's label in both languages,
// and the English rendering of the value.
import { labelFor } from './codes.js';
import { enOf } from './i18n.js';

const CODE = /^[a-z]+:[a-z_]+$/;

export function norm(value) {
  return String(value ?? '')
    .replace(/[\u200e\u200f\u2066-\u2069\u0640]/g, '')
    .replace(/[\u064b-\u0652]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function haystack(values) {
  const parts = [];
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue;
    const raw = String(value);
    parts.push(norm(raw));
    if (CODE.test(raw)) {
      const ar = labelFor(raw, 'ar');
      const en = labelFor(raw, 'en');
      if (ar) parts.push(norm(ar));
      if (en) parts.push(norm(en));
    }
    const en = enOf(raw);
    if (en && en !== raw) parts.push(norm(en));
  }
  return parts.join(' ');
}

export function matches(hay, term) {
  const tokens = norm(term).split(' ').filter(Boolean);
  return tokens.every((token) => hay.includes(token));
}

export function search(rows, term, pick) {
  if (!norm(term)) return rows;
  return rows.filter((row) => matches(haystack(pick(row)), term));
}

// A capped table has to say how many rows it holds back, or the number in the
// card head claims the filter matched exactly what is on screen.
export function shown(rows, cap) {
  return { list: rows.slice(0, cap), total: rows.length };
}
