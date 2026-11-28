// Known blocks and their XP. XP is computed on the server from completed steps only.
module.exports = {
  LANGS: ['js', 'py'],
  IDS: ['vars', 'decide', 'loops', 'lists', 'strings', 'dicts', 'transform', 'recursion', 'search', 'boss'],
  BLOCKS: Object.fromEntries(['vars', 'decide', 'loops', 'lists', 'strings', 'dicts', 'transform', 'recursion', 'search', 'boss'].map(i => [i, { lesson: 10, guided: 25, solo: 60 }])),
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
