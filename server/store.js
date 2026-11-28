// Storage: Postgres when DATABASE_URL is set, otherwise a local JSON file (dev only).
const fs = require('fs'), path = require('path');
function jsonStore() {
  const file = process.env.DATA_FILE || path.join(__dirname, 'data', 'db.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let db = { next: 1, users: [], progress: {} };
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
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
  };
}
function pgStore() {
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'off' ? false : { rejectUnauthorized: false }, max: 4 });
  return {
    async init() {
      await pool.query(`CREATE TABLE IF NOT EXISTS zorp_users(id SERIAL PRIMARY KEY, username TEXT NOT NULL, lc TEXT NOT NULL UNIQUE, hash TEXT NOT NULL, created TIMESTAMPTZ DEFAULT now())`);
      await pool.query(`CREATE TABLE IF NOT EXISTS zorp_progress(user_id INT PRIMARY KEY REFERENCES zorp_users(id), data JSONB NOT NULL, updated TIMESTAMPTZ DEFAULT now())`);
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
  };
}
module.exports = process.env.DATABASE_URL ? pgStore() : jsonStore();
