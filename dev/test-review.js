// DEV ONLY: node dev/test-review.js
// Unit tests for the review loop, the streak and the /api/review route (piece E).
// Covers: the 1d/3d/7d schedule, miss handling, due() ordering, streak continuation, freeze
// tokens, the client (web/guide.js) matching the server math exactly, and the handlers.
process.env.DATA_FILE = '/tmp/zorp-test-db.json'; // keep the dev JSON store out of the repo
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const R = require('../server/review.js');
const W = require('../web/guide.js');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);

const DAY = 86400000;
// local noon, so a day key never lands on a boundary in any timezone
const at = (y, m, d, h) => new Date(y, m - 1, d, h == null ? 12 : h, 0, 0, 0).getTime();
const localKey = ts => {
  const d = new Date(ts), p = n => (n < 10 ? '0' : '') + n;
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
};
const plainRes = () => {
  const r = { code: 0, body: null, headersSent: false };
  r.writeHead = c => { r.code = c; r.headersSent = true; };
  r.end = b => { r.body = b ? JSON.parse(b) : null; };
  return r;
};
const expRes = () => {
  const r = {};
  r.status = c => { r.code = c; return r; };
  r.json = o => { r.body = o; return r; };
  return r;
};
const fakeStore = (seed) => {
  const db = seed ? JSON.parse(JSON.stringify(seed)) : {};
  return {
    async getProgress(id) { return db[id] ? JSON.parse(JSON.stringify(db[id])) : null; },
    async saveProgress(id, data) { db[id] = JSON.parse(JSON.stringify(data)); },
    db
  };
};
const same = (a, b, msg) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), msg);

/* ---------- schedule: 1d / 3d / 7d ---------- */
t('a new concept starts at level 0 and is due now', () => {
  const now = at(2026, 3, 2);
  const it = R.nextItem({ blockId: 'loops', concept: 'Loops', level: 0, due: now, last: 0 }, true, now);
  assert.strictEqual(it.level, 1);
  assert.strictEqual(it.due, now + 1 * DAY, 'first pass comes back in 1 day');
  assert.strictEqual(R.levelLabel(it.level), '1d');
});

t('ok steps 1d -> 3d -> 7d -> stays at 7d when mastered', () => {
  const now = at(2026, 3, 2);
  let it = { blockId: 'loops', concept: 'Loops', level: 0, ok: 0, miss: 0, due: now, last: 0 };
  it = R.nextItem(it, true, now);
  assert.deepStrictEqual([it.level, (it.due - now) / DAY], [1, 1]);
  it = R.nextItem(it, true, now);
  assert.deepStrictEqual([it.level, (it.due - now) / DAY], [2, 3]);
  it = R.nextItem(it, true, now);
  assert.deepStrictEqual([it.level, (it.due - now) / DAY], [3, 7]);
  assert.strictEqual(R.levelLabel(3), 'mastered');
  it = R.nextItem(it, true, now);
  assert.deepStrictEqual([it.level, (it.due - now) / DAY], [3, 7], 'mastered keeps cycling every 7d');
});

t('a miss drops one level and always comes back tomorrow', () => {
  const now = at(2026, 3, 2);
  let it = { blockId: 'loops', concept: 'Loops', level: 3, ok: 5, miss: 0, due: now, last: 0 };
  it = R.nextItem(it, false, now);
  assert.strictEqual(it.level, 2);
  assert.strictEqual(it.due, now + 1 * DAY);
  assert.strictEqual(it.retry, true);
  assert.strictEqual(it.miss, 1);
  assert.strictEqual(it.ok, 5, 'a miss never erases earlier passes');
  const fresh = R.nextItem({ blockId: 'x', concept: 'X', level: 0, ok: 0, miss: 0, due: now, last: 0 }, false, now);
  assert.strictEqual(fresh.level, 0, 'a miss on a new concept cannot go below 0');
  assert.strictEqual(fresh.due, now + 1 * DAY);
});

t('intervals and labels cover every level', () => {
  assert.deepStrictEqual([0, 1, 2, 3, 9].map(R.intervalFor), [1, 1, 3, 7, 7]);
  assert.deepStrictEqual([0, 1, 2, 3].map(R.levelLabel), ['new', '1d', '3d', 'mastered']);
});

/* ---------- due list ---------- */
t('due() returns only what is due, soonest first, and counts overdue days', () => {
  const now = at(2026, 3, 20);
  const items = {};
  items.a = { blockId: 'a', concept: 'A', level: 1, due: now - 3 * DAY, ok: 1, miss: 0, last: now - 4 * DAY };
  items.b = { blockId: 'b', concept: 'B', level: 2, due: now - 1 * DAY, ok: 2, miss: 1, last: now - 4 * DAY };
  items.c = { blockId: 'c', concept: 'C', level: 3, due: now + 2 * DAY, ok: 3, miss: 0, last: now };
  const due = R.dueList(items, now);
  assert.deepStrictEqual(due.map(x => x.blockId), ['a', 'b']);
  assert.deepStrictEqual(due.map(x => x.overdue), [3, 1]);
  assert.strictEqual(due[1].label, '3d');
  assert.strictEqual(R.reviewStats(items, now).due, 2);
  assert.strictEqual(R.reviewStats(items, now).mastered, 1);
});

t('record() keeps the concept, sets the language and never drops other items', () => {
  const now = at(2026, 3, 2);
  let r = R.record({}, 'loops', 'Loops', true, now, 'py');
  assert.strictEqual(r.item.concept, 'Loops');
  assert.strictEqual(r.item.lang, 'py');
  r = R.record(r.items, 'vars', 'Variables', false, now, 'js');
  assert.deepStrictEqual(Object.keys(r.items).sort(), ['loops', 'vars']);
  const again = R.record(r.items, 'loops', '', true, now + DAY, 'js');
  assert.strictEqual(again.item.concept, 'Loops', 'an empty concept keeps the old one');
  assert.strictEqual(again.item.level, 2);
});

t('junk in storage is cleaned instead of crashing the route', () => {
  const clean = R.cleanItems({
    ok: { blockId: 'vars', concept: 'Vars', level: 99, due: 'x', ok: -4, miss: '3' },
    bad: { nope: 1 },
    str: 'nope',
    lang: { blockId: 'loops', concept: 'Loops', level: 1, due: 5, lang: 'ruby' }
  });
  assert.deepStrictEqual(Object.keys(clean).sort(), ['lang', 'ok']);
  assert.strictEqual(clean.ok.level, R.MAX_LEVEL);
  assert.strictEqual(clean.ok.due, 0);
  assert.strictEqual(clean.ok.ok, 0);
  assert.strictEqual(clean.ok.miss, 3);
  assert.strictEqual(clean.lang.lang, '');
  assert.deepStrictEqual(R.cleanItems(null), {});
});

/* ---------- streak ---------- */
t('first touch starts the streak at 1, a second touch the same day changes nothing', () => {
  const a = R.touchStreak({}, at(2026, 3, 2), '2026-03-02');
  assert.strictEqual(a.state.days, 1);
  assert.strictEqual(a.state.todayDone, true);
  assert.strictEqual(a.earned, 0);
  const b = R.touchStreak(a.streak, at(2026, 3, 2, 22), '2026-03-02');
  assert.strictEqual(b.state.days, 1, 'touching twice in one day cannot inflate the streak');
  assert.strictEqual(b.streak.tokens, 0);
});

t('consecutive days build the streak, and day 7 earns a freeze token', () => {
  let s = {}, st;
  for (let d = 2; d <= 8; d++) {
    const ts = at(2026, 3, d);
    const r = R.touchStreak(s, ts, localKey(ts));
    s = r.streak; st = r.state;
    if (d < 8) assert.strictEqual(st.days, d - 1, 'day ' + d);
  }
  assert.strictEqual(st.days, 7);
  assert.strictEqual(st.tokens, 1, 'one token per 7 days');
  assert.strictEqual(st.best, 7);
  assert.strictEqual(st.todayDone, true);
  assert.strictEqual(st.nextTokenAt, 14);
  assert.strictEqual(st.toNextToken, 7);
});

t('tokens stop at the cap of 2', () => {
  let s = {}, st;
  for (let d = 0; d < 30; d++) {
    const ts = at(2026, 3, 2) + d * DAY;
    const r = R.touchStreak(s, ts, localKey(ts));
    s = r.streak; st = r.state;
  }
  assert.strictEqual(st.days, 30);
  assert.strictEqual(st.tokens, R.MAX_TOKENS);
  assert.strictEqual(st.best, 30);
});

t('a missed day breaks the streak, and a token is what saves it', () => {
  const d1 = at(2026, 3, 2), d3 = at(2026, 3, 4);
  const a = R.touchStreak({}, d1, localKey(d1));
  const broke = R.touchStreak(a.streak, d3, localKey(d3));
  assert.strictEqual(broke.state.days, 1, 'yesterday was missed, so the run restarts');
  assert.strictEqual(broke.spent, 0);
  assert.strictEqual(broke.state.best, 1);
  const saved = R.touchStreak({ days: 4, best: 4, last: localKey(d1), tokens: 1, frozen: [] }, d3, localKey(d3));
  assert.strictEqual(saved.state.days, 5, 'one token covers the missed day');
  assert.strictEqual(saved.kept, true);
  assert.strictEqual(saved.spent, 1);
  assert.strictEqual(saved.streak.tokens, 0);
  assert.deepStrictEqual(saved.streak.frozen, ['2026-03-03']);
});

t('a gap of two missed days spends two freeze tokens and keeps the streak', () => {
  const d1 = at(2026, 3, 2), d4 = at(2026, 3, 5);
  const a = R.touchStreak({ days: 6, best: 6, last: localKey(d1), tokens: 2, frozen: [] }, d4, localKey(d4));
  assert.strictEqual(a.state.days, 7, 'the streak survives on tokens');
  assert.strictEqual(a.kept, true);
  assert.strictEqual(a.spent, 2);
  assert.strictEqual(a.streak.tokens, 1, 'two spent, then day 7 earns one back');
  assert.deepStrictEqual(a.streak.frozen, ['2026-03-03', '2026-03-04'], 'both covered days are remembered');
  const broke = R.touchStreak({ days: 6, best: 6, last: localKey(d1), tokens: 1, frozen: [] }, d4, localKey(d4));
  assert.strictEqual(broke.state.days, 1, 'one token cannot cover two missed days');
  assert.strictEqual(broke.spent, 0, 'a token is never wasted on a gap it cannot cover');
  assert.strictEqual(broke.streak.tokens, 1);
});

t('without tokens a gap restarts the streak but keeps the best', () => {
  const d1 = at(2026, 3, 2), d6 = at(2026, 3, 7);
  const a = R.touchStreak({ days: 9, best: 9, last: localKey(d1), tokens: 0, frozen: [] }, d6, localKey(d6));
  assert.strictEqual(a.state.days, 1);
  assert.strictEqual(a.state.best, 9);
  assert.strictEqual(a.state.tokens, 0);
});

t('state() reports a broken streak as 0 before it is touched again', () => {
  const last = '2026-03-02', now = at(2026, 3, 8);
  const st = R.streakState({ days: 5, best: 5, last, tokens: 0 }, now);
  assert.strictEqual(st.days, 0, 'a dead streak does not keep showing 5');
  assert.strictEqual(st.best, 5);
  assert.strictEqual(st.todayDone, false);
  assert.strictEqual(st.atRisk, false);
  const alive = R.streakState({ days: 5, best: 5, last, tokens: 1 }, at(2026, 3, 4));
  assert.strictEqual(alive.days, 5, 'a token in hand keeps it alive across the gap');
  assert.strictEqual(alive.atRisk, true);
});

/* ---------- the browser copy matches the server exactly ---------- */
t('client and server schedule identically for every level and result', () => {
  const now = at(2026, 3, 2);
  for (const level of [0, 1, 2, 3]) for (const ok of [true, false]) {
    const prev = { blockId: 'loops', concept: 'Loops', level, ok: 2, miss: 1, due: now, last: 0, lang: 'js' };
    same(W.Review.nextItem(prev, ok, now), R.nextItem(prev, ok, now), 'level ' + level + ' ok ' + ok);
  }
});

t('client and server build the same streak over 24 uneven days', () => {
  W.Streak.clear();
  let server = {};
  const plan = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 23, 24, 25, 26];
  for (const offset of plan) {
    const ts = at(2026, 3, 2) + offset * DAY;
    const day = localKey(ts);
    const c = W.Streak.touch(ts);
    const r = R.touchStreak(server, ts, day);
    server = r.streak;
    assert.strictEqual(c.days, r.state.days, 'days differ on day offset ' + offset);
    assert.strictEqual(c.tokens, r.state.tokens, 'tokens differ on day offset ' + offset);
    assert.strictEqual(c.best, r.state.best, 'best differ on day offset ' + offset);
    same(c.frozen, r.state.frozen, 'frozen differ on day offset ' + offset);
  }
  const lastTs = at(2026, 3, 2) + 26 * DAY;
  assert.deepStrictEqual(
    [W.Streak.state(lastTs).days, W.Streak.state(lastTs).tokens, W.Streak.state(lastTs).best],
    [R.streakState(server, lastTs, localKey(lastTs)).days, R.streakState(server, lastTs, localKey(lastTs)).tokens, R.streakState(server, lastTs, localKey(lastTs)).best]
  );
  W.Streak.clear();
});

t('client Review.record -> due() follows the same schedule and sorts by urgency', () => {
  W.Review.clear();
  const now = at(2026, 3, 2);
  const a = W.Review.record('loops', 'Loops', true, { now, local: true });
  assert.strictEqual(a.level, 1);
  assert.strictEqual(a.due, now + DAY);
  assert.strictEqual(W.Review.due(now).length, 0, 'not due until tomorrow');
  assert.strictEqual(W.Review.due(now + DAY).length, 1);
  W.Review.record('vars', 'Variables', false, { now, local: true });
  const due = W.Review.due(now + 2 * DAY);
  assert.deepStrictEqual(due.map(x => x.blockId), ['vars', 'loops'], 'same due date: the more missed first');
  assert.strictEqual(due[0].overdue, 1);
  assert.strictEqual(W.Review.stats(now + 2 * DAY).tracked, 2);
  W.Review.clear();
  assert.strictEqual(W.Review.due(now).length, 0);
});

/* ---------- guide markup ---------- */
t('the bot is SVG with all three moods and no emoji characters', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'web', 'guide.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'web', 'guide.css'), 'utf8');
  const svg = W.Guide.svg();
  for (const cls of ['gd-bot', 'gd-eyes-open', 'gd-eyes-happy', 'gd-eyes-oops', 'gd-m-idle', 'gd-m-happy', 'gd-m-oops']) {
    assert.ok(svg.includes(cls), 'svg missing ' + cls);
    assert.ok(css.includes(cls), 'css missing ' + cls);
  }
  assert.deepStrictEqual(W.Guide.moods, ['idle', 'happy', 'oops']);
  const emoji = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  assert.ok(!emoji.test(svg), 'the bot must not use emoji glyphs');
  assert.ok(!/font-family[^;}]*emoji/i.test(css), 'no emoji font in the stylesheet');
  assert.ok(!/animation:[^;}]*\b(width|height|top|left|margin|box-shadow|filter)\b/.test(css),
    'animations must stay on transform/opacity for 60fps');
});

/* ---------- route ---------- */
t('GET /api/review rejects an anonymous request', async () => {
  const h = R.handlers(fakeStore());
  const res = plainRes();
  await h['GET /api/review']({ body: {} }, res);
  assert.strictEqual(res.code, 401);
});

t('POST /api/review records a result, saves it, and leaves progress alone', async () => {
  const store = fakeStore({ 7: { done: { js: { vars: { lesson: true } } }, prefs: { lang: 'js' } } });
  const h = R.handlers(store);
  const res = plainRes();
  const now = Date.now();
  await h['POST /api/review']({ uid: 7, body: { blockId: 'loops', concept: 'Loops', ok: true, lang: 'js', at: now } }, res);
  assert.strictEqual(res.code, 200);
  assert.strictEqual(res.body.item.level, 1);
  assert.ok(res.body.item.due > now + 23 * 3600000, 'due about a day out');
  assert.strictEqual(res.body.streak.days, 1, 'recording a review also touches the streak');
  assert.deepStrictEqual(store.db[7].done, { js: { vars: { lesson: true } } }, 'existing progress survives');
  assert.deepStrictEqual(store.db[7].prefs, { lang: 'js' });
  assert.ok(store.db[7].review.items.loops, 'review is stored in the progress blob');

  const get = plainRes();
  await h['GET /api/review']({ uid: 7 }, get);
  assert.strictEqual(get.code, 200);
  assert.strictEqual(get.body.stats.tracked, 1);
  assert.strictEqual(get.body.streak.days, 1);
});

t('POST /api/review validates input and ignores a client clock it cannot trust', async () => {
  const store = fakeStore();
  const h = R.handlers(store);
  const bad = plainRes();
  await h['POST /api/review']({ uid: 1, body: { blockId: '<script>', ok: true } }, bad);
  assert.strictEqual(bad.code, 400);

  const far = plainRes();
  const now = Date.now();
  await h['POST /api/review']({ uid: 1, body: { blockId: 'loops', concept: 'Loops', ok: true, at: now + 400 * DAY } }, far);
  assert.strictEqual(far.code, 200);
  assert.ok(far.body.item.last < now + 60000, 'a forged timestamp is replaced by the server clock');
  assert.ok(far.body.item.due < now + 2 * DAY);

  const clean = plainRes();
  await h['POST /api/review']({ uid: 1, body: { blockId: 'vars', concept: 'Bad <b>concept</b>\u0000', ok: false } }, clean);
  assert.strictEqual(clean.body.item.concept, 'Bad  b concept /b', 'angle brackets and control characters are neutralised');
});

t('POST /api/review with touch:true only counts the day', async () => {
  const store = fakeStore();
  const h = R.handlers(store);
  const res = plainRes();
  await h['POST /api/review']({ uid: 3, body: { touch: true } }, res);
  assert.strictEqual(res.code, 200);
  assert.strictEqual(res.body.streak.days, 1);
  assert.strictEqual(res.body.item, undefined);
});

t('handlers also answer through an express-style res', async () => {
  const store = fakeStore();
  const h = R.handlers(store);
  const res = expRes();
  await h['POST /api/review']({ uid: 5, body: { blockId: 'strings', concept: 'Strings', ok: true } }, res);
  assert.strictEqual(res.code, 200);
  assert.strictEqual(res.body.item.blockId, 'strings');
});

t('the plain-http adapter routes /api/review and leaves other paths alone', async () => {
  const store = fakeStore();
  const before = require.cache[require.resolve('../server/review.js')];
  const res = plainRes();
  const hit = await R.handle({ method: 'GET', headers: {} }, res, { pathname: '/api/review' }, null, null);
  assert.strictEqual(hit, true, 'known route is handled');
  assert.strictEqual(res.code, 401, 'and still requires a user');

  const miss = await R.handle({ method: 'GET', headers: {} }, plainRes(), { pathname: '/api/leaderboard' }, 1, null);
  assert.strictEqual(miss, false, 'unknown routes fall through to server.js');

  const bodyRes = plainRes();
  const read = async () => ({ blockId: 'lists', concept: 'Lists', ok: true });
  await R.handle({ method: 'POST', headers: {} }, bodyRes, { pathname: '/api/review' }, 9, read);
  assert.strictEqual(bodyRes.body.item.blockId, 'lists');
  assert.ok(before, 'review module loaded once');
});

t('requiring the module never opens the store', () => {
  const dataFile = path.join(__dirname, '..', 'server', 'data');
  assert.ok(!fs.existsSync(dataFile), 'server/data must not be created by requiring review.js');
});

/* ---------- run ---------- */
(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); pass++; }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      ' + (e && e.message ? e.message : e)); }
  }
  console.log((fail ? fail + ' FAILURES' : 'ALL OK') + ' (' + pass + ' tests)');
  process.exit(fail ? 1 : 0);
})();
