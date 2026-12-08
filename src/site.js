/* Life Choices, one knockout homepage (design preview).
   No network requests, no cookies, nothing typed is stored or sent. The only thing kept is the
   Quiet mode on/off flag (sessionStorage), so the setting survives a reload in this tab. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, body = d.body;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EXIT = 'https://www.weather.gov/';
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || d).querySelectorAll(s)); };

  /* ---------- wipe everything typed or chosen ---------- */
  var form = $('[data-form]');
  var chosen = '';
  function wipe() {
    if (form) { try { form.reset(); } catch (_) {} }
    $$('input[name=begin]').forEach(function (i) { i.checked = false; });
    chosen = ''; setQuote();
  }

  /* ---------- Leave now: blank at once, wipe, replace this history entry ---------- */
  var veil = $('#veil');
  function leave(e) {
    if (e) e.preventDefault();
    if (veil) veil.classList.add('on');
    d.title = 'Weather';
    wipe();
    try { sessionStorage.clear(); } catch (_) {}
    location.replace(EXIT);
  }
  $$('[data-leave]').forEach(function (a) { a.addEventListener('click', leave, true); });
  var presses = [];
  function dots(n) { $$('.leave .dots i').forEach(function (i, k) { i.classList.toggle('on', k < n); }); }
  d.addEventListener('keyup', function (e) {
    if (e.key !== 'Shift') return;
    var t = Date.now();
    presses = presses.filter(function (x) { return t - x < 5000; });
    presses.push(t); dots(presses.length);
    if (presses.length >= 3) { leave(); return; }
    setTimeout(function () { var n = Date.now(); presses = presses.filter(function (x) { return n - x < 5000; }); dots(presses.length); }, 5100);
  });
  addEventListener('pagehide', wipe);
  addEventListener('pageshow', function (e) { if (e.persisted) { wipe(); if (veil) veil.classList.remove('on'); } });

  /* ---------- Quiet mode ---------- */
  var realTitle = d.title, icon = $('link[rel=icon]'), realIcon = icon ? icon.href : '';
  var CLOUD = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M9 24h15a5 5 0 0 0 0-10 7 7 0 0 0-13.4-1.5A5.5 5.5 0 0 0 9 24z' fill='%2390A4B8'/%3E%3C/svg%3E";
  var note = $('.quiet-note'), noteT = 0;
  function setQuiet(on, announce) {
    body.classList.toggle('is-quiet', on);
    root.classList.remove('quiet-boot');
    $$('[data-quiet]').forEach(function (b) { b.setAttribute('aria-pressed', String(on)); });
    d.title = on ? 'Weather forecast' : realTitle;
    if (icon) icon.href = on ? CLOUD : realIcon;
    try { on ? sessionStorage.setItem('gbq', '1') : sessionStorage.removeItem('gbq'); } catch (_) {}
    if (note && announce) {
      note.hidden = !on; clearTimeout(noteT);
      if (on) noteT = setTimeout(function () { note.hidden = true; }, 7000);
    }
    if (!on) body.classList.remove('away');
    kickAll();
  }
  $$('[data-quiet]').forEach(function (b) { b.addEventListener('click', function () { setQuiet(!body.classList.contains('is-quiet'), true); }); });
  addEventListener('blur', function () { if (body.classList.contains('is-quiet')) body.classList.add('away'); });
  addEventListener('focus', function () { body.classList.remove('away'); });
  d.addEventListener('visibilitychange', function () { if (d.hidden && body.classList.contains('is-quiet')) body.classList.add('away'); });

  /* ---------- the hero fills exactly the first screen under the preview bar ---------- */
  var bar = $('.preview-bar');
  function barH() { if (bar) root.style.setProperty('--bar', bar.offsetHeight + 'px'); }
  barH(); addEventListener('resize', barH);

  /* ---------- Header turns solid after the first screen ---------- */
  var top = $('[data-top]');
  function hdr() { if (top) top.classList.toggle('solid', scrollY > innerHeight * 0.5); }

  /* ---------- Honest hours (Sandpoint is on Pacific time) ---------- */
  var q = new URLSearchParams(location.search), nightQ = q.get('night');
  var pt = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  var h = pt.getHours(), wd = pt.getDay();
  var after = nightQ === '1' || (nightQ !== '0' && (h < 9 || h >= 17 || wd === 0 || wd === 6));
  $$('[data-hours]').forEach(function (p) {
    p.innerHTML = after
      ? '<b>It’s after hours in Sandpoint.</b> No one is reading messages right now. If you need to talk tonight, call or text <a href="tel:988">988</a>.'
      : '<b>We aim to reply within one business day.</b> Office hours are still being set.';
  });

  /* ---------- Reveal on scroll ---------- */
  ['.q-copy', '.words', '.feel-words', '.feel-copy', '.who .h2', '.rows li', '.next-head', '.steps li', '.faith-line', '.verse', '.faq-grid > div:first-child', '.faq-list details'].forEach(function (s) {
    $$(s).forEach(function (el, i) { el.classList.add('rv'); el.style.transitionDelay = Math.min(i, 4) * 90 + 'ms'; });
  });
  var rv = $$('.rv'), story = $('.story');
  if ('IntersectionObserver' in window && !RM) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight * 0.92) el.classList.add('in'); else io.observe(el); });
    if (story) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { story.classList.add('in'); o.disconnect(); } }, { threshold: 0.3 }).observe(story);
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
    if (story) story.classList.add('in');
  }

  /* ---------- Find your first words (choices stay in memory only) ---------- */
  var LINES = {
    'I’m not sure what to say.': '“I’m not sure what to say. I’d like to talk.”',
    'It was years ago.': '“It was years ago, and I’d like to talk with someone.”',
    'It was recent.': '“It was recent, and I’d like to talk with someone.”',
    'I’m here for someone I love.': '“I’m here for someone I love. Can we talk?”'
  };
  var DEFAULT = '“I’d like to talk with someone.”';
  var quote = $('[data-quote]'), panel = $('#first-words'), qT = 0;
  function sentence() { return LINES[chosen] || DEFAULT; }
  function setQuote() {
    if (!quote) return;
    var next = sentence();
    if (quote.textContent === next) return;
    if (RM) { quote.textContent = next; return; }
    quote.classList.add('swap'); clearTimeout(qT);
    qT = setTimeout(function () { quote.textContent = next; quote.classList.remove('swap'); }, 220);
  }
  $$('input[name=begin]').forEach(function (r) { r.addEventListener('change', function () { chosen = r.value; setQuote(); }); });
  function goFirst(e) {
    if (e) e.preventDefault();
    if (!panel) return;
    panel.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
    var f = $('input[name=begin]:checked') || $('input[name=begin]');
    setTimeout(function () { if (f) f.focus({ preventScroll: true }); }, RM ? 0 : 650);
    if (!RM) { panel.classList.remove('flash'); void panel.offsetWidth; panel.classList.add('flash'); }
  }
  $$('[data-first]').forEach(function (b) { b.addEventListener('click', goFirst); });

  /* ---------- The private reach-out sheet (preview: never sends) ---------- */
  var sheet = $('#reach'), opener = null;
  var sBody = $('[data-body]'), sDone = $('[data-done]'), sErr = $('[data-err]');
  var sWords = $('[data-sheet-words]'), sQuote = $('[data-sheet-quote]');
  function openSheet(e) {
    if (!sheet) return;
    opener = e && e.currentTarget;
    sBody.hidden = false; sDone.hidden = true; sErr.hidden = true;
    sWords.hidden = false; sQuote.textContent = sentence().replace(/[“”]/g, '');
    root.style.overflow = 'hidden';
    if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', '');
    updWay();
    setTimeout(function () { var n = form.fname; if (n) n.focus(); }, 60);
    syncDock();
  }
  function closeSheet() {
    if (!sheet) return;
    if (sheet.close) sheet.close(); else sheet.removeAttribute('open');
  }
  if (sheet) {
    sheet.addEventListener('close', function () {
      form.reset(); root.style.overflow = '';
      if (opener && opener.focus) opener.focus({ preventScroll: true });
      syncDock();
    });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    $$('[data-close]', sheet).forEach(function (b) { b.addEventListener('click', closeSheet); });
    $$('[data-close-to]', sheet).forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault(); closeSheet();
        var t = $(a.getAttribute('href')); if (t) t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
      });
    });
  }
  $$('[data-reach]').forEach(function (b) { b.addEventListener('click', openSheet); });

  var reach = form && form.reach, reachLab = $('[data-reach-label]'), vm = $('[data-vm]');
  function way() { var c = form && form.querySelector('input[name=way]:checked'); return c ? c.value : 'Text'; }
  function updWay() {
    if (!form) return;
    var w = way(), em = w === 'Email';
    reachLab.textContent = em ? 'Your email' : 'Your phone number';
    reach.type = em ? 'email' : 'tel';
    reach.setAttribute('inputmode', em ? 'email' : 'tel');
    vm.hidden = w !== 'Call';
  }
  if (form) {
    form.addEventListener('change', function (e) { if (e.target.name === 'way') updWay(); sErr.hidden = true; });
    form.addEventListener('reset', function () { setTimeout(updWay, 0); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = form.fname.value.trim(), r = reach.value.trim(), w = way(), msg = '';
      if (!n) msg = 'Add a first name, or any name you like.';
      else if (w === 'Email' ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r) : (r.replace(/\D/g, '').length < 7)) msg = w === 'Email' ? 'Add an email we can reply to.' : 'Add a phone number we can reach you on.';
      else if (!form.ok.checked) msg = 'Tick the box to say it’s okay to contact you.';
      if (msg) {
        sErr.textContent = msg; sErr.hidden = false;
        var bad = !n ? form.fname : (msg.indexOf('Tick') === 0 ? form.ok : reach); bad.focus();
        return;
      }
      $('[data-done-name]').textContent = ', ' + n.slice(0, 40);
      form.reset(); n = r = '';
      sBody.hidden = true; sDone.hidden = false; sDone.focus();
    });
  }

  /* ---------- Dock: the first step stays in reach on phones ---------- */
  var dock = $('[data-dock]'), seen = { hero: true, panel: false, close: false };
  function syncDock() {
    if (!dock) return;
    var on = !seen.hero && !seen.panel && !seen.close && !(sheet && sheet.open) && innerWidth < 900;
    dock.classList.toggle('on', on);
    dock.setAttribute('aria-hidden', String(!on));
    var b = $('button', dock); if (b) b.tabIndex = on ? 0 : -1;
  }
  if ('IntersectionObserver' in window) {
    var watch = [['hero', '[data-hero-first]'], ['panel', '#first-words'], ['close', '.close .btn-first']];
    watch.forEach(function (w) {
      var el = $(w[1]); if (!el) return;
      new IntersectionObserver(function (es) { seen[w[0]] = es[0].isIntersecting; syncDock(); }).observe(el);
    });
  }
  addEventListener('resize', syncDock);

  /* ---------- The scene: a light across the water, night to first light ---------- */
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a === undefined ? 1 : a).toFixed(3) + ')'; }
  function ss(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  var LEMON = [246, 238, 195], ORANGE = [226, 121, 58], LAV = [225, 220, 235];
  // night -> first light palettes
  var P = {
    skyTop: [hex('#0b0713'), hex('#2a1f48')], skyMid: [hex('#1c1330'), hex('#6b4566')], horizon: [hex('#32223f'), hex('#c98670')],
    ridgeFar: [hex('#2a1d3b'), hex('#5a3d68')], ridgeNear: [hex('#130c1c'), hex('#2c1c3a')],
    waterTop: [hex('#1e1430'), hex('#6c4766')], waterBot: [hex('#120b1d'), hex('#1d1430')]
  };
  var scenes = [];
  function kickAll() { scenes.forEach(function (s) { s.kick(); }); }

  function Scene(cv, opts) {
    var near = !!opts.near, cx = cv.getContext('2d'), gl = d.createElement('canvas'), gx = gl.getContext('2d');
    var canF = 'filter' in cx;
    var W = 0, H = 0, dpr = 1, phone = false, hz = 0, lx = 0, ly = 0, vx = 0, tvx = 0, home = 0, ridge = [], ripples = [], dashes = [], stars = [];
    var start = performance.now(), visible = false, moved = false, raf = 0, lastDraw = 0, dawn = 0, lastDawn = -1, shield = null;
    function layout() {
      phone = innerWidth < 820;
      dpr = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
      W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.width = cv.width; gl.height = cv.height;
      hz = H * (near ? (phone ? 0.42 : 0.4) : (phone ? 0.47 : 0.56));
      lx = W * (near ? 0.5 : (phone ? 0.74 : 0.7));
      ly = hz - 2;
      home = W * (near ? 0.5 : (phone ? 0.56 : 0.74)); if (!moved) { tvx = home; vx = home; }
      var r2 = rnd(near ? 91 : 17); ridge = [[], []];
      var amps = [H * (near ? 0.1 : 0.16), H * (near ? 0.05 : 0.08)];
      for (var L = 0; L < 2; L++) {
        var ph = [r2() * 6, r2() * 6, r2() * 6, r2() * 6], f = L ? 1.6 : 1;
        for (var x = 0; x <= W + 6; x += 6) {
          var u = x / Math.max(W, 700) * (phone ? 1.6 : 1);
          var y = Math.sin(u * 2.3 * f + ph[0]) * 0.42 + Math.sin(u * 5.9 * f + ph[1]) * 0.26 + Math.abs(Math.sin(u * 13.7 * f + ph[2])) * 0.16 + Math.sin(u * 31 + ph[3]) * 0.04;
          y = Math.max(0, (y + 0.7) / 1.6); ridge[L].push([x, hz - amps[L] * (0.18 + 0.82 * y)]);
        }
      }
      var r3 = rnd(5); ripples = [];
      for (var i = 0; i < 46; i++) { var s = Math.pow(r3(), 1.4); ripples.push({ s: s, x: r3(), w: 0.08 + r3() * 0.3, p: r3() * 6.28 }); }
      var r4 = rnd(near ? 303 : 808); dashes = [];
      var rows = near ? 64 : 72;
      for (var k = 0; k < rows; k++) {
        var s2 = Math.pow((k + 1) / rows, 1.7), n = 1 + Math.floor(r4() * (1 + s2 * 3));
        for (var j = 0; j < n; j++) dashes.push({ s: s2, u: r4() * 2 - 1, p: r4() * 6.28, sp: 0.5 + r4() * 1.3, l: 0.6 + r4() * 0.8 });
      }
      var r5 = rnd(near ? 12 : 99); stars = [];
      var ns = near ? 40 : (phone ? 46 : 90);
      for (var m = 0; m < ns; m++) stars.push({ x: r5(), y: Math.pow(r5(), 1.6) * 0.92, r: 0.4 + r5() * 0.9, p: r5() * 6.28 });
      shield = null;
      if (opts.shield && !phone) {
        var tc = $(opts.shield);
        if (tc) { var cr = cv.getBoundingClientRect(), tr = tc.getBoundingClientRect(); shield = { x0: tr.left - cr.left - 24, x1: tr.right - cr.left + 30 }; }
      }
      lastDraw = 0; draw(performance.now());
    }
    function draw(now) {
      if (!W || !H) return;
      var t = RM ? 40 : (now - start) / 1000;
      var fade = RM ? 1 : Math.min(1, Math.max(0, (t - 0.2) / 1.4));
      var reveal = RM ? 1 : 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - 0.9) / 1.6)), 3);
      if (!RM && !moved && t > 1.4 && t < 5.2) tvx = home + Math.sin((t - 1.4) / 3.8 * Math.PI * 2) * W * (phone ? 0.24 : 0.16);
      vx += (tvx - vx) * (RM ? 1 : 0.07);
      var k = dawn, c = cx;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var g = c.createLinearGradient(0, 0, 0, hz);
      g.addColorStop(0, rgba(mix(P.skyTop[0], P.skyTop[1], k)));
      g.addColorStop(0.62, rgba(mix(P.skyMid[0], P.skyMid[1], k)));
      g.addColorStop(1, rgba(mix(P.horizon[0], P.horizon[1], k)));
      c.fillStyle = g; c.fillRect(0, 0, W, hz + 1);
      // stars, gone by first light
      var sa = (1 - ss(0.05, 0.6, k)) * fade;
      if (sa > 0.01) for (var si = 0; si < stars.length; si++) {
        var st = stars[si], tw = RM ? 0.7 : 0.55 + 0.45 * Math.sin(t * 0.7 + st.p);
        c.fillStyle = rgba(LAV, 0.5 * tw * sa); c.beginPath(); c.arc(st.x * W, st.y * hz * 0.9, st.r, 0, 6.2832); c.fill();
      }
      // dawn glow along the horizon (first light, not a sunrise)
      if (k > 0.01) {
        var dg = c.createRadialGradient(W * 0.35, hz, 0, W * 0.35, hz, Math.max(W, H) * 0.9);
        dg.addColorStop(0, rgba([240, 170, 130], 0.32 * k)); dg.addColorStop(1, rgba([240, 170, 130], 0));
        c.fillStyle = dg; c.fillRect(0, 0, W, hz);
      }
      var glowR = (near ? (phone ? 260 : 520) : (phone ? 150 : 260));
      var hg = c.createRadialGradient(lx, ly, 0, lx, ly, glowR);
      hg.addColorStop(0, rgba(ORANGE, (near ? 0.36 : 0.3) * fade * (1 - k * 0.4))); hg.addColorStop(1, rgba(ORANGE, 0));
      c.fillStyle = hg; c.fillRect(0, 0, W, hz);
      for (var L2 = 0; L2 < 2; L2++) {
        c.beginPath(); c.moveTo(0, hz);
        for (var i = 0; i < ridge[L2].length; i++) c.lineTo(ridge[L2][i][0], ridge[L2][i][1]);
        c.lineTo(W, hz); c.closePath();
        c.fillStyle = rgba(mix(L2 ? P.ridgeNear[0] : P.ridgeFar[0], L2 ? P.ridgeNear[1] : P.ridgeFar[1], k)); c.fill();
        if (L2 === 0) {
          var rg = c.createRadialGradient(lx, ly, 0, lx, ly, glowR * 1.1);
          rg.addColorStop(0, rgba(ORANGE, 0.2 * fade)); rg.addColorStop(1, rgba(ORANGE, 0));
          c.fillStyle = rg; c.fill();
        }
      }
      // tree fringe on the shore
      c.fillStyle = rgba(mix(hex('#0f0917'), hex('#24172f'), k));
      var rt = rnd(near ? 61 : 29);
      for (var x = 0; x < W; x += 3 + rt() * 6) {
        var grove = 0.5 + 0.5 * Math.sin(x * 0.011 + (near ? 2 : 0.7)) * Math.sin(x * 0.0047 + 1.3);
        if (grove < 0.18 && rt() < 0.7) continue;
        var th = (near ? 7 : 5) + (near ? 18 : 13) * grove * (0.45 + 0.55 * Math.pow(rt(), 1.4));
        if (Math.abs(x - lx) < 22) th *= 0.35;
        c.beginPath(); c.moveTo(x - th * 0.17, hz + 1); c.lineTo(x, hz - th); c.lineTo(x + th * 0.17, hz + 1); c.fill();
      }
      var wg = c.createLinearGradient(0, hz, 0, H);
      wg.addColorStop(0, rgba(mix(P.waterTop[0], P.waterTop[1], k))); wg.addColorStop(1, rgba(mix(P.waterBot[0], P.waterBot[1], k)));
      c.fillStyle = wg; c.fillRect(0, hz, W, H - hz);
      // the sky's colour on the water at first light
      if (k > 0.01) {
        var wr = c.createRadialGradient(W * 0.35, hz, 0, W * 0.35, hz, W * 0.7);
        wr.addColorStop(0, rgba([230, 160, 125], 0.22 * k)); wr.addColorStop(1, rgba([230, 160, 125], 0));
        c.fillStyle = wr; c.fillRect(0, hz, W, H - hz);
      }
      c.save(); c.globalAlpha = 0.35; c.beginPath(); c.moveTo(0, hz);
      for (var mm = 0; mm < ridge[1].length; mm++) c.lineTo(ridge[1][mm][0], hz + (hz - ridge[1][mm][1]) * 0.6);
      c.lineTo(W, hz); c.closePath(); c.fillStyle = rgba(mix(P.ridgeNear[0], P.ridgeNear[1], k)); c.fill(); c.restore();
      c.lineCap = 'round';
      for (var rr = 0; rr < ripples.length; rr++) {
        var rp = ripples[rr], yy0 = hz + (H - hz) * rp.s, dx = RM ? 0 : Math.sin(t * 0.15 + rp.p) * 18;
        c.strokeStyle = rgba(LAV, 0.035 + rp.s * 0.04 + k * 0.03); c.lineWidth = 0.6 + rp.s * 1.2;
        c.beginPath(); c.moveTo(rp.x * W + dx, yy0); c.lineTo(rp.x * W + dx + rp.w * W * (0.3 + rp.s), yy0); c.stroke();
      }
      // the path of light, straight from the far shore to whoever is looking
      var spread = near ? (phone ? 220 : 420) : (phone ? 130 : 260);
      gx.setTransform(1, 0, 0, 1, 0, 0); gx.clearRect(0, 0, gl.width, gl.height); gx.setTransform(dpr, 0, 0, dpr, 0, 0); gx.lineCap = 'round';
      for (var n = 0; n < dashes.length; n++) {
        var ds = dashes[n]; if (ds.s > reveal) continue;
        var yy = hz + 2 + (H - hz - 2) * ds.s, cxp = lx + (vx - lx) * ds.s;
        var w = 3 + ds.s * spread, drift = RM ? 0 : Math.sin(t * 0.35 + ds.p) * w * 0.07;
        var px = cxp + ds.u * w * 0.5 * (0.55 + 0.45 * Math.abs(ds.u)) + drift;
        var tw2 = RM ? 0.8 : 0.5 + 0.5 * Math.sin(t * ds.sp + ds.p);
        var a = (0.95 - ds.s * 0.45) * (0.3 + 0.7 * tw2) * fade * (1 - Math.abs(ds.u) * 0.55);
        if (shield && px > shield.x0 && px < shield.x1 && yy > H * 0.62) a *= 0.2;
        var len = (2 + ds.s * (near ? 44 : 30)) * ds.l;
        var col = mix(LEMON, ORANGE, Math.min(1, ds.s * 1.25)), lw = Math.max(0.9, ds.s * (near ? 3 : 2.6) * (0.55 + ds.l * 0.6));
        gx.strokeStyle = rgba(col, a * 0.22); gx.lineWidth = lw * 3.2;
        gx.beginPath(); gx.moveTo(px - len * 0.6, yy); gx.lineTo(px + len * 0.6, yy); gx.stroke();
        gx.strokeStyle = rgba(col, a); gx.lineWidth = lw;
        gx.beginPath(); gx.moveTo(px - len / 2, yy); gx.lineTo(px + len / 2, yy); gx.stroke();
      }
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      if (canF) {
        c.globalAlpha = 0.85; c.filter = 'blur(' + Math.round(6 * dpr) + 'px)'; c.globalCompositeOperation = 'lighter'; c.drawImage(gl, 0, 0);
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'blur(' + (0.7 * dpr).toFixed(1) + 'px)'; c.drawImage(gl, 0, 0); c.filter = 'none';
      } else c.drawImage(gl, 0, 0);
      c.restore();
      // the lake scene keeps its water to the bottom edge (it meets the morning section cleanly); the closing glow fades out
      if (near) { var bf = c.createLinearGradient(0, H * 0.8, 0, H); bf.addColorStop(0, 'rgba(18,11,29,0)'); bf.addColorStop(1, 'rgba(18,11,29,1)');
      c.fillStyle = bf; c.fillRect(0, H * 0.8, W, H * 0.2 + 1); }
      if (near) { var tf = c.createLinearGradient(0, 0, 0, H * 0.18); tf.addColorStop(0, 'rgba(18,11,29,1)'); tf.addColorStop(1, 'rgba(18,11,29,0)'); c.fillStyle = tf; c.fillRect(0, 0, W, H * 0.18); }
      var pool = c.createRadialGradient(vx, H, 0, vx, H, spread * 0.9);
      pool.addColorStop(0, rgba(ORANGE, 0.14 * reveal * fade)); pool.addColorStop(1, rgba(ORANGE, 0));
      c.fillStyle = pool; c.fillRect(vx - spread, H - spread, spread * 2, spread);
      var core = (near ? (phone ? 5 : 7) : (phone ? 3 : 3.6));
      var lg = c.createRadialGradient(lx, ly, 0, lx, ly, core * 9);
      lg.addColorStop(0, rgba(LEMON, fade)); lg.addColorStop(0.12, rgba(LEMON, 0.95 * fade));
      lg.addColorStop(0.35, rgba(ORANGE, 0.45 * fade)); lg.addColorStop(1, rgba(ORANGE, 0));
      c.fillStyle = lg; c.beginPath(); c.arc(lx, ly, core * 9, 0, 6.2832); c.fill();
      c.fillStyle = rgba(LEMON, fade); c.beginPath(); c.arc(lx, ly, core, 0, 6.2832); c.fill();
      c.strokeStyle = rgba(LEMON, 0.5 * fade); c.lineWidth = 1;
      c.beginPath(); c.moveTo(lx - core * 4, hz + 1); c.lineTo(lx + core * 4, hz + 1); c.stroke();
      lastDraw = now; lastDawn = dawn;
    }
    function loop(now) {
      raf = 0;
      if (!visible || d.hidden || body.classList.contains('is-quiet')) return;
      if (opts.dawn) dawn = RM ? 0 : opts.dawn();
      var settling = Math.abs(tvx - vx) > 0.5 || (!moved && (now - start) < 5600) || Math.abs(dawn - lastDawn) > 0.002;
      if (now - lastDraw > (phone ? 40 : 30) || Math.abs(dawn - lastDawn) > 0.01) draw(now);
      if (!RM || settling) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf && visible && !d.hidden && !body.classList.contains('is-quiet')) raf = requestAnimationFrame(loop); }
    function aim(clientX) {
      var r = cv.getBoundingClientRect(), px = clientX - r.left;
      tvx = lx + (px - lx) * 1.35;
      if (shield) { var lim = shield.x1 + 40; if (tvx < lim) tvx = lim - (lim - tvx) * 0.1; }
      moved = true; kick();
    }
    var host = opts.host;
    host.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') aim(e.clientX); });
    host.addEventListener('pointerdown', function (e) { if (!e.target.closest('a,button,input,label,summary')) aim(e.clientX); });
    host.addEventListener('touchmove', function (e) { if (e.touches[0]) aim(e.touches[0].clientX); }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); }, { threshold: 0 }).observe(host);
    else visible = true;
    d.addEventListener('visibilitychange', kick);
    var rtm = 0; addEventListener('resize', function () { clearTimeout(rtm); rtm = setTimeout(function () { layout(); kick(); }, 120); });
    layout(); kick();
    cv.classList.add('on');
    return { kick: kick, aim: aim, state: function () { return { lx: lx, vx: vx, dawn: dawn, W: W, H: H }; } };
  }

  function startScenes() {
    var lake = $('[data-lake]'), cv = $('[data-canvas]');
    if (lake && cv && cv.getContext) {
      try {
        scenes.push(Scene(cv, {
          host: lake, shield: '.hero-low',
          dawn: function () {
            var r = lake.getBoundingClientRect(), span = r.height - innerHeight;
            return span > 0 ? ss(0.12, 0.9, -r.top / span) * 0.78 : 0;
          }
        }));
      } catch (_) { /* the scene is decorative; the flat fallback stays */ }
    }
    var closeSec = $('.close'), glow = $('.close-glow');
    if (closeSec && glow && !RM) {
      try {
        var c2 = d.createElement('canvas'); glow.appendChild(c2);
        scenes.push(Scene(c2, { host: closeSec, near: true }));
      } catch (_) {}
    }
    window.__gb = { scenes: scenes };
  }

  addEventListener('scroll', function () { hdr(); kickAll(); }, { passive: true });
  hdr();
  try { if (sessionStorage.getItem('gbq')) setQuiet(true, false); } catch (_) {}
  // paint the words first; the scene starts once the page is idle
  var go = function () { startScenes(); };
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 600 }); else setTimeout(go, 200);
})();
