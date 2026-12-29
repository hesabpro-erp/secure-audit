import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, one, all, run, isSeeded, setSetting } from './src/db.js';
import { seedDatabase } from './src/seed.js';
import { verifyPassword, signSession, readSession, hashPassword } from './src/auth.js';
import { resolveLang, setLang, getLang, localize, LANG_COOKIE, LANGS } from './src/i18n.js';
import * as q from './src/queries.js';
import { landingPage } from './src/views/landing.js';
import { loginPage } from './src/views/login.js';
import * as admin from './src/views/admin.js';
import { analystApp, ownerApp } from './src/views/mobile.js';
import { confirmPage, noticePage, findingFormPage } from './src/views/forms.js';
import { doc, esc } from './src/views/layout.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);

if (!isSeeded()) { seedDatabase(); console.log('seeded the database'); }

// Boot migration: enumerated columns used to hold Arabic display labels. They
// hold codes now; this converts a database that predates the change, one
// transaction per table, and reports anything it does not recognise.
try {
  const { migrateEnums } = await import('./src/migrate-enums.js');
  const report = migrateEnums(db, { log: () => {} });
  const done = report.filter((r) => r.status === 'migrated');
  const skipped = report.filter((r) => r.status !== 'migrated' && r.status !== 'already');
  if (done.length) console.log(`enum codes: migrated ${done.map((r) => r.table).join(', ')}`);
  if (skipped.length) console.log('enum codes: needs attention', JSON.stringify(skipped));
} catch (e) {
  console.error(e);
}

// Boot migration: earlier builds wrote a "demo data for display" line into
// settings. A fresh install no longer seeds it; an existing database is
// cleared here so the line cannot survive an upgrade.
try {
  const footerRow = one("SELECT value FROM settings WHERE key = 'footer_note'");
  if (footerRow && /بيانات تجريبية|demo data/i.test(String(footerRow.value || ''))) {
    run("UPDATE settings SET value = '' WHERE key = 'footer_note'");
    console.log('cleared the demo-data footer line');
  }
} catch (e) {
  console.error(e);
}

const MIME = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const session = readSession(parseCookies(req.headers.cookie || '').sa_session);
  if (!session) return null;
  return one('SELECT * FROM users WHERE id = ?', session.uid) || null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => resolve(new URLSearchParams(raw)));
    req.on('error', reject);
  });
}


// Never print the exception to the operator: log it, show a titled page with a
// sentence, and turn a constraint violation into a refusal instead of a 500.
function failure(res, user, err) {
  console.error(err);
  const msg = String((err && err.message) || '');
  const linked = /FOREIGN KEY/i.test(msg);
  const duplicate = /UNIQUE/i.test(msg);
  const notAllowed = /CHECK/i.test(msg);
  const sentence = linked
    ? 'مش ممكن نكمل العملية: فيه سجل مرتبط بالسجل ده، أو أصل مذكور فيها مش موجود.'
    : duplicate
      ? 'فيه سجل تاني بنفس القيمة دي، جرّب قيمة مختلفة.'
      : notAllowed
        ? 'القيمة دي مش مسموحة في الحقل ده.'
        : 'حصل خطأ غير متوقع، والتفاصيل اتسجلت عندنا.';
  const status = linked || duplicate || notAllowed ? 409 : 500;
  const body = user
    ? noticePage({ user, heading: 'مش ممكن نكمل العملية', message: sentence, backHref: '/app', backLabel: 'رجوع للوحة' })
    : doc({ title: 'حصل خطأ · حصن', body: `<main class="section"><h1>حصل خطأ غير متوقع</h1><p>${esc(sentence)}</p><p><a class="btn btn-cta" href="/">الرئيسية</a></p></main>` });
  sendHtmlRaw(res, localize(body, getLang()), status);
}

const NOW = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
const redirect = (res, location, headers = {}) => { res.writeHead(302, { Location: location, ...headers }); res.end(); };
const sendHtmlRaw = (res, html, status = 200) => { res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html); };
const sendHtml = (res, html, status = 200) => sendHtmlRaw(res, localize(html, getLang()), status);

function serveStatic(req, res, pathname) {
  const file = path.join(PUBLIC_DIR, pathname.replace(/^\/+/, ''));
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': path.extname(file) === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
    'Content-Length': body.length,
  });
  res.end(body);
  return true;
}

function homeFor(user) {
  if (!user) return '/login';
  if (user.role === 'agent') return '/m/agent';
  if (user.role === 'client') return '/m/client';
  return '/app';
}

function setSession(user) {
  const token = signSession({ uid: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
  return `sa_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  const msg = url.searchParams.get('msg') || '';
  const err = url.searchParams.get('err') || '';

  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, assets: one('SELECT count(*) AS n FROM assets').n, ...q.kpis() }));
    return;
  }

  const cookies = parseCookies(req.headers.cookie || '');
  const lang = setLang(resolveLang(cookies[LANG_COOKIE], url.searchParams.get('lang')));

  if (pathname.startsWith('/lang/') && req.method === 'GET') {
    const want = pathname.split('/')[2];
    if (!LANGS.includes(want)) return redirect(res, '/');
    let next = url.searchParams.get('next') || '/';
    if (/^https?:/.test(next)) { const u = new URL(next); next = u.pathname + u.search; }
    return redirect(res, next, { 'Set-Cookie': `${LANG_COOKIE}=${want}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}` });
  }

  if (serveStatic(req, res, pathname)) return;

  const user = currentUser(req);

  try {
    if (pathname === '/' && req.method === 'GET') {
      sendHtml(res, landingPage({ kpis: q.kpis(), series: q.dailySeries(14), reports: q.reports(), team: q.analysts(), kinds: q.assetKinds(), lang, path: pathname }));
      return;
    }

    if (pathname === '/login' && req.method === 'GET') {
      if (user) return redirect(res, homeFor(user));
      sendHtml(res, loginPage({ kpis: q.kpis(), next: url.searchParams.get('next') || '' }));
      return;
    }
    if (pathname === '/login' && req.method === 'POST') {
      const b = await readBody(req);
      const email = String(b.get('email') || '').trim().toLowerCase();
      const found = one('SELECT * FROM users WHERE lower(email) = ?', email);
      if (!found || !verifyPassword(String(b.get('password') || ''), found.password_hash)) {
        sendHtml(res, loginPage({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', kpis: q.kpis() }), 401);
        return;
      }
      redirect(res, b.get('next') || homeFor(found), { 'Set-Cookie': setSession(found) });
      return;
    }
    if (pathname.startsWith('/login/demo/') && req.method === 'GET') {
      const target = one('SELECT * FROM users WHERE role = ?', pathname.split('/').pop());
      if (!target) return redirect(res, '/login');
      redirect(res, homeFor(target), { 'Set-Cookie': setSession(target) });
      return;
    }
    if (pathname === '/logout') {
      redirect(res, '/', { 'Set-Cookie': 'sa_session=; Path=/; HttpOnly; Max-Age=0' });
      return;
    }

    if (pathname.startsWith('/app')) {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin') return redirect(res, homeFor(user));

      if (pathname === '/app') {
        sendHtml(res, admin.dashboardPage({
          user, kpis: q.kpis(), series: q.dailySeries(14), fstats: q.findingStats(), astats: q.assetStats(),
          activity: q.activityFeed(), findings: q.findings({ severity: 'sev:critical', status: 'fst:open', limit: 5 }).rows, flash: msg,
        }));
        return;
      }
      if (pathname === '/app/assets') {
        const filters = { q: url.searchParams.get('q') || '', kind: url.searchParams.get('kind') || '', env: url.searchParams.get('env') || '', status: url.searchParams.get('status') || '', page: url.searchParams.get('p') || '1' };
        const found = q.assets({ ...filters, limit: 40 });
        sendHtml(res, admin.assetsPage({
          user, rows: found.rows, total: found.total, stats: q.assetStats(), kinds: q.assetKinds(),
          opts: { kinds: q.assetKinds().map((k) => k.kind), envs: ['env:prod', 'env:test', 'env:dev'], statuses: ['ast:healthy', 'ast:outdated', 'ast:exposed', 'ast:review'] },
          filters,
        }));
        return;
      }
      if (pathname === '/app/scope') {
        sendHtml(res, admin.scopePage({ user, kinds: q.assetKinds(), stats: q.assetStats(), settings: q.brandSettings(), topAssets: q.topAssets(6) }));
        return;
      }
      if (pathname === '/app/checks') {
        const filters = { kind: url.searchParams.get('kind') || '', status: url.searchParams.get('status') || '', page: url.searchParams.get('p') || '1' };
        const found = q.checks({ ...filters, limit: 30 });
        sendHtml(res, admin.checksPage({
          user, rows: found.rows, total: found.total, stats: q.checkStats(),
          opts: { kinds: ['منافذ', 'تحديثات', 'تكوين', 'شهادات', 'صلاحيات', 'نسخ'] }, filters,
        }));
        return;
      }
      if (pathname === '/app/findings/new' && req.method === 'GET') {
        sendHtml(res, findingFormPage({ user, assets: q.assetOptions() }));
        return;
      }
      if (pathname === '/app/findings' && req.method === 'POST') {
        const b = await readBody(req);
        const title = String(b.get('title') || '').trim();
        const values = { title, asset_id: b.get('asset_id'), severity: b.get('severity'), status: b.get('status'), cve: String(b.get('cve') || '').trim(), cvss: b.get('cvss') };
        if (!title) { sendHtml(res, findingFormPage({ user, assets: q.assetOptions(), values, error: 'عنوان الثغرة مطلوب' }), 400); return; }
        const ref = q.createFinding(values);
        redirect(res, '/app/findings?msg=' + encodeURIComponent(`تمت إضافة الثغرة ${ref}`));
        return;
      }
      if (/^\/app\/findings\/\d+\/delete$/.test(pathname)) {
        const id = Number(pathname.split('/')[3]);
        const f = q.findingById(id);
        if (!f) {
          sendHtml(res, noticePage({ user, heading: 'الثغرة غير موجودة', message: 'يمكن حد حذفها قبل كده، أو الرابط قديم.', backHref: '/app/findings', backLabel: 'رجوع للثغرات' }), 404);
          return;
        }
        if (req.method === 'GET') {
          sendHtml(res, confirmPage({
            user, heading: 'حذف ثغرة', message: `${f.ref} · ${f.title}`, action: `/app/findings/${id}/delete`,
            cancelHref: '/app/findings', submitLabel: 'نعم، احذف',
          }));
          return;
        }
        await readBody(req);
        q.deleteFinding(id);
        redirect(res, '/app/findings?msg=' + encodeURIComponent('تم حذف الثغرة'));
        return;
      }
      if (/^\/app\/assets\/\d+\/delete$/.test(pathname)) {
        const id = Number(pathname.split('/')[3]);
        const a = q.assetById(id);
        if (!a) {
          sendHtml(res, noticePage({ user, heading: 'الأصل غير موجود', message: 'يمكن حد حذفه قبل كده، أو الرابط قديم.', backHref: '/app/assets', backLabel: 'رجوع للأصول' }), 404);
          return;
        }
        const linked = q.findingsForAsset(id);
        if (linked > 0) {
          sendHtml(res, noticePage({
            user, heading: 'مش ممكن نحذف الأصل', backHref: '/app/assets', backLabel: 'رجوع للأصول',
            message: `الأصل ${a.name} عليه ${linked === 1 ? 'ثغرة واحدة مسجلة' : `${linked} ثغرات مسجلة`}. اقفلهم أو انقلهم لأصل تاني الأول.`,
          }), 409);
          return;
        }
        if (req.method === 'GET') {
          sendHtml(res, confirmPage({
            user, heading: 'حذف أصل', message: `${a.name} · ${a.code}`, action: `/app/assets/${id}/delete`,
            cancelHref: '/app/assets', submitLabel: 'نعم، احذف',
          }));
          return;
        }
        await readBody(req);
        q.deleteAsset(id);
        redirect(res, '/app/assets?msg=' + encodeURIComponent('تم حذف الأصل'));
        return;
      }
      if (pathname === '/app/admin/users' && req.method === 'POST') {
        const b = await readBody(req);
        const name = String(b.get('name') || '').trim();
        const email = String(b.get('email') || '').trim().toLowerCase();
        const password = String(b.get('password') || '');
        const role = ['admin', 'agent', 'client'].includes(String(b.get('role'))) ? String(b.get('role')) : 'agent';
        const job = String(b.get('job_title') || '').trim();
        const back = '/app/admin';
        if (!name || !email || password.length < 6) {
          return redirect(res, `${back}?err=${encodeURIComponent('الاسم والبريد وكلمة مرور ٦ حروف على الأقل مطلوبة')}`);
        }
        if (q.userByEmail(email)) {
          return redirect(res, `${back}?err=${encodeURIComponent('البريد مستخدم بالفعل')}`);
        }
        q.createUser({ name, email, role, job_title: job, password_hash: hashPassword(password) });
        return redirect(res, `${back}?msg=${encodeURIComponent(`تمت إضافة الحساب ${email}`)}`);
      }
      if (/^\/app\/admin\/users\/\d+\/delete$/.test(pathname)) {
        const id = Number(pathname.split('/')[4]);
        const target = q.userById(id);
        if (!target) {
          sendHtml(res, noticePage({ user, heading: 'الحساب غير موجود', message: 'يمكن حد حذفه قبل كده، أو الرابط قديم.', backHref: '/app/admin', backLabel: 'رجوع للإدارة' }), 404);
          return;
        }
        if (target.id === user.id) {
          return redirect(res, '/app/admin?err=' + encodeURIComponent('مش ممكن تحذف الحساب اللي داخل بيه'));
        }
        if (target.role === 'admin' && q.adminCount() <= 1) {
          return redirect(res, '/app/admin?err=' + encodeURIComponent('لازم يفضل مدير واحد على الأقل'));
        }
        if (req.method === 'GET') {
          sendHtml(res, confirmPage({
            user, heading: 'حذف حساب', message: `${target.name} · ${target.email}`, action: `/app/admin/users/${id}/delete`,
            cancelHref: '/app/admin', submitLabel: 'نعم، احذف',
          }));
          return;
        }
        await readBody(req);
        q.deleteUser(id);
        return redirect(res, '/app/admin?msg=' + encodeURIComponent('تم حذف الحساب'));
      }
      if (pathname === '/app/findings') {
        const filters = { q: url.searchParams.get('q') || '', severity: url.searchParams.get('severity') || '', status: url.searchParams.get('status') || '', page: url.searchParams.get('p') || '1' };
        const found = q.findings({ ...filters, limit: 30 });
        sendHtml(res, admin.findingsPage({
          user, rows: found.rows, total: found.total, stats: q.findingStats(), sev: q.severityBreakdown(),
          opts: { severities: ['sev:critical', 'sev:high', 'sev:medium', 'sev:low'], statuses: ['fst:open', 'fst:fixing', 'fst:fixed', 'fst:accepted'] }, filters,
        }));
        return;
      }
      if (pathname === '/app/remediation') {
        const filters = { status: url.searchParams.get('status') || '', page: url.searchParams.get('p') || '1' };
        const found = q.remediation({ ...filters });
        sendHtml(res, admin.remediationPage({ user, rows: found.rows, total: found.total, stats: q.remediationStats(), opts: { statuses: ['rem:fixing', 'rem:awaiting', 'rem:fixed'] }, filters }));
        return;
      }
      if (pathname === '/app/risk') { sendHtml(res, admin.riskPage({ user, rows: q.risks() })); return; }
      if (pathname === '/app/reports') { sendHtml(res, admin.reportsPage({ user, rows: q.reports(), data: q.reportData() })); return; }
      if (pathname === '/app/integrations') { sendHtml(res, admin.integrationsPage({ user, rows: q.integrations() })); return; }
      if (pathname === '/app/team') { sendHtml(res, admin.teamPage({ user, rows: q.analysts() })); return; }
      if (pathname === '/app/admin' && req.method === 'GET') {
        sendHtml(res, admin.adminPage({ user, settings: q.brandSettings(), accounts: all('SELECT * FROM users ORDER BY id'), flash: msg, error: err }));
        return;
      }
      if (pathname === '/app/admin' && req.method === 'POST') {
        const b = await readBody(req);
        for (const key of ['brand_name', 'support_phone', 'support_email', 'scan_window', 'remediation_target']) if (b.has(key)) setSetting(key, String(b.get(key) || ''));
        redirect(res, '/app/admin?msg=' + encodeURIComponent('تم حفظ الإعدادات'));
        return;
      }
      sendHtml(res, noticePage({ user, heading: 'الصفحة غير موجودة', message: 'الرابط ده مش موجود في اللوحة.', backHref: '/app', backLabel: 'رجوع للوحة' }), 404);
      return;
    }

    if (pathname.startsWith('/m/agent')) {
      if (!user) return redirect(res, '/login?next=/m/agent');
      if (user.role !== 'agent') return redirect(res, homeFor(user));
      if (/^\/m\/agent\/finding\/\d+$/.test(pathname) && req.method === 'POST') {
        const id = Number(pathname.split('/')[4]);
        const b = await readBody(req);
        // Only a finding on this analyst's own list can be updated.
        const mine = q.analystPayload(user.analyst_id || 1).mine;
        if (!mine.some((f) => f.id === id)) {
          redirect(res, '/m/agent?msg=' + encodeURIComponent('الثغرة دي مش على قائمتك'));
          return;
        }
        q.setFindingStatus(id, String(b.get('status') || 'fst:fixing'));
        redirect(res, '/m/agent?msg=' + encodeURIComponent('تم تحديث حالة الثغرة'));
        return;
      }
      sendHtml(res, analystApp({ user, ...q.analystPayload(user.analyst_id || 1), flash: msg }));
      return;
    }

    if (pathname.startsWith('/m/client')) {
      if (!user) return redirect(res, '/login?next=/m/client');
      if (user.role !== 'client') return redirect(res, homeFor(user));
      if (pathname === '/m/client/request' && req.method === 'POST') {
        const b = await readBody(req);
        const note = String(b.get('note') || '').trim();
        if (!note) {
          redirect(res, '/m/client?msg=' + encodeURIComponent('اكتب الأصل والسبب الأول'));
          return;
        }
        q.createScanRequest({ user_id: user.id, note });
        redirect(res, '/m/client?msg=' + encodeURIComponent('تم إرسال طلب الفحص لفريق الأمن'));
        return;
      }
      sendHtml(res, ownerApp({ user, ...q.clientPayload(user.analyst_id || 3), requests: q.scanRequestsFor(user.id), flash: msg }));
      return;
    }

    const body404 = user
      ? noticePage({ user, heading: 'الصفحة غير موجودة', message: 'الرابط ده مش موجود.', backHref: '/', backLabel: 'الرئيسية' })
      : doc({ title: 'الصفحة غير موجودة · حصن', body: '<main class="section"><h1>الصفحة غير موجودة</h1><p>الرابط ده مش موجود.</p><p><a class="btn btn-cta" href="/">الرئيسية</a></p></main>' });
    sendHtmlRaw(res, localize(body404, getLang()), 404);
  } catch (e) {
    failure(res, currentUser(req), e);
  }
});

server.listen(PORT, () => console.log(`Secure Audit on http://localhost:${PORT}`));
