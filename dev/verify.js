// DEV ONLY: node dev/verify.js  -> runs every guided fill and solo reference (JS in node, Python in python3).
const fs = require('fs'), cp = require('child_process'), path = require('path');
const web = path.join(__dirname, '..', 'web');
const L = new Function(fs.readFileSync(web + '/lessons.js', 'utf8') + ';return {BLOCKS,soloChecks,stepChecks,same}')();
const F = require('./fills');
let bad = 0, n = 0;
function runJS(code, checks) { const r = []; try { new Function('__r', code + '\n;' + checks.map(c => `try{__r.push({ok:true,v:(${c.expr})})}catch(e){__r.push({ok:false,e:String(e)})}`).join(';'))(r); } catch (e) { return { error: String(e) }; } return { results: r.map(x => x.ok ? { ok: true, v: JSON.parse(JSON.stringify(x.v === undefined ? null : x.v)) } : x) }; }
function runPY(code, checks) {
  const prog = code + '\nimport json\n__r=[]\n' + checks.map(c => `try:\n    __r.append({"ok":True,"v":(${c.expr})})\nexcept Exception as e:\n    __r.append({"ok":False,"e":str(e)})`).join('\n') + '\nprint("@@"+json.dumps(__r))';
  const o = cp.spawnSync('python3', ['-c', prog], { encoding: 'utf8' });
  const m = /@@(.*)/.exec(o.stdout || ''); if (!m) return { error: (o.stderr || '').split('\n').filter(Boolean).pop() };
  return { results: JSON.parse(m[1]) };
}
function verify(tag, lang, code, checks) {
  n++; const r = (lang === 'js' ? runJS : runPY)(code, checks);
  if (r.error) { bad++; console.log('FAIL', tag, lang, r.error); return; }
  checks.forEach((c, i) => { const x = r.results[i]; if (!(x && x.ok && L.same(x.v, c.expect))) { bad++; console.log('FAIL', tag, lang, c.expr, JSON.stringify(x), JSON.stringify(c.expect)); } });
}
for (const b of L.BLOCKS) {
  for (const lang of ['js', 'py']) {
    const fills = F[b.id];
    b.guided.forEach((g, i) => {
      const code = b.guided.slice(0, i + 1).map((s, k) => s.add[lang].replace('____', fills[k][lang === 'js' ? 0 : 1])).join('\n\n');
      verify(b.id + ' guided ' + i, lang, code, L.stepChecks(g, lang));
    });
    for (let k = 0; k < 15; k++) verify(b.id + ' solo', lang, b.solo.ref[lang], L.soloChecks(b, lang));
  }
}
console.log(bad ? bad + ' FAILURES' : 'ALL OK', '(' + n + ' runs)');
process.exit(bad ? 1 : 0);
