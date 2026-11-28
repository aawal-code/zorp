/* Landing effects: liquid cursor reveal + particle disintegration. */
const FX = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------- particle disintegration ---------- */
  function sample(src, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    try { x.drawImage(src, 0, 0, w, h); } catch (e) { return []; }
    let d; try { d = x.getImageData(0, 0, w, h).data; } catch (e) { return []; }
    const step = Math.max(3, Math.round(Math.sqrt(w * h / 5500))), ps = [];
    for (let y = 0; y < h; y += step) for (let xx = 0; xx < w; xx += step) {
      const i = (y * w + xx) * 4, a = d[i + 3]; if (a < 40) continue;
      const ang = -Math.PI / 4 + (Math.random() - .5) * 1.7;
      ps.push({ x: xx, y: y, c: `rgba(${d[i]},${d[i + 1]},${d[i + 2]},${(a / 255).toFixed(2)})`, vx: Math.cos(ang), vy: Math.sin(ang), sp: 90 + Math.random() * 190, dl: (xx / w) * .5 + Math.random() * .25, s: step });
    }
    return ps;
  }
  function paint(ctx, ps, t, ox, oy) {
    for (const p of ps) {
      const lt = clamp((t - p.dl) / .4); const a = 1 - lt;
      if (a <= 0) continue;
      const m = lt * p.sp, px = ox + p.x + p.vx * m + Math.sin(p.y * .09 + lt * 5) * 12 * lt, py = oy + p.y + p.vy * m - 30 * lt * lt + 70 * lt * lt;
      const sz = p.s * (1 - .55 * lt);
      ctx.fillStyle = p.c; ctx.globalAlpha = a; ctx.fillRect(px, py, sz, sz);
    }
    ctx.globalAlpha = 1;
  }
  // timed burst over an element (wake screen). Resolves when finished.
  function burst(el, ms = 1500) {
    return new Promise(done => {
      if (reduce || !el || !el.isConnected) return done();
      const r = el.getBoundingClientRect(); if (!r.width) return done();
      const ps = sample(el, Math.round(r.width), Math.round(r.height)); if (!ps.length) return done();
      const pad = 260, cv = document.createElement('canvas'); cv.width = Math.round(r.width + pad * 2); cv.height = Math.round(r.height + pad * 2);
      cv.style.cssText = `position:fixed;left:${r.left - pad}px;top:${r.top - pad}px;width:${cv.width}px;height:${cv.height}px;z-index:99999;pointer-events:none`;
      document.body.appendChild(cv); const x = cv.getContext('2d'); el.style.visibility = 'hidden';
      const t0 = performance.now();
      (function f(n) { const t = (n - t0) / ms; x.clearRect(0, 0, cv.width, cv.height); paint(x, ps, Math.min(1.25, t * 1.25), pad, pad); if (t < 1) requestAnimationFrame(f); else { cv.remove(); done(); } })(t0);
    });
  }
  // scroll-driven disintegration of the hero logo
  function mountScroll(hero, box) {
    if (reduce || !hero || !box) return () => {};
    const cv = document.createElement('canvas'); cv.className = 'disc'; cv.style.cssText = 'position:absolute;display:none;pointer-events:none'; box.appendChild(cv); const x = cv.getContext('2d');
    let ps = null, shown = false, W = 0, H = 0, pad = 0, raf = 0;
    const live = () => box.querySelector('canvas:not(.disc)') || box.querySelector('.fallback');
    const snap = () => { const l = live(); if (!l) return false; const r = box.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height); pad = Math.round(Math.max(W, H) * .5); cv.width = W + pad * 2; cv.height = H + pad * 2; cv.style.cssText = `position:absolute;left:${-pad}px;top:${-pad}px;width:${cv.width}px;height:${cv.height}px;pointer-events:none;display:none`; ps = sample(l, W, H); return ps.length > 0; };
    const upd = () => {
      raf = 0; const hh = hero.offsetHeight, t = clamp(scrollY / (hh * .6));
      const l = live();
      if (t <= .001) { if (shown) { cv.style.display = 'none'; if (l) l.style.visibility = ''; shown = false; ps = null; } return; }
      if (!ps && !snap()) return;
      if (!shown) { cv.style.display = 'block'; if (l) l.style.visibility = 'hidden'; shown = true; }
      x.clearRect(0, 0, cv.width, cv.height); paint(x, ps, t * 1.2, pad, pad);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(upd); };
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', () => { ps = null; on(); });
    return () => { removeEventListener('scroll', on); cv.remove(); };
  }

  /* ---------- liquid cursor reveal ---------- */
  const CODE = [
    'export function grade(run, tests) {', '  const out = [];', '  for (const t of tests) {', '    const got = sandbox(run, t.input);', '    out.push({ ok: same(got, t.want), t });', '  }', '  return out;', '}', '',
    'const XP = { lesson: 10, guided: 25, solo: 60 };', 'async function award(user, step) {', '  const done = await db.steps(user);', '  if (done.has(step)) return;  // no double dipping', '  await db.add(user, step, XP[step.kind]);', '  rank = RANKS.findLast(r => total >= r.min);', '}', '',
    'def random_tests(seed, n=8):', '    rng = Random(seed)', '    return [rng.sample(range(100), 5) for _ in range(n)]', '',
    '// hello, curious one. you found the real code.', 'while (alive) { learn(); build(); prove(); level++; }',
  ];
  function paintCode(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#05140d'); g.addColorStop(.55, '#06121a'); g.addColorStop(1, '#0c0a1c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const fs = w < 600 ? 13 : 15, lh = fs * 1.35; x.font = `${fs}px ui-monospace,Menlo,Consolas,monospace`; x.textBaseline = 'top';
    const kw = /\b(export|function|const|for|of|return|async|await|if|def|while|in|let)\b/g;
    let n = 0;
    for (let y = 8; y < h; y += lh, n++) {
      const line = CODE[n % CODE.length], off = (n % 5) * 22 - 40;
      for (let xx = -60 + off; xx < w; xx += Math.max(330, w / 2.6)) {
        x.shadowColor = '#46E3FF'; x.shadowBlur = 10;
        let px = xx; const parts = line.split(/(\b(?:export|function|const|for|of|return|async|await|if|def|while|in|let)\b|\/\/.*|'[^']*'|\d+)/);
        for (const p of parts) { if (!p) continue; x.fillStyle = /^(export|function|const|for|of|return|async|await|if|def|while|in|let)$/.test(p) ? '#C6F94B' : /^\/\//.test(p) ? '#6b8aa0' : /^'|^\d/.test(p) ? '#ffb347' : '#9ff3ff'; x.fillText(p, px, y); px += x.measureText(p).width; }
      }
    }
    return c;
  }
  function mountLiquid(hero) {
    if (reduce || !hero) return () => {};
    const cv = document.createElement('canvas'); cv.className = 'liq'; hero.appendChild(cv); const dx = cv.getContext('2d');
    const mk = document.createElement('canvas'), mx = mk.getContext('2d', { willReadFrequently: true });
    const rim = document.createElement('canvas'), rx = rim.getContext('2d');
    let W, H, code, S = 4, mw, mh, blobs = [], run = true, last = null, idle = 0, vis = true, raf = 0;
    const size = () => { const r = hero.getBoundingClientRect(); W = cv.width = Math.round(r.width); H = cv.height = Math.round(r.height); code = paintCode(W, H); mw = mk.width = rim.width = Math.ceil(W / S); mh = mk.height = rim.height = Math.ceil(H / S); };
    size(); addEventListener('resize', size);
    const add = (x, y, r) => blobs.push({ x: x / S, y: y / S, r: r / S, t: performance.now(), life: 900 });
    const move = e => {
      const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; idle = performance.now();
      if (x < 0 || y < 0 || x > r.width || y > r.height) { last = null; return; }
      if (last) { const d = Math.hypot(x - last.x, y - last.y), n = Math.max(1, Math.floor(d / 10)); for (let i = 1; i <= n; i++) add(last.x + (x - last.x) * i / n, last.y + (y - last.y) * i / n, 64 + Math.min(30, d * .4)); } else add(x, y, 66);
      last = { x, y };
    };
    addEventListener('pointermove', move, { passive: true });
    hero.addEventListener('pointerleave', () => { last = null; });
    const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(frame); }); io.observe(hero);
    const t00 = performance.now();
    function frame(now) {
      raf = 0; if (!run || !hero.isConnected) return; if (!vis) return;
      raf = requestAnimationFrame(frame);
      // wander on its own when nobody is pointing (touch screens, first look)
      if (now - idle > 2500) { const k = (now - t00) / 1000; if (((now / 40) | 0) % 2 === 0) add(W * (.5 + .38 * Math.sin(k * .9)), H * (.5 + .3 * Math.sin(k * 1.3 + 1)), 58); last = null; }
      blobs = blobs.filter(b => now - b.t < b.life);
      if (!blobs.length) { dx.clearRect(0, 0, W, H); return; }
      mx.clearRect(0, 0, mw, mh);
      for (const b of blobs) {
        const a = 1 - (now - b.t) / b.life, r = b.r * (.35 + .65 * Math.sqrt(a)) * 1.5;
        const g = mx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r); g.addColorStop(0, `rgba(255,255,255,${.9 * Math.min(1, a * 1.6)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        mx.fillStyle = g; mx.beginPath(); mx.arc(b.x, b.y, r, 0, 7); mx.fill();
      }
      const id = mx.getImageData(0, 0, mw, mh), d = id.data, rd = rx.createImageData(mw, mh), q = rd.data;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3] / 255, m = sm(.42, .5, a), e = sm(.34, .42, a) * (1 - sm(.5, .6, a));
        d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = m * 255;
        q[i] = 198; q[i + 1] = 249; q[i + 2] = 75; q[i + 3] = e * 255;
      }
      mx.putImageData(id, 0, 0); rx.putImageData(rd, 0, 0);
      dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, W, H); dx.drawImage(code, 0, 0);
      dx.globalCompositeOperation = 'destination-in'; dx.imageSmoothingEnabled = true; dx.imageSmoothingQuality = 'high'; dx.drawImage(mk, 0, 0, W, H);
      dx.globalCompositeOperation = 'source-over'; dx.drawImage(rim, 0, 0, W, H);
    }
    raf = requestAnimationFrame(frame);
    return () => { run = false; removeEventListener('pointermove', move); removeEventListener('resize', size); io.disconnect(); cv.remove(); };
  }
  return { burst, mountScroll, mountLiquid };
})();
