/* Zorp guide (piece E): the little bot beside the say line, plus review scheduling and streaks.
   No dependencies, no emoji font: the bot is inline SVG, the streak/token icons are SVG too.
   Load before app.js. Exposes window.Guide, window.Review, window.Streak.

   API (see docs/BEATS.md):
     Guide.say(host, text, mood)        mood: 'idle' | 'happy' | 'oops'
     Review.record(blockId, concept, ok, opts)   opts: {lang, now}
     Review.due(now) -> [{blockId, concept, level, due, ok, miss, retry}]
     Streak.state(now) / Streak.touch(now)
   Extras for wiring: Guide.create(host), Review.panel(host, opts), Streak.chip(host), Review.sync()
*/
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) { root.Guide = api.Guide; root.Review = api.Review; root.Streak = api.Streak; }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var DAY = 86400000;
  var INTERVALS = [1, 3, 7];      // days between reviews, per level: 1d, 3d, 7d
  var MAX_LEVEL = 3;              // level 3 = mastered, keeps coming back every 7d
  var MAX_TOKENS = 2;             // freeze tokens you can hold
  var EARN_EVERY = 7;             // one token per 7 days of streak
  var RKEY = 'zorp.review.v1';
  var SKEY = 'zorp.streak.v1';

  /* ---------- storage: localStorage in the browser, memory in tests ---------- */
  var mem = {};
  function read(key) {
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        var raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      }
    } catch (e) {}
    return mem[key] ? JSON.parse(mem[key]) : null;
  }
  function write(key, val) {
    var raw = JSON.stringify(val);
    mem[key] = raw;
    try {
      if (typeof localStorage !== 'undefined' && localStorage) localStorage.setItem(key, raw);
    } catch (e) {}
    return val;
  }
  function wipe(key) { delete mem[key]; try { if (typeof localStorage !== 'undefined' && localStorage) localStorage.removeItem(key); } catch (e) {} }

  /* ---------- shared scheduling math (mirrored in server/review.js) ---------- */
  function intervalFor(level) {
    if (!level || level < 1) return INTERVALS[0];
    return INTERVALS[Math.min(level, MAX_LEVEL) - 1];
  }
  function levelLabel(level) {
    if (!level || level < 1) return 'new';
    return level >= MAX_LEVEL ? 'mastered' : INTERVALS[level - 1] + 'd';
  }
  function nextItem(prev, ok, now) {
    var p = prev || { blockId: '', concept: '', level: 0, ok: 0, miss: 0, due: now, last: 0 };
    var level = ok ? Math.min(MAX_LEVEL, (p.level || 0) + 1) : Math.max(0, (p.level || 0) - 1);
    var days = ok ? intervalFor(level) : INTERVALS[0];
    return {
      blockId: p.blockId,
      concept: p.concept,
      level: level,
      due: now + days * DAY,
      ok: (p.ok || 0) + (ok ? 1 : 0),
      miss: (p.miss || 0) + (ok ? 0 : 1),
      last: now,
      lang: p.lang || '',
      retry: !ok
    };
  }

  /* ---------- Review ---------- */
  var Review = {
    KEY: RKEY,
    INTERVALS: INTERVALS,
    MAX_LEVEL: MAX_LEVEL,
    levelLabel: levelLabel,
    intervalFor: intervalFor,
    nextItem: nextItem,

    all: function () {
      var d = read(RKEY);
      var items = (d && d.items && typeof d.items === 'object') ? d.items : {};
      return Object.keys(items).map(function (k) { return items[k]; }).filter(function (it) {
        return it && typeof it.blockId === 'string' && isFinite(it.due);
      });
    },

    get: function (blockId) {
      var d = read(RKEY);
      return (d && d.items && d.items[blockId]) || null;
    },

    record: function (blockId, concept, ok, opts) {
      opts = opts || {};
      var now = typeof opts.now === 'number' ? opts.now : Date.now();
      if (typeof blockId !== 'string' || !blockId) return null;
      var d = read(RKEY) || { v: 1, items: {} };
      d.items = d.items || {};
      var prev = d.items[blockId] || { blockId: blockId, concept: concept || blockId, level: 0, ok: 0, miss: 0, due: now, last: 0 };
      var item = nextItem(prev, !!ok, now);
      item.blockId = blockId;
      item.concept = concept || prev.concept || blockId;
      item.lang = opts.lang || prev.lang || '';
      d.items[blockId] = item;
      write(RKEY, d);
      if (!opts.local) postReview({ blockId: blockId, concept: item.concept, ok: !!ok, at: now });
      return item;
    },

    due: function (now) {
      var t = typeof now === 'number' ? now : Date.now();
      return Review.all().filter(function (it) { return it.due <= t; })
        .sort(function (a, b) { return (a.due - b.due) || ((b.miss || 0) - (a.miss || 0)); })
        .map(function (it) {
          return {
            blockId: it.blockId, concept: it.concept, level: it.level,
            due: it.due, ok: it.ok || 0, miss: it.miss || 0,
            retry: !!it.retry, lang: it.lang || '',
            overdue: Math.max(0, Math.floor((t - it.due) / DAY)),
            label: levelLabel(it.level)
          };
        });
    },

    stats: function (now) {
      var t = typeof now === 'number' ? now : Date.now();
      var all = Review.all();
      var mastered = all.filter(function (i) { return i.level >= MAX_LEVEL; }).length;
      var due = all.filter(function (i) { return i.due <= t; }).length;
      var seen = all.reduce(function (s, i) { return s + (i.ok || 0) + (i.miss || 0); }, 0);
      var right = all.reduce(function (s, i) { return s + (i.ok || 0); }, 0);
      return {
        tracked: all.length, due: due, mastered: mastered,
        accuracy: seen ? Math.round(right / seen * 100) : null,
        next: all.filter(function (i) { return i.due > t; }).sort(function (a, b) { return a.due - b.due; })[0] || null
      };
    },

    // Pull the server copy (signed in only) and keep whichever record was touched last.
    sync: function () {
      var tok = token();
      if (!tok) return Promise.resolve(null);
      return apiFetch('/api/review').then(function (r) {
        if (!r || !r.items) return null;
        var d = read(RKEY) || { v: 1, items: {} };
        d.items = d.items || {};
        Object.keys(r.items).forEach(function (k) {
          var mine = d.items[k], theirs = r.items[k];
          if (!theirs) return;
          if (!mine || (theirs.last || 0) > (mine.last || 0)) d.items[k] = theirs;
        });
        write(RKEY, d);
        return r;
      }).catch(function () { return null; });
    },

    clear: function () { wipe(RKEY); }
  };

  function token() {
    try { return (typeof localStorage !== 'undefined' && localStorage && localStorage.zorpToken) || null; } catch (e) { return null; }
  }
  function base() {
    var b = (typeof window !== 'undefined' && window.ZORP_API) || '';
    return String(b).replace(/\/$/, '') + '/api';
  }
  function apiFetch(path, opts) {
    if (typeof fetch !== 'function') return Promise.resolve(null);
    var tok = token();
    if (!tok) return Promise.resolve(null);
    return fetch(base() + path, Object.assign({
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }
    }, opts || {})).then(function (r) { return r.ok ? r.json() : null; });
  }
  function postReview(payload) {
    if (!token()) return;
    apiFetch('/api/review', { method: 'POST', body: JSON.stringify(payload) }).catch(function () {});
  }

  /* ---------- Streak: daily touch, freeze tokens ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function isKey(k) { return typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k); }
  function dayNum(k) { var p = k.split('-'); return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY); }
  function dayDiff(a, b) { return dayNum(b) - dayNum(a); }

  function loadStreak() {
    var s = read(SKEY) || {};
    var out = {
      days: Math.max(0, Math.floor(+s.days || 0)),
      best: Math.max(0, Math.floor(+s.best || 0)),
      last: isKey(s.last) ? s.last : null,
      tokens: Math.max(0, Math.min(MAX_TOKENS, Math.floor(+s.tokens || 0))),
      frozen: Array.isArray(s.frozen) ? s.frozen.filter(isKey).slice(-30) : []
    };
    out.best = Math.max(out.best, out.days);
    return out;
  }

  var Streak = {
    KEY: SKEY,
    MAX_TOKENS: MAX_TOKENS,
    EARN_EVERY: EARN_EVERY,

    state: function (now) {
      var t = typeof now === 'number' ? now : Date.now();
      var today = dayKey(t), s = loadStreak();
      var todayDone = s.last === today;
      var days = s.days;
      if (s.last && !todayDone) {
        var gap = dayDiff(s.last, today);
        if (gap > 1 && s.tokens < gap - 1) days = 0;
        else if (gap < 0) days = s.days;
      }
      return {
        days: days,
        best: Math.max(s.best, days),
        tokens: s.tokens,
        maxTokens: MAX_TOKENS,
        todayDone: todayDone,
        last: s.last,
        frozen: s.frozen.slice(),
        atRisk: !todayDone && days > 0,
        toNextToken: Math.max(0, (Math.floor(days / EARN_EVERY) + 1) * EARN_EVERY - days),
        nextTokenAt: (Math.floor(days / EARN_EVERY) + 1) * EARN_EVERY
      };
    },

    touch: function (now) {
      var t = typeof now === 'number' ? now : Date.now();
      var today = dayKey(t), s = loadStreak();
      if (s.last === today) return Streak.state(t);
      var gap = s.last ? dayDiff(s.last, today) : null;
      if (gap !== null && gap < 1) return Streak.state(t); // clock went backwards, ignore
      var days, earned = 0;
      if (gap === null || gap === 1) {
        days = s.days + 1;
      } else {
        var need = gap - 1; // missed days in between
        if (s.tokens >= need) {
          s.tokens -= need;
          for (var i = need; i >= 1; i--) s.frozen.push(dayKey(t - i * DAY));
          days = s.days + 1;
        } else {
          days = 1;
        }
      }
      if (days > 0 && days % EARN_EVERY === 0 && s.tokens < MAX_TOKENS) { s.tokens += 1; earned = 1; }
      s.days = days;
      s.best = Math.max(s.best, days);
      s.last = today;
      s.frozen = s.frozen.slice(-30);
      write(SKEY, s);
      if (token()) apiFetch('/api/review', { method: 'POST', body: JSON.stringify({ touch: true, at: t }) }).catch(function () {});
      var st = Streak.state(t);
      st.earned = earned;
      return st;
    },

    clear: function () { wipe(SKEY); }
  };

  /* ---------- the bot ---------- */
  var MOODS = ['idle', 'happy', 'oops'];
  var SVG = '' +
    '<svg class="gd-bot" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
      '<g class="gd-hop"><g class="gd-bob">' +
        '<path class="gd-antenna-line" d="M24 11.9V8.6"/>' +
        '<circle class="gd-antenna" cx="24" cy="6.2" r="2.4"/>' +
        '<rect class="gd-shell" x="7" y="11.6" width="34" height="28" rx="10"/>' +
        '<rect class="gd-gloss" x="11.4" y="13.5" width="25.2" height="5.2" rx="2.6"/>' +
        '<rect class="gd-screen" x="11.6" y="17.6" width="24.8" height="15.6" rx="5.6"/>' +
        '<g class="gd-eyes gd-eyes-open"><rect class="gd-eye" x="16.8" y="21.8" width="4" height="6.4" rx="2"/><rect class="gd-eye" x="27.2" y="21.8" width="4" height="6.4" rx="2"/></g>' +
        '<g class="gd-eyes gd-eyes-happy"><path class="gd-eye-a" d="M16.6 25.4q2.5-3.6 5 0"/><path class="gd-eye-a" d="M26.4 25.4q2.5-3.6 5 0"/></g>' +
        '<g class="gd-eyes gd-eyes-oops"><path class="gd-eye-a" d="M16.9 24.3h4.4"/><path class="gd-eye-a" d="M26.7 24.3h4.4"/></g>' +
        '<path class="gd-mouth gd-m-idle" d="M21.2 29.7h5.6"/>' +
        '<path class="gd-mouth gd-m-happy" d="M20.5 28.3q3.5 4.2 7 0"/>' +
        '<circle class="gd-mouth gd-m-oops" cx="24" cy="29.8" r="2.1"/>' +
        '<rect class="gd-arm" x="3.6" y="20.8" width="4" height="10" rx="2"/>' +
        '<rect class="gd-arm" x="40.4" y="20.8" width="4" height="10" rx="2"/>' +
        '<rect class="gd-foot" x="14.4" y="40" width="6.6" height="3.2" rx="1.6"/>' +
        '<rect class="gd-foot" x="27" y="40" width="6.6" height="3.2" rx="1.6"/>' +
      '</g></g>' +
    '</svg>';

  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }
  function hostEl(host) {
    if (!host) return null;
    if (typeof host === 'string') return document.querySelector(host);
    return host.nodeType === 1 ? host : null;
  }

  var Guide = {
    moods: MOODS.slice(),
    svg: function () { return SVG; },

    // Guide.say(host, text, mood) -> { el, say, mood, destroy }
    say: function (host, text, mood) {
      var g = Guide.create(host);
      if (!g) return null;
      g.say(text, mood);
      return g;
    },

    // Reuses a guide already sitting in host, so calling say() twice never stacks two bots.
    create: function (host, opts) {
      if (typeof document === 'undefined') return null;
      var h = hostEl(host);
      if (!h) return null;
      opts = opts || {};
      var box = h.querySelector('[data-gd="1"]');
      if (!box) {
        box = el('div', 'gd-say');
        box.setAttribute('data-gd', '1');
        var ava = el('div', 'gd-ava');
        ava.innerHTML = SVG;
        var line = el('div', 'gd-line');
        var p = el('p', 'gd-text');
        p.setAttribute('role', 'status');
        p.setAttribute('aria-live', 'polite');
        line.appendChild(p);
        box.appendChild(ava);
        box.appendChild(line);
        h.appendChild(box);
        if (opts.side === 'end') box.classList.add('gd-end');
      }
      var textEl = box.querySelector('.gd-text');
      var cur = { mood: null };
      function setMood(m) {
        var mood = MOODS.indexOf(m) >= 0 ? m : 'idle';
        if (mood === cur.mood) return;
        // the class is what switches the tint, the eyes and the mouth, so it is set on first render too
        MOODS.forEach(function (x) { box.classList.remove('gd-mood-' + x); });
        box.classList.add('gd-mood-' + mood);
        cur.mood = mood;
      }
      setMood(opts.mood || 'idle');

      return {
        el: box,
        say: function (t, m) {
          var s = t == null ? '' : String(t);
          if (textEl.textContent !== s) {
            textEl.textContent = s;
            box.classList.remove('gd-pop');
            void box.offsetWidth; // restart the swap animation
            box.classList.add('gd-pop');
          }
          setMood(m || cur.mood);
          return this;
        },
        mood: function (m) { setMood(m); return this; },
        destroy: function () { if (box.parentNode) box.parentNode.removeChild(box); }
      };
    }
  };

  /* ---------- small widgets the app can drop in (optional) ---------- */
  var ICON_FREEZE = '<svg class="gd-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M3 4.7l10 6.6M13 4.7l-10 6.6"/></svg>';
  var ICON_SPARK = '<svg class="gd-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2l1.7 4.3L14 8l-4.3 1.7L8 14 6.3 9.7 2 8l4.3-1.7z"/></svg>';

  // Review.panel(host, {onPick, limit, now}) -> lists what is due, calls onPick(item)
  Review.panel = function (host, opts) {
    if (typeof document === 'undefined') return null;
    var h = hostEl(host);
    if (!h) return null;
    opts = opts || {};
    var now = typeof opts.now === 'number' ? opts.now : Date.now();
    var list = Review.due(now);
    var stats = Review.stats(now);
    var box = h.querySelector('[data-gd-panel="1"]');
    if (!box) { box = el('div', 'gd-panel'); box.setAttribute('data-gd-panel', '1'); h.appendChild(box); }
    box.innerHTML = '';
    var head = el('div', 'gd-panel-h');
    head.innerHTML = '<b>' + (list.length ? list.length + ' due' : 'Nothing due') + '</b>' +
      '<span class="gd-panel-sub">' + stats.tracked + ' tracked' + (stats.mastered ? ' &middot; ' + stats.mastered + ' mastered' : '') + '</span>';
    box.appendChild(head);
    if (!list.length) {
      var p = el('p', 'gd-empty');
      p.textContent = stats.next ? 'Next review ' + when(stats.next.due - now) + '.' : 'Finish a beat to start your review loop.';
      box.appendChild(p);
      return box;
    }
    var ul = el('ul', 'gd-due');
    list.slice(0, opts.limit || 6).forEach(function (it) {
      var li = el('li', 'gd-due-i');
      li.innerHTML = '<span class="gd-due-c">' + esc(it.concept) + '</span>' +
        '<span class="gd-due-m">' + esc(it.label) + (it.overdue ? ' &middot; ' + it.overdue + 'd late' : '') + '</span>';
      if (typeof opts.onPick === 'function') {
        li.classList.add('gd-click');
        li.addEventListener('click', function () { opts.onPick(it); });
      }
      ul.appendChild(li);
    });
    box.appendChild(ul);
    return box;
  };

  // Streak.chip(host) -> streak days, tokens held, progress to the next token
  Streak.chip = function (host, now) {
    if (typeof document === 'undefined') return null;
    var h = hostEl(host);
    if (!h) return null;
    var st = Streak.state(now);
    var box = h.querySelector('[data-gd-chip="1"]');
    if (!box) { box = el('div', 'gd-chip'); box.setAttribute('data-gd-chip', '1'); h.appendChild(box); }
    var pct = Math.round(((st.days % EARN_EVERY) / EARN_EVERY) * 100);
    if (st.days && st.days % EARN_EVERY === 0) pct = 100;
    box.className = 'gd-chip' + (st.days ? '' : ' gd-chip-cold') + (st.todayDone ? ' gd-chip-done' : '');
    box.innerHTML = ICON_SPARK +
      '<b class="gd-chip-n">' + st.days + '</b>' +
      '<span class="gd-chip-l">day' + (st.days === 1 ? '' : 's') + '</span>' +
      '<span class="gd-chip-bar"><i style="width:' + pct + '%"></i></span>' +
      '<span class="gd-chip-t" title="Freeze tokens: a missed day costs one, you earn one every 7 days">' + ICON_FREEZE + '<b>' + st.tokens + '</b></span>';
    box.title = st.todayDone ? 'Streak kept today' : (st.atRisk ? 'Touch a beat today to keep ' + st.days + ' days' : 'Start a streak today');
    return box;
  };

  function when(ms) {
    var d = Math.max(0, ms), h = Math.floor(d / 3600000), m = Math.round((d % 3600000) / 60000);
    if (d < 60000) return 'in a moment';
    if (h < 1) return 'in ' + m + ' min';
    if (h < 24) return 'in ' + h + 'h';
    return 'in ' + Math.round(d / DAY) + 'd';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  return { Guide: Guide, Review: Review, Streak: Streak, INTERVALS: INTERVALS, MAX_LEVEL: MAX_LEVEL, MAX_TOKENS: MAX_TOKENS, EARN_EVERY: EARN_EVERY };
});
