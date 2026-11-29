// Review loop + streak: spaced scheduling math and the /api/review route (piece E).
//
// Wiring (one line, inside server/server.js after `const uid = viewer;`):
//   const review = require('./review');
//   if (await review.handle(req, res, url, uid, () => body(req))) return;
//
// Express-style handlers are also exported for a framework host:
//   const review = require('./review');
//   const R = review.handlers(store);          // store is optional, defaults to ./store
//   app.get('/api/review', R['GET /api/review']);
//   app.post('/api/review', R['POST /api/review']);
// Handlers read the signed-in user from req.uid (or req.user.id / req.userId) and the parsed
// body from req.body; they answer with res.status(n).json(o) or plain res.writeHead/end.
//
// Storage: no new tables. Review items and the streak live inside the same progress blob the
// server already owns (progress.data.review / progress.data.streak), so both the Neon store and
// the local JSON store work unchanged.

const DAY = 86400000;
const INTERVALS = [1, 3, 7];   // days until the next review, per level: 1d, 3d, 7d
const MAX_LEVEL = 3;           // 3 = mastered, keeps returning every 7d
const MAX_TOKENS = 2;          // freeze tokens you can hold
const EARN_EVERY = 7;          // one token per 7 days of streak
const MAX_ITEMS = 400;

/* ---------- scheduling math (mirrored in web/guide.js; dev/test-review.js keeps them equal) ---------- */
function intervalFor(level) {
  if (!level || level < 1) return INTERVALS[0];
  return INTERVALS[Math.min(level, MAX_LEVEL) - 1];
}
function levelLabel(level) {
  if (!level || level < 1) return 'new';
  return level >= MAX_LEVEL ? 'mastered' : INTERVALS[level - 1] + 'd';
}
// One review result -> the item's next state. ok moves up a level, a miss drops one level
// (never below 0) and always comes back tomorrow.
function nextItem(prev, ok, now) {
  const p = prev || { blockId: '', concept: '', level: 0, ok: 0, miss: 0, due: now, last: 0 };
  const level = ok ? Math.min(MAX_LEVEL, (p.level || 0) + 1) : Math.max(0, (p.level || 0) - 1);
  const days = ok ? intervalFor(level) : INTERVALS[0];
  return {
    blockId: p.blockId,
    concept: p.concept,
    level: level,
    due: now + days * DAY,
    ok: (p.ok || 0) + (ok ? 1 : 0),
    miss: (p.miss || 0) + (ok ? 0 : 1),
    last: now,
    lang: p.lang || '',
    retry: !ok
  };
}
function cleanItems(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of Object.keys(raw).slice(0, MAX_ITEMS)) {
    const it = raw[k];
    if (!it || typeof it !== 'object' || typeof it.blockId !== 'string') continue;
    out[k] = {
      blockId: it.blockId.slice(0, 40),
      concept: String(it.concept || it.blockId).slice(0, 80),
      level: Math.max(0, Math.min(MAX_LEVEL, Math.floor(+it.level || 0))),
      due: +it.due || 0,
      ok: Math.max(0, Math.floor(+it.ok || 0)),
      miss: Math.max(0, Math.floor(+it.miss || 0)),
      last: +it.last || 0,
      lang: it.lang === 'py' ? 'py' : it.lang === 'js' ? 'js' : '',
      retry: !!it.retry
    };
  }
  return out;
}
function record(items, blockId, concept, ok, now, lang) {
  const clean = cleanItems(items);
  const prev = clean[blockId] || { blockId, concept, level: 0, ok: 0, miss: 0, due: now, last: 0 };
  const item = nextItem(prev, !!ok, now);
  item.blockId = blockId;
  item.concept = String(concept || prev.concept || blockId).slice(0, 80);
  item.lang = lang === 'py' ? 'py' : lang === 'js' ? 'js' : prev.lang || '';
  clean[blockId] = item;
  return { items: clean, item };
}
function dueList(items, now) {
  return Object.values(cleanItems(items))
    .filter(it => it.due <= now)
    .sort((a, b) => (a.due - b.due) || (b.miss - a.miss))
    .map(it => ({
      blockId: it.blockId, concept: it.concept, level: it.level, due: it.due,
      ok: it.ok, miss: it.miss, retry: it.retry, lang: it.lang,
      overdue: Math.max(0, Math.floor((now - it.due) / DAY)),
      label: levelLabel(it.level)
    }));
}
function reviewStats(items, now) {
  const all = Object.values(cleanItems(items));
  const mastered = all.filter(i => i.level >= MAX_LEVEL).length;
  const seen = all.reduce((s, i) => s + i.ok + i.miss, 0);
  const right = all.reduce((s, i) => s + i.ok, 0);
  const next = all.filter(i => i.due > now).sort((a, b) => a.due - b.due)[0] || null;
  return {
    tracked: all.length,
    due: all.filter(i => i.due <= now).length,
    mastered,
    accuracy: seen ? Math.round(right / seen * 100) : null,
    next: next ? { blockId: next.blockId, concept: next.concept, due: next.due, label: levelLabel(next.level) } : null
  };
}

/* ---------- streak: daily touch, freeze tokens ---------- */
const pad = n => (n < 10 ? '0' : '') + n;
const isKey = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
function dayKey(t) { const d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
function dayNum(k) { const p = k.split('-'); return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY); }
function dayDiff(a, b) { return dayNum(b) - dayNum(a); }

function cleanStreak(s) {
  s = s && typeof s === 'object' ? s : {};
  const days = Math.max(0, Math.floor(+s.days || 0));
  return {
    days,
    best: Math.max(days, Math.max(0, Math.floor(+s.best || 0))),
    last: isKey(s.last) ? s.last : null,
    tokens: Math.max(0, Math.min(MAX_TOKENS, Math.floor(+s.tokens || 0))),
    frozen: Array.isArray(s.frozen) ? s.frozen.filter(isKey).slice(-30) : []
  };
}
function streakState(raw, now, day) {
  const s = cleanStreak(raw);
  const today = isKey(day) ? day : dayKey(now);
  const todayDone = s.last === today;
  let days = s.days;
  if (s.last && !todayDone) {
    const gap = dayDiff(s.last, today);
    if (gap > 1 && s.tokens < gap - 1) days = 0;
    else if (gap < 0) days = s.days;
  }
  return {
    days,
    best: Math.max(s.best, days),
    tokens: s.tokens,
    maxTokens: MAX_TOKENS,
    todayDone,
    last: s.last,
    frozen: s.frozen.slice(),
    atRisk: !todayDone && days > 0,
    toNextToken: Math.max(0, (Math.floor(days / EARN_EVERY) + 1) * EARN_EVERY - days),
    nextTokenAt: (Math.floor(days / EARN_EVERY) + 1) * EARN_EVERY
  };
}
// Count today. A gap of one day continues the streak; a longer gap spends one freeze token per
// missed day when there are enough, otherwise the streak restarts at 1.
function touchStreak(raw, now, day) {
  const s = cleanStreak(raw);
  const today = isKey(day) ? day : dayKey(now);
  if (s.last === today) return { streak: s, state: streakState(s, now, today), earned: 0, kept: false, spent: 0 };
  const gap = s.last ? dayDiff(s.last, today) : null;
  if (gap !== null && gap < 1) return { streak: s, state: streakState(s, now, today), earned: 0, kept: false, spent: 0 };
  let days, spent = 0, kept = false;
  if (gap === null || gap === 1) {
    days = s.days + 1;
  } else {
    const need = gap - 1;
    if (s.tokens >= need) {
      s.tokens -= need; spent = need; kept = true;
      for (let i = need; i >= 1; i--) s.frozen.push(dayKey(now - i * DAY));
      days = s.days + 1;
    } else {
      days = 1;
    }
  }
  let earned = 0;
  if (days > 0 && days % EARN_EVERY === 0 && s.tokens < MAX_TOKENS) { s.tokens += 1; earned = 1; }
  s.days = days;
  s.best = Math.max(s.best, days);
  s.last = today;
  s.frozen = s.frozen.slice(-30);
  return { streak: s, state: streakState(s, now, today), earned, kept, spent };
}

/* ---------- http plumbing ---------- */
function respond(res, code, obj) {
  if (res && typeof res.status === 'function' && typeof res.json === 'function') return res.status(code).json(obj);
  if (!res) return obj;
  if (!res.headersSent && typeof res.writeHead === 'function') {
    res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  }
  res.end(JSON.stringify(obj));
  return obj;
}
function uidOf(req) {
  if (!req) return null;
  return req.uid || (req.user && (req.user.id || req.user.uid)) || req.userId || null;
}
function bodyOf(req) {
  if (!req) return {};
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body || '{}'); } catch (e) { return {}; } }
  return {};
}
const cleanId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(s) ? s : null;
const cleanConcept = s => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 80);

async function load(store, uid) {
  const cur = (await store.getProgress(uid)) || { done: {}, prefs: {} };
  return cur;
}

function handlers(storeImpl) {
  const store = storeImpl || require('./store');

  async function GET(req, res) {
    const uid = uidOf(req);
    if (!uid) return respond(res, 401, { error: 'Not signed in.' });
    const cur = await load(store, uid);
    const now = Date.now();
    const items = cleanItems((cur.review || {}).items);
    return respond(res, 200, {
      items,
      due: dueList(items, now),
      stats: reviewStats(items, now),
      streak: streakState(cur.streak, now),
      serverTime: now
    });
  }

  async function POST(req, res) {
    const uid = uidOf(req);
    if (!uid) return respond(res, 401, { error: 'Not signed in.' });
    const inc = bodyOf(req);
    const now = Date.now();
    // A client timestamp is only trusted when it is close to ours, so nobody can fake the schedule.
    const at = Math.abs((+inc.at || 0) - now) < 5 * 60000 ? +inc.at : now;
    const day = isKey(inc.day) && Math.abs(dayDiff(dayKey(now), inc.day)) <= 1 ? inc.day : dayKey(now);
    const cur = await load(store, uid);
    const next = { ...cur };

    if (inc.touch) {
      const r = touchStreak(cur.streak, at, day);
      next.streak = r.streak;
      await store.saveProgress(uid, next);
      return respond(res, 200, { streak: r.state, earned: r.earned, kept: r.kept, spent: r.spent, serverTime: now });
    }

    const blockId = cleanId(inc.blockId);
    if (!blockId) return respond(res, 400, { error: 'blockId is required.' });
    const r = record((cur.review || {}).items, blockId, cleanConcept(inc.concept), inc.ok === true, at, inc.lang);
    next.review = { v: 1, items: r.items };
    const t = touchStreak(cur.streak, at, day);
    next.streak = t.streak;
    await store.saveProgress(uid, next);
    return respond(res, 200, {
      item: r.item,
      items: r.items,
      due: dueList(r.items, now),
      stats: reviewStats(r.items, now),
      streak: t.state,
      serverTime: now
    });
  }

  return { 'GET /api/review': GET, 'POST /api/review': POST };
}

// Built lazily so requiring this file never opens the store as a side effect.
let ROUTES = null;
const routes = () => (ROUTES = ROUTES || handlers());

// Plain-node adapter for server/server.js. Returns true when it answered the request.
//   if (await review.handle(req, res, url, uid, () => body(req))) return;
async function handle(req, res, url, uid, readBody) {
  const key = req.method + ' ' + (url && url.pathname ? url.pathname : url);
  const fn = routes()[key];
  if (!fn) return false;
  let body = {};
  if (req.method === 'POST' && typeof readBody === 'function') {
    try { body = (await readBody()) || {}; } catch (e) { body = {}; }
  }
  await fn({ uid, body, headers: req.headers, url }, res);
  return true;
}

module.exports = {
  DAY, INTERVALS, MAX_LEVEL, MAX_TOKENS, EARN_EVERY,
  intervalFor, levelLabel, nextItem, cleanItems, record, dueList, reviewStats,
  cleanStreak, streakState, touchStreak, dayKey, dayDiff,
  handlers, handle, respond, routes
};
