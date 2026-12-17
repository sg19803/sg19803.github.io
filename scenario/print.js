/* print.js: предпросмотр и печать сценария. Print.open(data, opts) */
(function () {
'use strict';
var CM = 96 / 2.54, LH = 16, PW = 21, PH = 29.7, TOP = 2.5;
var BODY = Math.floor((PH - TOP - 1.25) * CM / LH) * LH;
var FONT = '"Courier New","Liberation Mono",Cousine,"Nimbus Mono PS",monospace';
var SRC = (document.currentScript && document.currentScript.src) || '';
var cw = 0, S = null, cssP = null;

function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
function up(s) { return String(s == null ? '' : s).toLocaleUpperCase('ru'); }
function probe() {
  if (cw) return cw;
  var s = el('span', '', 'M'.repeat(100));
  s.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;font:12pt ' + FONT;
  document.body.appendChild(s); cw = s.getBoundingClientRect().width / 100 || 9.6; s.remove(); return cw;
}
function cap(l, r, sz) { return Math.max(4, Math.floor((PW - l - r) * CM / (probe() * (sz || 12) / 12) + 1e-6)); }
function wrap(s, n) {
  var out = [];
  String(s == null ? '' : s).split(/\r?\n/).forEach(function (p) {
    var ws = p.split(/\s+/).filter(Boolean), cur = '';
    if (!ws.length) { out.push(''); return; }
    ws.forEach(function (w) {
      while (w.length > n) { if (cur) { out.push(cur); cur = ''; } out.push(w.slice(0, n)); w = w.slice(n); }
      if (!cur) cur = w; else if (cur.length + 1 + w.length <= n) cur += ' ' + w; else { out.push(cur); cur = w; }
    });
    out.push(cur);
  });
  return out;
}
function trim(L) { while (L.length && !L[0]) L.shift(); while (L.length && !L[L.length - 1]) L.pop(); return L; }
function plural(n) {
  var a = n % 10, b = n % 100;
  return n + ' ' + (a === 1 && b !== 11 ? 'страница' : (a >= 2 && a <= 4 && (b < 10 || b >= 20)) ? 'страницы' : 'страниц');
}
function css() {
  if (cssP) return cssP;
  cssP = new Promise(function (res) {
    var ex = [].find.call(document.querySelectorAll('link[rel=stylesheet]'), function (l) { return /print\.css/.test(l.href); });
    if (ex) { res(); return; }
    var l = el('link'); l.rel = 'stylesheet'; l.dataset.pr = '1';
    l.href = SRC ? SRC.replace(/print\.js([?#].*)?$/, 'print.css') : 'print.css';
    l.onload = l.onerror = function () { res(); };
    document.head.appendChild(l); setTimeout(res, 1500);
  });
  return cssP;
}

function session(data, o) {
  var meta = { pic: 'off', cap: false, names: o.meta && o.meta.names === 'first' ? 'first' : 'all' };
  if (o.meta) { if (/^(off|margin|big)$/.test(o.meta.pic)) meta.pic = o.meta.pic; meta.cap = !!o.meta.cap; }
  var mem = meta.pic === 'big' ? 'big' : 'margin';
  var info = { author: data.author || '', source: data.source || '', contacts: data.contacts || '' };
  var vert = !!o.vertical, cache = new Map(), queue = [], active = 0, used = [], timer = 0, dead = false, busy = false;
  var prevFocus = document.activeElement, prevOv = document.body.style.overflow, sy = window.scrollY;

  /* ---------- DOM ---------- */
  var ov = el('div', 'pr-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Печать сценария'); ov.tabIndex = -1;
  var part = { title: true, text: true, board: false, plan: false }, scope = 'all', pick = '', shots = data.shots || [], total = shots.length;
  if (o.meta && o.meta.part) for (var pk in part) if (typeof o.meta.part[pk] === 'boolean') part[pk] = o.meta.part[pk];
  if (!part.title && !part.text && !part.board && !part.plan) part.text = true;
  var bar = el('div', 'pr-bar'), r1 = el('div', 'pr-r'), r2 = el('div', 'pr-r');
  function btn(t, c) { var b = el('button', c || '', t); b.type = 'button'; return b; }
  var bPic = btn('Картинки в сценарии'), grp = el('div', 'pl'), bM = btn('На полях'), bB = btn('Крупные под текстом');
  grp.append(bM, bB);
  var ck = el('label', 'pr-ck'), ckI = el('input'); ckI.type = 'checkbox'; ck.append(ckI, el('span', '', 'Подписи: крупность и линза'));
  var bTi = btn('Титульный лист'), cnt = el('span', 's'), bPr = btn('Печать', 'k'), bCl = btn('Закрыть');
  cnt.setAttribute('role', 'status');
  r1.append(bPic, grp, ck); r2.append(bTi, el('span', 'pr-sp'), cnt, bPr, bCl);
  var ti = el('div', 'pr-ti'); ti.hidden = true;
  function field(lbl, key, area) {
    var l = el('label'), i = area ? el('textarea', 'in') : el('input', 'in'); if (area) i.rows = 3; else i.type = 'text';
    i.value = info[key]; l.append(el('span', '', lbl), i); ti.append(l);
    i.addEventListener('input', function () { info[key] = i.value; setMeta(); soon(); });
  }
  field('Автор', 'author'); field('По мотивам, если есть', 'source'); field('Контакты', 'contacts', true);
  var r0 = el('div', 'pr-r'), rs = el('div', 'pr-r'), pB = {}, sB = {}, sI = el('input', 'in pr-in'), sM = el('span', 's');
  r0.append(el('b', 'pr-lb', 'Что печатать'));
  [['title', 'Титульный лист'], ['text', 'Сценарий'], ['board', 'Раскадровка с картинками'], ['plan', 'План съёмки']].forEach(function (x) {
    var b = pB[x[0]] = btn(x[1]); r0.append(b); b.onclick = function () { part[x[0]] = !part[x[0]]; changed(); };
  });
  rs.append(el('b', 'pr-lb', 'Какие кадры'));
  [['all', 'Весь сценарий'], ['step', 'Текущий шаг'], ['one', 'Текущий кадр'], ['pick', 'Выбрать']].forEach(function (x) {
    var b = sB[x[0]] = btn(x[1]); rs.append(b); b.onclick = function () { scope = x[0]; load(); changed(); if (scope === 'pick') sI.focus(); };
  });
  sI.placeholder = 'Например: 1-5, 8, 3'; sI.setAttribute('aria-label', 'Номера кадров'); sI.oninput = function () { pick = sI.value; load(); sync(); soon(); };
  rs.append(sI, sM); sM.setAttribute('role', 'status');
  function load() {
    var r = o.data ? o.data(scope, pick, meta.names) : null; if (!r) return;
    sM.textContent = r.error || ''; sM.classList.toggle('bad', !!r.error); if (r.error && scope === 'pick' && pick.trim()) return;
    data = r.data; shots = data.shots || [];
  }
  var rn = el('div', 'pr-r'), nA = btn('Всегда'), nF = btn('При первом появлении');
  rn.append(el('b', 'pr-lb', 'Имена ЗАГЛАВНЫМИ'), nA, nF);
  nA.onclick = function () { meta.names = 'all'; load(); changed(); }; nF.onclick = function () { meta.names = 'first'; load(); changed(); };
  bTi.textContent = 'Автор и контакты';
  bar.append(r0, rs, rn, r1, ti, r2);
  var doc = el('div', 'pr-doc'); doc.tabIndex = 0;
  ov.append(bar, doc);

  function setMeta() { if (o.onMeta) try { o.onMeta({ author: info.author, source: info.source, contacts: info.contacts, pic: meta.pic, cap: meta.cap, names: meta.names, part: { title: part.title, text: part.text, board: part.board, plan: part.plan } }); } catch (e) {} }
  function sync() {
    bPic.setAttribute('aria-pressed', meta.pic !== 'off');
    for (var k in pB) pB[k].setAttribute('aria-pressed', part[k]);
    for (k in sB) sB[k].setAttribute('aria-pressed', scope === k);
    sI.hidden = scope !== 'pick'; r1.hidden = rn.hidden = !part.text; nA.setAttribute('aria-pressed', meta.names === 'all'); nF.setAttribute('aria-pressed', meta.names === 'first'); if (!part.title) ti.hidden = true; bTi.hidden = !part.title;
    bPr.disabled = !part.title && !part.text && !part.board && !part.plan;
    grp.hidden = ck.hidden = meta.pic === 'off';
    bM.setAttribute('aria-pressed', meta.pic === 'margin'); bB.setAttribute('aria-pressed', meta.pic === 'big');
    ckI.checked = meta.cap;
  }
  function changed() { sync(); setMeta(); redraw(); }
  bPic.onclick = function () { meta.pic = meta.pic === 'off' ? mem : 'off'; changed(); };
  bM.onclick = function () { meta.pic = mem = 'margin'; changed(); };
  bB.onclick = function () { meta.pic = mem = 'big'; changed(); };
  ckI.onchange = function () { meta.cap = ckI.checked; changed(); };
  bTi.setAttribute('aria-expanded', 'false');
  bTi.onclick = function () { ti.hidden = !ti.hidden; bTi.setAttribute('aria-expanded', String(!ti.hidden)); };
  bCl.onclick = close;
  bPr.onclick = doPrint;
  function soon() { clearTimeout(timer); timer = setTimeout(redraw, 150); }

  /* ---------- картинки ---------- */
  function geom(mode, n) {
    var w = mode === 'm' ? (vert ? 1.7 : 2.9) : (vert ? 3.6 : 7.5), h = w * CM * (vert ? 16 / 9 : 9 / 16), cl = [];
    if (meta.cap && o.cap) { var t = o.cap(n); if (t) cl = wrap(String(t), Math.max(4, Math.floor(w * CM / (probe() * 8 / 12) + 1e-6))); }
    return { w: w, h: h, cl: cl, tot: h + (cl.length ? 3 + 12 * cl.length : 0) };
  }
  function pump() {
    while (active < 3 && queue.length) (function (n) {
      var r = cache.get(n); active++;
      Promise.resolve().then(function () { return o.img && o.img(n); }).then(function (u) { r.url = u || null; }, function () {})
        .then(function () { active--; r.done = true; fill(n); r.res(); pump(); });
    })(queue.shift());
  }
  function getImg(n) {
    var r = cache.get(n);
    if (!r) { r = { url: null, done: false }; r.p = new Promise(function (f) { r.res = f; }); cache.set(n, r); queue.push(n); pump(); }
    return r.p;
  }
  function fill(n) {
    var r = cache.get(n); if (!r || !r.url) return;
    doc.querySelectorAll('[data-n="' + n + '"] .pr-fr').forEach(function (f) {
      if (f.firstChild) return;
      var i = el('img'); i.alt = ''; i.decoding = 'async'; i.draggable = false; i.src = r.url; f.appendChild(i);
    });
  }

  /* ---------- блоки ---------- */
  function items() {
    var seq = [], b = 0, prev = null, mode = meta.pic === 'margin' ? 'm' : meta.pic === 'big' ? 'b' : '';
    var cA = cap(3.75, 2.5), cN = cap(10.5, 2.5), cP = cap(9.25, 6.25), cS = cap(7.5, 6.25);
    function pic(it, n) {
      if (!mode || n == null || n === '' || isNaN(+n)) { prev = null; return; }
      n = +n;
      if (n !== prev) { it.n = n; it.g = geom(mode, n); if (mode === 'm') it.mP = it.g.tot; else it.E = 8 + it.g.tot; }
      prev = n;
    }
    (data.scenes || []).forEach(function (sc) {
      var h = trim(wrap(up(sc.head), cA)), last = null;
      if (h.length) seq.push({ k: 'h', b: b++, hdr: [], hdrC: [], body: { c: 'h', L: h } });
      (sc.blocks || []).forEach(function (bl) {
        var it;
        if (bl.t === 'dlg') {
          var nm = up(bl.name).trim(), hd = [], nl = trim(wrap(nm, cN));
          var rem = String(bl.rem || '').trim().replace(/^\(+|\)+$/g, '').trim().toLocaleLowerCase('ru');
          if (nl.length) hd.push({ c: 'nm', L: nl });
          if (rem) hd.push({ c: 'pa', L: wrap('(' + rem + ')', cP) });
          var sl = trim(wrap(bl.say, cS));
          if (!hd.length && !sl.length) { last = null; return; }
          it = { k: 'd', b: b++, hdr: hd, hdrC: nm ? [{ c: 'nm', L: wrap(nm + ' (ПРОД.)', cN) }] : [], body: { c: 'sy', L: sl }, raw: String(bl.say || ''), w: cS, more: wrap('(ДАЛЬШЕ)', cN) };
          last = null;
        } else {
          if (bl.t === 'title') { it = { k: 'd', b: b++, hdr: [{ c: 'a', L: ['ТИТР:', ''] }], hdrC: [], body: { c: 'pa', L: trim(wrap(bl.x, cP)) } }; last = null; pic(it, bl.n); seq.push(it); return; }
          var isT = false, x = isT ? 'ТИТР: ' + (bl.x || '') : String(bl.x == null ? '' : bl.x);
          if (!isT && !mode && bl.join && last) {          /* склейка абзацев, когда картинок нет */
            last.raw += ' ' + x; last.body.L = trim(wrap(last.raw, cA)); return;
          }
          var L = trim(wrap(x, cA));
          if (!L.length) { last = null; return; }
          it = { k: isT ? 't' : 'a', b: b++, hdr: [], hdrC: [], raw: x, w: cA, body: { c: 'a', L: L } };
          last = isT ? null : it;
        }
        pic(it, bl.n); seq.push(it);
      });
    });
    return seq;
  }

  function paginate(seq) {
    var pages = [], pg, y, carry;
    function np() { pg = { e: [], p: [] }; pages.push(pg); y = 0; carry = 0; }
    function hh(it, f) { var s = 0; (f ? it.hdr : it.hdrC).forEach(function (h) { s += h.L.length; }); return s * LH; }
    function minFirst(it) {
      var n = it.body.L.length, h = hh(it, true), mp = it.mP || 0;
      if (it.k !== 'h' && n >= 4) return Math.max(h + 2 * LH, mp);
      return Math.max(h + n * LH + (it.E || 0), mp);
    }
    function put(it, first, lines, ln, yT, mp, E, last) {
      var yy = yT;
      (first ? it.hdr : it.hdrC).forEach(function (h) {
        pg.e.push({ c: h.c, y: yy, t: h.L.join('\n'), b: it.b, l: ln }); yy += h.L.length * LH;
      });
      if (lines.length) { pg.e.push({ c: it.body.c, y: yy, t: lines.join('\n'), b: it.b, l: ln, tt: it.k === 't' }); yy += lines.length * LH; }
      if (mp) { pg.p.push({ n: it.n, g: it.g, m: 'm', y: yT }); carry = Math.max(carry, yT + mp + 4); }
      if (E && last) { pg.p.push({ n: it.n, g: it.g, m: 'b', y: yy + 8 }); yy += E; }
      y = yy;
    }
    np();
    seq.forEach(function (it, ix) {
      var nx = seq[ix + 1], L = it.body.L, first = true, done = false, ln = 0, g = 0, rest = null;
      while (g++ < 400) {
        var empty = !pg.e.length && !pg.p.length, mp = (!done && it.mP) || 0, E = (!done && it.E) || 0;
        var h = hh(it, first), n = L.length, yT = empty ? 0 : y + LH;
        if (mp && !empty) yT = Math.max(yT, carry);
        var rem = BODY - yT, tH = h + n * LH, fit = yT + Math.max(tH + E, mp) <= BODY;
        if (fit && it.k === 'h' && nx) {
          var yN = yT + tH + LH; if (nx.mP) yN = Math.max(yN, carry);
          fit = yN + minFirst(nx) <= BODY;
        }
        if (fit) { put(it, first, L, ln, yT, mp, E, true); break; }
        if (it.raw && n >= 4) {
          var sn = (rest == null ? it.raw : rest).match(/[^.!?…]+[.!?…]+["»”)]*\s*|[^.!?…]+$/g) || [], mr = it.more ? 1 : 0, m, A = null;
          for (m = sn.length - 1; m > 0; m--) { A = trim(wrap(sn.slice(0, m).join(''), it.w)); if (h + (A.length + mr) * LH <= rem && (m > 1 || A.length > 1)) break; }
          if (m > 0 && (!mp || mp <= rem)) {
            put(it, first, A, ln, yT, mp, 0, false);
            if (mr) { pg.e.push({ c: 'nm', y: y, t: it.more[0], b: it.b, l: ln }); y += LH; }
            rest = sn.slice(m).join(''); ln += A.length; L = trim(wrap(rest, it.w)); first = false; if (mp) done = true; np(); continue;
          }
          if (!empty) { np(); continue; }
        }
        if (it.k !== 'h' && n >= 4) {
          var k = 0; for (var c = n - 2; c >= 2; c--) if (h + c * LH <= rem) { k = c; break; }
          if (k && (!mp || mp <= rem)) {
            put(it, first, L.slice(0, k), ln, yT, mp, 0, false);
            L = L.slice(k); ln += k;
            while (L.length > 2 && !L[0]) { L = L.slice(1); ln++; }
            first = false; if (mp) done = true; np(); continue;
          }
        }
        if (!empty) { np(); continue; }
        put(it, first, L, ln, yT, mp, E, true); break;
      }
    });
    return pages;
  }

  /* ---------- отрисовка ---------- */
  function px(y) { return 'calc(' + TOP + 'cm + ' + y + 'px)'; }
  function sheet() { var w = el('div', 'pr-pw'), p = el('div', 'pr-pg'); w.appendChild(p); doc.appendChild(w); return p; }
  function titlePage() {
    var t = up(info.title0), a = info.author.trim(), s = info.source.trim(), c = info.contacts.replace(/\s+$/, '');
    if (!part.title) return false;
    var p = sheet(), cT = cap(7, 5.75), y = 14 * LH;
    function add(txt, tag) {
      var L = trim(wrap(txt, cT)); if (!L.length) return;
      var d = el('div', 'pr-x pr-tt', L.join('\n')); d.style.top = px(y); d.dataset.t = tag; p.appendChild(d); y += (L.length + 1) * LH;
    }
    add(t, 'title'); if (a) add(a, 'author'); else { add('Имя автора', 'author'); p.lastChild.classList.add('pr-no'); }
    add(!s ? 'Оригинальный сценарий' : /^(по |на основе|ориг|экраниз)/i.test(s) ? s : 'По мотивам ' + s, 'source');
    if (c) {
      var L = []; c.split(/\r?\n/).forEach(function (l) { L = L.concat(wrap(l, cap(12, 2.5))); });
      var d = el('div', 'pr-x pr-ct', L.join('\n')); d.style.top = px(Math.min(38 * LH, BODY - L.length * LH)); d.dataset.t = 'contacts'; p.appendChild(d);
    }
    return true;
  }
  // раскадровка: картинка, номер, текст и как снять
  function board(order) {
    var C = vert ? 4 : 2, R = vert ? 2 : 4, p, g;
    shots.forEach(function (s, i) {
      if (i % (C * R) === 0) { p = sheet(); p.classList.add('pr-sans'); p.append(el('div', 'pr-ht', 'Раскадровка. ' + (data.title || ''))); p.append(el('div', 'pr-num', String(i / (C * R) + 1))); g = el('div', 'pr-gr'); g.style.gridTemplateColumns = 'repeat(' + C + ',1fr)'; p.append(g); }
      var c = el('div', 'pr-cd'), f = el('div', 'pr-fr'); c.dataset.n = s.n; f.style.aspectRatio = vert ? '9/16' : '16/9';
      c.append(f, el('div', 'pr-c1', (s.n + 1) + '. ' + s.text), el('div', 'pr-c2', s.how + '. ' + s.cam)); g.append(c); if (order.indexOf(s.n) < 0) order.push(s.n);
    });
  }
  // план: по местам и линзам, чтобы не переставлять свет и не менять линзу туда-сюда
  function plan() {
    var p = null, y = 0, lim = 0, no = 0, key = null, L = shots.map(function (s, i) { return [s, i]; });
    var kf = {}, ks = [], lk = {}; L.forEach(function (x) { if (!(x[0].loc in kf)) { kf[x[0].loc] = ks.length; ks.push(x[0].loc); } lk[x[0].lens] = 1; });
    L.sort(function (a, b) { return kf[a[0].loc] - kf[b[0].loc] || a[0].mm - b[0].mm || a[1] - b[1]; });
    function page() { p = sheet(); p.classList.add('pr-sans'); p.append(el('div', 'pr-ht', 'План съёмки. ' + (data.title || '')), el('div', 'pr-num', String(++no))); var b = el('div', 'pr-pl'); p.append(b); return b; }
    var b = page();
    function add(e) { b.append(e); if (b.scrollHeight > b.clientHeight + 1 && b.children.length > 1) { e.remove(); var h = b.lastChild; if (h && h.classList.contains('pr-ph')) h.remove(); else h = null; b = page(); if (h) b.append(h); b.append(e); } }
    L.forEach(function (x) {
      var s = x[0], k = s.loc + ', линза ' + s.lens; if (k !== key) { key = k; add(el('div', 'pr-ph', k)); }
      var r = el('div', 'pr-ro'); r.append(el('i'), el('b', '', String(s.n + 1)), el('span', '', s.text), el('span', 'pr-c2', s.how + '. ' + s.cam)); add(r);
    });
  }
  function draw(pages) {
    doc.textContent = '';
    var tp = titlePage(), order = [];
    pages.forEach(function (pg, i) {
      var p = sheet();
      p.appendChild(el('div', 'pr-num', String(i + 1)));
      pg.e.forEach(function (e) {
        var d = el('div', 'pr-x pr-' + e.c, e.t); d.style.top = px(e.y); d.dataset.b = e.b; d.dataset.l = e.l;
        if (e.tt) d.dataset.t = 'title'; p.appendChild(d);
      });
      pg.p.forEach(function (q) {
        var g = q.g, d = el('div', 'pr-pic pr-' + q.m); d.dataset.n = q.n; d.style.top = px(q.y);
        d.style.width = g.w + 'cm'; d.style.left = (q.m === 'm' ? 3.45 - g.w : 3.75) + 'cm';
        var fr = el('div', 'pr-fr'); fr.style.height = g.h + 'px'; d.appendChild(fr);
        if (g.cl.length) d.appendChild(el('div', 'pr-cap', g.cl.join('\n')));
        p.appendChild(d); if (order.indexOf(q.n) < 0) order.push(q.n);
      });
    });
    if (part.board) board(order);
    if (part.plan) plan();
    used = order; var np = doc.querySelectorAll('.pr-pw').length;
    cnt.textContent = (shots.length === total ? 'Все кадры: ' + total : 'Кадров: ' + shots.length + ' из ' + total) + '. ' + plural(np);
    if (!np) doc.append(el('p', 's', 'Выбери вверху, что печатать.'));
    fit();
    order.forEach(function (n) { getImg(n); fill(n); });
  }
  function fit() {
    var s = Math.min(1, Math.max(.2, (doc.clientWidth - 16) / (PW * CM)));
    doc.style.setProperty('--s', s);
  }
  function anchor() {
    var dr = doc.getBoundingClientRect(), els = doc.querySelectorAll('[data-b]');
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (r.bottom > dr.top + 2) return { b: els[i].dataset.b, l: +els[i].dataset.l, d: r.top - dr.top };
    }
    return { f: doc.scrollTop / Math.max(1, doc.scrollHeight) };
  }
  function restore(a) {
    if (a.b != null) {
      var els = doc.querySelectorAll('[data-b="' + a.b + '"]'), best = null;
      for (var i = 0; i < els.length; i++) if (+els[i].dataset.l <= a.l) { if (!best || +els[i].dataset.l > +best.dataset.l) best = els[i]; }
      best = best || els[0];
      if (best) { doc.scrollTop += best.getBoundingClientRect().top - doc.getBoundingClientRect().top - a.d; return; }
    }
    doc.scrollTop = (a.f || 0) * doc.scrollHeight;
  }
  function redraw() {
    if (dead) return;
    var a = anchor(); info.title0 = data.title || '';
    draw(part.text ? paginate(items()) : []);
    restore(a);
  }

  /* ---------- печать ---------- */
  function decodeAll() {
    return Promise.all([].map.call(doc.querySelectorAll('.pr-fr img'), function (i) { return i.decode ? i.decode().catch(function () {}) : 0; }));
  }
  function doPrint() {
    if (busy) return; busy = true; bPr.disabled = true;
    var wait = function () {
      var todo = used.filter(function (n) { var r = cache.get(n); return !r || !r.done; });
      if (!todo.length) return decodeAll();
      bPr.textContent = 'Готовлю картинки…';
      return Promise.all(todo.map(getImg)).then(wait);
    };
    (used.length ? wait() : Promise.resolve()).then(function () {
      bPr.textContent = 'Печать'; bPr.disabled = false; busy = false;
      if (!dead) try { window.print(); } catch (e) {}
    });
  }

  /* ---------- закрытие ---------- */
  function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }
  function onRes() {
    var f = doc.scrollTop / Math.max(1, doc.scrollHeight); fit(); doc.scrollTop = f * doc.scrollHeight;
  }
  function close() {
    if (dead) return; dead = true; clearTimeout(timer);
    document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', onRes);
    ov.remove(); document.body.classList.remove('pr-on'); document.body.style.overflow = prevOv;
    window.scrollTo(0, sy);
    try { if (prevFocus && prevFocus.focus) prevFocus.focus(); } catch (e) {}
    if (S && S.ov === ov) S = null;
  }
  document.addEventListener('keydown', onKey, true); window.addEventListener('resize', onRes);
  document.body.appendChild(ov); document.body.classList.add('pr-on'); document.body.style.overflow = 'hidden';
  sync(); redraw(); bPr.focus();
  return { ov: ov, close: close };
}

window.Print = {
  open: function (data, opts) {
    if (S) S.close();
    return css().then(function () { S = session(data || {}, opts || {}); });
  },
  close: function () { if (S) S.close(); }
};
})();
