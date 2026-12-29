# Secure Audit — round-two work plan (working notes, not part of the app)

Base: commit 5dc0f35. Live: https://secure-audit.onrender.com (owner app /app, phones /m/agent, /m/client).

## Survey at 5dc0f35
- No i18n module: every string hardcoded Arabic in src/views/*.js. Item 2 is a build, not a fix.
- No delete anywhere: zero delete routes in server.js. Item 3 both halves are from nothing.
- Pricing/plan strings in src/views/landing.js and src/views/layout.js nav.
- Logo is a plain text wordmark (BRAND) in header, sidebar, login; no mark/lockup.
- Forms: admin 5, login 4, mobile 2.
- 14-day chart clipping was fixed in 5dc0f35 — verify only.
- Sizes: src ~1,000 lines, public/styles.css 393 lines.

## Order of work
1. src/i18n.js: DICT.ar (source strings) + DICT.en, t(), isEn(), langFromRequest, langCookie, localizeHtml-style pass (copy the help-desk-cloud pattern: Arabic templates + post-render translation pass), ?lang= + cookie persistence, html lang/dir.
2. Kill template smell: remove pricing/plans/trial strings and the nav item; CTAs become دخول / اطلب عرضاً.
3. Logo lockup: one inline SVG mark + wordmark component used in landing header, sidebar, login, both phone apps; keep favicon.svg.
4. CRUD: findings create form + delete with confirm (POST routes, guard role); admin/staff add + delete with self-delete and last-admin guards; new accounts log in immediately; demo accounts unchanged.
5. Responsive: 375 / 768 / 1280 / 1920, no h-scroll, tables stack on phone, sidebar drawer.
6. Polish: inline SVG icons only, no emoji, chart axis dates + legend, KPI labels sentence case and true at any count, no duplicated numbers on a page.

## House conventions learned the hard way (apply to every page)
- direction on <html> only; never `body { direction }`; convert `text-align: right` to `start`.
- No `overflow-x: hidden` on html/body (kills sticky sidebars) — use `overflow-x: clip`.
- Money, prices, references atomic: NBSP between number and currency, `.price`/`.ref` spans with white-space: nowrap; KPI values nowrap + smaller size when long.
- KPI label must contain its noun and stay true at any count; sentence case across a row.
- Demo accounts: three-line shape — role / email · password / what you get.
- No dev-speak lines ("hashed passwords").
- Landing: floating phone mock must not overlap cards at 1280 or 1920 (reserve grid space).
- Screenshots: frame must contain the table header plus at least two rows, or the full page; state the frame size in the report.

## Reusable tooling
- /workspace/tools/measure.mjs — puppeteer measurement of money/KPI line wraps, body dir, h-scroll. Run from an app dir with puppeteer-core installed there.
