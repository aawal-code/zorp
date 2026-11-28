import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
function rr(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
window.Logo3D = { mount(el) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, .1, 50); cam.position.set(0, 0, 9);
  const lime = new THREE.Color('#C6F94B'), cyan = new THREE.Color('#46E3FF');
  const g = new THREE.Group(); scene.add(g);
  const bevel = { bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 4, curveSegments: 16 };
  const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(4.1, 4.1, 1.0), { depth: .5, ...bevel }), new THREE.MeshStandardMaterial({ color: lime, emissive: lime, emissiveIntensity: .35, metalness: .3, roughness: .35 }));
  rim.position.z = -.3; g.add(rim);
  const face = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(3.8, 3.8, .85), { depth: .5, ...bevel }), new THREE.MeshStandardMaterial({ color: '#11161A', metalness: .6, roughness: .35 }));
  face.position.z = -.05; g.add(face);
  const lm = new THREE.MeshStandardMaterial({ color: lime, emissive: lime, emissiveIntensity: .9, roughness: .25 });
  const bar = (x1, y1, x2, y2) => { const len = Math.hypot(x2 - x1, y2 - y1); const m = new THREE.Mesh(new THREE.CapsuleGeometry(.17, len, 6, 16), lm); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, .75); m.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2; g.add(m); };
  bar(-1.2, .85, -.1, 0); bar(-.1, 0, -1.2, -.85);
  const cur = new THREE.Mesh(new THREE.BoxGeometry(1.0, .38, .34), new THREE.MeshStandardMaterial({ color: cyan, emissive: cyan, emissiveIntensity: .8 }));
  cur.position.set(1.0, -.45, .75); g.add(cur);
  scene.add(new THREE.AmbientLight('#ffffff', .55));
  const l1 = new THREE.PointLight('#C6F94B', 60, 30); l1.position.set(-5, 4, 6); scene.add(l1);
  const l2 = new THREE.PointLight('#46E3FF', 50, 30); l2.position.set(5, -3, 6); scene.add(l2);
  // particles
  const pn = 140, pp = new Float32Array(pn * 3); for (let i = 0; i < pn; i++) { const a = Math.random() * 6.28, r = 4 + Math.random() * 3; pp[i * 3] = Math.cos(a) * r; pp[i * 3 + 1] = (Math.random() - .5) * 8; pp[i * 3 + 2] = Math.sin(a) * r - 2; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: lime, size: .05, transparent: true, opacity: .7 })); scene.add(pts);
  let ry = -.5, rx = .15, vy = 0, vx = 0, drag = false, lx = 0, ly = 0, mx = 0, my = 0, idle = 0, alive = true, vis = true, t0 = performance.now();
  const cv = renderer.domElement; cv.style.touchAction = 'pan-y'; cv.style.cursor = 'grab';
  cv.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; window.__logoDragged = false; });
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; if (!drag) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; vy = dx * .012; vx = dy * .008; ry += vy; rx = Math.max(-1, Math.min(1, rx + vx)); idle = 0; window.__logoDragged = true; window.__logoRot = [ry, rx]; });
  const up = () => { drag = false; cv.style.cursor = 'grab'; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('click', () => { vy = 0.35; });
  function size() { const w = el.clientWidth, h = el.clientHeight || w; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const ro = new ResizeObserver(size); ro.observe(el); size();
  const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; }); io.observe(el);
  (function loop() {
    if (!alive) return; requestAnimationFrame(loop); if (!vis || document.hidden) return;
    const t = (performance.now() - t0) / 1000;
    if (!drag) { idle += 1; ry += vy; vy *= .94; if (idle > 90 && Math.abs(vy) < .003) ry += .006; rx += (my * .5 - rx * .6 + .08 - rx * 0) * .0 ; rx += ((.12 + my * .4) - rx) * .04; }
    g.rotation.y = ry + mx * .3; g.rotation.x = rx; g.position.y = Math.sin(t * 1.4) * .15;
    cur.material.emissiveIntensity = .5 + .5 * (Math.sin(t * 5) > 0 ? 1 : .15);
    pts.rotation.y = t * .05; renderer.render(scene, cam);
  })();
  el.dataset.ready = '1';
  return () => { alive = false; ro.disconnect(); io.disconnect(); renderer.dispose(); cv.remove(); };
} };
window.dispatchEvent(new Event('logo3d'));
