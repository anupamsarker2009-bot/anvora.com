/* Anvora roadmap animation: rounded "pill" steps that appear one after another, type in their text and
   are joined by elbow connector lines, while the view glides to keep the roadmap centred. 2D canvas;
   every size, colour and timing is a precise setting; MP4 or transparent export. */
(function () {
  if (window.anvRM) return;
  var FORMATS = { '9x16': [1080, 1920], '16x9': [1920, 1080], '1x1': [1080, 1080], '4x5': [1080, 1350] };
  var DEFAULT_STEPS = ['what to learn', 'what to practice', 'when you’re ready'];
  var THEMES = { green: '#2F9A5F', purple: '#6840FF', blue: '#2F6FE0', orange: '#EE6A2C', pink: '#E8467E', mono: '#3A3A3A' };
  var FALLBACK = "'Haffer VF', 'Helvetica Neue', Arial, sans-serif";

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function c01(x) { return clamp(x, 0, 1); }
  var EASE = {
    smooth: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    out: function (x) { return 1 - Math.pow(1 - x, 3); },
    back: function (x) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    linear: function (x) { return x; }
  };
  function rgb(h) { var n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mixc(a, b, k) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * k; }); }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')'; }
  var WHITE = [255, 255, 255], BLACK = [8, 14, 11], NEUTRAL = [[233, 235, 226], [247, 247, 242]];

  // colours of one pill: light (pale tint), dark (deep gradient) or neutral (warm grey)
  function look(st, kind) {
    var A = rgb(st.accent);
    if (kind === 'dark') return { g0: A, g1: mixc(A, BLACK, 0.62), text: WHITE, icon: [230, 255, 240], border: null };
    if (kind === 'neutral') return { g0: NEUTRAL[0], g1: NEUTRAL[1], text: mixc(A, BLACK, 0.82), icon: mixc(A, BLACK, 0.7), border: mixc(A, WHITE, 0.75) };
    return { g0: mixc(A, WHITE, 0.55), g1: mixc(A, WHITE, 0.86), text: mixc(A, BLACK, 0.75), icon: mixc(A, BLACK, 0.55), border: mixc(A, WHITE, 0.7) };
  }
  function kindOf(st, i, n) {
    var p = st.pattern;
    if (p === 'light' || p === 'dark' || p === 'neutral') return p;
    if (p === 'alt') return i % 2 ? 'dark' : 'light';
    if (p === 'last') return i === n - 1 ? 'dark' : 'light';
    return ['light', 'dark', 'neutral'][i % 3];   // like the reference
  }
  function steps(st) {
    var s = String(st.text || '').split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    return s.length ? s : ['your first step'];
  }

  // ---------- layout (in frame pixels, before the camera)
  function layout(x, st, W, H) {
    var list = steps(st), n = list.length, base = Math.min(W, H), ph = base * st.pillH / 100;
    var F = st.font && st.font.font, fam = F ? F.family : FALLBACK, tr = F ? F.track : -0.02;
    var wt = (st.font && st.font.weight) || 500; if (F && window.anvFonts) wt = anvFonts.weight(F, wt);
    var fs = ph * st.textSize / 100, font = wt + ' ' + fs + 'px ' + fam;
    x.font = font; if ('letterSpacing' in x) x.letterSpacing = (tr * fs) + 'px';
    var pad = ph * st.padX / 100, iconW = st.icon ? ph * 0.62 : 0, nodes = [];
    var dx = ph * st.stepX / 100, dy = ph * st.stepY / 100, sgn = st.dir === 'left' ? -1 : 1;
    list.forEach(function (txt, i) {
      var w = pad * 2 + iconW + x.measureText(txt).width + (st.icon ? ph * 0.12 : 0), node = { text: txt, w: w, h: ph, kind: kindOf(st, i, n) };
      if (i === 0) { node.ax = 0; node.y = 0; }
      else {
        var p = nodes[i - 1];
        if (st.dir === 'row') { node.ax = p.ax + p.w + dx; node.y = p.y; }
        else if (st.dir === 'down') { node.ax = p.ax; node.y = p.y + dy; }
        else { node.ax = p.ax + sgn * dx; node.y = p.y + dy; }
      }
      // ax is the anchored edge: left edge for right/down/row, right edge for left-going stairs
      node.left = sgn > 0 ? node.ax : node.ax - w; node.right = node.left + w;
      nodes.push(node);
    });
    return { nodes: nodes, font: font, fs: fs, ph: ph, tr: tr, pad: pad, iconW: iconW, sgn: sgn };
  }

  // ---------- timeline: [connector] → pill grows → icon → text types → pause → next
  function timeline(st, L) {
    var t = st.delay, out = [];
    L.nodes.forEach(function (nd, i) {
      var c = i ? st.connT : 0, a = t + c, typeT = nd.text.length / Math.max(1, st.cps);
      out.push({ conn: t, connEnd: t + c, pill: a, pillEnd: a + st.pillT, type: a + st.pillT * 0.55, typeEnd: a + st.pillT * 0.55 + typeT });
      t = a + st.pillT * 0.55 + typeT + st.gap;
    });
    var end = (out.length ? out[out.length - 1].typeEnd : 0) + st.hold;
    return { items: out, total: end + (st.fadeOut ? st.fadeT : 0), fadeStart: end };
  }

  function rr(x, l, t, w, h, r) { r = Math.min(r, h / 2, w / 2); x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }

  function background(x, st, W, H) {
    if (st.bg === 'transparent') { x.clearRect(0, 0, W, H); return; }
    var bgc = st.bg === 'dark' ? [18, 22, 20] : st.bg === 'white' ? [255, 255, 255] : [244, 245, 243];
    x.fillStyle = css(bgc); x.fillRect(0, 0, W, H);
    if (st.checker && st.checkerOp > 0) { // faint tinted squares, fixed pattern
      var A = rgb(st.accent), cs = Math.min(W, H) * st.checkerSize / 100, cols = Math.ceil(W / cs) + 1, rows = Math.ceil(H / cs) + 1;
      x.fillStyle = css(mixc(A, bgc, st.bg === 'dark' ? 0.88 : 0.94), st.checkerOp / 100);
      for (var cy = 0; cy < rows; cy++) for (var cx = 0; cx < cols; cx++) {
        var h = Math.sin(cx * 12.9898 + cy * 78.233) * 43758.5453; h -= Math.floor(h);
        if (h < 0.14) x.fillRect(cx * cs, cy * cs, cs, cs);
      }
      x.fillStyle = css(mixc(A, bgc, 0.5), 0.35 * st.checkerOp / 100); var pl = cs * 0.08;
      for (var py = 0; py < rows; py += 2) for (var px = 1; px < cols; px += 3) { x.fillRect(px * cs - pl / 2, py * cs - pl * 0.08, pl, pl * 0.16); x.fillRect(px * cs - pl * 0.08, py * cs - pl / 2, pl * 0.16, pl); }
    }
    if (st.vignette > 0) {
      var g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (0.18 * st.vignette / 100) + ')'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
  }

  function draw(x, st, t, W, H) {
    background(x, st, W, H);
    var L = layout(x, st, W, H), T = timeline(st, L), N = L.nodes, ph = L.ph;
    if (!N.length) return;
    var E = EASE[st.ease] || EASE.smooth, sc = st.zoom / 100;
    // camera: glide to keep everything shown so far centred (or frame the whole roadmap)
    function centreOf(k) {
      var l = Infinity, r = -Infinity, tp = Infinity, b = -Infinity;
      for (var i = 0; i <= k; i++) { l = Math.min(l, N[i].left); r = Math.max(r, N[i].right); tp = Math.min(tp, N[i].y - ph / 2); b = Math.max(b, N[i].y + ph / 2); }
      return [(l + r) / 2, (tp + b) / 2];
    }
    if (st.fit) { // shrink to fit when the whole roadmap is bigger than the frame
      var l0 = Infinity, r0 = -Infinity; N.forEach(function (nd) { l0 = Math.min(l0, nd.left); r0 = Math.max(r0, nd.right); });
      var bw = r0 - l0, bh = N[N.length - 1].y - N[0].y + ph;
      sc *= Math.min(1, 0.88 * W / bw, 0.86 * H / bh);
    }
    var cam;
    if (st.follow) {
      cam = centreOf(0);
      for (var k = 1; k < N.length; k++) {
        var p = E(c01((t - T.items[k].conn) / Math.max(0.05, st.camT))), a = centreOf(k - 1), b = centreOf(k);
        cam = [cam[0] + (b[0] - a[0]) * p, cam[1] + (b[1] - a[1]) * p];
      }
    } else cam = centreOf(N.length - 1);
    var fade = st.fadeOut ? 1 - c01((t - T.fadeStart) / Math.max(0.05, st.fadeT)) : 1;
    x.save();
    x.translate(W * st.cx / 100, H * st.cy / 100); x.scale(sc, sc); x.translate(-cam[0], -cam[1]);
    x.globalAlpha = fade;
    var A = rgb(st.accent), lineC = st.lineColor === 'auto' ? css(mixc(A, BLACK, 0.25), 0.85) : st.lineCustom, lw = Math.max(1, ph * st.lineW / 100);
    // connectors first, so pills sit on top
    for (var i = 1; i < N.length; i++) {
      var it = T.items[i], cp = E(c01((t - it.conn) / Math.max(0.05, st.connT)));
      if (cp <= 0) continue;
      var P = N[i - 1], C = N[i], pts;
      if (st.dir === 'row') pts = [[P.right, P.y], [C.left, C.y]];
      else {
        var sx = L.sgn > 0 ? P.left + ph * st.connX / 100 : P.right - ph * st.connX / 100;
        var ex = L.sgn > 0 ? C.left : C.right;
        if (st.dir === 'down') { sx = P.left + ph * st.connX / 100 * 0.6 - ph * 0.9; ex = C.left; sx = Math.min(sx, P.left - ph * 0.35); }
        pts = [[sx, P.y + ph / 2], [sx, C.y], [ex, C.y]];
        if (st.dir === 'down') pts = [[P.left, P.y], [sx, P.y], [sx, C.y], [ex, C.y]];
      }
      var segs = [], tot = 0;
      for (var s = 1; s < pts.length; s++) { var d = Math.hypot(pts[s][0] - pts[s - 1][0], pts[s][1] - pts[s - 1][1]); segs.push(d); tot += d; }
      var want = tot * cp, run = 0;
      x.strokeStyle = lineC; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
      var tip = pts[0];
      for (s = 1; s < pts.length; s++) {
        var seg = segs[s - 1]; if (run >= want) break;
        var k2 = Math.min(1, (want - run) / seg); tip = [pts[s - 1][0] + (pts[s][0] - pts[s - 1][0]) * k2, pts[s - 1][1] + (pts[s][1] - pts[s - 1][1]) * k2];
        x.lineTo(tip[0], tip[1]); run += seg;
      }
      x.stroke();
      if (st.dot > 0) {
        // while the line draws, the dot rides its tip; afterwards it keeps travelling from the upper pill
        // into the lower one, over and over (it slips under the pills at both ends)
        var dp = tip, r0 = ph * st.dot / 100;
        if (cp >= 1) {
          if (!st.travel) dp = pts.length > 2 ? pts[pts.length - 2] : pts[pts.length - 1];
          else {
            var trip = Math.max(0.1, st.trip), cyc = trip + Math.max(0, st.rest), since = t - it.connEnd;
            var u = (since % cyc) / trip;
            if (u > 1) dp = null;  // resting between trips
            else {
              var want2 = tot * (EASE[st.tripEase] || EASE.linear)(u), run2 = 0; dp = pts[pts.length - 1];
              for (var s2 = 1; s2 < pts.length; s2++) {
                if (run2 + segs[s2 - 1] >= want2) { var k3 = (want2 - run2) / segs[s2 - 1]; dp = [pts[s2 - 1][0] + (pts[s2][0] - pts[s2 - 1][0]) * k3, pts[s2 - 1][1] + (pts[s2][1] - pts[s2 - 1][1]) * k3]; break; }
                run2 += segs[s2 - 1];
              }
            }
          }
        }
        if (dp) { x.fillStyle = lineC; x.beginPath(); x.arc(dp[0], dp[1], r0, 0, 7); x.fill(); }
      }
    }
    // pills
    N.forEach(function (nd, i) {
      var it = T.items[i], p = c01((t - it.pill) / Math.max(0.05, st.pillT));
      if (p <= 0) return;
      var lk = look(st, nd.kind), grow = E(c01(p / 0.7)), fillK = c01((p - 0.15) / 0.6), colK = c01((p - 0.35) / 0.65);
      var w = nd.w * (st.growFrom / 100 + (1 - st.growFrom / 100) * grow), l = L.sgn > 0 ? nd.left : nd.right - w, top = nd.y - ph / 2, rad = ph / 2 * st.round / 100;
      x.save();
      if (st.shadow > 0 && fillK > 0) { x.shadowColor = 'rgba(10,40,25,' + (0.16 * st.shadow / 100 * fillK) + ')'; x.shadowBlur = ph * 0.35; x.shadowOffsetY = ph * 0.08; }
      // fill fades in from a soft grey, then turns into its gradient colours
      var g0 = mixc([206, 212, 208], lk.g0, colK), g1 = mixc([226, 230, 227], lk.g1, colK);
      var gr = x.createLinearGradient(l, 0, l + w, 0); gr.addColorStop(0, css(g0, fillK)); gr.addColorStop(1, css(g1, fillK * (0.75 + 0.25 * colK)));
      rr(x, l, top, w, ph, rad); x.fillStyle = gr; x.fill();
      x.restore();
      if (lk.border || p < 0.5) { rr(x, l, top, w, ph, rad); x.strokeStyle = css(lk.border || [200, 210, 204], 0.9 * (lk.border ? 1 : 1 - colK)); x.lineWidth = Math.max(1, ph * 0.025); x.stroke(); }
      // icon: three small circles, the hollow one moves along as the steps progress (o•• → •o• → ••o)
      var ip = c01((t - it.type + 0.12) / 0.25), clipL = l, clipW = w;
      x.save(); rr(x, clipL, top, clipW, ph, rad); x.clip();
      if (st.icon && ip > 0) {
        var ic = css(lk.icon, ip), ix = nd.left + L.pad + ph * 0.06, r1 = ph * 0.055, hol = i % 3;
        for (var q = 0; q < 3; q++) {
          var cxq = ix + q * ph * 0.17;
          x.beginPath(); x.arc(cxq, nd.y, q === hol ? r1 * 1.25 : r1 * 0.7, 0, 7);
          if (q === hol) { x.strokeStyle = ic; x.lineWidth = Math.max(1, ph * 0.025); x.stroke(); } else { x.fillStyle = ic; x.fill(); }
        }
      }
      // text types in letter by letter, the newest letter fading up
      var shown = (t - it.type) * st.cps;
      if (shown > 0) {
        x.font = L.font; if ('letterSpacing' in x) x.letterSpacing = (L.tr * L.fs) + 'px'; x.textBaseline = 'middle';
        var full = Math.min(nd.text.length, Math.floor(shown)), frac = shown - Math.floor(shown), tx = nd.left + L.pad + L.iconW + (st.icon ? ph * 0.12 : 0);
        x.fillStyle = css(lk.text); x.fillText(nd.text.slice(0, full), tx, nd.y + L.fs * 0.04);
        if (full < nd.text.length) { var wx = x.measureText(nd.text.slice(0, full)).width; x.fillStyle = css(lk.text, frac); x.fillText(nd.text[full], tx + wx, nd.y + L.fs * 0.04); }
      }
      x.restore();
    });
    x.restore();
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
  function lengthOf(st) { var c = document.createElement('canvas').getContext('2d'), f = FORMATS[st.format]; return timeline(st, layout(c, st, f[0], f[1])).total; }
  function frames(st) {
    var f = FORMATS[st.format], c = document.createElement('canvas'); c.width = f[0]; c.height = f[1]; var x = c.getContext('2d');
    return function (i, fps) { x.setTransform(1, 0, 0, 1, 0, 0); draw(x, st, i / fps, f[0], f[1]); return c; };
  }
  async function exportMp4(st, onProgress) {
    if (!window.VideoEncoder || !window.VideoFrame) throw new Error('unsupported');
    var f = FORMATS[st.format], w = f[0], h = f[1], fps = st.fps, bitrate = 12000000, total = Math.round(lengthOf(st) * fps);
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
    var cv = root.querySelector('[data-rm-canvas]'), stage = root.querySelector('.anv-rm__stage'), x = cv.getContext('2d');
    var status = root.querySelector('[data-rm-status]'), bar = root.querySelector('[data-rm-progress]'), scrub = root.querySelector('[data-rm-scrub]');
    var st = { format: '9x16', text: DEFAULT_STEPS.join('\n'), font: null };
    Array.prototype.forEach.call(root.querySelectorAll('[data-rm-opt]'), read);
    function read(el) {
      var k = el.getAttribute('data-rm-opt');
      if (el.type === 'checkbox') st[k] = el.checked;
      else if (el.type === 'range' || el.type === 'number' || el.hasAttribute('data-num')) st[k] = parseFloat(el.value);
      else st[k] = el.value;
    }
    var playing = true, t = 0, last = 0;
    function size() {
      var f = FORMATS[st.format], dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 400;
      stage.setAttribute('data-format', st.format); stage.style.aspectRatio = f[0] + ' / ' + f[1];
      cv.width = Math.round(cw * dpr); cv.height = Math.round(cw * dpr * f[1] / f[0]);
    }
    function lenLabel() { root.querySelector('[data-rm-len]').textContent = (Math.round(lengthOf(st) * 10) / 10) + ' s'; root.querySelector('[data-rm-count]').textContent = steps(st).length + ' steps'; }
    function showState() {
      stage.classList.toggle('is--alpha', st.bg === 'transparent');
      root.querySelector('.anv-alpha__fmt').hidden = st.bg !== 'transparent';
      root.querySelector('[data-rm-export]').textContent = st.bg === 'transparent' ? 'Download transparent video ↓' : 'Download video (MP4) ↓';
      root.querySelector('[data-rm-linecustom]').hidden = st.lineColor !== 'custom';
      root.querySelector('[data-rm-fadeonly]').hidden = !st.fadeOut;
    }
    function drawAt(tt) {
      var f = FORMATS[st.format], k = cv.width / f[0];
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, k, 0, 0);
      draw(x, st, tt, f[0], f[1]);
    }
    root._anvDraw = drawAt;
    function tick() {
      if (!cv.isConnected) return;
      var now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      var T = lengthOf(st) + (st.fadeOut ? 0 : 0.6);   // a short beat before the preview restarts
      if (playing) { t = (t + dt) % T; scrub.value = Math.round(t / T * 1000); }
      drawAt(t);
      requestAnimationFrame(tick);
    }
    size(); lenLabel(); showState(); requestAnimationFrame(tick);
    window.addEventListener('resize', size);
    var fontEl = root.querySelector('[data-font]');
    if (fontEl) loadScript('/js/anvora-fonts.js?v=0f7895bd', 'anvFonts').then(function () { anvFonts.bind(fontEl, 'haffer', function (v) { st.font = v; lenLabel(); }); });
    function setOpt(k, v) { st[k] = v; Array.prototype.forEach.call(root.querySelectorAll('[data-rm-opt="' + k + '"]'), function (o) { o.value = v; }); }

    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el === scrub) { playing = false; root.querySelector('[data-rm-play]').textContent = 'Play'; t = el.value / 1000 * (lengthOf(st) + (st.fadeOut ? 0 : 0.6)); return; }
      if (el.hasAttribute('data-rm-text')) { st.text = el.value; lenLabel(); return; }
      var k = el.getAttribute('data-rm-opt'); if (!k) return;
      read(el);
      Array.prototype.forEach.call(root.querySelectorAll('[data-rm-opt="' + k + '"]'), function (o) { if (o !== el && o.type !== 'checkbox') o.value = el.value; });
      if (k === 'theme' && st.theme !== 'custom') setOpt('accent', THEMES[st.theme]);
      if (k === 'accent') setOpt('theme', Object.keys(THEMES).filter(function (n) { return THEMES[n].toLowerCase() === String(st.accent).toLowerCase(); })[0] || 'custom');
      lenLabel(); showState();
    });
    root.addEventListener('change', function (e) {
      if (e.target.hasAttribute('data-rm-format')) { st.format = e.target.value; size(); lenLabel(); }
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-rm-play')) { playing = !playing; b.textContent = playing ? 'Pause' : 'Play'; last = 0; }
      if (b.hasAttribute('data-rm-replay')) { t = 0; playing = true; root.querySelector('[data-rm-play]').textContent = 'Pause'; }
      if (b.hasAttribute('data-rm-example')) { var ta = root.querySelector('[data-rm-text]'); ta.value = DEFAULT_STEPS.join('\n'); st.text = ta.value; lenLabel(); }
      if (b.hasAttribute('data-rm-export')) doExport(b);
    });

    function doExport(b) {
      if (b.disabled) return;
      var label = b.textContent, f = FORMATS[st.format], t0 = performance.now(), snap = Object.assign({}, st), secs = Math.round(lengthOf(snap) * 100) / 100;
      b.disabled = true;
      if (snap.bg === 'transparent') {
        var kind = root.querySelector('[data-alpha-format]').value;
        status.textContent = kind === 'png' ? 'Saving every frame as a transparent PNG (30 per second)…' : 'Making a transparent WebM video (30 fps)…';
        loadScript('/js/anvora-export.js?v=f3731377', 'anvExport').then(function () {
          return anvExport.run({ kind: kind, w: f[0], h: f[1], seconds: secs, render: frames(snap), prefix: 'anvora-roadmap',
            onProgress: function (p) { b.textContent = 'Making transparent file… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; } });
        }).then(function (res) {
          saveBlob(res.blob, 'anvora-roadmap-' + snap.format + '-transparent.' + res.ext);
          status.textContent = 'Saved a transparent ' + (res.ext === 'zip' ? 'PNG sequence (ZIP)' : 'WebM') + ': ' + secs + ' s at 30 fps, ' + Math.round(res.blob.size / 1048576 * 10) / 10 + ' MB.';
        }, function (e) {
          status.textContent = (e && /webm-unsupported/.test(e.message)) ? 'This browser can’t make transparent WebM videos. Choose “PNG frames (.zip)” instead.' : 'Couldn’t make the transparent file. Please try “PNG frames (.zip)” or the latest Chrome.';
        }).then(function () { b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; });
        return;
      }
      b.textContent = 'Making video… 0%'; status.textContent = 'Drawing every frame at ' + f[0] + '×' + f[1] + ', ' + snap.fps + ' fps…';
      exportMp4(snap, function (p) { b.textContent = 'Making video… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; })
        .then(function (blob) {
          saveBlob(blob, 'anvora-roadmap-' + snap.format + '.mp4');
          status.textContent = 'Saved: ' + secs + ' s, ' + f[0] + '×' + f[1] + ', ' + snap.fps + ' fps, ' + Math.round(blob.size / 1048576 * 10) / 10 + ' MB. Made in ' + Math.round((performance.now() - t0) / 1000) + ' s.';
        }, function () { status.textContent = 'This browser can’t make MP4 videos here. Please use the latest Chrome or Edge on a computer.'; })
        .then(function () { b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; });
    }
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-rm]:not([data-rm-init])'), function (el) { el.setAttribute('data-rm-init', '1'); Widget(el); }); }
  window.anvRM = { init: init, draw: draw };
  init();
})();
