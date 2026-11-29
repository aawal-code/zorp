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
  /* Page-wide liquid reveal: a fixed canvas behind the whole landing page. The code is always faintly there;
     wherever the pointer travels a liquid trail melts the page open and the real code glows through, then it seals again. */
  function mountLiquid() {
    if (reduce) return () => {};
    const cv = document.createElement('canvas'); cv.className = 'liq'; const host = document.querySelector('.lp') || document.body; host.insertBefore(cv, host.firstChild); const dx = cv.getContext('2d');
    const mk = document.createElement('canvas'), mx = mk.getContext('2d', { willReadFrequently: true });
    const rim = document.createElement('canvas'), rx = rim.getContext('2d');
    let W, H, code, dim, lit, lx, S = 6, mw, mh, blobs = [], run = true, last = null, idle = performance.now(), raf = 0, rd, id, mid;
    const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; code = paintCode(W, H); dim = document.createElement('canvas'); dim.width = W; dim.height = H; const d = dim.getContext('2d'); d.globalAlpha = .1; d.drawImage(code, 0, 0); mw = mk.width = rim.width = Math.ceil(W / S); mh = mk.height = rim.height = Math.ceil(H / S); lit = document.createElement('canvas'); lit.width = W; lit.height = H; lx = lit.getContext('2d'); id = mx.createImageData(mw, mh); rd = rx.createImageData(mw, mh); };
    size(); addEventListener('resize', size);
    const add = (x, y, r) => blobs.push({ x: x / S, y: y / S, r: r / S, t: performance.now(), life: 1400 });
    const move = e => {
      const x = e.clientX, y = e.clientY; idle = performance.now();
      if (last) { const d = Math.hypot(x - last.x, y - last.y), n = Math.max(1, Math.floor(d / 12)); for (let i = 1; i <= n; i++) add(last.x + (x - last.x) * i / n, last.y + (y - last.y) * i / n, 80 + Math.min(50, d * .5)); } else add(x, y, 84);
      last = { x, y };
    };
    addEventListener('pointermove', move, { passive: true });
    const t00 = performance.now();
    function frame(now) {
      raf = requestAnimationFrame(frame); if (!run || document.hidden) return;
      if (now - idle > 3000) { const k = (now - t00) / 1000; if (((now / 45) | 0) % 2 === 0) add(W * (.5 + .4 * Math.sin(k * .7)), H * (.5 + .32 * Math.sin(k * 1.1 + 1)), 76); last = null; }
      blobs = blobs.filter(b => now - b.t < b.life);
      dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, W, H); dx.drawImage(dim, 0, 0);
      if (!blobs.length) return;
      mx.clearRect(0, 0, mw, mh);
      for (const b of blobs) {
        const a = 1 - (now - b.t) / b.life, r = b.r * (.4 + .6 * Math.sqrt(a)) * 1.5;
        const g = mx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r); g.addColorStop(0, `rgba(255,255,255,${.9 * Math.min(1, a * 1.8)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        mx.fillStyle = g; mx.beginPath(); mx.arc(b.x, b.y, r, 0, 7); mx.fill();
      }
      const src = mx.getImageData(0, 0, mw, mh).data, o = id.data, q = rd.data;
      for (let i = 3; i < src.length; i += 4) {
        const a = src[i] / 255, m = sm(.4, .5, a), e = sm(.32, .4, a) * (1 - sm(.5, .62, a)), j = i - 3;
        o[j] = o[j + 1] = o[j + 2] = 255; o[j + 3] = m * 255; q[j] = 198; q[j + 1] = 249; q[j + 2] = 75; q[j + 3] = e * 200;
      }
      mx.putImageData(id, 0, 0); rx.putImageData(rd, 0, 0);
      lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, W, H); lx.drawImage(code, 0, 0); lx.globalCompositeOperation = 'destination-in'; lx.imageSmoothingQuality = 'high'; lx.drawImage(mk, 0, 0, W, H);
      dx.drawImage(lit, 0, 0); dx.drawImage(rim, 0, 0, W, H);
    }
    raf = requestAnimationFrame(frame);
    return () => { run = false; cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('resize', size); cv.remove(); };
  }
  return { burst, mountScroll, mountLiquid };
})();
