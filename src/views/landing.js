import { esc, icon, publicNav, publicFooter, doc, BRAND } from './layout.js';
import { num, pct, arShortDate } from '../format.js';

const CARDS = [
  { title: 'خادم الويب', sub: 'تحديث مطلوب', photo: 'cat-web.jpg', meta: '٤١ أصلًا يحتاج تحديثًا' },
  { title: 'قاعدة البيانات', sub: 'سليمة', photo: 'cat-db.jpg', meta: '٤٨ قاعدة تحت الفحص' },
  { title: 'الجدار الناري', sub: 'سليم', photo: 'cat-fw.jpg', meta: '٤٠ جهازًا مُدارًا' },
  { title: 'تقرير الشهر', sub: 'جاهز', photo: 'cat-report.jpg', meta: 'تغطية فحص ٩٤٪' },
];

export function landingPage({ kpis, series, reports, team, kinds, lang = 'ar', path = '/' }) {
  const max = Math.max(...series.map((d) => d.checks), 1);
  // One series, one colour. Three marks only: first, middle and last point, in the
  // same format the tooltip uses; every other bar is unlabelled.
  const bars = series.map((d) => `<span style="height:${Math.max(10, Math.round((d.checks / max) * 100))}%" title="${esc(arShortDate(d.day))} · ${d.checks}"></span>`).join('');
  const axis = `<div class="mini-axis"><span>${esc(arShortDate(series[0].day))}</span><span>${esc(arShortDate(series[Math.floor(series.length / 2)].day))}</span><span>${esc(arShortDate(series[series.length - 1].day))}</span></div>
    <div class="mini-legend"><span class="sw"></span>فحوصات منفذة يوميًا</div>`;

  const body = `${publicNav({ active: 'الرئيسية', lang, path })}
<section class="hero">
  <div class="hero-inner">
    <div>
      <h1>اعرف أصولك وأقفل ثغراتك</h1>
      <p>نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي. جرد لكل أصل، فحوصات دورية، ثغرات مرتبة بالخطورة، ومعالجة بتواريخ محددة.</p>
      <div class="hero-actions">
        <a class="btn btn-cta" href="/login">جرّب دلوقتي</a>
        <a class="btn btn-ghost" href="#assets">شاهد العرض</a>
      </div>
    </div>
    <div class="hero-visual">
      <div class="hero-card">
        <div class="mini-grid">
          <div class="mini-kpi"><div class="v">${num(kpis.assets)}</div><div class="l">أصل</div></div>
          <div class="mini-kpi"><div class="v">${num(kpis.critical)}</div><div class="l">ثغرات حرجة</div></div>
          <div class="mini-kpi"><div class="v">${pct(kpis.fixed_pct)}</div><div class="l">تم إصلاحه</div></div>
        </div>
        <div class="aq-bars">${bars}</div>
        ${axis}
      </div>
      <div class="phone-mock">
        <div class="phone-screen">
          <div class="phone-head">حالة الأمان</div>
          <div class="phone-rows">
            <div class="phone-row warn">خادم الويب <span>تحديث مطلوب</span></div>
            <div class="phone-row">قاعدة البيانات <span>سليمة</span></div>
            <div class="phone-row">الجدار الناري <span>سليم</span></div>
            <div class="phone-row">تقرير الشهر <span>جاهز</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section" id="assets">
  <div class="section-head"><h2>أصولك في مكان واحد</h2><p>${num(kpis.assets)} أصلًا مصنفًا حسب النوع والبيئة والخطورة، مع مالك مسؤول لكل أصل.</p></div>
  <div class="cards-4">
    ${CARDS.map((c) => `<article class="listing-card">
      <div class="listing-thumb"><img src="/img/${c.photo}" alt="${esc(c.title)}" loading="lazy" /><span class="tag">${esc(c.sub)}</span></div>
      <div class="listing-body"><h3>${esc(c.title)}</h3><div class="sub">${esc(c.meta)}</div></div>
    </article>`).join('\n    ')}
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="feature-grid">
    <div class="feature"><div class="ico">${icon('server', 20)}</div><h3>جرد الأصول</h3><p>كل خادم وقاعدة وتطبيق وشبكة بمالك وبيئة ودرجة خطورة.</p></div>
    <div class="feature"><div class="ico">${icon('scan', 20)}</div><h3>فحص دوري</h3><p>${num(320)} فحصًا مسجلًا على المنافذ والتحديثات والتكوين والشهادات.</p></div>
    <div class="feature"><div class="ico">${icon('bug', 20)}</div><h3>إدارة الثغرات</h3><p>${num(kpis.total)} ثغرة مرتبة بالخطورة ورقم CVE وتاريخ اكتشاف.</p></div>
    <div class="feature"><div class="ico">${icon('wrench', 20)}</div><h3>معالجة بتواريخ</h3><p>إجراء لكل ثغرة، مسؤول، تاريخ استحقاق، ونسبة تقدم.</p></div>
  </div>
</section>

<section class="section" id="checks" style="background:#fff;max-width:none;padding:44px 0">
  <div style="max-width:1200px;margin:0 auto;padding:0 22px">
    <div class="section-head"><h2>توزيع الأصول</h2><p>حسب النوع، وكم أصلًا في كل نوع يحتاج انتباهًا.</p></div>
    <div class="cards-6">
      ${kinds.slice(0, 6).map((k, i) => `<article class="listing-card">
        <div class="listing-thumb"><img src="/img/${['cat-web.jpg', 'cat-db.jpg', 'cat-fw.jpg', 'cat-report.jpg', 'as-6.jpg', 'as-2.jpg'][i % 6]}" alt="${esc(k.kind)}" loading="lazy" /></div>
        <div class="listing-body"><h3>${esc(k.kind)}</h3><div class="sub">${num(k.n)} أصلًا · ${num(k.issues)} يحتاج متابعة</div></div>
      </article>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="section" id="reports">
  <div class="section-head"><h2>تقارير جاهزة للإدارة</h2><p>تقرير شهري بتغطية الفحص والثغرات المفتوحة والمغلقة.</p></div>
  <div class="cards-4">
    ${reports.slice(0, 4).map((r) => `<article class="listing-card">
      <div class="listing-thumb"><img src="/img/${r.photo}" alt="${esc(r.title)}" loading="lazy" /><span class="tag">${esc(r.status)}</span></div>
      <div class="listing-body"><h3>${esc(r.title)}</h3><div class="sub">${num(r.findings)} ثغرة · تغطية ${pct(r.coverage)}</div></div>
    </article>`).join('\n    ')}
  </div>
</section>

<section class="section" id="team" style="padding-top:0">
  <div class="section-head"><h2>فريق الأمن</h2><p>ستة متخصصين: اختبار ثغرات، بنية، معالجة، مراقبة، وامتثال.</p></div>
  <div class="cards-6">
    ${team.map((t) => `<div class="person-card">
      <img src="/img/${t.photo}" alt="${esc(t.name)}" loading="lazy" />
      <div><h3>${esc(t.name)}</h3><div style="font-size:12px;color:#5b6d63">${esc(t.role)} · ${esc(t.team)}</div>
      <div class="person-stats"><span>${num(t.open)} ثغرة</span><span>${num(t.fixed)} مُصلحة</span></div></div>
    </div>`).join('\n    ')}
  </div>
</section>

<div class="cta-band"><div class="section">
  <div><h2>جاهز تعرف وضع أمانك الآن؟</h2><p>${num(kpis.assets)} أصلًا و${num(kpis.critical)} ثغرة حرجة مفتوحة على ${BRAND}.</p></div>
  <a class="btn btn-cta" href="/login">ادخل على اللوحة</a>
</div></div>
${publicFooter({ lang, path })}`;

  return doc({ title: `${BRAND} · اعرف أصولك وأقفل ثغراتك`, description: 'منصة فحص أمني عربية', body, lang });
}
