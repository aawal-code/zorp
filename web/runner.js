// Main-thread wrapper: one worker, 4s timeout (restarts on infinite loops).
const Runner = (() => {
  let w = null, n = 0; const pending = new Map();
  function start() {
    w = new Worker('runner-worker.js');
    w.onmessage = e => { const p = pending.get(e.data.id); if (p) { pending.delete(e.data.id); clearTimeout(p.t); p.ok(e.data); } };
  }
  function call(msg, ms) {
    if (!w) start();
    return new Promise(ok => {
      const id = ++n;
      const t = setTimeout(() => {
        pending.delete(id); if (w) { w.terminate(); w = null; }
        ok({ out: '', error: 'Timeout: your code ran longer than ' + ms / 1000 + 's. Check for a loop that never ends.', results: [], timeout: true });
      }, ms);
      pending.set(id, { ok, t });
      w.postMessage({ id, ...msg });
    });
  }
  return {
    run: (lang, code, exprs = []) => call({ lang, code, exprs }, lang === 'py' ? 8000 : 4000),
    // Line-level trace: {steps:[{line,vars,out}], truncated, error?, fallback?}
    trace: (lang, code, entryCall) => call({ lang, code, trace: true, entry: entryCall || null, max: 300 }, lang === 'py' ? 20000 : 6000)
      .then(r => (r.timeout ? { steps: [], truncated: false, out: '', error: r.error } : r)),
    warm: lang => call({ lang, warm: true }, 60000),
  };
})();
