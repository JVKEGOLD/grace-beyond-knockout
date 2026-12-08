// Phone-size scroll recording (390x844) with a visible tap dot. usage: node qa/record.cjs <base> <outdir>
const pw = require('/Users/jakegold/goldware-sections/node_modules/playwright');
const fs = require('fs');
const { execSync } = require('child_process');
const base = process.argv[2];
const out = process.argv[3] || 'qa/rec';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=metal'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, recordVideo: { dir: out, size: { width: 780, height: 1688 } } });
  const p = await ctx.newPage();
  await p.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const dot = document.createElement('div');
      dot.style.cssText = 'position:fixed;z-index:9999;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(246,238,195,.55);border:2px solid rgba(18,11,29,.5);pointer-events:none;opacity:0;transition:opacity .2s,transform .2s;left:-50px;top:-50px';
      document.body.appendChild(dot);
      window.__tap = (x, y) => { dot.style.left = x + 'px'; dot.style.top = y + 'px'; dot.style.opacity = 1; dot.style.transform = 'scale(.8)'; setTimeout(() => { dot.style.opacity = 0; dot.style.transform = 'none'; }, 450); };
    });
  });
  const tap = async (loc) => {
    const bb = await loc.boundingBox();
    const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2;
    await p.evaluate(([x, y]) => window.__tap(x, y), [x, y]);
    await p.waitForTimeout(250);
    await loc.tap();
  };
  const glide = async (to, ms) => {
    const from = await p.evaluate(() => scrollY), steps = Math.round(ms / 16);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      await p.evaluate((y) => scrollTo(0, y), from + (to - from) * e);
      await p.waitForTimeout(16);
    }
  };
  await p.goto(base, { waitUntil: 'networkidle' });
  await p.waitForTimeout(4200); // the light path opens
  const lake = await p.evaluate(() => document.querySelector('[data-lake]').offsetHeight);
  await glide(lake * 0.55, 3200); // into the line, night to first light
  await p.waitForTimeout(2200);
  const q = await p.evaluate(() => document.querySelector('#question').offsetTop);
  await glide(q, 2600);
  await p.waitForTimeout(1600);
  await glide(q + 420, 1400);
  await p.waitForTimeout(600);
  await tap(p.locator('.words-pick label').nth(1));
  await p.waitForTimeout(1500);
  await tap(p.locator('[data-reach]'));
  await p.waitForTimeout(2200);
  await tap(p.locator('[data-close]').first());
  await p.waitForTimeout(800);
  const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const now = await p.evaluate(() => scrollY);
  await glide(now + (H - now) * 0.5, 5000);
  await p.waitForTimeout(800);
  await glide(H, 4200);
  await p.waitForTimeout(1500);
  const v = p.video();
  await ctx.close();
  const src = await v.path();
  const dst = `${out}/grace-beyond-knockout-390.mp4`;
  execSync(`ffmpeg -y -loglevel error -i "${src}" -c:v libx264 -pix_fmt yuv420p -crf 22 -movflags +faststart -vf "scale=780:-2" "${dst}"`);
  fs.unlinkSync(src);
  console.log(dst);
  await b.close();
})();
