// Enumerated values are stored as codes, never as display labels. The label
// for a code lives here, in both languages, and is applied at render time.
// The code is the same string in the database whatever language the operator
// reads the page in, so a query never compares against a translated word.

export const CODES = {
  sev: {
    critical: { ar: 'حرج', en: 'Critical' },
    high: { ar: 'مرتفع', en: 'High' },
    medium: { ar: 'متوسط', en: 'Medium' },
    low: { ar: 'منخفض', en: 'Low' },
  },
  fst: {
    open: { ar: 'مفتوح', en: 'Open' },
    fixing: { ar: 'قيد المعالجة', en: 'In progress' },
    fixed: { ar: 'تم الإصلاح', en: 'Fixed' },
    accepted: { ar: 'مقبول', en: 'Accepted' },
  },
  ast: {
    healthy: { ar: 'سليم', en: 'Healthy' },
    review: { ar: 'قيد الفحص', en: 'Under review' },
    outdated: { ar: 'تحديث مطلوب', en: 'Update needed' },
    exposed: { ar: 'معرّض', en: 'Exposed' },
  },
  env: {
    prod: { ar: 'إنتاج', en: 'Production' },
    test: { ar: 'اختبار', en: 'Staging' },
    dev: { ar: 'تطوير', en: 'Development' },
  },
  crit: {
    critical: { ar: 'حرج', en: 'Critical' },
    high: { ar: 'مرتفع', en: 'High' },
    medium: { ar: 'متوسط', en: 'Medium' },
    low: { ar: 'منخفض', en: 'Low' },
  },
  chk: {
    done: { ar: 'مكتمل', en: 'Complete' },
    running: { ar: 'قيد التشغيل', en: 'Running' },
    failed: { ar: 'فشل', en: 'Failed' },
  },
  rem: {
    fixing: { ar: 'قيد المعالجة', en: 'In progress' },
    fixed: { ar: 'تم الإصلاح', en: 'Fixed' },
    awaiting: { ar: 'بانتظار الموافقة', en: 'Awaiting approval' },
  },
  risk: {
    open: { ar: 'مفتوح', en: 'Open' },
    fixing: { ar: 'قيد المعالجة', en: 'In progress' },
    closed: { ar: 'مغلق', en: 'Closed' },
  },
  intg: {
    connected: { ar: 'متصل', en: 'Connected' },
    needs_auth: { ar: 'يحتاج إذن', en: 'Needs permission' },
  },
  an: {
    available: { ar: 'متاح', en: 'Available' },
    leave: { ar: 'في إجازة', en: 'On leave' },
  },
  lvl: {
    low: { ar: 'منخفض', en: 'Low' },
    medium: { ar: 'متوسط', en: 'Medium' },
    high: { ar: 'مرتفع', en: 'High' },
  },
  rpt: {
    ready: { ar: 'جاهز', en: 'Ready' },
    published: { ar: 'منشور', en: 'Published' },
  },
};

export function labelFor(code, lang) {
  const [group, key] = String(code).split(':');
  const set = CODES[group];
  if (!set || !set[key]) return null;
  return set[key][lang] || set[key].ar;
}

export function codeForLabel(group, label) {
  const set = CODES[group] || {};
  for (const [key, value] of Object.entries(set)) {
    if (value.ar === label || value.en === label) return `${group}:${key}`;
  }
  return null;
}

export function codeList(group) {
  return Object.keys(CODES[group] || {}).map((key) => `${group}:${key}`);
}
