/* Anvora "Photo carousel": rounded photo tiles placed along a shape (circle, square, star, heart... or a shape you draw)
   that spin, orbit, pulse or assemble in a seamless loop. Canvas 2D, preview and MP4 export use the same drawing code.
   Photos never leave the browser. */
(function () {
  if (window.anvGrid) { window.anvGrid.init(); return; }

  var FORMATS = { '1x1': [1080, 1080], '16x9': [1920, 1080], '9x16': [1080, 1920] };
  var BGS = { grey: '#D6D6D6', white: '#FFFFFF', dark: '#151313', purple: '#6840FF', green: '#A1FF62' };
  var TAU = Math.PI * 2;

  // ---------- shapes (closed polylines, roughly in -1..1)
  function poly(n, r0, rot) { var out = []; for (var i = 0; i < n; i++) { var a = rot + TAU * i / n; out.push([Math.cos(a) * r0, Math.sin(a) * r0]); } return out; }
  var SHAPES = {
    circle: function () { return poly(160, 1, -Math.PI / 2); },
    square: function () { return [[-1, -1], [1, -1], [1, 1], [-1, 1]]; },
    triangle: function () { return poly(3, 1, -Math.PI / 2); },
    hexagon: function () { return poly(6, 1, -Math.PI / 2); },
    star: function () { var out = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + TAU * i / 10, r = i % 2 ? 0.45 : 1; out.push([Math.cos(a) * r, Math.sin(a) * r]); } return out; },
    heart: function () { var out = []; for (var i = 0; i < 160; i++) { var t = TAU * i / 160; out.push([16 * Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } return out; },
    infinity: function () { var out = []; for (var i = 0; i < 160; i++) { var t = TAU * i / 160, d = 1 + Math.sin(t) * Math.sin(t); out.push([Math.cos(t) / d, Math.sin(t) * Math.cos(t) / d]); } return out; },
    line: function () { return [[-1, 0], [1, 0], [1, 0.0001], [-1, 0.0001]]; }
  };
  function normalize(pts) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = Math.max(x1 - x0, y1 - y0) / 2 || 1;
    return pts.map(function (p) { return [(p[0] - cx) / s, (p[1] - cy) / s]; });
  }
  function pathInfo(pts, open) { // open = a line with two free ends (not joined back to the start)
    var seg = [], total = 0, m = open ? pts.length - 1 : pts.length;
    for (var i = 0; i < m; i++) { var a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push(l); total += l; }
    return { pts: pts, seg: seg, total: total || 1, open: !!open };
  }
  function pointAt(P, u) { // u along the path (0 = start, 1 = end); closed paths wrap round, open ones stop at the ends
    u = P.open ? clamp01(u) : ((u % 1) + 1) % 1; var d = u * P.total, i = 0;
    while (i < P.seg.length - 1 && d > P.seg[i]) { d -= P.seg[i]; i++; }
    var a = P.pts[i], b = P.pts[(i + 1) % P.pts.length], k = P.seg[i] ? d / P.seg[i] : 0;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])];
  }

  // ---------- easing
  var EASES = {
    smooth: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    linear: function (x) { return x; },
    bouncy: function (x) { var c = 1.70158 * 1.525; return x < 0.5 ? (Math.pow(2 * x, 2) * ((c + 1) * 2 * x - c)) / 2 : (Math.pow(2 * x - 2, 2) * ((c + 1) * (x * 2 - 2) + c) + 2) / 2; }
  };
  function rand(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // ---------- sample photos (so the preview works before uploading)
  function samples() {
    var sets = [['#6840FF', '#2A1A6B'], ['#A1FF62', '#2E8B57'], ['#F84131', '#FF9A5A'], ['#151313', '#6840FF'], ['#FF5FCB', '#7B2FF7'],
                ['#F5E663', '#55C27A'], ['#3D7BFF', '#7FE3FF'], ['#F4F4F4', '#C9C3FF'], ['#201D1D', '#F84131']];
    return sets.map(function (s, i) {
      var c = document.createElement('canvas'); c.width = c.height = 600; var x = c.getContext('2d');
      var g = x.createLinearGradient(0, 0, 600, 600); g.addColorStop(0, s[0]); g.addColorStop(1, s[1]); x.fillStyle = g; x.fillRect(0, 0, 600, 600);
      x.globalAlpha = 0.9; x.fillStyle = i % 3 === 0 ? '#F4F4F4' : i % 3 === 1 ? '#151313' : '#FFFFFF';
      x.beginPath(); x.arc(300, 250, 105, 0, TAU); x.fill();
      x.beginPath(); x.ellipse(300, 560, 200, 170, 0, 0, TAU); x.fill();
      x.globalAlpha = 0.35; x.fillStyle = s[0]; x.beginPath(); x.arc(300 + (rand(i) - 0.5) * 300, 120 + rand(i + 3) * 120, 60 + rand(i + 7) * 60, 0, TAU); x.fill();
      x.globalAlpha = 1; return c;
    });
  }
  function loadFile(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = 900, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c);
      };
      img.onerror = function () { URL.revokeObjectURL(url); fail(); };
      img.src = url;
    });
  }

  // ---------- renderer
  function Engine(cv) {
    var ctx = cv.getContext('2d'), tiles = {};
    function tile(img, idx, px, radius) { // pre-cut rounded, cover-cropped tile
      var key = idx + '|' + px + '|' + radius;
      if (tiles[key] && tiles[key].src === img) return tiles[key].c;
      var c = document.createElement('canvas'); c.width = c.height = px; var x = c.getContext('2d');
      var r = px * radius; x.beginPath(); if (x.roundRect) x.roundRect(0, 0, px, px, r); else x.rect(0, 0, px, px); x.clip();
      var s = Math.max(px / img.width, px / img.height), w = img.width * s, h = img.height * s;
      x.drawImage(img, (px - w) / 2, (px - h) / 2, w, h);
      tiles[key] = { c: c, src: img }; return c;
    }
    return {
      ctx: ctx,
      clear: function () { tiles = {}; },
      frame: function (st, t, W, H) {
        if (st.bg === 'transparent') ctx.clearRect(0, 0, W, H); else { ctx.fillStyle = BGS[st.bg] || BGS.grey; ctx.fillRect(0, 0, W, H); }
        var imgs = st.imgs, n = st.count, P = st.path; if (!imgs.length || !P) return;
        var L = st.loop, p = ((t % L) + L) % L / L, ease = EASES[st.ease] || EASES.smooth;
        var M = Math.min(W, H), R = M / 2 * st.spread, cx = W / 2, cy = H / 2, ts = M * st.tileSize;
        if (st.fit) ts = Math.min(ts, (P.total * R / (P.open ? Math.max(1, n - 1) : n)) * 1.12);  // fit: tiles sized to the outline, so any shape stays readable
        ts = Math.max(8, Math.round(ts));
        if (st.guide) { // faint outline of the shape
          ctx.save(); ctx.strokeStyle = st.bg === 'dark' || st.bg === 'purple' ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.15)'; ctx.lineWidth = Math.max(2, M * 0.003); ctx.setLineDash([M * 0.012, M * 0.012]);
          ctx.beginPath(); P.pts.forEach(function (q, i) { var x = cx + q[0] * R, y = cy + q[1] * R; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.stroke(); ctx.restore();
        }
        var e = ease(p), list = [];
        for (var i = 0; i < n; i++) {
          // on an open line, tiles run from one end to the other; on a closed shape they are spaced all the way round
          var base = P.open ? (n > 1 ? i / (n - 1) : 0.5) : i / n, u = base, rot = 0, sc = 1, a = 1, x, y, q;
          if (st.motion === 'spin') { q = pointAt(P, u); var ang = e * TAU * st.turns, ca = Math.cos(ang), sa = Math.sin(ang); x = q[0] * ca - q[1] * sa; y = q[0] * sa + q[1] * ca; rot = ang; }
          else if (st.motion === 'orbit' || st.motion === 'follow') {
            var uu = u + e * st.turns;
            if (P.open) { // conveyor along an open line: tiles glide from start to end, fading out and back in at the ends
              uu = (((i / n + e * st.turns) % 1) + 1) % 1; var edge = clamp01(Math.min(uu, 1 - uu) / 0.08); a = edge; sc = 0.6 + 0.4 * edge;
            }
            q = pointAt(P, uu); x = q[0]; y = q[1]; if (st.motion === 'follow') { var q0 = pointAt(P, P.open ? 0 : u); rot = q[2] - q0[2]; }
          }
          else if (st.motion === 'pulse') { q = pointAt(P, u); var w = Math.sin(TAU * (p * st.turns - base)); x = q[0] * (1 + 0.12 * w); y = q[1] * (1 + 0.12 * w); sc = 1 + 0.14 * w; rot = 0.08 * w; }
          else { // assemble: scattered -> shape -> scattered
            q = pointAt(P, u); var inP = clamp01(p / 0.4), outP = clamp01((p - 0.6) / 0.4), k = ease(inP) * (1 - ease(outP));
            var sx = (rand(i + 1) - 0.5) * 2.6 * (W / M), sy = (rand(i + 11) - 0.5) * 2.6 * (H / M), sr = (rand(i + 21) - 0.5) * 2.4;
            x = sx + (q[0] - sx) * k; y = sy + (q[1] - sy) * k; rot = sr * (1 - k); sc = 0.6 + 0.4 * k; a = clamp01(k * 1.6);
          }
          list.push({ i: i, x: cx + x * R, y: cy + y * R, rot: rot + (st.tilt ? (rand(i + 31) - 0.5) * 0.35 : 0), sc: sc, a: a });
        }
        list.forEach(function (o) {
          if (o.a <= 0.01) return;
          var img = imgs[o.i % imgs.length], c = tile(img, o.i % imgs.length, ts, st.radius);
          ctx.save(); ctx.globalAlpha = o.a; ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.scale(o.sc, o.sc);
          if (st.shadow) { ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = ts * 0.12; ctx.shadowOffsetY = ts * 0.04; }
          ctx.drawImage(c, -ts / 2, -ts / 2, ts, ts); ctx.restore();
        });
      }
    };
  }
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }

  // ---------- MP4 export (frame by frame, 60 fps, exact loop length)
  var MUXER_URL = 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.min.js';
  function loadMuxer() { if (window.Mp4Muxer) return Promise.resolve(); return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = MUXER_URL; s.onload = function () { window.Mp4Muxer ? ok() : fail(); }; s.onerror = fail; document.head.appendChild(s); }); }
  var chan = window.MessageChannel ? new MessageChannel() : null, waiting = [];
  if (chan) chan.port1.onmessage = function () { var f = waiting.shift(); if (f) f(); };
  function yieldNow() { return new Promise(function (r) { if (chan) { waiting.push(r); chan.port2.postMessage(0); } else setTimeout(r, 0); }); }
  async function pickCodec(w, h, fps, bitrate) {
    var list = ['avc1.64002A', 'avc1.640033', 'avc1.4D002A', 'avc1.4D0033', 'avc1.640028'];
    for (var i = 0; i < list.length; i++) { try { var s = await VideoEncoder.isConfigSupported({ codec: list[i], width: w, height: h, bitrate: bitrate, framerate: fps }); if (s.supported) return list[i]; } catch (e) {} }
    return null;
  }
  async function exportMp4(st, onProgress) {
    if (!window.VideoEncoder || !window.VideoFrame) throw new Error('unsupported');
    var f = FORMATS[st.format], w = f[0], h = f[1], fps = 60, bitrate = 14000000, len = st.loop * st.repeats, total = Math.round(len * fps);
    var codec = await pickCodec(w, h, fps, bitrate); if (!codec) throw new Error('codec');
    await loadMuxer();
    var c = document.createElement('canvas'); c.width = w; c.height = h; var eng = Engine(c);
    var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory' });
    var failed = null;
    var enc = new VideoEncoder({ output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); }, error: function (e) { failed = e; } });
    enc.configure({ codec: codec, width: w, height: h, bitrate: bitrate, framerate: fps, avc: { format: 'avc' } });
    for (var i = 0; i < total; i++) {
      if (failed) throw failed;
      eng.frame(st, i / fps, w, h);
      var fr = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      enc.encode(fr, { keyFrame: i % fps === 0 }); fr.close();
      while (enc.encodeQueueSize > 6) await yieldNow();
      if (i % 8 === 0) { onProgress(i / total); await yieldNow(); }
    }
    await enc.flush(); enc.close(); muxer.finalize();
    return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), len: len };
  }


  // ---------- transparent export (shared /js/anvora-export.js?v=15ecaae5: WebM with alpha, or PNG frames in a ZIP)
  function ensureExport() {
    if (window.anvExport) return Promise.resolve();
    return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = '/js/anvora-export.js?v=15ecaae5'; s.onload = function () { window.anvExport ? ok() : fail(new Error('load')); }; s.onerror = fail; document.head.appendChild(s); });
  }
  function saveBlob(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  }
  function alphaExport(o) { // o: kind, w, h, seconds, render, btn, bar, status, name
    var label = o.btn.textContent, t0 = performance.now();
    o.btn.disabled = true; o.btn.textContent = 'Making transparent file… 0%';
    o.status.textContent = o.kind === 'png' ? 'Saving every frame as a transparent PNG (30 per second)…' : 'Making a transparent WebM video (30 fps)…';
    return ensureExport().then(function () {
      return anvExport.run({ kind: o.kind, w: o.w, h: o.h, seconds: o.seconds, render: o.render, prefix: o.name,
        onProgress: function (p) { o.btn.textContent = 'Making transparent file… ' + Math.round(p * 100) + '%'; o.bar.style.transform = 'scaleX(' + p + ')'; } });
    }).then(function (res) {
      saveBlob(res.blob, o.name + '-transparent.' + res.ext);
      var mb = Math.round(res.blob.size / 1048576 * 10) / 10, secs = Math.round(res.frames / res.fps * 100) / 100;
      o.status.textContent = res.ext === 'zip'
        ? 'Saved ' + res.frames + ' transparent PNG frames (' + secs + ' s at 30 fps, ' + mb + ' MB ZIP). Unzip it and import the frames as an image sequence.'
        : 'Saved a transparent WebM: ' + secs + ' s, 30 fps, ' + mb + ' MB. Made in ' + Math.round((performance.now() - t0) / 1000) + 's.';
    }, function (e) {
      o.status.textContent = (e && /webm-unsupported/.test(e.message)) ? 'This browser can’t make transparent WebM videos. Choose “PNG frames (.zip)” instead, which works everywhere.' : 'Couldn’t make the transparent file. Please try “PNG frames (.zip)” or the latest Chrome.';
    }).then(function () { o.btn.disabled = false; o.btn.textContent = label; o.bar.style.transform = 'scaleX(0)'; });
  }

  // ---------- widget
  function Widget(root) {
    var cv = root.querySelector('[data-grid-canvas]'), stage = root.querySelector('.anv-grid__stage'), status = root.querySelector('[data-grid-status]');
    var st = { imgs: samples(), sample: true, shape: 'circle', custom: null, path: pathInfo(normalize(SHAPES.circle())), count: 9, tileSize: 0.19, radius: 0.14, spread: 0.56,
               motion: 'spin', turns: 1, ease: 'smooth', loop: 5, repeats: 1, bg: 'grey', shadow: true, tilt: false, guide: false, fit: true, joinEnds: false, format: '1x1', clock: 0, playing: true };
    var eng = Engine(cv), tray = root.querySelector('[data-grid-tray]'), scrub = root.querySelector('[data-grid-scrub]'), playBtn = root.querySelector('[data-grid-play]');
    var TILES_FOR = { circle: 9, square: 12, triangle: 12, hexagon: 12, star: 15, heart: 16, infinity: 16, custom: 16 };
    function setShape(name, keepCount) {
      st.shape = name;
      if (!keepCount && TILES_FOR[name]) { // each shape starts with enough tiles to read clearly; the slider can still change it
        st.count = TILES_FOR[name]; var inp = root.querySelector('[data-grid-opt="count"]'), out = root.querySelector('[data-grid-val="count"]');
        if (inp) inp.value = st.count; if (out) out.textContent = st.count;
        if (name !== 'circle' && st.tileSize > 0.15) { st.tileSize = 0.15; var ti = root.querySelector('[data-grid-opt="tileSize"]'), to = root.querySelector('[data-grid-val="tileSize"]'); if (ti) ti.value = 0.15; if (to) to.textContent = '15%'; eng.clear(); }
      }
      var pts = name === 'custom' ? st.custom : SHAPES[name]();
      if (!pts) return;
      st.path = pathInfo(normalize(pts), name === 'custom' && !st.joinEnds);
      Array.prototype.forEach.call(root.querySelectorAll('[data-grid-shape]'), function (b) { b.classList.toggle('is--on', b.getAttribute('data-grid-shape') === name); });
      root.querySelector('.anv-grid__pad').classList.toggle('is--open', name === 'custom');
    }
    function renderTray() {
      tray.innerHTML = st.imgs.map(function (c, i) { return '<div class="anv-grid__thumb"><img src="' + c.toDataURL('image/jpeg', 0.6) + '" alt="Photo ' + (i + 1) + '"><button type="button" data-grid-del="' + i + '" aria-label="Remove photo ' + (i + 1) + '">✕</button></div>'; }).join('');
      root.querySelector('[data-grid-count-photos]').textContent = st.sample ? 'Sample photos' : st.imgs.length + ' photo' + (st.imgs.length === 1 ? '' : 's');
      eng.clear();
    }
    function size() {
      var f = FORMATS[st.format], dpr = Math.min(window.devicePixelRatio || 1, 2);
      stage.style.aspectRatio = f[0] + ' / ' + f[1]; stage.setAttribute('data-format', st.format);
      var cw = cv.clientWidth || 600; cv.width = Math.round(cw * dpr); cv.height = Math.round(cw * f[1] / f[0] * dpr);
    }
    function tick(time, dt) {
      if (!cv.isConnected) { if (window.gsap) gsap.ticker.remove(tick); return; }
      var total = st.loop * st.repeats;
      if (st.playing) { st.clock = (st.clock + (dt || 16) / 1000) % total; scrub.value = Math.round(st.clock / total * 1000); }
      var f = FORMATS[st.format], k = cv.width / f[0];
      eng.ctx.setTransform(k, 0, 0, k, 0, 0); eng.frame(st, st.clock, f[0], f[1]); eng.ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    renderTray(); size(); setShape('circle', true);
    if (window.ResizeObserver) new ResizeObserver(size).observe(cv);
    if (window.gsap) gsap.ticker.add(tick); else (function loop() { if (!cv.isConnected) return; tick(0, 16); requestAnimationFrame(loop); })();

    // photos: picker + drag & drop
    function addFiles(files) {
      var list = Array.prototype.slice.call(files || []).slice(0, 30);
      if (!list.length) return;
      status.textContent = 'Adding ' + list.length + ' photo' + (list.length === 1 ? '' : 's') + '…';
      Promise.all(list.map(function (f) { return loadFile(f).catch(function () { return null; }); })).then(function (cs) {
        cs = cs.filter(Boolean);
        if (!cs.length) { status.textContent = 'Those files couldn’t be opened as images. Please use JPG, PNG or WebP.'; return; }
        if (st.sample) { st.imgs = []; st.sample = false; }
        st.imgs = st.imgs.concat(cs).slice(0, 30); renderTray();
        status.textContent = cs.length + ' photo' + (cs.length === 1 ? '' : 's') + ' added. Tiles repeat your photos if there are more tiles than photos.';
      });
    }
    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-grid-files')) { addFiles(t.files); t.value = ''; }
      if (t.hasAttribute('data-grid-format')) { st.format = t.value; size(); }
      if (t.hasAttribute('data-grid-opt')) applyOpt(t);
      if (t.hasAttribute('data-grid-join')) { st.joinEnds = t.checked; redrawPad(); if (st.custom) setShape('custom', true); }
    });
    root.addEventListener('input', function (e) {
      var t = e.target;
      if (t === scrub) { st.playing = false; playBtn.textContent = 'Play'; st.clock = (+scrub.value / 1000) * st.loop * st.repeats; }
      else if (t.hasAttribute('data-grid-opt') && t.type === 'range') applyOpt(t);
    });
    function applyOpt(t) {
      var k = t.getAttribute('data-grid-opt'), v = t.type === 'checkbox' ? t.checked : t.value;
      if (['count', 'turns', 'loop', 'repeats'].indexOf(k) >= 0) v = +v;
      if (['tileSize', 'radius', 'spread'].indexOf(k) >= 0) { v = +v; eng.clear(); }
      st[k] = v;
      var out = root.querySelector('[data-grid-val="' + k + '"]');
      if (out) out.textContent = k === 'count' ? v : k === 'loop' ? v + ' s' : Math.round(v * 100) + '%';
      if (k === 'loop' || k === 'repeats') updateLen();
      if (k === 'bg') {
        var clr = v === 'transparent'; stage.classList.toggle('is--alpha', clr); root.querySelector('.anv-alpha__fmt').hidden = !clr;
        root.querySelector('[data-grid-export]').textContent = clr ? 'Download transparent video ↓' : 'Download video (MP4) ↓';
      }
    }
    function updateLen() { root.querySelector('[data-grid-len]').textContent = (st.loop * st.repeats) + ' s'; }
    updateLen();
    var drop = root.querySelector('[data-grid-drop]');
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is--over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is--over'); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('is--over'); addFiles(e.dataTransfer && e.dataTransfer.files); });

    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-grid-shape')) { var s = b.getAttribute('data-grid-shape'); if (s === 'custom' && !st.custom) { root.querySelector('.anv-grid__pad').classList.add('is--open'); status.textContent = 'Draw your shape in the box below.'; markOn('data-grid-shape', b); return; } setShape(s); }
      else if (b.hasAttribute('data-grid-pick')) { var g = b.getAttribute('data-grid-pick').split(':'); st[g[0]] = g[0] === 'turns' ? +g[1] : g[1]; markOn('data-grid-pick', b, g[0]); }
      else if (b.hasAttribute('data-grid-del')) { st.imgs.splice(+b.getAttribute('data-grid-del'), 1); if (!st.imgs.length) { st.imgs = samples(); st.sample = true; } renderTray(); }
      else if (b.hasAttribute('data-grid-samples')) { st.imgs = samples(); st.sample = true; renderTray(); status.textContent = 'Back to the sample photos.'; }
      else if (b.hasAttribute('data-grid-play')) { st.playing = !st.playing; b.textContent = st.playing ? 'Pause' : 'Play'; }
      else if (b.hasAttribute('data-grid-clear')) { clearPad(); }
      else if (b.hasAttribute('data-grid-export')) doExport(b);
    });
    function markOn(attr, b, group) {
      Array.prototype.forEach.call(root.querySelectorAll('[' + attr + ']'), function (x) {
        if (group && x.getAttribute(attr).split(':')[0] !== group) return; x.classList.toggle('is--on', x === b);
      });
    }

    // custom shape drawing pad
    var pad = root.querySelector('[data-grid-pad]'), pctx = pad.getContext('2d'), drawing = false, pts = [];
    function padSize() { var r = pad.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); pad.width = Math.round(r.width * d); pad.height = Math.round(r.height * d); redrawPad(); }
    function redrawPad() {
      var W = pad.width, H = pad.height; pctx.clearRect(0, 0, W, H);
      pctx.fillStyle = 'rgba(104,64,255,.12)'; for (var gx = 1; gx < 10; gx++) for (var gy = 1; gy < 10; gy++) { pctx.beginPath(); pctx.arc(W * gx / 10, H * gy / 10, Math.max(1.5, W / 220), 0, TAU); pctx.fill(); }
      if (pts.length > 1) {
        pctx.strokeStyle = '#6840FF'; pctx.lineWidth = Math.max(3, W / 90); pctx.lineJoin = pctx.lineCap = 'round';
        pctx.beginPath(); pts.forEach(function (q, i) { var x = q[0] * W, y = q[1] * H; if (i) pctx.lineTo(x, y); else pctx.moveTo(x, y); }); if (!drawing && st.joinEnds) pctx.closePath(); pctx.stroke();
      }
    }
    function clearPad() { pts = []; redrawPad(); }
    function rel(e) { var r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
    pad.addEventListener('pointerdown', function (e) { e.preventDefault(); drawing = true; pts = [rel(e)]; pad.setPointerCapture(e.pointerId); redrawPad(); });
    pad.addEventListener('pointermove', function (e) {
      if (!drawing) return; var q = rel(e), last = pts[pts.length - 1];
      if (Math.hypot(q[0] - last[0], q[1] - last[1]) > 0.006) { pts.push(q); redrawPad(); }
    });
    function finish() {
      if (!drawing) return; drawing = false; redrawPad();
      if (pts.length < 6) { status.textContent = 'That line is too short. Draw a bigger shape.'; return; }
      st.custom = pts.map(function (q) { return [q[0] * 2 - 1, q[1] * 2 - 1]; }); setShape('custom');
      status.textContent = st.joinEnds ? 'Your shape is ready. The ends are joined into a loop.' : 'Your line is ready. The tiles run from where you started to where you stopped.';
    }
    pad.addEventListener('pointerup', finish); pad.addEventListener('pointercancel', finish);
    if (window.ResizeObserver) new ResizeObserver(padSize).observe(pad); else padSize();

    function doExport(b) {
      if (b.disabled) return;
      var bar = root.querySelector('[data-grid-progress]'), label = b.textContent, t0 = performance.now();
      if (st.bg === 'transparent') {
        var f = FORMATS[st.format], cc = document.createElement('canvas'); cc.width = f[0]; cc.height = f[1]; var eng2 = Engine(cc);
        alphaExport({ kind: root.querySelector('[data-alpha-format]').value, w: f[0], h: f[1], seconds: st.loop * st.repeats, btn: b, bar: bar, status: status,
          name: 'anvora-carousel-' + st.shape + '-' + st.motion + '-' + st.format, render: function (i, fps) { eng2.frame(st, i / fps, f[0], f[1]); return cc; } });
        return;
      }
      b.disabled = true; b.textContent = 'Making video… 0%'; status.textContent = 'Drawing every frame at 60 fps.';
      exportMp4(st, function (p) { b.textContent = 'Making video… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; })
        .then(function (res) {
          var a = document.createElement('a'); a.href = URL.createObjectURL(res.blob); a.download = 'anvora-carousel-' + st.shape + '-' + st.motion + '-' + st.format + '.mp4';
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
          status.textContent = 'Saved: ' + res.len + ' seconds, 60 fps, MP4 (' + (Math.round(res.blob.size / 1048576 * 10) / 10) + ' MB). It loops seamlessly. Made in ' + Math.round((performance.now() - t0) / 1000) + 's.';
        }, function () { status.textContent = 'This browser can’t make MP4 videos. Please use the latest Chrome, Edge or Safari.'; })
        .then(function () { b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; });
    }
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-grid]:not([data-grid-init])'), function (el) { el.setAttribute('data-grid-init', '1'); Widget(el); }); }
  window.anvGrid = { init: init };
  init();
})();
