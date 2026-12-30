import { esc, icon, adminShell, pager } from './layout.js';
import { num, pct, arShortDate, arDay, arCount } from '../format.js';
import { pageOf } from '../pager.js';
import { getLang } from '../i18n.js';

const SEV = { 'sev:critical': 'red', 'sev:high': 'amber', 'sev:medium': 'navy', 'sev:low': 'grey' };
const AST = { 'ast:healthy': 'green', 'ast:outdated': 'amber', 'ast:exposed': 'red', 'ast:review': 'navy' };
const FST = { 'fst:open': 'red', 'fst:fixing': 'amber', 'fst:fixed': 'green', 'fst:accepted': 'grey' };
const chip = (t, k) => `<span class="chip ${k || ''}">${esc(t)}</span>`;
const sevChip = (s) => chip(s, SEV[s] || 'grey');
const astChip = (s) => chip(s, AST[s] || 'grey');
const fstChip = (s) => chip(s, FST[s] || 'grey');

const kpi = (l, v, h, cls = '') => `<div class="kpi"><div class="l">${esc(l)}</div><div class="v">${v}</div><div class="hint ${cls}">${esc(h)}</div></div>`;

function bars(series) {
  const max = Math.max(...series.map((d) => d.checks), 1);
  // One series, one colour, three marks: first, middle and last point of the series.
  const marks = new Set([0, Math.floor(series.length / 2), series.length - 1]);
  return `<div class="chart">${series.map((d, i) => `<div class="col" title="${esc(arShortDate(d.day))} · ${d.checks}">
    <div class="bar" style="height:${Math.max(6, Math.round((d.checks / max) * 100))}%"></div>
    <div class="cap">${marks.has(i) ? esc(arShortDate(d.day)) : ''}</div></div>`).join('')}</div>
  <div class="mini-legend"><span class="sw"></span>فحوصات منفذة يوميًا</div>`;
}

export function dashboardPage({ user, kpis, series, fstats, astats, activity, findings, flash }) {
  const content = `
  <div class="kpi-grid three">
    ${kpi('أصل', num(kpis.assets), `${num(astats.exposed)} معرّض · ${num(astats.outdated)} يحتاج تحديث`)}
    ${kpi('ثغرات حرجة', num(kpis.critical), `${num(fstats.open)} مفتوحة · ${num(fstats.fixing)} قيد المعالجة`, 'down')}
    ${kpi('تم إصلاحه', pct(kpis.fixed_pct), `${num(fstats.fixed)} مُصلحة · ${num(fstats.accepted)} مقبولة المخاطر`, 'up')}
  </div>

  <div class="split-2-1">
    <section class="card">
      <div class="card-head"><h3>الأداء خلال ١٤ يوم</h3><span class="muted">فحوصات منفذة يوميًا</span></div>
      <div class="card-body">${bars(series, true)}</div>
    </section>
    <section class="card">
      <div class="card-head"><h3>حالة الأصول</h3><span class="muted">الآن</span></div>
      <div class="card-body">
        <div class="stat-line"><span>أصول سليمة</span><b>${num(astats.healthy)}</b></div>
        <div class="stat-line"><span>تحتاج تحديثًا</span><b>${num(astats.outdated)}</b></div>
        <div class="stat-line"><span>معرّضة</span><b>${num(astats.exposed)}</b></div>
        <div class="stat-line"><span>قيد الفحص</span><b>${num(astats.review)}</b></div>
        <div class="stat-line total"><span>إجمالي الأصول</span><b>${num(astats.total)}</b></div>
        <p class="panel-note">${num(astats.critical)} أصل مصنف حرج الخطورة · ${num(fstats.fixing)} ثغرة قيد المعالجة</p>
      </div>
    </section>
  </div>

  <div class="split-2-1">
    <section class="card">
      <div class="card-head"><h3>آخر النشاط</h3><a class="muted" href="/app/assets">كل الأصول</a></div>
      ${activity.map((r) => `<div class="activity-row">
        <img class="thumb" src="/img/${esc(r.photo)}" alt="${esc(r.title)}" />
        <div class="grow"><div class="name">${esc(r.title)}</div><div class="meta">${esc(r.sub)}</div></div>
        ${chip(r.meta, r.meta === 'ast:outdated' || r.meta === 'ast:exposed' ? 'amber' : r.meta === 'rpt:ready' || r.meta === 'ast:healthy' ? 'green' : 'navy')}
        <a class="btn btn-sm btn-outline" href="${esc(r.href)}">عرض</a>
      </div>`).join('')}
    </section>
    <section class="card">
      <div class="card-head"><h3>ثغرات حرجة تحتاج إجراء</h3><span class="muted">${num(kpis.critical)}</span></div>
      ${findings.slice(0, 5).map((f) => `<div class="queue-row">
        <div class="who"><b>${esc(f.title)}</b><div class="meta">${esc(f.asset)} · ${esc(f.ref)} · ${esc(f.cve)}</div></div>
        ${sevChip(f.severity)}
      </div>`).join('')}
    </section>
  </div>`;
  return adminShell({ user, title: 'لوحة التحكم', active: '/app', content, flash });
}

export function assetsPage({ user, rows, total = rows.length, stats, kinds, opts, filters }) {
  const paged = pageOf(rows, filters.page, 40);
  const lang = getLang();
  const content = `
  <div class="kpi-grid">
    ${kpi('إجمالي الأصول', num(stats.total), 'مصنفة بالنوع والبيئة')}
    ${kpi('سليمة', num(stats.healthy), pct(Math.round((100 * stats.healthy) / stats.total)) + ' من الأصول', 'up')}
    ${kpi('تحتاج تحديثًا', num(stats.outdated), 'حزمة أو إصدار قديم')}
    ${kpi('معرّضة', num(stats.exposed), 'مرتبطة بثغرة مفتوحة', 'down')}
  </div>
  <div class="card"><div class="card-body">
    <form class="filter-bar" method="get" action="/app/assets">
      <input name="q" value="${esc(filters.q)}" placeholder="ابحث بالاسم أو الكود أو عنوان IP" />
      <select name="kind"><option value="">كل الأنواع</option>${opts.kinds.map((k) => `<option value="${esc(k)}"${filters.kind === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <select name="env"><option value="">كل البيئات</option>${opts.envs.map((k) => `<option value="${esc(k)}"${filters.env === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <select name="status"><option value="">كل الحالات</option>${opts.statuses.map((k) => `<option value="${esc(k)}"${filters.status === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <button class="btn" type="submit">تصفية</button>
      <a class="btn btn-outline" href="/app/assets">إعادة ضبط</a>
    </form>
  </div></div>
  <section class="card">
    <div class="card-head"><h3>جرد الأصول</h3><span class="muted">${total > paged.rows.length ? `${num(paged.rows.length)} من ${num(total)}` : `${num(total)}`}</span></div>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>الكود</th><th>الأصل</th><th>النوع</th><th>البيئة</th><th>المالك</th><th>الخطورة</th><th>العنوان</th><th>الحالة</th><th></th></tr></thead>
      <tbody>${paged.rows.map((a) => `<tr>
        <td data-label="الكود" class="cell-muted">${esc(a.code)}</td>
        <td data-label="الأصل" class="cell-strong">${esc(a.name)}</td>
        <td data-label="النوع">${chip(a.kind, 'navy')}</td>
        <td data-label="البيئة" class="cell-muted">${esc(a.env)}</td>
        <td data-label="المالك" class="cell-muted">${esc(a.owner)}</td>
        <td data-label="الخطورة">${sevChip(a.criticality)}</td>
        <td data-label="العنوان" class="cell-muted">${esc(a.ip)}</td>
        <td data-label="الحالة">${astChip(a.status)}</td>
        <td><a class="row-del" href="/app/assets/${a.id}/delete" title="حذف">${icon('close', 14)}</a></td>
      </tr>`).join('')}</tbody>
    </table></div>
    ${pager({ lang, path: '/app/assets', filters, page: paged.page, pages: paged.pages })}
  </section>`;
  return adminShell({ user, title: 'الأصول', active: '/app/assets', content });
}

export function scopePage({ user, kinds, stats, settings, topAssets }) {
  const get = (k) => (settings.find((s) => s.key === k) || {}).value || '';
  const content = `
  <div class="kpi-grid three">
    ${kpi('نطاق الفحص', num(stats.total), 'أصل داخل النطاق')}
    ${kpi('بيئات مشمولة', '٣', 'إنتاج · اختبار · تطوير')}
    ${kpi('نافذة الفحص', esc(get('scan_window')), 'خارج ساعات العمل')}
  </div>
  <div class="split-2-1">
    <section class="card">
      <div class="card-head"><h3>تغطية النطاق حسب النوع</h3><span class="muted">كل الأصول</span></div>
      <div class="card-body agent-bars">
        ${kinds.map((k, i) => `<div class="agent-bar">
          <span class="nm">${esc(k.kind)}</span>
          <span class="track"><i class="fill${i % 2 ? ' alt' : ''}" style="width:${Math.round((k.n / stats.total) * 100)}%"></i></span>
          <span class="vl">${num(k.n)} أصل</span>
          <span class="dl">${num(k.issues)} ملاحظة</span>
        </div>`).join('')}
      </div>
    </section>
    <aside class="card">
      <div class="card-head"><h3>قواعد النطاق</h3></div>
      <div class="card-body">
        <div class="stat-line"><span>الاستثناءات</span><b>أجهزة الإدارة الشخصية</b></div>
        <div class="stat-line"><span>الأصول الحرجة</span><b>${num(stats.critical)}</b></div>
        <div class="stat-line"><span>بيئة الإنتاج</span><b>فحص أسبوعي</b></div>
        <div class="stat-line"><span>بيئة الاختبار</span><b>فحص شهري</b></div>
        <div class="m-note" style="margin-top:10px">الفحص لا يلمس البيانات، ويقرأ التكوين والإصدارات فقط.</div>
      </div>
    </aside>
  </div>
  <section class="card">
    <div class="card-head"><h3>أصول حرجة</h3><span class="muted">أعلى خطورة</span></div>
    <div class="cards-6" style="padding:16px">
      ${topAssets.map((a) => `<article class="listing-card">
        <div class="listing-thumb"><img src="/img/${esc(a.photo)}" alt="${esc(a.name)}" loading="lazy" /><span class="tag">${esc(a.criticality)}</span></div>
        <div class="listing-body"><h3>${esc(a.name)}</h3><div class="sub">${esc(a.kind)} · ${esc(a.env)} · ${esc(a.ip)}</div></div>
      </article>`).join('')}
    </div>
  </section>`;
  return adminShell({ user, title: 'النطاق', active: '/app/scope', content });
}

export function checksPage({ user, rows, total = rows.length, stats, opts, filters }) {
  const paged = pageOf(rows, filters.page, 30);
  const lang = getLang();
  const content = `
  <div class="kpi-grid">
    ${kpi('فحوصات مسجلة', num(stats.total), 'على كل الأصول')}
    ${kpi('مكتملة', num(stats.done), pct(Math.round((100 * stats.done) / stats.total)) + ' نسبة النجاح', 'up')}
    ${kpi('فشلت', num(stats.failed), 'تحتاج إعادة تشغيل', 'down')}
    ${kpi('اليوم', num(stats.today), `${num(stats.running)} قيد التشغيل`)}
  </div>
  <div class="card"><div class="card-body">
    <form class="filter-bar" method="get" action="/app/checks">
      <select name="kind"><option value="">كل أنواع الفحص</option>${opts.kinds.map((k) => `<option value="${esc(k)}"${filters.kind === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <select name="status"><option value="">كل الحالات</option>${['chk:done', 'chk:running', 'chk:failed'].map((k) => `<option value="${esc(k)}"${filters.status === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <button class="btn" type="submit">تصفية</button>
      <a class="btn btn-outline" href="/app/checks">إعادة ضبط</a>
    </form>
  </div></div>
  <section class="card">
    <div class="card-head"><h3>سجل الفحوصات</h3><span class="muted">${total > paged.rows.length ? `${num(paged.rows.length)} من ${num(total)}` : `${num(total)}`}</span></div>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>الكود</th><th>الفحص</th><th>الأصل</th><th>النوع</th><th>آخر تشغيل</th><th>المدة</th><th>نتائج</th><th>الحالة</th></tr></thead>
      <tbody>${paged.rows.map((c) => `<tr>
        <td data-label="الكود" class="cell-muted">${esc(c.code)}</td>
        <td data-label="الفحص" class="cell-strong">${esc(c.name)}</td>
        <td data-label="الأصل">${esc(c.asset)}</td>
        <td data-label="النوع">${chip(c.asset_kind, 'navy')}</td>
        <td data-label="آخر تشغيل" class="cell-muted">${arShortDate(c.last_run)}</td>
        <td data-label="المدة">${num(c.duration_min)} د</td>
        <td data-label="نتائج">${num(c.findings)}</td>
        <td data-label="الحالة">${chip(c.status, c.status === 'chk:done' ? 'green' : c.status === 'chk:failed' ? 'red' : 'navy')}</td>
      </tr>`).join('')}</tbody>
    </table></div>
    ${pager({ lang, path: '/app/checks', filters, page: paged.page, pages: paged.pages })}
  </section>`;
  return adminShell({ user, title: 'الفحوصات', active: '/app/checks', content });
}

export function findingsPage({ user, rows, total = rows.length, stats, sev, opts, filters }) {
  const paged = pageOf(rows, filters.page, 30);
  const lang = getLang();
  const content = `
  <div class="kpi-grid">
    ${kpi('إجمالي الثغرات', num(stats.total), `${num(stats.fixed)} تم إصلاحها`)}
    ${kpi('حرجة مفتوحة', num(stats.criticalOpen), `${num(stats.critical)} حرجة إجمالًا`, 'down')}
    ${kpi('قيد المعالجة', num(stats.fixing), `${num(stats.open)} مفتوحة`)}
    ${kpi('مقبولة المخاطر', num(stats.accepted), 'بموافقة مالك الأصل')}
  </div>
  <div class="card"><div class="card-body">
    <form class="filter-bar" method="get" action="/app/findings">
      <input name="q" value="${esc(filters.q)}" placeholder="ابحث بالعنوان أو المرجع أو الأصل" />
      <select name="severity"><option value="">كل الخطورات</option>${opts.severities.map((k) => `<option value="${esc(k)}"${filters.severity === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <select name="status"><option value="">كل الحالات</option>${opts.statuses.map((k) => `<option value="${esc(k)}"${filters.status === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <button class="btn" type="submit">تصفية</button>
      <a class="btn btn-outline" href="/app/findings">إعادة ضبط</a>
      <a class="btn btn-cta" href="/app/findings/new">ثغرة جديدة</a>
    </form>
  </div></div>
  <section class="card">
    <div class="card-head">
      <h3>الثغرات</h3>
      <span class="muted" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        ${sev.map((s) => `<span class="sev-pair">${sevChip(s.severity)}<span class="cell-muted">${num(s.n)}</span></span>`).join('')}
        <span class="cell-muted">·</span> <span class="cell-muted">${total > paged.rows.length ? `${num(paged.rows.length)} من ${num(total)}` : `${num(total)} صف`}</span>
      </span>
    </div>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>المرجع</th><th>الثغرة</th><th>الأصل</th><th>الخطورة</th><th>CVSS</th><th>CVE</th><th>اكتُشفت</th><th>المسؤول</th><th>الحالة</th><th></th></tr></thead>
      <tbody>${paged.rows.map((f) => `<tr>
        <td data-label="المرجع" class="cell-muted cell-ref">${esc(f.ref)}</td>
        <td data-label="الثغرة" class="cell-strong">${esc(f.title)}</td>
        <td data-label="الأصل" class="cell-muted">${esc(f.asset)}</td>
        <td data-label="الخطورة">${sevChip(f.severity)}</td>
        <td data-label="CVSS">${f.cvss ? Number(f.cvss).toFixed(1) : '—'}</td>
        <td data-label="CVE" class="cell-muted cell-cve">${esc(f.cve)}</td>
        <td data-label="اكتُشفت" class="cell-muted">${arShortDate(f.discovered_at)}</td>
        <td data-label="المسؤول" class="cell-muted">${esc(f.owner)}</td>
        <td data-label="الحالة">${fstChip(f.status)}</td>
      </tr>`).join('')}</tbody>
    </table></div>
    ${pager({ lang, path: '/app/findings', filters, page: paged.page, pages: paged.pages })}
  </section>`;
  return adminShell({ user, title: 'الثغرات', active: '/app/findings', content });
}

export function remediationPage({ user, rows, total = rows.length, stats, opts, filters }) {
  const paged = pageOf(rows, filters.page, 24);
  const lang = getLang();
  const content = `
  <div class="kpi-grid">
    ${kpi('مهام المعالجة', num(stats.total), 'مرتبطة بالثغرات')}
    ${kpi('قيد المعالجة', num(stats.fixing), 'جارية الآن')}
    ${kpi('تم الإصلاح', num(stats.done), 'مغلقة', 'up')}
    ${kpi('متوسط التقدم', pct(stats.avg), `${num(stats.waiting)} بانتظار موافقة`)}
  </div>
  <div class="card"><div class="card-body">
    <form class="filter-bar" method="get" action="/app/remediation">
      <select name="status"><option value="">كل الحالات</option>${opts.statuses.map((k) => `<option value="${esc(k)}"${filters.status === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <button class="btn" type="submit">تصفية</button>
      <a class="btn btn-outline" href="/app/remediation">إعادة ضبط</a>
    </form>
  </div></div>
  <section class="card">
    <div class="card-head"><h3>خطة المعالجة</h3><span class="muted">${total > paged.rows.length ? `${num(paged.rows.length)} من ${num(total)}` : `${num(total)}`}</span></div>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>المرجع</th><th>الإجراء</th><th>الثغرة</th><th>الأصل</th><th>الخطورة</th><th>المسؤول</th><th>الاستحقاق</th><th>التقدم</th><th>الحالة</th></tr></thead>
      <tbody>${paged.rows.map((r) => `<tr>
        <td data-label="المرجع" class="cell-muted">${esc(r.ref)}</td>
        <td data-label="الإجراء" class="cell-strong">${esc(r.action)}</td>
        <td data-label="الثغرة" class="cell-muted">${esc(r.finding)}</td>
        <td data-label="الأصل" class="cell-muted">${esc(r.asset)}</td>
        <td data-label="الخطورة">${sevChip(r.severity)}</td>
        <td data-label="المسؤول" class="cell-muted">${esc(r.owner)}</td>
        <td data-label="الاستحقاق" class="cell-muted">${arShortDate(r.due_day)}</td>
        <td data-label="التقدم"><div style="display:flex;align-items:center;gap:8px"><div class="progress" style="width:70px"><i style="width:${r.progress}%"></i></div><span class="cell-strong">${r.progress}%</span></div></td>
        <td data-label="الحالة">${chip(r.status, r.status === 'rem:fixed' ? 'green' : r.status === 'rem:awaiting' ? 'grey' : 'amber')}</td>
      </tr>`).join('')}</tbody>
    </table></div>
    ${pager({ lang, path: '/app/remediation', filters, page: paged.page, pages: paged.pages })}
  </section>`;
  return adminShell({ user, title: 'المعالجة', active: '/app/remediation', content });
}

export function riskPage({ user, rows }) {
  const content = `
  <div class="kpi-grid three">
    ${kpi('مخاطر مسجلة', num(rows.length), 'مرتبة بالدرجة')}
    ${kpi('مفتوحة', num(rows.filter((r) => r.status === 'risk:open').length), 'تحتاج خطة')}
    ${kpi('أعلى درجة', num(Math.max(...rows.map((r) => r.score))), 'احتمال × أثر')}
  </div>
  <section class="card">
    <div class="card-head"><h3>سجل المخاطر</h3><span class="muted">مراجعة ربع سنوية</span></div>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>المرجع</th><th>الخطر</th><th>الاحتمال</th><th>الأثر</th><th>الدرجة</th><th>المالك</th><th>الحالة</th></tr></thead>
      <tbody>${rows.map((r) => `<tr>
        <td data-label="المرجع" class="cell-muted">${esc(r.ref)}</td>
        <td data-label="الخطر" class="cell-strong">${esc(r.title)}</td>
        <td data-label="الاحتمال">${chip(r.likelihood, r.likelihood === 'lvl:high' ? 'red' : r.likelihood === 'lvl:medium' ? 'amber' : 'grey')}</td>
        <td data-label="الأثر">${chip(r.impact, r.impact === 'lvl:high' ? 'red' : r.impact === 'lvl:medium' ? 'amber' : 'grey')}</td>
        <td data-label="الدرجة" class="cell-strong">${num(r.score)}</td>
        <td data-label="المالك" class="cell-muted">${esc(r.owner)}</td>
        <td data-label="الحالة">${chip(r.status, r.status === 'risk:closed' ? 'green' : r.status === 'risk:fixing' ? 'amber' : 'red')}</td>
      </tr>`).join('')}</tbody>
    </table></div>
  </section>`;
  return adminShell({ user, title: 'سجل المخاطر', active: '/app/risk', content });
}

export function reportsPage({ user, rows, data }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('تقارير جاهزة', num(rows.filter((r) => r.status === 'rpt:ready').length), 'قابلة للتصدير')}
    ${kpi('أصول مغطاة', num(data.kpis.assets), pct(94) + ' تغطية الفحص')}
    ${kpi('ثغرات الشهر', num(rows[0].findings), rows[0].period)}
    ${kpi('نسبة الإصلاح', pct(data.kpis.fixed_pct), `${num(data.kpis.fixed)} ثغرة مُصلحة`, 'up')}
  </div>
  <div class="grid-2">
    ${rows.slice(0, 4).map((r) => `<section class="card">
      <div class="card-head"><h3>${esc(r.title)}</h3>${chip(r.status, r.status === 'rpt:ready' ? 'green' : 'navy')}</div>
      <div class="doc-card-lg" style="border:0;box-shadow:none">
        <div class="doc-photo"><img src="/img/${esc(r.photo)}" alt="${esc(r.title)}" /></div>
        <div class="doc-body">
          <div class="stat-line"><span>الفترة</span><b>${esc(r.period)}</b></div>
          <div class="stat-line"><span>الثغرات</span><b>${num(r.findings)}</b></div>
          <div class="stat-line"><span>التغطية</span><b>${pct(r.coverage)}</b></div>
          <div class="stat-line"><span>أُنشئ</span><b>${arShortDate(r.generated_at)}</b></div>
        </div>
      </div>
    </section>`).join('')}
  </div>
  <section class="card">
    <div class="card-head"><h3>شهريًا</h3><span class="muted">اكتشاف وإصلاح</span></div>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>الشهر</th><th>ثغرات مكتشفة</th><th>تم إصلاحها</th><th>نسبة الإصلاح</th></tr></thead>
      <tbody>${data.monthly.map((m) => `<tr><td data-label="الشهر" class="cell-strong">${esc(m.m)}</td><td data-label="ثغرات مكتشفة">${num(m.found)}</td><td data-label="تم إصلاحها">${num(m.fixed)}</td>
        <td data-label="نسبة الإصلاح">${pct(Math.round((100 * m.fixed) / m.found))}</td></tr>`).join('')}</tbody>
    </table></div>
  </section>`;
  return adminShell({ user, title: 'التقارير', active: '/app/reports', content });
}

export function integrationsPage({ user, rows }) {
  const content = `
  <div class="kpi-grid three">
    ${kpi('تكاملات متصلة', num(rows.filter((r) => r.status === 'intg:connected').length), `من ${num(rows.length)}`)}
    ${kpi('أحداث مستلمة', num(rows.reduce((a, r) => a + r.events, 0)), 'آخر ٣٠ يومًا')}
    ${kpi('تحتاج إذن', num(rows.filter((r) => r.status !== 'intg:connected').length), 'صلاحية ناقصة')}
  </div>
  <div class="grid-2">
    ${rows.map((r) => `<section class="card">
      <div class="card-head"><h3>${esc(r.name)}</h3>${chip(r.status, r.status === 'intg:connected' ? 'green' : 'amber')}</div>
      <div class="card-body">
        <div class="stat-line"><span>النوع</span><b>${esc(r.kind)}</b></div>
        <div class="stat-line"><span>آخر مزامنة</span><b>${arDay(r.last_sync)} ${arShortDate(r.last_sync)}</b></div>
        <div class="stat-line"><span>أحداث</span><b>${num(r.events)}</b></div>
      </div>
    </section>`).join('')}
  </div>`;
  return adminShell({ user, title: 'التكاملات', active: '/app/integrations', content });
}

export function teamPage({ user, rows }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('فريق الأمن', num(rows.length), `${num(rows.filter((r) => r.status === 'an:available').length)} متاح الآن`)}
    ${kpi('ثغرات مفتوحة', num(rows.reduce((a, r) => a + r.open, 0)), 'موزعة على الفريق')}
    ${kpi('ثغرات مُصلحة', num(rows.reduce((a, r) => a + r.fixed, 0)), 'إجمالي')}
    ${kpi('أعلى حمل', num(Math.max(...rows.map((r) => r.open))), 'ثغرة على محلل واحد')}
  </div>
  <div class="grid-3">
    ${rows.map((a) => `<div class="person-card">
      <img src="/img/${esc(a.photo)}" alt="${esc(a.name)}" />
      <div style="flex:1">
        <h3>${esc(a.name)}</h3>
        <div style="font-size:12px;color:#5b6d63">${esc(a.role)} · ${esc(a.team)}</div>
        <div class="person-stats"><span>${num(a.open)} مفتوحة</span><span>${num(a.fixed)} مُصلحة</span></div>
        <div class="progress" style="margin-top:8px"><i style="width:${Math.min(100, Math.round((a.open / a.capacity) * 100))}%"></i></div>
        <div style="font-size:11.5px;color:#5b6d63;margin-top:4px">حمل العمل ${num(a.open)} من ${num(a.capacity)} · ${esc(a.status)}</div>
      </div>
    </div>`).join('')}
  </div>`;
  return adminShell({ user, title: 'الفريق', active: '/app/team', content });
}

export function adminPage({ user, settings, accounts, flash, error }) {
  const get = (k) => (settings.find((s) => s.key === k) || {}).value || '';
  const content = `
  <div class="grid-2">
    <section class="card">
      <div class="card-head"><h3>إعدادات المنصة</h3><span class="muted">تظهر في الصفحة العامة</span></div>
      <div class="card-body">
        <form class="form-grid" method="post" action="/app/admin">
          <label class="field full"><span>اسم المنصة</span><input name="brand_name" value="${esc(get('brand_name'))}" /></label>
          <label class="field"><span>هاتف الدعم</span><input name="support_phone" dir="ltr" value="${esc(get('support_phone'))}" /></label>
          <label class="field"><span>بريد الدعم</span><input name="support_email" dir="ltr" value="${esc(get('support_email'))}" /></label>
          <label class="field"><span>نافذة الفحص</span><input name="scan_window" value="${esc(get('scan_window'))}" /></label>
          <label class="field"><span>هدف الإصلاح ٪</span><input name="remediation_target" value="${esc(get('remediation_target'))}" /></label>
          <button class="btn btn-cta" type="submit">حفظ الإعدادات</button>
        </form>
      </div>
    </section>
    <section class="card">
      <div class="card-head"><h3>مستخدمو النظام</h3><span class="muted">${getLang() === 'en' ? `${num(accounts.length)} accounts` : esc(arCount(accounts.length, 'حساب', 'حسابان', 'حسابات', 'حساب'))}</span></div>
      <div class="card-body">
        <form class="form-grid" method="post" action="/app/admin/users">
          <label class="field"><span>الاسم</span><input name="name" required /></label>
          <label class="field"><span>البريد</span><input name="email" type="email" required /></label>
          <label class="field"><span>كلمة المرور</span><input name="password" type="text" minlength="6" required /></label>
          <label class="field"><span>الدور</span><select name="role"><option value="agent">محلل</option><option value="client">مالك أصول</option><option value="admin">مدير</option></select></label>
          <label class="field full"><span>المسمى الوظيفي</span><input name="job_title" /></label>
          <button class="btn btn-cta" type="submit">إضافة حساب</button>
        </form>
      </div>
      <div class="table-wrap"><table class="data">
        <thead><tr><th>الاسم</th><th>البريد</th><th>الدور</th><th></th></tr></thead>
        <tbody>${accounts.map((a) => `<tr>
          <td data-label="الاسم" class="cell-strong">${esc(a.name)}</td><td data-label="البريد" class="cell-muted">${esc(a.email)}</td>
          <td data-label="الدور">${chip(a.role === 'admin' ? 'مدير' : a.role === 'agent' ? 'محلل' : 'مالك أصول', a.role === 'admin' ? 'navy' : 'grey')}</td>
          <td>${a.id === user.id ? `<span class="cell-muted">أنت</span>` : `<a class="row-del" href="/app/admin/users/${a.id}/delete" title="حذف">${icon('close', 14)}</a>`}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </section>
  </div>`;
  return adminShell({ user, title: 'الإدارة', active: '/app/admin', content, flash, error });
}
