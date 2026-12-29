// One pager for every capped list. The page size is the size the list already
// used; what changes is that the rows past it are reachable, and that every
// link carries the filters and the language so page 3 is still the same list.
export function pageOf(rows, page = 1, size = 40) {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, Number(page) || 1), pages);
  return { rows: rows.slice((current - 1) * size, current * size), total, page: current, pages, size };
}

export function pagerHref(path, filters, lang, page) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (key === 'page' || key === 'p') continue;
    if (value !== undefined && value !== null && String(value) !== '') qs.set(key, String(value));
  }
  if (page > 1) qs.set('p', String(page));
  qs.set('lang', lang);
  return `${path}?${qs.toString()}`;
}
