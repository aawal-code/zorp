// Known blocks and their XP. XP is computed on the server from completed steps only.
module.exports = {
  LANGS: ['js', 'py'],
  BLOCKS: { vars: { lesson: 10, guided: 20, solo: 50 } },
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
