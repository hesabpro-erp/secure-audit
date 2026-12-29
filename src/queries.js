import { all, one, run } from './db.js';
import { isoDate, tzIso } from './format.js';
import { search } from './search.js';

export function kpis() {
  const assets = one('SELECT count(*) AS n FROM assets').n;
  const critical = one("SELECT count(*) AS n FROM findings WHERE severity = 'sev:critical' AND status <> 'fst:fixed'").n;
  const total = one('SELECT count(*) AS n FROM findings').n;
  const fixed = one("SELECT count(*) AS n FROM findings WHERE status = 'fst:fixed'").n;
  const open = one("SELECT count(*) AS n FROM findings WHERE status IN ('fst:open','fst:fixing')").n;
  const exposed = one("SELECT count(*) AS n FROM assets WHERE status IN ('ast:exposed','ast:outdated')").n;
  return { assets, critical, fixed_pct: Math.round((100 * fixed) / total), total, fixed, open, exposed };
}

export function dailySeries(days = 14) {
  // Days are the product's days (Cairo), not the host's: bucket in JS with the same
  // helper the row dates use, so the axis, the tooltips and the tables agree.
  const today = tzIso(new Date());
  const [y, mo, d0] = today.split('-').map(Number);
  const keys = [];
  for (let i = days - 1; i >= 0; i--) keys.push(new Date(Date.UTC(y, mo - 1, d0 - i)).toISOString().slice(0, 10));
  const first = keys[0];
  const m = new Map();
  for (const r of all('SELECT last_run FROM checks')) {
    const k = tzIso(r.last_run);
    if (k >= first) m.set(k, (m.get(k) || 0) + 1);
  }
  const f = new Map();
  for (const r of all('SELECT discovered_at FROM findings')) {
    const k = tzIso(r.discovered_at);
    if (k >= first) f.set(k, (f.get(k) || 0) + 1);
  }
  return keys.map((k) => ({ day: k, checks: m.get(k) || 0, findings: f.get(k) || 0 }));
}

export function assets({ q = '', kind = '', env = '', status = '', limit = 40 } = {}) {
  const w = []; const a = [];
  if (kind) { w.push('kind = ?'); a.push(kind); }
  if (env) { w.push('env = ?'); a.push(env); }
  if (status) { w.push('status = ?'); a.push(status); }
  const rows = all(`SELECT * FROM assets ${w.length ? 'WHERE ' + w.join(' AND ') : ''}
    ORDER BY CASE criticality WHEN 'crit:critical' THEN 0 WHEN 'crit:high' THEN 1 WHEN 'crit:medium' THEN 2 ELSE 3 END, id`, ...a);
  const matched = search(rows, q, (r) => [r.code, r.name, r.kind, r.env, r.owner, r.criticality, r.ip, r.status]);
  return { rows: matched.slice(0, limit), total: matched.length };
}
export function assetStats() {
  return {
    total: one('SELECT count(*) AS n FROM assets').n,
    healthy: one("SELECT count(*) AS n FROM assets WHERE status = 'ast:healthy'").n,
    outdated: one("SELECT count(*) AS n FROM assets WHERE status = 'ast:outdated'").n,
    exposed: one("SELECT count(*) AS n FROM assets WHERE status = 'ast:exposed'").n,
    review: one("SELECT count(*) AS n FROM assets WHERE status = 'ast:review'").n,
    critical: one("SELECT count(*) AS n FROM assets WHERE criticality = 'crit:critical'").n,
  };
}
export function assetKinds() {
  return all(`SELECT kind, count(*) AS n, sum(CASE WHEN status <> 'ast:healthy' THEN 1 ELSE 0 END) AS issues
    FROM assets GROUP BY kind ORDER BY n DESC`);
}
export function topAssets(n = 6) {
  return all("SELECT * FROM assets WHERE photo <> '' ORDER BY CASE criticality WHEN 'crit:critical' THEN 0 ELSE 1 END, id LIMIT ?", n);
}

export function checks({ kind = '', status = '', limit = 30 } = {}) {
  const w = []; const a = [];
  if (kind) { w.push('c.kind = ?'); a.push(kind); }
  if (status) { w.push('c.status = ?'); a.push(status); }
  const rows = all(`SELECT c.*, s.name AS asset, s.kind AS asset_kind FROM checks c JOIN assets s ON s.id = c.asset_id
    ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY c.last_run DESC`, ...a);
  return { rows: rows.slice(0, limit), total: rows.length };
}
export function checkStats() {
  return {
    total: one('SELECT count(*) AS n FROM checks').n,
    done: one("SELECT count(*) AS n FROM checks WHERE status = 'chk:done'").n,
    failed: one("SELECT count(*) AS n FROM checks WHERE status = 'chk:failed'").n,
    running: one("SELECT count(*) AS n FROM checks WHERE status = 'chk:running'").n,
    today: one("SELECT count(*) AS n FROM checks WHERE date(last_run) = date('now','localtime')").n,
  };
}

export function findings({ severity = '', status = '', q = '', limit = 30 } = {}) {
  const w = []; const a = [];
  if (severity) { w.push('f.severity = ?'); a.push(severity); }
  if (status) { w.push('f.status = ?'); a.push(status); }
  const rows = all(`SELECT f.*, s.name AS asset, s.kind AS asset_kind, s.env FROM findings f JOIN assets s ON s.id = f.asset_id
    ${w.length ? 'WHERE ' + w.join(' AND ') : ''}
    ORDER BY CASE f.severity WHEN 'sev:critical' THEN 0 WHEN 'sev:high' THEN 1 WHEN 'sev:medium' THEN 2 ELSE 3 END, f.discovered_at DESC`, ...a);
  const matched = search(rows, q, (f) => [f.ref, f.title, f.asset, f.severity, f.cvss, f.cve, f.discovered_at, f.owner, f.status]);
  return { rows: matched.slice(0, limit), total: matched.length };
}
export function findingsTotal({ severity = '', status = '', q = '' } = {}) {
  const w = []; const a = [];
  if (severity) { w.push('f.severity = ?'); a.push(severity); }
  if (status) { w.push('f.status = ?'); a.push(status); }
  if (q) { w.push('(f.title LIKE ? OR f.ref LIKE ? OR s.name LIKE ?)'); a.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  return one(`SELECT count(*) AS n FROM findings f JOIN assets s ON s.id = f.asset_id
    ${w.length ? 'WHERE ' + w.join(' AND ') : ''}`, ...a).n;
}

export function findingStats() {
  return {
    total: one('SELECT count(*) AS n FROM findings').n,
    critical: one("SELECT count(*) AS n FROM findings WHERE severity = 'sev:critical'").n,
    criticalOpen: one("SELECT count(*) AS n FROM findings WHERE severity = 'sev:critical' AND status <> 'fst:fixed'").n,
    open: one("SELECT count(*) AS n FROM findings WHERE status = 'fst:open'").n,
    fixing: one("SELECT count(*) AS n FROM findings WHERE status = 'fst:fixing'").n,
    fixed: one("SELECT count(*) AS n FROM findings WHERE status = 'fst:fixed'").n,
    accepted: one("SELECT count(*) AS n FROM findings WHERE status = 'fst:accepted'").n,
  };
}
export function severityBreakdown() {
  return all(`SELECT severity, count(*) AS n, sum(CASE WHEN status = 'fst:fixed' THEN 1 ELSE 0 END) AS fixed
    FROM findings GROUP BY severity
    ORDER BY CASE severity WHEN 'sev:critical' THEN 0 WHEN 'sev:high' THEN 1 WHEN 'sev:medium' THEN 2 ELSE 3 END`);
}

export function remediation({ status = '', limit = 24 } = {}) {
  const w = status ? 'WHERE r.status = ?' : '';
  const rows = all(`SELECT r.*, f.title AS finding, f.severity, s.name AS asset FROM remediation r
    JOIN findings f ON f.id = r.finding_id JOIN assets s ON s.id = f.asset_id ${w} ORDER BY r.due_day`, ...(status ? [status] : []));
  return { rows: rows.slice(0, limit), total: rows.length };
}
export function remediationStats() {
  return {
    total: one('SELECT count(*) AS n FROM remediation').n,
    fixing: one("SELECT count(*) AS n FROM remediation WHERE status = 'rem:fixing'").n,
    done: one("SELECT count(*) AS n FROM remediation WHERE status = 'rem:fixed'").n,
    waiting: one("SELECT count(*) AS n FROM remediation WHERE status = 'rem:awaiting'").n,
    avg: one('SELECT round(avg(progress)) AS v FROM remediation').v,
  };
}

export function risks() { return all('SELECT * FROM risks ORDER BY score DESC'); }
export function reports() { return all('SELECT * FROM reports ORDER BY generated_at DESC'); }
export function integrations() { return all('SELECT * FROM integrations ORDER BY events DESC'); }
export function analysts() {
  return all(`SELECT a.*,
      (SELECT count(*) FROM findings f WHERE f.owner = a.name AND f.status IN ('fst:open','fst:fixing')) AS open,
      (SELECT count(*) FROM findings f WHERE f.owner = a.name AND f.status = 'fst:fixed') AS fixed
    FROM analysts a ORDER BY open DESC`);
}

// Every row is one of the customer's own records, named. The old feed opened
// with "the database · healthy", which read like our monitoring screen rather
// than their security posture.
export function activityFeed() {
  const busiest = one(`SELECT a.*,
      (SELECT count(*) FROM findings f WHERE f.owner = a.name AND f.status IN ('fst:open','fst:fixing')) AS open
    FROM assets a ORDER BY open DESC, a.id LIMIT 1`);
  const exposed = one(`SELECT * FROM assets WHERE status = 'ast:exposed' ORDER BY criticality = 'crit:critical' DESC, id LIMIT 1`);
  const outdated = one(`SELECT * FROM assets WHERE status = 'ast:outdated' ORDER BY criticality = 'crit:critical' DESC, id LIMIT 1`);
  const report = one('SELECT * FROM reports ORDER BY generated_at DESC LIMIT 1');
  const rows = [];
  // The code is the record's own ASCII identifier, so the row stays readable in
  // both languages; the name is data and only exists in the seed's language.
  const assetRow = (a, sub) => ({ title: a.code, sub, meta: a.status, photo: a.photo || 'cat-web.jpg', href: '/app/assets?kind=' + encodeURIComponent(a.kind) });
  if (busiest && busiest.open > 0) {
    const sub = busiest.open === 1 ? 'ثغرة واحدة مفتوحة' : `${busiest.open} ثغرة مفتوحة`;
    rows.push(assetRow(busiest, `${busiest.kind} · ${sub}`));
  }
  if (exposed && (!busiest || exposed.id !== busiest.id)) rows.push(assetRow(exposed, exposed.kind));
  if (outdated && (!busiest || outdated.id !== busiest.id) && (!exposed || outdated.id !== exposed.id)) rows.push(assetRow(outdated, outdated.kind));
  if (report) rows.push({ title: report.ref, sub: 'تقرير شهري', meta: report.status, photo: 'cat-report.jpg', href: '/app/reports' });
  return rows;
}

export function reportData() {
  return {
    kpis: kpis(),
    sev: severityBreakdown(),
    kinds: assetKinds(),
    analysts: analysts(),
    monthly: all(`SELECT substr(discovered_at,1,7) AS m, count(*) AS found,
        sum(CASE WHEN status = 'fst:fixed' THEN 1 ELSE 0 END) AS fixed
      FROM findings GROUP BY 1 ORDER BY 1 DESC LIMIT 6`),
  };
}

export function brandSettings() { return all('SELECT * FROM settings ORDER BY key'); }

export function analystPayload(analystId) {
  const me = one('SELECT * FROM analysts WHERE id = ?', analystId);
  const mine = all(`SELECT f.*, s.name AS asset FROM findings f JOIN assets s ON s.id = f.asset_id
    WHERE f.owner = ? AND f.status IN ('fst:open','fst:fixing')
    ORDER BY CASE f.severity WHEN 'sev:critical' THEN 0 WHEN 'sev:high' THEN 1 ELSE 2 END LIMIT 8`, me ? me.name : '');
  const stats = {
    open: mine.length,
    critical: mine.filter((f) => f.severity === 'sev:critical').length,
    fixed: one("SELECT count(*) AS n FROM findings WHERE owner = ? AND status = 'fst:fixed'", me ? me.name : '').n,
    checks: one('SELECT count(*) AS n FROM checks WHERE date(last_run) = date(\'now\',\'localtime\')').n,
  };
  return { mine, stats, assets: topAssets(3) };
}

export function clientPayload(analystId) {
  const me = one('SELECT * FROM analysts WHERE id = ?', analystId);
  const mine = all(`SELECT * FROM assets WHERE owner = ? ORDER BY CASE status WHEN 'ast:exposed' THEN 0 WHEN 'ast:outdated' THEN 1 ELSE 2 END LIMIT 8`, me ? me.name : '');
  const stats = {
    assets: mine.length,
    issues: mine.filter((a) => a.status !== 'ast:healthy').length,
    healthy: mine.filter((a) => a.status === 'ast:healthy').length,
  };
  return { mine, stats, reports: reports().slice(0, 3) };
}

// ---- write paths -------------------------------------------------------
export function assetOptions() {
  return all('SELECT id, code, name FROM assets ORDER BY name LIMIT 300');
}

export function nextFindingRef() {
  const row = one("SELECT max(cast(substr(ref, 5) AS integer)) AS n FROM findings WHERE ref LIKE 'FND-%'");
  return `FND-${(row.n || 1200) + 1}`;
}

export function createFinding({ title, asset_id, severity, status, cve, cvss }) {
  const ref = nextFindingRef();
  run(`INSERT INTO findings (ref, title, asset_id, severity, cve, cvss, discovered_at, status, owner)
       VALUES (?,?,?,?,?,?,?,?,?)`,
    ref, title, Number(asset_id), severity, cve || '—', Number(cvss) || 0,
    new Date().toISOString().slice(0, 19).replace('T', ' '), status, 'محمود سليم');
  return ref;
}

export function findingById(id) {
  return one('SELECT f.*, a.name AS asset FROM findings f JOIN assets a ON a.id = f.asset_id WHERE f.id = ?', Number(id));
}

export function deleteFinding(id) {
  run('DELETE FROM remediation WHERE finding_id = ?', Number(id));
  run('DELETE FROM findings WHERE id = ?', Number(id));
}

export function assetById(id) {
  return one('SELECT * FROM assets WHERE id = ?', Number(id));
}

export function findingsForAsset(id) {
  return one('SELECT count(*) AS n FROM findings WHERE asset_id = ?', Number(id)).n;
}

export function deleteAsset(id) {
  run('DELETE FROM assets WHERE id = ?', Number(id));
}

export function userById(id) {
  return one('SELECT * FROM users WHERE id = ?', Number(id));
}

export function userByEmail(email) {
  return one('SELECT * FROM users WHERE lower(email) = ?', String(email || '').trim().toLowerCase());
}

export function adminCount() {
  return one("SELECT count(*) AS n FROM users WHERE role = 'admin'").n;
}

export function createUser({ name, email, role, job_title, password_hash, phone }) {
  run(`INSERT INTO users (name, email, password_hash, role, job_title, phone, photo, analyst_id, client_id)
       VALUES (?,?,?,?,?,?,?,NULL,NULL)`,
    name, String(email).trim().toLowerCase(), password_hash, role, job_title || '', phone || '', '/img/tm-1.jpg');
}

export function deleteUser(id) {
  run('DELETE FROM users WHERE id = ?', Number(id));
}

export function createScanRequest({ user_id, note }) {
  run('INSERT INTO scan_requests (user_id, note, created_at, status) VALUES (?,?,?,?)',
    Number(user_id), String(note || '').slice(0, 300), new Date().toISOString().slice(0, 19).replace('T', ' '), 'جديد');
}

export function scanRequestsFor(userId) {
  return all('SELECT * FROM scan_requests WHERE user_id = ? ORDER BY id DESC LIMIT 5', Number(userId));
}

export function setFindingStatus(id, status) {
  run('UPDATE findings SET status = ? WHERE id = ?', String(status), Number(id));
}
