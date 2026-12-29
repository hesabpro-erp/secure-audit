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

## Progress log
- 0ef0213 (on 5dc0f35): src/i18n.js added — LANGS, resolveLang, per-request setLang/getLang, EN dictionary keyed on Arabic source strings, whole-node PATTERNS for interpolated strings, localize(html, lang) rewrites <html lang/dir>, text nodes and placeholder/title/aria-label/alt, restores script/style blocks, converts Arabic-Indic digits. /lang/:lang route + sa_lang cookie (1 year). Nav pill is a real link (langPill()). Pricing block, plans array, nav item and footer link removed; CTA now دخول. Login demo rows: role / email · password / what you get.
- Verified: EN landing html lang="en" dir="ltr", Arabic tokens 379 -> 75 (remaining = seeded data values + <title>); EN login 18 (the new demo "what you get" lines).
- App has NO client-side JS (no public/*.js, no <script>, no innerHTML/fetch, no inline handlers, no CSS content: words). Every interaction is a GET form or POST+302. localize pass is sound app-wide.
- Decision: confirm-delete is a server-rendered page (not JS confirm()), so its text passes through the dictionary.

## Next
1. Display-value map (dv(lang, value)) for seeded data: 12 finding titles, 20 asset names, 6 kinds, 6 check names, 6 risk titles, 8 remediation actions, 6 analyst names/roles/teams, plus all enumerations. Wire into landing + admin + mobile views.
2. Logo mark: shield/battlement inline SVG, 16px topbar to hero, used in nav/sidebar/login/phone.
3. CRUD: findings/assets/accounts create + delete, server-rendered confirm page, refusal message when referenced ("this asset has 14 findings..."), cannot delete signed-in account, cannot delete last admin.
4. Charts: 3 labels (first/mid/last via same helper as tooltip), legend naming both series, per-bar tooltip — landing hero AND dashboard.
5. Phone apps /m/agent /m/client, width sweep 375/768/1280/1920 with scrollWidth numbers, EN + AR.
6. Last, if run remains: real CVEs per finding template (NVD-checked, CVSS from the record, blank where none).

## Run 2 progress (commit bceba8c)
- i18n-data.js: DATA_EN with every seeded data string (kinds, 20 asset bases, 6 check names, 12 finding titles, 8 actions, 6 risk titles, 6 analysts + roles + teams, integration kinds/statuses, record statuses) + MONTH_WORDS.
- i18n.js core(): exact map -> indexed map with Latin digits -> month/year -> patterns -> "Monthly security report — X" -> "known base name + number" -> ' · ' segment composition (recursive). This makes composed rows like "خادم ويب · إنتاج · AST-1015" translate without 434 separate entries.
- Measured with a puppeteer text-node sweep over /, /login, all 11 admin screens and both phone apps in EN: 434 unique Arabic strings -> 1, the toggle label "عربي" (intentional).
- EN width sweep: /, /app, /app/findings at 375/768/1280/1920 - scrollWidth == viewport, overflow 0, body dir ltr, html lang en, arabicTokens 0-1.
- Screenshots: 41-landing-en, 42-dashboard-en, 43-findings-en, 44-mobile-agent-en (viewport 1278x899).

## Known defects seen in the frames, not yet fixed
- Findings table: reference column wraps ("FND-1203" over two lines) and CVE column wraps ("CVE-2025-2371"). Needs the atomic-reference rule.
- Landing hero chart: no axis labels, no legend. Dashboard chart: a label on every bar.
- No logo mark yet (text wordmark "Hisn"). No create/delete anywhere.

## Run 3 (commits bceba8c -> 5babdbe)
Done: charts (3 marks + legend + one colour) on landing and dashboard; warning badge colour; ref/CVE nowrap (verified 0 of 50 cells wrap, measured with text-range line counts); logo mark + lockup; KPI hints that reconcile (412 = 334+38+26+14; 264 = 188+41+21+14) with the two overlapping facts moved to a note; KPI labels capitalised; CRUD for findings and accounts with server-rendered confirm, asset delete refusal (409 + count), not-found 404, self-delete and last-admin guards. New file src/views/forms.js (confirmPage, noticePage, findingFormPage). New queries: assetOptions, nextFindingRef, createFinding, findingById, deleteFinding, assetById, findingsForAsset, deleteAsset, userById, userByEmail, adminCount, createUser, deleteUser.
Schema gotcha: users has analyst_id and client_id (NOT customer_id).
Seed facts for CVE work: 12 finding-title templates, 6 check names, 20 asset names, 6 risk titles, 8 remediation actions; CVE ids invented as CVE-2025-<random 1000-9999> on ~60% of rows and CVSS derived from the severity bucket.

## Still open
1. Phone apps' own actions (/m/agent, /m/client) — not audited for the five delete rules or for CRUD.
2. Arabic width sweep 375/768/1280/1920 with documentElement.scrollWidth + body.scrollWidth reported per page (RTL rule: viewport captures only, never full-page).
3. CVEs last, only if run remains: real NVD-checked ids matching each of the 12 finding templates, CVSS from the record, blank where none.
4. Five delete rules not yet checked on help-desk and farm-os (row control, named confirm, refusal on referenced records, not-found, self/last-admin guards).

## Run 4 (7cfa874 + sweep)
- Phone apps: analyst list has a per-finding status control posting to /m/agent/finding/:id with an ownership check (a finding not on that analyst's list is refused with a message); the old "update the first finding" form is gone. Owner app's scan request writes a scan_requests row (new table in db.js schema) and the app lists the owner's requests back to them; an empty note is refused.
- scripts/sweep.mjs added: 15 pages x 4 widths x 2 languages. A non-200 fails the run BEFORE width/direction checks (a broken page is plain HTML with no direction and would otherwise pass). Last run: ALL GREEN, 120 checks, overflow 0, AR rtl / EN ltr, EN arabic tokens 1 (the toggle).
- Numerals: one system both languages (latinDigits in localize for AR too); scan_window seed and stored row changed to Western digits.
- Bidi: phone and email carry dir="ltr" + unicode-bidi isolate.
- Phone width: console nav is a scrolling strip under 720px; shell/sidebar/main get min-width 0 so it does not blow the viewport.
- Known: the seed still writes some Arabic-Indic digits in finding titles ("منفذ ٢٢") but localize converts them on render, so pages are consistent.
