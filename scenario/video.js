/* video.js – диалог «Сохранить видео»: WebCodecs + mp4-muxer, запасной путь MediaRecorder. */
(function () {
  'use strict';
  var STOP = { stop: 1 };
  var LV = [[0x1F, 108000, 3600], [0x20, 216000, 5120], [0x28, 245760, 8192], [0x2A, 522240, 8704], [0x32, 589824, 22080], [0x33, 983040, 36864]];

  function plural(n, a, b, c) { var m = n % 100, d = n % 10; return (m > 10 && m < 15) ? c : d === 1 ? a : (d > 1 && d < 5) ? b : c; }
  function num1(x) { return (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, '').replace('.', ','); }
  function mb(b) { return (b / 1048576).toFixed(1).replace('.', ',') + ' МБ'; }
  function eta(s) { s = Math.max(0, Math.round(s)); return s < 60 ? s + ' с' : Math.floor(s / 60) + ' мин ' + (s % 60) + ' с'; }
  function el(tag, cls, txt, kids) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    (kids || []).forEach(function (k) { e.appendChild(k); });
    return e;
  }

  /* Разбор «1-5, 8, 3» → {list:[0-based], error} */
  function parse(text, count) {
    var s = String(text == null ? '' : text).toLowerCase()
      .replace(/с\s*(\d+)\s*по\s*(\d+)/g, '$1-$2')
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .replace(/\s*-\s*/g, '-');
    var toks = s.split(/[,;\s]+/).filter(Boolean), list = [];
    if (!toks.length) return { list: [], error: 'Впиши номера кадров' };
    function chk(n) { return n >= 1 && n <= count ? null : 'Кадра ' + n + ' нет, всего ' + count; }
    for (var t = 0; t < toks.length; t++) {
      var k = toks[t], m = /^(\d+)$/.exec(k), r = /^(\d+)-(\d+)$/.exec(k), a, b, e;
      if (m) { a = b = +m[1]; } else if (r) { a = +r[1]; b = +r[2]; } else return { list: [], error: 'Не понял: «' + k + '»' };
      if ((e = chk(a) || chk(b))) return { list: [], error: e };
      if (a <= b) for (var i = a; i <= b; i++) list.push(i - 1); else for (var j = a; j >= b; j--) list.push(j - 1);
    }
    return { list: list, error: null };
  }

  function wait() { return new Promise(function (r) { setTimeout(r, 0); }); }
  var mc = null;
  function tick() { // не душится в фоновой вкладке, как setTimeout
    if (!window.MessageChannel) return wait();
    mc = mc || new MessageChannel();
    return new Promise(function (r) { mc.port1.onmessage = function () { r(); }; mc.port2.postMessage(0); });
  }

  function cands(W, H, fps) {
    var mbs = Math.ceil(W / 16) * Math.ceil(H / 16), lv = LV[LV.length - 1], i;
    for (i = 0; i < LV.length; i++) if (mbs <= LV[i][2] && mbs * fps <= LV[i][1]) { lv = LV[i]; break; }
    var L = lv[0].toString(16).toUpperCase(), r = W * H * fps;
    var hv = r <= 66846720 ? ['L120', '40', '08'] : r <= 133693440 ? ['L123', '41', '09'] : ['L153', '51', '13'];
    return [['avc1.6400' + L, 'avc'], ['avc1.4D00' + L, 'avc'], ['avc1.4200' + L, 'avc'],
      ['hvc1.1.6.' + hv[0], 'hevc'], ['vp09.00.' + hv[1] + '.08', 'vp9'], ['av01.0.' + hv[2] + 'M.08', 'av1']];
  }

  async function pickCodec(W, H, fps, bitrate) {
    var cs = cands(W, H, fps);
    for (var i = 0; i < cs.length; i++) {
      var cfg = { codec: cs[i][0], width: W, height: H, bitrate: bitrate, framerate: fps, latencyMode: 'quality' };
      if (cs[i][1] === 'avc') cfg.avc = { format: 'avc' };
      if (cs[i][1] === 'hevc') cfg.hevc = { format: 'hevc' };
      try { var s = await VideoEncoder.isConfigSupported(cfg); if (s && s.supported) return { cfg: cfg, mux: cs[i][1] }; } catch (e) { /* дальше */ }
    }
    return null;
  }

  function open(dlg, opts) {
    var shots = opts.shots || [], N = shots.length, cur = Math.min(Math.max(opts.cur | 0, 0), Math.max(N - 1, 0));
    var fps = opts.fps || 30, title = opts.title || 'Видео';
    var mode = 'all', q = 1080, pick = '', sub = !!opts.sub;
    var hasWC = !!(window.VideoEncoder && window.VideoFrame && window.Mp4Muxer);
    var hasMR = !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream);
    var aborted = false, running = false, url = null;

    function cleanUrl() { if (url) { URL.revokeObjectURL(url); url = null; } }
    function sel() {
      if (mode === 'all') return { list: shots.map(function (_, i) { return i; }), error: null };
      if (mode === 'cur') return { list: [cur], error: null };
      if (mode === 'step') { var st = shots[cur] && shots[cur].step; return { list: shots.map(function (_, i) { return i; }).filter(function (i) { return shots[i].step === st; }), error: null }; }
      return parse(pick, N);
    }
    function sumDur(list) { return list.reduce(function (a, i) { return a + (+shots[i].dur || 0); }, 0); }
    function nums(list) { var n = list.map(function (i) { return i + 1; }); return n.length > 14 ? n.slice(0, 14).join(', ') + '…' : n.join(', '); }
    function range(list) { // «1-5, 8»
      var out = [], i = 0, n = list.map(function (x) { return x + 1; });
      while (i < n.length) {
        var j = i, d = n[i + 1] === n[i] + 1 ? 1 : n[i + 1] === n[i] - 1 ? -1 : 0;
        while (d && j + 1 < n.length && n[j + 1] === n[j] + d) j++;
        out.push(j > i ? n[i] + '-' + n[j] : '' + n[i]); i = j + 1;
      }
      return out.join(', ');
    }
    function fname(list, ext) {
      var t = title;
      if (mode === 'cur') t += ' кадр ' + (cur + 1);
      else if (mode === 'step') t += ' шаг ' + (shots[cur] && shots[cur].step != null ? shots[cur].step : '');
      else if (mode === 'pick') t += ' кадры ' + range(list);
      t = t.replace(/,\s*/g, '_').replace(/[^\p{L}\p{N} ._-]/gu, '_').replace(/\s+/g, ' ').trim().slice(0, 80);
      return (t || 'video') + '.' + ext;
    }
    function screen(kids) { dlg.textContent = ''; var w = el('div', 'vd', null, kids); dlg.appendChild(w); if (!dlg.open) dlg.showModal(); return w; }

    function settings(note) {
      var fb = el('p', 's'), pickBox = el('div', 'g'), inp = el('input', 'in');
      inp.type = 'text'; inp.placeholder = 'Например: 1-5, 8, 3'; inp.value = pick; inp.setAttribute('aria-label', 'Номера кадров'); inp.autocomplete = 'off';
      pickBox.appendChild(inp); pickBox.appendChild(el('p', 's', 'Номера кадров через запятую, в том порядке, в каком нужны. Можно диапазоны.'));
      fb.setAttribute('role', 'status'); fb.setAttribute('aria-live', 'polite');
      var go = el('button', 'k', 'Сохранить видео'), cancel = el('button', null, 'Отмена');
      var modes = [['all', 'Всё видео'], ['cur', 'Этот кадр'], ['step', 'Этот шаг'], ['pick', 'Выбрать']], qs = [[1080, 'Full HD 1080p'], [720, 'HD 720p']];
      function pills(arr, get, set) {
        var box = el('div', 'pl'), bs = arr.map(function (m) {
          var b = el('button', null, m[1]); b.type = 'button';
          b.addEventListener('click', function () { set(m[0]); paint(); }); b._v = m[0]; box.appendChild(b); return b;
        });
        box._paint = function () { bs.forEach(function (b) { b.setAttribute('aria-pressed', String(b._v === get())); }); };
        return box;
      }
      var pm = pills(modes, function () { return mode; }, function (v) { mode = v; }), pq = pills(qs, function () { return q; }, function (v) { q = v; });
      var ck = el('label', 'ck'), cb = el('input'); cb.type = 'checkbox'; cb.checked = sub; ck.appendChild(cb); ck.appendChild(el('span', null, 'Подписи с текстом кадра'));
      cb.addEventListener('change', function () { sub = cb.checked; });
      function paint() {
        pm._paint(); pq._paint(); pickBox.hidden = mode !== 'pick';
        var s = sel(), bad = !!s.error;
        if (bad) { fb.textContent = s.error; fb.className = mode === 'pick' && pick.trim() ? 'bad' : 's'; }
        else { var n = s.list.length; fb.className = 's'; fb.textContent = n + ' ' + plural(n, 'кадр', 'кадра', 'кадров') + ', ' + num1(sumDur(s.list)) + ' с' + (mode === 'pick' ? ': ' + nums(s.list) : ''); }
        go.disabled = bad || !s.list.length || !(hasWC || hasMR);
      }
      inp.addEventListener('input', function () { pick = inp.value; paint(); });
      cancel.type = go.type = 'button';
      go.addEventListener('click', function () { start(); });
      cancel.addEventListener('click', function () { dlg.close(); });
      var kids = [el('h2', null, 'Сохранить видео'), el('p', 's', title)];
      if (note) kids.push(el('p', note.bad ? 'bad' : 's', note.t));
      kids.push(el('div', 'g', null, [el('span', null, 'Что сохранить'), pm]), pickBox, fb,
        el('div', 'g', null, [el('span', null, 'Качество'), pq]), el('div', 'g', null, [ck]));
      if (!hasWC && hasMR) kids.push(el('p', 's', 'Этот браузер пишет видео в реальном времени, не закрывай окно.'));
      if (!hasWC && !hasMR) kids.push(el('p', 'bad', 'Этот браузер не умеет сохранять видео. Открой сайт в Chrome, Edge или Safari.'));
      kids.push(el('div', 'row', null, [go, cancel]));
      screen(kids); paint();
      if (mode === 'pick') inp.focus();
    }

    function fail(e) {
      var msg = (e && e.message) ? e.message : String(e);
      var back = el('button', 'k', 'Назад'), cl = el('button', null, 'Закрыть'); back.type = cl.type = 'button';
      back.addEventListener('click', function () { settings(); }); cl.addEventListener('click', function () { dlg.close(); });
      screen([el('h2', null, 'Не получилось'), el('p', 'bad', 'Видео не сохранилось. Попробуй качество 720p или поменьше кадров.'), el('p', 's', msg), el('div', 'row', null, [back, cl])]);
    }

    function done(blob, ext, list) {
      cleanUrl(); url = URL.createObjectURL(blob);
      var v = el('video'); v.controls = true; v.playsInline = true; v.muted = true; v.loop = true; v.setAttribute('playsinline', ''); v.src = url;
      var name = fname(list, ext), file = null, kids = [];
      try { file = new File([blob], name, { type: blob.type }); } catch (e) { /* старый браузер */ }
      var dl = el('a', 'k', 'Скачать'); dl.href = url; dl.download = name;
      kids.push(dl);
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        var sh = el('button', null, 'Поделиться'); sh.type = 'button';
        sh.addEventListener('click', function () { navigator.share({ files: [file], title: title }).catch(function () {}); });
        kids.push(sh);
      }
      var cl = el('button', null, 'Закрыть'); cl.type = 'button'; cl.addEventListener('click', function () { dlg.close(); }); kids.push(cl);
      screen([el('h2', null, 'Готово'), v, el('p', 's', name + ', ' + mb(blob.size)), el('div', 'row', null, kids)]);
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    }

    async function start() {
      var s = sel(); if (s.error || !s.list.length) return;
      var list = s.list, V = q === 720 ? 720 : 1080, W = opts.vertical ? V : V * 16 / 9, H = opts.vertical ? V * 16 / 9 : V;
      var segs = [], total = 0;
      list.forEach(function (i) { var f = Math.max(1, Math.round((+shots[i].dur || 0) * fps)); segs.push({ i: i, f: f, s: total }); total += f; });
      var bar = el('i'), line = el('p', null, 'Готовлю…'), left = el('p', 's', ''), stop = el('button', 'k', 'Остановить'), note = el('p', 's', ''); stop.type = 'button';
      stop.addEventListener('click', function () { aborted = true; stop.disabled = true; line.textContent = 'Останавливаю…'; });
      screen([el('h2', null, 'Сохраняю видео'), el('div', 'vp', null, [bar]), line, left, note, el('div', 'row', null, [stop])]);
      aborted = false; running = true; sub = !!sub; opts.sub = sub;
      var t0 = performance.now();
      function prog(d, rt) {
        var p = Math.min(1, d / total), seg = 0;
        for (var k = 0; k < segs.length; k++) if (segs[k].s <= d) seg = k;
        bar.style.width = (p * 100).toFixed(1) + '%';
        line.textContent = 'Кадр ' + (seg + 1) + ' из ' + segs.length + ', ' + Math.floor(p * 100) + '%';
        var el_ = (performance.now() - t0) / 1000;
        left.textContent = rt ? 'Идёт запись, осталось ' + eta(total / fps - el_) : (el_ > 1.5 && d > 0 ? 'Осталось ≈ ' + eta(el_ * (total - d) / d) : '');
      }
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d', { alpha: false });
      function draw(seg, k) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); opts.frame(seg.i, (k + .5) / fps, ctx, W, H); }
      function chk() { if (aborted) throw STOP; }
      if (opts.onStart) opts.onStart();
      try {
        var res = null, bitrate = Math.round(1e7 * (W * H) / (1920 * 1080) * fps / 30), codec = hasWC ? await pickCodec(W, H, fps, bitrate) : null;
        chk();
        if (codec) res = await runWC(codec);
        else {
          if (!hasMR) throw new Error('Этот браузер не умеет сохранять видео. Открой сайт в Chrome, Edge или Safari.');
          note.textContent = 'Этот браузер пишет видео в реальном времени, не закрывай окно.';
          res = await runMR();
        }
        running = false; if (dlg.open) done(res.blob, res.ext, list);
      } catch (e) {
        running = false;
        if (dlg.open) { if (e === STOP) settings({ t: 'Остановлено.' }); else fail(e); }
      } finally { running = false; if (opts.onEnd) opts.onEnd(); }

      async function runWC(c) {
        var target = new Mp4Muxer.ArrayBufferTarget(), err = null, enc = null;
        var mux = new Mp4Muxer.Muxer({ target: target, video: { codec: c.mux, width: W, height: H, frameRate: fps }, fastStart: 'in-memory' });
        try {
          enc = new VideoEncoder({ output: function (ch, meta) { try { mux.addVideoChunk(ch, meta); } catch (e) { err = err || e; } }, error: function (e) { err = e; } });
          enc.configure(c.cfg);
          var last = performance.now(), gk = 0, sinceKey = 1e9, dur = Math.round(1e6 / fps);
          for (var n = 0; n < segs.length; n++) for (var k = 0; k < segs[n].f; k++) {
            chk(); if (err) throw err;
            while (enc.encodeQueueSize > 8) {
              await new Promise(function (r) { enc.addEventListener('dequeue', r, { once: true }); setTimeout(r, 40); });
              chk(); if (err) throw err;
            }
            draw(segs[n], k);
            var fr = new VideoFrame(cv, { timestamp: Math.round(gk * 1e6 / fps), duration: dur });
            try { var key = k === 0 || sinceKey >= 2 * fps; enc.encode(fr, { keyFrame: key }); sinceKey = key ? 1 : sinceKey + 1; } finally { fr.close(); }
            gk++;
            if (performance.now() - last > 60) { prog(gk, false); await tick(); last = performance.now(); }
          }
          chk(); await enc.flush(); if (err) throw err;
          mux.finalize();
          return { blob: new Blob([target.buffer], { type: 'video/mp4' }), ext: 'mp4' };
        } finally { try { if (enc && enc.state !== 'closed') enc.close(); } catch (e) { /* уже закрыт */ } }
      }

      async function runMR() {
        var types = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
        var mime = types.filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0];
        draw(segs[0], 0);
        var stream = cv.captureStream(fps), track = stream.getVideoTracks()[0], chunks = [];
        var rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: bitrate } : { videoBitsPerSecond: bitrate });
        var fin = new Promise(function (ok, no) { rec.onstop = ok; rec.onerror = function (e) { no(e.error || new Error('Запись не удалась')); }; });
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        var start0 = performance.now(), si = 0;
        t0 = start0; rec.start(1000);
        try {
          for (;;) {
            if (aborted) break;
            var gf = Math.floor((performance.now() - start0) / 1000 * fps);
            if (gf >= total) break;
            while (si + 1 < segs.length && segs[si + 1].s <= gf) si++;
            draw(segs[si], gf - segs[si].s);
            if (track && track.requestFrame) track.requestFrame();
            prog(gf, true);
            await new Promise(function (r) { setTimeout(r, 1000 / fps); });
          }
        } finally { if (rec.state !== 'inactive') rec.stop(); }
        await fin; chk();
        var type = (rec.mimeType || mime || 'video/webm').split(';')[0];
        return { blob: new Blob(chunks, { type: type }), ext: /mp4/.test(type) ? 'mp4' : 'webm' };
      }
    }

    dlg.onclose = function () { aborted = true; cleanUrl(); };
    dlg.oncancel = function () { aborted = true; };
    settings();
  }

  window.VideoOut = { open: open, parse: parse };
})();
