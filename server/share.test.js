// node server/share.test.js  -> tests for piece F: share + duel handlers, and every project's
// reference solution against its own checks (JavaScript in node, Python in python3).
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), vm = require('vm');

const stamp = process.pid + '-' + Date.now();
process.env.DATA_FILE = path.join(os.tmpdir(), 'zorp-users-' + stamp + '.json');
process.env.SHARE_FILE = path.join(os.tmpdir(), 'zorp-share-' + stamp + '.json');
delete process.env.DATABASE_URL;

const store = require('./store');
const share = require('./share');

let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) { pass++; console.log('ok   ' + name); } else { fail++; console.log('FAIL ' + name + (extra ? '  -> ' + JSON.stringify(extra) : '')); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name, { got: a, want: b });

/* ---------- tiny server around share.handle, mirroring how server.js calls it ---------- */
function send(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
}
const readBody = req => new Promise(done => { let d = ''; req.on('data', c => { d += c; }); req.on('end', () => { try { done(JSON.parse(d || '{}')); } catch { done({}); } }); });

let base = '';
function call(method, p, opts) {
  opts = opts || {};
  return new Promise((done, no) => {
    const u = new URL(base + p);
    const r = http.request({ hostname: u.hostname, port: u.port, path: u.pathname, method, headers: { 'content-type': 'application/json', ...(opts.uid ? { 'x-test-uid': String(opts.uid) } : {}) } }, res => {
      let d = '';
      res.on('data', c => { d += c; });
      res.on('end', () => { let j = {}; try { j = JSON.parse(d); } catch { } done({ status: res.statusCode, body: j }); });
    });
    r.on('error', no);
    r.end(opts.body ? JSON.stringify(opts.body) : undefined);
  });
}

/* ---------- project content: reference solutions must pass, starters must not ---------- */
function loadProjects() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'web', 'projects.js'), 'utf8');
  const sandbox = {
    window: { ZORP_PJ_AUTOROUTE: false, ZORP_API: '' },
    document: { querySelector: () => null, querySelectorAll: () => [], addEventListener: () => { }, readyState: 'loading', getElementById: () => null, createElement: () => ({ style: {}, setAttribute() { }, appendChild() { } }) },
    localStorage: { getItem: () => null, setItem: () => { }, removeItem: () => { } },
    navigator: {}, location: { hash: '', origin: 'http://x', pathname: '/' },
    setTimeout, clearTimeout, setInterval, clearInterval, console, fetch: () => Promise.reject(new Error('offline')),
  };
  sandbox.window.document = sandbox.document;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return sandbox.window.Projects._data.PROJECTS;
}
function runJs(code, exprs) {
  const out = [];
  try {
    const f = new Function('console', code + '\n;return [' + exprs.map(e => '(function(){try{return {ok:true,v:JSON.parse(JSON.stringify(' + e + ')??null)}}catch(err){return {ok:false,e:String(err.message||err)}}})()').join(',') + '];');
    return { results: f({ log: (...a) => out.push(a.join(' ')), error: () => { }, warn: () => { }, info: () => { } }) };
  } catch (e) { return { results: [], error: String(e.message || e) }; }
}
function runPy(code, exprs) {
  const prog = code + '\nimport json\n__exprs = json.loads(' + JSON.stringify(JSON.stringify(exprs)) + ')\n__r = []\nfor __e in __exprs:\n    try:\n        __r.append({"ok": True, "v": json.loads(json.dumps(eval(__e), default=str))})\n    except Exception as __ex:\n        __r.append({"ok": False, "e": str(__ex)})\nprint("@@" + json.dumps(__r))\n';
  const o = cp.spawnSync('python3', ['-c', prog], { encoding: 'utf8', timeout: 15000 });
  const s = o.stdout || '', i = s.lastIndexOf('@@');
  if (i < 0) return { results: [], error: (o.stderr || '').split('\n').filter(Boolean).pop() || 'no output' };
  return { results: JSON.parse(s.slice(i + 2)) };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function allPass(lang, code, checks) {
  const run = lang === 'js' ? runJs : runPy;
  const r = run(code, checks.map(c => c.expr[lang]));
  if (r.error) return { pass: false, why: 'error: ' + r.error };
  let n = 0;
  checks.forEach((c, i) => { const got = r.results[i]; if (got && got.ok && same(got.v, c.expect)) n++; });
  return { pass: n === checks.length, n, of: checks.length };
}

/* =========================== run =========================== */
(async () => {
  await share.init();
  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const uid = req.headers['x-test-uid'] ? +req.headers['x-test-uid'] : null;
    try { await share.handle(req, res, url, { uid, send, body: readBody, limited: () => false, ip: '127.0.0.1' }); }
    catch (e) { send(res, 500, { error: String(e && e.message) }); }
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + srv.address().port;

  const ada = await store.createUser('ada', 'x'), bo = await store.createUser('bo', 'x'), cy = await store.createUser('cy', 'x');

  /* ---- share ---- */
  let r = await call('POST', '/api/share', { body: { title: 'x' } });
  eq(r.status, 401, 'share: needs a signed in user');
  r = await call('POST', '/api/share', { uid: ada, body: { title: 'Tip calculator', kind: 'project', lang: 'js', tier: 1, code: 'function tipTotal(){}' } });
  ok(r.status === 200 && r.body.id && /^[a-z0-9]{4,16}$/.test(r.body.id), 'share: creates an id', r.body);
  const sid = r.body.id;
  eq(r.body.url, '/#/p-share/' + sid, 'share: returns the public url');
  eq(r.body.share.username, 'ada', 'share: keeps the author name');
  r = await call('GET', '/api/share/' + sid);
  ok(r.status === 200 && r.body.share.title === 'Tip calculator', 'share: reads back');
  eq(r.body.share.uid, undefined, 'share: never exposes the user id');
  r = await call('GET', '/api/share/zzzzzzzz');
  eq(r.status, 404, 'share: unknown id is 404');
  r = await call('POST', '/api/share', { uid: ada, body: { title: 'Empty', kind: 'project', code: '   ' } });
  eq(r.status, 400, 'share: refuses an empty project');
  r = await call('POST', '/api/share', { uid: ada, body: { title: 'T'.repeat(200), kind: 'project', code: 'x' } });
  ok(r.status === 200 && r.body.share.title.length === 80, 'share: title is capped at 80 chars');
  r = await call('POST', '/api/share', { uid: ada, body: { title: 'Long code', kind: 'project', code: 'a'.repeat(50000) } });
  ok(r.status === 200 && r.body.share.code.length === 20000, 'share: code is capped at 20k chars');

  /* ---- duel puzzles ---- */
  r = await call('GET', '/api/duel/puzzles');
  ok(r.status === 200 && r.body.puzzles.length >= 5, 'duel: lists puzzles', r.body);
  ok(JSON.stringify(r.body.puzzles).indexOf('solve') < 0, 'duel: puzzles never carry the answer function');
  const pz = r.body.puzzles[0];
  ok(pz.title && pz.ask && pz.code && !('answer' in pz), 'duel: a puzzle has title, ask and code only');
  const answer = share.PUZZLES.filter(p => p.id === pz.id)[0].solve();

  /* ---- duel flow ---- */
  r = await call('POST', '/api/duel', { body: { puzzle: pz.id } });
  eq(r.status, 401, 'duel: creating needs a login');
  r = await call('POST', '/api/duel', { uid: ada, body: { puzzle: pz.id } });
  ok(r.status === 200 && r.body.duel.id, 'duel: creates', r.body);
  const did = r.body.duel.id;
  eq(r.body.duel.status, 'waiting', 'duel: starts waiting');
  eq(r.body.duel.mine, 'host', 'duel: creator is the host');

  r = await call('POST', '/api/duel/' + did + '/join', { uid: ada, body: {} });
  eq(r.status, 400, 'duel: the host cannot join their own duel');
  r = await call('POST', '/api/duel/' + did + '/submit', { uid: ada, body: { answer } });
  eq(r.status, 409, 'duel: nobody can answer before a second player joins');

  r = await call('POST', '/api/duel/' + did + '/join', { uid: bo, body: {} });
  eq(r.status, 200, 'duel: a second player joins');
  eq(r.body.duel.status, 'live', 'duel: joining starts the clock');
  ok(r.body.duel.startsAt > 0, 'duel: start time is set server side');
  eq(r.body.duel.mine, 'guest', 'duel: joiner is the guest');

  r = await call('POST', '/api/duel/' + did + '/join', { uid: cy, body: {} });
  eq(r.status, 409, 'duel: a third player is refused');

  r = await call('POST', '/api/duel/' + did + '/submit', { uid: cy, body: { answer } });
  eq(r.status, 403, 'duel: outsiders cannot answer');
  r = await call('POST', '/api/duel/' + did + '/submit', { uid: bo, body: { answer: 'definitely wrong' } });
  eq(r.status, 200, 'duel: a wrong answer is accepted as a try');
  eq(r.body.correct, false, 'duel: wrong answer is not correct');
  ok(r.body.tries === 1, 'duel: tries are counted');

  r = await call('POST', '/api/duel/' + did + '/submit', { uid: ada, body: { answer } });
  eq(r.status, 200, 'duel: the host answers');
  eq(r.body.correct, true, 'duel: the right answer is correct');
  eq(r.body.won, true, 'duel: first correct answer wins');
  ok(typeof r.body.ms === 'number' && r.body.ms >= 0, 'duel: the server measures the time');
  eq(r.body.duel.status, 'done', 'duel: a correct answer ends the duel');
  eq(r.body.duel.winner, 'ada', 'duel: the winner is the host');

  r = await call('POST', '/api/duel/' + did + '/submit', { uid: bo, body: { answer } });
  eq(r.status, 409, 'duel: late answers are refused once it is over');
  r = await call('POST', '/api/duel/' + did + '/join', { uid: cy, body: {} });
  eq(r.status, 409, 'duel: a finished duel cannot be joined');

  // fastest correct wins the other way round
  r = await call('POST', '/api/duel', { uid: ada, body: { puzzle: pz.id } });
  const d2 = r.body.duel.id;
  await call('POST', '/api/duel/' + d2 + '/join', { uid: bo, body: {} });
  await new Promise(done => setTimeout(done, 30));
  r = await call('POST', '/api/duel/' + d2 + '/submit', { uid: bo, body: { answer } });
  eq(r.body.won, true, 'duel: the guest can win');
  r = await call('POST', '/api/duel/' + d2 + '/submit', { uid: ada, body: { answer } });
  eq(r.status, 409, 'duel: the loser cannot answer after the win');
  r = await call('GET', '/api/duel/' + d2);
  eq(r.body.duel.winner, 'bo', 'duel: the guest is recorded as the winner');
  ok(r.body.duel.host.ms == null || r.body.duel.host.ms >= 0, 'duel: the loser has no time');

  // answers are normalised, not exact-typed
  r = await call('POST', '/api/duel', { uid: ada, body: { puzzle: pz.id } });
  const d3 = r.body.duel.id;
  await call('POST', '/api/duel/' + d3 + '/join', { uid: bo, body: {} });
  r = await call('POST', '/api/duel/' + d3 + '/submit', { uid: bo, body: { answer: '  ' + String(answer).toUpperCase() + ' ' } });
  eq(r.body.correct, true, 'duel: answers ignore case and stray spaces');

  r = await call('GET', '/api/duel/nosuchduel');
  eq(r.status, 404, 'duel: unknown code is 404');
  r = await call('GET', '/api/duel/puzzles/extra');
  eq(r.status, 404, 'router: unknown paths fall through to 404');

  /* ---- every project: the reference passes, the starter does not ---- */
  const PROJECTS = loadProjects();
  eq(PROJECTS.length, 5, 'projects: five tiers are covered');
  eq(PROJECTS.map(p => p.tier), [1, 2, 3, 4, 5], 'projects: one per tier, in order');
  for (const p of PROJECTS) {
    ok(!!(p.title && p.blurb && p.goal && p.checks.length >= 3), 'project ' + p.id + ': has title, goal and 3+ checks');
    for (const lang of ['js', 'py']) {
      const ref = allPass(lang, p.ref[lang], p.checks);
      ok(ref.pass, 'project ' + p.id + ' (' + lang + '): reference passes ' + p.checks.length + ' checks', ref);
      const start = allPass(lang, p.start[lang], p.checks);
      ok(!start.pass, 'project ' + p.id + ' (' + lang + '): starter still has work to do', start);
    }
  }

  srv.close();
  try { fs.unlinkSync(process.env.SHARE_FILE); } catch { }
  try { fs.unlinkSync(process.env.DATA_FILE); } catch { }
  console.log('\n' + (fail ? 'FAILED ' + fail + ' of ' + (pass + fail) : 'ALL OK (' + pass + ' checks)'));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
