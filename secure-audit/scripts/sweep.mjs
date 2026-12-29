// Width and language sweep. Any non-200 fails the run before widths are checked:
// a broken page is plain HTML with no direction, so it would otherwise pass.
import puppeteer from 'puppeteer-core';

const B = process.env.BASE || 'http://localhost:3400';
const pages = [
  ['landing', '/'], ['login', '/login'], ['dashboard', '/app'], ['assets', '/app/assets'],
  ['scope', '/app/scope'], ['checks', '/app/checks'], ['findings', '/app/findings'],
  ['remediation', '/app/remediation'], ['risk', '/app/risk'], ['reports', '/app/reports'],
  ['integrations', '/app/integrations'], ['team', '/app/team'], ['admin', '/app/admin'],
  ['m-agent', '/m/agent'], ['m-client', '/m/client'],
];
const widths = [375, 768, 1280, 1920];
const langs = ['ar', 'en'];

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
let failures = 0;

for (const lang of langs) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(`${B}/lang/${lang}?next=/`, { waitUntil: 'networkidle2' });
  await page.goto(`${B}/login/demo/admin`, { waitUntil: 'networkidle2' });

  for (const [name, path] of pages) {
    for (const w of widths) {
      await page.setViewport({ width: w, height: 900 });
      const res = await page.goto(B + path, { waitUntil: 'networkidle2' });
      const status = res ? res.status() : 0;
      if (status !== 200) {
        const roleRedirect = status === 302 && (name === 'm-agent' || name === 'm-client');
        if (!roleRedirect) { console.log(`FAIL ${lang} ${name} ${w}: HTTP ${status}`); failures++; continue; }
      }
      const m = await page.evaluate(() => ({
        de: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        vw: window.innerWidth,
        dir: getComputedStyle(document.body).direction,
        arabic: (document.body.innerText.match(/[\u0600-\u06FF]+/g) || []).length,
      }));
      const overflow = Math.max(0, m.de - m.vw);
      const wantDir = lang === 'ar' ? 'rtl' : 'ltr';
      const bad = overflow > 0 || m.dir !== wantDir || (lang === 'en' && m.arabic > 1);
      if (bad) { console.log(`FAIL ${lang} ${name} ${w}: overflow=${overflow} dir=${m.dir} arabic=${m.arabic}`); failures++; }
      else console.log(`ok   ${lang} ${name} ${w}: de=${m.de} body=${m.body} vw=${m.vw} dir=${m.dir} arabic=${m.arabic}`);
    }
  }
  await page.close();
}
await browser.close();
console.log(failures ? `\nFAILURES: ${failures}` : '\nALL GREEN');
process.exit(failures ? 1 : 0);
