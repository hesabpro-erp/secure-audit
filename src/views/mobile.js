import { esc, icon, doc, BRAND, lockup } from './layout.js';
import { num, pct, arShortDate } from '../format.js';

const SEV = { 'sev:critical': 'red', 'sev:high': 'amber', 'sev:medium': 'navy', 'sev:low': 'grey' };
const AST = { 'ast:healthy': 'green', 'ast:outdated': 'amber', 'ast:exposed': 'red', 'ast:review': 'navy' };

export function analystApp({ user, mine, stats, assets, flash }) {
  const body = `<div class="mobile-stage"><div class="device"><div class="device-screen">
  <div class="m-head">
    <div class="m-brand">${lockup(17)}</div>
    <div class="t">ثغراتي</div>
    <div class="s">${esc(user.name)} · ${esc(user.job_title)}</div>
  </div>
  <div class="m-body">
    ${flash ? `<div class="m-note">${esc(flash)}</div>` : ''}
    <div class="m-kpis">
      <div class="m-kpi"><b>${num(stats.open)}</b><span>مفتوحة</span></div>
      <div class="m-kpi"><b>${num(stats.critical)}</b><span>حرجة</span></div>
      <div class="m-kpi"><b>${num(stats.fixed)}</b><span>مُصلحة</span></div>
    </div>
    <div class="m-list-title">ثغرات تحتاج إجراءك (${num(mine.length)})</div>
    ${mine.map((f) => `<div class="m-row m-row-action">
      <div class="grow"><b>${esc(f.title)}</b><span>${esc(f.asset)} · ${esc(f.ref)} · ${esc(f.cve)}</span></div>
      <span class="chip ${SEV[f.severity] || 'grey'}">${esc(f.severity)}</span>
      <form class="m-inline" method="post" action="/m/agent/finding/${f.id}">
        <select name="status" aria-label="حالة الثغرة">
          <option value="fst:open"${f.status === 'fst:open' ? ' selected' : ''}>مفتوح</option>
          <option value="fst:fixing"${f.status === 'fst:fixing' ? ' selected' : ''}>قيد المعالجة</option>
          <option value="fst:fixed"${f.status === 'fst:fixed' ? ' selected' : ''}>تم الإصلاح</option>
          <option value="fst:accepted"${f.status === 'fst:accepted' ? ' selected' : ''}>مقبول</option>
        </select>
        <button class="m-btn-sm" type="submit">حفظ</button>
      </form>
    </div>`).join('')}
    <div class="m-list-title">أصول حرجة</div>
    ${assets.map((a) => `<div class="m-row">
      <img src="/img/${esc(a.photo)}" alt="${esc(a.name)}" />
      <div class="grow"><b>${esc(a.name)}</b><span>${esc(a.kind)} · ${esc(a.ip)}</span></div>
      <span class="chip ${AST[a.status] || 'grey'}">${esc(a.status)}</span>
    </div>`).join('')}
  </div>
  <nav class="m-tabs">
    <a href="/m/agent" class="on">${icon('bug', 15)}<br>ثغراتي</a>
    <a href="/app">${icon('chart', 15)}<br>اللوحة</a>
    <a href="/logout">${icon('user', 15)}<br>خروج</a>
  </nav>
</div></div></div>`;
  return doc({ title: `تطبيق المحلل · ${BRAND}`, description: 'تطبيق فريق الأمن', body });
}

export function ownerApp({ user, mine, stats, reports, requests = [], flash }) {
  const body = `<div class="mobile-stage"><div class="device"><div class="device-screen">
  <div class="m-head">
    <div class="m-brand">${lockup(17)}</div>
    <div class="t">أصولي</div>
    <div class="s">${esc(user.name)} · ${esc(user.job_title)}</div>
  </div>
  <div class="m-body">
    ${flash ? `<div class="m-note">${esc(flash)}</div>` : ''}
    <div class="m-kpis">
      <div class="m-kpi"><b>${num(stats.assets)}</b><span>أصول</span></div>
      <div class="m-kpi"><b>${num(stats.issues)}</b><span>تحتاج متابعة</span></div>
      <div class="m-kpi"><b>${num(stats.healthy)}</b><span>سليمة</span></div>
    </div>
    <div class="m-list-title">حالة أصولي</div>
    ${mine.map((a) => `<div class="m-row">
      <img src="/img/${esc(a.photo)}" alt="${esc(a.name)}" />
      <div class="grow"><b>${esc(a.name)}</b><span>${esc(a.kind)} · ${esc(a.env)} · ${esc(a.code)}</span></div>
      <span class="chip ${AST[a.status] || 'grey'}">${esc(a.status)}</span>
    </div>`).join('')}
    <div class="m-list-title">تقارير الشهر</div>
    ${reports.map((r) => `<div class="m-row plain"><div class="grow"><b>${esc(r.title)}</b><span>${num(r.findings)} ثغرة · تغطية ${pct(r.coverage)} · ${arShortDate(r.generated_at)}</span></div></div>`).join('')}
    ${(requests || []).length ? `<div class="m-list-title">طلباتي</div>
    ${(requests || []).map((r) => `<div class="m-row plain"><div class="grow"><b>${esc(r.note)}</b><span>${esc(arShortDate(r.created_at))} · ${esc(r.status)}</span></div></div>`).join('')}` : ''}
    <form class="m-form" method="post" action="/m/client/request">
      <label>طلب فحص إضافي
        <input name="note" placeholder="اكتب الأصل والسبب" required />
      </label>
      <button class="m-btn" type="submit">إرسال الطلب</button>
    </form>
  </div>
  <nav class="m-tabs">
    <a href="/m/client" class="on">${icon('server', 15)}<br>أصولي</a>
    <a href="/">${icon('shield', 15)}<br>المنصة</a>
    <a href="/logout">${icon('user', 15)}<br>خروج</a>
  </nav>
</div></div></div>`;
  return doc({ title: `تطبيق مالك الأصول · ${BRAND}`, description: 'تطبيق مالك الأصول', body });
}
