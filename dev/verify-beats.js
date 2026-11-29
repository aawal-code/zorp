// DEV ONLY: node dev/verify-beats.js [blockId...]  -> validates web/content/*.js beats (schema + runs every ref in node / python3).
const fs = require('fs'), cp = require('child_process'), path = require('path');
const dir = path.join(__dirname, '..', 'web', 'content');
const only = process.argv.slice(2);
global.BEATS = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) { if (only.length && !only.includes(f.replace('.js', ''))) continue; new Function('BEATS', fs.readFileSync(path.join(dir, f), 'utf8'))(BEATS); }
let bad = 0, n = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const pick = (o, l) => (o && typeof o === 'object' && !Array.isArray(o) && (l in o) ? o[l] : o);
function runJS(code, exprs) {
  const out = [], r = [];
  try { new Function('console', '__r', code + '\n;' + exprs.map(e => `try{__r.push({ok:true,v:(${e})})}catch(e){__r.push({ok:false,e:String(e)})}`).join(';'))({ log: (...a) => out.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')) }, r); } catch (e) { return { error: String(e) }; }
  return { out: out.join('\n'), results: r.map(x => x.ok ? { ok: true, v: JSON.parse(JSON.stringify(x.v === undefined ? null : x.v)) } : x) };
}
function runPY(code, exprs) {
  const prog = code + '\nimport json\n__r=[]\n' + exprs.map(e => `try:\n    __r.append({"ok":True,"v":(${e})})\nexcept Exception as e:\n    __r.append({"ok":False,"e":str(e)})`).join('\n') + '\nprint("@@"+json.dumps(__r))';
  const o = cp.spawnSync('python3', ['-c', prog], { encoding: 'utf8', timeout: 10000 });
  const s = o.stdout || '', i = s.lastIndexOf('@@'); if (i < 0) return { error: (o.stderr || '').split('\n').filter(Boolean).pop() || 'no output' };
  return { out: s.slice(0, i).replace(/\n$/, ''), results: JSON.parse(s.slice(i + 2)) };
}
function exec(lang, code, checks) {
  const exprs = checks.filter(c => c.expr !== undefined).map(c => pick(c.expr, lang));
  const r = (lang === 'js' ? runJS : runPY)(code, exprs); return r;
}
function checkAll(tag, lang, code, checks, expectFail) {
  n++; if (typeof code !== 'string') return fail(tag, lang, 'missing code');
  const r = exec(lang, code, checks);
  if (r.error) { if (expectFail) return; return fail(tag, lang, 'error', r.error); }
  let k = 0, anyBad = false;
  checks.forEach(c => {
    let ok;
    if (c.out !== undefined) ok = r.out.trim() === String(c.out).trim();
    else { const x = r.results[k++]; ok = x && x.ok && same(x.v, c.expect); }
    if (!ok) { anyBad = true; if (!expectFail) fail(tag, lang, JSON.stringify(c).slice(0, 120)); }
  });
  if (expectFail && !anyBad) fail(tag, lang, 'broken code passes all checks');
}
const need = (cond, tag, msg) => { n++; if (!cond) fail(tag, msg); };
for (const [id, B] of Object.entries(BEATS)) {
  need(B.concept && B.intro && Array.isArray(B.beats) && B.beats.length >= 5, id, 'concept/intro/beats(>=5)');
  need(B.beats.some(b => b.t === 'mastery'), id, 'needs a mastery beat');
  B.beats.forEach((b, i) => {
    const tag = id + '#' + i + ':' + b.t;
    need(b.title && b.say && b.say.length <= 200, tag, 'title + say(<=200)');
    for (const lang of ['js', 'py']) {
      if (b.t === 'predict') {
        for (const q of [b, b.twin].filter(Boolean)) {
          need(q.options && q.options[lang] && q.options[lang].length >= 3 && q.answer && typeof q.answer[lang] === 'number' && q.why, tag, 'predict fields ' + lang);
          if (!q.code || !q.code[lang]) continue; n++;
          const r = (lang === 'js' ? runJS : runPY)(q.code[lang], []);
          if (r.error) fail(tag, lang, 'code error', r.error);
          else if (r.out.trim() !== String(q.output[lang]).trim() || String(q.options[lang][q.answer[lang]]).trim() !== String(q.output[lang]).trim()) fail(tag, lang, 'output/answer mismatch', JSON.stringify(r.out));
        }
        need(b.twin, tag, 'predict needs twin');
      } else if (b.t === 'poke') { need(b.task && b.start && b.goal && b.coach, tag, 'poke fields'); checkAll(tag, lang, b.ref && b.ref[lang], b.checks || []); }
      else if (b.t === 'fix') { need(b.broken && b.bugs && b.bugs.length && b.hints && b.hints.length >= 2, tag, 'fix fields'); checkAll(tag, lang, b.ref && b.ref[lang], b.checks || []); checkAll(tag + ' broken', lang, b.broken && b.broken[lang], b.checks || [], true); }
      else if (b.t === 'build') { need(b.goal && b.steps && b.steps.length >= 2, tag, 'build steps>=2'); (b.steps || []).forEach((s, k) => { need(s.say && s.add, tag + '.' + k, 'step fields'); checkAll(tag + '.' + k, lang, s.ref && s.ref[lang], s.checks || []); }); }
      else if (b.t === 'mastery') { need(b.tasks && b.tasks.length === 3, tag, '3 tasks'); (b.tasks || []).forEach((t, k) => { need(t.prompt && t.fn && t.checks && t.checks.length >= 4, tag + '.' + k, 'task fields, >=4 checks'); checkAll(tag + '.' + k, lang, t.ref && t.ref[lang], t.checks || []); }); }
      else need(false, tag, 'unknown beat type');
    }
  });
  const txt = JSON.stringify(B); const py = /def [a-z]+[A-Z]/; n++; if (py.test(txt.replace(/"js":"[^"]*"/g, ''))) { /* camelCase def in a py string would be odd */ }
}
console.log(bad ? bad + ' FAILURES' : 'ALL OK', '(' + n + ' checks, ' + Object.keys(BEATS).length + ' blocks)');
process.exit(bad ? 1 : 0);
