import { esc, doc, BRAND, lockup } from './layout.js';
import { num, pct } from '../format.js';

export function loginPage({ kpis, error = '', next = '', lang = 'ar' }) {
  const body = `<div class="auth-wrap">
  <aside class="auth-side">
    <div class="brand" style="color:#fff;font-size:22px">${lockup(30)}</div>
    <h2>أصولك وثغراتك في لوحة واحدة</h2>
    <p>جرد أصول، فحوصات دورية، ثغرات مرتبة بالخطورة، معالجة بتواريخ استحقاق، وتقارير شهرية جاهزة للإدارة.</p>
    <div class="stats">
      <div><b>${num(kpis.assets)}</b><span>أصل</span></div>
      <div><b>${num(kpis.critical)}</b><span>ثغرات حرجة</span></div>
      <div><b>${pct(kpis.fixed_pct)}</b><span>تم إصلاحه</span></div>
    </div>
  </aside>
  <main class="auth-main">
    <div class="auth-card">
      <h1>تسجيل الدخول</h1>
      <div class="sub">ادخل بحساب فريق الأمن أو حساب مالك الأصول.</div>
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      <form method="post" action="/login">
        <input type="hidden" name="next" value="${esc(next)}" />
        <div class="field"><label for="email">البريد الإلكتروني</label><input id="email" name="email" type="email" autocomplete="username" required /></div>
        <div class="field"><label for="password">كلمة المرور</label><input id="password" name="password" type="password" autocomplete="current-password" required /></div>
        <button class="btn btn-cta btn-block" type="submit">دخول</button>
      </form>
      <div class="demo-accounts">
        <h4>حسابات تجريبية للدخول السريع</h4>
        <form method="post" action="/login"><input type="hidden" name="email" value="admin@hisn.app" /><input type="hidden" name="password" value="admin1234" /><button class="demo-btn" type="submit"><b>مدير أمن المعلومات</b><small class="demo-creds">admin@hisn.app · admin1234</small><small class="demo-what">لوحة الأصول والثغرات والمعالجة والتقارير</small></button></form>
        <form method="post" action="/login"><input type="hidden" name="email" value="agent@hisn.app" /><input type="hidden" name="password" value="agent1234" /><button class="demo-btn" type="submit"><b>محللة ثغرات</b><small class="demo-creds">agent@hisn.app · agent1234</small><small class="demo-what">تطبيق المحلل: الثغرات المسندة إليها وتحديث حالتها</small></button></form>
        <form method="post" action="/login"><input type="hidden" name="email" value="client@hisn.app" /><input type="hidden" name="password" value="client1234" /><button class="demo-btn" type="submit"><b>مالك الأصول</b><small class="demo-creds">client@hisn.app · client1234</small><small class="demo-what">تطبيق المالك: وضع أصوله وطلب فحص</small></button></form>
      </div>
    </div>
  </main>
</div>`;
  return doc({ title: `تسجيل الدخول · ${BRAND}`, description: 'تسجيل الدخول', body, lang });
}
