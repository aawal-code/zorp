const API = (window.ZORP_API || '') + '/api';
const sleepMs = ms => new Promise(r => setTimeout(r, ms));
const Srv = { ready: false, t0: Date.now() };
Srv.p = (async () => { const demo = /[?&]wake=demo/.test(location.search); if (demo) await sleepMs(9000); for (;;) { try { const r = await fetch((window.ZORP_API || '') + '/api/health', { cache: 'no-store' }); if (r.ok) { Srv.ready = true; return; } } catch (e) {} await sleepMs(2500); } })();
const WAKE_LINES = ['starting container', 'mounting database', 'warming up the runtime', 'opening ports', 'almost there'];
async function waitServer() {
  if (Srv.ready) return;
  const o = document.createElement('div'); o.id = 'wake';
  o.innerHTML = `<div class="wk"><img src="logo-tile.svg" class="wlogo" alt=""><h2>Waking the server up</h2><p class="dim">The free server sleeps when nobody is around. It takes up to a minute.</p><div class="bar"><i id="wbar"></i></div><div class="wrow"><span id="wline">starting container</span><span id="wpct">0%</span></div></div>`;
  document.body.appendChild(o); const t0 = Date.now();
  const iv = setInterval(() => { const el = (Date.now() - t0) / 1000, pct = Math.min(95, 95 * (1 - Math.exp(-el / 18))); $('#wbar').style.width = pct + '%'; $('#wpct').textContent = Math.floor(pct) + '%'; $('#wline').textContent = WAKE_LINES[Math.min(WAKE_LINES.length - 1, Math.floor(el / 9))] + '...'; }, 250);
  await Srv.p; clearInterval(iv); $('#wbar').style.width = '100%'; $('#wpct').textContent = '100%'; $('#wline').textContent = 'server ready'; await sleepMs(350); await FX.burst(o.querySelector('.wlogo'), 1400); o.classList.add('out'); setTimeout(() => o.remove(), 400);
}
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LANGS = { js: 'JavaScript', py: 'Python' };
const XP = { lesson: 10, guided: 25, solo: 60 };
const STAGES = ['lesson', 'guided', 'solo'];
const BLOCK_XP = XP.lesson + XP.guided + XP.solo;
const RANKS = [['Rookie', 0], ['Coder', 100], ['Hacker', 300], ['Wizard', 600], ['Architect', 1000], ['Legend', 1500]];
const S = { token: localStorage.zorpToken || null, user: localStorage.zorpUser || null, lang: null, done: {}, dash: null, view: 'landing', block: null, stage: 'lesson', idx: 0, hints: 0, solved: false, tests: null, code: null, out: null };
const authed = new Promise(r => { S._authed = r; });
var authMode = 'login';

/* ---------- api ---------- */
async function api(path, opts = {}) {
  const wt = setTimeout(() => toast('Waking the server up. This can take up to a minute the first time.'), 4000);
  let r;
  try { r = await fetch(API + path, { ...opts, headers: { 'content-type': 'application/json', ...(S.token ? { authorization: 'Bearer ' + S.token } : {}) } }); }
  catch (e) { const er = new Error('Cannot reach the server. Check your connection.'); er.status = 0; throw er; }
  finally { clearTimeout(wt); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'Request failed'); e.status = r.status; throw e; }
  return j;
}
const key = () => 'zorpState_' + S.user;
function mergeDone(a, b) { const o = JSON.parse(JSON.stringify(a || {})); for (const l in b || {}) for (const bl in b[l]) for (const s in b[l][bl]) { ((o[l] = o[l] || {})[bl] = o[l][bl] || {})[s] = true; } return o; }
function saveLocal() { if (S.lang) localStorage.zorpLang = S.lang; localStorage[key()] = JSON.stringify({ done: S.done, lang: S.lang }); }
async function sync() {
  try { const r = await api('/progress', { method: 'PUT', body: JSON.stringify({ done: S.done, prefs: { lang: S.lang } }) }); S.done = mergeDone(S.done, r.done); saveLocal(); }
  catch (e) { if (e.status === 401) return logout(true); toast('Offline: progress is saved on this device and will sync later.'); }
}
function logout(expired) {
  delete localStorage.zorpToken; delete localStorage.zorpUser; S.token = S.user = null; S.dash = null; S.done = {};
  if (expired === true) toast('Your session ended. Please log in again.');
  location.hash = '#/'; route();
}
const isDone = (b, st, l = S.lang) => !!(S.done[l] && S.done[l][b] && S.done[l][b][st]);
const blockDone = (b, l = S.lang) => STAGES.every(s => isDone(b, s, l));
const xpOf = l => { let x = 0; const d = S.done[l] || {}; for (const b in d) for (const s in d[b]) x += XP[s] || 0; return x; };
const totalXp = () => Object.keys(LANGS).reduce((a, l) => a + xpOf(l), 0);
function rankOf(x) { let i = 0; RANKS.forEach((r, k) => { if (x >= r[1]) i = k; }); const nx = RANKS[i + 1]; return { name: RANKS[i][0], i, next: nx ? nx[0] : null, from: RANKS[i][1], to: nx ? nx[1] : null, pct: nx ? Math.round(100 * (x - RANKS[i][1]) / (nx[1] - RANKS[i][1])) : 100 }; }
const unlocked = (i, l = S.lang) => i === 0 || blockDone(BLOCKS[i - 1].id, l);
function nextStep(l) { for (let i = 0; i < BLOCKS.length; i++) { const b = BLOCKS[i]; if (!unlocked(i, l)) break; const st = STAGES.find(s => !isDone(b.id, s, l)); if (st) return { b, i, st }; } return null; }
function refreshTop() {
  if (!S.user) return; const r = rankOf(totalXp()), x = document.querySelector('.xpchip b'), k = document.querySelector('.top .chip.rk');
  if (x) x.textContent = totalXp(); if (k) { k.className = 'chip rk r' + r.i; k.innerHTML = '<b>' + r.name + '</b>'; }
}
function markDone(b, st) { ((S.done[S.lang] = S.done[S.lang] || {})[b] = S.done[S.lang][b] || {})[st] = true; saveLocal(); refreshTop(); sync(); }
function toast(t, cls = '') { const d = document.createElement('div'); d.className = 'toast ' + cls; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.classList.add('gone'), 3000); setTimeout(() => d.remove(), 3500); }
function xpPop(n) { const d = document.createElement('div'); d.className = 'xppop'; d.textContent = '+' + n + ' XP'; document.body.appendChild(d); setTimeout(() => d.remove(), 1500); }

/* ---------- router ---------- */
function go(v) { location.hash = { landing: '#/', auth: '#/' + authMode, map: '#/track/' + (S.lang || 'js'), board: '#/board', dash: '#/dashboard', pick: '#/dashboard' }[v] || '#/'; }
const PROTECTED = /^\/(dashboard|track|learn|board|leaderboard)/;
let routing = 0;
async function route() {
  const my = ++routing;
  const path = (location.hash.slice(1) || '/').split('?')[0], p = path.split('/').filter(Boolean);
  if (PROTECTED.test(path) && !S.token) { S.next = path; authMode = 'login'; location.replace('#/login'); return; }
  if (PROTECTED.test(path)) { show('<div class="wrap"><div class="spin"></div></div>', 'loading'); await authed; if (my !== routing) return; if (!S.token) { location.replace('#/login'); return; } }
  if ((p[0] === 'login' || p[0] === 'signup') && S.token) { location.replace('#/dashboard'); return; }
  window.scrollTo(0, 0);
  if (/^(projects|project|p-share|duel)$/.test(p[0] || '')) return;
  if (p[0] === 'login' || p[0] === 'signup') { authMode = p[0]; return show(authView(), 'auth', bindAuth); }
  if (p[0] === 'dashboard') return dashView();
  if (p[0] === 'track') { S.classic = false; if (LANGS[p[1]]) { S.lang = p[1]; saveLocal(); Runner.warm(p[1]); } return show(mapView(), 'map'); }
  if (p[0] === 'u' && p[1]) return profileView(p[1]);
  if (p[0] === 'p' && /^\d+$/.test(p[1] || '')) return postView(p[1]);
  if (p[0] === 'board' || p[0] === 'leaderboard') return show('<div class="wrap" id="board"><div class="spin"></div></div>', 'board', boardView);
  if (p[0] === 'learn') {
    if (LANGS[p[1]]) S.lang = p[1];
    const i = BLOCKS.findIndex(b => b.id === p[2]);
    if (i < 0 || !unlocked(i)) { location.replace('#/track/' + (S.lang || 'js')); return; }
    if (window.Beats && BEATS[p[2]] && !S.classic) { S.block = p[2]; S.view = 'block'; return show(beatsShell(BLOCKS[i]), 'block', () => mountBeats(BLOCKS[i])); }
    if (S.block !== p[2] || S.view !== 'block') { S.block = p[2]; const b = BLOCKS[i]; S.stage = !isDone(b.id, 'lesson') ? 'lesson' : !isDone(b.id, 'guided') ? 'guided' : 'solo'; resetStage(); }
    return show(blockView(), 'block', bindEditor);
  }
  if (S.token && p.length && location.hash.startsWith('#/')) { location.replace('#/dashboard'); return; }
  show(landingView(), 'landing', mountLanding);
}
window.addEventListener('hashchange', route);
function show(html, view, after) {
  if (typeof unmountLanding === 'function') unmountLanding();
  S.view = view; const app = $('#app');
  app.className = 'v-' + view;
  app.innerHTML = topbar() + `<main class="page">${html}</main>` + bottomNav();
  if (after) after();
}
function topbar() {
  if (S.view === 'landing') return '';
  const l = S.lang || 'js', r = rankOf(totalXp());
  const nav = S.user ? `<nav class="tnav"><a href="#/dashboard" class="${S.view === 'dash' ? 'on' : ''}">Dashboard</a><a href="#/track/${l}" class="${S.view === 'map' || S.view === 'block' ? 'on' : ''}">Learn</a><a href="#/board" class="${S.view === 'board' ? 'on' : ''}">Leaderboard</a><a href="#/projects" class="${S.view === 'pj' ? 'on' : ''}">Projects</a></nav>` : '';
  return `<header class="top"><a class="brand" href="${S.user ? '#/dashboard' : '#/'}"><img src="logo-lockup.svg" alt="zorp" style="height:38px"></a>${nav}<div class="sp"></div>` +
    (S.user ? `<span class="chip rk r${r.i}"><b>${r.name}</b></span><span class="chip xpchip"><b>${totalXp()}</b> XP</span><a class="chip user" href="#/u/${esc(S.user)}">${avatar((S.me || {}).avatar, (S.me || {}).color, 20, avo(S.me || {}, S.user))}<span>${esc(S.user)}</span></a><button class="ghost" onclick="logout()" title="Log out">${ic('logout', 16)}</button>` : `<a class="ghostl" href="#/">Back</a>`) + `</header>`;
}
function bottomNav() {
  if (!S.user || S.view === 'landing' || S.view === 'auth') return '';
  const l = S.lang || 'js', on = v => S.view === v ? 'on' : '';
  return `<nav class="bnav"><a href="#/dashboard" class="${on('dash')}">${ic('home', 22)}Home</a><a href="#/track/${l}" class="${S.view === 'map' || S.view === 'block' ? 'on' : ''}">${ic('book', 22)}Learn</a><a href="#/board" class="${on('board')}">${ic('trophy', 22)}Ranks</a><a href="#/u/${esc(S.user)}" class="${on('profile')}">${ic('user', 22)}Me</a></nav>`;
}

/* ---------- auth ---------- */
function authView() {
  const login = authMode === 'login';
  const code = (n, t, c) => `<div class="az-line" style="--d:${n}"><i class="az-n">${n}</i><span class="az-t">${t}</span>${c ? `<em class="az-c">${c}</em>` : ''}<b class="az-ok">${ic('check', 14)}</b></div>`;
  return `<div class="az"><aside class="az-l" aria-hidden="true"><div class="az-glow g1"></div><div class="az-glow g2"></div>
  <a class="az-brand" href="#/"><img src="logo-lockup.svg" alt="zorp" style="height:40px"></a>
  <div class="az-hero"><h2>Learn to code by <span>doing it</span>.</h2><p>Short lessons, real code, instant feedback. From zero to job-ready in JavaScript and Python.</p></div>
  <div class="az-stage"><div class="az-win"><div class="az-bar"><i></i><i></i><i></i><span>loops.py</span></div>
  <div class="az-code">${code(1, '<u>for</u> i <u>in</u> range(3):', '')}${code(2, '&nbsp;&nbsp;&nbsp;&nbsp;print(i)', '# prints 0, 1, 2')}${code(3, 'total = <u>sum</u>(range(<s>1</s>, <s>4</s>))', '# 6')}</div>
  <div class="az-out">&gt; 0 1 2</div></div>
  <div class="az-chip c1">+40 XP</div><div class="az-chip c2">Block 6 cleared</div></div>
  <div class="az-proof"><div><b>16</b><span>blocks</span></div><div><b>2</b><span>languages</span></div><div><b>Free</b><span>forever</span></div></div></aside>
  <section class="az-r"><a class="az-back" href="#/">${ic('back', 16)} Back</a>
  <div class="az-form"><img src="logo-tile.svg" class="az-tile" alt=""><h1>${login ? 'Welcome back' : 'Create your account'}</h1>
  <p class="az-sub">${login ? 'Log in to pick up where you stopped.' : 'Free forever. Your progress follows you to every device.'}</p>
  <label for="u">Username</label><input id="u" autocomplete="username" maxlength="20" autocapitalize="off" spellcheck="false" placeholder="your_name">
  <label for="p">Password</label><input id="p" type="password" autocomplete="${login ? 'current-password' : 'new-password'}" placeholder="${login ? 'Your password' : 'At least 6 characters'}">
  ${login ? '' : '<p class="dim sm">3-20 letters, numbers or _. Password at least 6 characters.</p>'}
  <p class="err" id="aerr" role="alert"></p>
  <button class="primary wide" id="abtn" onclick="submitAuth()">${login ? 'Log in' : 'Sign up and play'}</button>
  <p class="swap">${login ? 'New here?' : 'Have an account?'} <a href="#/${login ? 'signup' : 'login'}">${login ? 'Create an account' : 'Log in'}</a></p></div></section></div>`;
}
function bindAuth() { $('#p').addEventListener('keydown', e => { if (e.key === 'Enter') submitAuth(); }); $('#u').addEventListener('keydown', e => { if (e.key === 'Enter') $('#p').focus(); }); $('#u').focus(); }
async function submitAuth() {
  const username = $('#u').value.trim(), password = $('#p').value;
  if (!username || !password) { $('#aerr').textContent = 'Enter a username and a password.'; return; }
  const b = $('#abtn'); b.disabled = true; b.textContent = 'One moment...'; $('#aerr').textContent = '';
  try {
    await waitServer();
    const r = await api(authMode === 'login' ? '/login' : '/signup', { method: 'POST', body: JSON.stringify({ username, password }) });
    S.token = r.token; S.user = r.username; localStorage.zorpToken = r.token; localStorage.zorpUser = r.username;
    await loadAfterLogin();
    const to = S.next && PROTECTED.test(S.next) ? S.next : '/dashboard'; S.next = null; location.hash = '#' + to; if ((location.hash.slice(1)) === to) route();
  } catch (e) { $('#aerr').textContent = e.message; b.disabled = false; b.textContent = authMode === 'login' ? 'Log in' : 'Sign up and play'; const fm = $('.az-form'); fm.classList.remove('shake'); void fm.offsetWidth; fm.classList.add('shake'); }
}
async function loadAfterLogin() {
  const local = JSON.parse(localStorage[key()] || '{}');
  S.done = local.done || {}; S.lang = local.lang || null;
  const r = await api('/progress');
  S.done = mergeDone(S.done, r.done);
  if (!S.lang && r.prefs && LANGS[r.prefs.lang]) S.lang = r.prefs.lang;
  saveLocal(); sync(); loadMe();
}
async function loadMe() { try { S.me = await api('/profile/' + encodeURIComponent(S.user)); const h = $('.top'); if (h && S.view !== 'landing') { const t = document.createElement('div'); t.innerHTML = topbar(); h.replaceWith(t.firstElementChild); } } catch (e) {} }
function startRain(c) {
  if (!c) return; const x = c.getContext('2d'); let W, H, drops; const chars = '01{}()=>;<>/+*$#zorp';
  const rs = () => { W = c.width = innerWidth; H = c.height = innerHeight; drops = Array.from({ length: Math.ceil(W / 18) }, () => Math.random() * H / 18); }; rs();
  let last = 0;
  (function draw(t) { if (!c.isConnected) return; requestAnimationFrame(draw); if (t - last < 80 || document.hidden) return; last = t; x.fillStyle = 'rgba(7,8,10,.12)'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(198,249,75,.28)'; x.font = '14px monospace'; drops.forEach((d, i) => { x.fillText(chars[Math.random() * chars.length | 0], i * 18, d * 18); if (d * 18 > H && Math.random() > .975) drops[i] = 0; drops[i]++; }); })(0);
}

/* ---------- dashboard ---------- */
async function dashView() {
  show(`<div class="wrap dash"><div class="sk sk1"></div><div class="skrow"><div class="sk"></div><div class="sk"></div><div class="sk"></div><div class="sk"></div></div><div class="sk sk2"></div></div>`, 'dash');
  let d;
  try { d = await api('/dashboard'); }
  catch (e) { if (e.status === 401) return logout(true); return show(`<div class="wrap"><div class="card errcard"><h2>Could not load your dashboard</h2><p class="dim">${esc(e.message)}</p><button class="primary" onclick="route()">Try again</button></div></div>`, 'dash'); }
  S.dash = d; if (!S.me) S.me = { ...d.profile, username: S.user }; S.done = mergeDone(S.done, d.done); if (!S.lang && d.prefs && LANGS[d.prefs.lang]) S.lang = d.prefs.lang; saveLocal();
  if (S.view !== 'dash') return;
  const x = totalXp(), rk = rankOf(x), ns = nextStep(S.lang || 'js');
  const nl = S.lang || 'js';
  const tile = (n, l, c) => `<div class="stat" style="--c:${c}"><div class="sn" data-n="${n}">0</div><div class="l">${l}</div></div>`;
  const tracks = Object.entries(LANGS).map(([l, nm]) => {
    const tiers = [1, 2, 3, 4, 5].map(t => { const bs = BLOCKS.filter(b => b.tier === t), dn = bs.filter(b => blockDone(b.id, l)).length; return `<div class="tr"><span>${TIERS[t].replace(/^Tier \d: /, '')}</span><div class="mini"><i style="width:${Math.round(100 * dn / bs.length)}%"></i></div><small>${dn}/${bs.length}</small></div>`; }).join('');
    const dn = BLOCKS.filter(b => blockDone(b.id, l)).length;
    return `<a class="card track" href="#/track/${l}"><div class="th"><h3>${nm}</h3><span class="chip"><b>${xpOf(l)}</b> XP</span></div><div class="ring" style="--p:${Math.round(100 * dn / BLOCKS.length)}"><b>${dn}</b>/${BLOCKS.length}</div>${tiers}<span class="go">${dn ? 'Continue' : 'Start'} ${ic('arrow', 14)}</span></a>`;
  }).join('');
  const act = (d.recent || []).map(a => { const b = BLOCKS.find(z => z.id === a.b); return `<li><span class="pip ${a.s}"></span><span><b>${esc(b ? b.title : a.b)}</b> <span class="dim">${LANGS[a.l] || a.l} ${a.s}</span></span><span class="dim ago">${ago(a.t)}</span><span class="xpc">+${XP[a.s] || 0}</span></li>`; }).join('');
  show(`<div class="wrap dash">
  <section class="card hero2"><div class="hl"><div class="dim sm">Welcome back</div><div class="idrow">${avatar((S.me || d.profile || {}).avatar, (S.me || d.profile || {}).color, 56, avo(S.me || d.profile || {}, S.user))}<h1>${esc(S.user)}</h1></div><div class="rankline"><span class="rbadge r${rk.i}">${rk.name}</span><span class="dim">${rk.next ? (rk.to - x) + ' XP to ' + rk.next : 'Top rank reached'}</span></div><div class="pg pgb"><i id="rkbar" style="width:0"></i></div></div>
  <div class="hr">${ns ? `<div class="dim sm">${nextStep(nl) && xpOf(nl) ? 'Continue where you left off' : 'Start here'}</div><h2>${esc(ns.b.title)}</h2><p class="dim">${LANGS[nl]} · ${ns.st === 'lesson' ? 'Lesson' : ns.st === 'guided' ? 'Guided build' : 'Solo challenge'} · +${XP[ns.st]} XP</p><a class="btn primary" href="#/learn/${nl}/${ns.b.id}">${xpOf(nl) ? 'Continue' : 'Start learning'}</a>` : `<h2>Track complete</h2><p class="dim">You cleared every block in ${LANGS[nl]}. Try the other language.</p><a class="btn primary" href="#/track/${nl === 'js' ? 'py' : 'js'}">Switch track</a>`}</div></section>
  <div class="stats">${tile(x, 'Total XP', 'var(--lime)')}${tile(d.streak || 0, 'Day streak', '#ffb347')}${tile(d.position || 0, d.position ? 'of ' + d.players + ' on the board' : 'Leaderboard rank', 'var(--cyan)')}${tile(Object.keys(LANGS).reduce((a, l) => a + BLOCKS.filter(b => blockDone(b.id, l)).length, 0), 'Blocks cleared', 'var(--ok)')}</div>
  <div id="gdhost" class="gdrow"></div><h2 class="sec2">Your tracks</h2><div class="grid2">${tracks}</div>
  <div class="grid2"><section class="card"><h2>Recent activity</h2>${act ? `<ul class="acts">${act}</ul>` : '<p class="dim">Nothing yet. Finish your first lesson and it shows up here.</p>'}</section>
  <section class="card"><h2>Leaderboard</h2><p>${d.position ? `You are <b class="lime">#${d.position}</b> out of ${d.players} players.` : 'Earn your first XP to join the board.'}</p><div class="row"><a class="btn" href="#/board">${ic('trophy', 14)} Open leaderboard</a><a class="btn" href="#/u/${esc(S.user)}">${ic('pencil', 14)} Edit profile</a></div></section></div></div>`, 'dash');
  requestAnimationFrame(() => { try { const gh = $('#gdhost'); if (gh && window.Streak) { Streak.chip(gh); Review.panel(gh, { onPick: it => { if (it.blockId && BLOCKS.some(b => b.id === it.blockId)) location.hash = '#/learn/' + S.lang + '/' + it.blockId; } }); } } catch (e) {} const rb = $('#rkbar'); if (rb) rb.style.width = rk.pct + '%'; document.querySelectorAll('.stat .sn').forEach(el => countUp(el, +el.dataset.n)); });
}
function ago(t) { const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; }
function countUp(el, to, ms = 900) { const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1 && el.isConnected) requestAnimationFrame(f); })(t0); }

const rpill = (n, i) => `<span class="rbadge sm r${i}">${esc(n || 'Rookie')}</span>`;
/* ---------- profile ---------- */
const avo = (p, u) => ({ u: u || p.username, v: p.picv, sh: p.shape, r1: p.ring1, r2: p.ring2 });
const RINGS = [['#C6F94B', '#46E3FF'], ['#ff6b9a', '#b794ff'], ['#ffb347', '#ff6b6b'], ['#46E3FF', '#4b8bff'], ['#6dffa3', '#2dd4bf'], ['#ffe14b', '#ff8a4b']];
const banCls = e => 'pbanner' + (['custom', 'img'].includes(e.banner) ? '' : ' b-' + e.banner);
const banStyle = (e, u) => e.banner === 'custom' ? `background:linear-gradient(${e.ang}deg,${e.g1},${e.g2})` : e.banner === 'img' && e.banv ? `background:#0b0f13 url(${API}/banner/${encodeURIComponent(u)}?v=${encodeURIComponent(e.banv)}) center/cover` : '';
async function profileView(name) {
  show('<div class="wrap"><div class="spin"></div></div>', 'profile');
  let p;
  try { p = await api('/profile/' + encodeURIComponent(name)); }
  catch (e) { return show(`<div class="wrap"><div class="card errcard"><h2>${e.status === 404 ? 'Player not found' : 'Could not load this profile'}</h2><p class="dim">${esc(e.message)}</p><a class="btn" href="#/board">Leaderboard</a></div></div>`, 'profile'); }
  if (S.view !== 'profile') return;
  const mine = S.user && S.user.toLowerCase() === p.username.toLowerCase();
  if (mine) S.me = p;
  S.edit = { avatar: p.avatar, color: p.color, bio: p.bio, banner: p.banner, shape: p.shape, g1: p.g1, g2: p.g2, ang: p.ang, ring1: p.ring1, ring2: p.ring2, picv: p.picv, banv: p.banv, tab: 'icons', btab: p.banner === 'custom' ? 'gradient' : p.banner === 'img' ? 'image' : 'presets', username: p.username };
  const nxt = RANKS[p.rankIdx + 1];
  show(`<div class="wrap prof" style="--pc:${p.color}"><div class="card pcard"><div class="${banCls(p)}" id="pban" style="${banStyle(p, p.username)}"></div><div class="phead"><div id="pav">${avatar(p.avatar, p.color, 96, avo(p))}</div><div class="pinfo"><h1>${esc(p.username)}</h1><div class="rankline">${rpill(p.rank, p.rankIdx)}<span class="dim">${p.xp} XP${nxt ? ' · ' + (nxt[1] - p.xp) + ' XP to ' + nxt[0] : ''}</span></div><p class="bio" id="pbio">${p.bio ? esc(p.bio) : '<span class="dim">' + (mine ? 'No bio yet. Say something about yourself.' : 'No bio yet.') + '</span>'}</p></div>${mine ? `<button class="editbtn" onclick="toggleEdit()">${ic('pencil', 14)} Edit profile</button>` : ''}</div>
  <div class="pstats"><div><b>${p.position ? '#' + p.position : '-'}</b><span>leaderboard</span></div><div><b>${p.streak}</b><span>day streak</span></div><div><b>${p.blocks.js + p.blocks.py}</b><span>blocks cleared</span></div><div><b>${p.xpByLang.js}</b><span>JS XP</span></div><div><b>${p.xpByLang.py}</b><span>Python XP</span></div></div></div>
  ${mine ? editorHtml() : ''}
  <div class="card feed"><h2>Milestones</h2><div id="feed"><div class="spin sm"></div></div></div>
  <p><a href="#/board" class="btn">${ic('trophy', 14)} Leaderboard</a></p></div>`, 'profile');
  loadFeed(p.username);
}
function editorHtml() {
  const sec = (id, tabs) => `<div class="tabs2" id="${id}">${tabs.map(([k, l]) => `<button type="button" data-t="${k}" onclick="${id === 'avt' ? 'avTab' : 'banTab'}('${k}')">${l}</button>`).join('')}</div>`;
  return `<div class="card editor2" id="ed" hidden><h2>Customize</h2>
  <label>avatar</label>${sec('avt', [['icons', 'Icons'], ['pixel', 'Pixel'], ['pic', 'Picture']])}<div class="avgrid" id="avg"></div>
  <label>color</label><div class="colrow" id="cols">${COLORS.map(c => `<button type="button" class="sw" data-c="${c}" style="background:${c}" onclick="pickCol('${c}')" aria-label="color"></button>`).join('')}</div>
  <label>avatar shape</label><div class="row" id="shp"><button type="button" data-s="squircle" onclick="pickShape('squircle')">Rounded</button><button type="button" data-s="circle" onclick="pickShape('circle')">Circle</button></div>
  <label>glowing border</label><div class="colrow" id="rings"><button type="button" class="ringb" data-r="off" onclick="pickRing(-1)">Off</button>${RINGS.map((r, i) => `<button type="button" class="ringb" data-r="${i}" style="background:linear-gradient(135deg,${r[0]},${r[1]});box-shadow:0 0 12px ${r[0]}88" onclick="pickRing(${i})" aria-label="glow"></button>`).join('')}<span class="cpick"><input type="color" id="r1" oninput="setRing()" title="Glow color 1"><input type="color" id="r2" oninput="setRing()" title="Glow color 2"></span></div>
  <label>banner <span class="dim sm">(shown at 1200 × 300 px, 4:1)</span></label>${sec('bnt', [['presets', 'Themes'], ['gradient', 'Gradient'], ['image', 'Image']])}
  <div id="bp-presets" class="banrow">${BANNERS.map(b => `<button type="button" class="ban b-${b}" data-b="${b}" onclick="pickBan('${b}')"><span>${b}</span></button>`).join('')}</div>
  <div id="bp-gradient" hidden><div class="gradprev" id="gprev"></div><div class="row gctl"><label class="inl">Start <input type="color" id="g1" oninput="setGrad()"></label><label class="inl">End <input type="color" id="g2" oninput="setGrad()"></label><label class="inl grow">Angle <input type="range" id="gang" min="0" max="360" oninput="setGrad()"><span id="gangv" class="dim sm"></span></label></div></div>
  <div id="bp-image" hidden><div class="upl"><div class="bupv" id="bupv"></div><div><p class="dim sm">JPEG, PNG, WebP or GIF, up to 8 MB. You crop it to 4:1 and it is saved at 1200 × 300 px.</p><input type="file" id="bfile" accept="image/jpeg,image/png,image/webp,image/gif" hidden onchange="pickFile(this,'banner')"><div class="row"><button type="button" class="primary" onclick="$('#bfile').click()">${ic('upload', 14)} Choose banner</button><button type="button" id="bdel" onclick="delMedia('banner')">${ic('trash', 14)} Remove</button></div></div></div></div>
  <label>bio <span class="dim sm" id="bcount"></span></label><textarea id="bioin" maxlength="140" rows="3" placeholder="Tell people about yourself (140 characters)"></textarea><p class="err" id="perr"></p><div class="row"><button class="primary" id="psave" onclick="saveProfile()">Save profile</button><button onclick="toggleEdit()">Cancel</button></div></div>`;
}
function toggleEdit() {
  const ed = $('#ed'); if (!ed) return; ed.hidden = !ed.hidden;
  if (!ed.hidden) { $('#bioin').value = S.edit.bio || ''; $('#bioin').oninput = () => { S.edit.bio = $('#bioin').value; $('#bcount').textContent = S.edit.bio.length + '/140'; $('#pbio').textContent = S.edit.bio || ''; }; $('#bioin').oninput(); markEdit(); ed.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
}
function avTab(t) { S.edit.tab = t; markEdit(); }
function banTab(t) { S.edit.btab = t; if (t === 'gradient') S.edit.banner = 'custom'; else if (t === 'image' && S.edit.banv) S.edit.banner = 'img'; else if (t === 'presets' && ['custom', 'img'].includes(S.edit.banner)) S.edit.banner = 'grid'; markEdit(); }
function markEdit() {
  const e = S.edit, g = $('#avg'); if (!g) return;
  document.querySelectorAll('#avt button').forEach(b => b.classList.toggle('on', b.dataset.t === e.tab));
  document.querySelectorAll('#bnt button').forEach(b => b.classList.toggle('on', b.dataset.t === e.btab));
  if (e.tab === 'icons') g.innerHTML = AVATARS.map(a => `<button type="button" class="avb ${e.avatar === a ? 'on' : ''}" onclick="pickAv('${a}')">${ic(a, 26)}</button>`).join('');
  else if (e.tab === 'pixel') g.innerHTML = PIXELS.map(a => `<button type="button" class="avb ${e.avatar === a ? 'on' : ''}" onclick="pickAv('${a}')">${pixSvg(a, 30)}</button>`).join('');
  else g.innerHTML = `<div class="upl"><div class="upv">${e.picv ? avatar('pic', e.color, 72, { u: e.username, v: e.picv, sh: e.shape, r1: e.ring1, r2: e.ring2 }) : '<span class="dim sm">No picture yet</span>'}</div><div><p class="dim sm">JPEG, PNG, WebP or GIF, up to 8 MB. You crop it square and it is saved at 256 × 256 px.</p><input type="file" id="pfile" accept="image/jpeg,image/png,image/webp,image/gif" hidden onchange="pickFile(this,'avatar')"><div class="row"><button type="button" class="primary" onclick="$('#pfile').click()">${ic('upload', 14)} Choose picture</button>${e.picv ? `<button type="button" onclick="delMedia('avatar')">${ic('trash', 14)} Remove</button>` : ''}</div></div></div>`;
  ['presets', 'gradient', 'image'].forEach(k => { $('#bp-' + k).hidden = k !== e.btab; });
  document.querySelectorAll('.sw').forEach(b => b.classList.toggle('on', b.dataset.c === e.color));
  document.querySelectorAll('.ban').forEach(b => b.classList.toggle('on', b.dataset.b === e.banner));
  document.querySelectorAll('#shp button').forEach(b => b.classList.toggle('on', b.dataset.s === e.shape));
  const ri = RINGS.findIndex(r => r[0] === e.ring1 && r[1] === e.ring2);
  document.querySelectorAll('.ringb').forEach(b => b.classList.toggle('on', b.dataset.r === 'off' ? !e.ring1 : +b.dataset.r === ri));
  $('#r1').value = e.ring1 || RINGS[0][0]; $('#r2').value = e.ring2 || RINGS[0][1];
  $('#g1').value = e.g1; $('#g2').value = e.g2; $('#gang').value = e.ang; $('#gangv').textContent = e.ang + '°';
  $('#bupv').innerHTML = e.banv ? `<div class="bimg" style="background:#0b0f13 url(${API}/banner/${encodeURIComponent(e.username)}?v=${encodeURIComponent(e.banv)}) center/cover"></div><span class="dim sm">1200 × 300 px</span>` : '<span class="dim sm">No banner image yet</span>';
  $('#bdel').hidden = !e.banv;
  preview();
}
function preview() {
  const e = S.edit;
  $('#pav').innerHTML = avatar(e.avatar, e.color, 96, { u: e.username, v: e.picv, sh: e.shape, r1: e.ring1, r2: e.ring2 });
  const b = $('#pban'); b.className = banCls(e); b.setAttribute('style', banStyle(e, e.username));
  $('#gprev').style.background = `linear-gradient(${e.ang}deg,${e.g1},${e.g2})`;
  $('.prof').style.setProperty('--pc', e.color);
}
function pickAv(a) { S.edit.avatar = a; markEdit(); }
function pickCol(c) { S.edit.color = c; markEdit(); }
function pickBan(b) { S.edit.banner = b; markEdit(); }
function pickShape(x) { S.edit.shape = x; markEdit(); }
function pickRing(i) { if (i < 0) { S.edit.ring1 = ''; S.edit.ring2 = ''; } else { S.edit.ring1 = RINGS[i][0]; S.edit.ring2 = RINGS[i][1]; } markEdit(); }
function setRing() { S.edit.ring1 = $('#r1').value; S.edit.ring2 = $('#r2').value; document.querySelectorAll('.ringb').forEach(b => b.classList.remove('on')); preview(); }
function setGrad() { const e = S.edit; e.g1 = $('#g1').value; e.g2 = $('#g2').value; e.ang = +$('#gang').value; e.banner = 'custom'; $('#gangv').textContent = e.ang + '°'; document.querySelectorAll('.ban').forEach(b => b.classList.remove('on')); preview(); }

/* ---- crop ---- */
function openCrop(file, o) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error('That file is not a readable picture.')); };
    im.onload = () => {
      const W = Math.min(o.w, window.innerWidth - 60), H = Math.round(W * o.outH / o.outW), iw = im.naturalWidth, ih = im.naturalHeight;
      const cover = Math.max(W / iw, H / ih); let z = 1, cx = iw / 2, cy = ih / 2;
      const m = document.createElement('div'); m.className = 'modal';
      m.innerHTML = `<div class="mcard"><h3>${o.title}</h3><p class="dim sm">Drag to move, slide to zoom. Result: <b>${o.outW} × ${o.outH} px</b> (${o.ratio}).</p><div class="cropw ${o.round || ''}" style="width:${W}px;height:${H}px"><canvas width="${W}" height="${H}"></canvas><i class="cropf ${o.round || ''}"></i></div><input type="range" class="zoom" min="1" max="4" step="0.01" value="1"><p class="err" id="cerr"></p><div class="row"><button class="primary" id="capply">Apply</button><button id="ccancel">Cancel</button></div></div>`;
      document.body.appendChild(m);
      const cv = m.querySelector('canvas'), x = cv.getContext('2d');
      const rect = () => { const sc = cover * z, sw = W / sc, sh = H / sc; cx = Math.min(Math.max(cx, sw / 2), iw - sw / 2); cy = Math.min(Math.max(cy, sh / 2), ih - sh / 2); return [cx - sw / 2, cy - sh / 2, sw, sh, sc]; };
      const draw = () => { const [sx, sy, sw, sh] = rect(); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.drawImage(im, sx, sy, sw, sh, 0, 0, W, H); };
      draw();
      let drag = null;
      cv.onpointerdown = ev => { drag = [ev.clientX, ev.clientY]; cv.setPointerCapture(ev.pointerId); };
      cv.onpointermove = ev => { if (!drag) return; const sc = cover * z; cx -= (ev.clientX - drag[0]) / sc; cy -= (ev.clientY - drag[1]) / sc; drag = [ev.clientX, ev.clientY]; draw(); };
      cv.onpointerup = cv.onpointercancel = () => { drag = null; };
      cv.onwheel = ev => { ev.preventDefault(); z = Math.min(4, Math.max(1, z - ev.deltaY / 600)); m.querySelector('.zoom').value = z; draw(); };
      m.querySelector('.zoom').oninput = ev => { z = +ev.target.value; draw(); };
      const close = () => { URL.revokeObjectURL(url); m.remove(); };
      m.querySelector('#ccancel').onclick = () => { close(); no(new Error('')); };
      m.querySelector('#capply').onclick = () => {
        const [sx, sy, sw, sh] = rect(); let ow = o.outW, oh = o.outH, q = .9;
        const go = () => { const c = document.createElement('canvas'); c.width = ow; c.height = oh; const g = c.getContext('2d'); g.fillStyle = '#0b0f13'; g.fillRect(0, 0, ow, oh); g.drawImage(im, sx, sy, sw, sh, 0, 0, ow, oh);
          c.toBlob(b => {
            if (!b) { m.querySelector('#cerr').textContent = 'Could not process that picture.'; return; }
            if (b.size > o.max && q > .4) { q -= .1; return go(); }
            if (b.size > o.max && ow > o.outW * .6) { ow = Math.round(ow * .8); oh = Math.round(oh * .8); q = .8; return go(); }
            if (b.size > o.max) { m.querySelector('#cerr').textContent = 'Picture is too detailed. Try another one.'; return; }
            const fr = new FileReader(); fr.onload = () => { close(); ok(String(fr.result).split(',')[1]); }; fr.readAsDataURL(b);
          }, 'image/jpeg', q); };
        go();
      };
    };
    im.src = url;
  });
}
async function pickFile(inp, kind) {
  const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return; $('#perr').textContent = '';
  if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) return void ($('#perr').textContent = 'Only JPEG, PNG, WebP or GIF pictures.');
  if (f.size > 8 * 1024 * 1024) return void ($('#perr').textContent = 'That file is over 8 MB.');
  try {
    const data = await openCrop(f, kind === 'avatar' ? { title: 'Crop your picture', w: 320, outW: 256, outH: 256, ratio: '1:1', max: 48000, round: S.edit.shape === 'circle' ? 'circ' : 'sq' } : { title: 'Crop your banner', w: 640, outW: 1200, outH: 300, ratio: '4:1', max: 150000 });
    const r = await api('/media/' + kind, { method: 'POST', body: JSON.stringify({ data }) });
    if (kind === 'avatar') { S.edit.picv = r.v; S.edit.avatar = 'pic'; } else { S.edit.banv = r.v; S.edit.banner = 'img'; S.edit.btab = 'image'; }
    markEdit(); toast((kind === 'avatar' ? 'Picture' : 'Banner') + ' uploaded. Press Save profile to keep your look.');
  } catch (e) { if (e.status === 401) return logout(true); if (e.message) $('#perr').textContent = e.message; }
}
async function delMedia(kind) {
  try { await api('/media/' + kind, { method: 'DELETE' }); if (kind === 'avatar') { S.edit.picv = null; if (S.edit.avatar === 'pic') S.edit.avatar = 'terminal'; } else { S.edit.banv = null; if (S.edit.banner === 'img') S.edit.banner = 'grid'; } markEdit(); toast('Removed'); }
  catch (e) { $('#perr').textContent = e.message; }
}
async function saveProfile() {
  const b = $('#psave'), e = S.edit; b.disabled = true; b.textContent = 'Saving...'; $('#perr').textContent = '';
  try { await api('/profile', { method: 'PUT', body: JSON.stringify({ avatar: e.avatar, color: e.color, bio: e.bio, banner: e.banner, shape: e.shape, g1: e.g1, g2: e.g2, ang: e.ang, ring1: e.ring1, ring2: e.ring2 }) }); await loadMe(); toast('Profile saved'); profileView(S.user); }
  catch (er) { if (er.status === 401) return logout(true); $('#perr').textContent = er.message; b.disabled = false; b.textContent = 'Save profile'; }
}

/* ---- milestones feed ---- */
S.pm = {};
function postText(p) {
  const [a, b] = String(p.text).split(':');
  if (p.kind === 'block') { const k = BLOCKS.find(z => z.id === b); return `Cleared <b>${esc(k ? k.title : b)}</b> <span class="dim">· ${esc(LANGS[a] || a)}</span>`; }
  if (p.kind === 'rank') return `Reached the rank <b>${esc((RANKS[+a] || ['?'])[0])}</b>`;
  return `<b>${esc(a)}-day</b> coding streak`;
}
const postIcon = k => k === 'block' ? 'medal' : k === 'rank' ? 'crown' : 'flame';
function postCard(id) {
  const m = S.pm[id], p = m.post;
  const cm = m.open ? `<div class="cmts">${(m.comments || []).map(c => `<div class="cm">${avatar(c.avatar, c.color, 26, { u: c.username, v: c.picv, sh: c.shape, r1: c.ring1, r2: c.ring2 })}<div class="cb"><a href="#/u/${esc(c.username)}"><b>${esc(c.username)}</b></a> <span class="dim sm">${ago(c.at)}</span>${c.canDel ? ` <button class="lnk" onclick="delCmt(${c.id},${id})">delete</button>` : ''}<div>${esc(c.text)}</div></div></div>`).join('') || '<p class="dim sm">No comments yet.</p>'}${S.token ? `<div class="cin"><input id="ci${id}" maxlength="200" placeholder="Write a comment" onkeydown="if(event.key==='Enter')sendCmt(${id})"><button class="primary" onclick="sendCmt(${id})">Post</button></div>` : '<p class="dim sm"><a href="#/login">Log in</a> to comment.</p>'}</div>` : '';
  return `<div class="post" id="post${id}"><div class="pico">${ic(postIcon(p.kind), 20)}</div><div class="pbody"><div class="ptxt">${postText(p)}</div><div class="dim sm">${ago(p.at)}</div><div class="pact"><button class="${p.liked ? 'liked' : ''}" onclick="likePost(${id})">${ic('heart', 16)} <span>${p.likes}</span></button><button onclick="togglePc(${id})">${ic('chat', 16)} <span>${p.comments}</span></button><button onclick="sharePost(${id})">${ic('share', 16)} Share</button></div>${cm}</div></div>`;
}
function rePost(id) { const el = $('#post' + id); if (el) el.outerHTML = postCard(id); }
async function loadFeed(name) {
  try {
    const r = await api('/posts/' + encodeURIComponent(name)); if (S.view !== 'profile' || !$('#feed')) return;
    S.pm = {}; r.posts.forEach(p => S.pm[p.id] = { post: p, open: false, comments: null });
    $('#feed').innerHTML = r.posts.map(p => postCard(p.id)).join('') || '<p class="dim">No milestones yet. Clear a block to post the first one.</p>';
  } catch (e) { if ($('#feed')) $('#feed').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}
function needLogin() { toast('Log in to do that'); return false; }
async function likePost(id) {
  if (!S.token) return needLogin();
  try { const r = await api('/like/' + id, { method: 'POST' }); const p = S.pm[id].post; p.liked = r.liked; p.likes = r.likes; rePost(id); } catch (e) { if (e.status === 401) return logout(true); toast(e.message); }
}
async function togglePc(id) {
  const m = S.pm[id]; m.open = !m.open;
  if (m.open && !m.comments) { try { m.comments = (await api('/post/' + id)).comments; } catch (e) { m.open = false; return toast(e.message); } }
  rePost(id);
}
async function sendCmt(id) {
  const i = $('#ci' + id), t = i && i.value.trim(); if (!t) return;
  try { await api('/comment/' + id, { method: 'POST', body: JSON.stringify({ text: t }) }); const r = await api('/post/' + id); S.pm[id].comments = r.comments; S.pm[id].post = r.post; rePost(id); }
  catch (e) { if (e.status === 401) return logout(true); toast(e.message); }
}
async function delCmt(cid, id) { try { await api('/comment/' + cid, { method: 'DELETE' }); const r = await api('/post/' + id); S.pm[id].comments = r.comments; S.pm[id].post = r.post; rePost(id); } catch (e) { toast(e.message); } }
async function sharePost(id) {
  const url = location.origin + location.pathname + '#/p/' + id, p = S.pm[id].post;
  const txt = `${p.username} on Zorp`;
  if (navigator.share) { try { await navigator.share({ title: 'Zorp', text: txt, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { prompt('Copy this link', url); }
}
async function postView(id) {
  show('<div class="wrap"><div class="spin"></div></div>', 'post');
  try {
    const r = await api('/post/' + id); if (S.view !== 'post') return;
    S.pm = {}; S.pm[r.post.id] = { post: r.post, comments: r.comments, open: true };
    const pr = r.post.profile;
    show(`<div class="wrap prof"><div class="card"><a class="pl" href="#/u/${esc(r.post.username)}">${avatar(pr.avatar, pr.color, 44, avo(pr, r.post.username))}<b>${esc(r.post.username)}</b></a><div class="feed" style="margin-top:14px">${postCard(r.post.id)}</div></div><p><a class="btn" href="#/u/${esc(r.post.username)}">View profile</a> <a class="btn" href="#/board">${ic('trophy', 14)} Leaderboard</a></p></div>`, 'post');
  } catch (e) { show(`<div class="wrap"><div class="card errcard"><h2>${e.status === 404 ? 'Post not found' : 'Could not load this post'}</h2><p class="dim">${esc(e.message)}</p><a class="btn" href="#/board">Leaderboard</a></div></div>`, 'post'); }
}

/* ---------- map ---------- */
function mapView() {
  const l = S.lang || 'js', done = BLOCKS.filter(b => blockDone(b.id, l)).length, cur = nextStep(l);
  let h = `<div class="wrap"><div class="maphead"><div><h1>${LANGS[l]} track</h1><p class="dim">${done} of ${BLOCKS.length} blocks cleared · ${xpOf(l)} XP</p></div><div class="tabs">${Object.entries(LANGS).map(([k, v]) => `<a class="tab ${k === l ? 'on' : ''}" href="#/track/${k}">${v}</a>`).join('')}</div></div><div class="pg pgb"><i style="width:${Math.round(100 * done / BLOCKS.length)}%"></i></div>`;
  for (const t of [1, 2, 3, 4, 5]) {
    h += `<h2 class="tier">${TIERS[t]}</h2><div class="nodes">`;
    BLOCKS.forEach((b, i) => {
      if (b.tier !== t) return;
      const un = unlocked(i, l), full = blockDone(b.id, l), isCur = cur && cur.b.id === b.id;
      h += `<${un ? 'a href="#/learn/' + l + '/' + b.id + '"' : 'div'} class="node ${full ? 'full' : ''} ${!un ? 'lk' : ''} ${isCur ? 'cur' : ''}"><div class="nn">${full ? ic('check', 22) : un ? i + 1 : ic('lock', 20)}</div><div class="nt"><b>${esc(b.title)}</b><span class="dim">${esc(b.blurb)}</span><div class="pips">${STAGES.map(s => `<i class="${isDone(b.id, s, l) ? 'd' : ''}" title="${s}"></i>`).join('')}</div></div><span class="ngo">${!un ? 'Locked' : full ? 'Replay' : isCur ? 'Continue' : 'Start'}</span></${un ? 'a' : 'div'}>`;
    });
    h += `</div>`;
  }
  return h + `</div>`;
}
async function boardView() {
  const tab = S.boardLang || 'all'; let rows = [], err = '';
  try { rows = (await api('/leaderboard?lang=' + tab)).rows; } catch (e) { err = e.message; }
  if (S.view !== 'board') return;
  $('#board').innerHTML = `<h1>Leaderboard</h1><div class="tabs">${['all', ...Object.keys(LANGS)].map(k => `<button class="tab ${k === tab ? 'on' : ''}" onclick="S.boardLang='${k}';boardView()">${k === 'all' ? 'All' : LANGS[k]}</button>`).join('')}</div>
  ${err ? `<div class="card errcard"><p class="err">${esc(err)}</p><button onclick="boardView()">Retry</button></div>` : `<div class="card board"><table>${rows.map((r, i) => `<tr class="${r.username === S.user ? 'me' : ''}" style="--d:${i * 40}ms"><td class="pos">${i < 3 ? `<span class="medal m${i}">${ic('medal', 22)}</span>` : i + 1}</td><td><a class="pl" href="#/u/${esc(r.username)}">${avatar(r.avatar, r.color, 32, avo(r))}<b>${esc(r.username)}</b></a> ${rpill(r.rank, r.rankIdx)}${r.username === S.user ? ' <span class="you">you</span>' : ''}</td><td class="xr">${r.xp} XP</td></tr>`).join('') || '<tr><td colspan=3 class="dim">No scores yet. Be first.</td></tr>'}</table></div>`}
  <p class="dim sm">XP is calculated by the server from finished steps.</p>`;
}

/* ---------- block ---------- */
const blk = () => BLOCKS.find(b => b.id === S.block);
function resetStage() { S.sheet = false; S.idx = 0; S.hints = 0; S.solved = false; S.out = null; S.tests = null; S.code = null; }
function setStage(st) {
  const b = blk();
  if (st === 'guided' && !isDone(b.id, 'lesson')) return toast('Finish the lesson first.');
  if (st === 'solo' && !isDone(b.id, 'guided')) return toast('Finish the guided build first.');
  S.stage = st; resetStage(); show(blockView(), 'block', bindEditor);
}
function initialCode() {
  const b = blk(), l = S.lang;
  if (S.stage === 'lesson') return b.lesson[S.idx].ex[l];
  if (S.stage === 'guided') return b.guided.slice(0, S.idx + 1).map(g => g.add[l]).join('\n\n');
  return b.solo.start[l];
}
function blockView() {
  const b = blk(), bi = BLOCKS.indexOf(b);
  if (S.code == null) S.code = initialCode();
  const tabs = STAGES.map(s => { const lock = (s === 'guided' && !isDone(b.id, 'lesson')) || (s === 'solo' && !isDone(b.id, 'guided')); return `<button class="tab ${S.stage === s ? 'on' : ''} ${lock ? 'lock' : ''}" onclick="setStage('${s}')">${isDone(b.id, s) ? ic('check', 14) + ' ' : lock ? ic('lock', 14) + ' ' : ''}${s}</button>`; }).join('');
  let left = '', n = 1, i = S.idx, actions = '';
  if (S.stage === 'lesson') {
    const sc = b.lesson[S.idx]; n = b.lesson.length;
    left = `<div class="kick">Lesson · screen ${S.idx + 1} of ${n}</div><h2>${esc(sc.title)}</h2><p>${pyN(sc.body)}</p><p class="dim sm">Press Run, then change the code and run it again.</p>`;
    actions = `<button class="primary" onclick="run()">${ic('play', 14)} Run</button><button onclick="resetCode()">${ic('reset', 14)} Reset</button><div class="sp"></div>${S.idx > 0 ? `<button onclick="step(-1)">Back</button>` : ''}<button class="primary" onclick="step(1)">${S.idx === n - 1 ? 'Finish lesson' : 'Next'}</button>`;
  } else if (S.stage === 'guided') {
    const g = b.guided[S.idx]; n = b.guided.length;
    left = `<div class="kick">Guided build · step ${S.idx + 1} of ${n}</div><h2>${esc(g.title)}</h2><p>${pyN(g.text)}</p>${hintHtml(g.hints)}<p><button onclick="hint(${g.hints.length})" ${S.hints >= g.hints.length ? 'disabled' : ''}>${ic('bulb', 14)} Hint ${S.hints}/${g.hints.length}</button></p>`;
    actions = `<button class="primary" onclick="check()">${ic('check', 14)} Check</button><button onclick="run()">${ic('play', 14)} Run</button><button onclick="resetCode()">${ic('reset', 14)} Reset</button><div class="sp"></div>${S.solved ? `<button class="primary pulse" onclick="step(1)">${S.idx === n - 1 ? 'Finish build' : 'Next step'}</button>` : ''}`;
  } else {
    const so = b.solo; n = 1;
    left = `<div class="kick">Solo challenge · random tests every run</div><h2>${esc(b.title)}</h2><p>${pyN(so.text)}</p>${hintHtml(so.hints)}<p><button onclick="hint(${so.hints.length})" ${S.hints >= so.hints.length ? 'disabled' : ''}>${ic('bulb', 14)} Hint ${S.hints}/${so.hints.length}</button></p>` + (S.solved ? learnedHtml(b, bi) : '');
    actions = `<button class="primary" onclick="check()">${ic('bolt', 14)} Run tests</button><button onclick="run()">${ic('play', 14)} Run</button><button onclick="resetCode()">${ic('reset', 14)} Reset</button>`;
  }
  if (S.stage !== 'lesson') left += sheetHtml(b);
  const pct = S.stage === 'solo' ? (S.solved ? 100 : 0) : Math.round(100 * (S.idx + (S.stage === 'guided' && S.solved ? 1 : 0)) / n);
  return `<div class="wrap blockw"><div class="crumbs"><a href="#/track/${S.lang}">${ic('back', 14)} ${LANGS[S.lang]} track</a><span class="dim">Block ${bi + 1} · ${esc(b.title)}</span></div><div class="tabs">${tabs}</div><div class="pg"><i style="width:${pct}%"></i></div><div class="split"><div class="card lessonc">${left}</div><div class="work">
  <div class="editor"><div class="gutter" id="gut"></div><div class="ecode"><pre class="hl" id="hl" aria-hidden="true"></pre><textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="code editor"></textarea></div></div>
  <div class="row acts2">${actions}</div><div class="out" id="out">${S.out || '<span class="dim">Output appears here. Ctrl+Enter runs your code.</span>'}</div></div></div></div>`;
}
function toggleSheet() { S.sheet = !S.sheet; show(blockView(), 'block', bindEditor); }
function sheetHtml(b) {
  return `<p><button onclick="toggleSheet()">${ic('bulb', 14)} ${S.sheet ? 'Hide' : 'Show'} lesson cheat sheet</button></p>` + (S.sheet ? `<div class="sheet">${b.lesson.map(sc => `<div class="shi"><b>${esc(sc.title)}</b><pre>${esc(sc.ex[S.lang])}</pre></div>`).join('')}</div>` : '');
}
function hint(max) { S.hints = Math.min(S.hints + 1, max); show(blockView(), 'block', bindEditor); }
const JSONLY = /^(isNaN|localeCompare|toFixed|parseInt|parseFloat|forEach|indexOf|JavaScript|TypeScript|toUpperCase|toLowerCase|startsWith|endsWith|charAt|findIndex|toString|isArray|getElementById|querySelector|addEventListener|setTimeout|JSON|NaN)$/;
function pyN(t) { return S.lang === 'py' ? String(t).replace(/\b[a-z]+(?:[A-Z][a-z0-9]*)+\b/g, w => JSONLY.test(w) ? w : w.replace(/[A-Z]/g, c => '_' + c.toLowerCase())) : t; }
const hintHtml = h => h.slice(0, S.hints).map(x => `<div class="hint">${esc(pyN(x))}</div>`).join('');
function learnedHtml(b, bi) {
  const nx = BLOCKS[bi + 1];
  return `<h2 class="ok">Block cleared</h2><div class="learned"><b>What you learned</b><ul>${b.learned.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><b>A clean solution to compare with yours:</b><pre class="sol">${esc(b.solo.ref[S.lang])}</pre><div class="row"><a class="btn" href="#/track/${S.lang}">Back to map</a>${nx ? `<a class="btn primary" href="#/learn/${S.lang}/${nx.id}">Next: ${esc(nx.title)} ${ic('arrow', 14)}</a>` : `<a class="btn primary" href="#/dashboard">Dashboard</a>`}</div>`;
}
/* syntax highlight overlay */
const KW = { js: 'let const var function return if else for while of in new true false null undefined break continue switch case class typeof', py: 'def return if elif else for while in not and or True False None break continue import from class lambda pass is range' };
function hlCode(src, lang) {
  const kw = new Set(KW[lang].split(' ')); const re = lang === 'py' ? /(#.*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(_{2,})/g : /(\/\/.*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(_{2,})/g;
  let o = '', last = 0, m;
  while ((m = re.exec(src))) { o += esc(src.slice(last, m.index)); last = re.lastIndex; const t = esc(m[0]); o += m[1] ? `<i class="c">${t}</i>` : m[2] ? `<i class="s">${t}</i>` : m[3] ? `<i class="n">${t}</i>` : m[5] ? `<i class="b">${t}</i>` : kw.has(m[4]) ? `<i class="k">${t}</i>` : t; }
  return o + esc(src.slice(last)) + '\n';
}
function bindEditor() {
  const t = $('#code'), g = $('#gut'), h = $('#hl'); if (!t) return;
  t.value = S.code;
  const upd = () => { S.code = t.value; g.textContent = t.value.split('\n').map((_, i) => i + 1).join('\n'); h.innerHTML = hlCode(t.value, S.lang); };
  t.addEventListener('input', () => { upd(); if (S.stage !== 'lesson' && S.solved) { S.solved = false; } });
  const sc = () => { h.style.transform = `translate(${-t.scrollLeft}px,${-t.scrollTop}px)`; g.style.transform = `translateY(${-t.scrollTop}px)`; };
  t.addEventListener('scroll', sc);
  t.addEventListener('keydown', e => {
    if (e.key === 'Tab') { e.preventDefault(); t.setRangeText('    ', t.selectionStart, t.selectionEnd, 'end'); upd(); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    else if (e.key === 'Enter' && t.selectionStart === t.selectionEnd) {
      e.preventDefault(); const p = t.selectionStart, before = t.value.slice(0, p), ln = before.slice(before.lastIndexOf('\n') + 1), ind = /^\s*/.exec(ln)[0];
      const more = /[{:\[(]\s*$/.test(ln) ? '    ' : ''; t.setRangeText('\n' + ind + more, p, p, 'end'); upd();
    }
  });
  upd();
}
function resetCode() { S.code = initialCode(); S.out = null; show(blockView(), 'block', bindEditor); }
async function ready() { if (S.lang === 'py') { setOut('<span class="dim">Loading Python (first time takes a few seconds)...</span>'); await Runner.warm('py'); } }
function setOut(h) { S.out = h; const o = $('#out'); if (o) o.innerHTML = h; }
async function run() {
  await ready(); setOut('<span class="dim">Running...</span>');
  const r = await Runner.run(S.lang, S.code);
  let h = r.out ? `<div class="t">output</div>${esc(r.out)}` : '';
  if (r.error) h += `<div class="err">${esc(r.error)}</div>` + (friendlyError(S.lang, r.error) ? `<div class="hint">${esc(friendlyError(S.lang, r.error))}</div>` : '');
  setOut(h || '<span class="dim">(no output)</span>');
}
async function check() {
  const b = blk(), l = S.lang;
  const checks = S.stage === 'guided' ? stepChecks(b.guided[S.idx], l) : (S.tests = soloChecks(b, l));
  await ready(); setOut('<span class="dim">Running the tests...</span>');
  const r = await Runner.run(l, S.code, checks.map(c => c.expr));
  if (r.error) { S.solved = false; return setOut(`<div class="err">${esc(r.error)}</div>` + (friendlyError(l, r.error) ? `<div class="hint">${esc(friendlyError(l, r.error))}</div>` : '')); }
  let pass = 0, h = '';
  checks.forEach((c, k) => {
    const x = r.results[k], ok = x && x.ok && same(x.v, c.expect); if (ok) pass++;
    const got = !x ? '?' : x.ok ? (x.v === null ? 'nothing (did you return it?)' : JSON.stringify(x.v)) : x.e;
    h += `<div class="test ${ok ? 'ok' : 'err'}" style="--d:${k * 90}ms"><span class="tk">${ok ? ic('check', 14) : ic('x', 14)}</span> <code>${esc(c.expr)}</code>${ok ? '' : `<div class="why">expected ${esc(JSON.stringify(c.expect))}, got ${esc(got)}</div>`}</div>`;
  });
  const all = pass === checks.length;
  h = `<div class="t ${all ? 'ok' : ''}">${pass}/${checks.length} tests passed</div>` + h;
  S.out = h; S.solved = all;
  if (!all) { setOut(h); $('#out').classList.remove('shake'); void $('#out').offsetWidth; $('#out').classList.add('shake'); return; }
  if (S.stage === 'solo') { levelComplete(b); }
  else { show(blockView(), 'block', bindEditor); }
}
function step(d) {
  const b = blk();
  const again = () => show(blockView(), 'block', bindEditor);
  if (S.stage === 'lesson') {
    if (S.idx + d >= b.lesson.length) { if (!isDone(b.id, 'lesson')) { markDone(b.id, 'lesson'); xpPop(XP.lesson); } return setStage('guided'); }
    S.idx += d; S.code = null; S.out = null; return again();
  }
  if (S.stage === 'guided') {
    if (!S.solved) return toast('Run Check and pass it first.');
    if (S.idx + d >= b.guided.length) { if (!isDone(b.id, 'guided')) { markDone(b.id, 'guided'); xpPop(XP.guided); } return setStage('solo'); }
    S.code += '\n\n' + b.guided[S.idx + d].add[S.lang]; S.idx += d; S.hints = 0; S.solved = false; S.out = null; again();
  }
}
/* level complete */
const inBeats = b => !!(window.Beats && BEATS[b.id] && !S.classic);
function beatsShell(b) {
  const bi = BLOCKS.indexOf(b);
  return `<div class="wrap bshell"><div class="crumbs"><a href="#/track/${S.lang}" class="dim">${ic('back', 14)} ${LANGS[S.lang] || ''} track</a><span class="dim">Block ${bi + 1} · ${esc(b.title)} <button class="ghostl" onclick="S.classic=true;route()">Classic mode</button></span></div><div id="beatshost"></div></div>`;
}
function mountBeats(b) {
  const host = $('#beatshost'); if (!host) return; let done = 0;
  const tot = BEATS[b.id].beats.length;
  S.bh = Beats.open(host, b.id, S.lang, {
    onBeatDone: i => { done++; try { Streak.touch(); } catch (e) {} if (!isDone(b.id, 'lesson')) { markDone(b.id, 'lesson'); xpPop(XP.lesson); } if (done >= tot - 1 && !isDone(b.id, 'guided')) { markDone(b.id, 'guided'); xpPop(XP.guided); } },
    onMastery: res => { try { Review.record(b.id, BEATS[b.id].concept, !!res.solid); } catch (e) {} if (res.solid) { if (!isDone(b.id, 'lesson')) markDone(b.id, 'lesson'); if (!isDone(b.id, 'guided')) markDone(b.id, 'guided'); setTimeout(() => levelComplete(b), 700); } },
    markDone: () => {}
  });
}
async function shareBlock(id) {
  const b = BLOCKS.find(x => x.id === id), c = (window.BEATS && BEATS[id]) || {};
  try {
    const blob = await Share.card('block', { title: b.title, sub: (LANGS[S.lang] || '') + ' · ' + (c.concept || b.title) + ' mastered on Zorp', art: [b.title.toLowerCase() + ' ✓', 'level ' + (BLOCKS.indexOf(b) + 1) + ' of ' + BLOCKS.length], badge: S.user || 'zorp' });
    const f = new File([blob], 'zorp-' + id + '.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: 'Zorp', text: 'I just cleared ' + b.title + ' on Zorp' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click();
  } catch (e) {}
}
function levelComplete(b) {
  const before = totalXp(), rb = rankOf(before), first = !isDone(b.id, 'solo');
  if (first) markDone(b.id, 'solo');
  const after = totalXp(), ra = rankOf(after), bi = BLOCKS.indexOf(b), nx = BLOCKS[bi + 1];
  if (!inBeats(b)) show(blockView(), 'block', bindEditor);
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<canvas id="conf"></canvas><div class="mcard"><div class="mk">${bi === BLOCKS.length - 1 ? 'Track complete' : 'Block cleared'}</div><h1>${esc(b.title)}</h1><div class="gain"><span id="gx">0</span> XP</div><div class="dim">${first ? 'earned this block' : 'already cleared, replay for fun'}</div>
  ${ra.i > rb.i ? `<div class="rankup">Rank up: <b>${ra.name}</b></div>` : `<div class="pg pgb"><i style="width:${rb.pct}%" id="mbar"></i></div><div class="dim sm">${ra.next ? (ra.to - after) + ' XP to ' + ra.next : 'Top rank'}</div>`}
  ${window.Projects ? Projects.forBlock(b.id, S.lang) : ''}<div class="row cen">${nx ? `<a class="btn primary" href="#/learn/${S.lang}/${nx.id}" onclick="closeModal()">Next: ${esc(nx.title)} ${ic('arrow', 14)}</a>` : ''}<button onclick="closeModal()">Review solution</button>${window.Share ? `<button onclick="shareBlock('${b.id}')">Share card</button>` : ''}<a class="btn" href="#/track/${S.lang}" onclick="closeModal()">Map</a></div></div>`;
  document.body.appendChild(m);
  countUp($('#gx'), first ? BLOCK_XP : 0, 1100); setTimeout(() => { const mb = $('#mbar'); if (mb) mb.style.width = ra.pct + '%'; }, 200);
  confetti($('#conf'));
}
function closeModal() { const m = $('.modal'); if (m) m.remove(); }
function confetti(c) {
  const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; const cols = ['#C6F94B', '#46E3FF', '#ffb347', '#ff6b9a', '#fff'];
  const ps = Array.from({ length: 140 }, () => ({ x: c.width / 2, y: c.height * .4, vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 3, s: 4 + Math.random() * 6, c: cols[Math.random() * cols.length | 0], r: Math.random() * 6 }));
  let f = 0; (function d() { if (!c.isConnected || f++ > 170) return; x.clearRect(0, 0, c.width, c.height); ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .42; p.vx *= .99; p.r += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.globalAlpha = Math.max(0, 1 - f / 170); x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); x.restore(); }); requestAnimationFrame(d); })();
}

(async function init() {
  route();
  if (S.token && S.user) {
    await waitServer();
    try { await api('/me'); await loadAfterLogin(); } catch (e) { if (e.status === 401) { delete localStorage.zorpToken; delete localStorage.zorpUser; S.token = S.user = null; } else { const lc = JSON.parse(localStorage[key()] || '{}'); S.done = lc.done || {}; S.lang = lc.lang || null; } }
  }
  S._authed();
  if (!S.token && PROTECTED.test(location.hash.slice(1))) route();
})();
