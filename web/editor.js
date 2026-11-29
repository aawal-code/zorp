/* ============================================================
   Zorp editor (piece A) — layered code editor
   Editor.mount(host, {lang, code, onChange}) -> ed
     ed.getCode() ed.setCode(c) ed.focus() ed.setMarks(marks) ed.clearMarks()
     ed.setOutputs([{line, text}]) ed.setLang(l) ed.flashLine(n)
     ed.onRun(detail)  // Ctrl/Cmd+Enter, also fires an 'ed-run' CustomEvent
     ed.onFix(mark)    // override the default "Fix it for me" behaviour
   mark: {line, kind:'err'|'warn'|'hint'|'ok'|'info'|'cur', msg, fix:{line, text}}
   Editor.errorLine(lang, errorString) -> 1-based line or null
   ============================================================ */
(function (root) {
  'use strict';

  var KW = {
    js: 'let const var function return if else for while of in new true false null undefined break continue switch case class typeof this try catch throw async await import export default',
    py: 'def return if elif else for while in not and or True False None break continue import from class lambda pass is range with as'
  };

  function esc(s) {
    return String(s).replace(/[&<>]/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;';
    });
  }
  function clamp(n, a, b) { return n < a ? a : n > b ? b : n; }

  /* syntax highlight (same token classes as app.js: k s n c b) */
  function hl(src, lang) {
    var kw = KW[lang] || KW.js;
    var re = lang === 'py'
      ? /(#.*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(_{2,})/g
      : /(\/\/.*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(_{2,})/g;
    var o = '', last = 0, m;
    while ((m = re.exec(src))) {
      o += esc(src.slice(last, m.index));
      last = re.lastIndex;
      var t = esc(m[0]);
      o += m[1] ? '<i class="c">' + t + '</i>'
        : m[2] ? '<i class="s">' + t + '</i>'
        : m[3] ? '<i class="n">' + t + '</i>'
        : m[5] ? '<i class="b">' + t + '</i>'
        : kw.indexOf(m[4]) > -1 ? '<i class="k">' + t + '</i>' : t;
    }
    return o + esc(src.slice(last));
  }

  var IC = {
    err: '<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="4" fill="currentColor"/></svg>',
    info: '<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="3.1" fill="currentColor" opacity=".8"/></svg>',
    ok: '<svg viewBox="0 0 14 14"><path d="M2.6 7.5l3 3 5.8-6.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    warn: '<svg viewBox="0 0 14 14"><path d="M7 1.4l6.1 11H.9z" fill="currentColor"/><path d="M7 5.3v3.2" stroke="#0b0e12" stroke-width="1.5" stroke-linecap="round"/><circle cx="7" cy="10.7" r=".85" fill="#0b0e12"/></svg>',
    hint: '<svg viewBox="0 0 14 14"><path d="M7 1.2a4.2 4.2 0 00-2.5 7.6c.4.3.6.7.6 1.2h3.8c0-.5.2-.9.6-1.2A4.2 4.2 0 007 1.2z" fill="currentColor"/><path d="M5.5 11.1h3M6.1 12.6h1.8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    cur: '<i></i>',
    wand: '<svg viewBox="0 0 14 14"><path d="M2 12l7-7M10.4 1.4l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6L8.2 3.6l1.6-.6z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 14 14"><path d="M2.6 7.5l3 3 5.8-6.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  var uid = 0;

  function mount(host, opts) {
    opts = opts || {};
    if (!host) throw new Error('Editor.mount: host element required');

    var ed = {
      lang: opts.lang === 'py' ? 'py' : 'js',
      onFix: typeof opts.onFix === 'function' ? opts.onFix : null,
      onRun: typeof opts.onRun === 'function' ? opts.onRun : null,
      onChange: typeof opts.onChange === 'function' ? opts.onChange : null,
      minLines: opts.minLines || 6,
      maxLines: opts.maxLines || 18
    };

    var wrap = document.createElement('div');
    wrap.className = 'ed';
    wrap.setAttribute('data-lang', ed.lang);
    wrap.id = 'ed-' + (++uid);
    wrap.innerHTML =
      '<div class="ed-main">' +
        '<div class="ed-gutter" aria-hidden="true"><div class="ed-guts"></div></div>' +
        '<div class="ed-code">' +
          '<pre class="ed-hl" aria-hidden="true"><code></code></pre>' +
          '<div class="ed-layer" aria-hidden="true"></div>' +
          '<textarea class="ed-input" spellcheck="false" autocapitalize="off" autocomplete="off" ' +
            'autocorrect="off" wrap="off" enterkeyhint="enter" aria-label="' +
            esc(opts.label || 'code editor') + '"></textarea>' +
        '</div>' +
      '</div>' +
      '<div class="ed-coach" hidden></div>' +
      '<div class="ed-sr" role="status" aria-live="polite"></div>';

    host.innerHTML = '';
    host.appendChild(wrap);

    var gutter = wrap.querySelector('.ed-gutter');
    var guts = wrap.querySelector('.ed-guts');
    var codeEl = wrap.querySelector('.ed-code');
    var pre = wrap.querySelector('.ed-hl');
    var preCode = pre.querySelector('code');
    var layer = wrap.querySelector('.ed-layer');
    var ta = wrap.querySelector('.ed-input');
    var sr = wrap.querySelector('.ed-sr');
    var coach = wrap.querySelector('.ed-coach');

    var meas = document.createElement('span');
    meas.setAttribute('aria-hidden', 'true');
    meas.style.cssText = 'position:absolute;left:0;top:-9999px;visibility:hidden;white-space:pre;font:inherit;letter-spacing:normal';
    meas.textContent = 'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM';
    codeEl.appendChild(meas);

    var marks = [], outs = [];
    var chW = 7, lh = 22, padX = 14, padY = 12, lineCount = 0, raf = 0;
    var frozen = false, flashOn = null;
    var gW = {}, oW = {}, chipW = 0;   /* measured once per text, so a repaint never forces layout */

    ta.value = String(opts.code == null ? '' : opts.code).replace(/\r\n?/g, '\n');

    /* ---------- metrics ---------- */
    function measure() {
      var w = meas.getBoundingClientRect().width / 40;
      if (w > 1) chW = w;
    }
    function metrics() {
      var cs = getComputedStyle(pre);
      lh = parseFloat(cs.lineHeight) || 22;
      padX = parseFloat(cs.paddingLeft) || 14;
      padY = parseFloat(cs.paddingTop) || 12;
      measure();
      gW = {}; oW = {}; chipW = 0;
    }
    function topOf(line) { return padY + (line - 1) * lh; }
    function width() { return codeEl.clientWidth || 320; }

    /* ---------- gutter ---------- */
    function buildGutter(n) {
      var h = '';
      for (var i = 1; i <= n; i++) {
        h += '<div class="ed-gr" data-l="' + i + '"><span class="ed-mk"></span><span class="ed-num">' + i + '</span></div>';
      }
      guts.innerHTML = h;
      lineCount = n;
    }
    function paintGutter() {
      var rows = guts.children;
      for (var i = 0; i < rows.length; i++) {
        rows[i].removeAttribute('data-k');
        var mk = rows[i].firstChild;
        mk.className = 'ed-mk';
        mk.innerHTML = '';
        mk.removeAttribute('title');
      }
      var byLine = {};
      marks.forEach(function (m) {
        var ln = Math.round(m.line);
        if (!ln || ln < 1 || ln > rows.length) return;
        var prev = byLine[ln];
        var rank = { err: 5, warn: 4, hint: 3, ok: 2, info: 1, cur: 0 };
        if (prev && (rank[prev.kind] || 0) >= (rank[m.kind] || 0)) return;
        byLine[ln] = m;
      });
      Object.keys(byLine).forEach(function (ln) {
        var m = byLine[ln], row = rows[ln - 1];
        var mk = row.firstChild;
        row.setAttribute('data-k', m.kind);
        mk.className = 'ed-mk on ed-mk-' + m.kind;
        mk.innerHTML = IC[m.kind] || IC.info;
        if (m.msg) mk.setAttribute('title', m.msg);
      });
    }

    /* ---------- sizing ---------- */
    function size() {
      var n = ta.value.split('\n').length;
      var lines = clamp(n, ed.minLines, ed.maxLines);
      codeEl.style.height = (padY * 2 + lines * lh) + 'px';
    }

    /* ---------- render ---------- */
    function render() {
      var v = ta.value;
      preCode.innerHTML = hl(v, ed.lang) + '\n';
      var n = v.split('\n').length;
      if (n !== lineCount) buildGutter(n);
      size();
      paint();
      sync();
    }
    function queue() {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; render(); });
    }

    /* ---------- scroll sync ---------- */
    function sync() {
      var x = -ta.scrollLeft, y = -ta.scrollTop;
      pre.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      layer.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      guts.style.transform = 'translateY(' + y + 'px)';
      codeEl.classList.toggle('ed-scrollx', ta.scrollWidth > ta.clientWidth + 1);
    }

    /* ---------- marks layer ---------- */
    function squiggleRange(line, mark) {
      var a = 0, b = line.replace(/\s+$/, '').length;
      if (mark.fix && typeof mark.fix.text === 'string') {
        var next = mark.fix.text, i = 0;
        var max = Math.min(line.length, next.length);
        while (i < max && line.charAt(i) === next.charAt(i)) i++;
        var j = 0;
        while (j < max - i && line.charAt(line.length - 1 - j) === next.charAt(next.length - 1 - j)) j++;
        a = i;
        b = Math.max(a + 1, line.length - j);
        if (b <= a) { a = 0; b = line.length; }
      }
      if (typeof mark.col === 'number') { a = Math.max(0, mark.col); b = a + (mark.len || 1); }
      return { a: a, b: Math.max(a + 1, b) };
    }

    function add(cls, top, left, w, h) {
      var d = document.createElement('div');
      d.className = cls;
      d.style.top = top + 'px';
      if (left != null) d.style.left = left + 'px';
      if (w != null) d.style.width = w + 'px';
      if (h != null) d.style.height = h + 'px';
      layer.appendChild(d);
      return d;
    }

    function makeChip(m) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'ed-chip';
      chip.innerHTML = IC.wand + '<span>Fix it for me</span>';
      chip.setAttribute('aria-label', 'Fix this line for me');
      chip.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        fixClick(m, chip);
      });
      return chip;
    }

    function focusLine(ln) {
      var lines = ta.value.split('\n'), pos = 0;
      for (var i = 0; i < ln - 1 && i < lines.length; i++) pos += lines[i].length + 1;
      ta.focus();
      try { ta.setSelectionRange(pos, pos); } catch (e) {}
    }

    /* Paint outputs, then marks. A ghost that does not fit on its line
       moves to the coach strip under the code so nothing ever overlaps. */
    function paint() {
      layer.innerHTML = '';
      coach.innerHTML = '';
      coach.hidden = true;
      var lines = ta.value.split('\n');
      var n = lines.length;
      var W = width();
      var ann = '';
      var rows = [];
      var outLeft = {};

      var flashing = flashOn && Date.now() < flashOn.until ? flashOn.line : 0;
      outs.forEach(function (o) {
        if (!o || !o.line) return;
        var ln = clamp(Math.round(o.line), 1, n);
        if (ln === flashing) return;
        var d = document.createElement('div');
        d.className = 'ed-out';
        d.innerHTML = '<span class="ed-out-a">\u25b8</span>' + esc(o.text);
        layer.appendChild(d);
        var w = oW[o.text] != null ? oW[o.text] : (oW[o.text] = d.offsetWidth);
        var left = Math.max(padX, W - w - padX);
        d.style.top = (topOf(ln) + lh - 7) + 'px';
        d.style.left = left + 'px';
        outLeft[ln] = left;
      });

      marks.forEach(function (m) {
        if (!m) return;
        var ln = clamp(Math.round(m.line) || 1, 1, n);
        var line = lines[ln - 1] || '';
        var top = topOf(ln);
        var kind = m.kind || 'info';

        if (kind === 'cur') { add('ed-cur', top); return; }
        if (kind === 'err' || kind === 'warn') {
          var r = squiggleRange(line, m);
          add('ed-squig ' + kind, top + lh - 4, padX + r.a * chW, Math.max(7, (r.b - r.a) * chW));
        }
        if (kind === 'err' && m.msg && !ann) ann = m.msg;

        var limit = (outLeft[ln] != null ? outLeft[ln] : W) - 8;
        var endX = padX + line.replace(/\s+$/, '').length * chW;
        var ghost = null, ghostRight = null, overflow = false;

        if (m.msg) {
          ghost = document.createElement('div');
          ghost.className = 'ed-ghost ' + kind;
          ghost.innerHTML = '<span class="ed-pre">' + (ed.lang === 'py' ? '#' : '//') + '</span>' + esc(m.msg);
          ghost.style.top = top + 'px';
          ghost.style.left = (endX + 14) + 'px';
          layer.appendChild(ghost);
          var gk = kind + '|' + m.msg;
          var gw = gW[gk] != null ? gW[gk] : (gW[gk] = ghost.offsetWidth);
          if (endX + 14 + gw > limit) { ghost.remove(); ghost = null; overflow = true; }
          else ghostRight = endX + 14 + gw;
        }

        if (m.fix && !frozen) {
          if (overflow) {
            rows.push({ line: ln, kind: kind, msg: m.msg || '', fix: m.fix, mark: m });
            return;
          }
          var chip = makeChip(m);
          var cl = (ghostRight != null ? ghostRight + 8 : endX + 12);
          chip.style.left = cl + 'px';
          chip.style.top = (top + (lh - 21) / 2) + 'px';
          layer.appendChild(chip);
          if (!chipW) chipW = chip.offsetWidth;
          if (cl + chipW > W - 4) {
            chip.remove();
            if (ghost) { ghost.remove(); ghost = null; }
            rows.push({ line: ln, kind: kind, msg: m.msg || '', fix: m.fix, mark: m });
          }
        } else if (overflow) {
          rows.push({ line: ln, kind: kind, msg: m.msg || '', fix: null, mark: m });
        }
      });

      if (flashOn && Date.now() < flashOn.until) {
        var ftop = topOf(clamp(flashOn.line, 1, n));
        add('ed-flash', ftop);
        var tag = document.createElement('div');
        tag.className = 'ed-fixed';
        tag.innerHTML = IC.check + 'fixed';
        layer.appendChild(tag);
        tag.style.top = (ftop + 1) + 'px';
        tag.style.left = Math.max(padX, W - tag.offsetWidth - padX) + 'px';
      }

      if (rows.length) {
        coach.hidden = false;
        rows.forEach(function (r) {
          var row = document.createElement('div');
          row.className = 'ed-coach-row ' + r.kind;
          row.setAttribute('data-line', r.line);
          var lbl = document.createElement('span');
          lbl.className = 'ed-coach-l';
          lbl.textContent = 'line ' + r.line;
          row.appendChild(lbl);
          if (r.msg) {
            var txt = document.createElement('span');
            txt.className = 'ed-coach-m';
            txt.textContent = r.msg;
            row.appendChild(txt);
          }
          if (r.fix && !frozen) row.appendChild(makeChip(r.mark));
          row.addEventListener('click', function (ev) {
            if (ev.target && ev.target.closest && ev.target.closest('.ed-chip')) return;
            focusLine(r.line);
          });
          coach.appendChild(row);
        });
      }

      paintGutter();
      sr.textContent = ann;
    }

    /* ---------- "Fix it for me" ---------- */
    function flash(line, hold) {
      var n = ta.value.split('\n').length;
      var ln = clamp(Math.round(line) || 1, 1, n);
      flashOn = { line: ln, until: hold ? Infinity : Date.now() + 1200 };
      paint();
      if (!hold) {
        setTimeout(function () {
          if (flashOn && flashOn.until !== Infinity && Date.now() >= flashOn.until) {
            flashOn = null;
            paint();
          }
        }, 1230);
      }
      return null;
    }

    function defaultFix(mark) {
      var f = mark.fix;
      if (!f || typeof f.text !== 'string') return false;
      var lines = ta.value.split('\n');
      var i = (Math.round(f.line || mark.line) || 1) - 1;
      if (i < 0 || i >= lines.length) return false;
      var before = lines[i], after = String(f.text);
      if (/^\S/.test(after) && /^\s+/.test(before)) after = (/^\s*/.exec(before) || [''])[0] + after;
      if (before === after) return false;
      lines[i] = after;
      ta.value = lines.join('\n');
      var keep = marks.filter(function (m) { return m !== mark && !(m.line === mark.line && m.kind === mark.kind); });
      ed.setMarks(keep);
      render();
      flash(i + 1);
      fire();
      return true;
    }

    function fixClick(mark, chip) {
      var handler = ed.onFix || defaultFix;
      var ok = handler.call(ed, mark, ed);
      if (ok === false) return;
      chip.classList.add('done');
      chip.innerHTML = IC.check + '<span>Fixed</span>';
      setTimeout(function () { chip.classList.remove('done'); }, 1400);
    }

    /* ---------- typing helpers ---------- */
    function replaceSel(str) {
      var ok = false;
      try { ok = document.execCommand('insertText', false, str); } catch (e) { ok = false; }
      if (!ok) {
        var s = ta.selectionStart, e = ta.selectionEnd;
        ta.setRangeText(str, s, e, 'end');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }

    function indent(dir) {
      var v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
      if (s !== e && v.slice(s, e).indexOf('\n') > -1) {
        var a = v.lastIndexOf('\n', s - 1) + 1;
        var b = v.indexOf('\n', e);
        if (b < 0) b = v.length;
        var block = v.slice(a, b).split('\n').map(function (l) {
          return dir > 0 ? '    ' + l : l.replace(/^ {1,4}|^\t/, '');
        }).join('\n');
        ta.setSelectionRange(a, b);
        replaceSel(block);
        ta.setSelectionRange(a, a + block.length);
        return;
      }
      if (dir < 0) {
        var a2 = v.lastIndexOf('\n', s - 1) + 1;
        var head = v.slice(a2, s);
        var spaces = (/ +$/.exec(head) || [''])[0].length;
        var cut = Math.min(4, spaces);
        if (cut) { ta.setSelectionRange(s - cut, s); replaceSel(''); }
        return;
      }
      replaceSel('    ');
    }

    function newline() {
      var v = ta.value, s = ta.selectionStart;
      var ls = v.lastIndexOf('\n', s - 1) + 1;
      var line = v.slice(ls, s);
      var ind = (/^[ \t]*/.exec(line) || [''])[0];
      var body = line.replace(/\s+$/, '');
      var opens = ed.lang === 'py' ? /:$/.test(body) : /[{[(]$/.test(body) || /=>$/.test(body);
      var closes = /^[)\]}]/.test(v.slice(s));
      if (opens && closes && ed.lang !== 'py') {
        replaceSel('\n' + ind + '    ' + '\n' + ind);
        var p = ta.selectionStart - (ind.length + 1);
        ta.setSelectionRange(p, p);
        return;
      }
      replaceSel('\n' + ind + (opens ? '    ' : ''));
    }

    /* ---------- run ---------- */
    function run() {
      var detail = { code: ta.value, lang: ed.lang, ed: ed };
      if (ed.onRun) ed.onRun(detail);
      var ev;
      try { ev = new CustomEvent('ed-run', { detail: detail, bubbles: true }); }
      catch (e) { ev = document.createEvent('CustomEvent'); ev.initCustomEvent('ed-run', true, false, detail); }
      wrap.dispatchEvent(ev);
    }

    function fire() {
      if (ed.onChange) ed.onChange(ta.value);
    }

    /* ---------- events ---------- */
    ta.addEventListener('input', function () { size(); queue(); fire(); });
    ta.addEventListener('scroll', sync, { passive: true });

    ta.addEventListener('keydown', function (e) {
      if (e.isComposing) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        indent(e.shiftKey ? -1 : 1);
        queue();
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        run();
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        newline();
        queue();
      }
    });

    ta.addEventListener('keyup', queue);
    ta.addEventListener('click', queue);

    /* keep the editor above the on-screen keyboard */
    function keepVisible() {
      if (document.activeElement !== ta) return;
      var vh = (root.visualViewport && root.visualViewport.height) || root.innerHeight;
      var r = wrap.getBoundingClientRect();
      if (r.bottom > vh - 6) {
        try { wrap.scrollIntoView({ block: 'end', behavior: 'smooth' }); } catch (e) { wrap.scrollIntoView(false); }
      }
    }
    ta.addEventListener('focus', function () { setTimeout(keepVisible, 320); });
    if (root.visualViewport) root.visualViewport.addEventListener('resize', keepVisible);

    /* ---------- public API ---------- */
    ed.el = wrap;
    ed.textarea = ta;
    ed.getCode = function () { return ta.value; };
    ed.setCode = function (c) {
      ta.value = String(c == null ? '' : c).replace(/\r\n?/g, '\n');
      render();
      fire();
    };
    ed.focus = function () {
      ta.focus();
      try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {}
    };
    ed.setMarks = function (list) {
      marks = (list || []).filter(function (m) { return m && m.line; }).slice(0, 40);
      queue();
    };
    ed.getMarks = function () { return marks.slice(); };
    ed.clearMarks = function () { marks = []; queue(); };
    ed.setOutputs = function (list) {
      outs = (list || []).filter(function (o) { return o && o.line; }).slice(0, 24);
      queue();
    };
    ed.setLang = function (l) {
      ed.lang = l === 'py' ? 'py' : 'js';
      wrap.setAttribute('data-lang', ed.lang);
      metrics();
      render();
    };
    ed.flashLine = flash;
    ed.run = run;
    ed.setFrozen = function (v) { frozen = !!v; queue(); };
    ed.destroy = function () {
      if (ro) ro.disconnect();
      if (root.visualViewport) root.visualViewport.removeEventListener('resize', keepVisible);
      wrap.remove();
    };

    var ro = null;
    if (root.ResizeObserver) {
      ro = new ResizeObserver(function () { metrics(); queue(); });
      ro.observe(wrap);
    }

    metrics();
    render();
    return ed;
  }

  /* ---------- error parsing ---------- */
  function errorLine(lang, err) {
    if (err == null) return null;
    var s = String(err);
    if (!s) return null;
    var m;
    if (lang === 'py') {
      var all = s.match(/line\s+(\d+)/gi);
      if (all && all.length) {
        var last = /(\d+)/.exec(all[all.length - 1]);
        return last ? +last[1] : null;
      }
      m = /<string>,\s*line\s*(\d+)/i.exec(s);
      if (m) return +m[1];
    }
    m = /<anonymous>:(\d+):(\d+)/.exec(s);
    if (m) return +m[1] || null;
    m = /\bline\s+(\d+)\b/i.exec(s);
    if (m) return +m[1] || null;
    m = /\((\d+):(\d+)\)/.exec(s);
    if (m) return +m[1] || null;
    m = /:(\d+):(\d+)/.exec(s);
    if (m) return +m[1] || null;
    return null;
  }

  root.Editor = { mount: mount, errorLine: errorLine, highlight: hl, version: '1.0.0' };
})(typeof window !== 'undefined' ? window : globalThis);
