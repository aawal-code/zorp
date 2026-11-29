// Known blocks and their XP. XP is computed on the server from completed steps only.
module.exports = {
  LANGS: ['js', 'py'],
  RANKS: [['Rookie', 0], ['Coder', 100], ['Hacker', 300], ['Wizard', 600], ['Architect', 1000], ['Legend', 1500]],
  rankIdx(xp) { let i = 0; module.exports.RANKS.forEach((r, k) => { if (xp >= r[1]) i = k; }); return i; },
  AVATARS: ['terminal', 'bolt', 'rocket', 'ghost', 'cube', 'bug', 'flame', 'brackets', 'chip', 'crown', 'planet', 'star', 'heart', 'shield', 'bot', 'coffee', 'music', 'gamepad', 'sword', 'wand', 'gem', 'leaf', 'mountain', 'moon'],
  BANNERS: ['grid', 'aurora', 'sunset', 'ocean', 'matrix', 'mono', 'dots', 'waves', 'custom', 'img'],
  SHAPES: ['squircle', 'circle'],
  COLORS: ['#C6F94B', '#46E3FF', '#ffb347', '#ff6b9a', '#b794ff', '#ff6b6b', '#6dffa3', '#e8eef5', '#4b8bff', '#ffe14b', '#ff8a4b', '#2dd4bf'],
  totalXp(done) { return module.exports.LANGS.reduce((s, l) => s + module.exports.xpFor(done, l), 0); },
  blocksCleared(done) { const o = {}; for (const l of module.exports.LANGS) o[l] = Object.keys(module.exports.BLOCKS).filter(b => done[l] && done[l][b] && done[l][b].lesson && done[l][b].guided && done[l][b].solo).length; return o; },
  cleanProfile(p) {
    const B = module.exports; p = p && typeof p === 'object' ? p : {};
    const hx = (v, d) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d;
    return { avatar: B.AVATARS.includes(p.avatar) || /^px([1-9]|1[0-2])$/.test(p.avatar) || p.avatar === 'pic' ? p.avatar : 'terminal', color: B.COLORS.includes(p.color) ? p.color : B.COLORS[0], banner: B.BANNERS.includes(p.banner) ? p.banner : 'grid', g1: hx(p.g1, '#C6F94B'), g2: hx(p.g2, '#7a5cff'), ang: Math.max(0, Math.min(360, Math.round(+p.ang) || 135)), ring1: hx(p.ring1, ''), ring2: hx(p.ring2, ''), shape: B.SHAPES.includes(p.shape) ? p.shape : 'squircle', bio: String(p.bio || '').replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 140) };
  },
  pubProfile(d) { d = d || {}; const pr = module.exports.cleanProfile(d.profile); pr.picv = d.picv || null; pr.banv = d.banv || null; if (pr.avatar === 'pic' && !pr.picv) pr.avatar = 'terminal'; if (pr.banner === 'img' && !pr.banv) pr.banner = 'grid'; return pr; },
  IDS: ['vars', 'decide', 'loops', 'lists', 'strings', 'dicts', 'transform', 'recursion', 'search', 'boss', 'funcs', 'errors', 'sorting', 'nested', 'oop', 'structures'],
  BLOCKS: Object.fromEntries(['vars', 'decide', 'loops', 'lists', 'strings', 'dicts', 'transform', 'recursion', 'search', 'boss', 'funcs', 'errors', 'sorting', 'nested', 'oop', 'structures'].map(i => [i, { lesson: 10, guided: 25, solo: 60 }])),
  diff(a, b) { const out = []; const A = module.exports.clean(a), Bn = module.exports.clean(b); for (const l of Object.keys(Bn)) for (const bl of Object.keys(Bn[l])) for (const st of Object.keys(Bn[l][bl])) if (!(A[l] && A[l][bl] && A[l][bl][st])) out.push({ l, b: bl, s: st }); return out; },
  streak(act) {
    const days = new Set((act || []).map(a => new Date(a.t).toISOString().slice(0, 10)));
    let n = 0; const d = new Date();
    if (!days.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() - 1);
    while (days.has(d.toISOString().slice(0, 10))) { n++; d.setUTCDate(d.getUTCDate() - 1); }
    return n;
  },
  xpFor(done, lang) {
    let xp = 0;
    const l = (done && done[lang]) || {};
    for (const [b, steps] of Object.entries(l)) {
      const def = module.exports.BLOCKS[b];
      if (!def || typeof steps !== 'object') continue;
      for (const s of Object.keys(def)) if (steps[s] === true) xp += def[s];
    }
    return xp;
  },
  clean(done) {
    const out = {};
    for (const lang of module.exports.LANGS) {
      const l = done && done[lang];
      if (!l || typeof l !== 'object') continue;
      for (const [b, def] of Object.entries(module.exports.BLOCKS)) {
        const s = l[b];
        if (!s || typeof s !== 'object') continue;
        for (const step of Object.keys(def)) if (s[step] === true) {
          out[lang] = out[lang] || {}; out[lang][b] = out[lang][b] || {}; out[lang][b][step] = true;
        }
      }
    }
    return out;
  },
  merge(a, b) {
    const out = module.exports.clean(a);
    const nb = module.exports.clean(b);
    for (const lang of Object.keys(nb)) for (const bl of Object.keys(nb[lang])) for (const s of Object.keys(nb[lang][bl])) {
      out[lang] = out[lang] || {}; out[lang][bl] = out[lang][bl] || {}; out[lang][bl][s] = true;
    }
    return out;
  },
};
