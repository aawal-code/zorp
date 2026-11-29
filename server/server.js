const http = require('http'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const store = require('./store');
const B = require('./blocks');
const SECRET = process.env.APP_SECRET || 'dev-only-secret';
const PORT = process.env.PORT || 8787;
const ORIGIN = process.env.CORS_ORIGIN || '*';
const WEB = process.env.WEB_DIR || path.join(__dirname, '..', 'web');

const hashPw = (pw, salt = crypto.randomBytes(16).toString('hex')) => salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex');
const checkPw = (pw, stored) => { const [s, h] = stored.split(':'); const x = hashPw(pw, s).split(':')[1]; return crypto.timingSafeEqual(Buffer.from(x), Buffer.from(h)); };
const sign = s => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
const makeToken = id => { const p = id + '.' + (Date.now() + 30 * 864e5); return p + '.' + sign(p); };
function readToken(t) {
  const [id, exp, sig] = String(t || '').split('.');
  if (!sig || sign(id + '.' + exp) !== sig || Date.now() > +exp) return null;
  return +id;
}
const hits = new Map();
function limited(ip) {
  const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < 60000);
  a.push(now); hits.set(ip, a); return a.length > 20;
}
function send(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'access-control-allow-origin': ORIGIN, 'access-control-allow-headers': 'content-type,authorization', 'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS' });
  res.end(JSON.stringify(obj));
}
const review = require('./review');
const share = require('./share');
const body = (req, max = 50000) => new Promise((ok, no) => { let d = ''; req.on('data', c => { d += c; if (d.length > max) { req.destroy(); no(); } }); req.on('end', () => { try { ok(JSON.parse(d || '{}')); } catch { ok({}); } }); });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

async function ensureMilestones(uid, d) {
  d = d || {}; const done = B.clean(d.done), tot = B.totalXp(done);
  for (const l of B.LANGS) for (const b of B.IDS) { const x = done[l] && done[l][b]; if (x && x.lesson && x.guided && x.solo) await store.ensurePost(uid, 'blk:' + l + ':' + b, 'block', l + ':' + b); }
  for (let i = 1; i <= B.rankIdx(tot); i++) await store.ensurePost(uid, 'rank:' + i, 'rank', String(i));
  const st = B.streak(d.act); for (const n of [3, 7, 14, 30]) if (st >= n) await store.ensurePost(uid, 'streak:' + n, 'streak', String(n));
}

async function api(req, res, url) {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const ip = req.socket.remoteAddress;
  const r = url.pathname;
  if (r === '/api/health') return send(res, 200, { ok: true });
  if (r === '/api/signup' || r === '/api/login') {
    if (limited(ip)) return send(res, 429, { error: 'Too many tries. Wait a minute.' });
    const { username, password } = await body(req);
    if (typeof username !== 'string' || typeof password !== 'string') return send(res, 400, { error: 'Missing fields.' });
    if (r === '/api/signup') {
      if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return send(res, 400, { error: 'Username: 3-20 letters, numbers or _.' });
      if (password.length < 6 || password.length > 100) return send(res, 400, { error: 'Password needs at least 6 characters.' });
      const id = await store.createUser(username, hashPw(password));
      if (!id) return send(res, 409, { error: 'That username is taken.' });
      return send(res, 200, { token: makeToken(id), username });
    }
    const u = await store.userByName(username);
    if (!u || !checkPw(password, u.hash)) return send(res, 401, { error: 'Wrong username or password.' });
    return send(res, 200, { token: makeToken(u.id), username: u.username });
  }
  if (r === '/api/leaderboard') {
    const lang = url.searchParams.get('lang');
    const rows = (await store.allProgress()).map(p => {
      const done = B.clean((p.data || {}).done);
      const xp = lang && lang !== 'all' ? B.xpFor(done, lang) : B.LANGS.reduce((s, l) => s + B.xpFor(done, l), 0);
      const pr = B.pubProfile(p.data), tot = B.totalXp(done);
      return { username: p.username, xp, rank: B.RANKS[B.rankIdx(tot)][0], rankIdx: B.rankIdx(tot), avatar: pr.avatar, color: pr.color, shape: pr.shape, picv: pr.picv, ring1: pr.ring1, ring2: pr.ring2 };
    }).filter(x => x.xp > 0).sort((a, b) => b.xp - a.xp).slice(0, 25);
    return send(res, 200, { rows });
  }
  const pm = /^\/api\/profile\/([A-Za-z0-9_]{3,20})$/.exec(r);
  if (pm && req.method === 'GET') {
    const u = await store.userByName(pm[1]);
    if (!u) return send(res, 404, { error: 'No such player.' });
    const d = (await store.getProgress(u.id)) || {}, done = B.clean(d.done), tot = B.totalXp(done);
    const all = (await store.allProgress()).map(p => ({ u: p.username, xp: B.totalXp(B.clean((p.data || {}).done)) })).filter(x => x.xp > 0).sort((a, b) => b.xp - a.xp);
    const pos = all.findIndex(x => x.u === u.username), xpl = {}; B.LANGS.forEach(l => xpl[l] = B.xpFor(done, l));
    return send(res, 200, { username: u.username, ...B.pubProfile(d), xp: tot, xpByLang: xpl, rank: B.RANKS[B.rankIdx(tot)][0], rankIdx: B.rankIdx(tot), position: pos < 0 ? null : pos + 1, players: all.length, blocks: B.blocksCleared(done), streak: B.streak(d.act) });
  }
  const am = /^\/api\/(avatar|banner)\/([A-Za-z0-9_]{3,20})$/.exec(r);
  if (am && req.method === 'GET') {
    const u = await store.userByName(am[2]), md = u && await store.getMedia(u.id, am[1]);
    if (!md) return send(res, 404, { error: 'No picture.' });
    res.writeHead(200, { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=31536000, immutable', 'cross-origin-resource-policy': 'cross-origin', 'content-security-policy': "default-src 'none'" });
    return res.end(Buffer.from(md.data, 'base64'));
  }
  const tk = /^Bearer (.+)$/.exec(req.headers.authorization || ''), viewer = tk ? readToken(tk[1]) : null;
  if (/^\/api\/(share|duel)(\/|$)/.test(url.pathname)) return share.handle(req, res, url, { uid: viewer, send, body, limited, ip, user: null });
  const pl = /^\/api\/posts\/([A-Za-z0-9_]{3,20})$/.exec(r);
  if (pl && req.method === 'GET') {
    const u = await store.userByName(pl[1]); if (!u) return send(res, 404, { error: 'No such player.' });
    await ensureMilestones(u.id, await store.getProgress(u.id));
    return send(res, 200, { posts: await store.listPosts(u.id, viewer) });
  }
  const po = /^\/api\/post\/(\d{1,9})$/.exec(r);
  if (po && req.method === 'GET') {
    const p = await store.getPost(+po[1], viewer); if (!p) return send(res, 404, { error: 'Post not found.' });
    const cs = await store.listComments(p.id), cache = {};
    for (const c of cs) { if (!cache[c.uid]) cache[c.uid] = B.pubProfile(await store.getProgress(c.uid)); const pr = cache[c.uid]; c.avatar = pr.avatar; c.color = pr.color; c.shape = pr.shape; c.picv = pr.picv; c.ring1 = pr.ring1; c.ring2 = pr.ring2; delete c.uid; c.mine = false; }
    const ow = B.pubProfile(await store.getProgress(p.uid)); p.profile = { avatar: ow.avatar, color: ow.color, shape: ow.shape, picv: ow.picv, ring1: ow.ring1, ring2: ow.ring2 };
    const own = await store.listComments(p.id);
    cs.forEach((c, k) => { c.mine = !!viewer && own[k].uid === viewer; c.canDel = !!viewer && (own[k].uid === viewer || p.uid === viewer); });
    return send(res, 200, { post: p, comments: cs });
  }
  const uid = viewer;
  const user = uid && await store.userById(uid);
  if (!user) return send(res, 401, { error: 'Not signed in.' });
  if (await review.handle(req, res, url, uid, () => body(req))) return;
  if (r === '/api/me') return send(res, 200, { username: user.username });
  if (r === '/api/progress') {
    const cur = (await store.getProgress(uid)) || { done: {}, prefs: {} };
    if (req.method === 'PUT') {
      const inc = await body(req);
      const merged = B.merge(cur.done, inc.done), fresh = B.diff(cur.done, merged), now = Date.now();
      const act = (cur.act || []).concat(fresh.map(f => ({ ...f, t: now }))).slice(-60);
      const next = { ...cur, done: merged, act, prefs: typeof inc.prefs === 'object' && inc.prefs ? { lang: String(inc.prefs.lang || '').slice(0, 8) } : cur.prefs };
      await store.saveProgress(uid, next); await ensureMilestones(uid, next);
      return send(res, 200, { ...next, act: undefined });
    }
    return send(res, 200, cur);
  }
  if (r === '/api/profile' && req.method === 'PUT') {
    const cur = (await store.getProgress(uid)) || { done: {}, prefs: {} };
    const inc = await body(req), prof = B.cleanProfile({ ...cur.profile, ...inc }); if (prof.avatar === 'pic' && !cur.picv) prof.avatar = 'terminal'; if (prof.banner === 'img' && !cur.banv) prof.banner = 'grid';
    await store.saveProgress(uid, { ...cur, profile: prof });
    return send(res, 200, prof);
  }
  const mm = /^\/api\/media\/(avatar|banner)$/.exec(r);
  if (mm && req.method === 'POST') {
    if (limited(ip)) return send(res, 429, { error: 'Too many tries. Wait a minute.' });
    const kind = mm[1], maxB = kind === 'avatar' ? 52000 : 160000;
    const inc = await body(req, Math.ceil(maxB * 1.4) + 2000), b64 = typeof inc.data === 'string' ? inc.data : '';
    const tooBig = { error: 'Picture is too big (max ' + Math.round(maxB / 1000) + ' KB after resize).' };
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64) || b64.length > Math.ceil(maxB * 1.4)) return send(res, 400, tooBig);
    const buf = Buffer.from(b64, 'base64');
    if (buf.length > maxB || buf.length < 200) return send(res, 400, tooBig);
    if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) || !(buf[buf.length - 2] === 0xff && buf[buf.length - 1] === 0xd9)) return send(res, 400, { error: 'Only JPEG, PNG, WebP or GIF pictures are accepted.' });
    const cur = (await store.getProgress(uid)) || { done: {}, prefs: {} }, v = Date.now().toString(36);
    await store.setMedia(uid, kind, b64, v);
    const nx = { ...cur, [kind === 'avatar' ? 'picv' : 'banv']: v };
    nx.profile = B.cleanProfile({ ...cur.profile, [kind === 'avatar' ? 'avatar' : 'banner']: kind === 'avatar' ? 'pic' : 'img' });
    await store.saveProgress(uid, nx);
    return send(res, 200, { v });
  }
  if (mm && req.method === 'DELETE') {
    const kind = mm[1], cur = (await store.getProgress(uid)) || { done: {}, prefs: {} }, prof = B.cleanProfile(cur.profile);
    await store.delMedia(uid, kind);
    const nx = { ...cur }; delete nx[kind === 'avatar' ? 'picv' : 'banv'];
    if (kind === 'avatar' && prof.avatar === 'pic') prof.avatar = 'terminal';
    if (kind === 'banner' && prof.banner === 'img') prof.banner = 'grid';
    nx.profile = prof; await store.saveProgress(uid, nx);
    return send(res, 200, { ok: true });
  }
  const lk = /^\/api\/like\/(\d{1,9})$/.exec(r);
  if (lk && req.method === 'POST') { if (!(await store.postOwner(+lk[1]))) return send(res, 404, { error: 'Post not found.' }); return send(res, 200, await store.toggleLike(+lk[1], uid)); }
  const cm = /^\/api\/comment\/(\d{1,9})$/.exec(r);
  if (cm && req.method === 'POST') {
    if (limited(ip)) return send(res, 429, { error: 'Slow down a little.' });
    if (!(await store.postOwner(+cm[1]))) return send(res, 404, { error: 'Post not found.' });
    const inc = await body(req), t = String(inc.text || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 200);
    if (!t) return send(res, 400, { error: 'Write something first.' });
    return send(res, 200, { id: await store.addComment(+cm[1], uid, t) });
  }
  const dc = /^\/api\/comment\/(\d{1,9})$/.exec(r);
  if (dc && req.method === 'DELETE') {
    const c = await store.getComment(+dc[1]); if (!c) return send(res, 404, { error: 'Not found.' });
    if (c.uid !== uid && (await store.postOwner(c.pid)) !== uid) return send(res, 403, { error: 'Not allowed.' });
    await store.delComment(c.id); return send(res, 200, { ok: true });
  }
  if (r === '/api/dashboard') {
    const cur = (await store.getProgress(uid)) || { done: {}, prefs: {} };
    const done = B.clean(cur.done);
    const all = (await store.allProgress()).map(p => ({ u: p.username, xp: B.LANGS.reduce((s, l) => s + B.xpFor(B.clean((p.data || {}).done), l), 0) })).filter(x => x.xp > 0).sort((a, b) => b.xp - a.xp);
    const xp = {}; B.LANGS.forEach(l => xp[l] = B.xpFor(done, l));
    const total = B.LANGS.reduce((s, l) => s + xp[l], 0);
    const pos = all.findIndex(x => x.u === user.username);
    return send(res, 200, { username: user.username, xp, total, position: pos < 0 ? null : pos + 1, players: all.length, profile: B.pubProfile(cur), streak: B.streak(cur.act), recent: (cur.act || []).slice(-8).reverse(), done, prefs: cur.prefs || {} });
  }
  send(res, 404, { error: 'Not found.' });
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    let f = path.normalize(path.join(WEB, url.pathname === '/' ? 'index.html' : url.pathname));
    if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  } catch (e) { console.error(e); try { send(res, 500, { error: 'Server error.' }); } catch {} }
}).listen(PORT, async () => { await store.init(); await share.init(); console.log('zorp on', PORT); });
