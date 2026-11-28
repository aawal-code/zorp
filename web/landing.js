function landingView() {
  const langs = [['JavaScript', 1], ['Python', 1], ['HTML', 0], ['CSS', 0], ['TypeScript', 0], ['React / TSX', 0], ['C', 0], ['C++', 0], ['C#', 0], ['Java', 0], ['Go', 0], ['Rust', 0]];
  return `<div class="lp">
<canvas id="rain"></canvas>
<nav class="lnav"><img src="logo-lockup.svg" alt="zorp" style="height:40px"><div class="sp"></div><span class="srv" id="srvpill"></span><a href="#how">How it works</a><a href="#langs">Languages</a><a href="#fair">Fair play</a><button onclick="enter('login')">Log in</button><button class="primary" onclick="enter('signup')">Play free</button></nav>
<header class="hero"><div class="heroText">
<div class="tag">free · in your browser · no install</div>
<h1>Learn to code by <span class="glow">playing</span><span class="caret"></span></h1>
<p class="lead">Zorp teaches you real programming one small win at a time. Read a short lesson, build it with guidance, then prove it alone. Your progress follows you to every device.</p>
<div class="row"><button class="primary big" onclick="enter('signup')">Start playing</button><button class="big" onclick="enter('login')">I have an account</button></div>
<div class="term" aria-hidden="true"><div class="tb"><i></i><i></i><i></i></div><pre id="typed"></pre></div>
</div><div class="heroModel"><div id="logo3d" class="logo3d"><img src="logo-tile.svg" alt="" class="fallback"></div><div class="hint2">drag to spin</div></div></header>

<section id="how" class="sec"><h2 class="rv">Every concept is three steps</h2><p class="sub rv">No wall of text, no copy and paste. You learn it, then you earn it.</p>
<div class="cards3">
<div class="lc rv"><div class="n">1</div><h3>Lesson</h3><p>Short interactive screens. Each idea comes with live code you can run and change right there.</p></div>
<div class="lc rv" style="--d:.1s"><div class="n">2</div><h3>Guided build</h3><p>Half-written code with gaps. The editor checks each step and explains errors in plain words, not jargon.</p></div>
<div class="lc rv" style="--d:.2s"><div class="n">3</div><h3>Solo challenge</h3><p>Same idea, nothing to lean on. Pass the tests to clear the block and unlock what comes next.</p></div>
</div>
<p class="sub rv">After each block you get a "what you learned" card and a clean solution to compare with yours.</p></section>

<section id="langs" class="sec"><h2 class="rv">Pick your language</h2><p class="sub rv">Every language is its own track. Choose where to start, switch any time, and each one keeps its own progress.</p>
<div class="chips rv">${langs.map(l => `<span class="lg ${l[1] ? 'on' : ''}">${l[0]}<small>${l[1] ? 'playable now' : 'coming soon'}</small></span>`).join('')}</div>
<p class="sub rv">JavaScript and Python run instantly in your browser. The compiled languages will run on a free code server.</p></section>

<section class="sec"><h2 class="rv">Your progress, everywhere</h2>
<div class="cards2"><div class="lc rv"><h3>Accounts</h3><p>Sign up once, then continue on your phone, laptop or a friend's computer without losing a thing.</p></div>
<div class="lc rv" style="--d:.1s"><h3>Leaderboards</h3><p>Earn XP for every step you finish and climb the board, overall or for a single language.</p></div></div></section>

<section id="fair" class="sec"><h2 class="rv">Built so you can't just cheat</h2><p class="sub rv">Zorp is made to teach you, so skipping ahead won't get far.</p>
<div class="cards2">
<div class="lc rv"><h3>Random tests</h3><p>Challenge inputs change on every run, so hard-coded answers fail.</p></div>
<div class="lc rv" style="--d:.08s"><h3>No spoilers</h3><p>Solutions appear only after you pass. Hints teach the idea and never hand you the answer.</p></div>
<div class="lc rv" style="--d:.16s"><h3>Steps in order</h3><p>The solo challenge unlocks only after the lesson and the guided build.</p></div>
<div class="lc rv" style="--d:.24s"><h3>Server-counted XP</h3><p>The leaderboard XP is calculated by the server from the steps you finished.</p></div></div></section>

<section class="sec"><h2 class="rv">What's next</h2><p class="sub rv">More languages and lessons, the full six-tier path from basics to real projects, game modes like daily puzzle and speedrun, and Arabic and German in the interface. Code always stays in English, like in the real world.</p></section>

<section class="sec cta"><h2 class="rv">Ready to boot up?</h2><button class="primary big rv" onclick="enter('signup')">Create your free account</button>
<p class="dim rv">First load can take up to a minute while the free server wakes up.</p></section>
<footer class="lfoot">Made by <b>Aawal</b></footer></div>`;
}
async function enter(mode) { if (S.token) { location.hash = '#/dashboard'; return; } await waitServer(); authMode = mode; location.hash = '#/' + mode; }
let _l3d = null, _io = null, _rain = null;
function mountLanding() {
  const pill = document.getElementById('srvpill'); const upd = () => { if (!pill || !pill.isConnected) return; pill.className = 'srv ' + (Srv.ready ? 'on' : ''); pill.textContent = Srv.ready ? 'server ready' : 'server waking...'; if (!Srv.ready) setTimeout(upd, 800); }; upd(); Srv.p.then(upd);
  const el = document.getElementById('logo3d');
  const go3 = () => { if (!el || !el.isConnected) return; _l3d = window.Logo3D.mount(el); if (_l3d) el.querySelector('.fallback')?.remove(); };
  if (window.Logo3D) go3(); else window.addEventListener('logo3d', go3, { once: true });
  _io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); _io.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll('.rv').forEach(x => _io.observe(x));
  const hero = document.querySelector('.hero'); _fx = [FX.mountLiquid(hero), FX.mountScroll(hero, document.getElementById('logo3d'))];
  // typing demo
  const lines = ['> let agent = "Ada";', '> function badge(name, level) {', '    return `Agent ${name}, level ${level}`;', '  }', '> badge(agent, 3)', '"Agent Ada, level 3"', '  ✓ all tests passed  +50 XP'];
  const out = document.getElementById('typed'); let li = 0, ci = 0, txt = ''; const tm = { stop: false }; _rain = tm;
  (function tick() { if (tm.stop || !out || !out.isConnected) return; if (li >= lines.length) { setTimeout(() => { li = 0; ci = 0; txt = ''; tick(); }, 3500); return; }
    const L = lines[li]; if (ci < L.length) { txt += L[ci++]; out.textContent = txt + '▌'; setTimeout(tick, L[0] === '"' || L[2] === '✓' ? 0 : 28); } else { txt += '\n'; li++; ci = 0; out.textContent = txt + '▌'; setTimeout(tick, 350); } })();
  // matrix rain
  const c = document.getElementById('rain'), x = c.getContext('2d'); let cols, drops, W, H;
  const rs = () => { W = c.width = innerWidth; H = c.height = innerHeight; cols = Math.ceil(W / 18); drops = Array.from({ length: cols }, () => Math.random() * H / 18); }; rs(); addEventListener('resize', rs);
  const chars = '01{}()=>;<>/+*$#zorp'; let last = 0;
  (function draw(t) { if (tm.stop || !c.isConnected) return; requestAnimationFrame(draw); if (t - last < 80 || document.hidden) return; last = t;
    x.fillStyle = 'rgba(7,8,10,.12)'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(198,249,75,.35)'; x.font = '14px monospace';
    drops.forEach((d, i) => { x.fillText(chars[Math.random() * chars.length | 0], i * 18, d * 18); if (d * 18 > H && Math.random() > .975) drops[i] = 0; drops[i] += 1; }); })(0);
}
let _fx = [];
function unmountLanding() { _fx.forEach(f => f()); _fx = []; if (_l3d) { _l3d(); _l3d = null; } if (_io) _io.disconnect(); if (_rain) _rain.stop = true; }
