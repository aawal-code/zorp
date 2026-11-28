// Runs user code off the main thread. Supports JavaScript and Python (Pyodide).
let pyodide = null, pyLoading = null;
async function getPy() {
  if (pyodide) return pyodide;
  if (!pyLoading) {
    importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js');
    pyLoading = loadPyodide().then(p => (pyodide = p));
  }
  return pyLoading;
}
const fmt = v => {
  if (typeof v === 'string') return v;
  if (v === undefined) return 'undefined';
  if (typeof v === 'function') return '[function]';
  try { return JSON.stringify(v); } catch { return String(v); }
};
async function runJS(code, exprs) {
  const out = [];
  const con = { log: (...a) => out.push(a.map(fmt).join(' ')) };
  const results = [];
  let error = null;
  try {
    const exprSrc = exprs.map((e, i) => `try{__r.push({ok:true,v:(${e})})}catch(e){__r.push({ok:false,e:String(e)})}`).join(';');
    const fn = new Function('console', '__r', code + '\n;' + exprSrc);
    const r = [];
    fn(con, r);
    for (const x of r) results.push(x.ok ? { ok: true, v: JSON.parse(JSON.stringify(x.v === undefined ? null : x.v)) } : x);
  } catch (e) { error = e.name + ': ' + e.message; }
  return { out: out.join('\n'), error, results };
}
async function runPY(code, exprs) {
  const py = await getPy();
  const out = [];
  py.setStdout({ batched: s => out.push(s) });
  py.setStderr({ batched: s => out.push(s) });
  const ns = py.globals.get('dict')();
  const results = [];
  let error = null;
  try {
    await py.runPythonAsync(code, { globals: ns });
    for (const e of exprs) {
      try {
        const v = py.runPython(e, { globals: ns });
        let j = v;
        if (v && typeof v.toJs === 'function') { j = v.toJs({ dict_converter: Object.fromEntries }); v.destroy && v.destroy(); }
        results.push({ ok: true, v: j === undefined ? null : j });
      } catch (err) { results.push({ ok: false, e: String(err.message || err).split('\n').filter(Boolean).pop() }); }
    }
  } catch (e) {
    const lines = String(e.message || e).split('\n').filter(Boolean);
    const ln = [...lines].reverse().find(l => /line \d+/.test(l));
    error = lines[lines.length - 1] + (ln ? '  (' + ln.trim().replace(/^File "<exec>", /, '') + ')' : '');
  }
  ns.destroy();
  return { out: out.join('\n'), error, results };
}
onmessage = async ev => {
  const { id, lang, code, exprs, warm } = ev.data;
  try {
    if (warm) { if (lang === 'py') await getPy(); return postMessage({ id, warm: true }); }
    const r = lang === 'py' ? await runPY(code, exprs || []) : await runJS(code, exprs || []);
    postMessage({ id, ...r });
  } catch (e) { postMessage({ id, out: '', error: String(e), results: [] }); }
};
