/* Zorp piece F: real projects, share cards, duels.
   Files owned by this piece: web/projects.js, web/projects.css, server/share.js.
   Loaded after app.js. Wires itself into the hash router for these routes:
     #/projects                  all five tiers
     #/project/<lang>/<tier>     one project (code runs in a sandboxed iframe)
     #/p-share/<id>              public saved page for a published project
     #/duel                      duel lobby
     #/duel/<id>                 one duel
   Public API for the integrator (app.js, other pieces):
     Projects.forBlock(blockId, lang) -> HTML string: a "build something real" card for a block
     Projects.open(lang, tier)        -> navigates to the project page
     Share.card(kind, data)           -> Promise<Blob>, a 1200x630 PNG
     Share.draw(ctx, kind, data)      -> draws the same card on any 2d context
     Duel.open(id)                    -> navigates to a duel
   Set window.ZORP_PJ_AUTOROUTE = false before this file loads to keep the integrator's own
   router and call Projects.page(host, ...) yourself. */
(function () {
  'use strict';
  var API = (window.ZORP_API || '') + '/api';
  var TIER_NAMES = { 1: 'Basics', 2: 'Data', 3: 'Algorithms', 4: 'Boss', 5: 'Real world' };
  var LANGS = { js: 'JavaScript', py: 'Python' };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var tok = function () { return localStorage.zorpToken || null; };
  var me = function () { return localStorage.zorpUser || null; };

  function api(path, opts) {
    opts = opts || {};
    var h = { 'content-type': 'application/json' };
    if (tok()) h.authorization = 'Bearer ' + tok();
    return fetch(API + path, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Request failed'); e.status = r.status; throw e; } return j; }); });
  }
  function toast(t) {
    var d = document.createElement('div'); d.className = 'toast'; d.textContent = t;
    document.body.appendChild(d);
    setTimeout(function () { d.classList.add('gone'); }, 2600);
    setTimeout(function () { d.remove(); }, 3100);
  }

  /* ================= the five projects ================= */
  var PROJECTS = [
    {
      id: 'tip', tier: 1, block: 'vars', title: 'Tip calculator', blurb: 'Work out what a table really owes, tip included.',
      goal: 'Return the bill plus the tip, rounded to two decimals. A 40 bill at 15% comes back as 46.',
      start: {
        js: '// Tip calculator: bill + tip, rounded to 2 decimals.\nfunction tipTotal(bill, pct) {\n  const tip = 0;   // TODO: bill * pct / 100\n  return 0;        // TODO: return the total, rounded\n}\n\nconsole.log(tipTotal(40, 15));',
        py: '# Tip calculator: bill + tip, rounded to 2 decimals.\ndef tip_total(bill, pct):\n    tip = 0        # TODO: bill * pct / 100\n    return 0       # TODO: return the total, rounded\n\nprint(tip_total(40, 15))'
      },
      checks: [
        { label: 'tipTotal(40, 15) is 46', expr: { js: 'tipTotal(40, 15)', py: 'tip_total(40, 15)' }, expect: 46 },
        { label: 'tipTotal(87.5, 20) is 105', expr: { js: 'tipTotal(87.5, 20)', py: 'tip_total(87.5, 20)' }, expect: 105 },
        { label: 'tipTotal(19.99, 10) is 21.99', expr: { js: 'tipTotal(19.99, 10)', py: 'tip_total(19.99, 10)' }, expect: 21.99 }
      ],
      hints: ['The tip is bill * pct / 100.', 'Round with Math.round(x * 100) / 100 in JS, or round(x, 2) in Python.'],
      ref: {
        js: 'function tipTotal(bill, pct) {\n  const tip = bill * pct / 100;\n  return Math.round((bill + tip) * 100) / 100;\n}\n\nconsole.log(tipTotal(40, 15));',
        py: 'def tip_total(bill, pct):\n    tip = bill * pct / 100\n    return round(bill + tip, 2)\n\nprint(tip_total(40, 15))'
      }
    },
    {
      id: 'quiz', tier: 2, block: 'lists', title: 'Quiz app', blurb: 'Score a round of answers against the answer key.',
      goal: 'Count how many answers match the key, position by position. A blank answer is just a wrong one.',
      start: {
        js: '// Quiz scorer: compare answers to the key, one slot at a time.\nfunction scoreQuiz(answers, key) {\n  let score = 0;\n  // TODO: walk the key, add 1 for every match\n  return score;\n}\n\nconsole.log(scoreQuiz(["a", "b", "c"], ["a", "x", "c"]));',
        py: '# Quiz scorer: compare answers to the key, one slot at a time.\ndef score_quiz(answers, key):\n    score = 0\n    # TODO: walk the key, add 1 for every match\n    return score\n\nprint(score_quiz(["a", "b", "c"], ["a", "x", "c"]))'
      },
      checks: [
        { label: 'scoreQuiz(["a","b","c"], ["a","x","c"]) is 2', expr: { js: 'scoreQuiz(["a","b","c"], ["a","x","c"])', py: 'score_quiz(["a","b","c"], ["a","x","c"])' }, expect: 2 },
        { label: 'a blank sheet scores 0', expr: { js: 'scoreQuiz([], [])', py: 'score_quiz([], [])' }, expect: 0 },
        { label: 'scoreQuiz(["b"], ["a"]) is 0', expr: { js: 'scoreQuiz(["b"], ["a"])', py: 'score_quiz(["b"], ["a"])' }, expect: 0 }
      ],
      hints: ['Loop over the positions, not over the answers.', 'Compare answers[i] with key[i] and count the hits. In Python zip(answers, key) gives you both at once.'],
      ref: {
        js: 'function scoreQuiz(answers, key) {\n  let score = 0;\n  for (let i = 0; i < key.length; i++) {\n    if (answers[i] === key[i]) score++;\n  }\n  return score;\n}\n\nconsole.log(scoreQuiz(["a", "b", "c"], ["a", "x", "c"]));',
        py: 'def score_quiz(answers, key):\n    score = 0\n    for a, k in zip(answers, key):\n        if a == k:\n            score += 1\n    return score\n\nprint(score_quiz(["a", "b", "c"], ["a", "x", "c"]))'
      }
    },
    {
      id: 'scores', tier: 3, block: 'transform', title: 'Score tracker', blurb: 'Find the leader on a list of names and scores.',
      goal: 'Return the name of the player with the highest score. On a tie the earlier row wins. Rows look like [["Ada", 12], ["Bo", 30]].',
      start: {
        js: '// Score tracker: who is on top?\n// rows: [["Ada", 12], ["Bo", 30]]\nfunction topPlayer(rows) {\n  // TODO: keep the best row seen so far, return its name\n  return "";\n}\n\nconsole.log(topPlayer([["Ada", 12], ["Bo", 30]]));',
        py: '# Score tracker: who is on top?\n# rows: [["Ada", 12], ["Bo", 30]]\ndef top_player(rows):\n    # TODO: keep the best row seen so far, return its name\n    return ""\n\nprint(top_player([["Ada", 12], ["Bo", 30]]))'
      },
      checks: [
        { label: 'topPlayer([["Ada",12],["Bo",30]]) is "Bo"', expr: { js: 'topPlayer([["Ada", 12], ["Bo", 30]])', py: 'top_player([["Ada", 12], ["Bo", 30]])' }, expect: 'Bo' },
        { label: 'a tie goes to the earlier row', expr: { js: 'topPlayer([["Ada", 9], ["Bo", 9]])', py: 'top_player([["Ada", 9], ["Bo", 9]])' }, expect: 'Ada' },
        { label: 'one player is the leader', expr: { js: 'topPlayer([["Zed", 1]])', py: 'top_player([["Zed", 1]])' }, expect: 'Zed' }
      ],
      hints: ['Start with best = null, then walk the rows.', 'Only replace best when score is strictly greater, which is what keeps the earlier row on a tie.'],
      ref: {
        js: 'function topPlayer(rows) {\n  let best = null;\n  for (const row of rows) {\n    if (!best || row[1] > best[1]) best = row;\n  }\n  return best ? best[0] : "";\n}\n\nconsole.log(topPlayer([["Ada", 12], ["Bo", 30]]));',
        py: 'def top_player(rows):\n    best = None\n    for row in rows:\n        if best is None or row[1] > best[1]:\n            best = row\n    return best[0] if best else ""\n\nprint(top_player([["Ada", 12], ["Bo", 30]]))'
      }
    },
    {
      id: 'words', tier: 4, block: 'dicts', title: 'Word counter', blurb: 'Count every word in a line of text.',
      goal: 'Count how many times each word appears. Lowercase everything and split on spaces.',
      start: {
        js: '// Word counter: how many times does each word appear?\nfunction wordCount(text) {\n  const counts = {};\n  // TODO: split, lowercase, then count each word\n  return counts;\n}\n\nconsole.log(wordCount("a b a"));',
        py: '# Word counter: how many times does each word appear?\ndef word_count(text):\n    counts = {}\n    # TODO: split, lowercase, then count each word\n    return counts\n\nprint(word_count("a b a"))'
      },
      checks: [
        { label: 'wordCount("a b a")["a"] is 2', expr: { js: 'wordCount("a b a")["a"]', py: 'word_count("a b a")["a"]' }, expect: 2 },
        { label: 'upper case counts as lower case', expr: { js: 'wordCount("Zorp zorp")["zorp"]', py: 'word_count("Zorp zorp")["zorp"]' }, expect: 2 },
        { label: 'a single word counts once', expr: { js: 'wordCount("one")["one"]', py: 'word_count("one")["one"]' }, expect: 1 }
      ],
      hints: ['text.toLowerCase().split(" ") gives you the words.', 'A missing key starts at 0: counts[w] = (counts[w] || 0) + 1, or counts.get(w, 0) + 1 in Python.'],
      ref: {
        js: 'function wordCount(text) {\n  const counts = {};\n  for (const w of text.toLowerCase().split(" ")) {\n    if (!w) continue;\n    counts[w] = (counts[w] || 0) + 1;\n  }\n  return counts;\n}\n\nconsole.log(wordCount("a b a"));',
        py: 'def word_count(text):\n    counts = {}\n    for w in text.lower().split(" "):\n        if not w:\n            continue\n        counts[w] = counts.get(w, 0) + 1\n    return counts\n\nprint(word_count("a b a"))'
      }
    },
    {
      id: 'adventure', tier: 5, block: 'structures', title: 'Mini text adventure', blurb: 'A three-room world with walls that push back.',
      goal: 'Return the room you land in for a direction, or "wall" when there is no exit that way. The map is given.',
      start: {
        js: '// Mini text adventure. The map is given, the move is yours.\nconst MAP = {\n  hall: { north: "library", east: "kitchen" },\n  library: { south: "hall" },\n  kitchen: { west: "hall" }\n};\n\nfunction move(room, dir) {\n  // TODO: look up the exit, fall back to "wall"\n  return "wall";\n}\n\nconsole.log(move("hall", "north"));',
        py: '# Mini text adventure. The map is given, the move is yours.\nMAP = {\n    "hall": {"north": "library", "east": "kitchen"},\n    "library": {"south": "hall"},\n    "kitchen": {"west": "hall"}\n}\n\ndef move(room, direction):\n    # TODO: look up the exit, fall back to "wall"\n    return "wall"\n\nprint(move("hall", "north"))'
      },
      checks: [
        { label: 'move("hall", "north") is "library"', expr: { js: 'move("hall", "north")', py: 'move("hall", "north")' }, expect: 'library' },
        { label: 'move("library", "south") is "hall"', expr: { js: 'move("library", "south")', py: 'move("library", "south")' }, expect: 'hall' },
        { label: 'move("hall", "south") is "wall"', expr: { js: 'move("hall", "south")', py: 'move("hall", "south")' }, expect: 'wall' },
        { label: 'move("kitchen", "west") is "hall"', expr: { js: 'move("kitchen", "west")', py: 'move("kitchen", "west")' }, expect: 'hall' }
      ],
      hints: ['MAP[room] is the list of exits from a room.', 'MAP[room] && MAP[room][dir] handles both a missing room and a missing exit.'],
      ref: {
        js: 'const MAP = {\n  hall: { north: "library", east: "kitchen" },\n  library: { south: "hall" },\n  kitchen: { west: "hall" }\n};\n\nfunction move(room, dir) {\n  const exits = MAP[room] || {};\n  return exits[dir] || "wall";\n}\n\nconsole.log(move("hall", "north"));',
        py: 'MAP = {\n    "hall": {"north": "library", "east": "kitchen"},\n    "library": {"south": "hall"},\n    "kitchen": {"west": "hall"}\n}\n\ndef move(room, direction):\n    return MAP.get(room, {}).get(direction, "wall")\n\nprint(move("hall", "north"))'
      }
    }
  ];
  var byId = function (id) { return PROJECTS.filter(function (p) { return p.id === id; })[0] || null; };
  var forTier = function (t) { return PROJECTS.filter(function (p) { return p.tier === +t; })[0] || null; };
  var tierOfBlock = function (block) { var p = PROJECTS.filter(function (x) { return x.block === block; })[0]; return p ? p.tier : null; };

  /* ================= progress (local, per user) ================= */
  var PjState = {
    key: function () { return 'zorpProjects_' + (me() || 'guest'); },
    all: function () { try { return JSON.parse(localStorage.getItem(this.key()) || '{}'); } catch (e) { return {}; } },
    has: function (lang, id) { var a = this.all(); return !!(a[lang] && a[lang][id]); },
    mark: function (lang, id) { var a = this.all(); (a[lang] = a[lang] || {})[id] = Date.now(); localStorage.setItem(this.key(), JSON.stringify(a)); },
    code: function (lang, id) { var a = this.all(); return (a['code_' + lang] || {})[id] || null; },
    saveCode: function (lang, id, code) { var a = this.all(); (a['code_' + lang] = a['code_' + lang] || {})[id] = code; localStorage.setItem(this.key(), JSON.stringify(a)); },
    tierDone: function (lang, tier) { var p = forTier(tier); return !!(p && this.has(lang, p.id)); },
    count: function (lang) { var self = this; return PROJECTS.filter(function (p) { return self.has(lang, p.id); }).length; }
  };

  /* ================= sandbox iframe runtime ================= */
  var RUNTIME = [
    '<!doctype html><html><head><meta charset="utf-8"><style>',
    'html,body{margin:0;background:#000;color:#e8f5c8;font:13.5px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}',
    '#o{padding:11px 13px;white-space:pre-wrap;word-break:break-word}',
    '.m{color:#7d8896}.e{color:#ff8080}.i{color:#46E3FF}',
    '</style></head><body><div id="o"><div class="m">Press Run to see it work.</div></div><script>',
    'var O=document.getElementById("o"),nonce=null;',
    'function show(t,c){var d=document.createElement("div");if(c)d.className=c;d.textContent=String(t);O.appendChild(d);}',
    'function clear(){O.innerHTML="";}',
    'function post(m){m.__pj=nonce;parent.postMessage(m,"*");}',
    'function fmt(v){if(typeof v==="string")return v;try{return JSON.stringify(v);}catch(e){return String(v);}}',
    'var con={log:function(){show(Array.prototype.map.call(arguments,fmt).join(" "));},',
    'error:function(){show(Array.prototype.map.call(arguments,fmt).join(" "),"e");},',
    'warn:function(){show(Array.prototype.map.call(arguments,fmt).join(" "),"m");},',
    'info:function(){show(Array.prototype.map.call(arguments,fmt).join(" "),"i");}};',
    'function snap(v){if(v===undefined)return null;try{return JSON.parse(JSON.stringify(v));}catch(e){return String(v);}}',
    'var P=null;',
    'async function getPy(){',
    ' if(P)return P;',
    ' var m=await import("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.mjs");',
    ' P=await m.loadPyodide({indexURL:"https://cdn.jsdelivr.net/pyodide/v0.26.4/full/"});',
    ' return P;',
    '}',
    'function runJs(code,exprs){',
    ' var body="var __snap="+snap.toString()+";\\n"+code+"\\n;return ["+exprs.map(function(e){',
    '  return "(function(){try{return {ok:true,v:__snap("+e+")};}catch(err){return {ok:false,e:String(err&&err.message||err)};}})()";',
    ' }).join(",")+"];";',
    ' var f=new Function("console",body);',
    ' return {results:f(con)||[]};',
    '}',
    'async function runPy(code,exprs){',
    ' var py=await getPy();',
    ' py.globals.set("__src",code);',
    ' py.globals.set("__exprs",py.toPy(exprs));',
    ' var out=await py.runPythonAsync([',
    '  "import json, io, sys",',
    '  "_buf=io.StringIO(); _old=sys.stdout; sys.stdout=_buf",',
    '  "_err=None",',
    '  "try:",',
    '  "    exec(compile(__src, \\"<project>\\", \\"exec\\"), globals())",',
    '  "except Exception as ex:",',
    '  "    _err=str(ex)",',
    '  "finally:",',
    '  "    sys.stdout=_old",',
    '  "_text=_buf.getvalue()",',
    '  "def _one(e):",',
    '  "    try:",',
    '  "        return {\\"ok\\": True, \\"v\\": json.loads(json.dumps(eval(e, globals()), default=str))}",',
    '  "    except Exception as ex:",',
    '  "        return {\\"ok\\": False, \\"e\\": str(ex)}",',
    '  "_res=[_one(e) for e in __exprs]",',
    '  "json.dumps({\\"out\\": _text, \\"results\\": _res, \\"error\\": _err})"',
    ' ].join("\\n"));',
    ' return JSON.parse(out);',
    '}',
    'window.addEventListener("message",function(ev){',
    ' var m=ev.data||{};',
    ' if(m.__pjcmd!=="run")return;',
    ' nonce=m.nonce;clear();',
    ' (async function(){',
    '  try{',
    '   var r=m.lang==="py"?await runPy(m.code,m.exprs):runJs(m.code,m.exprs);',
    '   if(r.out&&String(r.out).trim())show(String(r.out).replace(/\\s+$/,""));',
    '   if(r.error)show("Error: "+r.error,"e");',
    '   post({type:"done",id:m.id,results:r.results||[]});',
    '  }catch(e){',
    '   var msg=String((e&&e.message)||e).split("\\n")[0];',
    '   show(msg,"e");',
    '   post({type:"done",id:m.id,results:[],error:msg});',
    '  }',
    ' })();',
    '});',
    '<\/script></body></html>'
  ].join('\n');

  var runSeq = 0;
  function Frame(host) {
    var self = this;
    this.el = document.createElement('iframe');
    this.el.className = 'pj-frame';
    this.el.setAttribute('sandbox', 'allow-scripts');
    this.el.setAttribute('title', 'Project output');
    this.el.srcdoc = RUNTIME;
    host.appendChild(this.el);
    this.pending = null;
    this.onMessage = function (ev) {
      var m = ev.data || {};
      if (ev.source !== self.el.contentWindow || !m.__pj || m.__pj !== self.nonce) return;
      if (m.type === 'done' && self.pending) { var p = self.pending; self.pending = null; clearTimeout(p.timer); p.ok(m); }
    };
    window.addEventListener('message', this.onMessage);
  }
  Frame.prototype.run = function (lang, code, exprs) {
    var self = this;
    return new Promise(function (ok, no) {
      if (self.pending) { self.pending.ok({ results: [], error: 'skipped' }); self.pending = null; }
      self.nonce = 'pj' + (++runSeq) + Math.random().toString(36).slice(2, 7);
      var id = runSeq;
      var timer = setTimeout(function () {
        self.pending = null;
        // A tight loop would hang the frame: rebuild it and report.
        var host = self.el.parentNode;
        if (host) { var fresh = new Frame(host); self.el.remove(); self.el = fresh.el; self.nonce = fresh.nonce; self.pending = null; window.removeEventListener('message', self.onMessage); self.onMessage = fresh.onMessage; }
        ok({ results: [], error: lang === 'py' ? 'That took longer than 12 seconds. Python also needs a network connection the first time it loads.' : 'That took longer than 6 seconds. Look for a loop that never ends.' });
      }, lang === 'py' ? 12000 : 6000);
      self.pending = { ok: ok, timer: timer };
      try { self.el.contentWindow.postMessage({ __pjcmd: 'run', nonce: self.nonce, id: id, lang: lang, code: code, exprs: exprs }, '*'); }
      catch (e) { clearTimeout(timer); self.pending = null; no(e); }
    });
  };
  Frame.prototype.destroy = function () { window.removeEventListener('message', this.onMessage); if (this.el.parentNode) this.el.parentNode.removeChild(this.el); };

  /* ================= share card (1200 x 630 PNG) ================= */
  var W = 1200, H = 630;
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function wrap(ctx, text, x, y, maxW, lh, maxLines) {
    var words = String(text || '').split(/\s+/), line = '', n = 0;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y + n * lh); n++; line = words[i];
        if (maxLines && n >= maxLines) return n;
      } else line = test;
    }
    if (line) { ctx.fillText(line, x, y + n * lh); n++; }
    return n;
  }
  var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  var SANS = '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

  function drawCard(ctx, kind, d) {
    d = d || {};
    var lime = '#C6F94B', cyan = '#46E3FF';
    ctx.clearRect(0, 0, W, H);
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0c1418'); g.addColorStop(.55, '#080b0e'); g.addColorStop(1, '#0a1208');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(28,34,42,.85)'; ctx.lineWidth = 1;
    for (var x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (var y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
    var rg = ctx.createRadialGradient(W * .82, H * .16, 0, W * .82, H * .16, 560);
    rg.addColorStop(0, 'rgba(198,249,75,.17)'); rg.addColorStop(1, 'rgba(198,249,75,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = lime; ctx.fillRect(0, 0, 12, H);

    var kicker = 'ZORP', title = '', sub = '', art = [], badge = '';
    if (kind === 'tier') {
      kicker = 'TIER ' + (d.tier || 1) + ' CLEARED';
      title = d.tierName || TIER_NAMES[d.tier] || 'Tier';
      sub = 'Built the ' + String(d.project || 'tier').toLowerCase() + ' project in ' + (LANGS[d.lang] || 'JavaScript') + '.';
      art = (d.art || []).slice(0, 5); badge = '+' + (d.xp || 120) + ' XP';
    } else if (kind === 'project') {
      kicker = 'PROJECT BUILT';
      title = d.title || 'A project';
      sub = d.blurb || '';
      art = String(d.code || '').split('\n').filter(function (l) { return l.trim(); }).slice(0, 6);
      badge = LANGS[d.lang] || 'JavaScript';
    } else if (kind === 'rank') {
      kicker = 'RANK UP'; title = d.rank || 'Coder';
      sub = (d.xp || 0) + ' XP earned, server counted.'; badge = 'RANK';
    } else if (kind === 'duel') {
      kicker = d.won === false ? 'DUEL OVER' : 'DUEL WON';
      title = d.puzzle || 'Duel';
      sub = (d.won === false ? (d.winner || 'They') + ' was faster' : 'Fastest correct answer wins') + (d.ms ? ', ' + (d.ms / 1000).toFixed(1) + 's' : '') + '.';
      art = d.lines || []; badge = d.ms ? (d.ms / 1000).toFixed(1) + 's' : 'DUEL';
    } else {
      kicker = 'BLOCK MASTERED'; title = d.title || 'Mastery'; sub = d.sub || ''; art = d.art || []; badge = d.badge || '';
    }

    ctx.textBaseline = 'alphabetic';
    // top row: kicker + badge
    ctx.fillStyle = lime; ctx.font = '700 24px ' + MONO;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
    ctx.fillText(kicker, 72, 104);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    if (badge) {
      ctx.font = '700 22px ' + MONO;
      var bw = ctx.measureText(badge).width + 44;
      ctx.strokeStyle = 'rgba(70,227,255,.55)'; ctx.fillStyle = 'rgba(70,227,255,.12)';
      rr(ctx, W - 72 - bw, 72, bw, 48, 24); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cyan; ctx.fillText(badge, W - 72 - bw + 22, 104);
    }
    // title
    ctx.fillStyle = '#f2f7ec'; ctx.font = '800 78px ' + SANS;
    var lines = wrap(ctx, title, 72, 232, W - 460, 86, 2);
    // subtitle
    ctx.fillStyle = '#9aa6b2'; ctx.font = '400 27px ' + SANS;
    wrap(ctx, sub, 72, 232 + lines * 86 + 26, 620, 38, 3);
    // art panel
    if (art.length) {
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.strokeStyle = 'rgba(198,249,75,.22)';
      rr(ctx, 720, 190, 408, 300, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(198,249,75,.65)'; ctx.font = '700 17px ' + MONO;
      ctx.fillText(kind === 'duel' ? 'THE PUZZLE' : 'THE CODE', 748, 226);
      ctx.font = '400 19px ' + MONO;
      for (var i = 0; i < art.length; i++) {
        var t = String(art[i]).replace(/\t/g, '  ');
        if (ctx.measureText(t).width > 356) { while (t.length > 4 && ctx.measureText(t + '…').width > 356) t = t.slice(0, -1); t += '…'; }
        ctx.fillStyle = i === 0 ? '#dff5b6' : '#8fa08a';
        ctx.fillText(t, 748, 262 + i * 30);
      }
    }
    // footer
    ctx.fillStyle = '#2a323b'; ctx.fillRect(72, 520, W - 144, 1);
    ctx.fillStyle = '#d7dde5'; ctx.font = '700 25px ' + MONO;
    ctx.fillText('@' + (d.user || me() || 'player'), 72, 566);
    ctx.fillStyle = '#6b7684'; ctx.font = '400 23px ' + MONO;
    var foot = 'zorp  ·  learn to code by playing';
    ctx.fillText(foot, W - 72 - ctx.measureText(foot).width, 566);
    return ctx;
  }

  var Share = {
    draw: drawCard,
    canvas: function (kind, data) { var c = document.createElement('canvas'); c.width = W; c.height = H; drawCard(c.getContext('2d'), kind, data); return c; },
    card: function (kind, data) {
      return new Promise(function (ok, no) {
        var c = Share.canvas(kind, data);
        if (c.toBlob) c.toBlob(function (b) { b ? ok(b) : no(new Error('Could not draw the card.')); }, 'image/png');
        else no(new Error('This browser cannot make the card.'));
      });
    },
    img: function (kind, data) {
      var c = Share.canvas(kind, data);
      return c.toDataURL('image/png');
    },
    download: function (kind, data) {
      Share.card(kind, data).then(function (b) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = 'zorp-' + kind + '-' + (data && data.id ? data.id : 'card') + '.png';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }).catch(function (e) { toast(e.message); });
    }
  };

  /* ================= page shell ================= */
  function topbarHTML() {
    var u = me();
    return '<header class="pj-top"><a class="pj-brand" href="#/dashboard">zorp</a>' +
      '<a class="pj-back" href="#/dashboard">Dashboard</a><a class="pj-back" href="#/track/' + (localStorage.zorpLang || 'js') + '">Learn</a><a class="pj-back" href="#/projects">Projects</a><a class="pj-back" href="#/duel">Duel</a>' +
      '<span class="pj-sp"></span>' +
      (u ? '<span class="pj-chip">@' + esc(u) + '</span>' : '<a class="pj-chip" href="#/login">Log in</a>') +
      '</header>';
  }
  function mount(html, view) {
    var app = document.getElementById('app');
    if (!app) return null;
    app.className = 'v-' + (view || 'pj');
    app.innerHTML = topbarHTML() + '<main class="page pj-wrap" data-pj="root">' + html + '</main>';
    return $('[data-pj="root"]');
  }
  function errPage(msg, back) {
    mount('<div class="pj-card" style="text-align:center;padding:34px"><h2 style="margin:0 0 8px">' + esc(msg) + '</h2>' +
      '<p class="pj-dim">' + esc(back || '') + '</p><a class="pj-btn pj-primary" href="#/projects">Back to projects</a></div>', 'pj');
  }
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };

  /* ================= projects index ================= */
  function currentLang(l) {
    if (LANGS[l]) return l;
    var s = localStorage.zorpLang;
    return LANGS[s] ? s : 'js';
  }
  function projectsIndex(lang) {
    lang = currentLang(lang);
    var done = PjState.count(lang);
    var cards = PROJECTS.map(function (p) {
      var built = PjState.has(lang, p.id);
      return '<a class="pj-tiercard' + (built ? ' pj-done' : '') + '" href="#/project/' + lang + '/' + p.tier + '">' +
        '<span class="pj-tiernum">' + (built ? '✓' : p.tier) + '</span>' +
        '<span><h3>' + esc(p.title) + '</h3><p>' + esc(p.blurb) + '</p></span>' +
        '<span class="pj-tiergo">' + (built ? 'Built · replay' : 'Tier ' + p.tier + ' · build it') + '</span></a>';
    }).join('');
    var r = mount('<section class="pj-hero"><div><h1>Build something real</h1>' +
      '<p>One small program per tier, in the language you are learning. It runs in a sandbox, checks itself, and you can publish it on a page you can send to anyone.</p>' +
      '<div class="pj-row"><a class="pj-btn pj-primary" href="#/project/' + lang + '/1">' + (done ? 'Keep building' : 'Start tier 1') + '</a>' +
      '<button class="pj-btn" data-pjlang="' + (lang === 'js' ? 'py' : 'js') + '">Switch to ' + LANGS[lang === 'js' ? 'py' : 'js'] + '</button>' +
      '<span class="pj-chip">' + done + '/5 built in ' + LANGS[lang] + '</span></div></div>' +
      '<pre class="pj-heroart">  <i>tip.js</i>\n  <b>function</b> tipTotal(bill, pct) {\n    <b>const</b> tip = bill * pct / 100;\n    <b>return</b> Math.round(bill + tip);\n  }\n\n  <i>&gt;</i> 46</pre></section>' +
      '<div class="pj-bar"><i style="width:' + (done / 5 * 100) + '%"></i></div>' +
      '<div class="pj-tiers">' + cards + '</div>', 'pj');
    var sw = $('[data-pjlang]', r);
    if (sw) sw.onclick = function () { location.hash = '#/projects'; localStorage.zorpLang = sw.getAttribute('data-pjlang'); route(); };
  }

  /* ================= one project ================= */
  var live = null; // mounted page state (frame, timers)
  function cleanup() { if (live) { if (live.frame) live.frame.destroy(); if (live.stop) live.stop(); } live = null; }

  function projectPage(lang, tier) {
    cleanup();
    lang = currentLang(lang);
    var p = forTier(tier);
    if (!p) return errPage('That tier has no project yet.');
    var built = PjState.has(lang, p.id);
    var code = PjState.code(lang, p.id) || p.start[lang];
    var fnName = p.checks[0].expr[lang];
    var hints = p.hints.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('');
    var r = mount('<div class="pj-projhead"><div class="pj-row"><span class="pj-chip pj-tier">Tier ' + p.tier + ' · ' + esc(TIER_NAMES[p.tier]) + '</span>' +
      '<span class="pj-chip">' + LANGS[lang] + '</span>' +
      '<a class="pj-back" href="#/project/' + (lang === 'js' ? 'py' : 'js') + '/' + p.tier + '">' + LANGS[lang === 'js' ? 'py' : 'js'] + ' version</a></div>' +
      '<h1>' + esc(p.title) + '</h1><p class="pj-dim" style="margin:0">' + esc(p.blurb) + '</p></div>' +
      '<div class="pj-goal"><b>Your job:</b> ' + esc(p.goal) + '</div>' +
      '<div class="pj-split"><div class="pj-editorbox"><div class="pj-editorbar"><i></i><i></i><i></i><span>' + p.id + '.' + (lang === 'py' ? 'py' : 'js') + '</span></div>' +
      '<textarea class="pj-code" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your code">' + esc(code) + '</textarea></div>' +
      '<div class="pj-pane"><div id="pjframehost"></div>' +
      '<div class="pj-card" style="padding:14px"><div class="pj-row" style="justify-content:space-between"><b style="font-size:14px">Checks</b><span class="pj-dim pj-sm" id="pjcount">0/' + p.checks.length + '</span></div>' +
      '<ul class="pj-checks" id="pjchecks">' + p.checks.map(function (c) {
        return '<li data-i="' + p.checks.indexOf(c) + '"><span class="pj-mark">○</span><span>' + esc(c.label) + '</span></li>';
      }).join('') + '</ul></div>' +
      '<div class="pj-actions"><button class="pj-btn pj-primary" id="pjrun">Run it</button><button class="pj-btn" id="pjreset">Reset</button>' +
      '<button class="pj-btn pj-ghost" id="pjsol">Show the solution</button><button class="pj-btn pj-ghost" id="pjpublish"' + (built ? '' : ' disabled') + '>Publish</button></div>' +
      '<p class="pj-err" id="pjerr"></p>' +
      '<ul class="pj-hints">' + hints + '</ul></div></div>' +
      '<div id="pjbuilt"></div>', 'pj');
    if (!r) return;
    var ta = $('.pj-code', r), runBtn = $('#pjrun', r), errEl = $('#pjerr', r);
    var frame = new Frame($('#pjframehost', r));
    live = { frame: frame, p: p, lang: lang };
    ta.addEventListener('input', function () { PjState.saveCode(lang, p.id, ta.value); });
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') { e.preventDefault(); var s = ta.selectionStart; ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 2; PjState.saveCode(lang, p.id, ta.value); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
    });
    function showBuilt() {
      var box = $('#pjbuilt', r);
      if (!box) return;
      var card = Share.img('project', { title: p.title, blurb: p.blurb, lang: lang, code: p.ref[lang], user: me() });
      var tierCard = Share.img('tier', { tier: p.tier, tierName: TIER_NAMES[p.tier], lang: lang, project: p.title, art: p.ref[lang].split('\n').slice(0, 5), xp: 120, user: me() });
      box.innerHTML = '<div class="pj-built"><h3>All checks pass. That is a real program.</h3>' +
        '<p class="pj-dim pj-sm" style="margin:0 0 12px">Publish it to get a page you can send to anyone, or download the share card.</p>' +
        '<div class="pj-share"><img class="pj-cardimg" alt="Your project card" src="' + card + '">' +
        '<div class="pj-sharelinks"><button class="pj-btn pj-primary" id="pjpub2">Publish this project</button>' +
        '<button class="pj-btn" id="pjdl">Download card</button>' +
        '<button class="pj-btn pj-ghost" id="pjtierdl">Tier card</button></div>' +
        '<div id="pjshareout"></div><img class="pj-cardimg" alt="Tier card" src="' + tierCard + '" style="max-width:420px"></div></div>';
      $('#pjdl', r).onclick = function () { Share.download('project', { title: p.title, blurb: p.blurb, lang: lang, code: p.ref[lang], user: me() }); };
      $('#pjtierdl', r).onclick = function () { Share.download('tier', { tier: p.tier, tierName: TIER_NAMES[p.tier], lang: lang, project: p.title, art: p.ref[lang].split('\n').slice(0, 5), xp: 120, user: me() }); };
      $('#pjpub2', r).onclick = publish;
    }
    function publish() {
      var out = $('#pjshareout', r);
      if (!tok()) { location.hash = '#/login'; return; }
      if (out) out.innerHTML = '<p class="pj-dim pj-sm">Saving...</p>';
      api('/share', { method: 'POST', body: { kind: 'project', title: p.title, lang: lang, block: p.block, tier: p.tier, code: ta.value, note: p.blurb } })
        .then(function (j) {
          var url = location.origin + location.pathname + '#/p-share/' + j.id;
          if (out) out.innerHTML = '<div class="pj-sharelinks"><span class="pj-linkbox">' + esc(url) + '</span>' +
            '<button class="pj-btn" id="pjcopy">Copy link</button><a class="pj-btn pj-primary" href="#/p-share/' + j.id + '">Open the page</a></div>';
          var cp = $('#pjcopy', r);
          if (cp) cp.onclick = function () { copyText(url); };
          toast('Published. Anyone with the link can see it.');
        })
        .catch(function (e) { if (out) out.innerHTML = '<p class="pj-err">' + esc(e.message) + '</p>'; });
    }
    function run() {
      errEl.textContent = '';
      var codeNow = ta.value; PjState.saveCode(lang, p.id, codeNow);
      runBtn.disabled = true; runBtn.textContent = 'Running...';
      frame.run(lang, codeNow, p.checks.map(function (c) { return c.expr[lang]; })).then(function (res) {
        runBtn.disabled = false; runBtn.textContent = 'Run it';
        if (res.error) errEl.textContent = res.error;
        var pass = 0;
        p.checks.forEach(function (c, i) {
          var li = $('li[data-i="' + i + '"]', r); if (!li) return;
          var got = (res.results || [])[i];
          var ok = !!(got && got.ok && same(got.v, c.expect));
          li.className = ok ? 'pj-pass' : 'pj-fail';
          $('.pj-mark', li).textContent = ok ? '✓' : '✕';
          if (ok) pass++;
          else if (got && got.ok) li.lastChild.textContent = c.label + '  (got ' + JSON.stringify(got.v) + ')';
          else if (got && got.e) li.lastChild.textContent = c.label + '  (' + got.e + ')';
        });
        $('#pjcount', r).textContent = pass + '/' + p.checks.length;
        var all = pass === p.checks.length;
        if (all && !PjState.has(lang, p.id)) { PjState.mark(lang, p.id); toast('Project built. Tier ' + p.tier + ' done.'); }
        $('#pjpublish', r).disabled = !all;
        if (all) showBuilt();
        else if (res.error && lang === 'py') errEl.textContent = res.error;
      }).catch(function (e) { runBtn.disabled = false; runBtn.textContent = 'Run it'; errEl.textContent = String(e.message || e); });
    }
    runBtn.onclick = run;
    $('#pjreset', r).onclick = function () { ta.value = p.start[lang]; PjState.saveCode(lang, p.id, ta.value); toast('Starter code back.'); };
    $('#pjsol', r).onclick = function () { ta.value = p.ref[lang]; PjState.saveCode(lang, p.id, ta.value); toast('Solution in. Run it to see the checks pass.'); };
    $('#pjpublish', r).onclick = publish;
    if (built) showBuilt();
  }
  function copyText(t) {
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('Link copied'); }, function () { prompt('Copy this link', t); });
    else prompt('Copy this link', t);
  }

  /* ================= public share page ================= */
  function sharePage(id) {
    cleanup();
    mount('<div class="pj-card"><div class="spin"></div></div>', 'pj');
    api('/share/' + id).then(function (j) {
      var s = j.share;
      var r = mount('<div class="pj-sharepage"><div class="pj-sharehead"><span class="pj-chip pj-tier">Tier ' + s.tier + ' · ' + esc(TIER_NAMES[s.tier] || '') + '</span>' +
        '<span class="pj-chip">' + LANGS[s.lang] + '</span><span class="pj-byline">built by <b>@' + esc(s.username) + '</b></span></div>' +
        '<h1 style="margin:6px 0 4px">' + esc(s.title) + '</h1>' +
        '<p class="pj-dim" style="margin:0 0 14px">' + esc(s.note || '') + '</p>' +
        '<div class="pj-split"><div><pre class="pj-codeview">' + esc(s.code) + '</pre>' +
        '<div class="pj-actions"><button class="pj-btn pj-primary" id="pjrun2">Run it</button><button class="pj-btn" id="pjcarddl">Download card</button>' +
        '<button class="pj-btn pj-ghost" id="pjcopy2">Copy link</button></div><p class="pj-err" id="pjerr2"></p></div>' +
        '<div class="pj-pane"><div id="pjframehost2"></div><img class="pj-cardimg" alt="Share card" src="' +
        Share.img('project', { title: s.title, blurb: s.note, lang: s.lang, code: s.code, user: s.username }) + '"></div></div>' +
        '<p class="pj-dim pj-sm" style="margin-top:18px">Code runs in a sandbox, so nothing here can touch your account or this page. ' +
        '<a href="#/projects">Build your own</a>.</p></div>', 'pj');
      if (!r) return;
      var frame = new Frame($('#pjframehost2', r));
      live = { frame: frame };
      $('#pjrun2', r).onclick = function () {
        $('#pjerr2', r).textContent = '';
        var b = this; b.disabled = true; b.textContent = 'Running...';
        frame.run(s.lang, s.code, []).then(function (res) {
          b.disabled = false; b.textContent = 'Run it';
          if (res.error) $('#pjerr2', r).textContent = res.error;
        });
      };
      $('#pjcarddl', r).onclick = function () { Share.download('project', { title: s.title, blurb: s.note, lang: s.lang, code: s.code, user: s.username }); };
      $('#pjcopy2', r).onclick = function () { copyText(location.origin + location.pathname + '#/p-share/' + s.id); };
    }).catch(function (e) { errPage(e.message || 'That project is not here any more.'); });
  }

  /* ================= duel ================= */
  function playerCard(pl, d) {
    var cls = 'pj-player' + (pl.me ? ' pj-me' : '') + (d.winner && ((d.winner === d.host.name && pl === d.host) || (d.guest && d.winner === d.guest.name && pl === d.guest)) ? ' pj-win' : '');
    return '<div class="' + cls + '"><b>' + esc(pl.name) + (pl.me ? ' (you)' : '') + '</b>' +
      '<small>' + (pl.correct ? 'correct' : pl.done ? 'answered' : pl.tries ? pl.tries + ' wrong ' + (pl.tries === 1 ? 'try' : 'tries') : 'thinking') + '</small>' +
      '<span class="pj-ms">' + (pl.ms == null ? '—' : (pl.ms / 1000).toFixed(1) + 's') + '</span></div>';
  }
  function duelLobby() {
    cleanup();
    var r = mount('<section class="pj-hero"><div><h1>Duel</h1><p>Same puzzle, two players, fastest correct answer wins. Start one and send the code to a friend.</p>' +
      '<div class="pj-row"><input id="pjjoincode" placeholder="duel code" maxlength="8" style="width:150px;background:#000;border:1px solid #1c222a;border-radius:8px;padding:9px 11px;color:#e8f5c8;font:15px ui-monospace,monospace">' +
      '<button class="pj-btn" id="pjjoin">Join a duel</button></div></div>' +
      '<pre class="pj-heroart">  <i>duel</i>\n  <b>you</b>   4.2s  ✓\n  <b>ada</b>   6.8s  ✓\n\n  fastest correct wins</pre></section>' +
      '<h2 style="font-size:17px;margin:18px 0 10px">Pick a puzzle</h2><div class="pj-lobby" id="pjlobby"><div class="spin"></div></div>', 'pj');
    if (!r) return;
    $('#pjjoin', r).onclick = function () {
      var c = ($('#pjjoincode', r).value || '').trim().toLowerCase();
      if (c) location.hash = '#/duel/' + c;
    };
    api('/duel/puzzles').then(function (j) {
      var box = $('#pjlobby', r); if (!box) return;
      box.innerHTML = j.puzzles.map(function (p) {
        return '<div class="pj-puzzle"><div><b>' + esc(p.title) + '</b><small>' + LANGS[p.lang] + ' · ' + esc(p.ask) + '</small></div>' +
          '<button class="pj-btn pj-primary" data-pz="' + esc(p.id) + '">Start</button></div>';
      }).join('');
      $$('[data-pz]', box).forEach(function (b) {
        b.onclick = function () {
          if (!tok()) { location.hash = '#/login'; return; }
          b.disabled = true; b.textContent = '...';
          api('/duel', { method: 'POST', body: { puzzle: b.getAttribute('data-pz') } }).then(function (res) { location.hash = '#/duel/' + res.duel.id; })
            .catch(function (e) { b.disabled = false; b.textContent = 'Start'; toast(e.message); });
        };
      });
    }).catch(function (e) { var box = $('#pjlobby', r); if (box) box.innerHTML = '<p class="pj-err">' + esc(e.message) + '</p>'; });
  }
  function duelPage(id) {
    cleanup();
    var poll = null, tick = null, base = null;
    function stop() { if (poll) clearInterval(poll); if (tick) clearInterval(tick); poll = tick = null; }
    live = { stop: stop };
    mount('<div class="pj-card"><div class="spin"></div></div>', 'pj');
    function load() { api('/duel/' + id).then(render).catch(function (e) { errPage(e.message || 'No duel with that code.'); }); }
    function render(j) {
      var d = j.duel, p = d.puzzle;
      if (d.status === 'done') stop();
      base = { at: Date.now(), elapsed: d.elapsed || 0 };
      var head = '<div class="pj-duelhead"><div><div class="pj-row"><span class="pj-chip pj-tier">Duel ' + esc(d.id) + '</span>' +
        '<span class="pj-chip">' + (d.status === 'waiting' ? 'waiting for a player' : d.status === 'live' ? 'live' : 'over') + '</span></div>' +
        '<h1 style="margin:8px 0 2px;font-size:24px">' + esc(p.title) + '</h1><p class="pj-dim pj-sm" style="margin:0">Same puzzle, fastest correct answer wins.</p></div>' +
        (d.status === 'live' ? '<div class="pj-timer" id="pjtimer">0.0s</div>' : '') + '</div>';
      var vs = '<div class="pj-vs">' + playerCard(d.host, d) + '<div class="pj-vsword">VS</div>' +
        (d.guest ? playerCard(d.guest, d) : '<div class="pj-player"><b>?</b><small>waiting for a second player</small></div>') + '</div>';
      var body = '';
      if (d.status === 'waiting' && d.mine === 'host') {
        body = '<div class="pj-card"><div class="pj-row" style="justify-content:space-between"><b>Send this code to your opponent</b>' +
          '<span class="pj-chip pj-tier" style="font-size:18px;letter-spacing:3px">' + esc(d.id) + '</span></div>' +
          '<div class="pj-sharelinks" style="margin-top:12px"><span class="pj-linkbox">' + esc(location.origin + location.pathname + '#/duel/' + d.id) + '</span>' +
          '<button class="pj-btn" id="pjcplink">Copy link</button></div>' +
          '<div class="pj-waiting" style="margin-top:14px"><span class="pj-dot"></span> The clock starts the moment they join.</div></div>';
      } else if (d.status === 'waiting' && !d.mine) {
        body = '<div class="pj-card"><b>Join this duel?</b><p class="pj-dim pj-sm">' + esc(p.ask) + '</p>' +
          '<button class="pj-btn pj-primary" id="pjjoinbtn">Join and start the clock</button></div>';
      } else if (d.status === 'live' && d.mine) {
        var done = d.mine === 'host' ? d.host.correct : d.guest.correct;
        body = '<div class="pj-prompt"><h3>' + esc(p.ask) + '</h3><pre>' + esc(p.code) + '</pre></div>' +
          (done ? '<div class="pj-waiting"><span class="pj-dot"></span> Answer in. Waiting for the other player.</div>' :
            '<div class="pj-answer"><input id="pjans" placeholder="your answer" autocomplete="off" spellcheck="false"><button class="pj-btn pj-primary" id="pjsubmit">Submit</button></div>' +
            '<p class="pj-err" id="pjderr"></p>');
      } else if (d.status === 'live') {
        body = '<div class="pj-card"><b>This duel is live.</b><p class="pj-dim pj-sm">Two other players are racing. Start your own from the duel lobby.</p><a class="pj-btn" href="#/duel">Duel lobby</a></div>';
      }
      if (d.status === 'done') {
        var won = d.winnerIsMe, myMs = d.mine === 'host' ? d.host.ms : d.mine === 'guest' ? d.guest.ms : null;
        body = '<div class="pj-result ' + (won ? 'pj-win' : 'pj-lose') + '"><h3>' + (won ? 'You won.' : (d.winner || 'They') + ' won.') + '</h3>' +
          '<p class="pj-dim" style="margin:0 0 10px">' + (won ? 'Fastest correct answer: ' + (myMs / 1000).toFixed(1) + 's.' : 'The clock stopped for them first. Run it back?') + '</p>' +
          '<div class="pj-row"><button class="pj-btn pj-primary" id="pjduelagain">New duel</button>' +
          '<button class="pj-btn" id="pjduelcard">Download card</button><a class="pj-btn pj-ghost" href="#/projects">Projects</a></div>' +
          '<img class="pj-cardimg" style="margin-top:14px;max-width:520px" alt="Duel card" src="' +
          Share.img('duel', { puzzle: p.title, ms: myMs, won: won, winner: d.winner, user: me(), lines: p.code.split('\n').slice(0, 4) }) + '"></div>';
      }
      var r = mount(head + vs + body, 'pj');
      if (!r) return;
      if (base.elapsed != null && d.status === 'live') startTimer($('#pjtimer', r));
      var cl = $('#pjcplink', r); if (cl) cl.onclick = function () { copyText(location.origin + location.pathname + '#/duel/' + d.id); };
      var jb = $('#pjjoinbtn', r); if (jb) jb.onclick = function () { join(); };
      var sb = $('#pjsubmit', r);
      if (sb) {
        var ans = $('#pjans', r);
        ans.focus();
        var go = function () { submit(ans.value); };
        sb.onclick = go;
        ans.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      }
      var ag = $('#pjduelagain', r); if (ag) ag.onclick = function () { location.hash = '#/duel'; };
      var dc = $('#pjduelcard', r);
      if (dc) dc.onclick = function () { Share.download('duel', { puzzle: p.title, ms: d.mine === 'host' ? d.host.ms : d.guest.ms, won: d.winnerIsMe, winner: d.winner, user: me(), lines: p.code.split('\n').slice(0, 4) }); };
      if (d.status !== 'done' && !poll) poll = setInterval(load, 2000);
    }
    function startTimer(el) {
      if (tick) clearInterval(tick);
      tick = setInterval(function () {
        if (!el || !el.isConnected) { clearInterval(tick); tick = null; return; }
        var ms = (base.elapsed || 0) + (Date.now() - base.at);
        el.textContent = (ms / 1000).toFixed(1) + 's';
      }, 100);
    }
    function join() {
      if (!tok()) { location.hash = '#/login'; return; }
      api('/duel/' + id + '/join', { method: 'POST', body: {} }).then(function () { load(); }).catch(function (e) { toast(e.message); });
    }
    function submit(answer) {
      var err = $('#pjderr', document);
      var b = $('#pjsubmit', document); if (b) { b.disabled = true; b.textContent = '...'; }
      api('/duel/' + id + '/submit', { method: 'POST', body: { answer: answer } }).then(function (j) {
        if (j.correct) { render({ duel: j.duel }); return; }
        if (err) err.textContent = 'Not it. Try again, the clock is running.';
        if (b) { b.disabled = false; b.textContent = 'Submit'; }
        load();
      }).catch(function (e) {
        if (err) err.textContent = e.message;
        if (b) { b.disabled = false; b.textContent = 'Submit'; }
      });
    }
    load();
  }

  /* ================= router + public API ================= */
  function isPjRoute(hash) {
    var p = (hash || location.hash).slice(1).split('?')[0].split('/').filter(Boolean);
    return p[0] === 'projects' || p[0] === 'project' || p[0] === 'p-share' || p[0] === 'duel';
  }
  function route() {
    var p = (location.hash.slice(1) || '/').split('?')[0].split('/').filter(Boolean);
    if (p[0] === 'projects') { projectsIndex(localStorage.zorpLang); return true; }
    if (p[0] === 'project' && p[1]) { projectPage(p[1], +p[2] || 1); return true; }
    if (p[0] === 'p-share' && p[1]) { sharePage(p[1]); return true; }
    if (p[0] === 'duel') { p[1] ? duelPage(p[1]) : duelLobby(); return true; }
    cleanup();
    return false;
  }

  window.Projects = window.Projects || {};
  window.Projects.forBlock = function (blockId, lang) {
    var tier = tierOfBlock(blockId), p = tier && forTier(tier);
    if (!p) return '';
    lang = currentLang(lang);
    var built = PjState.has(lang, p.id);
    return '<a class="pj-card pj-buildcard" href="#/project/' + lang + '/' + tier + '" style="display:block;text-decoration:none;color:inherit' + (built ? ';border-color:rgba(109,255,163,.45)' : '') + '">' +
      '<div class="pj-row" style="justify-content:space-between"><b>Build something real: ' + esc(p.title) + '</b>' +
      '<span class="pj-chip">' + (built ? 'Built' : 'Tier ' + tier) + '</span></div>' +
      '<p class="pj-dim pj-sm" style="margin:6px 0 0">' + esc(p.blurb) + '</p></a>';
  };
  window.Projects.open = function (lang, tier) { location.hash = '#/project/' + currentLang(lang) + '/' + (tier || 1); };
  window.Projects.index = function (lang) { location.hash = '#/projects'; if (lang) localStorage.zorpLang = lang; };
  window.Projects.page = function (host, opts) { route(); };
  window.Duel = { open: function (id) { location.hash = '#/duel' + (id ? '/' + id : ''); } };

  if (window.ZORP_PJ_AUTOROUTE !== false) {
    window.addEventListener('hashchange', function () {
      if (route()) return;
      // app.js renders its own routes; only guard against it painting over ours.
      setTimeout(function () { if (isPjRoute() && !document.querySelector('[data-pj="root"]')) route(); }, 30);
    });
    if (document.readyState !== 'loading') route();
    else document.addEventListener('DOMContentLoaded', function () { route(); });
  }

  window.Share = Share;
  window.Projects._data = { PROJECTS: PROJECTS, byId: byId, forTier: forTier, tierOfBlock: tierOfBlock, PjState: PjState, Frame: Frame, RUNTIME: RUNTIME, drawCard: drawCard, route: route };
})();
