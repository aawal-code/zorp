// Trace: line-level replay for learner code (piece C).
//   Trace.run(lang, code, entryCall) -> Promise<{steps:[{line,vars,out}], truncated, error?, fallback?, out}>
//   Trace.mount(host, ed, steps, opts) -> {destroy()}
// JS is instrumented by a light tokenizer that drops a __T(line) probe at each statement start
// (no newlines are added, so line numbers stay exact). Python uses sys.settrace inside Pyodide.
// If the JS code cannot be instrumented we fall back to a console-only trace (steps: []).
(function (root) {
  'use strict';

  var MAX_STEPS = 300;
  var MAX_VARS = 14;
  var OUT_CLIP = 320;

  // ---------------------------------------------------------------- tokenizer
  var KEYWORDS = new Set(('break case catch class const continue debugger default delete do else export extends ' +
    'finally for function if import in instanceof let new of return static super switch this throw try typeof var ' +
    'void while with yield await async true false null undefined').split(' '));

  var GLOBALS = new Set(('console Math JSON Object Array String Number Boolean Symbol BigInt Date RegExp Error Map Set ' +
    'Promise parseInt parseFloat isNaN isFinite document window globalThis arguments require module exports process ' +
    'alert prompt fetch undefined NaN Infinity encodeURIComponent decodeURIComponent structuredClone queueMicrotask').split(' '));

  var NO_PROBE = new Set(['else', 'do', 'case', 'default', 'while', 'catch', 'finally', 'in', 'of', 'instanceof', 'extends']);
  var CTRL = new Set(['if', 'for', 'while', 'switch', 'catch', 'with']);

  var PUNC3 = ['===', '!==', '**=', '...', '<<=', '>>=', '>>>'];
  var PUNC2 = ['=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=',
    '^=', '**', '<<', '>>'];

  function isDigit(c) { return c >= '0' && c <= '9'; }
  function isIdStart(c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_' || c === '$'; }
  function isIdPart(c) { return isIdStart(c) || isDigit(c); }

  // Scans a quoted string. Returns the index just past the closing quote.
  function scanQuoted(src, i, q) {
    var n = src.length;
    i++;
    while (i < n) {
      var c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === q) return i + 1;
      if (c === '\n') return i; // unterminated: stop at the newline
      i++;
    }
    return n;
  }

  // Scans a template literal, skipping ${ ... } with brace nesting (and nested templates/strings).
  function scanTemplate(src, i) {
    var n = src.length;
    i++;
    while (i < n) {
      var c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') return i + 1;
      if (c === '$' && src[i + 1] === '{') {
        i += 2;
        var depth = 1;
        while (i < n && depth > 0) {
          var d = src[i];
          if (d === '{') { depth++; i++; }
          else if (d === '}') { depth--; i++; }
          else if (d === '`') i = scanTemplate(src, i);
          else if (d === '"' || d === "'") i = scanQuoted(src, i, d);
          else if (d === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; }
          else i++;
        }
        continue;
      }
      i++;
    }
    return n;
  }

  function scanRegex(src, i) {
    var n = src.length;
    i++;
    var inClass = false;
    while (i < n) {
      var c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '\n') return -1;
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) { i++; break; }
      i++;
    }
    while (i < n && /[a-z]/i.test(src[i])) i++;
    return i;
  }

  function regexAllowed(prev) {
    if (!prev) return true;
    if (prev.t === 'num' || prev.t === 'str' || prev.t === 'tpl' || prev.t === 're') return false;
    if (prev.t === 'id') return KEYWORDS.has(prev.v) && !/^(true|false|null|undefined|this)$/.test(prev.v);
    if (prev.t === 'punc') return !/^[)\]}]$/.test(prev.v);
    return true;
  }

  function tokenize(src) {
    var toks = [], i = 0, line = 1, n = src.length;
    function push(t, start, ln) { toks.push({ t: t, v: src.slice(start, i), line: ln, pos: start }); }
    while (i < n) {
      var c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === '\u00a0') { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        i += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; }
        i += 2; continue;
      }
      var start = i, ln = line;
      if (c === '"' || c === "'") { var e1 = scanQuoted(src, i, c); line += (src.slice(i, e1).match(/\n/g) || []).length; i = e1; push('str', start, ln); continue; }
      if (c === '`') { var e2 = scanTemplate(src, i); line += (src.slice(i, e2).match(/\n/g) || []).length; i = e2; push('tpl', start, ln); continue; }
      if (isDigit(c) || (c === '.' && isDigit(src[i + 1]))) {
        i++;
        while (i < n) {
          var d = src[i];
          if (/[0-9a-zA-Z_.]/.test(d)) { i++; continue; }
          if ((d === '+' || d === '-') && /[eE]/.test(src[i - 1]) && !/^0[xX]/.test(src.slice(start, i))) { i++; continue; }
          break;
        }
        push('num', start, ln); continue;
      }
      if (isIdStart(c)) { i++; while (i < n && isIdPart(src[i])) i++; push('id', start, ln); continue; }
      if (c === '/') {
        var prevTok = toks[toks.length - 1];
        if (regexAllowed(prevTok)) {
          var e3 = scanRegex(src, i);
          if (e3 > 0) { i = e3; push('re', start, ln); continue; }
        }
      }
      var three = src.substr(i, 3), two = src.substr(i, 2);
      if (PUNC3.indexOf(three) >= 0) { i += 3; push('punc', start, ln); continue; }
      if (PUNC2.indexOf(two) >= 0) { i += 2; push('punc', start, ln); continue; }
      i += 1; push('punc', start, ln);
    }
    return toks;
  }

  // ------------------------------------------------------------- instrumenter
  function braceKind(prev, atStart, classNext, parenDepth) {
    if (classNext) return 'obj';                 // class body: never instrument inside
    if (!prev) return 'block';
    if (atStart && parenDepth === 0) return 'block'; // bare block
    if (prev.t === 'punc') {
      var v = prev.v;
      if (v === ')' || v === '=>' || v === ';' || v === '{' || v === '}') return 'block';
      return 'obj';
    }
    if (prev.t === 'id' && /^(else|do|try|finally)$/.test(prev.v)) return 'block';
    return 'obj';
  }

  function probeSrc(line, names) {
    var body = '';
    for (var k = 0; k < names.length; k++) {
      var nm = names[k];
      body += 'try{o[' + JSON.stringify(nm) + ']=__r(' + nm + ')}catch(e){}';
    }
    return '__T(' + line + ',function(){var o={};' + body + 'return o})';
  }

  // Returns { ok, code, names, probes } or { ok:false, reason, names }
  function instrument(src) {
    var toks;
    try { toks = tokenize(src); } catch (e) { return { ok: false, reason: 'tokenizer', names: [] }; }
    var inserts = [], names = [], seen = new Set();
    var stack = [];      // 'block' | 'obj'
    var parens = [];     // 'ctrl' | 'expr' | 'arr'
    var atStart = true, pendingElse = false, pendingDo = false, classNext = false, caseLabel = false, bodyNext = false;

    function inBlock() {
      for (var k = 0; k < stack.length; k++) if (stack[k] !== 'block') return false;
      return true;
    }

    for (var i = 0; i < toks.length; i++) {
      var tok = toks[i], prev = toks[i - 1] || null, next = toks[i + 1] || null;
      var skip = false;

      if (pendingElse) { skip = true; pendingElse = false; }   // else <body> or else if
      if (pendingDo) { skip = true; pendingDo = false; }
      // A brace-less control body must never get a probe in front of it:
      // `if (x) __T(1); return 2;` would run the return every time.
      if (bodyNext) {
        bodyNext = false;
        if (!(tok.t === 'punc' && tok.v === '{')) { skip = true; atStart = false; }
      }

      // statement start -> probe
      if (atStart && !skip && inBlock()) {
        var insertable = false;
        if (tok.t === 'id') insertable = !NO_PROBE.has(tok.v);
        else if (tok.t === 'str' || tok.t === 'num' || tok.t === 'tpl' || tok.t === 're') insertable = true;
        else if (tok.t === 'punc') insertable = tok.v === '(' || tok.v === '[';
        if (insertable) { inserts.push({ pos: tok.pos, line: tok.line }); atStart = false; }
      }

      // candidate variable names
      if (tok.t === 'id' && !KEYWORDS.has(tok.v) && !GLOBALS.has(tok.v)) {
        var memberish = prev && prev.t === 'punc' && (prev.v === '.' || prev.v === '?.');
        var keyish = next && next.t === 'punc' && next.v === ':';
        if (!memberish && !keyish && !seen.has(tok.v) && names.length < MAX_VARS) { seen.add(tok.v); names.push(tok.v); }
      }

      // state machine
      if (tok.t === 'punc') {
        var v = tok.v;
        if (v === '(') { parens.push(prev && prev.t === 'id' && CTRL.has(prev.v) ? 'ctrl' : 'expr'); atStart = false; }
        else if (v === '[') { parens.push('arr'); atStart = false; }
        else if (v === ')' || v === ']') {
          var p = parens.pop();
          atStart = p === 'ctrl' && parens.length === 0;
          if (atStart) bodyNext = true;
        } else if (v === '{') {
          stack.push(braceKind(prev, atStart, classNext, parens.length));
          classNext = false; atStart = true;
        } else if (v === '}') {
          var kind = stack.pop();
          atStart = !kind || kind === 'block' || parens.length === 0;
        } else if (v === ';') { atStart = parens.length === 0; }
        else if (v === ':') { if (caseLabel && parens.length === 0) { atStart = true; caseLabel = false; } else atStart = false; }
        else if (v === '=>') { atStart = false; }
        else { atStart = false; }
      } else if (tok.t === 'id') {
        if (tok.v === 'else') { atStart = true; pendingElse = true; }
        else if (tok.v === 'do') { atStart = true; pendingDo = true; }
        else if (tok.v === 'class') { classNext = true; atStart = false; }
        else if (tok.v === 'case' || tok.v === 'default') { caseLabel = true; atStart = false; }
        else { atStart = false; }
      } else { atStart = false; }
    }

    if (!inserts.length) return { ok: false, reason: 'no statements', names: names };

    var out = '', last = 0;
    for (var k = 0; k < inserts.length; k++) {
      var ins = inserts[k];
      out += src.slice(last, ins.pos) + probeSrc(ins.line, names) + ';';
      last = ins.pos;
    }
    out += src.slice(last);

    try { new Function('console', '__T', '__r', out); }
    catch (e) { return { ok: false, reason: 'syntax: ' + e.message, names: names }; }

    return { ok: true, code: out, names: names, probes: inserts.length };
  }

  // ------------------------------------------------------------------- repr
  function clip(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 3) + '...' : s; }

  function repr(v) {
    if (v === undefined) return null;
    if (v === null) return 'null';
    var t = typeof v;
    if (t === 'number') return Object.is(v, -0) ? '0' : clip(String(v), 20);
    if (t === 'boolean') return v ? 'true' : 'false';
    if (t === 'bigint') return clip(String(v), 18) + 'n';
    if (t === 'string') {
      var s = v.replace(/\n/g, '\\n').replace(/\t/g, '\\t');
      return '"' + (s.length > 20 ? s.slice(0, 19) + '...' : s) + '"';
    }
    if (t === 'function' || t === 'symbol') return null;
    try {
      if (Array.isArray(v)) {
        var parts = [];
        for (var i = 0; i < v.length && i < 5; i++) { var r = repr(v[i]); parts.push(r === null ? '?' : r); }
        return clip('[' + parts.join(', ') + (v.length > 5 ? ', ...' : '') + ']', 34);
      }
      if (typeof Map !== 'undefined' && v instanceof Map) return 'Map(' + v.size + ')';
      if (typeof Set !== 'undefined' && v instanceof Set) return 'Set(' + v.size + ')';
      var ks = Object.keys(v);
      if (!ks.length) return '{}';
      var ps = [];
      for (var j = 0; j < ks.length && j < 4; j++) { var r2 = repr(v[ks[j]]); ps.push(ks[j] + ': ' + (r2 === null ? '?' : r2)); }
      return clip('{' + ps.join(', ') + (ks.length > 4 ? ', ...' : '') + '}', 34);
    } catch (e) { return '[obj]'; }
  }

  // --------------------------------------------------------------- error line
  function lineOf(err) {
    var s = String(err || '');
    var m = /\(line (\d+)\)/.exec(s) || /line (\d+)/.exec(s);
    return m ? +m[1] : null;
  }

  // --------------------------------------------------------------------- run
  var ownWorker = null, ownN = 0, ownPending = new Map();

  function viaOwnWorker(lang, code, entryCall) {
    return new Promise(function (ok) {
      if (!ownWorker) {
        ownWorker = new Worker('runner-worker.js');
        ownWorker.onmessage = function (e) {
          var p = ownPending.get(e.data.id);
          if (p) { ownPending.delete(e.data.id); clearTimeout(p.t); p.ok(e.data); }
        };
      }
      var id = ++ownN;
      var ms = lang === 'py' ? 20000 : 6000;
      var t = setTimeout(function () {
        ownPending.delete(id);
        try { ownWorker.terminate(); } catch (e) {}
        ownWorker = null;
        ok({ steps: [], truncated: false, out: '', error: 'Timeout: tracing took longer than ' + ms / 1000 + 's.' });
      }, ms);
      ownPending.set(id, { ok: ok, t: t });
      ownWorker.postMessage({ id: id, lang: lang, code: code, trace: true, entry: entryCall || null, max: MAX_STEPS });
    });
  }

  function run(lang, code, entryCall) {
    if (root.Runner && typeof root.Runner.trace === 'function') return root.Runner.trace(lang, code, entryCall);
    return viaOwnWorker(lang, code, entryCall);
  }

  // ------------------------------------------------------------------- mount
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;'; });
  }

  function mount(host, ed, steps, opts) {
    opts = opts || {};
    steps = Array.isArray(steps) ? steps : [];
    var marksBefore = null;
    var cur = 0, timer = null, playing = false;

    host.classList.add('tr-wrap');
    host.innerHTML = '';

    if (!steps.length) {
      host.innerHTML =
        '<div class="tr-head"><span class="tr-title">Replay</span><span class="tr-count">output only</span></div>' +
        '<div class="tr-note">Line-by-line replay is not available for this code. ' +
        (opts.error ? esc(opts.error) : 'Here is what it printed.') + '</div>' +
        (opts.out ? '<pre class="tr-out">' + esc(opts.out) + '</pre>' : '');
      return { destroy: function () { host.innerHTML = ''; host.classList.remove('tr-wrap'); } };
    }

    host.innerHTML =
      '<div class="tr-head"><span class="tr-title">Replay</span><span class="tr-pos">line <b>-</b></span>' +
      '<span class="tr-count">-</span></div>' +
      '<div class="tr-bar">' +
      '<button class="tr-btn" data-a="first" title="Back to the start" aria-label="Back to the start">&laquo;</button>' +
      '<button class="tr-btn" data-a="back" title="Step back" aria-label="Step back">&lsaquo;</button>' +
      '<button class="tr-btn tr-play" data-a="play" title="Play" aria-label="Play">&#9654;</button>' +
      '<button class="tr-btn" data-a="fwd" title="Step forward" aria-label="Step forward">&rsaquo;</button>' +
      '<input class="tr-slider" type="range" min="0" max="' + (steps.length - 1) + '" value="0" step="1" aria-label="Step">' +
      '</div>' +
      '<div class="tr-vars"></div>' +
      '<pre class="tr-out"></pre>';

    var $ = function (sel) { return host.querySelector(sel); };
    var slider = $('.tr-slider'), varsBox = $('.tr-vars'), outBox = $('.tr-out');
    var posEl = $('.tr-pos'), cntEl = $('.tr-count'), playBtn = $('.tr-play');

    function paint() {
      var st = steps[cur] || { line: 0, vars: {}, out: '' };
      var prev = cur > 0 ? steps[cur - 1].vars || {} : {};
      posEl.innerHTML = 'line <b>' + (st.line || '-') + '</b>';
      cntEl.textContent = (cur + 1) + ' / ' + steps.length + (opts.truncated ? ' (cut)' : '');
      slider.value = String(cur);
      var keys = Object.keys(st.vars || {});
      if (!keys.length) varsBox.innerHTML = '<span class="tr-dim">no variables yet</span>';
      else {
        var html = '';
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i], changed = cur > 0 && prev[k] !== st.vars[k];
          html += '<span class="tr-var' + (changed ? ' tr-chg' : '') + '"><span class="tr-k">' + esc(k) + '</span>' +
            '<span class="tr-eq">=</span><b>' + esc(st.vars[k]) + '</b></span>';
        }
        varsBox.innerHTML = html;
      }
      var o = String(st.out || '').split('\n').slice(-6).join('\n');
      outBox.textContent = o || '';
      outBox.classList.toggle('tr-empty', !o);
      try { ed && ed.setMarks([{ kind: 'cur', line: st.line || 1, msg: '' }]); } catch (e) {}
    }

    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      playBtn.innerHTML = '&#9654;';
      playBtn.classList.remove('tr-on');
      playBtn.title = 'Play';
    }

    function go(n) {
      cur = Math.max(0, Math.min(steps.length - 1, n));
      paint();
      if (cur >= steps.length - 1) stop();
    }

    function toggle() {
      if (playing) { stop(); return; }
      if (cur >= steps.length - 1) cur = 0;
      playing = true;
      playBtn.innerHTML = '&#10074;&#10074;';
      playBtn.classList.add('tr-on');
      playBtn.title = 'Pause';
      paint();
      timer = setInterval(function () { if (cur >= steps.length - 1) stop(); else go(cur + 1); }, 620);
    }

    function onClick(e) {
      var b = e.target.closest ? e.target.closest('.tr-btn') : null;
      if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'first') { stop(); go(0); }
      else if (a === 'back') { stop(); go(cur - 1); }
      else if (a === 'fwd') { stop(); go(cur + 1); }
      else if (a === 'play') toggle();
    }

    host.addEventListener('click', onClick);
    slider.addEventListener('input', function () { stop(); go(+slider.value); });

    paint();

    return {
      destroy: function () {
        stop();
        host.removeEventListener('click', onClick);
        try { ed && ed.setMarks(marksBefore || []); } catch (e) {}
        host.innerHTML = '';
        host.classList.remove('tr-wrap');
      }
    };
  }

  root.Trace = {
    MAX_STEPS: MAX_STEPS,
    run: run,
    mount: mount,
    instrument: instrument,
    tokenize: tokenize,
    repr: repr,
    lineOf: lineOf,
    clip: clip,
    OUT_CLIP: OUT_CLIP
  };
})(typeof self !== 'undefined' ? self : this);
