import { getSetting } from '../db.js';
import { dirOf, otherLang, getLang } from '../i18n.js';
import { pagerHref } from '../pager.js';

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function doc({ title, description = '', body, bodyClass = '', lang = getLang(), head = '' }) {
  return `<!doctype html>
<html lang="${lang}" dir="${dirOf(lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="preload" href="/fonts/Tajawal-700.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/styles.css" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
${head}
</head>
<body class="${esc(bodyClass)}">
${body}
</body>
</html>`;
}

const ICONS = {
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  scope: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3"/><path d="M8 12h8"/>',
  bug: '<circle cx="12" cy="13" r="5"/><path d="M12 8V5M8 6l1.5 2M16 6l-1.5 2M6 13H3M21 13h-3M7 18l-2 2M17 18l2 2"/>',
  wrench: '<path d="M14.5 6a4 4 0 0 0 5 5L10 20.5 3.5 14z"/><path d="M16 3l5 5"/>',
  risk: '<path d="M12 3l9 16H3z"/><path d="M12 9v5M12 16.5h.01"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-4M12.5 16V8M17 16v-6"/>',
  plug: '<path d="M9 3v6M15 3v6"/><path d="M6 9h12v3a6 6 0 0 1-12 0z"/><path d="M12 18v3"/>',
  shield: '<path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  users: '<circle cx="9" cy="8" r="3.4"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3.4 3.4 0 0 1 0 6.6"/><path d="M18 20a5.6 5.6 0 0 0-2-4.3"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10.5 20a2 2 0 0 0 3 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V8a4 4 0 0 1 8 0v2"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h4"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
};

export function icon(name, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

export function globeIcon() {
  return `<svg class="globe" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/></svg>`;
}

export const BRAND = 'حصن';

// The mark: a keep with battlements over a shield field, one weight, drawn to read
// at 16px in the topbar and at 40px on the landing.
export function logoMark(size = 28) {
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true">
  <path d="M16 2.5l10 4.2v8.1c0 6.4-4.2 11.6-10 14.2-5.8-2.6-10-7.8-10-14.2V6.7z" fill="currentColor" opacity=".14"/>
  <path d="M16 2.5l10 4.2v8.1c0 6.4-4.2 11.6-10 14.2-5.8-2.6-10-7.8-10-14.2V6.7z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M11 12.5v-3h2.6v1.7h2.4V9.5h2.4v1.7h2.6v3z" fill="currentColor"/>
  <path d="M12.4 17.2h7.2v4.4h-7.2z" fill="currentColor" opacity=".55"/>
</svg>`;
}

export function lockup(size = 28) {
  return `<span class="lockup">${logoMark(size)}<span class="lockup-name">${BRAND}</span></span>`;
}

export function langPill(lang, path) {
  return `<a class="lang-pill" href="/lang/${otherLang(lang)}?next=${encodeURIComponent(path)}">${globeIcon()}<span>${lang === 'ar' ? 'EN' : 'عربي'}</span></a>`;
}

export function publicNav({ active = '', lang = getLang(), path = '/' } = {}) {
  const links = [['/', 'الرئيسية'], ['/#assets', 'الأصول'], ['/#checks', 'الفحص'], ['/#reports', 'التقارير']];
  return `<header class="nav">
  <div class="nav-inner">
    <a class="brand" href="/">${lockup(28)}</a>
    <nav class="nav-links">
      ${links.map(([href, label]) => `<a href="${href}"${active === label ? ' class="on"' : ''}>${label}</a>`).join('\n      ')}
    </nav>
    <div class="nav-actions">
      ${langPill(lang, path)}
      <a class="btn btn-cta" href="/login">دخول</a>
    </div>
  </div>
</header>`;
}

function footerNote() {
  const value = String(getSetting('footer_note', '') || '').trim();
  return /بيانات تجريبية|demo data/i.test(value) ? '' : value;
}

export function publicFooter({ t, lang }) {
  return `<footer class="footer">
  <div class="footer-inner">
    <div>
      <div class="brand" style="margin:0 0 8px;font-size:20px">${lockup(24)}</div>
      <p style="color:#5b6d63;font-size:13.5px;max-width:300px">منصة فحص أمني: جرد الأصول، فحوصات دورية، إدارة الثغرات والمعالجة، سجل مخاطر وتقارير شهرية — بالعربي على الكمبيوتر والموبايل.</p>
    </div>
    <div><h4>المنصة</h4><ul><li><a href="/#assets">الأصول</a></li><li><a href="/#checks">الفحص</a></li><li><a href="/login">تسجيل الدخول</a></li></ul></div>
    <div><h4>التواصل</h4><ul><li><span dir="ltr">${esc(getSetting('support_email', 'support@hisn.app'))}</span></li><li><span dir="ltr">${esc(getSetting('support_phone', '0100 774 2211'))}</span></li><li>${esc(getSetting('scan_window', '١٢ ص — ٥ ص'))}</li></ul></div>
    <div><h4>الثقة</h4><ul><li>سياسة الأمان</li><li>اتفاقية الخدمة</li><li>الإبلاغ عن ثغرة</li></ul></div>
  </div>
  <div class="note">${footerNote() ? esc(footerNote()) + ' · ' : ''}© 2026 ${BRAND}</div>
</footer>`;
}

const NAV = [
  ['/app', 'لوحة التحكم', 'home'],
  ['/app/assets', 'الأصول', 'server'],
  ['/app/scope', 'النطاق', 'scope'],
  ['/app/checks', 'الفحوصات', 'scan'],
  ['/app/findings', 'الثغرات', 'bug'],
  ['/app/remediation', 'المعالجة', 'wrench'],
  ['/app/risk', 'سجل المخاطر', 'risk'],
  ['/app/reports', 'التقارير', 'chart'],
  ['/app/integrations', 'التكاملات', 'plug'],
  ['/app/team', 'الفريق', 'users'],
  ['/app/admin', 'الإدارة', 'shield'],
];

export function adminShell({ user, title, active, content, flash = '', error = '', lang = getLang(), path = '/app' }) {
  const shell = `<div class="shell">
  <aside class="sidebar" id="sidebar">
    <div class="side-brand">${lockup(24)}<button class="icon-btn side-close" type="button" data-drawer-close aria-label="إغلاق القائمة">${icon('close', 16)}</button></div>
    <nav class="side-nav">
      ${NAV.map(([href, label, ico]) => `<a href="${href}"${href === active ? ' class="active"' : ''}><span class="ico">${icon(ico, 16)}</span><span class="lbl">${label}</span></a>`).join('\n      ')}
    </nav>
    <div class="side-foot">
      <div class="who">${esc(user.name)}</div>
      <div>${esc(user.job_title)}</div>
      <form method="post" action="/logout" style="margin-top:8px">
        <button class="btn btn-sm btn-outline" type="submit" style="width:100%">تسجيل الخروج</button>
      </form>
    </div>
  </aside>
  <div class="main">
    <header class="topbar">
      <button class="icon-btn drawer-btn" type="button" data-drawer-open aria-label="القائمة">${icon('menu', 18)}</button>
      <h1>${esc(title)}</h1>
      <span class="spacer"></span>
      <button class="icon-btn" type="button" title="التنبيهات">${icon('bell', 18)}<span class="dot">5</span></button>
      ${langPill(lang, path)}
      <span class="user-chip"><span class="avatar">${icon('user', 15)}</span>${esc(user.job_title)}</span>
    </header>
    <div class="content">
      ${flash ? `<div class="alert alert-ok">${esc(flash)}</div>` : ''}
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      ${content}
    </div>
  </div>
  <div class="drawer-backdrop" data-drawer-close hidden></div>
</div>`;
  return doc({ title: `${title} · ${BRAND}`, description: title, body: shell, lang, head: DRAWER_JS });
}

// The sidebar is a drawer between the tablet and phone breakpoints; the button,
// the backdrop and Escape all close it, and none of this is needed at 390 or 1280.
const DRAWER_JS = `<script>
(function () {
  function ready() {
    var body = document.body;
    var backdrop = document.querySelector('.drawer-backdrop');
    function set(open) {
      body.classList.toggle('drawer-open', open);
      if (backdrop) backdrop.hidden = !open;
    }
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-drawer-open]')) set(true);
      else if (e.target.closest('[data-drawer-close]') || e.target === backdrop) set(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    if (location.hash === '#drawer') set(true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
</script>`;


// The pager sits under the table it pages. Previous and next are the controls
// that matter; the middle says which page of how many, and every link carries
// the current filters and the language.
export function pager({ lang, path, filters, page, pages }) {
  if (!pages || pages < 2) return '';
  const label = (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(n);
  const prev = page > 1
    ? `<a class="btn btn-sm btn-outline" href="${esc(pagerHref(path, filters, lang, page - 1))}">السابق</a>`
    : `<span class="btn btn-sm btn-outline is-off" aria-disabled="true">السابق</span>`;
  const next = page < pages
    ? `<a class="btn btn-sm btn-outline" href="${esc(pagerHref(path, filters, lang, page + 1))}">التالي</a>`
    : `<span class="btn btn-sm btn-outline is-off" aria-disabled="true">التالي</span>`;
  const nums = [];
  for (let n = 1; n <= pages; n++) {
    if (pages > 7 && n > 2 && n < pages - 1 && Math.abs(n - page) > 1) {
      if (nums[nums.length - 1] !== '…') nums.push('…');
      continue;
    }
    nums.push(n === page
      ? `<span class="pager-num is-on" aria-current="page">${label(n)}</span>`
      : `<a class="pager-num" href="${esc(pagerHref(path, filters, lang, n))}">${label(n)}</a>`);
  }
  return `<nav class="pager" aria-label="تصفح الصفحات">
    ${prev}
    <span class="pager-mid">${nums.join('')}<span class="pager-count">صفحة ${label(page)} من ${label(pages)}</span></span>
    ${next}
  </nav>`;
}
