// QA captures for the Grace Beyond knockout preview.
// usage: node qa/shots.cjs <base> <outdir>
// 390 WebKit (iPhone 14 Pro) + 320/375 WebKit overflow checks + 1440 Chromium.
// Records: overflow, h1 count, page errors, any non-asset network request, min font size, storage.
const pw = require('/Users/jakegold/goldware-sections/node_modules/playwright');
const fs = require('fs');
const base = process.argv[2] || 'http://127.0.0.1:5420/';
const out = process.argv[3] || 'qa/r1';
fs.mkdirSync(out, { recursive: true });
const report = [];
async function run(engine, w, h, tag, opts = {}) {
  const b = await pw[engine].launch(engine === 'chromium' ? { args: ['--use-gl=angle', '--use-angle=metal'] } : {});
  const dev = w < 600 ? { ...pw.devices['iPhone 14 Pro'], viewport: { width: w, height: h } } : { viewport: { width: w, height: h }, deviceScaleFactor: 1 };
  const ctx = await b.newContext({ ...dev, reducedMotion: opts.rm ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  const errs = [], reqs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  p.on('request', (r) => { const u = r.url(); if (!u.startsWith(base) && !u.startsWith('data:')) reqs.push(u); });
  await p.goto(base, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2600);
  const info = await p.evaluate(() => {
    const sw = document.documentElement.scrollWidth, iw = innerWidth;
    let min = 99, minEl = '';
    document.querySelectorAll('body *').forEach((el) => {
      if (!el.childNodes.length) return;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!hasText) return;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return;
      if (el.closest('dialog:not([open]),[hidden],.sr,.skip')) return;
      const f = parseFloat(cs.fontSize); if (f < min) { min = f; minEl = el.className || el.tagName; }
    });
    const cta = document.querySelector('[data-hero-first]').getBoundingClientRect();
    const crisis = document.querySelector('.crisis-line').getBoundingClientRect();
    const mk = [...document.querySelectorAll('.mark, .mark *')].map((e) => e.getBoundingClientRect()).reduce((a, r) => (r.right > a.right ? r : a)), ac = document.querySelector('.top-actions').getBoundingClientRect();
    return { grace: (document.title + document.body.innerText + document.documentElement.outerHTML).toLowerCase().split('grace').length - 1, hdrGap: Math.round(ac.left - mk.right), overflow: sw > iw, sw, iw, h1: document.querySelectorAll('h1').length, minFont: min, minEl, ctaBottom: Math.round(cta.bottom), crisisBottom: Math.round(crisis.bottom), vh: innerHeight, storage: sessionStorage.length + localStorage.length, cookies: document.cookie };
  });
  await p.screenshot({ path: `${out}/${tag}-top.png` });
  if (!opts.noScroll) {
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    let i = 0;
    for (let y = 0; y < H; y += Math.round(h * 0.9)) {
      await p.evaluate((y) => scrollTo(0, y), y);
      await p.waitForTimeout(700);
      await p.screenshot({ path: `${out}/${tag}-s${String(i++).padStart(2, '0')}.png` });
    }
  }
  report.push({ tag, ...info, errs, reqs });
  console.log(tag, JSON.stringify({ ...info, errs, reqs }));
  await b.close();
}
(async () => {
  await run('webkit', 390, 844, 'w390');
  await run('webkit', 375, 667, 'w375', { noScroll: true });
  await run('webkit', 320, 568, 'w320', { noScroll: true });
  await run('chromium', 1440, 900, 'c1440');
  await run('webkit', 390, 844, 'w390-rm', { rm: true, noScroll: true });
  fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
})();
