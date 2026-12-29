import { createSchema, db, run, one } from './db.js';
import { hashPassword } from './auth.js';

let s = 771402;
const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const dayAgo = (n, h = 10) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, ri(0, 59), 0, 0); return d.toISOString().slice(0, 19).replace('T', ' '); };

const ANALYSTS = [
  ['محمود سليم', 'mahmoud@hisn.app', '0100 331 4455', 'مدير أمن المعلومات', 'الفريق الأول', 'tm-1.jpg', '2021-05-11', 20],
  ['هبة عاطف', 'heba@hisn.app', '0100 442 5566', 'محللة ثغرات', 'فريق الاختبار', 'tm-2.jpg', '2022-02-07', 24],
  ['ياسر كامل', 'yasser@hisn.app', '0111 553 6677', 'مهندس شبكات', 'فريق البنية', 'tm-3.jpg', '2022-09-19', 18],
  ['دعاء سمير', 'doaa@hisn.app', '0122 664 7788', 'مسؤولة معالجة', 'فريق المعالجة', 'tm-4.jpg', '2023-04-03', 22],
  ['أمين زكي', 'amin@hisn.app', '0128 775 8899', 'محلل SOC', 'فريق المراقبة', 'tm-5.jpg', '2023-11-27', 26],
  ['نادية فريد', 'nadia@hisn.app', '0106 886 9900', 'مديرة الامتثال', 'فريق الحوكمة', 'tm-6.jpg', '2024-06-16', 16],
];

const KINDS = [
  ['خادم ويب', 'cat-web.jpg', 64],
  ['قاعدة بيانات', 'cat-db.jpg', 48],
  ['جدار ناري', 'cat-fw.jpg', 40],
  ['تطبيق', 'cat-report.jpg', 56],
  ['شبكة', 'as-6.jpg', 32],
  ['جهاز طرفي', 'as-2.jpg', 24],
];
const ENVS = ['env:prod', 'env:test', 'env:dev'];
const CRITS = ['crit:critical', 'crit:high', 'crit:medium', 'crit:low'];
const ASSET_STATUS = ['ast:healthy', 'ast:outdated', 'ast:exposed', 'ast:review'];
const NAMES = ['خادم الويب الرئيسي', 'خادم الواجهة', 'قاعدة بيانات العملاء', 'قاعدة بيانات التقارير', 'جدار ناري خارجي', 'جدار ناري داخلي',
  'تطبيق الجوال', 'بوابة الدفع', 'شبكة الفرع الأول', 'شبكة الفرع الثاني', 'حاسب الإدارة', 'خادم الملفات', 'خادم البريد', 'بيئة الاختبار',
  'خادم النسخ الاحتياطي', 'موازن الحمل', 'خادم API', 'قاعدة بيانات الفواتير', 'جهاز المكتب الرئيسي', 'خادم المراقبة'];

const FINDING_TITLES = [
  'شهادة SSL منتهية على المنفذ ٤٤٣', 'نسخة قديمة من OpenSSL تحتوي ثغرة معروفة', 'منفذ ٢٢ مفتوح للعالم بدون قيود',
  'كلمات مرور ضعيفة على حساب الخدمة', 'صلاحيات مفرطة لمستخدم قاعدة البيانات', 'تسريب بيانات في سجل الأخطاء',
  'عدم تفعيل التحقق بخطوتين للإدارة', 'نسخ احتياطي غير مشفّر', 'بروتوكول TLS 1.0 ما زال مفعّلًا',
  'حماية من هجمات القوة الغاشمة غير مفعّلة', 'معلومات إصدار الخادم ظاهرة في الترويسة', 'سكربت إداري قديم قابل للتنفيذ',
];
// A finding carries a CVE only when a real published record matches it, and the
// score is the one in that record. An invented identifier is worse than none.
// CVE-2023-0286: OpenSSL X.400 type confusion, NVD base score 7.4.
const REAL_CVE = {
  'نسخة قديمة من OpenSSL تحتوي ثغرة معروفة': { cve: 'CVE-2023-0286', cvss: 7.4 },
};

const SEVS = ['sev:critical', 'sev:high', 'sev:medium', 'sev:low'];
const FSTAT = ['fst:open', 'fst:fixing', 'fst:fixed', 'fst:accepted'];

const REM_ACTIONS = ['تحديث الحزمة إلى الإصدار الآمن', 'إغلاق المنفذ وتقييد الوصول', 'تدوير كلمة المرور وتفعيل الخزنة',
  'تقليص الصلاحيات إلى الحد الأدنى', 'تفعيل التحقق بخطوتين', 'إعادة إصدار الشهادة', 'تشفير النسخ الاحتياطي', 'تحديث سياسة الجدار الناري'];

const RISK_TITLES = ['انقطاع خدمة الدفع', 'تسريب بيانات عملاء', 'اختراق حساب إداري', 'توقف النسخ الاحتياطي', 'ثغرة في مكتبة طرف ثالث', 'هجوم تصيّد على الفريق'];
const LEVELS = ['lvl:low', 'lvl:medium', 'lvl:high'];

function seedDatabase() {
  createSchema();
  db.exec(`DELETE FROM users; DELETE FROM settings; DELETE FROM analysts; DELETE FROM assets; DELETE FROM checks;
    DELETE FROM findings; DELETE FROM remediation; DELETE FROM risks; DELETE FROM reports; DELETE FROM integrations;`);

  ANALYSTS.forEach((a, i) => run('INSERT INTO analysts (id,name,email,phone,role,team,photo,hired_at,capacity,status) VALUES (?,?,?,?,?,?,?,?,?,?)',
    i + 1, a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], i === 5 ? 'an:leave' : 'an:available'));

  let n = 0;
  for (const [kind, photo, count] of KINDS) {
    for (let i = 0; i < count; i++) {
      n++;
      const st = rnd() < 0.09 ? 'ast:exposed' : rnd() < 0.16 ? 'ast:outdated' : rnd() < 0.1 ? 'ast:review' : 'ast:healthy';
      run('INSERT INTO assets (code,name,kind,env,owner,criticality,status,ip,photo,added_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
        `AST-${1000 + n}`, `${pick(NAMES)} ${i + 1}`, kind, pick(ENVS), pick(ANALYSTS)[0], pick(CRITS), st,
        `10.${ri(0, 9)}.${ri(0, 255)}.${ri(2, 254)}`, photo, dayAgo(ri(30, 700), 9));
    }
  }

  const assets = db.prepare('SELECT id, kind FROM assets').all();
  const CHECK_NAMES = ['فحص منافذ مفتوحة', 'فحص تحديثات الأمان', 'فحص التكوين الأساسي', 'فحص الشهادات', 'فحص الصلاحيات', 'فحص النسخ الاحتياطي'];
  for (let i = 0; i < 320; i++) {
    const a = pick(assets);
    run('INSERT INTO checks (code,name,kind,asset_id,last_run,duration_min,findings,status) VALUES (?,?,?,?,?,?,?,?)',
      `CHK-${4100 + i}`, `${pick(CHECK_NAMES)} · ${a.kind}`, pick(['منافذ', 'تحديثات', 'تكوين', 'شهادات', 'صلاحيات', 'نسخ']),
      a.id, dayAgo(ri(0, 13), ri(1, 22)), ri(2, 38), ri(0, 7), rnd() < 0.08 ? 'chk:failed' : rnd() < 0.2 ? 'chk:running' : 'chk:done');
  }

  const sevPlan = [];
  for (let i = 0; i < 412; i++) sevPlan.push(i < 9 ? 'sev:critical' : i < 96 ? 'sev:high' : i < 250 ? 'sev:medium' : 'sev:low');
  const fixedCount = 334;
  sevPlan.forEach((sev, i) => {
    const a = pick(assets);
    const status = i < 9 ? 'fst:open' : i - 9 < fixedCount ? 'fst:fixed' : i < fixedCount + 35 ? 'fst:fixing' : i < fixedCount + 49 ? 'fst:accepted' : 'fst:open';
    const title = pick(FINDING_TITLES);
    const real = REAL_CVE[title];
    run('INSERT INTO findings (ref,title,asset_id,severity,cve,cvss,discovered_at,status,owner) VALUES (?,?,?,?,?,?,?,?,?)',
      `FND-${1200 + i}`, title, a.id, sev,
      real ? real.cve : '—', real ? real.cvss : null,
      dayAgo(ri(0, 120), ri(1, 22)), status, pick(ANALYSTS)[0]);
  });

  const fixable = db.prepare("SELECT id, owner, severity FROM findings WHERE status IN ('fst:open','fst:fixing','fst:fixed') ORDER BY id LIMIT 180").all();
  fixable.forEach((f, i) => run('INSERT INTO remediation (ref,finding_id,action,owner,due_day,status,progress) VALUES (?,?,?,?,?,?,?)',
    `REM-${700 + i}`, f.id, pick(REM_ACTIONS), f.owner, dayAgo(-ri(1, 30), 12),
    f.severity === 'sev:critical' ? 'rem:fixing' : pick(['rem:fixing', 'rem:fixed', 'rem:awaiting']), ri(10, 95)));

  for (let i = 0; i < 24; i++) {
    const l = pick(LEVELS), im = pick(LEVELS);
    const sc = { 'lvl:low': 1, 'lvl:medium': 2, 'lvl:high': 3 };
    run('INSERT INTO risks (ref,title,likelihood,impact,score,owner,status) VALUES (?,?,?,?,?,?,?)',
      `RSK-${300 + i}`, pick(RISK_TITLES), l, im, sc[l] * sc[im] * (1 + (i % 3)), pick(ANALYSTS)[0], pick(['risk:open', 'risk:fixing', 'risk:closed']));
  }

  const reportPhotos = ['rp-1.jpg', 'rp-2.jpg', 'rp-3.jpg', 'rp-4.jpg'];
  const months = ['ديسمبر ٢٠٢٦', 'نوفمبر ٢٠٢٦', 'أكتوبر ٢٠٢٦', 'سبتمبر ٢٠٢٦', 'أغسطس ٢٠٢٦', 'يوليو ٢٠٢٦'];
  months.forEach((m, i) => run('INSERT INTO reports (ref,title,period,findings,coverage,status,generated_at,photo) VALUES (?,?,?,?,?,?,?,?)',
    `RPT-${90 + i}`, `تقرير الأمان الشهري — ${m}`, m, ri(28, 96), ri(72, 98), i === 0 ? 'rpt:ready' : 'rpt:published', dayAgo(i * 30 + 2, 12), reportPhotos[i % 4]));

  [['Slack', 'إشعارات', 'intg:connected', 18420], ['Jira', 'تذاكر المعالجة', 'intg:connected', 2310], ['AWS', 'قراءة الأصول', 'intg:connected', 9640],
    ['Azure AD', 'الهوية والصلاحيات', 'intg:connected', 5120], ['GitHub', 'فحص الشيفرة', 'intg:needs_auth', 0], ['Splunk', 'سجلات SOC', 'intg:connected', 44010]]
    .forEach(([nm, k, st, ev], i) => run('INSERT INTO integrations (id,name,kind,status,last_sync,events) VALUES (?,?,?,?,?,?)', i + 1, nm, k, st, dayAgo(ri(0, 2), ri(6, 22)), ev));

  [['brand_name', 'حصن'], ['support_phone', '0100 774 2211'], ['support_email', 'support@hisn.app'],
    ['remediation_target', '90'], ['scan_window', '12 ص — 5 ص']]
    .forEach(([k, v]) => run('INSERT INTO settings (key,value) VALUES (?,?)', k, v));

  run('INSERT INTO users (id,name,email,password_hash,role,job_title,phone,photo,analyst_id,client_id) VALUES (?,?,?,?,?,?,?,?,?,?)',
    1, 'محمود سليم', 'admin@hisn.app', hashPassword('admin1234'), 'admin', 'مدير أمن المعلومات', '0100 331 4455', 'tm-1.jpg', 1, null);
  run('INSERT INTO users (id,name,email,password_hash,role,job_title,phone,photo,analyst_id,client_id) VALUES (?,?,?,?,?,?,?,?,?,?)',
    2, 'هبة عاطف', 'agent@hisn.app', hashPassword('agent1234'), 'agent', 'محللة ثغرات', '0100 442 5566', 'tm-2.jpg', 2, null);
  run('INSERT INTO users (id,name,email,password_hash,role,job_title,phone,photo,analyst_id,client_id) VALUES (?,?,?,?,?,?,?,?,?,?)',
    3, 'ياسر كامل', 'client@hisn.app', hashPassword('client1234'), 'client', 'مالك الأصول', '0111 553 6677', 'tm-3.jpg', null, 3);

  console.log('seeded', one('SELECT count(*) AS n FROM assets').n, 'assets');
}

export { seedDatabase };

if (process.argv[1] && process.argv[1].endsWith('seed.js')) seedDatabase();
