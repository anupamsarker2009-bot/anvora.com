/* Anvora momentum push transition: the first scene speeds up as it slides away, a hard cut lands at full speed,
   and the second scene arrives already moving the same way, then slows to a stop. Like the scene changes in
   SaaS product videos. Canvas 2D; photos and videos never leave the browser; frame-by-frame MP4 export. */
(function () {
  if (window.anvPP) return;
  var FORMATS = { '16x9': [1920, 1080], '9x16': [1080, 1920], '1x1': [1080, 1080], '4x5': [1080, 1350] };
  // fitted to the reference frame by frame: 4.5% of the width over 0.78 s easing in (power 3.3), hard cut,
  // then 8.8% over 1.08 s easing out (power 5), so the second scene arrives about twice as fast as the first left
  var PRESETS = {
    reference: { outDist: 4.5, outDur: 0.78, outCurve: 3.3, inDist: 8.8, inDur: 1.08, inCurve: 5, blur: 0, cutFade: 0, zoomOut: 0, zoomIn: 0 },
    matched: { outDist: 8, outDur: 0.6, outCurve: 3, inDist: 10, inDur: 1, inCurve: 4, blur: 0, cutFade: 0, zoomOut: 0, zoomIn: 0 },
    whip: { outDist: 30, outDur: 0.35, outCurve: 3, inDist: 30, inDur: 0.65, inCurve: 5, blur: 70, cutFade: 0, zoomOut: 0, zoomIn: 0 },
    drift: { outDist: 2, outDur: 1.2, outCurve: 1.6, inDist: 5, inDur: 1.6, inCurve: 3, blur: 0, cutFade: 2, zoomOut: 1.5, zoomIn: 2 }
  };
  var DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

  // ---------- the motion: one push = outgoing ease-in, cut, incoming ease-out
  function cutTime(st) { return st.holdA + st.outDur; }
  function total(st) { var one = st.outDur + st.inDur; return st.holdA + one + st.holdB + (st.back ? one + st.holdEnd : 0); }
  // what is on screen at time t: scene index, offset along the move (fraction of the frame), speed, zoom
  function sceneAt(st, t) {
    var d = DIRS[st.dir] || DIRS.left, s1 = st.holdA, s2 = st.holdA + st.outDur + st.inDur + st.holdB;
    var start = s1, from = 0, to = 1;
    if (st.back && t >= s2) { start = s2; from = 1; to = 0; if (st.backDir === 'reverse') d = [-d[0], -d[1]]; }
    var c = start + st.outDur, oD = st.outDist / 100, iD = st.inDist / 100, p = Math.max(1, st.outCurve), q = Math.max(1, st.inCurve);
    if (t < start) return { i: from, o: 0, v: 0, z: 0, d: d, cut: c };
    if (t < c) {
      var u = (t - start) / st.outDur;
      return { i: from, o: oD * Math.pow(u, p), v: oD * p * Math.pow(u, p - 1) / st.outDur, z: st.zoomOut / 100 * Math.pow(u, p), d: d, cut: c, out: true };
    }
    if (t < c + st.inDur) {
      var w = (t - c) / st.inDur, r = 1 - w;
      return { i: to, o: -iD * Math.pow(r, q), v: iD * q * Math.pow(r, q - 1) / st.inDur, z: st.zoomIn / 100 * Math.pow(r, q), d: d, cut: c, since: t - c,
        prev: { i: from, o: oD + oD * p / st.outDur * (t - c), v: oD * p / st.outDur, z: st.zoomOut / 100, d: d } };  // the old scene carried on, for the cross-fade
    }
    return { i: to, o: 0, v: 0, z: 0, d: d, cut: c };
  }
  function speeds(st) { return { out: st.outDist * st.outCurve / st.outDur, inn: st.inDist * st.inCurve / st.inDur }; }

  // ---------- media
  function edgeColours(el, w, h) {   // the average colour along each edge, used to fill the gap a moving scene leaves
    var c = document.createElement('canvas'), n = 64; c.width = n; c.height = n;
    var x = c.getContext('2d', { willReadFrequently: true }), res = {};
    try { x.drawImage(el, 0, 0, n, n); } catch (e) { return { l: '#000', r: '#000', t: '#000', b: '#000' }; }
    var D = x.getImageData(0, 0, n, n).data;
    function avg(x0, y0, x1, y1) {
      var r = 0, g = 0, b = 0, k = 0;
      for (var y = y0; y < y1; y++) for (var xx = x0; xx < x1; xx++) { var i = (y * n + xx) * 4; r += D[i]; g += D[i + 1]; b += D[i + 2]; k++; }
      return 'rgb(' + Math.round(r / k) + ',' + Math.round(g / k) + ',' + Math.round(b / k) + ')';
    }
    res.l = avg(0, 0, 2, n); res.r = avg(n - 2, 0, n, n); res.t = avg(0, 0, n, 2); res.b = avg(0, n - 2, n, n);
    return res;
  }
  function loadMedia(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file);
      if (/^video\//.test(file.type)) {
        var vd = document.createElement('video'); vd.muted = true; vd.loop = true; vd.playsInline = true; vd.preload = 'auto';
        vd.onloadeddata = function () { ok({ kind: 'video', el: vd, w: vd.videoWidth, h: vd.videoHeight, dur: vd.duration || 1, name: file.name, edge: edgeColours(vd) }); };
        vd.onerror = function () { fail(); }; vd.src = url; vd.load();
      } else {
        var img = new Image();
        img.onload = function () {
          var k = Math.min(1, 2560 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url); ok({ kind: 'image', el: c, w: c.width, h: c.height, name: file.name, edge: edgeColours(c) });
        };
        img.onerror = function () { URL.revokeObjectURL(url); fail(); }; img.src = url;
      }
    });
  }
  // two built-in scenes in the style of the reference (our own words and shapes), drawn for the chosen frame size
  function rr(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
  function sample(which, fmt) {
    var f = FORMATS[fmt] || FORMATS['16x9'], W = f[0], H = f[1], c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), S = Math.min(W, H) / 1080, port = H > W * 1.1, SERIF = 'Georgia,"Times New Roman",serif';
    var DARK = '#1a2605', CREAM = '#ecebe3', INK = '#20290c';
    if (which === 0) {
      x.fillStyle = DARK; x.fillRect(0, 0, W, H);
      var fs = 64 * S * (port ? 1.1 : 1), tx = port ? W * 0.1 : W * 0.09, ty = port ? H * 0.2 : H * 0.44;
      x.fillStyle = '#ecebe3'; x.font = fs + 'px ' + SERIF; x.textBaseline = 'top';
      ['Anvora turns attention', 'into paying customers.'].forEach(function (l, i) { x.fillText(l, tx, ty + i * fs * 1.25); });
      // a small dashboard card
      var cw = port ? W * 0.8 : W * 0.42, ch = cw * 0.92, cx = port ? W * 0.1 : W * 0.5, cy = port ? H * 0.38 : (H - ch) / 2, u = cw / 800;
      x.fillStyle = '#e9e8df'; rr(x, cx, cy, cw, ch, 10 * u); x.fill();
      x.fillStyle = INK; x.font = 'bold ' + 22 * u + 'px Arial,sans-serif'; x.fillText('Anvora · Growth', cx + 34 * u, cy + 30 * u);
      x.fillStyle = 'rgba(32,41,12,.12)'; x.fillRect(cx, cy + 78 * u, cw, 2 * u);
      [['Leads', '128'], ['Calls booked', '34'], ['Won', '12']].forEach(function (k, i) {
        var bx = cx + 34 * u + i * 250 * u;
        x.fillStyle = 'rgba(32,41,12,.55)'; x.font = 16 * u + 'px Arial,sans-serif'; x.fillText(k[0].toUpperCase(), bx, cy + 112 * u);
        x.fillStyle = INK; x.font = 54 * u + 'px ' + SERIF; x.fillText(k[1], bx, cy + 140 * u);
      });
      x.fillStyle = 'rgba(32,41,12,.12)'; x.fillRect(cx, cy + 232 * u, cw, 2 * u);
      for (var i = 0; i < 4; i++) {
        var ry = cy + 270 * u + i * 104 * u;
        x.fillStyle = INK; x.beginPath(); x.arc(cx + 50 * u, ry + 22 * u, 16 * u, 0, 7); x.fill();
        x.fillStyle = 'rgba(32,41,12,.75)'; rr(x, cx + 90 * u, ry + 8 * u, (260 + (i * 97) % 200) * u, 14 * u, 7 * u); x.fill();
        x.fillStyle = 'rgba(32,41,12,.25)'; rr(x, cx + 90 * u, ry + 34 * u, (180 + (i * 53) % 160) * u, 10 * u, 5 * u); x.fill();
        x.fillStyle = 'rgba(32,41,12,.12)'; rr(x, cx + cw - 170 * u, ry + 10 * u, 130 * u, 30 * u, 15 * u); x.fill();
      }
    } else {
      x.fillStyle = CREAM; x.fillRect(0, 0, W, H);
      S *= 1.45;   // the cards fill about half the frame, like the example
      var bw = 420 * S, bh = 120 * S, ox = port ? W * 0.12 : W * 0.06, oy = port ? H * 0.36 : H * 0.36;
      [['Ad accounts', 0], ['Analytics', 1], ['CRM', 2]].forEach(function (k, i) {
        var X = ox + i * 64 * S, Y = oy + i * 92 * S;
        x.fillStyle = 'rgba(32,41,12,.08)'; rr(x, X - 7 * S, Y - 7 * S, bw + 14 * S, bh + 14 * S, 18 * S); x.fill();
        x.fillStyle = '#f6f5ef'; rr(x, X, Y, bw, bh, 12 * S); x.fill();
        x.strokeStyle = 'rgba(32,41,12,.2)'; x.lineWidth = 2 * S; x.stroke();
        x.fillStyle = INK; rr(x, X + 10 * S, Y + 10 * S, bh - 20 * S, bh - 20 * S, 8 * S); x.fill();
        x.strokeStyle = '#ecebe3'; x.lineWidth = 5 * S; var m = X + 10 * S + (bh - 20 * S) / 2, n = Y + bh / 2;
        if (k[1] === 0) { x.beginPath(); x.moveTo(m - 22 * S, n + 18 * S); x.lineTo(m - 4 * S, n - 4 * S); x.lineTo(m + 8 * S, n + 8 * S); x.lineTo(m + 24 * S, n - 16 * S); x.stroke(); }
        else if (k[1] === 1) { for (var j = 0; j < 4; j++) { x.beginPath(); x.moveTo(m - 18 * S + j * 12 * S, n + 20 * S); x.lineTo(m - 18 * S + j * 12 * S, n + 20 * S - (12 + j * 9) * S); x.stroke(); } }
        else { x.beginPath(); x.ellipse(m, n - 14 * S, 22 * S, 8 * S, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(m - 22 * S, n - 14 * S); x.lineTo(m - 22 * S, n + 16 * S); x.moveTo(m + 22 * S, n - 14 * S); x.lineTo(m + 22 * S, n + 16 * S); x.stroke(); x.beginPath(); x.ellipse(m, n + 16 * S, 22 * S, 8 * S, 0, 0, Math.PI); x.stroke(); }
        x.fillStyle = INK; x.font = 26 * S + 'px ' + SERIF; x.textBaseline = 'top'; x.fillText(k[0], X + bh + 8 * S, Y + 22 * S);
        for (var e = 0; e < 3; e++) { x.fillStyle = 'rgba(32,41,12,' + (0.85 - e * 0.2) + ')'; x.beginPath(); x.arc(X + bh + 26 * S + e * 44 * S, Y + 82 * S, 15 * S, 0, 7); x.fill(); }
      });
      x.fillStyle = INK; x.font = 58 * S + 'px ' + SERIF; x.textBaseline = 'top';
      var hx = port ? W * 0.12 : W * 0.56, hy = port ? H * 0.16 : H * 0.4;
      ['Every channel,', 'one view.'].forEach(function (l, i) { x.fillText(l, hx, hy + i * 70 * S); });
    }
    return { kind: 'image', el: c, w: W, h: H, name: which ? 'Sample 2' : 'Sample 1', sample: true, edge: edgeColours(c) };
  }

  // ---------- drawing
  function drawScene(x, W, H, m, sc, st, alpha) {
    var D = sc.d, ox = D[0] * sc.o * W, oy = D[1] * sc.o * H;
    // cover-fit the media into the frame
    var ca = W / H, ma = m.w / m.h, sw = m.w, sh = m.h, sx = 0, sy = 0;
    if (ma > ca) { sw = m.h * ca; sx = (m.w - sw) / 2; } else { sh = m.w / ca; sy = (m.h - sh) / 2; }
    var base = 1;
    if (st.edge === 'zoom') base = 1 + 2 * Math.max(st.outDist, st.inDist) / 100;
    var s = base * (1 + sc.z), dw = W * s, dh = H * s, dx = (W - dw) / 2 + ox, dy = (H - dh) / 2 + oy;
    x.globalAlpha = alpha;
    if (st.edge === 'auto' || st.edge === 'color') {
      // the gap opens on the side the scene moves away from
      var side = Math.abs(D[0]) ? (D[0] * sc.o < 0 ? 'r' : 'l') : (D[1] * sc.o < 0 ? 'b' : 't');
      x.fillStyle = st.edge === 'color' ? st.edgeColor : (m.edge ? m.edge[side] : '#000');
      x.fillRect(0, 0, W, H);
    }
    x.drawImage(m.el, sx, sy, sw, sh, dx, dy, dw, dh);
    if (st.edge === 'extend') {   // stretch the outermost pixels into the gap
      var kx = sw / dw, ky = sh / dh;
      if (dx > 0) x.drawImage(m.el, sx, sy, Math.max(1, kx), sh, 0, dy, dx + 1, dh);
      if (dx + dw < W) x.drawImage(m.el, sx + sw - Math.max(1, kx), sy, Math.max(1, kx), sh, dx + dw - 1, dy, W - dx - dw + 1, dh);
      if (dy > 0) x.drawImage(m.el, sx, sy, sw, Math.max(1, ky), dx, 0, dw, dy + 1);
      if (dy + dh < H) x.drawImage(m.el, sx, sy + sh - Math.max(1, ky), sw, Math.max(1, ky), dx, dy + dh - 1, dw, H - dy - dh + 1);
    }
    x.globalAlpha = 1;
  }
  // motion blur: average a few copies spread along the move over the shutter time
  function drawBlurred(x, W, H, m, sc, st, fps, alpha) {
    var spread = sc.v * (st.blur / 100) / fps, n = spread * Math.max(W, H) > 1.5 ? Math.min(16, 4 + Math.round(spread * Math.max(W, H) / 6)) : 1;
    if (n === 1) { drawScene(x, W, H, m, sc, st, alpha); return; }
    for (var k = 0; k < n; k++) {
      var f = k / (n - 1) - 0.5, s2 = { o: sc.o - f * spread, z: sc.z, d: sc.d };
      drawScene(x, W, H, m, s2, st, alpha / (k + 1));   // running average
    }
  }
  function render(x, W, H, st, media, t, fps) {
    var sc = sceneAt(st, t);
    x.clearRect(0, 0, W, H);
    var fade = st.cutFade / (st.fps || 30);
    if (sc.prev && fade > 0 && sc.since < fade) {
      drawBlurred(x, W, H, media[sc.prev.i], sc.prev, st, fps, 1);
      drawBlurred(x, W, H, media[sc.i], sc, st, fps, sc.since / fade);
    } else drawBlurred(x, W, H, media[sc.i], sc, st, fps, 1);
    return sc;
  }

  // ---------- export (same pipeline as the other transitions)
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
  function seek(vd, t) {
    return new Promise(function (ok) {
      t = vd.duration ? t % vd.duration : 0;
      if (Math.abs(vd.currentTime - t) < 0.001) return ok();
      var done = false; function fin() { if (!done) { done = true; vd.removeEventListener('seeked', fin); ok(); } }
      vd.addEventListener('seeked', fin); vd.currentTime = t; setTimeout(fin, 1500);
    });
  }
  function mediaTime(st, i, t) { return i === 1 && st.bStart ? Math.max(0, t - cutTime(st)) : t; }
  async function exportMp4(st, media, onProgress) {
    if (!window.VideoEncoder || !window.VideoFrame) throw new Error('unsupported');
    var f = FORMATS[st.format], w = f[0], h = f[1], fps = st.fps, bitrate = fps > 30 ? 20000000 : 14000000, n = Math.round(total(st) * fps);
    var codec = await pickCodec(w, h, fps, bitrate); if (!codec) throw new Error('codec');
    await loadScript(MUXER_URL, 'Mp4Muxer');
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'), failed = null;
    var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory' });
    var enc = new VideoEncoder({ output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); }, error: function (e) { failed = e; } });
    enc.configure({ codec: codec, width: w, height: h, bitrate: bitrate, framerate: fps, avc: { format: 'avc' } });
    for (var i = 0; i < n; i++) {
      if (failed) throw failed;
      var t = i / fps;
      for (var k = 0; k < 2; k++) if (media[k].kind === 'video') await seek(media[k].el, mediaTime(st, k, t));
      render(x, w, h, st, media, t, fps);
      var fr = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      enc.encode(fr, { keyFrame: i % fps === 0 }); fr.close();
      while (enc.encodeQueueSize > 6) await yieldNow();
      if (i % 4 === 0) { onProgress(i / n); await yieldNow(); }
    }
    await enc.flush(); enc.close(); muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }

  // ---------- widget
  function Widget(root) {
    var cv = root.querySelector('[data-pp-canvas]'), stage = root.querySelector('.anv-pp__stage'), x = cv.getContext('2d');
    var graph = root.querySelector('[data-pp-graph]'), gx = graph.getContext('2d');
    var status = root.querySelector('[data-pp-status]'), bar = root.querySelector('[data-pp-progress]'), scrub = root.querySelector('[data-pp-scrub]');
    var st = { format: '16x9' }, media = [sample(0, '16x9'), sample(1, '16x9')];
    function all(k) { return root.querySelectorAll('[data-pp-opt="' + k + '"]'); }
    function read(el) {
      var k = el.getAttribute('data-pp-opt');
      if (el.type === 'checkbox') st[k] = el.checked;
      else if (el.type === 'range' || el.type === 'number' || el.hasAttribute('data-num')) { var v = parseFloat(el.value); if (isFinite(v)) st[k] = v; }
      else st[k] = el.value;
    }
    Array.prototype.forEach.call(root.querySelectorAll('[data-pp-opt]'), read);
    function setOpt(k, v) { st[k] = v; Array.prototype.forEach.call(all(k), function (o) { if (o.type === 'checkbox') o.checked = !!v; else o.value = v; }); }
    function setThumb(i) {
      var box = root.querySelector('[data-pp-drop="' + i + '"]'), m = media[i], im = box.querySelector('img');
      var c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * m.h / m.w);
      try { c.getContext('2d').drawImage(m.el, 0, 0, c.width, c.height); im.src = c.toDataURL('image/jpeg', 0.7); } catch (e) {}
      box.classList.add('has--img'); box.querySelector('[data-pp-name]').textContent = (m.kind === 'video' ? '▶ ' : '') + m.name;
    }
    setThumb(0); setThumb(1);
    var playing = true, t = 0, last = 0;
    function size() {
      var f = FORMATS[st.format], dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 700;
      stage.setAttribute('data-format', st.format); stage.style.aspectRatio = f[0] + ' / ' + f[1];
      cv.width = Math.round(Math.min(cw * dpr, f[0])); cv.height = Math.round(cv.width * f[1] / f[0]);
      media.forEach(function (m, i) { if (m.sample) { media[i] = sample(i, st.format); setThumb(i); } });
      var gw = graph.clientWidth || 400; graph.width = Math.round(gw * dpr); graph.height = Math.round(graph.width * 0.32);
    }
    function info() {
      root.querySelector('[data-pp-len]').textContent = (Math.round(total(st) * 100) / 100) + ' s';
      var sp = speeds(st), r = sp.inn / (sp.out || 1);
      root.querySelector('[data-pp-speed]').textContent = 'Leaving at ' + sp.out.toFixed(1) + '% of the frame per second, arriving at ' + sp.inn.toFixed(1) + '%/s (' + r.toFixed(2) + '× faster).';
    }
    // position against time: the outgoing scene rises to the cut, the incoming one settles from the other side
    function drawGraph(tt) {
      var W = graph.width, H = graph.height, T = total(st), pad = 8 * (W / 400), mx = 0;
      for (var i = 0; i <= 300; i++) mx = Math.max(mx, Math.abs(sceneAt(st, i / 300 * T).o));
      mx = mx || 0.01;
      gx.clearRect(0, 0, W, H);
      gx.strokeStyle = 'rgba(128,128,128,.35)'; gx.lineWidth = 1; gx.beginPath(); gx.moveTo(0, H / 2); gx.lineTo(W, H / 2); gx.stroke();
      [cutTime(st), st.back ? st.holdA + 2 * st.outDur + st.inDur + st.holdB : -1].forEach(function (c) {
        if (c < 0) return; var X = c / T * W; gx.setLineDash([4, 4]); gx.strokeStyle = 'rgba(200,60,60,.7)'; gx.beginPath(); gx.moveTo(X, 0); gx.lineTo(X, H); gx.stroke(); gx.setLineDash([]);
      });
      gx.lineWidth = 2 * (W / 400);
      var prevI = null;
      for (var j = 0; j <= 400; j++) {
        var tt2 = j / 400 * T, s = sceneAt(st, tt2), X = j / 400 * W, Y = H / 2 - s.o / mx * (H / 2 - pad);
        if (s.i !== prevI) { if (prevI !== null) gx.stroke(); gx.beginPath(); gx.strokeStyle = s.i ? '#6840ff' : '#c6f432'; gx.moveTo(X, Y); prevI = s.i; } else gx.lineTo(X, Y);
      }
      gx.stroke();
      var px = tt / T * W; gx.fillStyle = 'rgba(128,128,128,.9)'; gx.fillRect(px - 1, 0, 2, H);
    }
    function tick() {
      if (!cv.isConnected) return;
      var now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      var T = total(st);
      if (playing) { t = (t + dt) % T; scrub.value = Math.round(t / T * 1000); }
      drawAt(t);
      requestAnimationFrame(tick);
    }
    function drawAt(tt) {
      render(x, cv.width, cv.height, st, media, tt, 60);
      drawGraph(tt);
      root.querySelector('[data-pp-time]').textContent = tt.toFixed(2) + ' s · frame ' + Math.floor(tt * (st.fps || 30));
    }
    root._anvDraw = drawAt;   // lets tests draw an exact moment
    root._anvState = st;
    size(); info(); requestAnimationFrame(tick);
    window.addEventListener('resize', size);

    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el === scrub) { pause(); t = el.value / 1000 * total(st); return; }
      var k = el.getAttribute('data-pp-opt'); if (!k) return;
      read(el);
      Array.prototype.forEach.call(all(k), function (o) { if (o !== el && o.type !== 'checkbox') o.value = el.value; });
      if (k !== 'preset' && k in PRESETS.reference) { root.querySelector('[data-pp-opt="preset"]').value = 'custom'; }
      if (k === 'back') root.querySelector('[data-pp-backonly]').hidden = !st.back;
      if (k === 'edge') root.querySelector('[data-pp-edgecustom]').hidden = st.edge !== 'color';
      if (k === 'preset' && PRESETS[st.preset]) { var P = PRESETS[st.preset]; Object.keys(P).forEach(function (q) { setOpt(q, P[q]); }); }
      info();
    });
    function pause() { playing = false; root.querySelector('[data-pp-play]').textContent = 'Play'; }
    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.hasAttribute('data-pp-format')) { st.format = el.value; size(); }
      if (el.hasAttribute('data-pp-file') && el.files[0]) use(+el.getAttribute('data-pp-file'), el.files[0]);
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-pp-play')) { playing = !playing; b.textContent = playing ? 'Pause' : 'Play'; last = 0; media.forEach(function (m) { if (m.kind === 'video') playing ? m.el.play().catch(function () {}) : m.el.pause(); }); }
      if (b.hasAttribute('data-pp-swap')) { media.reverse(); setThumb(0); setThumb(1); }
      if (b.hasAttribute('data-pp-replay')) { t = 0; playing = true; root.querySelector('[data-pp-play]').textContent = 'Pause'; }
      if (b.hasAttribute('data-pp-cut')) { pause(); t = Math.max(0, cutTime(st) - 0.25); scrub.value = Math.round(t / total(st) * 1000); }
      if (b.hasAttribute('data-pp-step')) { pause(); var fps = st.fps || 30; t = Math.min(total(st), Math.max(0, (Math.round(t * fps) + (+b.getAttribute('data-pp-step'))) / fps)); scrub.value = Math.round(t / total(st) * 1000); }
      if (b.hasAttribute('data-pp-match')) {
        var v = speeds(st).out, d = Math.round(v * st.inDur / st.inCurve * 100) / 100;
        setOpt('inDist', Math.min(60, d)); root.querySelector('[data-pp-opt="preset"]').value = 'custom'; info();
        status.textContent = 'The second scene now arrives at the same speed the first one left: ' + v.toFixed(1) + '% of the frame per second.';
      }
      if (b.hasAttribute('data-pp-export')) doExport(b);
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-pp-drop]'), function (d) {
      d.addEventListener('dragover', function (e) { e.preventDefault(); d.classList.add('is--over'); });
      d.addEventListener('dragleave', function () { d.classList.remove('is--over'); });
      d.addEventListener('drop', function (e) { e.preventDefault(); d.classList.remove('is--over'); var f = e.dataTransfer.files[0]; if (f) use(+d.getAttribute('data-pp-drop'), f); });
    });
    function use(i, file) {
      status.textContent = 'Opening ' + file.name + '…';
      loadMedia(file).then(function (m) {
        var old = media[i]; if (old.kind === 'video') { old.el.pause(); URL.revokeObjectURL(old.el.src); }
        media[i] = m; setThumb(i);
        if (m.kind === 'video') { m.el.play().catch(function () {}); status.textContent = 'Video ' + (i + 1) + ' added (' + Math.round(m.dur * 10) / 10 + ' s). It keeps playing through the move; the download is silent.'; }
        else status.textContent = 'Photo ' + (i + 1) + ' added.';
      }, function () { status.textContent = 'That file couldn’t be opened. Please choose a JPG, PNG or WebP image, or an MP4 or WebM video.'; });
    }
    function doExport(b) {
      if (b.disabled) return;
      var label = b.textContent, f = FORMATS[st.format], t0 = performance.now(), snap = Object.assign({}, st), secs = Math.round(total(snap) * 100) / 100;
      var mm = media.map(function (m) { return m.sample ? sample(media.indexOf(m), snap.format) : m; });
      b.disabled = true; playing = false; media.forEach(function (m) { if (m.kind === 'video') m.el.pause(); });
      b.textContent = 'Making video… 0%'; status.textContent = 'Drawing every frame at ' + f[0] + '×' + f[1] + ', ' + snap.fps + ' fps…';
      exportMp4(snap, mm, function (p) { b.textContent = 'Making video… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; })
        .then(function (blob) {
          saveBlob(blob, 'anvora-momentum-push-' + snap.format + '.mp4');
          status.textContent = 'Saved: ' + secs + ' s, ' + f[0] + '×' + f[1] + ', ' + snap.fps + ' fps, ' + Math.round(blob.size / 1048576 * 10) / 10 + ' MB. Made in ' + Math.round((performance.now() - t0) / 1000) + ' s.';
        }, function () { status.textContent = 'This browser can’t make MP4 videos here. Please use the latest Chrome or Edge on a computer.'; })
        .then(function () { b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; playing = true; root.querySelector('[data-pp-play]').textContent = 'Pause'; media.forEach(function (m) { if (m.kind === 'video') m.el.play().catch(function () {}); }); });
    }
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-pp]:not([data-pp-init])'), function (el) { el.setAttribute('data-pp-init', '1'); Widget(el); }); }
  window.anvPP = { init: init, _sceneAt: sceneAt };
  init();
})();
