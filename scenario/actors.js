(function () {
  'use strict';
  var MAX = 6;

  function mk(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function used(n) {
    if (!(n > 0)) return '';
    var w = n % 10 === 1 && n % 100 !== 11 ? 'сценарии' : 'сценариях';
    return 'в ' + n + ' ' + w;
  }

  // Lazy portraits: one face() per setTimeout tick, only for visible cards.
  function lazy(grid, face, prev) {
    if (prev && prev._acObs) prev._acObs.disconnect();
    var q = [], busy = false;
    function pump() {
      if (busy || !q.length) return;
      busy = true;
      setTimeout(function () {
        busy = false;
        var c = q.shift();
        if (!grid.isConnected) { q.length = 0; return; }
        if (c.isConnected && !c._d) {
          c._d = 1;
          try {
            var src = face(c._a), im = c.querySelector('img');
            if (src && typeof src.then === 'function') {
              src.then(function (u) { if (u && c.isConnected) im.src = u; }, function () {});
            } else if (src) im.src = src;
          } catch (e) { /* keep placeholder */ }
        }
        pump();
      }, 0);
    }
    function want(c) {
      if (c._d || c._q) return;
      c._q = 1; q.push(c); pump();
    }
    var cards = grid.querySelectorAll('.ac[data-id]');
    var obs = null;
    if ('IntersectionObserver' in window) {
      obs = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (en.isIntersecting) { obs.unobserve(en.target); want(en.target); }
        });
      }, { rootMargin: '200px' });
      grid._acObs = obs;
      cards.forEach(function (c) { obs.observe(c); });
    } else {
      cards.forEach(want);
    }
    return obs;
  }

  function card(a, n, taken, tt) {
    var b = mk('button', 'ac');
    b.type = 'button';
    b.dataset.id = a.id;
    b._a = a;
    var p = mk('div', 'acp');
    var img = mk('img');
    img.alt = '';
    p.appendChild(img);
    b.appendChild(p);
    b.appendChild(mk('div', 'an', a.title));
    var t = taken ? tt : used(n);
    if (t) b.appendChild(mk('div', 's', t));
    if (taken) b.disabled = true;
    return b;
  }

  function newCard(text) {
    var b = mk('button', 'ac new');
    b.type = 'button';
    b.appendChild(mk('div', 'an', text));
    return b;
  }

  function grid(list, nOf, taken, wide, tt) {
    var g = mk('div', wide ? 'acs acw' : 'acs');
    list.forEach(function (a) {
      g.appendChild(card(a, nOf ? nOf(a.id) : 0, taken && taken.has(a.id), tt));
    });
    return g;
  }

  function home(el, o) {
    var list = o.list || [];
    el.textContent = '';
    el.appendChild(mk('h2', null, o.title || 'Актёры'));
    el.appendChild(mk('p', 's', o.hint != null ? o.hint : 'Создал один раз – бери в любой сценарий'));
    var g = grid(list, o.used, null, o.wide);
    var nc = newCard(o.newText || '+ Новый актёр');
    g.appendChild(nc);
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.ac');
      if (!b || !g.contains(b) || b.disabled) return;
      if (b === nc) { if (o.onNew) o.onNew(); }
      else if (o.onOpen) o.onOpen(b.dataset.id);
    });
    el.appendChild(g);
    lazy(g, o.face, el._acGrid);
    el._acGrid = g;
  }

  function pick(dlg, o) {
    var list = o.list || [];
    var cancel = o.onCancel || function () { dlg.close(); };
    dlg.textContent = '';
    dlg.appendChild(mk('h2', null, o.title || 'Выбери героя'));
    var inp = null;
    if (list.length > 8) {
      inp = mk('input', 'in');
      inp.type = 'search';
      inp.placeholder = 'Найти по имени';
      inp.setAttribute('aria-label', 'Найти по имени');
      inp.style.margin = '12px 0 0';
      dlg.appendChild(inp);
    }
    var holder = mk('div');
    holder.style.marginTop = '12px';
    var g = grid(list, null, o.taken, o.wide, o.takenText || 'уже в сценарии');
    var none = mk('p', 's', o.emptyText || 'В базе пока никого нет');
    if (list.length) holder.appendChild(g); else holder.appendChild(none);
    dlg.appendChild(holder);
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.ac');
      if (!b || b.disabled || !g.contains(b)) return;
      if (o.onPick) o.onPick(b._a);
    });
    if (inp) inp.addEventListener('input', function () {
      var q = inp.value.trim().toLowerCase();
      g.querySelectorAll('.ac').forEach(function (c) {
        c.hidden = !!q && c._a.title.toLowerCase().indexOf(q) < 0;
      });
    });
    var row = mk('div', 'row');
    if (o.onNew) {
      var bn = mk('button', 'k', o.newText || 'Новый герой');
      bn.type = 'button'; bn.id = 'an';
      bn.addEventListener('click', function () { o.onNew(); });
      row.appendChild(bn);
    }
    var bx = mk('button', null, 'Отмена');
    bx.type = 'button'; bx.id = 'ax';
    bx.addEventListener('click', cancel);
    row.appendChild(bx);
    dlg.appendChild(row);
    if (!dlg.open) dlg.showModal();
    if (list.length) {
      if (dlg._acGrid) lazy(g, o.face, dlg._acGrid); else lazy(g, o.face);
      dlg._acGrid = g;
    }
  }

  function chips(el, o) {
    var list = o.list || [], inp = o.input;
    el.textContent = '';
    el.hidden = !list.length;
    if (!list.length) return;
    el.classList.add('pl', 'acc');
    var btns = list.map(function (a) {
      var b = mk('button', null, a.title);
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        var key = a.title.trim().toLowerCase();
        var names = parse(), at = -1;
        names.forEach(function (n, i) { if (at < 0 && n.toLowerCase() === key) at = i; });
        if (at >= 0) names = names.filter(function (n) { return n.toLowerCase() !== key; });
        else if (names.length < MAX) names.push(a.title.trim());
        else return;
        inp.value = names.join(', ');
        sync();
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      });
      el.appendChild(b);
      return b;
    });
    function parse() {
      return inp.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    }
    function sync() {
      var names = parse().map(function (n) { return n.toLowerCase(); });
      var full = names.length >= MAX;
      btns.forEach(function (b, i) {
        var on = names.indexOf(list[i].title.trim().toLowerCase()) >= 0;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.disabled = full && !on;
      });
    }
    inp.addEventListener('input', sync);
    sync();
  }

  window.Actors = { home: home, pick: pick, chips: chips };
})();
