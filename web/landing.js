function landingView() {
  const langs = [['JavaScript', 'JS', 1], ['Python', 'PY', 1], ['HTML', '</>', 0], ['CSS', '{ }', 0], ['TypeScript', 'TS', 0], ['React / TSX', 'TSX', 0], ['C', 'C', 0], ['C++', 'C++', 0], ['C#', 'C#', 0], ['Java', 'JV', 0], ['Go', 'GO', 0], ['Rust', 'RS', 0]];
  const tick = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';
  const fair = [['Random tests', 'Challenge inputs change on every run, so hard-coded answers fail.', '<path d="M4 4h16v16H4z"/><circle cx="9" cy="9" r="1.3"/><circle cx="15" cy="15" r="1.3"/><circle cx="15" cy="9" r="1.3"/><circle cx="9" cy="15" r="1.3"/>'],
    ['No spoilers', 'Solutions appear only after you pass. Hints teach the idea and never hand you the answer.', '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><path d="M4 20L20 4"/>'],
    ['Steps in order', 'The solo challenge unlocks only after the lesson and the guided build.', '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'],
    ['Server-counted XP', 'The leaderboard XP is calculated by the server from the steps you finished.', '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>']];
  const road = [['now', 'JavaScript and Python', 'Accounts, XP, ranks, leaderboards, profiles. All in your browser.'], ['next', 'More languages', 'HTML, CSS, TypeScript, React, then C, C++, C#, Java, Go and Rust on a free code server.'], ['then', 'The full path', 'Six tiers from basics to real projects, plus daily puzzle and speedrun modes.'], ['later', 'Arabic and German', 'The interface in your language. Code always stays in English, like in the real world.']];
  return `<div class="lp">
<div class="lz-bar" id="lzbar"></div>
<nav class="lnav"><img src="logo-lockup.svg" alt="zorp" style="height:40px"><div class="sp"></div><span class="srv" id="srvpill"></span><a href="#how">How it works</a><a href="#langs">Languages</a><a href="#fair">Fair play</a><button onclick="enter('login')">Log in</button><button class="primary" onclick="enter('signup')">Play free</button></nav>

<header class="hero" id="hero"><div class="heroText">
<h1>Learn to code by <span class="glow" id="lzword">playing</span><span class="caret"></span></h1>
<p class="lead">Zorp teaches you real programming one small win at a time. Read a short lesson, build it with guidance, then prove it alone. Your progress follows you to every device.</p>
<div class="row"><button class="primary big" onclick="enter('signup')">Start playing</button><button class="big" onclick="enter('login')">I have an account</button></div>
<div class="lz-stats"><div><b data-count="2">0</b><span>languages live</span></div><div><b data-count="3">0</b><span>steps per concept</span></div><div><b data-count="${BLOCKS.length}">0</b><span>blocks per language</span></div></div>
</div><div class="heroModel lz-stage" id="lzstage"><div class="lz-deck" id="lzdeck">
<div class="lz-card k1"><div class="lz-ch"><span class="n">3</span><b>Loops</b><em>block 3 of 10</em></div><p>A loop repeats code so you never copy and paste it. Say it once, run it as many times as you need.</p><div class="lz-path"><span class="d">${tick}<small>lesson</small></span><u></u><span class="d">${tick}<small>guided</small></span><u></u><span class="cur"><small>solo</small></span></div></div>
<div class="lz-card k2"><div class="tb"><img src="logo-tile.svg" alt="" height="16"><span>loops.js</span><em>JavaScript</em></div><pre id="lzcode" class="lz-pre"></pre><div class="lz-runrow"><span class="lz-btn" id="lzrun">&#9654; Run</span><span class="lz-hint" id="lzhint">typing...</span></div></div>
<div class="lz-card k3"><div class="lz-res" id="lzres"><div><i>${tick}</i><code>level 1</code></div><div><i>${tick}</i><code>level 2</code></div><div><i>${tick}</i><code>level 3</code></div></div><div class="lz-xp"><span id="lzxpt">+60 XP</span><div><u id="lzxp"></u></div></div></div>
<div class="lz-badge" id="lzbadge">all tests passed</div></div></div>
<a class="lz-scroll" href="#how" aria-label="Scroll"><span></span></a></header>

<div class="lz-tick" aria-hidden="true"><div class="lz-track">${[0, 1].map(() => langs.map(l => `<span class="${l[2] ? 'on' : ''}">${l[1]}<i>${l[0]}</i></span>`).join('')).join('')}</div></div>

<section id="how" class="sec"><h2 class="rv">Every concept is three steps</h2><p class="sub rv">No wall of text, no copy and paste. You learn it, then you earn it.</p>
<div class="lz-steps rv"><div class="lz-list">
<button class="lz-st on" data-i="0"><span class="n">1</span><div><h3>Lesson</h3><p>Short interactive screens. Each idea comes with live code you can run and change right there.</p></div><u></u></button>
<button class="lz-st" data-i="1"><span class="n">2</span><div><h3>Guided build</h3><p>Half-written code with gaps. The editor checks each step and explains errors in plain words.</p></div><u></u></button>
<button class="lz-st" data-i="2"><span class="n">3</span><div><h3>Solo challenge</h3><p>Same idea, nothing to lean on. Pass the tests to clear the block and unlock what comes next.</p></div><u></u></button>
</div><div class="lz-demo"><div class="tb"><i></i><i></i><i></i><span id="lzdt">lesson.js</span></div><div id="lzd" class="lz-dbody"></div></div></div>
<p class="sub rv">After each block you get a "what you learned" card and a clean solution to compare with yours.</p></section>

<section id="langs" class="sec"><h2 class="rv">Pick your language</h2><p class="sub rv">Every language is its own track. Choose where to start, switch any time, and each one keeps its own progress.</p>
<div class="lz-langs">${langs.map((l, i) => `<div class="lz-lang rv ${l[2] ? 'on' : ''}" style="--d:${(i % 6) * .05}s"><b>${l[1]}</b><span>${l[0]}</span><small>${l[2] ? 'playable now' : 'coming soon'}</small></div>`).join('')}</div>
<p class="sub rv">JavaScript and Python run instantly in your browser. The compiled languages will run on a free code server.</p></section>

<section class="sec"><h2 class="rv">Your progress, everywhere</h2><p class="sub rv">Sign up once, then continue on your phone, laptop or a friend's computer. Earn XP for every step and climb the board, overall or for a single language.</p>
<div class="lz-board rv"><div class="lz-bh"><b>Leaderboard</b><span>example</span></div>
${[['nova', 'Wizard', 742, '#C6F94B'], ['byte', 'Hacker', 518, '#46E3FF'], ['ada', 'Hacker', 391, '#ff8fd1'], ['you', 'Rookie', 0, '#ffd166']].map((r, i) => `<div class="lz-row ${r[0] === 'you' ? 'me' : ''}"><em>${i + 1}</em><i style="background:${r[3]}">${r[0][0].toUpperCase()}</i><b>${r[0]}</b><span class="rk">${r[1]}</span><div class="lz-xb"><u data-w="${Math.max(4, r[2] / 8)}"></u></div><strong data-count="${r[2]}">0</strong></div>`).join('')}
<div class="lz-bf">Finish a block and your name moves up.</div></div></section>

<section id="fair" class="sec"><h2 class="rv">Built so you can't just cheat</h2><p class="sub rv">Zorp is made to teach you, so skipping ahead won't get far.</p>
<div class="cards2">${fair.map((f, i) => `<div class="lc lz-tilt rv" style="--d:${i * .08}s"><svg class="lz-ico" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${f[2]}</svg><h3>${f[0]}</h3><p>${f[1]}</p></div>`).join('')}</div></section>

<section class="sec"><h2 class="rv">What's next</h2>
<div class="lz-road">${road.map((r, i) => `<div class="lz-rd rv ${i === 0 ? 'now' : ''}" style="--d:${i * .1}s"><span>${r[0]}</span><h3>${r[1]}</h3><p>${r[2]}</p></div>`).join('')}</div></section>

<section class="sec cta"><h2 class="rv">Ready to boot up?</h2><button class="primary big rv lz-cta" onclick="enter('signup')">Create your free account</button>
<p class="dim rv">First load can take up to a minute while the free server wakes up.</p></section>
<footer class="lfoot">Made by <a class="lz-by" href="https://aawal-code.github.io/" target="_blank" rel="noopener">AAWAL</a></footer></div>`;
}
async function enter(mode) { if (S.token) { location.hash = '#/dashboard'; return; } await waitServer(); authMode = mode; location.hash = '#/' + mode; }
let _io = null, _rain = null, _fx = [];
function mountLanding() {
  const tm = { stop: false, t: [] }; _rain = tm; const alive = () => !tm.stop && document.getElementById('lzd');
  const pill = document.getElementById('srvpill'); const upd = () => { if (!pill || !pill.isConnected) return; pill.className = 'srv ' + (Srv.ready ? 'on' : ''); pill.textContent = Srv.ready ? 'server ready' : 'server waking...'; if (!Srv.ready) setTimeout(upd, 800); }; upd(); Srv.p.then(upd);
  // counters + bars + reveal
  const SHOT = /[?&]shot\b/.test(location.search);
  const count = n => { const to = +n.dataset.count; if (SHOT) { n.textContent = to; return; } const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / 1300); n.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1 && n.isConnected) requestAnimationFrame(f); })(t0); };
  _io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const t = e.target; t.classList.add('in'); _io.unobserve(t); t.querySelectorAll('[data-count]').forEach(count); if (t.dataset.count) count(t); t.querySelectorAll('[data-w]').forEach(u => u.style.width = u.dataset.w + '%'); }), { threshold: .15 });
  document.querySelectorAll('.rv,.lz-stats').forEach(x => _io.observe(x));
  // page-wide liquid reveal
  _fx = [FX.mountLiquid()];
  // headline word: erase character by character, then type the next one
  const words = ['playing', 'building', 'solving', 'leveling up'], w = document.getElementById('lzword'); let wi = 0, wl = words[0].length;
  const wt = (f, ms) => { const t = setTimeout(() => { if (alive() && w.isConnected) f(); }, ms); tm.t.push(t); };
  const erase = () => { if (wl > 0) { w.textContent = words[wi].slice(0, --wl); wt(erase, 45); } else { wi = (wi + 1) % words.length; wt(typeIt, 260); } };
  const typeIt = () => { if (wl < words[wi].length) { w.textContent = words[wi].slice(0, ++wl); wt(typeIt, 75); } else wt(erase, 2000); };
  if (!SHOT) wt(erase, 2200);
  // hero deck: smooth pointer tilt (transform only) + typing demo loop
  const stage = document.getElementById('lzstage'), deck = document.getElementById('lzdeck'), bar = document.getElementById('lzbar');
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const spin = () => { cx += (tx - cx) * .08; cy += (ty - cy) * .08; deck.style.transform = `rotateX(${(-cy * 9).toFixed(2)}deg) rotateY(${(cx * 13).toFixed(2)}deg)`; raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > .002) ? requestAnimationFrame(spin) : 0; };
  const mv = e => { const r = stage.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2)); ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2)); if (!raf) raf = requestAnimationFrame(spin); };
  addEventListener('pointermove', mv, { passive: true });
  const sc = () => { const h = document.documentElement; bar.style.transform = `scaleX(${Math.min(1, scrollY / Math.max(1, h.scrollHeight - innerHeight))})`; }; addEventListener('scroll', sc, { passive: true });
  const src = 'for (let i = 1; i <= 3; i++) {\n  console.log("level", i);\n}', pre = document.getElementById('lzcode'), res = [...document.querySelectorAll('#lzres>div')], hint = document.getElementById('lzhint'), xp = document.getElementById('lzxp'), badge = document.getElementById('lzbadge'), run = document.getElementById('lzrun');
  const hl = t => t.replace(/("[^"]*"?)|\b(for|let|of|const|return)\b|\b(\d+)\b|([&<>])/g, (m, s, k, n, e) => s ? '<b class="s">' + s + '</b>' : k ? '<b class="k">' + k + '</b>' : n ? '<b class="v">' + n + '</b>' : ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[e]));
  const ct = (f, ms) => { const t = setTimeout(() => { if (alive()) f(); }, ms); tm.t.push(t); };
  const cycle = () => {
    res.forEach(r => r.classList.remove('on')); xp.style.width = '0'; badge.classList.remove('on'); run.classList.remove('hit'); hint.textContent = 'typing...'; let i = 0;
    const tp = () => { pre.innerHTML = hl(src.slice(0, ++i)) + '<b class="cu">▌</b>'; if (i < src.length) ct(tp, 38 + (src[i] === ' ' ? 0 : 14)); else ct(go, 500); };
    const go = () => { run.classList.add('hit'); hint.textContent = 'running...'; res.forEach((r, k) => ct(() => { r.classList.add('on'); xp.style.width = (k + 1) * 33 + '%'; }, 350 + k * 380)); ct(() => { hint.textContent = '3 of 3 tests passed'; xp.style.width = '100%'; badge.classList.add('on'); }, 1700); ct(cycle, 5200); };
    tp();
  };
  if (SHOT) { pre.innerHTML = hl(src); res.forEach(r => r.classList.add('on')); xp.style.width = '100%'; badge.classList.add('on'); hint.textContent = '3 of 3 tests passed'; } else cycle();
  // tilt cards
  const tilts = [...document.querySelectorAll('.lz-tilt,.lz-lang')], offs = [];
  tilts.forEach(c => { const m = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(700px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateY(-3px)`; }, l = () => { c.style.transform = ''; }; c.addEventListener('pointermove', m); c.addEventListener('pointerleave', l); });
  // steps demo
  const D = document.getElementById('lzd'), dt = document.getElementById('lzdt'), sts = [...document.querySelectorAll('.lz-st')]; let cur = 0, dtm = [], hovering = false, auto = null;
  const later = (f, ms) => { const t = setTimeout(() => { if (alive()) f(); }, ms); dtm.push(t); };
  const type = (node, text, ms, done) => { let i = 0; (function f() { if (!alive()) return; node.textContent = text.slice(0, ++i); if (i < text.length) dtm.push(setTimeout(f, ms)); else done && done(); })(); };
  const scenes = [
    () => { dt.textContent = 'lesson.js'; D.innerHTML = '<div class="lz-h">Variables</div><p>A variable is a named box that holds a value. Change it and everything that uses it changes too.</p><pre class="lz-code"><span id="s0"></span><b class="cu">▌</b></pre><div class="lz-run"><button class="primary" tabindex="-1">Run</button><span id="s0o" class="lz-out"></span></div>';
      type(D.querySelector('#s0'), 'let level = 3;\nlevel = level + 1;\nconsole.log(level);', 38, () => later(() => { D.querySelector('#s0o').textContent = '4'; D.querySelector('#s0o').classList.add('show'); }, 300)); },
    () => { dt.textContent = 'guided.js'; D.innerHTML = '<div class="lz-h">Fill the gap <small>step 2 of 3</small></div><p>Double the number. The editor checks as you type.</p><pre class="lz-code">function double(n) {\n  return n <span class="gap" id="s1g">&nbsp;&nbsp;&nbsp;</span> 2;\n}</pre><div class="lz-run"><span id="s1o" class="lz-out"></span></div>';
      later(() => { const g = D.querySelector('#s1g'); g.textContent = '+'; g.classList.add('bad'); D.querySelector('#s1o').textContent = 'Close. That adds. Try the sign for times.'; D.querySelector('#s1o').className = 'lz-out show err'; }, 900);
      later(() => { const g = D.querySelector('#s1g'); g.textContent = '*'; g.className = 'gap ok'; D.querySelector('#s1o').textContent = '✓ correct  +25 XP'; D.querySelector('#s1o').className = 'lz-out show ok'; }, 2300); },
    () => { dt.textContent = 'solo.js'; const ins = Array.from({ length: 4 }, () => 2 + Math.floor(Math.random() * 90)); D.innerHTML = '<div class="lz-h">Solo challenge <small>random tests</small></div><div class="lz-tests">' + ins.map((n, i) => `<div class="lz-t" id="t${i}"><code>double(${n})</code><span>→ ${n * 2}</span><em></em></div>`).join('') + '</div><div class="lz-xp"><span>+60 XP</span><div><u id="s2b"></u></div></div>';
      ins.forEach((_, i) => later(() => { const t = D.querySelector('#t' + i); t.classList.add('ok'); t.querySelector('em').innerHTML = tick; D.querySelector('#s2b').style.width = (i + 1) * 25 + '%'; }, 600 + i * 520)); }
  ];
  const tick = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';
  const play = i => { dtm.forEach(clearTimeout); dtm = []; cur = i; sts.forEach((b, k) => { b.classList.toggle('on', k === i); b.querySelector('u').style.transition = 'none'; b.querySelector('u').style.width = '0'; }); scenes[i](); const u = sts[i].querySelector('u'); requestAnimationFrame(() => requestAnimationFrame(() => { u.style.transition = 'width 5.2s linear'; u.style.width = '100%'; })); clearTimeout(auto); auto = setTimeout(() => { if (alive()) { if (hovering) return play(cur); play((cur + 1) % 3); } }, 5400); tm.t.push(auto); };
  sts.forEach((b, i) => b.addEventListener('click', () => play(i)));
  const dm = document.querySelector('.lz-steps'); dm.addEventListener('pointerenter', () => hovering = true); dm.addEventListener('pointerleave', () => hovering = false);
  play(0);
  tm.cleanup = () => { cancelAnimationFrame(raf); dtm.forEach(clearTimeout); tm.t.forEach(x => { clearTimeout(x); clearInterval(x); }); removeEventListener('pointermove', mv); removeEventListener('scroll', sc); };
}
function unmountLanding() { _fx.forEach(f => f()); _fx = []; if (_io) _io.disconnect(); if (_rain) { _rain.stop = true; _rain.cleanup && _rain.cleanup(); } }
