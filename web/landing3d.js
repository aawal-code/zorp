import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
function rr(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
class Sp { constructor(v) { this.x = v; this.v = 0; this.t = v; } step(dt, k, d) { this.v += (k * (this.t - this.x) - d * this.v) * dt; this.x += this.v * dt; } }
class Part {
  constructor(o, k = 90, d = 11) { this.o = o; this.k = k; this.d = d; this.p = [0, 1, 2].map(i => new Sp(o.position.getComponent(i))); this.r = [0, 1, 2].map(i => new Sp(o.rotation.toArray()[i])); this.s = [0, 1, 2].map(() => new Sp(1)); }
  to(p, r, s) { p.forEach((v, i) => this.p[i].t = v); r.forEach((v, i) => this.r[i].t = v); s.forEach((v, i) => this.s[i].t = v); }
  snap() { [...this.p, ...this.r, ...this.s].forEach(q => { q.x = q.t; q.v = 0; }); }
  step(dt) { [...this.p, ...this.r, ...this.s].forEach(q => q.step(dt, this.k, this.d)); this.o.position.set(this.p[0].x, this.p[1].x, this.p[2].x); this.o.rotation.set(this.r[0].x, this.r[1].x, this.r[2].x); const s = this.s.map(q => Math.max(q.x, 0.0001)); this.o.scale.set(s[0], s[1], s[2]); }
}
window.Logo3D = { mount(el) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, .1, 60); cam.position.set(0, 0, 10.5);
  const lime = new THREE.Color('#C6F94B'), cyan = new THREE.Color('#46E3FF'), dark = new THREE.Color('#1b242c');
  const root = new THREE.Group(), tilt = new THREE.Group(); scene.add(root); root.add(tilt);
  const bevel = { bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 4, curveSegments: 14 };
  const rimM = new THREE.MeshStandardMaterial({ color: lime, emissive: lime, emissiveIntensity: .3, metalness: .2, roughness: .4 });
  const rimS = rr(4.1, 4.1, 1.0); rimS.holes.push(rr(3.7, 3.7, .8)); const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(rimS, { depth: .5, ...bevel }), rimM); rim.position.z = -.3; tilt.add(rim);
  const face = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(3.8, 3.8, .85), { depth: .5, ...bevel }), new THREE.MeshStandardMaterial({ color: '#141b22', emissive: '#0a1218', metalness: .25, roughness: .55 })); face.position.z = -.05; tilt.add(face);
  const lm = new THREE.MeshStandardMaterial({ color: lime, emissive: lime, emissiveIntensity: .9, roughness: .3 });
  const curM = new THREE.MeshStandardMaterial({ color: cyan, emissive: cyan, emissiveIntensity: .8, roughness: .3 });
  // one solid stroke polygon from a polyline (miter joins)
  function stroke(pts, hw) {
    const n = pts.length, nm = [], L = [], R = [];
    for (let k = 0; k < n - 1; k++) { const dx = pts[k + 1][0] - pts[k][0], dy = pts[k + 1][1] - pts[k][1], d = Math.hypot(dx, dy); nm.push([-dy / d, dx / d]); }
    for (let k = 0; k < n; k++) {
      let mx_, my_, len;
      if (k === 0) { mx_ = nm[0][0]; my_ = nm[0][1]; len = hw; } else if (k === n - 1) { mx_ = nm[n - 2][0]; my_ = nm[n - 2][1]; len = hw; }
      else { const a = nm[k - 1], b = nm[k]; mx_ = a[0] + b[0]; my_ = a[1] + b[1]; const d = Math.hypot(mx_, my_); mx_ /= d; my_ /= d; len = hw / (mx_ * a[0] + my_ * a[1]); }
      L.push([pts[k][0] + mx_ * len, pts[k][1] + my_ * len]); R.push([pts[k][0] - mx_ * len, pts[k][1] - my_ * len]);
    }
    const all = L.concat(R.reverse()), sh = new THREE.Shape(); sh.moveTo(all[0][0], all[0][1]); all.slice(1).forEach(p => sh.lineTo(p[0], p[1])); sh.closePath(); return sh;
  }
  const sb = { depth: .2, bevelEnabled: true, bevelThickness: .05, bevelSize: .04, bevelSegments: 3, curveSegments: 8 };
  const chev = new THREE.Mesh(new THREE.ExtrudeGeometry(stroke([[-1.2, .85], [-.1, 0], [-1.2, -.85]], .13), sb), lm); tilt.add(chev);
  const cur = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(.92, .3, .06), sb), curM); cur.position.set(1.0, -.45, .3); tilt.add(cur);
  const zsh = new THREE.Mesh(new THREE.ExtrudeGeometry(stroke([[-1.0, 1.05], [1.0, 1.05], [-1.0, -1.05], [1.0, -1.05]], .15), sb), lm); tilt.add(zsh);
  chev.position.z = .3; zsh.position.z = .3;
  const pr = [new Part(rim, 70, 15), new Part(face, 80, 15), new Part(chev, 100, 13), new Part(cur, 90, 12), new Part(zsh, 100, 13)];
  pr[0].o.position.z = -.3;
  // pixel cubes
  const cubeG = new THREE.BoxGeometry(.62, .62, .62), cubes = [], zmap = ['11111', '00010', '00100', '01000', '11111'];
  for (let i = 0; i < 25; i++) { const m = new THREE.MeshStandardMaterial({ color: dark, emissive: lime, emissiveIntensity: 0, roughness: .3, metalness: .4 }); const c = new THREE.Mesh(cubeG, m); tilt.add(c); const pt = new Part(c, 55 + Math.random() * 60, 7 + Math.random() * 5); pt.o.position.set((Math.random() - .5) * 7, (Math.random() - .5) * 7, (Math.random() - .5) * 5); pt.p.forEach((q, k) => { q.x = pt.o.position.getComponent(k); }); pt.s.forEach(q => q.x = 0); pt.lit = zmap[Math.floor(i / 5)][i % 5] === '1'; pt.gx = (i % 5 - 2) * .78; pt.gy = (2 - Math.floor(i / 5)) * .78; cubes.push(pt); }
  // glow sprite + shock ring
  const cvs = document.createElement('canvas'); cvs.width = cvs.height = 128; const cx = cvs.getContext('2d'); const gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(198,249,75,.9)'); gr.addColorStop(.4, 'rgba(198,249,75,.25)'); gr.addColorStop(1, 'rgba(198,249,75,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cvs), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .35 })); glow.position.z = -1.5; glow.scale.set(9, 9, 1); root.add(glow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 64), new THREE.MeshBasicMaterial({ color: lime, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); ring.position.z = .4; root.add(ring);
  scene.add(new THREE.AmbientLight('#fff', .5));
  const l1 = new THREE.PointLight('#C6F94B', 70, 40); l1.position.set(-5, 4, 6); scene.add(l1);
  const l2 = new THREE.PointLight('#46E3FF', 55, 40); l2.position.set(5, -3, 6); scene.add(l2);
  const pn = 160, pp = new Float32Array(pn * 3); for (let i = 0; i < pn; i++) { const a = Math.random() * 6.28, r = 4.5 + Math.random() * 3; pp[i * 3] = Math.cos(a) * r; pp[i * 3 + 1] = (Math.random() - .5) * 9; pp[i * 3 + 2] = Math.sin(a) * r - 2; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: lime, size: .05, transparent: true, opacity: .7 })); scene.add(pts);

  // ---- state machine: 0 = logo B, 1 = Z, 2 = pixel ----
  const NAMES = ['B', 'Z', 'PIXEL']; let state = 2;
  const curTarget = cyan.clone();
  function layout() {
    if (state === 0) {
      pr[0].to([0, 0, -.3], [0, 0, 0], [1, 1, 1]); pr[1].to([0, 0, -.05], [0, 0, 0], [1, 1, 1]);
      pr[2].to([0, 0, .3], [0, 0, 0], [1, 1, 1]); pr[3].to([1.0, -.45, .3], [0, 0, 0], [1, 1, 1]);
      pr[4].to([0, 0, .3], [0, 0, -1.4], [.001, .001, .001]); curTarget.copy(cyan);
    } else if (state === 1) {
      pr[0].to([0, 0, -.3], [0, 0, 0], [1, 1, 1]); pr[1].to([0, 0, -.05], [0, 0, 0], [1, 1, 1]);
      pr[2].to([0, 0, .3], [0, 0, 1.4], [.001, .001, .001]); pr[3].to([1.0, -.45, .3], [0, 0, 1.4], [.001, .001, .001]);
      pr[4].to([0, 0, .3], [0, 0, 0], [1, 1, 1]); curTarget.copy(lime);
    } else {
      pr.forEach(p => p.to([p.o.position.x * .2, p.o.position.y * .2, -2], [0, 0, 0], [.001, .001, .001]));
    }
    cubes.forEach(c => { if (state === 2) { c.to([c.gx, c.gy, 0], [0, 0, 0], c.lit ? [1, 1, 1] : [.38, .38, .38]); c.o.material.color.copy(c.lit ? lime : dark); c.o.material.emissiveIntensity = c.lit ? .8 : 0; } else c.to([0, 0, 0], [Math.random() * 3, Math.random() * 3, 0], [.001, .001, .001]); });
  }
  const dots = document.createElement('div'); dots.className = 'l3dots'; dots.innerHTML = NAMES.map((n, i) => `<button data-i="${i}" aria-label="${n}">${n === 'PIXEL' ? 'px' : n}</button>`).join(''); el.appendChild(dots);
  function paint() { dots.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === state)); el.dataset.state = NAMES[state]; }
  let flash = 0, ringT = 1;
  function setState(s, impulse = 1) { if (s === state) return; state = s; layout(); paint(); flash = 1; ringT = 0; spinV += 14 * impulse; }
  dots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); setState(+b.dataset.i); } });
  dots.addEventListener('pointerdown', e => e.stopPropagation());
  const hint = document.querySelector('.hint2'); if (hint) hint.textContent = 'tap to transform · drag to spin';

  // ---- input ----
  let ry = 0, rx = 0, spinV = 0, rxv = 0, drag = false, lx = 0, ly = 0, mx = 0, my = 0, hov = 0, hovT = 0, press = 0, downT = 0, moved = 0, alive = true, vis = true, scrollP = 0;
  const cv = renderer.domElement; cv.style.touchAction = 'pan-y'; cv.style.cursor = 'pointer';
  cv.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; moved = 0; downT = performance.now(); press = 1; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width - .5) * 2; my = ((e.clientY - r.top) / r.height - .5) * 2; hovT = 1; if (!drag) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy); ry += dx * .011; rx = Math.max(-.9, Math.min(.9, rx + dy * .008)); spinV = dx * .011 * 60; rxv = 0; window.__logoDragged = moved > 6; window.__logoRot = [ry, rx]; });
  const up = () => { if (!drag) return; drag = false; press = 0; if (moved < 8 && performance.now() - downT < 400) { setState((state + 1) % 3); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = false; press = 0; });
  cv.addEventListener('pointerleave', () => { hovT = 0; mx = 0; my = 0; });
  const onScroll = () => { const r = el.getBoundingClientRect(); scrollP = Math.max(0, Math.min(1, -r.top / (r.height * 1.2) + .0)); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function size() { const w = el.clientWidth, h = el.clientHeight || w; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const ro = new ResizeObserver(size); ro.observe(el); size();
  const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; }); io.observe(el);
  layout(); paint(); pr.forEach(p => p.snap()); cubes.forEach(c => { /* keep scattered start */ });
  setTimeout(() => { if (alive) { state = 2; setState(0, .6); } }, 700);
  let last = performance.now(), t0 = last;
  (function loop(now) {
    if (!alive) return; requestAnimationFrame(loop); if (!vis || document.hidden) { last = now; return; }
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now; const t = (now - t0) / 1000;
    hov += (hovT - hov) * Math.min(1, dt * 6); if (window.__frozen != null) { ry = window.__frozen; spinV = 0; }
    if (!drag) { const rest = Math.round(ry / (Math.PI * 2)) * Math.PI * 2; spinV += ((rest - ry) * 9 - spinV * 2.4) * dt; ry += spinV * dt; }
    else spinV *= .9;
    const rxT = my * .35 + scrollP * .5 + .06; rxv += ((rxT - rx) * 90 - rxv * 12) * dt; if (!drag) rx += rxv * dt;
    tilt.rotation.y = ry + mx * .35 + Math.sin(t * .8) * .06; tilt.rotation.x = rx + Math.sin(t * .6) * .04;
    root.position.y = Math.sin(t * 1.3) * .12 - scrollP * .6; root.position.x = mx * .15;
    const sc = 1 - press * .06 + flash * .05; root.scale.setScalar(sc);
    pr.forEach(p => p.step(dt)); cubes.forEach(c => c.step(dt));
    flash = Math.max(0, flash - dt * 2.2); if (ringT < 1) { ringT = Math.min(1, ringT + dt * 1.4); ring.scale.setScalar(1 + ringT * 5); ring.material.opacity = (1 - ringT) * .8; } else ring.material.opacity = 0;
    curM.emissive.copy(curM.color); curM.emissiveIntensity = .45 + .5 * (Math.sin(t * 5) > 0 ? 1 : .15) + flash;
    rimM.emissiveIntensity = .35 + hov * .4 + flash * 1.2; lm.emissiveIntensity = .9 + hov * .4 + flash * 1.5;
    l1.position.set(-5 + mx * 7, 4 - my * 6, 6); l1.intensity = 70 + hov * 70 + flash * 120; l2.intensity = 55 + flash * 90;
    glow.material.opacity = .28 + hov * .2 + flash * .45 + Math.min(Math.abs(spinV) * .02, .25); glow.material.color.set(state === 1 ? '#aaf4ff' : '#ffffff');
    pts.rotation.y = t * .05 + ry * .15; renderer.render(scene, cam);
  })(last);
  el.dataset.ready = '1';
  window.__logoSet = setState;
  return () => { alive = false; removeEventListener('scroll', onScroll); ro.disconnect(); io.disconnect(); renderer.dispose(); cv.remove(); dots.remove(); };
} };
window.dispatchEvent(new Event('logo3d'));
