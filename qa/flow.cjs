// Interaction checks: first words -> private reach-out (never sends), safety layer, dock.
// usage: node qa/flow.cjs <base> <outdir>
const pw = require('/Users/jakegold/goldware-sections/node_modules/playwright');
const fs = require('fs');
const base = process.argv[2] || 'http://127.0.0.1:5420/';
const out = process.argv[3] || 'qa/flow';
fs.mkdirSync(out, { recursive: true });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await pw.webkit.launch();
  const ctx = await b.newContext({ ...pw.devices['iPhone 14 Pro'], viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const outside = [];
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith(base)) return r.continue();
    outside.push(u);
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<title>Weather</title>stub' });
  });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(base, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1200);

  // dock hidden on the hero, shown mid page
  ok(!(await p.locator('[data-dock]').evaluate((d) => d.classList.contains('on'))), 'dock hidden while the hero button is on screen');
  await p.evaluate(() => scrollTo(0, document.querySelector('.who').offsetTop));
  await p.waitForTimeout(900);
  ok(await p.locator('[data-dock]').evaluate((d) => d.classList.contains('on')), 'dock shows mid page');
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(600);

  // hero button -> first words panel
  await p.locator('[data-hero-first]').tap();
  await p.waitForTimeout(1400);
  const panelTop = await p.locator('#first-words').evaluate((e) => Math.round(e.getBoundingClientRect().top));
  ok(panelTop >= 0 && panelTop < 200, `first words panel scrolled into view (top ${panelTop})`);
  const focused = await p.evaluate(() => document.activeElement && document.activeElement.name);
  ok(focused === 'begin', 'focus moved to the first choice');
  await p.locator('.words-pick label').nth(1).tap();
  await p.waitForTimeout(500);
  const quote = await p.locator('[data-quote]').textContent();
  ok(quote.includes('years ago'), 'choice updates the sentence: ' + quote);
  await p.screenshot({ path: `${out}/1-words.png` });

  // open the reach-out
  await p.locator('[data-reach]').tap();
  await p.waitForTimeout(700);
  ok(await p.locator('#reach').evaluate((d) => d.open), 'reach-out sheet opens');
  ok((await p.locator('[data-sheet-quote]').textContent()).includes('years ago'), 'sheet carries the chosen words (memory only)');
  await p.screenshot({ path: `${out}/2-sheet.png` });

  // validation, then a submit that sends nothing
  await p.locator('.sheet button[type=submit]').tap();
  ok(!(await p.locator('[data-err]').isHidden()), 'empty submit shows a plain error');
  await p.locator('input[name=fname]').fill('Sam');
  await p.locator('.seg label').nth(1).tap();
  ok(!(await p.locator('[data-vm]').isHidden()), 'voicemail option appears for Call');
  await p.locator('input[name=reach]').fill('208 555 0100');
  await p.locator('input[name=ok]').check();
  const before = await p.evaluate(() => sessionStorage.length + localStorage.length + document.cookie.length);
  await p.locator('.sheet button[type=submit]').tap();
  await p.waitForTimeout(400);
  ok(!(await p.locator('[data-done]').isHidden()), 'thank-you state shows');
  ok((await p.locator('[data-done-name]').textContent()) === ', Sam', 'thank-you uses the first name');
  const after = await p.evaluate(() => ({ s: sessionStorage.length + localStorage.length + document.cookie.length, f: document.querySelector('input[name=fname]').value, r: document.querySelector('input[name=reach]').value }));
  ok(after.s === before && after.f === '' && after.r === '', 'nothing stored; fields cleared after submit');
  await p.screenshot({ path: `${out}/3-done.png` });
  await p.locator('[data-done] [data-close]').tap();
  await p.waitForTimeout(400);
  ok(!(await p.locator('#reach').evaluate((d) => d.open)), 'sheet closes');

  // quiet mode
  await p.evaluate(() => scrollTo(0, 0));
  await p.locator('[data-quiet]').tap();
  await p.waitForTimeout(300);
  ok((await p.title()) === 'Weather forecast', 'quiet mode swaps the tab title');
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.lake-canvas')).display === 'none'), 'quiet mode hides the scene');
  await p.screenshot({ path: `${out}/4-quiet.png` });
  await p.reload({ waitUntil: 'networkidle' });
  ok((await p.title()) === 'Weather forecast', 'quiet mode survives a reload in this tab');
  await p.locator('[data-quiet]').tap();
  ok((await p.title()).startsWith('Life Choices'), 'quiet mode off restores the title');

  ok(outside.length === 0, 'no outside requests during browsing and submit: ' + JSON.stringify(outside));

  // leave now (Shift x3 on desktop keyboards)
  await p.keyboard.press('Shift'); await p.keyboard.press('Shift'); await p.keyboard.press('Shift');
  await p.waitForURL(/weather\.gov/, { timeout: 5000 }).catch(() => {});
  ok(p.url().includes('weather.gov'), 'Shift x3 leaves to weather.gov');
  await p.goBack().catch(() => {});
  await p.waitForTimeout(800);
  ok(!p.url().startsWith(base), 'Back does not return to the page (history entry replaced): ' + p.url());

  // tap Leave now
  const p2 = await ctx.newPage();
  await p2.goto(base, { waitUntil: 'networkidle' });
  await p2.locator('.top .leave').tap();
  await p2.waitForURL(/weather\.gov/, { timeout: 5000 }).catch(() => {});
  ok(p2.url().includes('weather.gov'), 'Leave now button leaves to weather.gov');
  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
  await b.close();
})();
