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
  await Srv.p; clearInterval(iv); $('#wbar').style.width = '100%'; $('#wpct').textContent = '100%'; $('#wline').textContent = 'server ready'; await sleepMs(450); o.classList.add('out'); setTimeout(() => o.remove(), 400);
}
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LANGS = { js: 'JavaScript', py: 'Python' };
const XP = { lesson: 10, guided: 20, solo: 50 };
const S = { token: localStorage.zorpToken || null, user: localStorage.zorpUser || null, lang: null, done: {}, view: 'landing', block: null, stage: 'lesson', idx: 0, hints: 0, solved: false, tests: null };

/* ---------- api + progress ---------- */
async function api(path, opts = {}) {
  const wt = setTimeout(() => toast('Waking the server up. This can take up to a minute the first time.'), 4000);
  let r;
  try { r = await fetch(API + path, { ...opts, headers: { 'content-type': 'application/json', ...(S.token ? { authorization: 'Bearer ' + S.token } : {}) } }); } finally { clearTimeout(wt); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'Request failed'); e.status = r.status; throw e; }
  return j;
}
const key = () => 'zorpState_' + S.user;
function mergeDone(a, b) {
  const o = JSON.parse(JSON.stringify(a || {}));
  for (const l in b || {}) for (const bl in b[l]) for (const s in b[l][bl]) { ((o[l] = o[l] || {})[bl] = o[l][bl] || {})[s] = true; }
  return o;
}
function saveLocal() { localStorage[key()] = JSON.stringify({ done: S.done, lang: S.lang }); }
async function sync() {
  try { const r = await api('/progress', { method: 'PUT', body: JSON.stringify({ done: S.done, prefs: { lang: S.lang } }) }); S.done = mergeDone(S.done, r.done); saveLocal(); }
  catch (e) { if (e.status === 401) logout(); else toast('Offline: progress saved on this device, will sync next time.'); }
}
async function loadAfterLogin() {
  const local = JSON.parse(localStorage[key()] || '{}');
  S.done = local.done || {}; S.lang = local.lang || null;
  try {
    const r = await api('/progress');
    S.done = mergeDone(S.done, r.done);
    if (!S.lang && r.prefs && LANGS[r.prefs.lang]) S.lang = r.prefs.lang;
  } catch (e) { if (e.status === 401) return logout(); }
  saveLocal();
  S.view = S.lang ? 'map' : 'pick';
  if (S.lang) { sync(); Runner.warm(S.lang === 'py' ? 'py' : 'js'); }
  render();
}
function logout() { delete localStorage.zorpToken; delete localStorage.zorpUser; S.token = S.user = null; S.view = 'landing'; render(); }
const isDone = (b, st) => !!(S.done[S.lang] && S.done[S.lang][b] && S.done[S.lang][b][st]);
const totalXp = () => { let x = 0; const l = S.done[S.lang] || {}; for (const b in l) for (const s in l[b]) x += XP[s] || 0; return x; };
function markDone(b, st) {
  ((S.done[S.lang] = S.done[S.lang] || {})[b] = S.done[S.lang][b] || {})[st] = true;
  saveLocal(); sync();
}
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }

/* ---------- layout ---------- */
function topbar() {
  if (S.view === 'landing') return '';
  return `<div class="top"><div class="brand" onclick="go(S.user?'map':'landing')"><img src="logo-lockup.svg" alt="zorp" style="height:42px"></div><div class="sp"></div>` +
    (S.user ? `<select onchange="setLang(this.value)" aria-label="language">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === S.lang ? 'selected' : ''}>${v}</option>`).join('')}</select>
    <span class="chip"><b>${totalXp()}</b> XP</span><button onclick="go('board')">Leaderboard</button><span class="chip">${esc(S.user)}</span><button onclick="logout()">Log out</button>` : '') + `</div>`;
}
function go(v) { S.view = v; render(); }
function setLang(l) { S.lang = l; saveLocal(); sync(); Runner.warm(l); render(); }
function render() {
  const app = $('#app');
  if (typeof unmountLanding === 'function') unmountLanding();
  let h = '';
  if (S.view === 'landing') h = landingView();
  else if (S.view === 'auth') h = authView();
  else if (S.view === 'pick') h = pickView();
  else if (S.view === 'map') h = mapView();
  else if (S.view === 'board') h = '<div class="wrap" id="board">Loading...</div>';
  else if (S.view === 'block') h = blockView();
  app.innerHTML = topbar() + h;
  if (S.view === 'landing') mountLanding();
  if (S.view === 'board') boardView();
  if (S.view === 'block') bindEditor();
}

/* ---------- auth + pick ---------- */
var authMode = 'login';
function authView() {
  return `<div class="center"><div class="card"><h1>${authMode === 'login' ? 'Log in' : 'Create account'}</h1>
  <p class="dim">Your progress follows you to every device.</p>
  <label>username</label><input id="u" autocomplete="username" maxlength="20">
  <label>password</label><input id="p" type="password" autocomplete="${authMode === 'login' ? 'current-password' : 'new-password'}" onkeydown="if(event.key==='Enter')submitAuth()">
  <p class="err" id="aerr"></p>
  <p><a href="#" onclick="go('landing');return false">&larr; Back</a></p><div class="row"><button class="primary" id="abtn" onclick="submitAuth()">${authMode === 'login' ? 'Log in' : 'Sign up'}</button>
  <button onclick="authMode=authMode==='login'?'signup':'login';render()">${authMode === 'login' ? 'New here? Sign up' : 'Have an account? Log in'}</button></div></div></div>`;
}
async function submitAuth() {
  const username = $('#u').value.trim(), password = $('#p').value;
  $('#abtn').disabled = true; $('#aerr').textContent = '';
  try {
    const r = await api(authMode === 'login' ? '/login' : '/signup', { method: 'POST', body: JSON.stringify({ username, password }) });
    S.token = r.token; S.user = r.username; localStorage.zorpToken = r.token; localStorage.zorpUser = r.username;
    await loadAfterLogin();
  } catch (e) { $('#aerr').textContent = e.message === 'Failed to fetch' ? 'Cannot reach the server.' : e.message; $('#abtn').disabled = false; }
}
function pickView() {
  return `<div class="center" style="max-width:520px"><div class="card"><h1>Choose your first language</h1><p class="dim">Every language is its own track. You can switch any time and each keeps its own progress.</p>
  <div class="row">${Object.entries(LANGS).map(([k, v]) => `<button class="primary" onclick="setLang('${k}');go('map')">${v}</button>`).join('')}</div></div></div>`;
}

/* ---------- map ---------- */
function mapView() {
  return `<div class="wrap"><h1>${LANGS[S.lang]} track</h1><p class="dim">Tier 1: Basics</p>` + BLOCKS.map(b => {
    const st = ['lesson', 'guided', 'solo'];
    return `<div class="card"><h2>Block 1: ${esc(b.title)}</h2><div class="stages">${st.map(s => `<span class="stage ${isDone(b.id, s) ? 'd' : ''}">${isDone(b.id, s) ? '✓ ' : ''}${s}</span>`).join('')}</div>
    <p><button class="primary" onclick="openBlock('${b.id}')">${st.every(s => isDone(b.id, s)) ? 'Replay' : st.some(s => isDone(b.id, s)) ? 'Continue' : 'Start'}</button></p></div>`;
  }).join('') + `</div>`;
}
async function boardView() {
  let tab = S.boardLang || S.lang;
  let rows = [];
  try { rows = (await api('/leaderboard?lang=' + tab)).rows; } catch {}
  $('#board').innerHTML = `<h1>Leaderboard</h1><div class="tabs">${['all', ...Object.keys(LANGS)].map(k => `<button class="tab ${k === tab ? 'on' : ''}" onclick="S.boardLang='${k}';boardView()">${k === 'all' ? 'All' : LANGS[k]}</button>`).join('')}</div>
  <div class="card board"><table><tr><th>#</th><th>Player</th><th>XP</th></tr>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.username)}</td><td>${r.xp}</td></tr>`).join('') || '<tr><td colspan=3 class="dim">No scores yet. Be first.</td></tr>'}</table></div>
  <p class="dim">XP is calculated by the server from finished steps.</p>`;
}

/* ---------- block ---------- */
const blk = () => BLOCKS.find(b => b.id === S.block);
function openBlock(id) { S.block = id; S.view = 'block'; const b = BLOCKS.find(x => x.id === id); setStage(!isDone(id, 'lesson') ? 'lesson' : !isDone(id, 'guided') ? 'guided' : 'solo'); }
function setStage(st) {
  const b = blk();
  if (st === 'guided' && !isDone(b.id, 'lesson')) return toast('Finish the lesson first.');
  if (st === 'solo' && !isDone(b.id, 'guided')) return toast('Finish the guided build first.');
  S.stage = st; S.idx = 0; S.hints = 0; S.solved = false; S.out = null; S.tests = null; S.code = null; S.view = 'block';
  render();
}
function initialCode() {
  const b = blk(), l = S.lang;
  if (S.stage === 'lesson') return b.lesson[S.idx].ex[l];
  if (S.stage === 'guided') return b.guided.slice(0, S.idx + 1).map(g => g.add[l]).join('\n\n');
  return b.solo.start[l];
}
function blockView() {
  const b = blk();
  if (S.code == null) S.code = initialCode();
  const tabs = ['lesson', 'guided', 'solo'].map(s => {
    const lock = (s === 'guided' && !isDone(b.id, 'lesson')) || (s === 'solo' && !isDone(b.id, 'guided'));
    return `<button class="tab ${S.stage === s ? 'on' : ''} ${lock ? 'lock' : ''}" onclick="setStage('${s}')">${isDone(b.id, s) ? '✓ ' : ''}${s}</button>`;
  }).join('');
  let left = '', n = 1, i = 0, actions = '';
  if (S.stage === 'lesson') {
    const sc = b.lesson[S.idx]; n = b.lesson.length; i = S.idx;
    left = `<h2>${esc(sc.title)}</h2><p>${sc.body}</p><p class="dim">Screen ${S.idx + 1} of ${n}</p>`;
    actions = `<button class="primary" onclick="run()">Run</button><button onclick="resetCode()">Reset</button><div class="sp"></div>${S.idx > 0 ? `<button onclick="step(-1)">Back</button>` : ''}<button class="primary" onclick="step(1)">${S.idx === n - 1 ? 'Finish lesson' : 'Next'}</button>`;
  } else if (S.stage === 'guided') {
    const g = b.guided[S.idx]; n = b.guided.length; i = S.idx;
    left = `<h2>Step ${S.idx + 1}/${n}: ${esc(g.title)}</h2><p>${g.text}</p>${hintHtml(g.hints)}<p><button onclick="S.hints=Math.min(S.hints+1,${g.hints.length});render()" ${S.hints >= g.hints.length ? 'disabled' : ''}>Hint</button></p>`;
    actions = `<button class="primary" onclick="check()">Check</button><button onclick="run()">Run</button><div class="sp"></div>${S.solved ? `<button class="primary" onclick="step(1)">${S.idx === n - 1 ? 'Finish build' : 'Next step'}</button>` : ''}`;
  } else {
    const so = b.solo; n = 1;
    left = `<h2>Solo challenge</h2><p>${so.text}</p>${hintHtml(so.hints)}<p><button onclick="S.hints=Math.min(S.hints+1,${so.hints.length});render()" ${S.hints >= so.hints.length ? 'disabled' : ''}>Hint</button></p>` + (S.solved ? learnedHtml(b) : '');
    actions = `<button class="primary" onclick="check()">Run tests</button><button onclick="run()">Run</button>`;
  }
  const pct = S.stage === 'solo' ? (S.solved ? 100 : 0) : Math.round(((i + (S.solved || S.stage === 'lesson' && false ? 1 : 0)) / n) * 100);
  return `<div class="wrap"><div class="tabs">${tabs}</div><div class="pg"><i style="width:${pct}%"></i></div><div class="split"><div class="card">${left}</div><div>
  <div class="editor"><div class="gutter" id="gut"></div><textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div>
  <div class="row" style="margin-top:10px">${actions}</div><div class="out" id="out">${S.out || '<span class="dim">Output appears here. Ctrl+Enter to run.</span>'}</div></div></div></div>`;
}
const hintHtml = h => h.slice(0, S.hints).map(x => `<div class="hint">${esc(x)}</div>`).join('');
function learnedHtml(b) {
  return `<h2 class="ok">Block cleared</h2><div class="learned"><b>What you learned</b><ul>${b.learned.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><b>A clean solution to compare with yours:</b><pre class="sol">${esc(b.solo.ref[S.lang])}</pre><p><button class="primary" onclick="go('map')">Back to map</button></p>`;
}
function bindEditor() {
  const t = $('#code'), g = $('#gut');
  t.value = S.code;
  const upd = () => { S.code = t.value; g.textContent = t.value.split('\n').map((_, i) => i + 1).join('\n'); };
  t.addEventListener('input', () => { upd(); if (S.stage === 'guided' || S.stage === 'solo') S.solved = S.solved && false; });
  t.addEventListener('scroll', () => { g.style.transform = `translateY(${-t.scrollTop}px)`; });
  t.addEventListener('keydown', e => {
    if (e.key === 'Tab') { e.preventDefault(); const s = t.selectionStart; t.setRangeText('    ', s, t.selectionEnd, 'end'); upd(); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
  });
  g.parentElement.style.overflow = 'hidden';
  upd();
}
function resetCode() { S.code = initialCode(); S.out = null; render(); }
async function ready(btn) {
  if (S.lang === 'py') { setOut('<span class="dim">Loading Python (first time takes a few seconds)...</span>'); await Runner.warm('py'); }
}
function setOut(h) { S.out = h; const o = $('#out'); if (o) o.innerHTML = h; }
async function run() {
  await ready();
  setOut('<span class="dim">Running...</span>');
  const r = await Runner.run(S.lang, S.code);
  let h = r.out ? `<div class="t">output</div>${esc(r.out)}` : '';
  if (r.error) h += `<div class="err">${esc(r.error)}</div>` + (friendlyError(S.lang, r.error) ? `<div class="hint">${esc(friendlyError(S.lang, r.error))}</div>` : '');
  setOut(h || '<span class="dim">(no output)</span>');
}
async function check() {
  const b = blk();
  const checks = S.stage === 'guided' ? b.guided[S.idx].checks : (S.tests = b.solo.gen());
  await ready();
  setOut('<span class="dim">Checking...</span>');
  const r = await Runner.run(S.lang, S.code, checks.map(c => c.expr));
  if (r.error) { setOut(`<div class="err">${esc(r.error)}</div>` + (friendlyError(S.lang, r.error) ? `<div class="hint">${esc(friendlyError(S.lang, r.error))}</div>` : '')); return; }
  let pass = 0, h = '';
  checks.forEach((c, k) => {
    const x = r.results[k];
    const ok = x && x.ok && JSON.stringify(x.v) === JSON.stringify(c.expect);
    if (ok) pass++;
    const got = !x ? '?' : x.ok ? (x.v === null ? 'nothing (did you return it?)' : JSON.stringify(x.v)) : x.e;
    h += `<div class="test ${ok ? 'ok' : 'err'}">${ok ? '✓' : '✗'} <code>${esc(c.expr)}</code>${ok ? '' : ` expected ${esc(JSON.stringify(c.expect))}, got ${esc(got)}`}</div>`;
  });
  const all = pass === checks.length;
  h = `<div class="t">${pass}/${checks.length} passed</div>` + h;
  if (all) {
    S.solved = true;
    if (S.stage === 'solo') { markDone(b.id, 'solo'); toast('+' + XP.solo + ' XP'); }
    h += '<div class="ok">All good.</div>';
  }
  S.out = h;
  render();
}
function step(d) {
  const b = blk();
  if (S.stage === 'lesson') {
    if (S.idx + d >= b.lesson.length) { if (!isDone(b.id, 'lesson')) { markDone(b.id, 'lesson'); toast('+' + XP.lesson + ' XP'); } return setStage('guided'); }
    S.idx += d; S.code = null; S.out = null; return render();
  }
  if (S.stage === 'guided') {
    if (!S.solved) return toast('Run Check and pass it first.');
    if (S.idx + d >= b.guided.length) { if (!isDone(b.id, 'guided')) { markDone(b.id, 'guided'); toast('+' + XP.guided + ' XP'); } return setStage('solo'); }
    S.code += '\n\n' + b.guided[S.idx + d].add[S.lang]; S.idx += d; S.hints = 0; S.solved = false; S.out = null; render();
  }
}

(async function init() {
  if (S.token && S.user) await waitServer();
  if (S.token && S.user) { try { await api('/me'); await loadAfterLogin(); return; } catch (e) { if (e.status === 401) { delete localStorage.zorpToken; S.token = S.user = null; } else { await loadAfterLogin(); return; } } }
  render();
})();
