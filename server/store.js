// Storage: Postgres when DATABASE_URL is set, otherwise a local JSON file (dev only).
const fs = require('fs'), path = require('path');
function jsonStore() {
  const file = process.env.DATA_FILE || path.join(__dirname, 'data', 'db.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let db = { next: 1, users: [], progress: {} };
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  db.media = db.media || {}; db.posts = db.posts || []; db.likes = db.likes || []; db.comments = db.comments || []; db.pn = db.pn || 1; db.cn = db.cn || 1;
  const save = () => fs.writeFileSync(file, JSON.stringify(db));
  return {
    async init() {},
    async createUser(username, hash) {
      if (db.users.some(u => u.lc === username.toLowerCase())) return null;
      const u = { id: db.next++, username, lc: username.toLowerCase(), hash };
      db.users.push(u); save(); return u.id;
    },
    async userByName(n) { return db.users.find(u => u.lc === n.toLowerCase()) || null; },
    async userById(id) { return db.users.find(u => u.id === id) || null; },
    async getProgress(id) { return db.progress[id] || null; },
    async saveProgress(id, data) { db.progress[id] = data; save(); },
    async allProgress() { return db.users.map(u => ({ username: u.username, data: db.progress[u.id] || {} })); },
    async getMedia(id, kind) { return db.media[id + ':' + kind] || null; },
    async setMedia(id, kind, data, v) { db.media[id + ':' + kind] = { data, v }; save(); },
    async delMedia(id, kind) { delete db.media[id + ':' + kind]; save(); },
    async ensurePost(uid, key, kind, text) { if (db.posts.some(p => p.uid === uid && p.key === key)) return; db.posts.push({ id: db.pn++, uid, key, kind, text, at: Date.now() }); save(); },
    _post(p, viewer) { const u = db.users.find(x => x.id === p.uid); return { id: p.id, uid: p.uid, username: u ? u.username : '?', kind: p.kind, text: p.text, at: p.at, likes: db.likes.filter(l => l.pid === p.id).length, liked: !!viewer && db.likes.some(l => l.pid === p.id && l.uid === viewer), comments: db.comments.filter(c => c.pid === p.id).length }; },
    async listPosts(uid, viewer) { return db.posts.filter(p => p.uid === uid).sort((a, b) => b.id - a.id).slice(0, 40).map(p => this._post(p, viewer)); },
    async getPost(id, viewer) { const p = db.posts.find(x => x.id === id); return p ? this._post(p, viewer) : null; },
    async toggleLike(pid, uid) { const i = db.likes.findIndex(l => l.pid === pid && l.uid === uid); if (i >= 0) db.likes.splice(i, 1); else db.likes.push({ pid, uid }); save(); return { liked: i < 0, likes: db.likes.filter(l => l.pid === pid).length }; },
    async addComment(pid, uid, text) { const c = { id: db.cn++, pid, uid, text, at: Date.now() }; db.comments.push(c); save(); return c.id; },
    async listComments(pid) { return db.comments.filter(c => c.pid === pid).slice(-60).map(c => ({ id: c.id, uid: c.uid, username: (db.users.find(u => u.id === c.uid) || {}).username || '?', text: c.text, at: c.at })); },
    async getComment(id) { const c = db.comments.find(x => x.id === id); return c ? { id: c.id, uid: c.uid, pid: c.pid } : null; },
    async delComment(id) { db.comments = db.comments.filter(c => c.id !== id); save(); },
    async postOwner(pid) { const p = db.posts.find(x => x.id === pid); return p ? p.uid : null; },
  };
}
function pgStore() {
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'off' ? false : { rejectUnauthorized: false }, max: 4 });
  return {
    async init() {
      await pool.query(`CREATE TABLE IF NOT EXISTS zorp_users(id SERIAL PRIMARY KEY, username TEXT NOT NULL, lc TEXT NOT NULL UNIQUE, hash TEXT NOT NULL, created TIMESTAMPTZ DEFAULT now())`);
      await pool.query(`CREATE TABLE IF NOT EXISTS zorp_progress(user_id INT PRIMARY KEY REFERENCES zorp_users(id), data JSONB NOT NULL, updated TIMESTAMPTZ DEFAULT now())`);
      await pool.query(`CREATE TABLE IF NOT EXISTS zorp_media(user_id INT NOT NULL REFERENCES zorp_users(id) ON DELETE CASCADE, kind TEXT NOT NULL, v TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(user_id,kind))`);
      await pool.query(`CREATE TABLE IF NOT EXISTS zorp_posts(id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES zorp_users(id) ON DELETE CASCADE, key TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, created TIMESTAMPTZ DEFAULT now(), UNIQUE(user_id,key))`);
      await pool.query(`CREATE TABLE IF NOT EXISTS zorp_likes(post_id INT NOT NULL REFERENCES zorp_posts(id) ON DELETE CASCADE, user_id INT NOT NULL REFERENCES zorp_users(id) ON DELETE CASCADE, PRIMARY KEY(post_id,user_id))`);
      await pool.query(`CREATE TABLE IF NOT EXISTS zorp_comments(id SERIAL PRIMARY KEY, post_id INT NOT NULL REFERENCES zorp_posts(id) ON DELETE CASCADE, user_id INT NOT NULL REFERENCES zorp_users(id) ON DELETE CASCADE, text TEXT NOT NULL, created TIMESTAMPTZ DEFAULT now())`);
    },
    async createUser(username, hash) {
      const r = await pool.query('INSERT INTO zorp_users(username,lc,hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id', [username, username.toLowerCase(), hash]);
      return r.rows[0] ? r.rows[0].id : null;
    },
    async userByName(n) { const r = await pool.query('SELECT id,username,hash FROM zorp_users WHERE lc=$1', [n.toLowerCase()]); return r.rows[0] || null; },
    async userById(id) { const r = await pool.query('SELECT id,username,hash FROM zorp_users WHERE id=$1', [id]); return r.rows[0] || null; },
    async getProgress(id) { const r = await pool.query('SELECT data FROM zorp_progress WHERE user_id=$1', [id]); return r.rows[0] ? r.rows[0].data : null; },
    async saveProgress(id, data) { await pool.query('INSERT INTO zorp_progress(user_id,data) VALUES($1,$2) ON CONFLICT (user_id) DO UPDATE SET data=$2, updated=now()', [id, JSON.stringify(data)]); },
    async allProgress() { const r = await pool.query('SELECT u.username, p.data FROM zorp_users u JOIN zorp_progress p ON p.user_id=u.id'); return r.rows; },
    async getMedia(id, kind) { const r = await pool.query('SELECT data,v FROM zorp_media WHERE user_id=$1 AND kind=$2', [id, kind]); return r.rows[0] || null; },
    async setMedia(id, kind, data, v) { await pool.query('INSERT INTO zorp_media(user_id,kind,v,data) VALUES($1,$2,$3,$4) ON CONFLICT (user_id,kind) DO UPDATE SET v=$3, data=$4', [id, kind, v, data]); },
    async delMedia(id, kind) { await pool.query('DELETE FROM zorp_media WHERE user_id=$1 AND kind=$2', [id, kind]); },
    async ensurePost(uid, key, kind, text) { await pool.query('INSERT INTO zorp_posts(user_id,key,kind,text) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING', [uid, key, kind, text]); },
    _sel: `SELECT p.id, p.user_id AS uid, u.username, p.kind, p.text, (extract(epoch from p.created)*1000)::bigint AS at, (SELECT count(*) FROM zorp_likes l WHERE l.post_id=p.id)::int AS likes, EXISTS(SELECT 1 FROM zorp_likes l WHERE l.post_id=p.id AND l.user_id=$2) AS liked, (SELECT count(*) FROM zorp_comments c WHERE c.post_id=p.id)::int AS comments FROM zorp_posts p JOIN zorp_users u ON u.id=p.user_id`,
    async listPosts(uid, viewer) { const r = await pool.query(this._sel + ' WHERE p.user_id=$1 ORDER BY p.id DESC LIMIT 40', [uid, viewer || 0]); return r.rows.map(x => ({ ...x, at: +x.at })); },
    async getPost(id, viewer) { const r = await pool.query(this._sel + ' WHERE p.id=$1', [id, viewer || 0]); return r.rows[0] ? { ...r.rows[0], at: +r.rows[0].at } : null; },
    async toggleLike(pid, uid) { const d = await pool.query('DELETE FROM zorp_likes WHERE post_id=$1 AND user_id=$2', [pid, uid]); if (!d.rowCount) await pool.query('INSERT INTO zorp_likes(post_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [pid, uid]); const c = await pool.query('SELECT count(*)::int AS n FROM zorp_likes WHERE post_id=$1', [pid]); return { liked: !d.rowCount, likes: c.rows[0].n }; },
    async addComment(pid, uid, text) { const r = await pool.query('INSERT INTO zorp_comments(post_id,user_id,text) VALUES($1,$2,$3) RETURNING id', [pid, uid, text]); return r.rows[0].id; },
    async listComments(pid) { const r = await pool.query('SELECT c.id, c.user_id AS uid, u.username, c.text, (extract(epoch from c.created)*1000)::bigint AS at FROM (SELECT * FROM zorp_comments WHERE post_id=$1 ORDER BY id DESC LIMIT 60) c JOIN zorp_users u ON u.id=c.user_id ORDER BY c.id', [pid]); return r.rows.map(x => ({ ...x, at: +x.at })); },
    async getComment(id) { const r = await pool.query('SELECT id, user_id AS uid, post_id AS pid FROM zorp_comments WHERE id=$1', [id]); return r.rows[0] || null; },
    async delComment(id) { await pool.query('DELETE FROM zorp_comments WHERE id=$1', [id]); },
    async postOwner(pid) { const r = await pool.query('SELECT user_id FROM zorp_posts WHERE id=$1', [pid]); return r.rows[0] ? r.rows[0].user_id : null; },
  };
}
module.exports = process.env.DATABASE_URL ? pgStore() : jsonStore();
