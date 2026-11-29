// web/beats.js (piece B) — the beats engine.
// Public API: Beats.open(host, blockId, lang, hooks) -> { goto(i), close(), state }
//   hooks = { onBeatDone(i), onMastery(result), markDone(stage) }
// Renders every beat type (predict, poke, fix, build, mastery) with Editor + Runner,
// inline Coach rules (debounced, first match wins), progress dots and the mastery gate.
// Spec: docs/BEATS.md. This file owns web/beats.js, web/beats.css, web/beats-demo.html only.
var BEATS = (window.BEATS = window.BEATS || {});
(function () {
  'use strict';
  var LNAME = { js: 'JavaScript', py: 'Python' };
  var DEBOUNCE = 220;

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function lang2(l) { return l === 'py' ? 'py' : 'js'; }
  // runner.js / editor.js / trace.js may declare top-level consts (not on window), so probe both.
  function runnerApi() {
    if (window.Runner && typeof window.Runner.run === 'function') return window.Runner;
    if (typeof Runner !== 'undefined' && Runner && typeof Runner.run === 'function') return Runner;
    return null;
  }
  function editorApi() {
    if (window.Editor && typeof window.Editor.mount === 'function') return window.Editor;
    if (typeof Editor !== 'undefined' && Editor && typeof Editor.mount === 'function') return Editor;
    return null;
  }
  function traceApi() {
    if (window.Trace && typeof window.Trace.mount === 'function') return window.Trace;
    if (typeof Trace !== 'undefined' && Trace && typeof Trace.mount === 'function') return Trace;
    return null;
  }
  function at(o, lang) {
    if (o && typeof o === 'object' && !Array.isArray(o) && Object.prototype.hasOwnProperty.call(o, lang)) return o[lang];
    return o;
  }
  function codeAt(o, lang) { var v = at(o, lang); return typeof v === 'string' ? v : ''; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function lines(code) { return String(code || '').split('\n'); }
  function lineAt(code, index) { return code.slice(0, index).split('\n').length; }
  function text(o, lang, fn) {
    var v = at(o, lang);
    v = v == null ? '' : String(v);
    if (fn) v = v.split('{fn}').join(fn);
    return v;
  }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function on(node, sel, ev, fn) {
    node.addEventListener(ev, function (e) {
      var t = e.target && e.target.closest ? e.target.closest(sel) : null;
      if (t && node.contains(t)) fn(e, t);
    });
  }
  // ---------- static code view (predict: read-only) ----------
  function codeView(code, lang, opts) {
    opts = opts || {};
    var rows = lines(code).map(function (ln, i) {
      return '<div class="beats-cl"><span class="beats-cl-n">' + (i + 1) + '</span><span class="beats-cl-t">' + (esc(ln) || '&nbsp;') + '</span></div>';
    }).join('');
    return '<div class="beats-code' + (opts.tight ? ' tight' : '') + '">' +
      '<div class="beats-code-lang">' + LNAME[lang] + '</div>' + rows + '</div>';
  }

  // ---------- Editor stub (until web/editor.js from piece A lands) ----------
  // Same interface: mount(host,{lang,code,onChange}) -> {getCode,setCode,focus,setMarks,clearMarks,setOutputs}
  // and Editor.errorLine(lang, errorString). Renders gutter markers, ghost comments and fix chips
  // so coaching is visible while the real editor is missing.
  var LH = 21, PAD = 10;
  function mountStub(host, opts) {
    opts = opts || {};
    var code = String(opts.code || '');
    host.innerHTML =
      '<div class="beats-ed">' +
        '<div class="beats-ed-gut"></div>' +
        '<div class="beats-ed-main">' +
          '<textarea class="beats-ed-ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="code editor"></textarea>' +
          '<div class="beats-ed-layer"></div>' +
        '</div>' +
      '</div>' +
      '<div class="beats-ed-notes"></div>';
    var gut = host.querySelector('.beats-ed-gut');
    var ta = host.querySelector('.beats-ed-ta');
    var layer = host.querySelector('.beats-ed-layer');
    var notes = host.querySelector('.beats-ed-notes');
    var marks = [], outs = [];
    ta.value = code;
    function paint() {
      var ls = lines(ta.value);
      var byLine = {};
      marks.forEach(function (m) { (byLine[m.line] = byLine[m.line] || []).push(m); });
      gut.innerHTML = ls.map(function (_, i) {
        var ms = byLine[i + 1] || [];
        var mk = ms.filter(function (m) { return m.kind !== 'cur'; })[0];
        var cls = mk ? ' mk-' + (mk.kind === 'err' ? 'err' : mk.kind === 'warn' ? 'warn' : mk.kind === 'ok' ? 'ok' : 'hint') : '';
        return '<span class="beats-ed-gn' + cls + '">' + (i + 1) + '</span>';
      }).join('');
      var out = '';
      var cur = marks.filter(function (m) { return m.kind === 'cur'; })[0];
      if (cur) out += '<div class="beats-ed-cur" style="top:' + (PAD + (cur.line - 1) * LH) + 'px;height:' + LH + 'px"></div>';
      marks.forEach(function (m) {
        if (m.kind === 'cur' || !m.msg) return;
        var top = PAD + (m.line - 1) * LH;
        out += '<div class="beats-ed-ghost k-' + esc(m.kind || 'hint') + '" style="top:' + top + 'px">' +
          '<span class="beats-ed-msg">' + (m.kind === 'ok' ? '✓ ' : '') + esc(m.msg) + '</span>' +
          (m.fix ? '<button type="button" class="beats-ed-fix" data-line="' + m.fix.line + '">Fix it for me</button>' : '') +
        '</div>';
      });
      outs.forEach(function (o, i) {
        out += '<div class="beats-ed-out" style="top:' + (PAD + (o.line - 1) * LH + i * 2) + 'px">' + esc(o.text) + '</div>';
      });
      layer.innerHTML = out;
      notes.innerHTML = marks.filter(function (m) { return m.kind !== 'cur' && m.msg; }).map(function (m) {
        return '<div class="beats-note k-' + esc(m.kind || 'hint') + '"><span class="beats-note-l">line ' + m.line + '</span>' +
          '<span class="beats-note-m">' + (m.kind === 'ok' ? '✓ ' : '') + esc(m.msg) + '</span>' +
          (m.fix ? '<button type="button" class="beats-ed-fix" data-line="' + m.fix.line + '">Fix it for me</button>' : '') +
        '</div>';
      }).join('');
    }
    function sync() { layer.style.transform = 'translateY(' + -ta.scrollTop + 'px)'; }
    ta.addEventListener('input', function () { if (opts.onChange) opts.onChange(ta.value); });
    ta.addEventListener('scroll', sync);
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        e.preventDefault();
        var s = ta.selectionStart, en = ta.selectionEnd;
        ta.setRangeText('  ', s, en, 'end');
        if (opts.onChange) opts.onChange(ta.value);
      }
    });
    host.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.beats-ed-fix') : null;
      if (!b) return;
      var ln = +b.getAttribute('data-line');
      var mk = marks.filter(function (m) { return m.fix && m.fix.line === ln; })[0];
      if (!mk) return;
      var ls = lines(ta.value);
      ls[ln - 1] = mk.fix.text;
      ta.value = ls.join('\n');
      marks = [];
      paint();
      if (opts.onChange) opts.onChange(ta.value);
      if (ed.onFix) ed.onFix(mk);
    });
    paint();
    var ed = {
      getCode: function () { return ta.value; },
      setCode: function (c) { ta.value = String(c == null ? '' : c); paint(); },
      focus: function () { ta.focus(); },
      setMarks: function (m) { marks = (m || []).slice(); paint(); },
      clearMarks: function () { marks = []; paint(); },
      setOutputs: function (o) { outs = (o || []).slice(); paint(); },
      repaint: paint,
      el: ta
    };
    return ed;
  }
  function editor(lang, code, onChange) {
    var host = el('div', 'beats-edhost');
    var Ed = editorApi();
    if (Ed) {
      var ed = Ed.mount(host, { lang: lang, code: code, onChange: onChange });
      return { host: host, ed: ed };
    }
    return { host: host, ed: mountStub(host, { lang: lang, code: code, onChange: onChange }) };
  }
  function errorLine(lang, msg) {
    if (!msg) return null;
    var Ed = editorApi();
    if (Ed && typeof Ed.errorLine === 'function') {
      var l = Ed.errorLine(lang, msg);
      if (l) return l;
    }
    var m = /line (\d+)/i.exec(String(msg));
    if (m) return +m[1];
    m = /<exec>.*?line (\d+)/i.exec(String(msg));
    return m ? +m[1] : null;
  }

  // ---------- Coach rules ----------
  // {match:{js,py}, line:'match'|'last'|N, say, kind} or {missing:{js,py}, ...}. First match wins.
  function coach(rules, lang, code) {
    var ls = lines(code), n = ls.length;
    for (var i = 0; i < (rules || []).length; i++) {
      var r = rules[i];
      if (!r || !r.say) continue;
      var src = r.match ? at(r.match, lang) : at(r.missing, lang);
      if (!src) continue;
      var re;
      try { re = new RegExp(src, 'm'); } catch (e) { continue; }
      var m = re.exec(code);
      if (r.match && !m) continue;
      if (r.missing && m) continue;
      var line;
      if (r.line === 'match') line = m ? lineAt(code, m.index) : n;
      else if (r.line === 'last' || r.line == null) line = n;
      else line = Math.min(Math.max(+r.line || n, 1), n);
      return [{ line: line, kind: r.kind || 'hint', msg: r.say }];
    }
    return [];
  }

  // ---------- checks ----------
  function runChecks(lang, code, checks) {
    checks = checks || [];
    var exprs = checks.filter(function (c) { return c.expr !== undefined; }).map(function (c) { return String(at(c.expr, lang)); });
    var R = runnerApi();
    if (!R) return Promise.resolve({ rows: checks.map(function () { return { ok: false, label: 'runner missing' }; }), ok: false, out: '', error: 'Runner is not loaded' });
    return R.run(lang, code, exprs).then(function (r) {
      var k = 0, rows = [];
      checks.forEach(function (c) {
        if (c.out !== undefined) {
          rows.push({ ok: !r.error && String(r.out).trim() === String(c.out).trim(), label: 'prints ' + JSON.stringify(String(c.out)) });
        } else {
          var x = r.results && r.results[k++];
          rows.push({ ok: !!(x && x.ok && same(x.v, c.expect)), label: String(at(c.expr, lang)) + '  →  ' + JSON.stringify(c.expect) });
        }
      });
      return { rows: rows, ok: !r.error && rows.length > 0 && rows.every(function (x) { return x.ok; }), out: r.out || '', error: r.error || null, timeout: !!r.timeout };
    });
  }

  // ---------- state ----------
  function blankState(blockId, lang) {
    return {
      blockId: blockId, lang: lang, i: 0,
      done: {},          // beat index -> true
      marks: {},         // beat index -> 'miss' | 'recover'
      coachCache: {},
      mastery: { correct: 0, tried: {}, firstTry: {}, task: 0, finished: false },
      ret: null,         // pending return: {beat: i, task: k}
      log: []
    };
  }

  // ---------- coach loop ----------
  function coachLoop(lang, rules, onChange) {
    var state = { extra: [], timer: null };
    var api = { ed: null, setExtra: null, clear: null };
    var paint = function () {
      if (!api.ed) return;
      api.ed.setMarks(state.extra.concat(coach(rules, lang, api.ed.getCode())));
    };
    api.debounced = function () { clearTimeout(state.timer); state.timer = setTimeout(paint, DEBOUNCE); };
    api.setExtra = function (m) { state.extra = m || []; paint(); };
    api.clear = function () { state.extra = []; if (api.ed) api.ed.clearMarks(); };
    api.mount = function (code) {
      var made = editor(lang, code, function () { if (onChange) onChange(); api.debounced(); });
      api.ed = made.ed;
      api.host = made.host;
      paint();
      return made.host;
    };
    return api;
  }
  function markRow(rows, err, lang) {
    var html = '<div class="beats-checks">';
    rows.forEach(function (r) {
      html += '<div class="beats-check ' + (r.ok ? 'ok' : 'no') + '"><span class="beats-check-i">' + (r.ok ? '✓' : '✕') + '</span><code>' + esc(r.label) + '</code></div>';
    });
    html += '</div>';
    if (err) html += '<div class="beats-err">' + esc(err) + '</div>';
    return html;
  }
  function outBlock(out) {
    return '<div class="beats-out"><span class="beats-out-t">Output</span><pre>' + (esc(String(out || '').trim()) || '<span class="dim">(nothing printed)</span>') + '</pre></div>';
  }

  // ---------- engine ----------
  function Engine(host, blockId, lang, hooks) {
    this.host = host;
    this.id = blockId;
    this.lang = lang2(lang);
    this.hooks = hooks || {};
    this.block = BEATS[blockId] || null;
    this.S = blankState(blockId, this.lang);
    this.S.quiz = {};
    this.S.poke = {};
    this.S.fix = {};
    this.S.build = {};
    this.S.done = {};
    this.loadSaved();
  }
  var P = Engine.prototype;

  // Beat progress survives a reload: only the position and which beats are done (never code or answers).
  P.savedKey = function () {
    var u = ''; try { u = localStorage.getItem('zorpUser') || ''; } catch (e) {}
    return 'zorp.beats.v1.' + u + '.' + this.lang + '.' + this.id;
  };
  P.loadSaved = function () {
    try {
      var raw = localStorage.getItem(this.savedKey()); if (!raw) return;
      var s = JSON.parse(raw), n = this.block && this.block.beats ? this.block.beats.length : 0;
      if (!s || typeof s.i !== 'number' || s.i < 0 || s.i >= n) return;
      this.S.i = s.i;
      if (s.done && typeof s.done === 'object') this.S.done = s.done;
      if (s.marks && typeof s.marks === 'object') this.S.marks = s.marks;
    } catch (e) {}
  };
  P.save = function () {
    try { localStorage.setItem(this.savedKey(), JSON.stringify({ i: this.S.i, done: this.S.done, marks: this.S.marks })); } catch (e) {}
  };
  P.clearSaved = function () { try { localStorage.removeItem(this.savedKey()); } catch (e) {} };

  P.open = function () {
    var R = runnerApi();
    if (R && R.warm && this.lang === 'py') { try { R.warm('py'); } catch (e) {} }
    this.render();
    return this;
  };

  P.dots = function () {
    var self = this, out = '';
    this.block.beats.forEach(function (b, i) {
      var cls = self.S.done[i] ? 'done' : i === self.S.i ? 'cur' : self.S.marks[i] ? 'miss' : 'todo';
      out += '<button type="button" class="beats-dot ' + cls + '" data-i="' + i + '" title="' + esc(b.title || b.t) + '"><span>' + (self.S.done[i] ? '✓' : i + 1) + '</span></button>';
    });
    return '<div class="beats-dots">' + out + '</div>';
  };

  P.shell = function (beat, body, extra) {
    var n = this.block.beats.length;
    return '<div class="beats" data-type="' + esc(beat.t) + '">' +
      '<div class="beats-bar">' + this.dots() +
        '<div class="beats-count"><b>' + (this.S.i + 1) + '</b> / ' + n + ' · ' + esc(beat.t) + ' · ' + LNAME[this.lang] + '</div>' +
      '</div>' +
      '<div class="beats-head">' +
        (this.block.concept ? '<div class="beats-kick">' + esc(this.block.concept) + '</div>' : '') +
        '<h2 class="beats-title">' + esc(text(beat.title, this.lang)) + '</h2>' +
        (beat.say ? '<p class="beats-say">' + esc(text(beat.say, this.lang)) + '</p>' : '') +
      '</div>' +
      '<div class="beats-body">' + body + '</div>' + (extra || '') +
    '</div>';
  };

  P.render = function () {
    var self = this, b = this.block;
    if (!b || !b.beats || !b.beats.length) {
      this.host.innerHTML = '<div class="beats-empty">No beats for <code>' + esc(this.id) + '</code> yet.</div>';
      return;
    }
    if (this.S.i >= b.beats.length) this.S.i = b.beats.length - 1;
    this.save();
    var beat = b.beats[this.S.i];
    var body = '', fn = { predict: this.predict, poke: this.poke, fix: this.fix, build: this.build, mastery: this.mastery }[beat.t];
    if (!fn) body = '<div class="beats-empty">Unknown beat type <code>' + esc(beat.t) + '</code>.</div>';
    else body = fn.call(this, beat);
    this.host.innerHTML = this.shell(beat, body, this.footer(beat));
    this.wire(beat);
  };

  P.footer = function (beat) {
    return '';
  };

  P.goto = function (i) {
    var n = this.block.beats.length;
    this.S.i = Math.max(0, Math.min(i, n - 1));
    this.render();
  };
  P.next = function () { this.goto(this.S.i + 1); };

  P.markDone = function (i) {
    if (this.S.done[i]) return;
    this.S.done[i] = true;
    if (this.hooks.onBeatDone) this.hooks.onBeatDone(i);
  };

  P.masteryIndex = function () {
    for (var k = 0; k < this.block.beats.length; k++) if (this.block.beats[k].t === 'mastery') return k;
    return this.block.beats.length - 1;
  };

  P.complete = function (i) {
    this.markDone(i);
    var ret = this.S.ret;
    if (ret && ret.beat === i) {
      this.S.ret = null;
      this.S.mastery.task = ret.task;
      this.S.mastery.code = null;
      this.S.mastery.res = null;
      this.S.i = this.masteryIndex();
      this.render();
      return;
    }
    if (i + 1 < this.block.beats.length) this.goto(i + 1);
  };

  // ---------- predict ----------
  P.predict = function (beat) {
    var self = this, lang = this.lang, i = this.S.i;
    var q = this.S.quiz[i] = this.S.quiz[i] || { pick: null, twin: null };
    var code = codeAt(beat.code, lang);
    var opts = at(beat.options, lang) || [];
    var ans = +at(beat.answer, lang);
    var h = codeView(code, lang);
    h += '<p class="beats-ask">' + esc(text(beat.ask, lang) || 'What does this print?') + '</p>';
    h += '<div class="beats-opts" data-role="opts">' + opts.map(function (o, k) {
      var cls = 'beats-opt';
      if (q.pick !== null) {
        if (k === ans) cls += ' ok';
        else if (k === q.pick) cls += ' bad';
        else cls += ' mute';
      }
      return '<button type="button" class="' + cls + '" data-k="' + k + '"' + (q.pick !== null ? ' disabled' : '') + '>' +
        '<span class="beats-key">' + String.fromCharCode(65 + k) + '</span><code>' + esc(String(o)) + '</code></button>';
    }).join('') + '</div>';

    if (q.pick !== null) {
      var right = q.pick === ans;
      h += '<div class="beats-verdict ' + (right ? 'ok' : 'bad') + '">' + (right ? 'Right.' : 'Not quite.') + '</div>';
      h += outBlock(at(beat.output, lang));
      h += '<p class="beats-why">' + esc(text(beat.why, lang)) + '</p>';
      if (!right) {
        h += '<div class="beats-tracebox" data-role="trace"></div>';
        h += '<div class="beats-twin">' + this.twinBlock(beat, q) + '</div>';
      }
      if (right || q.twin !== null) {
        h += '<div class="beats-actions"><button type="button" class="beats-btn primary" data-act="next">' + (this.S.i + 1 < this.block.beats.length ? 'Next beat' : 'Finish') + '</button></div>';
      }
    }
    return h;
  };

  P.twinBlock = function (beat, q) {
    var lang = this.lang, t = beat.twin;
    if (!t) return '';
    var code = codeAt(t.code, lang), opts = at(t.options, lang) || [], ans = +at(t.answer, lang);
    var h = '<div class="beats-kick">Same idea, new numbers</div>' + codeView(code, lang, { tight: true });
    h += '<div class="beats-opts" data-role="twin">' + opts.map(function (o, k) {
      var cls = 'beats-opt';
      if (q.twin !== null) {
        if (k === ans) cls += ' ok';
        else if (k === q.twin) cls += ' bad';
        else cls += ' mute';
      }
      return '<button type="button" class="' + cls + '" data-k="' + k + '"' + (q.twin !== null ? ' disabled' : '') + '>' +
        '<span class="beats-key">' + String.fromCharCode(65 + k) + '</span><code>' + esc(String(o)) + '</code></button>';
    }).join('') + '</div>';
    if (q.twin !== null) {
      h += '<div class="beats-verdict ' + (q.twin === ans ? 'ok' : 'bad') + '">' + (q.twin === ans ? 'Right.' : 'The answer is ' + JSON.stringify(String(opts[ans])) + '.') + '</div>';
      h += '<p class="beats-why">' + esc(text(t.why, lang)) + '</p>';
    }
    return h;
  };

  // ---------- poke ----------
  P.poke = function (beat) {
    var lang = this.lang, i = this.S.i;
    var st = this.S.poke[i] = this.S.poke[i] || { tried: 0, passed: false, res: null, coach: null };
    var h = '<p class="beats-task">' + esc(text(beat.task, lang)) + '</p>';
    var goal = codeAt(beat.goal, lang);
    if (goal) h += '<div class="beats-goal"><span class="beats-goal-t">Goal</span><code>' + esc(goal) + '</code></div>';
    h += '<div class="beats-work" data-role="ed"></div>';
    h += '<div class="beats-actions">' +
      '<button type="button" class="beats-btn primary" data-act="check">Check</button>' +
      '<button type="button" class="beats-btn" data-act="run">Run</button>' +
      (st.tried >= 2 ? '<button type="button" class="beats-btn ghost" data-act="peek">Show me</button>' : '') +
      '<span class="beats-sp"></span>' +
      (st.passed ? '<button type="button" class="beats-btn primary" data-act="next">Next beat</button>' : '') +
    '</div>';
    h += '<div data-role="result">' + (st.res ? this.resultHtml(st.res, lang) : '') + '</div>';
    h += '<div data-role="peek">' + (st.peek ? '<div class="beats-peek"><div class="beats-kick">One way to do it</div>' + codeView(codeAt(beat.ref, lang), lang, { tight: true }) + '</div>' : '') + '</div>';
    return h;
  };

  P.resultHtml = function (res, lang) {
    if (!res) return '';
    if (res.running) return '<div class="beats-running">Running…</div>';
    var h = markRow(res.rows || [], res.error, lang);
    if (res.out && String(res.out).trim()) h += outBlock(res.out);
    return h;
  };
  P.nextBtn = function (label) {
    return '<button type="button" class="beats-btn primary" data-act="next">' + esc(label || 'Next beat') + '</button>';
  };

  // ---------- fix ----------
  P.fix = function (beat) {
    var lang = this.lang, i = this.S.i;
    var st = this.S.fix[i] = this.S.fix[i] || { hints: 0, res: null, passed: false, code: null };
    var hints = beat.hints || [];
    var h = '<p class="beats-task">' + esc(text(beat.task, lang)) + '</p>';
    h += '<div class="beats-work" data-role="ed"></div>';
    h += '<div class="beats-actions">' +
      '<button type="button" class="beats-btn primary" data-act="check">Check</button>' +
      '<button type="button" class="beats-btn" data-act="run">Run</button>' +
      '<button type="button" class="beats-btn ghost" data-act="hint"' + (st.hints >= hints.length ? ' disabled' : '') + '>Hint ' + Math.min(st.hints, hints.length) + '/' + hints.length + '</button>' +
      '<span class="beats-sp"></span>' + (st.passed ? this.nextBtn() : '') +
    '</div>';
    h += '<div class="beats-hints">' + hints.slice(0, st.hints).map(function (x) {
      return '<div class="beats-hint">' + esc(text(x, lang)) + '</div>';
    }).join('') + '</div>';
    h += '<div data-role="result">' + this.resultHtml(st.res, lang) + '</div>';
    return h;
  };

  // ---------- build ----------
  function buildStart(beat, k, lang) {
    var parts = [];
    for (var j = 0; j < k; j++) parts.push(codeAt(beat.steps[j].ref, lang));
    parts.push(codeAt(beat.steps[k].add, lang));
    return parts.join('\n\n');
  }
  P.build = function (beat) {
    var lang = this.lang, i = this.S.i;
    var st = this.S.build[i] = this.S.build[i] || { step: 0, code: null, res: null, passed: false };
    var steps = beat.steps || [];
    if (st.step >= steps.length) st.step = steps.length - 1;
    var step = steps[st.step] || {};
    var h = '<p class="beats-goal"><span class="beats-goal-t">Build</span><span>' + esc(text(beat.goal, lang)) + '</span></p>';
    h += '<div class="beats-steps">' + steps.map(function (s, k) {
      var cls = k < st.step || (k === st.step && st.passed) ? 'done' : k === st.step ? 'cur' : 'todo';
      return '<span class="beats-step ' + cls + '"><i>' + (cls === 'done' ? '✓' : k + 1) + '</i></span>';
    }).join('') + '</div>';
    h += '<div class="beats-stephead"><span class="beats-kick">Step ' + (st.step + 1) + ' of ' + steps.length + '</span>' +
      '<p class="beats-task">' + esc(text(step.say, lang)) + '</p></div>';
    h += '<div class="beats-work" data-role="ed"></div>';
    h += '<div class="beats-actions">' +
      '<button type="button" class="beats-btn primary" data-act="check">Check</button>' +
      '<button type="button" class="beats-btn" data-act="run">Run</button>' +
      '<span class="beats-sp"></span>' +
      (st.passed ? this.nextBtn(st.step + 1 < steps.length ? 'Next step' : 'Next beat') : '') +
    '</div>';
    h += '<div data-role="result">' + this.resultHtml(st.res, lang) + '</div>';
    return h;
  };

  // ---------- mastery ----------
  P.mastery = function (beat) {
    var self = this, lang = this.lang, i = this.S.i;
    var m = this.S.mastery, tasks = beat.tasks || [];
    var gate = beat.mastery || this.block.mastery || { pass: 2, of: 3 };
    var h = '';
    if (m.finished) {
      var solid = m.correct >= (gate.pass || 2), mastered = m.correct >= (gate.of || 3);
      h += '<div class="beats-verdict ' + (solid ? 'ok' : 'bad') + '">' +
        (mastered ? 'Mastered' : solid ? 'Solid' : 'Not yet') + '</div>';
      h += '<p class="beats-why">' + (mastered ? 'All three on the first try. This one is yours.'
        : solid ? 'You got ' + m.correct + ' of ' + (gate.of || 3) + ' on the first try. That is enough to move on, and worth one more pass later.'
        : 'You got ' + m.correct + ' of ' + (gate.of || 3) + ' on the first try. The gate is ' + (gate.pass || 2) + ', so let us walk the idea again.') + '</p>';
      h += '<div class="beats-checks">' + tasks.map(function (t, k) {
        var ok = m.firstTry[k];
        return '<div class="beats-check ' + (ok ? 'ok' : 'no') + '"><span class="beats-check-i">' + (ok ? '✓' : '✕') + '</span><code>' + esc(text(t.prompt, lang, text(t.fn, lang))) + '</code></div>';
      }).join('') + '</div>';
      if (solid) {
        h += '<div class="beats-actions"><button type="button" class="beats-btn primary" data-act="close">' + (this.S.i + 1 < this.block.beats.length ? 'Next beat' : 'Done') + '</button></div>';
      } else {
        h += '<div class="beats-actions"><button type="button" class="beats-btn primary" data-act="again">Walk it again</button></div>';
      }
      return h;
    }
    var k = m.task, t = tasks[k] || {};
    var fn = text(t.fn, lang);
    h += '<div class="beats-mtop"><span class="beats-kick">Task ' + (k + 1) + ' of ' + tasks.length + ' · no hints until you try</span>' +
      '<span class="beats-gate">' + (gate.pass || 2) + '/' + (gate.of || 3) + ' to pass</span></div>';
    h += '<p class="beats-task">' + esc(text(t.prompt, lang, fn)) + '</p>';
    h += '<div class="beats-work" data-role="ed"></div>';
    h += '<div class="beats-actions">' +
      '<button type="button" class="beats-btn primary" data-act="check">Check</button>' +
      '<button type="button" class="beats-btn" data-act="run">Run</button>' +
      ((t.hints || []).length ? '<button type="button" class="beats-btn ghost" data-act="mhint"' + (m.hints ? ' disabled' : '') + '>Hint</button>' : '') +
      '<span class="beats-sp"></span>' +
      (m.res && m.res.ok ? this.nextBtn(k + 1 < tasks.length ? 'Next task' : 'See result') : '') +
    '</div>';
    h += '<div class="beats-hints">' + (m.hints ? '<div class="beats-hint">' + esc(text((t.hints || [])[0], lang, fn)) + '</div>' : '') + '</div>';
    h += '<div data-role="result">' + this.resultHtml(m.res, lang) + '</div>';
    if (m.res && !m.res.ok && m.res.back != null) {
      h += '<div class="beats-route"><p>This is the idea from <b>' + esc(text((this.block.beats[m.res.back] || {}).title, lang)) + '</b>. Worth one more look before you retry.</p>' +
        '<button type="button" class="beats-btn" data-act="route">Back to that beat</button></div>';
    }
    return h;
  };

  // ---------- wiring ----------
  P.editorFor = function (beat, st, code, rules, onChange) {
    var host = this.host.querySelector('[data-role="ed"]');
    if (!host) return;
    var loop = coachLoop(this.lang, rules || [], onChange);
    host.appendChild(loop.mount(code));
    st.loop = loop;
    return loop;
  };

  P.wire = function (beat) {
    var self = this, root = this.host.firstElementChild, lang = this.lang, i = this.S.i;
    if (!root) return;
    var q = this.S.quiz[i] = this.S.quiz[i] || { pick: null, twin: null };
    on(root, '.beats-opts .beats-opt', 'click', function (e, t) {
      var k = +t.getAttribute('data-k');
      var which = t.parentNode.getAttribute('data-role');
      if (which === 'twin') q.twin = k; else q.pick = k;
      self.render();
    });
    on(root, '[data-act]', 'click', function (e, t) { self.act(t.getAttribute('data-act'), beat, t); });
    on(root, '.beats-dot.done', 'click', function (e, t) { self.goto(+t.getAttribute('data-i')); });
    if (beat.t === 'predict') {
      var tb = root.querySelector('[data-role="trace"]');
      if (tb && q.pick !== null && q.pick !== +at(beat.answer, lang)) this.mountTrace(tb, codeAt(beat.code, lang));
    }
    if (beat.t === 'poke') {
      var st = this.S.poke[i];
      this.editorFor(beat, st, st.code != null ? st.code : codeAt(beat.start, lang), beat.coach, function (code) { st.code = code; st.res = null; self.paintResult(st); });
    }
    if (beat.t === 'fix') {
      var sf = this.S.fix[i];
      this.editorFor(beat, sf, sf.code != null ? sf.code : codeAt(beat.broken, lang), [], function (code) { sf.code = code; sf.res = null; self.paintResult(sf); });
      if (sf.hints >= 2) this.fixMarks(sf, beat);
    }
    if (beat.t === 'build') {
      var sb = this.S.build[i];
      var step = (beat.steps || [])[sb.step] || {};
      this.editorFor(beat, sb, sb.code != null ? sb.code : buildStart(beat, sb.step, lang), step.coach, function (code) { sb.code = code; sb.res = null; self.paintResult(sb); });
    }
    if (beat.t === 'mastery') {
      var m = this.S.mastery, t = (beat.tasks || [])[m.task] || {};
      var start = at(t.start, lang) || (lang === 'py' ? '# write ' : '// write ') + text(t.fn, lang) + '(…)\n';
      this.editorFor(beat, m, m.code != null ? m.code : start, [], function (code) { m.code = code; m.res = null; self.paintResult(m); });
    }
  };

  P.paintResult = function (st) {
    var box = this.host.querySelector('[data-role="result"]');
    if (box) box.innerHTML = st.res ? this.resultHtml(st.res, this.lang) : '';
  };

  P.fixMarks = function (sf, beat) {
    var lang = this.lang, marks = [];
    (beat.bugs || []).forEach(function (bug) {
      var ln = +at(bug.line, lang);
      if (!ln) return;
      if (sf.hints >= 3 && bug.fix) marks.push({ line: ln, kind: 'hint', msg: String(at(bug.say, lang) || '').slice(0, 70), fix: { line: ln, text: codeAt(bug.fix, lang) } });
      else marks.push({ line: ln, kind: 'warn', msg: String(at(bug.say, lang) || '').slice(0, 70) });
    });
    if (sf.loop) sf.loop.setExtra(marks);
  };

  P.mountTrace = function (box, code) {
    var lang = this.lang;
    var T = traceApi();
    if (!T || typeof T.run !== 'function') return;
    box.innerHTML = '<div class="beats-kick">How it runs, line by line</div><div class="beats-trace"></div>';
    var t = box.querySelector('.beats-trace');
    T.run(lang, code).then(function (res) {
      var steps = Array.isArray(res) ? res : (res && res.steps) || [];
      var made = editor(lang, code, null);
      t.innerHTML = '';
      t.appendChild(made.host);
      try { T.mount(t, made.ed, steps, { error: res && res.error, out: res && res.out }); } catch (e) {}
    }).catch(function () { box.innerHTML = ''; });
  };

  P.check = function (st, beat, checks, lang, after) {
    var self = this, ed = st.loop && st.loop.ed;
    var code = ed ? ed.getCode() : (st.code || '');
    st.code = code;
    st.res = { running: true };
    this.paintResult(st);
    runChecks(lang, code, checks).then(function (res) {
      st.res = res;
      if (ed) {
        var marks = [];
        if (res.error) { var ln = errorLine(lang, res.error) || 1; marks.push({ line: ln, kind: 'err', msg: 'Error here' }); }
        if (res.ok) marks.push({ line: lines(code).length, kind: 'ok', msg: 'All checks pass' });
        st.loop.setExtra(marks);
      }
      self.paintResult(st);
      if (after) after(res);
    });
  };

  P.runOnly = function (st) {
    var self = this, ed = st.loop && st.loop.ed, code = ed ? ed.getCode() : (st.code || '');
    st.res = { running: true };
    this.paintResult(st);
    var R = runnerApi();
    if (!R) { st.res = { rows: [], out: '', error: 'Runner is not loaded' }; this.paintResult(st); return; }
    R.run(this.lang, code, []).then(function (r) {
      st.res = { rows: [], out: r.out, error: r.error };
      self.paintResult(st);
    });
  };

  P.act = function (act, beat, node) {
    var self = this, lang = this.lang, i = this.S.i;
    if (act === 'next') {
      if (beat.t === 'build') {
        var sb = this.S.build[i];
        if (sb.passed && sb.step + 1 < (beat.steps || []).length) {
          sb.step++; sb.passed = false; sb.res = null;
          sb.code = (sb.code || buildStart(beat, sb.step - 1, lang)) + '\n\n' + codeAt(beat.steps[sb.step].add, lang);
          this.render();
        } else this.complete(i);
        return;
      }
      if (beat.t === 'mastery') {
        var m = this.S.mastery, tasks = beat.tasks || [];
        if (m.task + 1 < tasks.length) { m.task++; m.code = null; m.res = null; m.hints = false; this.render(); }
        else { this.finishMastery(beat); }
        return;
      }
      this.complete(i);
      return;
    }
    if (act === 'close') { this.clearSaved(); this.complete(i); return; }
    if (act === 'check') {
      if (beat.t === 'poke') {
        var st = this.S.poke[i];
        st.tried++;
        this.check(st, beat, beat.checks, lang, function (res) { if (res.ok) { st.passed = true; self.markDone(i); } self.render(); });
      } else if (beat.t === 'fix') {
        var sf = this.S.fix[i];
        this.check(sf, beat, beat.checks, lang, function (res) { if (res.ok) { sf.passed = true; self.markDone(i); } self.render(); });
      } else if (beat.t === 'build') {
        var sb = this.S.build[i];
        var step = (beat.steps || [])[sb.step] || {};
        this.check(sb, beat, step.checks, lang, function (res) { if (res.ok) { sb.passed = true; if (sb.step + 1 >= (beat.steps || []).length) self.markDone(i); } self.render(); });
      } else if (beat.t === 'mastery') {
        var m = this.S.mastery, t = (beat.tasks || [])[m.task] || {};
        var first = !m.tried[m.task];
        m.tried[m.task] = true;
        this.check(m, beat, t.checks, lang, function (res) {
          if (res.ok) { m.firstTry[m.task] = first; if (first) m.correct++; }
          else if (first) {
            m.firstTry[m.task] = false;
            var back = t.back != null ? t.back : beat.back != null ? beat.back : i - 1;
            res.back = Math.max(0, back);
          }
          self.render();
        });
      }
      return;
    }
    if (act === 'run') {
      var cur = beat.t === 'poke' ? this.S.poke[i] : beat.t === 'fix' ? this.S.fix[i] : beat.t === 'build' ? this.S.build[i] : this.S.mastery;
      this.runOnly(cur);
      return;
    }
    if (act === 'hint') {
      var sh = this.S.fix[i];
      sh.hints = Math.min((beat.hints || []).length, sh.hints + 1);
      this.render();
      return;
    }
    if (act === 'peek') {
      var sp = this.S.poke[i];
      sp.peek = true;
      this.render();
      return;
    }
    if (act === 'mhint') {
      this.S.mastery.hints = true;
      this.render();
      return;
    }
    if (act === 'route') {
      var mr = this.S.mastery;
      this.S.ret = { beat: mr.res.back, task: mr.task };
      this.goto(mr.res.back);
      return;
    }
    if (act === 'again') {
      var m2 = this.S.mastery, tasks2 = beat.tasks || [];
      var routes = [];
      tasks2.forEach(function (t, k) { if (!m2.firstTry[k]) routes.push(t.back != null ? t.back : (beat.back != null ? beat.back : i - 1)); });
      var first = routes.length ? Math.max(0, routes[0]) : Math.max(0, i - 1);
      this.S.ret = { beat: first, task: 0 };
      this.S.mastery = { correct: 0, tried: {}, firstTry: {}, task: 0, finished: false, code: null, res: null };
      this.goto(first);
      return;
    }
  };

  P.finishMastery = function (beat) {
    var m = this.S.mastery, tasks = beat.tasks || [];
    var gate = beat.mastery || this.block.mastery || { pass: 2, of: 3 };
    m.finished = true;
    m.code = null;
    var res = {
      block: this.id, concept: this.block.concept, correct: m.correct, of: tasks.length,
      solid: m.correct >= (gate.pass || 2), mastered: m.correct >= (gate.of || 3),
      misses: tasks.map(function (t, k) { return m.firstTry[k] ? null : k; }).filter(function (x) { return x != null; })
    };
    if (res.solid) this.markDone(this.S.i);
    this.render();
    if (this.hooks.onMastery) this.hooks.onMastery(res);
    if (res.solid && this.hooks.markDone) this.hooks.markDone('beats');
  };

  // ---------- public ----------
  var api = {
    open: function (host, blockId, lang, hooks) {
      var node = typeof host === 'string' ? document.querySelector(host) : host;
      if (!node) throw new Error('Beats.open: host not found');
      var e = new Engine(node, blockId, lang, hooks);
      e.open();
      return {
        goto: function (i) { e.goto(i); },
        close: function () { node.innerHTML = ''; },
        state: e.S,
        engine: e
      };
    },
    blocks: function () { return Object.keys(BEATS); },
    has: function (id) { return !!BEATS[id]; }
  };
  window.Beats = api;
})();
