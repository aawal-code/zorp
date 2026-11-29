// Zorp piece F backend: public shares (projects and share cards) and duels.
// Owner: piece F. Loaded by server/server.js through the wiring block below; it never
// touches server.js, store.js or blocks.js.
//
// WIRING (server/server.js, integrator does this, three lines):
//   const share = require('./share');
//   ... in the listen() callback next to store.init():   await share.init();
//   ... inside api(), after `const viewer = tk ? readToken(tk[1]) : null;`:
//         if (/^\/api\/(share|duel)(\/|$)/.test(url.pathname))
//           return share.handle(req, res, url, { uid: viewer, send, body, limited, ip, user: null });
//
// Everything the handlers need comes from that ctx, so they are testable without server.js
// (see server/share.test.js): send(res, code, obj), body(req, max) -> parsed JSON,
// limited(ip) -> true when the IP is over its rate limit, uid -> signed in user id or null.
const crypto = require('crypto'), fs = require('fs'), path = require('path');

/* ---------------- ids and text ---------------- */
const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // no lookalikes: easy to read out loud
function newId(n = 8) {
  const b = crypto.randomBytes(n); let s = '';
  for (let i = 0; i < n; i++) s += ID_ALPHABET[b[i] % ID_ALPHABET.length];
  return s;
}
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const cleanCode = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, n);

/* ---------------- storage (own tables, own file; mirrors store.js's two backends) ---------------- */
function fileStore() {
  const file = process.env.SHARE_FILE || path.join(__dirname, 'data', 'share.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let db = { shares: {}, duels: {} };
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { }
  db.shares = db.shares || {}; db.duels = db.duels || {};
  const save = () => fs.writeFileSync(file, JSON.stringify(db));
  return {
    async init() { },
    async putShare(s) { db.shares[s.id] = s; save(); },
    async getShare(id) { return db.shares[id] || null; },
    async putDuel(d) { db.duels[d.id] = d; save(); },
    async getDuel(id) { return db.duels[id] || null; },
  };
}
function pgStore() {
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'off' ? false : { rejectUnauthorized: false }, max: 4 });
  return {
    async init() {
      await pool.query(`CREATE TABLE IF NOT EXISTS zorp_shares(id TEXT PRIMARY KEY, data JSONB NOT NULL, created TIMESTAMPTZ DEFAULT now())`);
      await pool.query(`CREATE TABLE IF NOT EXISTS zorp_duels(id TEXT PRIMARY KEY, data JSONB NOT NULL, created TIMESTAMPTZ DEFAULT now())`);
    },
    async putShare(s) { await pool.query('INSERT INTO zorp_shares(id,data) VALUES($1,$2) ON CONFLICT (id) DO UPDATE SET data=$2', [s.id, JSON.stringify(s)]); },
    async getShare(id) { const r = await pool.query('SELECT data FROM zorp_shares WHERE id=$1', [id]); return r.rows[0] ? r.rows[0].data : null; },
    async putDuel(d) { await pool.query('INSERT INTO zorp_duels(id,data) VALUES($1,$2) ON CONFLICT (id) DO UPDATE SET data=$2', [d.id, JSON.stringify(d)]); },
    async getDuel(id) { const r = await pool.query('SELECT data FROM zorp_duels WHERE id=$1', [id]); return r.rows[0] ? r.rows[0].data : null; },
  };
}
let store = null;
async function init() {
  if (store) return store;
  store = process.env.DATABASE_URL ? pgStore() : fileStore();
  await store.init();
  return store;
}
const ready = () => init();

async function nameOf(uid, ctx) {
  if (ctx && ctx.user && ctx.user.id === uid) return ctx.user.username;
  try { const u = await require('./store').userById(uid); return u ? u.username : 'player'; } catch { return 'player'; }
}

/* ---------------- duel puzzles: the answer lives here, never in the client ----------------
   Each puzzle is a tiny question with one short answer. solve() is the only source of truth,
   so a client cannot win a duel by claiming an answer. */
const PUZZLES = [
  {
    id: 'loopsum', lang: 'js', title: 'Loop sum', ask: 'What does this print?',
    code: 'let t = 0;\nfor (let i = 1; i <= 6; i++) t += i;\nconsole.log(t);',
    solve() { let t = 0; for (let i = 1; i <= 6; i++) t += i; return String(t); },
  },
  {
    id: 'reversetext', lang: 'py', title: 'Reverse a string', ask: 'What does this print?',
    code: 's = "zorp"\nprint(s[::-1])',
    solve() { return 'zorp'.split('').reverse().join(''); },
  },
  {
    id: 'fizzcount', lang: 'js', title: 'Divisible by 3 and 5', ask: 'How many numbers from 1 to 100 are divisible by both 3 and 5?',
    code: '// count the numbers in 1..100\n// where n % 3 === 0 and n % 5 === 0',
    solve() { let n = 0; for (let i = 1; i <= 100; i++) if (i % 3 === 0 && i % 5 === 0) n++; return String(n); },
  },
  {
    id: 'dictkeys', lang: 'py', title: 'Count the keys', ask: 'How many keys does counts end up with?',
    code: 'counts = {}\nfor w in ["a", "b", "a", "c", "a"]:\n    counts[w] = counts.get(w, 0) + 1\nprint(counts)',
    solve() { const c = {}; for (const w of ['a', 'b', 'a', 'c', 'a']) c[w] = (c[w] || 0) + 1; return String(Object.keys(c).length); },
  },
  {
    id: 'sliceoff', lang: 'js', title: 'Slice it', ask: 'What does this print?',
    code: 'console.log("zorp".toUpperCase().slice(1, 3));',
    solve() { return 'zorp'.toUpperCase().slice(1, 3); },
  },
  {
    id: 'offbyone', lang: 'py', title: 'Range length', ask: 'How many numbers does this loop run for?',
    code: 'total = 0\nfor i in range(2, 12, 3):\n    total += i\nprint(total)',
    solve() { let t = 0; for (let i = 2; i < 12; i += 3) t += i; return String(t); },
  },
];
const PUZZLE_IDS = PUZZLES.map(p => p.id);
const puzzleById = id => PUZZLES.find(p => p.id === id) || null;
const pubPuzzle = p => ({ id: p.id, lang: p.lang, title: p.title, ask: p.ask, code: p.code });
const normal = a => String(a == null ? '' : a).trim().toLowerCase().replace(/\s+/g, ' ');
const isCorrect = (p, answer) => normal(answer) === normal(p.solve());

/* ---------------- views ---------------- */
const pubShare = s => ({ id: s.id, kind: s.kind, username: s.username, title: s.title, lang: s.lang, block: s.block, tier: s.tier, code: s.code, note: s.note, at: s.at });

function duelView(d, me) {
  const host = { name: d.host.name, me: d.host.uid === me, done: !!d.host.done, correct: !!d.host.correct, ms: d.host.ms == null ? null : d.host.ms, tries: d.host.tries || 0 };
  const guest = d.guest ? { name: d.guest.name, me: d.guest.uid === me, done: !!d.guest.done, correct: !!d.guest.correct, ms: d.guest.ms == null ? null : d.guest.ms, tries: d.guest.tries || 0 } : null;
  const winnerName = d.winner ? (d.winner === d.host.uid ? d.host.name : (d.guest && d.guest.name) || '?') : null;
  return {
    id: d.id, puzzle: pubPuzzle(puzzleById(d.puzzle) || PUZZLES[0]), status: d.status,
    host, guest, winner: winnerName, winnerIsMe: !!d.winner && d.winner === me,
    mine: me ? (me === d.host.uid ? 'host' : me === (d.guest && d.guest.uid) ? 'guest' : null) : null,
    startsAt: d.startsAt || null, elapsed: d.status === 'live' ? Date.now() - (d.startsAt || Date.now()) : null,
    at: d.at,
  };
}

/* ---------------- handlers ---------------- */
async function createShare(req, res, url, ctx) {
  if (!ctx.uid) return ctx.send(res, 401, { error: 'Not signed in.' });
  if (ctx.limited && ctx.limited(ctx.ip)) return ctx.send(res, 429, { error: 'Slow down a little.' });
  const inc = await ctx.body(req, 40000);
  const kind = inc.kind === 'card' ? 'card' : 'project';
  const title = clean(inc.title, 80);
  if (!title) return ctx.send(res, 400, { error: 'Give it a title first.' });
  const code = cleanCode(inc.code, 20000);
  if (kind === 'project' && !code.trim()) return ctx.send(res, 400, { error: 'Nothing to save yet. Run your project first.' });
  const s = {
    id: newId(), kind, uid: ctx.uid, username: await nameOf(ctx.uid, ctx), title,
    lang: inc.lang === 'py' ? 'py' : 'js',
    block: clean(inc.block, 20),
    tier: Math.max(1, Math.min(5, Math.round(+inc.tier) || 1)),
    code, note: clean(inc.note, 140), at: Date.now(),
  };
  await (await ready()).putShare(s);
  return ctx.send(res, 200, { id: s.id, url: '/#/p-share/' + s.id, share: pubShare(s) });
}

async function getShare(res, ctx, id) {
  const s = await (await ready()).getShare(id);
  if (!s) return ctx.send(res, 404, { error: 'That project is not here any more.' });
  return ctx.send(res, 200, { share: pubShare(s) });
}

async function createDuel(req, res, ctx) {
  if (!ctx.uid) return ctx.send(res, 401, { error: 'Log in to start a duel.' });
  if (ctx.limited && ctx.limited(ctx.ip)) return ctx.send(res, 429, { error: 'Slow down a little.' });
  const inc = await ctx.body(req, 4000);
  const p = puzzleById(clean(inc.puzzle, 20)) || PUZZLES[Math.floor(Math.random() * PUZZLES.length)];
  const d = {
    id: newId(6), puzzle: p.id, status: 'waiting', startsAt: null, winner: null,
    host: { uid: ctx.uid, name: await nameOf(ctx.uid, ctx), done: false, correct: false, ms: null, tries: 0 },
    guest: null, at: Date.now(),
  };
  await (await ready()).putDuel(d);
  return ctx.send(res, 200, { duel: duelView(d, ctx.uid) });
}

async function joinDuel(res, ctx, id) {
  if (!ctx.uid) return ctx.send(res, 401, { error: 'Log in to join a duel.' });
  const d = await (await ready()).getDuel(id);
  if (!d) return ctx.send(res, 404, { error: 'No duel with that code.' });
  if (d.host.uid === ctx.uid) return ctx.send(res, 400, { error: 'You started this duel. Send the code to a friend.', duel: duelView(d, ctx.uid) });
  if (d.guest && d.guest.uid !== ctx.uid) return ctx.send(res, 409, { error: 'That duel already has two players.', duel: duelView(d, ctx.uid) });
  if (d.status === 'done') return ctx.send(res, 409, { error: 'That duel is already over.', duel: duelView(d, ctx.uid) });
  if (!d.guest) {
    d.guest = { uid: ctx.uid, name: await nameOf(ctx.uid, ctx), done: false, correct: false, ms: null, tries: 0 };
    d.status = 'live'; d.startsAt = Date.now();
    await (await ready()).putDuel(d);
  }
  return ctx.send(res, 200, { duel: duelView(d, ctx.uid) });
}

async function submitDuel(req, res, ctx, id) {
  if (!ctx.uid) return ctx.send(res, 401, { error: 'Log in to play.' });
  if (ctx.limited && ctx.limited(ctx.ip)) return ctx.send(res, 429, { error: 'Slow down a little.' });
  const inc = await ctx.body(req, 2000);
  const d = await (await ready()).getDuel(id);
  if (!d) return ctx.send(res, 404, { error: 'No duel with that code.' });
  const side = d.host.uid === ctx.uid ? d.host : d.guest && d.guest.uid === ctx.uid ? d.guest : null;
  if (!side) return ctx.send(res, 403, { error: 'You are not in this duel.' });
  if (d.status === 'waiting') return ctx.send(res, 409, { error: 'Waiting for a second player.', duel: duelView(d, ctx.uid) });
  if (d.status === 'done') return ctx.send(res, 409, { error: 'This duel is already over.', duel: duelView(d, ctx.uid) });
  if (side.correct) return ctx.send(res, 200, { correct: true, ms: side.ms, duel: duelView(d, ctx.uid) });
  const p = puzzleById(d.puzzle);
  const ok = isCorrect(p, inc.answer);
  side.tries = (side.tries || 0) + 1;
  if (!ok) {
    await (await ready()).putDuel(d);
    return ctx.send(res, 200, { correct: false, answer: null, tries: side.tries, duel: duelView(d, ctx.uid) });
  }
  side.correct = true; side.done = true;
  side.ms = Math.max(0, Date.now() - (d.startsAt || Date.now()));
  if (!d.winner) { d.winner = ctx.uid; d.status = 'done'; }
  await (await ready()).putDuel(d);
  return ctx.send(res, 200, { correct: true, ms: side.ms, won: d.winner === ctx.uid, duel: duelView(d, ctx.uid) });
}

async function getDuel(res, ctx, id) {
  const d = await (await ready()).getDuel(id);
  if (!d) return ctx.send(res, 404, { error: 'No duel with that code.' });
  return ctx.send(res, 200, { duel: duelView(d, ctx.uid) });
}

/* ---------------- router ---------------- */
async function handle(req, res, url, ctx) {
  ctx = ctx || {};
  const r = url.pathname;
  if (req.method === 'OPTIONS') return ctx.send(res, 204, {});
  let m;
  if (r === '/api/share' && req.method === 'POST') return createShare(req, res, url, ctx);
  if ((m = /^\/api\/share\/([a-z0-9]{4,16})$/.exec(r)) && req.method === 'GET') return getShare(res, ctx, m[1]);
  if (r === '/api/duel/puzzles' && req.method === 'GET') return ctx.send(res, 200, { puzzles: PUZZLES.map(pubPuzzle) });
  if (r === '/api/duel' && req.method === 'POST') return createDuel(req, res, ctx);
  if ((m = /^\/api\/duel\/([a-z0-9]{4,16})\/join$/.exec(r)) && req.method === 'POST') return joinDuel(res, ctx, m[1]);
  if ((m = /^\/api\/duel\/([a-z0-9]{4,16})\/submit$/.exec(r)) && req.method === 'POST') return submitDuel(req, res, ctx, m[1]);
  if ((m = /^\/api\/duel\/([a-z0-9]{4,16})$/.exec(r)) && req.method === 'GET') return getDuel(res, ctx, m[1]);
  return ctx.send(res, 404, { error: 'Not found.' });
}

module.exports = { init, handle, PUZZLES, PUZZLE_IDS, newId, _store: () => store };
