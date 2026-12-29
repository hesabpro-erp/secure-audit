import { labelFor } from './codes.js';
// One language layer for the whole app. Arabic is the source: templates stay as
// they are and every response passes through localize(), which swaps known
// Arabic text for English and flips the document to LTR.

import { DATA_EN, MONTH_WORDS } from './i18n-data.js';

export const LANGS = ['ar', 'en'];
export const DEFAULT_LANG = 'ar';
export const LANG_COOKIE = 'sa_lang';

export const dirOf = (lang) => (lang === 'ar' ? 'rtl' : 'ltr');
export const otherLang = (lang) => (lang === 'ar' ? 'en' : 'ar');

// Rendering is synchronous, so one request-scoped language is enough.
let currentLang = DEFAULT_LANG;
export function setLang(lang) { currentLang = LANGS.includes(lang) ? lang : DEFAULT_LANG; return currentLang; }
export function getLang() { return currentLang; }

export function resolveLang(cookieValue, queryValue) {
  if (LANGS.includes(queryValue)) return queryValue;
  if (LANGS.includes(cookieValue)) return cookieValue;
  return DEFAULT_LANG;
}

export const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const MONTHS_EN_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Arabic source string -> English. Exact matches on a whole text node or attribute.
export const EN = {
  // brand and chrome
  'حصن': 'Hisn',
  'الرئيسية': 'Home',
  'الأصول': 'Assets',
  'الفحص': 'Checks',
  'التقارير': 'Reports',
  'دخول': 'Sign in',
  'تسجيل الدخول': 'Sign in',
  'تسجيل الخروج': 'Sign out',
  'المنصة': 'Platform',
  'التواصل': 'Contact',
  'الثقة': 'Trust',
  'سياسة الأمان': 'Security policy',
  'اتفاقية الخدمة': 'Terms of service',
  'الإبلاغ عن ثغرة': 'Report a vulnerability',
  'منصة فحص أمني عربية': 'An Arabic security scanning platform',
  'التنبيهات': 'Notifications',
  'فحص': 'checks',
  'مهمة': 'tasks',
  'صف': 'rows',
  'أصل': 'assets',
  'القائمة': 'Menu',
  'إغلاق القائمة': 'Close menu',
  'حذف': 'Delete',
  'حالة الثغرة': 'Finding status',
  'السابق': 'Previous',
  'الصفحة غير موجودة': 'Page not found',
  'الرابط ده مش موجود في اللوحة.': 'That link is not part of the console.',
  'الرابط ده مش موجود.': 'That link does not exist.',
  'مش ممكن نكمل العملية': 'We cannot complete this',
  'مش ممكن نكمل العملية: فيه سجل مرتبط بالسجل ده، أو أصل مذكور فيها مش موجود.': 'A record still points at this one, or an asset it names is missing.',
  'رجوع للوحة': 'Back to the dashboard',
  'رجوع': 'Back',
  'رجوع للأصول': 'Back to assets',
  'رجوع للثغرات': 'Back to findings',
  'الرئيسية': 'Home',
  'السجل مش موجود': 'Record not found',
  'الأصل غير موجود': 'Asset not found',
  'الثغرة غير موجودة': 'Finding not found',
  'يمكن حد حذفه قبل كده، أو الرابط قديم.': 'It may have been deleted, or the link is old.',
  'يمكن حد حذفها قبل كده، أو الرابط قديم.': 'It may have been deleted, or the link is old.',
  'التالي': 'Next',
  'تصفح الصفحات': 'Pagination',
  'ابحث بالاسم أو الكود أو عنوان IP': 'Search by name, code or IP address',
  'ابحث بالعنوان أو المرجع أو الأصل': 'Search by title, reference or asset',
  'اكتب الأصل والسبب': 'Name the asset and the reason',
  'الرجوع': 'Back',

  // admin shell
  'لوحة التحكم': 'Dashboard',
  'النطاق': 'Scope',
  'الفحوصات': 'Checks',
  'الثغرات': 'Findings',
  'المعالجة': 'Remediation',
  'سجل المخاطر': 'Risk register',
  'التكاملات': 'Integrations',
  'الفريق': 'Team',
  'الإدارة': 'Admin',

  // landing
  'اعرف أصولك وأقفل ثغراتك': 'Know your assets, close your gaps',
  'نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي. جرد لكل أصل، فحوصات دورية، ثغرات مرتبة بالخطورة، ومعالجة بتواريخ محددة.':
    'Fast and simple on desktop and phone, in Arabic and English. Every asset inventoried, checks on a schedule, findings ranked by severity, fixes with due dates.',
  'جرّب دلوقتي': 'Try it now',
  'شاهد العرض': 'See the tour',
  'أصل': 'Assets',
  'ثغرات حرجة': 'Critical findings',
  'تم إصلاحه': 'Fixed',
  'حالة الأمان': 'Security status',
  'خادم الويب': 'Web server',
  'قاعدة البيانات': 'Database',
  'الجدار الناري': 'Firewall',
  'تقرير الشهر': 'Monthly report',
  'تحديث مطلوب': 'Update needed',
  'سليمة': 'Healthy',
  'سليم': 'Healthy',
  'جاهز': 'Ready',
  'أصولك في مكان واحد': 'Your assets in one place',
  'توزيع الأصول': 'Asset mix',
  'تقارير جاهزة للإدارة': 'Reports ready for management',
  'تقرير شهري': 'Monthly report',
  'تقرير شهري بتغطية الفحص والثغرات المفتوحة والمغلقة.': 'A monthly report with scan coverage and open and closed findings.',
  'حسب النوع، وكم أصلًا في كل نوع يحتاج انتباهًا.': 'By kind, and how many assets of each kind need attention.',
  'فريق الأمن': 'Security team',
  'ستة متخصصين: اختبار ثغرات، بنية، معالجة، مراقبة، وامتثال.': 'Six specialists: testing, infrastructure, remediation, monitoring and compliance.',
  'جرد الأصول': 'Asset inventory',
  'كل خادم وقاعدة وتطبيق وشبكة بمالك وبيئة ودرجة خطورة.': 'Every server, database, app and network, with an owner, environment and criticality.',
  'فحص دوري': 'Scheduled checks',
  'إدارة الثغرات': 'Finding management',
  'معالجة بتواريخ': 'Fixes with due dates',
  'إجراء لكل ثغرة، مسؤول، تاريخ استحقاق، ونسبة تقدم.': 'An action per finding, an owner, a due date and progress.',
  '٤١ أصلًا يحتاج تحديثًا': '41 assets need updating',
  '٤٨ قاعدة تحت الفحص': '48 databases under scan',
  '٤٠ جهازًا مُدارًا': '40 managed devices',
  'تغطية فحص ٩٤٪': '94% scan coverage',
  'جاهز تعرف وضع أمانك الآن؟': 'Want to see where your security stands?',
  'ادخل على اللوحة': 'Open the console',
  'منصة فحص أمني: جرد الأصول، فحوصات دورية، إدارة الثغرات والمعالجة، سجل مخاطر وتقارير شهرية — بالعربي على الكمبيوتر والموبايل.':
    'A security scanning platform: asset inventory, scheduled checks, findings and remediation, a risk register and monthly reports, in Arabic on desktop and phone.',
  '١٢ ص — ٥ ص': '12 am - 5 am',

  // login
  'أصولك وثغراتك في لوحة واحدة': 'Your assets and findings in one console',
  'جرد أصول، فحوصات دورية، ثغرات مرتبة بالخطورة، معالجة بتواريخ استحقاق، وتقارير شهرية جاهزة للإدارة.':
    'Asset inventory, scheduled checks, findings ranked by severity, fixes with due dates and monthly reports ready for management.',
  'ادخل بحساب فريق الأمن أو حساب مالك الأصول.': 'Sign in with a security team account or an asset owner account.',
  'البريد الإلكتروني': 'Email',
  'كلمة المرور': 'Password',
  'حسابات تجريبية للدخول السريع': 'Demo accounts, one click to sign in',
  'مدير أمن المعلومات': 'Information security manager',
  'محللة ثغرات': 'Vulnerability analyst',
  'مالك الأصول': 'Asset owner',
  'البريد الإلكتروني أو كلمة المرور غير صحيحة': 'That email or password is not right',
  'الصفحة غير موجودة': 'Page not found',
  'حدث خطأ غير متوقع': 'Something went wrong',

  // common
  'حفظ': 'Save',
  'إلغاء': 'Cancel',
  'حذف': 'Delete',
  'إضافة': 'Add',
  'عرض': 'View',
  'الكل': 'All',
  'بحث': 'Search',
  'تصفية': 'Filter',
  'إعادة ضبط': 'Reset',
  'لا توجد بيانات': 'No data',
  'الإجراءات': 'Actions',
  'الحالة': 'Status',
  'الخطورة': 'Severity',
  'الأصل': 'Asset',
  'المسؤول': 'Owner',
  'التاريخ': 'Date',
  'المرجع': 'Reference',
  'الاسم': 'Name',
  'الدور': 'Role',
  'مفتوح': 'Open',
  'مغلق': 'Closed',
  'حرج': 'Critical',
  'مرتفع': 'High',
  'متوسط': 'Medium',
  'منخفض': 'Low',
  'قيد المعالجة': 'In progress',
  'تم الإصلاح': 'Fixed',
  'مقبول': 'Accepted',
  'بانتظار الموافقة': 'Awaiting approval',
  'إنتاج': 'Production',
  'اختبار': 'Staging',
  'تطوير': 'Development',
  'معرّض': 'Exposed',
  'قيد الفحص': 'Under review',
  'إجمالي الأصول': 'Total assets',
  'أنت': 'You',
  'إضافة حساب': 'Add account',
  'المسمى الوظيفي': 'Job title',
  'ثغرة جديدة': 'New finding',
  'حالة الثغرة': 'Finding status',
  'طلباتي': 'My requests',
  'جديد': 'New',

};

// Whole-node patterns for strings built with numbers or data.
const PATTERNS = [
  [/^(\d[\d,]*)\s*أصلًا مصنفًا حسب النوع والبيئة والخطورة، مع مالك مسؤول لكل أصل\.$/,
    (m, n) => `${n} assets, sorted by kind, environment and criticality, each with an owner.`],
  [/^(\d[\d,]*)\s*فحصًا مسجلًا على المنافذ والتحديثات والتكوين والشهادات\.$/,
    (m, n) => `${n} recorded checks across ports, updates, configuration and certificates.`],
  [/^(\d[\d,]*)\s*ثغرة مرتبة بالخطورة ورقم CVE وتاريخ اكتشاف\.$/,
    (m, n) => `${n} findings ranked by severity, with CVE and discovery date.`],
  [/^(\d[\d,]*)\s*أصلًا · (\d[\d,]*) يحتاج متابعة$/,
    (m, a, b) => `${a} assets · ${b} need follow-up`],
  [/^(\d[\d,]*)\s*ثغرة · تغطية ([\d,]+%)$/,
    (m, n, p) => `${n} findings · ${p} coverage`],
  [/^(\d[\d,]*)\s*ثغرة · تغطية ([\d,]+٪)$/,
    (m, n, p) => `${n} findings · ${p.replace('٪', '%')} coverage`],
  [/^(\d[\d,]*)\s*ثغرة$/, (m, n) => `${n} findings`],
  [/^(\d[\d,]*)\s*مُصلحة$/, (m, n) => `${n} fixed`],
  [/^(\d[\d,]*)\s*أصلًا و(\d[\d,]*) ثغرة حرجة مفتوحة على حصن\.$/,
    (m, a, b) => `${a} assets and ${b} critical findings open on Hisn.`],
  [/^(\d[\d,]*)\s*أصلًا$/, (m, n) => `${n} assets`],
  [/^(\d+)\s+(يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)$/,
    (m, d, mon) => `${d} ${MONTHS_EN_SHORT[MONTHS_AR.indexOf(mon)]}`],
  [/^(.*) · حصن$/, (m, head) => `${translateText(head)} · Hisn`],
  [/^(\d[\d,]*) من (\d[\d,]*)\s+(.+)$/, (m, a, b, unit) => `${a} of ${b} ${translateText(unit)}`],
  [/^صفحة (\d[\d,]*) من (\d[\d,]*)$/, (m, a, b) => `Page ${a} of ${b}`],
  [/^(\d[\d,]*) من (\d[\d,]*)$/, (m, a, b) => `${a} of ${b}`],
  [/^(\d[\d,]*) د$/, (m, n) => `${n} min`],
  [/^(\d[\d,]*) ملاحظة$/, (m, n) => `${n} notes`],
  [/^(\d[\d,]*) مفتوحة$/, (m, n) => `${n} open`],
  [/^(\d[\d,]*) حرجة مفتوحة$/, (m, n) => `${n} critical open`],
  [/^(\d[\d,]*) مهمة$/, (m, n) => `${n} tasks`],
  [/^(\d[\d,]*) حساب$/, (m, n) => `${n} accounts`],
  [/^(\d[\d,]*) فحص$/, (m, n) => `${n} checks`],
  [/^(\d[\d,]*) صف$/, (m, n) => `${n} rows`],
  [/^حمل العمل (\d+) من (\d+) · (.+)$/, (m, a, b, s2) => `Workload ${a} of ${b} · ${core(s2) || s2}`],
  [/^(\d[\d,]*) ثغرة · تغطية (\d+)% · (.+)$/, (m, n, p, d) => `${n} findings · ${p}% coverage · ${core(d) || d}`],
  [/^(\d[\d,]*) يحتاج متابعة$/, (m, n) => `${n} need follow-up`],
  [/^(\d[\d,]*) يحتاج تحديث$/, (m, n) => `${n} need updating`],
  [/^ثغرات تحتاج إجراءك \((\d+)\)$/, (m, n) => `Findings needing your action (${n})`],
  [/^من (\d+)$/, (m, n) => `of ${n}`],
  [/^(\d[\d,]*)% تغطية الفحص$/, (m, p) => `${p}% scan coverage`],
  [/^(\d[\d,]*)% من الأصول$/, (m, p) => `${p}% of assets`],
  [/^(\d[\d,]*)% نسبة النجاح$/, (m, p) => `${p}% success rate`],
  [/^(\d[\d,]*) تم إصلاحها$/, (m, n) => `${n} fixed`],
  [/^(\d[\d,]*) ثغرة مُصلحة$/, (m, n) => `${n} findings fixed`],
  [/^(\d[\d,]*) من (\d[\d,]*) ثغرة$/, (m, a, b) => `${a} of ${b} findings`],
  [/^(\d[\d,]*) بانتظار موافقة$/, (m, n) => `${n} awaiting approval`],
  [/^(\d[\d,]*) قيد التشغيل$/, (m, n) => `${n} running`],
  [/^(\d[\d,]*) متاح الآن$/, (m, n) => `${n} available now`],
  [/^(\d[\d,]*) أصل$/, (m, n) => `${n} assets`],
  [/^(\d[\d,]*) معرّض$/, (m, n) => `${n} exposed`],
  [/^(\d[\d,]*) مفتوحة · (\d[\d,]*) قيد المعالجة$/, (m, a, b) => `${a} open · ${b} in progress`],
  [/^(\d[\d,]*) مُصلحة · (\d[\d,]*) مقبولة المخاطر$/, (m, a, b) => `${a} fixed · ${b} risk accepted`],
  [/^(\d[\d,]*) أصل مصنف حرج الخطورة · (\d[\d,]*) ثغرة قيد المعالجة$/, (m, a, b) => `${a} assets marked critical · ${b} findings in progress`],
  [/^(\d[\d,]*) حرجة إجمالًا$/, (m, n) => `${n} critical in total`],
  [/^(\d[\d,]*) ثغرة مفتوحة إجمالًا$/, (m, n) => `${n} open findings in total`],
  [/^(\d[\d,]*) ثغرة مفتوحة$/, (m, n) => `${n} open findings`],
  [/^ثغرة واحدة مفتوحة$/, () => 'one open finding'],
  [/^(\d[\d,]*) قاعدة تحت الفحص$/, (m, n) => `${n} databases under scan`],
  [/^(\d[\d,]*) جهازًا مُدارًا$/, (m, n) => `${n} managed devices`],
  [/^تغطية فحص (\d[\d,]*)%$/, (m, p) => `${p}% scan coverage`],
  [/^(\d{1,2}) (ص|م) — (\d{1,2}) (ص|م)$/, (m, a, ap, b, bp) => `${a} ${ap === 'ص' ? 'am' : 'pm'} - ${b} ${bp === 'ص' ? 'am' : 'pm'}`],
  [/^(الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت) (\d+) (\S+)$/, (m, wd, d, mon) => `${WEEKDAYS_EN[['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'].indexOf(wd)]} ${d} ${MONTHS_EN_SHORT[MONTHS_AR.indexOf(mon)] || mon}`],
  [/^(.*) · © (\d{4}) حصن$/, (m, head, y) => `${core(head) || head} · © ${y} Hisn`],
  [/^© (\d{4}) حصن$/, (m, y) => `© ${y} Hisn`],
];

const ARABIC_INDIC = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '٪': '%' };

// Keys are also indexed with Latin digits, so a string the seed wrote with Arabic-Indic
// numerals still matches after the document-wide digit conversion.
function indexBoth(map) {
  const out = { ...map };
  for (const [k, v] of Object.entries(map)) {
    const k2 = latinDigits(k);
    if (k2 !== k && out[k2] === undefined) out[k2] = v;
  }
  return out;
}

export function latinDigits(text) {
  return String(text).replace(/[٠-٩٪]/g, (c) => ARABIC_INDIC[c] || c);
}

function core(raw) {
  const t = latinDigits(String(raw).trim());
  if (!t) return null;
  if (EN_I[t]) return EN_I[t];
  if (DATA_I[t]) return DATA_I[t];

  const ym = t.match(/^(\S+) (\d{4})$/);
  if (ym && MONTH_WORDS[ym[1]]) return `${MONTH_WORDS[ym[1]]} ${ym[2]}`;

  for (const [re, fn] of PATTERNS) {
    const m = t.match(re);
    if (m) return fn(...m);
  }

  const report = t.match(/^تقرير الأمان الشهري — (.+)$/);
  if (report) { const inner = core(report[1]); return `Monthly security report — ${inner || report[1]}`; }

  const num = t.match(/^(.*?)\s(\d+)$/);
  if (num) { const base = core(num[1]); if (base) return `${base} ${num[2]}`; }

  if (t.includes(' · ')) {
    const parts = t.split(' · ');
    const done = parts.map((x) => core(x));
    if (done.some(Boolean)) return parts.map((x, i) => done[i] ?? x).join(' · ');
  }
  return null;
}

// The English rendering of one value, for callers outside the page translator
// (the list search compares against what the page prints).
export function enOf(value) {
  return translateText(value);
}

function translateText(raw) {
  const text = String(raw);
  const trimmed = text.trim();
  if (!trimmed) return text;
  const out = core(trimmed);
  if (out === null || out === undefined) return text;
  return text.replace(trimmed, out);
}

function escAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Translate a rendered page: html lang/dir, text nodes, and the attributes people read.
const EN_I = indexBoth(EN);
const DATA_I = indexBoth(DATA_EN);

// Codes are what the database holds; labels are what a person reads. This is
// the one place a code becomes a word, for either language.
function labelPass(html, lang) {
  return html.replace(/>([^<>]+)</g, (match, text) => {
    if (text.indexOf(':') < 0) return match;
    const replaced = text.replace(/\b(?:sev|fst|ast|env|crit|chk|rem|risk|intg|an|rpt|lvl):[a-z_]+\b/g, (code) => labelFor(code, lang) || code);
    return replaced === text ? match : match.replace(text, replaced);
  });
}

export function localize(html, lang) {
  // One numeral system for the whole app, both languages: the counts come from
  // Intl('en-US'), so a seeded "٤٤٣" in Arabic next to them reads as two apps.
  if (lang === 'ar') return labelPass(latinDigits(html), 'ar');
  let out = html.replace(/<html([^>]*)>/, (m, attrs) => `<html${attrs
    .replace(/lang="[^"]*"/, 'lang="en"')
    .replace(/dir="[^"]*"/, 'dir="ltr"')}>`);

  // Leave script and style contents alone.
  const blocks = [];
  out = out.replace(/<(script|style)([\s\S]*?)<\/\1>/g, (m) => {
    blocks.push(m);
    return `\u0000BLOCK${blocks.length - 1}\u0000`;
  });

  out = out.replace(/>([^<>]+)</g, (m, text) => `>${translateText(text)}<`);
  out = out.replace(/(placeholder|title|aria-label|alt|data-label)="([^"]*)"/g, (m, attr, value) => `${attr}="${escAttr(translateText(value))}"`);
  out = out.replace(/(<meta name="description" content=")([^"]*)(")/g, (m, a, value, c) => `${a}${escAttr(translateText(value))}${c}`);
  out = latinDigits(out);

  out = out.replace(/\u0000BLOCK(\d+)\u0000/g, (m, i) => blocks[Number(i)]);
  return labelPass(out, 'en');
}
