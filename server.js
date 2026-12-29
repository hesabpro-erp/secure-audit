import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { one, all, run, isSeeded, setSetting } from './src/db.js';
import { seedDatabase } from './src/seed.js';
import { verifyPassword, signSession, readSession } from './src/auth.js';
import { resolveLang, setLang, getLang, localize, LANG_COOKIE, LANGS } from './src/i18n.js';
import * as q from './src/queries.js';
import { landingPage } from './src/views/landing.js';
import { loginPage } from './src/views/login.js';
import * as admin from './src/views/admin.js';
import { analystApp, ownerApp } from './src/views/mobile.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);

if (!isSeeded()) { seedDatabase(); console.log('seeded demo database'); }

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
          activity: q.activityFeed(), findings: q.findings({ severity: 'حرج', status: 'مفتوح', limit: 5 }), flash: msg,
        }));
        return;
      }
      if (pathname === '/app/assets') {
        const filters = { q: url.searchParams.get('q') || '', kind: url.searchParams.get('kind') || '', env: url.searchParams.get('env') || '', status: url.searchParams.get('status') || '' };
        sendHtml(res, admin.assetsPage({
          user, rows: q.assets({ ...filters, limit: 40 }), stats: q.assetStats(), kinds: q.assetKinds(),
          opts: { kinds: q.assetKinds().map((k) => k.kind), envs: ['إنتاج', 'اختبار', 'تطوير'], statuses: ['سليم', 'تحديث مطلوب', 'معرّض', 'قيد الفحص'] },
          filters,
        }));
        return;
      }
      if (pathname === '/app/scope') {
        sendHtml(res, admin.scopePage({ user, kinds: q.assetKinds(), stats: q.assetStats(), settings: q.brandSettings(), topAssets: q.topAssets(6) }));
        return;
      }
      if (pathname === '/app/checks') {
        const filters = { kind: url.searchParams.get('kind') || '', status: url.searchParams.get('status') || '' };
        sendHtml(res, admin.checksPage({
          user, rows: q.checks({ ...filters, limit: 30 }), stats: q.checkStats(),
          opts: { kinds: ['منافذ', 'تحديثات', 'تكوين', 'شهادات', 'صلاحيات', 'نسخ'] }, filters,
        }));
        return;
      }
      if (pathname === '/app/findings') {
        const filters = { q: url.searchParams.get('q') || '', severity: url.searchParams.get('severity') || '', status: url.searchParams.get('status') || '' };
        sendHtml(res, admin.findingsPage({
          user, rows: q.findings({ ...filters, limit: 30 }), stats: q.findingStats(), sev: q.severityBreakdown(),
          opts: { severities: ['حرج', 'مرتفع', 'متوسط', 'منخفض'], statuses: ['مفتوح', 'قيد المعالجة', 'تم الإصلاح', 'مقبول'] }, filters,
        }));
        return;
      }
      if (pathname === '/app/remediation') {
        const filters = { status: url.searchParams.get('status') || '' };
        sendHtml(res, admin.remediationPage({ user, rows: q.remediation({ ...filters }), stats: q.remediationStats(), opts: { statuses: ['قيد المعالجة', 'بانتظار الموافقة', 'تم الإصلاح'] }, filters }));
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
      sendHtml(res, '<p>الصفحة غير موجودة</p>', 404);
      return;
    }

    if (pathname.startsWith('/m/agent')) {
      if (!user) return redirect(res, '/login?next=/m/agent');
      if (user.role !== 'agent') return redirect(res, homeFor(user));
      if (pathname === '/m/agent/action' && req.method === 'POST') {
        const b = await readBody(req);
        const mine = q.analystPayload(user.analyst_id || 1).mine;
        if (mine[0]) run('UPDATE findings SET status = ? WHERE id = ?', String(b.get('status') || 'قيد المعالجة'), mine[0].id);
        redirect(res, '/m/agent?msg=' + encodeURIComponent('تم تحديث حالة الثغرة الأولى'));
        return;
      }
      sendHtml(res, analystApp({ user, ...q.analystPayload(user.analyst_id || 1), flash: msg }));
      return;
    }

    if (pathname.startsWith('/m/client')) {
      if (!user) return redirect(res, '/login?next=/m/client');
      if (user.role !== 'client') return redirect(res, homeFor(user));
      if (pathname === '/m/client/request' && req.method === 'POST') {
        redirect(res, '/m/client?msg=' + encodeURIComponent('تم إرسال طلب الفحص لفريق الأمن'));
        return;
      }
      sendHtml(res, ownerApp({ user, ...q.clientPayload(user.analyst_id || 3), flash: msg }));
      return;
    }

    sendHtml(res, '<p>الصفحة غير موجودة</p>', 404);
  } catch (e) {
    console.error(e);
    sendHtml(res, '<p>حدث خطأ غير متوقع</p>', 500);
  }
});

server.listen(PORT, () => console.log(`Secure Audit on http://localhost:${PORT}`));
