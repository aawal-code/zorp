// Runs user code off the main thread. Supports JavaScript and Python (Pyodide).
// Also produces line-level traces (piece C): JS by statement instrumentation, Python by sys.settrace.
importScripts('trace.js');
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
const consoleFor = out => ({
  log: (...a) => out.push(a.map(fmt).join(' ')),
  info: (...a) => out.push(a.map(fmt).join(' ')),
  warn: (...a) => out.push(a.map(fmt).join(' ')),
  error: (...a) => out.push(a.map(fmt).join(' ')),
});

// new Function wraps the body two lines down, so a stack line is code line + 2.
function jsLine(e, lines) {
  const st = String((e && e.stack) || '');
  const m = /<anonymous>:(\d+):(\d+)/.exec(st);
  if (!m) return null;
  const n = +m[1] - 2;
  return n >= 1 && n <= lines ? n : null;
}
function jsError(e, lines) {
  const name = (e && e.name) || 'Error';
  const msg = (e && e.message) || String(e);
  const ln = jsLine(e, lines);
  return name + ': ' + msg + (ln ? ' (line ' + ln + ')' : '');
}
const countLines = s => String(s).split('\n').length;

async function runJS(code, exprs) {
  const out = [];
  const results = [];
  let error = null;
  try {
    const exprSrc = exprs.map((e, i) => `try{__r.push({ok:true,v:(${e})})}catch(e){__r.push({ok:false,e:String(e)})}`).join(';');
    const fn = new Function('console', '__r', code + '\n;' + exprSrc);
    const r = [];
    fn(consoleFor(out), r);
    for (const x of r) results.push(x.ok ? { ok: true, v: JSON.parse(JSON.stringify(x.v === undefined ? null : x.v)) } : x);
  } catch (e) { error = jsError(e, countLines(code)); }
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
    const where = ln ? ln.trim().replace(/^File "<exec>", /, '').replace(/,.*$/, '') : '';
    error = lines[lines.length - 1] + (where ? ' (' + where + ')' : '');
  }
  ns.destroy();
  return { out: out.join('\n'), error, results };
}

// ------------------------------------------------------------------ tracing
const TRACE_CLIP = 320;
const clip = s => (s.length > TRACE_CLIP ? s.slice(s.length - TRACE_CLIP) : s);

function traceJS(code, entry, max) {
  const T = self.Trace;
  const src = entry ? code.replace(/\s*$/, '') + '\n' + entry : code;
  const built = T.instrument(src);
  const out = [];
  const steps = [];
  let truncated = false, error = null;
  const STOP = { trace: 'stop' };
  const put = (line, snap) => {
    if (steps.length >= max) { truncated = true; throw STOP; }
    let vars = {};
    try { vars = (snap && snap()) || {}; } catch (e) { vars = {}; }
    const clean = {};
    for (const k in vars) { const v = vars[k]; if (v !== null && v !== undefined) clean[k] = String(v); }
    steps.push({ line: line, vars: clean, out: clip(out.join('\n')) });
  };
  if (!built.ok) {
    // Not instrumentable: console-only trace.
    try {
      const fn = new Function('console', '__r', code + (entry ? '\n;' + entry + ';' : ''));
      fn(consoleFor(out), []);
    } catch (e) { error = jsError(e, countLines(code)); }
    return { steps: [], truncated: false, error, out: out.join('\n'), fallback: true, why: built.reason };
  }
  try {
    const fn = new Function('console', '__T', '__r', built.code);
    fn(consoleFor(out), put, T.repr);
  } catch (e) {
    if (e !== STOP) error = jsError(e, countLines(src));
  }
  return { steps, truncated, error, out: out.join('\n'), fallback: false };
}

// Python: run the learner program under a line tracer that records locals + output.
const pyTraceProgram = (srcJson, max) => `
import sys as __zs, json as __zj
__zorp_src = ${srcJson}
__zorp_max = ${max}
__zorp_steps = []
_zorp_buf = []
__zorp_trunc = [False]
__zorp_err = [None]

class _ZorpStop(Exception):
    pass

class _ZorpOut:
    def write(self, s):
        _zorp_buf.append(s)
    def flush(self):
        pass

def __zorp_repr(v):
    try:
        if callable(v):
            return None
        s = repr(v)
    except Exception:
        return '?'
    s = s.replace('\\n', ' ').replace('\\t', ' ')
    return s if len(s) <= 30 else s[:27] + '...'

def __zorp_trace(frame, event, arg):
    if frame.f_code.co_filename != '<zorp>':
        return None
    if event == 'line':
        if len(__zorp_steps) >= __zorp_max:
            __zorp_trunc[0] = True
            raise _ZorpStop()
        loc = {}
        for k, v in frame.f_locals.items():
            if k.startswith('_'):
                continue
            r = __zorp_repr(v)
            if r is not None:
                loc[k] = r
        __zorp_steps.append({'line': frame.f_lineno, 'vars': loc, 'out': ''.join(_zorp_buf)[-${TRACE_CLIP}:]})
    return __zorp_trace

__zorp_ns = {'__name__': '__main__'}
__zorp_old = __zs.stdout
__zs.stdout = _ZorpOut()
__zs.settrace(__zorp_trace)
try:
    exec(compile(__zorp_src, '<zorp>', 'exec'), __zorp_ns)
except _ZorpStop:
    pass
except BaseException as __e:
    __ln = None
    __tb = __e.__traceback__
    while __tb is not None:
        if __tb.tb_frame.f_code.co_filename == '<zorp>':
            __ln = __tb.tb_lineno
        __tb = __tb.tb_next
    __zorp_err[0] = type(__e).__name__ + ': ' + str(__e) + (' (line ' + str(__ln) + ')' if __ln else '')
finally:
    __zs.settrace(None)
    __zs.stdout = __zorp_old

__zj.dumps({'steps': __zorp_steps, 'truncated': __zorp_trunc[0], 'error': __zorp_err[0], 'out': ''.join(_zorp_buf)})
`;

async function tracePY(code, entry, max) {
  const py = await getPy();
  const src = code.replace(/\s*$/, '') + (entry ? '\n' + entry : '');
  let res = null, error = null;
  try {
    res = JSON.parse(String(py.runPython(pyTraceProgram(JSON.stringify(src), max))));
  } catch (e) {
    const lines = String(e.message || e).split('\n').filter(Boolean);
    error = lines[lines.length - 1] || String(e);
  }
  if (!res) return { steps: [], truncated: false, error, out: '' };
  return res;
}

onmessage = async ev => {
  const { id, lang, code, exprs, warm, trace, entry, max } = ev.data;
  try {
    if (warm) { if (lang === 'py') await getPy(); return postMessage({ id, warm: true }); }
    if (trace) {
      const lim = Math.min(Number(max) || 300, 300);
      const r = lang === 'py' ? await tracePY(code || '', entry, lim) : traceJS(code || '', entry, lim);
      return postMessage({ id, ...r });
    }
    const r = lang === 'py' ? await runPY(code, exprs || []) : await runJS(code, exprs || []);
    postMessage({ id, ...r });
  } catch (e) { postMessage({ id, out: '', error: String(e), results: [] }); }
};
