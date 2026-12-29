import { adminShell, esc } from './layout.js';

// Server-rendered confirm step. No JavaScript dialog, so the words go through the
// same translator as every other page.
export function confirmPage({ user, heading, message, action, hidden = {}, cancelHref, submitLabel = 'نعم، احذف', danger = true }) {
  const fields = Object.entries(hidden).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}" />`).join('');
  const content = `
  <div class="card confirm-card">
    <div class="card-body">
      <h2 class="confirm-head">${esc(heading)}</h2>
      <p class="confirm-body">${esc(message)}</p>
      <p class="confirm-note">لا يمكن الرجوع بعد الحذف.</p>
      <form method="post" action="${esc(action)}" class="confirm-actions">
        ${fields}
        <a class="btn btn-outline" href="${esc(cancelHref)}">إلغاء</a>
        <button class="btn ${danger ? 'btn-danger' : 'btn-cta'}" type="submit">${esc(submitLabel)}</button>
      </form>
    </div>
  </div>`;
  return adminShell({ user, title: heading, active: cancelHref.startsWith('/app') ? cancelHref : '/app', content });
}

export function findingFormPage({ user, assets, values = {}, error = '' }) {
  const v = (k, d = '') => esc(values[k] ?? d);
  const sevs = ['sev:critical', 'sev:high', 'sev:medium', 'sev:low'];
  const stats = ['fst:open', 'fst:fixing', 'fst:fixed', 'fst:accepted'];
  const content = `
  <div class="card">
    <div class="card-head"><h3>ثغرة جديدة</h3><a class="muted" href="/app/findings">رجوع للقائمة</a></div>
    <div class="card-body">
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      <form class="form-grid" method="post" action="/app/findings">
        <label class="field full"><span>عنوان الثغرة</span><input name="title" value="${v('title')}" required maxlength="140" /></label>
        <label class="field"><span>الأصل</span><select name="asset_id" required>
          ${assets.map((a) => `<option value="${a.id}"${String(values.asset_id) === String(a.id) ? ' selected' : ''}>${esc(a.name)} · ${esc(a.code)}</option>`).join('')}
        </select></label>
        <label class="field"><span>الخطورة</span><select name="severity">${sevs.map((s) => `<option${values.severity === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
        <label class="field"><span>الحالة</span><select name="status">${stats.map((s) => `<option${values.status === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
        <label class="field"><span>CVSS</span><input name="cvss" type="number" step="0.1" min="0" max="10" value="${v('cvss', '5.0')}" /></label>
        <label class="field full"><span>CVE (اتركه فارغًا لو مفيش)</span><input name="cve" value="${v('cve')}" placeholder="CVE-YYYY-NNNN" /></label>
        <button class="btn btn-cta" type="submit">إضافة الثغرة</button>
      </form>
    </div>
  </div>`;
  return adminShell({ user, title: 'ثغرة جديدة', active: '/app/findings', content });
}

export function noticePage({ user, heading, message, backHref = '/app', backLabel = 'رجوع' }) {
  const content = `
  <div class="card confirm-card">
    <div class="card-body">
      <h2 class="confirm-head">${esc(heading)}</h2>
      <p class="confirm-body">${esc(message)}</p>
      <div class="confirm-actions"><a class="btn btn-outline" href="${esc(backHref)}">${esc(backLabel)}</a></div>
    </div>
  </div>`;
  return adminShell({ user, title: heading, active: backHref, content });
}
