/* Anvora text carousel: a list of words on a wheel (or a straight line) that steps word by word into a
   highlighted spot next to a pointer. Every setting is a precise number; the loop is seamless (one full
   pass through the list); MP4, transparent WebM or PNG-frames export. Drawn on a 2D canvas. */
(function () {
  if (window.anvTW) return;
  var FORMATS = { '16x9': [1920, 1080], '9x16': [1080, 1920], '1x1': [1080, 1080], '4x5': [1080, 1350] };
  var DEFAULT_WORDS = ['Introducing', 'Write anything', 'Very easy', 'Elegant', 'Modern', 'Smooth', 'Design', 'Fresh', 'Bold',
    'Download', 'Believe', 'Yes it’s', 'Only for you', 'Build for', 'Text Carousel'];
  var BGS = { grid: '#EFEFEF', white: '#FFFFFF', grey: '#EFEFEF', dark: '#141313', purple: '#6840FF', transparent: null };
  var FALLBACK = "'Haffer VF', 'Helvetica Neue', Arial, sans-serif";

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  var EASE = {
    smooth: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    snappy: function (x) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    elastic: function (x) { return x === 0 || x === 1 ? x : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1; },
    linear: function (x) { return x; }
  };
  function hexRgb(h) { var n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, k) { var A = hexRgb(a), B = hexRgb(b); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(A[i] + (B[i] - A[i]) * k); }).join(',') + ')'; }

  function words(st) {
    var w = String(st.text || '').split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!w.length) w = ['Your words here'];
    return st.upper ? w.map(function (s) { return s.toUpperCase(); }) : w;
  }
  function step(st) { return Math.max(0.05, st.hold + st.move); }
  function loopLen(st) { return words(st).length * step(st); }
  // continuous list position at time t: holds on each word, then eases to the next
  function posAt(st, t) {
    var s = step(st), n = words(st).length, k = Math.floor(t / s), f = t - k * s;
    var p = k + EASE[st.ease](clamp((f - st.hold) / Math.max(0.01, st.move), 0, 1));
    p = ((p % n) + n) % n;
    return st.dir === 'down' ? (n - p) % n : p;
  }

  function background(x, st, W, H) {
    if (st.bg === 'transparent') { x.clearRect(0, 0, W, H); return; }
    x.fillStyle = st.bg === 'custom' ? st.bgColor : BGS[st.bg]; x.fillRect(0, 0, W, H);
    if (st.grid) {
      var g = H * st.gridSize / 100, dark = st.bg === 'dark' || st.bg === 'purple' || (st.bg === 'custom' && lum(st.bgColor) < 0.5);
      x.strokeStyle = dark ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.95)'; x.lineWidth = Math.max(1, H * 0.0035);
      var ox = (W * st.anchorX / 100) % g, oy = (H * st.anchorY / 100 - g / 2) % g;
      x.beginPath();
      for (var gx = ox; gx < W; gx += g) { x.moveTo(gx, 0); x.lineTo(gx, H); }
      for (var gy = oy; gy < H; gy += g) { x.moveTo(0, gy); x.lineTo(W, gy); }
      x.stroke();
    }
  }
  function lum(h) { var c = hexRgb(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }

  function draw(x, st, t, W, H) {
    background(x, st, W, H);
    var list = words(st), n = list.length, pos = posAt(st, t);
    var size = H * st.fontSize / 100, F = st.font && st.font.font, fam = F ? F.family : FALLBACK, tr = F ? F.track : -0.03;
    var wt = (st.font && st.font.weight) || 700; if (F && window.anvFonts) wt = anvFonts.weight(F, wt);
    var ax = W * st.anchorX / 100, ay = H * st.anchorY / 100, circle = st.mode === 'circle';
    var R = H * st.radius / 100, cx = ax - R, cy = ay; // the wheel's centre sits to the left of the pointer
    var rotSign = st.side === 'left' ? -1 : 1;
    if (st.side === 'left') cx = ax + R;
    x.textBaseline = 'middle';
    var items = [];
    for (var i = 0; i < n; i++) {
      var d = i - pos; d = ((d % n) + n) % n; if (d > n / 2) d -= n;   // distance from the active spot, wrapping round the list
      var reps = st.repeat ? [-2, -1, 0, 1, 2] : [0];
      reps.forEach(function (r) { items.push({ w: list[i], d: d + r * n }); });
    }
    // side-to-side line: words have different widths, so lay them end to end with an even gap
    var hx = null, horiz = !circle && st.orient === 'horizontal';
    if (horiz) {
      x.font = wt + ' ' + size + 'px ' + fam; if ('letterSpacing' in x) x.letterSpacing = (tr * size) + 'px';
      var k0 = Math.floor(pos), frac = pos - k0, gapPx = size * st.lineSpacing / 100 * 0.6, half = Math.ceil(n / 2) + 1;
      var wOf = function (j) { return x.measureText(list[((k0 + j) % n + n) % n]).width * (1 + (st.activeScale / 100 - 1) * 0.5); };
      hx = { 0: 0 };
      for (var j = 1; j <= half; j++) { hx[j] = hx[j - 1] + wOf(j - 1) / 2 + gapPx + wOf(j) / 2; hx[-j] = hx[-j + 1] - wOf(-j + 1) / 2 - gapPx - wOf(-j) / 2; }
      hx.shift = hx[1] * frac; hx.frac = frac;
    }
    items.forEach(function (it) {
      var d = it.d, a = 1 - Math.min(1, Math.abs(d)); // a = how "active" this word is (1 at the pointer)
      var range = circle ? st.visible / st.spacing : st.visibleLin;
      if (Math.abs(d) > range + 1) return;
      var fade = clamp(1 - Math.max(0, Math.abs(d) - range * (1 - st.fade / 100)) / Math.max(0.001, range * st.fade / 100), 0, 1);
      if (fade <= 0.002) return;
      var sz = size * (1 + (st.activeScale / 100 - 1) * a), push = size * st.push / 100 * a;
      x.save();
      x.font = wt + ' ' + sz + 'px ' + fam; if ('letterSpacing' in x) x.letterSpacing = (tr * sz) + 'px';
      var tw = x.measureText(it.w).width;
      var alignOff = st.align === 'center' ? -tw / 2 : (st.align === 'end' ? -tw : 0);
      if (circle) {
        // words sit on the wheel's rim; on a left-opening wheel they end at the rim and read towards the pointer
        if (st.side === 'left') alignOff = st.align === 'center' ? -tw / 2 : (st.align === 'end' ? 0 : -tw);
        var ang = d * st.spacing * Math.PI / 180, r = R + st.gap / 100 * size + push;
        x.translate(cx + rotSign * Math.cos(ang) * r, cy + Math.sin(ang) * r);
        if (st.follow) x.rotate(rotSign * ang);
      } else {
        var sp = size * st.lineSpacing / 100;
        if (st.orient === 'vertical') x.translate(ax + st.gap / 100 * size + push, ay + d * sp);
        else { alignOff = -tw / 2; x.translate(ax + (hx[Math.round(d + hx.frac)] || 0) - hx.shift, ay + st.gap / 100 * size); }
      }
      if (st.blur > 0 && 'filter' in x) { var b = st.blur * Math.abs(d) * (H / 1080); if (b > 0.3) x.filter = 'blur(' + Math.min(b, 30).toFixed(1) + 'px)'; }
      x.globalAlpha = fade * (st.inactiveOpacity / 100 + (1 - st.inactiveOpacity / 100) * a);
      x.fillStyle = mix(st.inactiveColor, st.activeColor, a);
      x.fillText(it.w, alignOff, 0);
      x.restore();
    });
    if (st.pointer) {
      var ps = size * 0.62 * st.pointerSize / 100, px, py = ay;
      x.save(); x.fillStyle = st.pointerColor;
      if (!circle && st.orient === 'horizontal') { px = ax; py = ay + st.gap / 100 * size - size * 0.9; x.beginPath(); x.moveTo(px - ps * 0.6, py - ps); x.lineTo(px + ps * 0.6, py - ps); x.lineTo(px, py); x.closePath(); x.fill(); }
      else {
        var dirx = st.side === 'left' && circle ? -1 : 1; px = ax;
        if (st.pointerShape === 'line') x.fillRect(px - (dirx > 0 ? ps * 0.9 : 0), py - ps * 0.07, ps * 0.9, ps * 0.14);
        else if (st.pointerShape === 'dot') { x.beginPath(); x.arc(px - dirx * ps * 0.35, py, ps * 0.32, 0, 7); x.fill(); }
        else { x.beginPath(); x.moveTo(px - dirx * ps * 0.85, py - ps * 0.55); x.lineTo(px, py); x.lineTo(px - dirx * ps * 0.85, py + ps * 0.55); x.closePath(); x.fill(); }
      }
      x.restore();
    }
  }

  // ---------- export
  var MUXER_URL = 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.min.js';
  function loadScript(url, global) {
    if (window[global]) return Promise.resolve();
    return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = url; s.onload = function () { window[global] ? ok() : fail(new Error('load')); }; s.onerror = fail; document.head.appendChild(s); });
  }
  var chan = window.MessageChannel ? new MessageChannel() : null, waiting = [];
  if (chan) chan.port1.onmessage = function () { var f = waiting.shift(); if (f) f(); };
  function yieldNow() { return new Promise(function (r) { if (chan) { waiting.push(r); chan.port2.postMessage(0); } else setTimeout(r, 0); }); }
  async function pickCodec(w, h, fps, bitrate) {
    var list = ['avc1.64002A', 'avc1.640033', 'avc1.4D002A', 'avc1.4D0033', 'avc1.640028'];
    for (var i = 0; i < list.length; i++) { try { var s = await VideoEncoder.isConfigSupported({ codec: list[i], width: w, height: h, bitrate: bitrate, framerate: fps }); if (s.supported) return list[i]; } catch (e) {} }
    return null;
  }
  function saveBlob(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  }
  function frames(st) {
    var f = FORMATS[st.format], c = document.createElement('canvas'); c.width = f[0]; c.height = f[1]; var x = c.getContext('2d');
    return function (i, fps) { x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none'; draw(x, st, i / fps, f[0], f[1]); return c; };
  }
  async function exportMp4(st, onProgress) {
    if (!window.VideoEncoder || !window.VideoFrame) throw new Error('unsupported');
    var f = FORMATS[st.format], w = f[0], h = f[1], fps = 60, bitrate = 12000000, total = Math.round(loopLen(st) * st.repeats * fps);
    var codec = await pickCodec(w, h, fps, bitrate); if (!codec) throw new Error('codec');
    await loadScript(MUXER_URL, 'Mp4Muxer');
    var render = frames(st), failed = null;
    var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory' });
    var enc = new VideoEncoder({ output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); }, error: function (e) { failed = e; } });
    enc.configure({ codec: codec, width: w, height: h, bitrate: bitrate, framerate: fps, avc: { format: 'avc' } });
    for (var i = 0; i < total; i++) {
      if (failed) throw failed;
      var fr = new VideoFrame(render(i, fps), { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      enc.encode(fr, { keyFrame: i % fps === 0 }); fr.close();
      while (enc.encodeQueueSize > 6) await yieldNow();
      if (i % 6 === 0) { onProgress(i / total); await yieldNow(); }
    }
    await enc.flush(); enc.close(); muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }

  // ---------- widget
  function Widget(root) {
    var cv = root.querySelector('[data-tw-canvas]'), stage = root.querySelector('.anv-tw__stage'), x = cv.getContext('2d');
    var status = root.querySelector('[data-tw-status]'), bar = root.querySelector('[data-tw-progress]'), scrub = root.querySelector('[data-tw-scrub]');
    var st = { mode: 'circle', format: '16x9', text: DEFAULT_WORDS.join('\n'), upper: false, font: null };
    // read every control's starting value from the page, so the HTML is the single source of defaults
    Array.prototype.forEach.call(root.querySelectorAll('[data-tw-opt]'), function (el) { read(el); });
    Array.prototype.forEach.call(root.querySelectorAll('[data-tw-pick].is--on'), function (b) { var p = b.getAttribute('data-tw-pick').split(':'); st[p[0]] = p[1]; });
    function read(el) {
      var k = el.getAttribute('data-tw-opt');
      if (el.type === 'checkbox') st[k] = el.checked;
      else if (el.type === 'range' || el.type === 'number' || el.hasAttribute('data-num')) st[k] = parseFloat(el.value);
      else st[k] = el.value;
    }
    var playing = true, t = 0, last = 0;
    function size() {
      var f = FORMATS[st.format], dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 700;
      stage.setAttribute('data-format', st.format); stage.style.aspectRatio = f[0] + ' / ' + f[1];
      cv.width = Math.round(cw * dpr); cv.height = Math.round(cw * dpr * f[1] / f[0]);
    }
    function lenLabel() {
      var L = loopLen(st), el = root.querySelector('[data-tw-len]');
      el.textContent = (Math.round(L * st.repeats * 10) / 10) + ' s';
      root.querySelector('[data-tw-count]').textContent = words(st).length + ' words';
    }
    function showMode() {
      Array.prototype.forEach.call(root.querySelectorAll('[data-tw-only]'), function (el) { el.hidden = el.getAttribute('data-tw-only') !== st.mode; });
      stage.classList.toggle('is--alpha', st.bg === 'transparent');
      root.querySelector('.anv-alpha__fmt').hidden = st.bg !== 'transparent';
      root.querySelector('[data-tw-bgcustom]').hidden = st.bg !== 'custom';
      root.querySelector('[data-tw-export]').textContent = st.bg === 'transparent' ? 'Download transparent video ↓' : 'Download video (MP4) ↓';
    }
    function tick() {
      if (!cv.isConnected) return;
      var now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      var L = loopLen(st);
      if (playing) { t = (t + dt) % (L || 1); scrub.value = Math.round(t / L * 1000); }
      var f = FORMATS[st.format], k = cv.width / f[0];
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, k, 0, 0); x.filter = 'none';
      draw(x, st, t, f[0], f[1]);
      requestAnimationFrame(tick);
    }
    size(); lenLabel(); showMode(); requestAnimationFrame(tick);
    window.addEventListener('resize', size);
    var fontEl = root.querySelector('[data-font]');
    if (fontEl) loadScript('/js/anvora-fonts.js?v=0f7895bd', 'anvFonts').then(function () { anvFonts.bind(fontEl, 'poppins', function (v) { st.font = v; }); });

    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el === scrub) { playing = false; root.querySelector('[data-tw-play]').textContent = 'Play'; t = el.value / 1000 * loopLen(st); return; }
      if (el.hasAttribute('data-tw-text')) { st.text = el.value; t = 0; lenLabel(); return; }
      var k = el.getAttribute('data-tw-opt'); if (!k) return;
      read(el);
      // keep the slider and its number box in step
      Array.prototype.forEach.call(root.querySelectorAll('[data-tw-opt="' + k + '"]'), function (o) { if (o !== el && o.type !== 'checkbox') o.value = el.value; });
      if (k === 'hold' || k === 'move' || k === 'repeats') lenLabel();
      if (k === 'bg') showMode();
    });
    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.hasAttribute('data-tw-format')) { st.format = el.value; size(); }
      if (el.getAttribute('data-tw-opt') === 'bg') showMode();
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      var pk = b.getAttribute('data-tw-pick');
      if (pk) {
        var gv = pk.split(':');
        Array.prototype.forEach.call(root.querySelectorAll('[data-tw-pick^="' + gv[0] + ':"]'), function (o) { o.classList.toggle('is--on', o === b); });
        st[gv[0]] = gv[1];
        if (gv[0] === 'mode') { showMode(); applyModeDefaults(); }
        return;
      }
      if (b.hasAttribute('data-tw-play')) { playing = !playing; b.textContent = playing ? 'Pause' : 'Play'; last = 0; }
      if (b.hasAttribute('data-tw-example')) { var ta = root.querySelector('[data-tw-text]'); ta.value = DEFAULT_WORDS.join('\n'); st.text = ta.value; lenLabel(); }
      if (b.hasAttribute('data-tw-export')) doExport(b);
    });
    function setOpt(k, v) { st[k] = v; Array.prototype.forEach.call(root.querySelectorAll('[data-tw-opt="' + k + '"]'), function (o) { o.value = v; }); }
    function applyModeDefaults() {  // sensible starting points when switching layout; every value can still be changed
      if (st.mode === 'line') { setOpt('anchorX', st.orient === 'horizontal' ? 50 : 38); setOpt('align', st.orient === 'horizontal' ? 'center' : 'start'); }
      else { setOpt('anchorX', 40); setOpt('align', 'start'); }
    }
    root.querySelector('[data-tw-opt="orient"]') && root.querySelector('[data-tw-opt="orient"]').addEventListener('change', applyModeDefaults);

    function doExport(b) {
      if (b.disabled) return;
      var label = b.textContent, f = FORMATS[st.format], t0 = performance.now(), snap = Object.assign({}, st), secs = Math.round(loopLen(snap) * snap.repeats * 100) / 100;
      b.disabled = true;
      if (snap.bg === 'transparent') {
        var kind = root.querySelector('[data-alpha-format]').value;
        status.textContent = kind === 'png' ? 'Saving every frame as a transparent PNG (30 per second)…' : 'Making a transparent WebM video (30 fps)…';
        loadScript('/js/anvora-export.js?v=15ecaae5', 'anvExport').then(function () {
          return anvExport.run({ kind: kind, w: f[0], h: f[1], seconds: secs, render: frames(snap), prefix: 'anvora-text-carousel',
            onProgress: function (p) { b.textContent = 'Making transparent file… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; } });
        }).then(function (res) {
          saveBlob(res.blob, 'anvora-text-carousel-' + snap.format + '-transparent.' + res.ext);
          var mb = Math.round(res.blob.size / 1048576 * 10) / 10;
          status.textContent = res.ext === 'zip' ? 'Saved ' + res.frames + ' transparent PNG frames (' + mb + ' MB ZIP). Unzip and import them as an image sequence.' : 'Saved a transparent WebM: ' + secs + ' s, 30 fps, ' + mb + ' MB.';
        }, function (e) {
          status.textContent = (e && /webm-unsupported/.test(e.message)) ? 'This browser can’t make transparent WebM videos. Choose “PNG frames (.zip)” instead.' : 'Couldn’t make the transparent file. Please try “PNG frames (.zip)” or the latest Chrome.';
        }).then(function () { b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; });
        return;
      }
      b.textContent = 'Making video… 0%'; status.textContent = 'Drawing every frame at ' + f[0] + '×' + f[1] + ', 60 fps…';
      exportMp4(snap, function (p) { b.textContent = 'Making video… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; })
        .then(function (blob) {
          saveBlob(blob, 'anvora-text-carousel-' + snap.format + '.mp4');
          status.textContent = 'Saved: ' + secs + ' s, ' + f[0] + '×' + f[1] + ', 60 fps, ' + Math.round(blob.size / 1048576 * 10) / 10 + ' MB. Made in ' + Math.round((performance.now() - t0) / 1000) + ' s. It loops seamlessly.';
        }, function () { status.textContent = 'This browser can’t make MP4 videos here. Please use the latest Chrome or Edge on a computer.'; })
        .then(function () { b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; });
    }
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-tw]:not([data-tw-init])'), function (el) { el.setAttribute('data-tw-init', '1'); Widget(el); }); }
  window.anvTW = { init: init, draw: draw };
  init();
})();
