// The lake -> morning transition: frames at fixed scroll offsets + a scroll recording per width.
// usage: node qa/transition.cjs <base> <outdir> [norec]
const pw = require('/Users/jakegold/goldware-sections/node_modules/playwright');
const fs = require('fs');
const { execSync } = require('child_process');
const base = process.argv[2], out = process.argv[3], rec = process.argv[4] !== 'norec';
fs.mkdirSync(out, { recursive: true });
const sizes = [['c1440', 'chromium', 1440, 900], ['c1280', 'chromium', 1280, 800], ['w390', 'webkit', 390, 844]];
(async () => {
  for (const [tag, eng, w, h] of sizes) {
    const b = await pw[eng].launch(eng === 'chromium' ? { args: ['--use-gl=angle', '--use-angle=metal'] } : {});
    const mob = w < 600;
    const opt = { viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, isMobile: mob, hasTouch: mob };
    if (rec && eng === 'chromium' || rec && mob) opt.recordVideo = { dir: out, size: { width: w * (mob ? 2 : 1) / (mob ? 2 : 1), height: h } };
    const ctx = await b.newContext(opt);
    const p = await ctx.newPage();
    await p.goto(base, { waitUntil: 'networkidle' });
    await p.waitForTimeout(3500);
    const edge = await p.evaluate(() => document.querySelector('#question').offsetTop);
    // edge sits at 85%, 60%, 35% of the viewport height
    const stripe = [];
    for (const f of [0.85, 0.6, 0.35]) {
      await p.evaluate((y) => scrollTo(0, y), Math.round(edge - h * f));
      await p.waitForTimeout(900);
      const file = `${out}/${tag}-edge${Math.round(f * 100)}.png`;
      await p.screenshot({ path: file });
      stripe.push(file);
    }
    console.log(tag, 'edge', edge);
    if (rec) {
      await p.evaluate((y) => scrollTo(0, y), Math.round(edge - h * 2.2));
      await p.waitForTimeout(800);
      const from = edge - h * 2.2, to = edge + h * 0.3, steps = 360;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        await p.evaluate((y) => scrollTo(0, y), from + (to - from) * e);
        await p.waitForTimeout(16);
      }
      await p.waitForTimeout(600);
      for (let i = 0; i <= 120; i++) { await p.evaluate((y) => scrollTo(0, y), to - (to - from) * 0.5 * i / 120); await p.waitForTimeout(16); }
      await p.waitForTimeout(500);
    }
    const v = rec ? p.video() : null;
    await ctx.close();
    if (v) {
      const src = await v.path();
      execSync(`ffmpeg -y -loglevel error -i "${src}" -c:v libx264 -pix_fmt yuv420p -crf 22 -movflags +faststart "${out}/transition-${tag}.mp4"`);
      fs.unlinkSync(src);
    }
    await b.close();
  }
})();
