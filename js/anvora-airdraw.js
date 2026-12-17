/* Anvora Air Draw: draw in the air with your fingers, tracked by your camera.
   Hand tracking runs in the browser (MediaPipe Hand Landmarker, loaded from public CDNs on first use).
   The camera picture never leaves the device. Strokes are kept as vectors (0..1 of the stage) so undo,
   resizing and saving stay sharp. Mouse, pen and touch drawing work too, with or without a camera. */
(function () {
  'use strict';
  var MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0';
  var MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  var SWATCHES = ['#1C130E', '#F3E9DC', '#A0522D', '#E0A458', '#E5484D', '#30A46C', '#3E63DD', '#8E4EC6'];
  var PAPER = '#F3E9DC', BOARD = '#1C130E';
  var BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
  var DEFAULTS = { color: '#A0522D', brush: 'pen', size: 8, tool: 'draw', drawWith: 'point', smooth: 60, pinch: 35, hold: 2, palmErase: true, eraser: 100,
    hands: 1, bg: 'fade', fade: 45, mirror: true, skeleton: true, airbar: true, dwell: 600, saveBg: 'shown' };
  var NUM = ['size', 'smooth', 'pinch', 'hold', 'eraser', 'hands', 'fade', 'dwell'];
  var BOOL = ['palmErase', 'mirror', 'skeleton', 'airbar'];

  // ---------------------------------------------------------------- smoothing (One Euro filter)
  function lp(dt, cut) { var tau = 1 / (2 * Math.PI * cut); return 1 / (1 + tau / dt); }
  function Euro() { this.x = null; this.dx = 0; this.t = 0; }
  Euro.prototype.f = function (x, t, minCut, beta) {
    if (this.x === null) { this.x = x; this.t = t; return x; }
    var dt = Math.max(0.001, (t - this.t) / 1000); this.t = t;
    var d = (x - this.x) / dt; this.dx += lp(dt, 1) * (d - this.dx);
    this.x += lp(dt, minCut + beta * Math.abs(this.dx)) * (x - this.x);
    return this.x;
  };

  // ---------------------------------------------------------------- gestures
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function extended(P, tip, pip) { return dist(P[0], P[tip]) > dist(P[0], P[pip]) * 1.12; }
  function fingers(P) {
    return { index: extended(P, 8, 6), middle: extended(P, 12, 10), ring: extended(P, 16, 14), pinky: extended(P, 20, 18),
      thumb: dist(P[4], P[17]) > dist(P[3], P[17]) * 1.05 };
  }

  // ---------------------------------------------------------------- strokes
  // a stroke: {brush, color, size (per mille of width), erase, pts:[[x,y],...] in 0..1}; {clear:true} wipes everything before it
  function pathOf(x, pts, W, H) {
    x.beginPath();
    var p0 = pts[0]; x.moveTo(p0[0] * W, p0[1] * H);
    if (pts.length === 1) { x.lineTo(p0[0] * W + 0.01, p0[1] * H); return; }
    for (var i = 1; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      x.quadraticCurveTo(a[0] * W, a[1] * H, (a[0] + b[0]) / 2 * W, (a[1] + b[1]) / 2 * H);
    }
    var l = pts[pts.length - 1]; x.lineTo(l[0] * W, l[1] * H);
  }
  function drawStroke(x, s, W, H) {
    if (s.clear || !s.pts.length) return;
    var lw = Math.max(0.5, s.size / 1000 * W);
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    if (s.erase) {
      x.globalCompositeOperation = 'destination-out'; x.strokeStyle = '#000'; x.lineWidth = lw;
      if (s.pts[0].length > 2) { // a palm eraser keeps its size per point
        for (var k = 0; k < s.pts.length; k++) { var a0 = s.pts[Math.max(0, k - 1)], a1 = s.pts[k];
          x.lineWidth = Math.max(0.5, a1[2] / 1000 * W); x.beginPath(); x.moveTo(a0[0] * W, a0[1] * H); x.lineTo(a1[0] * W + 0.01, a1[1] * H); x.stroke(); }
      } else { pathOf(x, s.pts, W, H); x.stroke(); }
      x.restore(); return;
    }
    if (s.brush === 'neon') {
      x.shadowColor = s.color; x.shadowBlur = lw * 2.2; x.strokeStyle = s.color; x.lineWidth = lw;
      pathOf(x, s.pts, W, H); x.stroke(); x.stroke();
      x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = lw * 0.34; x.stroke();
    } else if (s.brush === 'marker') {
      x.globalAlpha = 0.5; x.strokeStyle = s.color; x.lineWidth = lw * 1.8; x.lineCap = 'square';
      pathOf(x, s.pts, W, H); x.stroke();
    } else if (s.brush === 'dots' || s.brush === 'rainbow') {
      // walk along the points at even spacing
      var step = s.brush === 'dots' ? lw * 1.9 : lw * 0.35, carry = 0, len = 0, q = s.pts, i;
      x.fillStyle = s.color;
      var put = function (px, py, along) {
        if (s.brush === 'rainbow') x.fillStyle = 'hsl(' + ((s.hue || 0) + along / W * 900) % 360 + ',85%,56%)';
        x.beginPath(); x.arc(px, py, lw / 2, 0, 7); x.fill();
      };
      put(q[0][0] * W, q[0][1] * H, 0);
      for (i = 1; i < q.length; i++) {
        var ax = q[i - 1][0] * W, ay = q[i - 1][1] * H, bx = q[i][0] * W, by = q[i][1] * H, seg = Math.hypot(bx - ax, by - ay), at = step - carry;
        while (at <= seg) { put(ax + (bx - ax) * at / seg, ay + (by - ay) * at / seg, len + at); at += step; }
        carry = seg - (at - step); len += seg;
      }
    } else {
      x.strokeStyle = s.color; x.lineWidth = lw; pathOf(x, s.pts, W, H); x.stroke();
    }
    x.restore();
  }

  // ---------------------------------------------------------------- the widget
  function Widget(root) {
    var st = JSON.parse(JSON.stringify(DEFAULTS));
    var cv = root.querySelector('[data-air-canvas]'), ctx = cv.getContext('2d');
    var stage = root.querySelector('[data-air-stage]'), video = root.querySelector('[data-air-video]');
    var statusEl = root.querySelector('[data-air-status]'), startBtns = root.querySelectorAll('[data-air-start]');
    var ink = document.createElement('canvas'), ictx = ink.getContext('2d');
    var W = 1280, H = 720, aspect = 16 / 9;
    var strokes = [], redo = [], hands = {}, mouse = null, tracker = null, loading = false, stream = null, lastVT = -1, lastTS = 0;
    var noHandSince = 0, raf = 0, rec = null, recStart = 0, recCv = null, alive = true, flash = null;

    function status(t, kind) { statusEl.textContent = t; statusEl.setAttribute('data-kind', kind || ''); }

    // ---- sizing
    function size() {
      var r = stage.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.round(Math.min(1920, Math.max(1280, Math.min(r.width, r.height ? r.height * aspect : r.width) * dpr)));
      var h = Math.round(w / aspect);
      if (w === W && h === H && cv.width === w) return;
      W = cv.width = ink.width = w; H = cv.height = ink.height = h;
      redrawInk();
    }
    function setAspect(a) {
      aspect = a; stage.style.aspectRatio = String(a);
      stage.style.maxWidth = a < 1 ? 'calc(78vh * ' + a.toFixed(4) + ')' : '';
      size();
    }
    function redrawInk() {
      ictx.clearRect(0, 0, W, H);
      var from = 0, i;
      for (i = strokes.length - 1; i >= 0; i--) if (strokes[i].clear) { from = i + 1; break; }
      for (i = from; i < strokes.length; i++) drawStroke(ictx, strokes[i], W, H);
    }
    function commit(s) {
      if (!s.pts.length) return;
      if (s.pts.length === 1) s.pts.push(s.pts[0].slice());
      strokes.push(s); redo = [];
      if (!s.erase) drawStroke(ictx, s, W, H); // erase strokes are already applied as they are drawn
      buttons();
    }
    function newStroke(erase, sz) {
      return { brush: st.brush, color: st.color, size: sz || st.size, erase: !!erase, hue: Math.round(Math.random() * 360), pts: [] };
    }
    function addPoint(s, x, y) {
      var p = s.pts[s.pts.length - 1], nx = x / W, ny = y / H;
      if (p && Math.hypot((nx - p[0]) * W, (ny - p[1]) * H) < 0.8) return;
      s.pts.push(s.palm ? [nx, ny, s.size] : [nx, ny]);
      if (s.erase) { // erase straight into the ink, one segment at a time
        var seg = { erase: true, size: s.size, pts: p ? [p.slice(0, 2), [nx, ny]] : [[nx, ny], [nx, ny]] };
        drawStroke(ictx, seg, W, H);
      }
    }
    function undo() { if (!strokes.length) return; redo.push(strokes.pop()); redrawInk(); buttons(); }
    function redoIt() { if (!redo.length) return; var s = redo.pop(); strokes.push(s); redrawInk(); buttons(); }
    function clearAll() { if (!strokes.length || strokes[strokes.length - 1].clear) return; strokes.push({ clear: true }); redo = []; redrawInk(); buttons(); }
    function buttons() {
      root.querySelector('[data-air-undo]').disabled = !strokes.length;
      root.querySelector('[data-air-redo]').disabled = !redo.length;
    }

    // ---- the air toolbar (pick a colour, the eraser, undo or clear by holding a finger over it)
    function barItems() {
      var n = SWATCHES.length + 3, s = Math.min(W * 0.058, H * 0.1), gap = s * 0.28, tw = n * s + (n - 1) * gap;
      var x0 = (W - tw) / 2, y = s * 0.45, items = [];
      SWATCHES.forEach(function (c, i) { items.push({ kind: 'color', color: c, x: x0 + i * (s + gap), y: y, s: s }); });
      ['erase', 'undo', 'clear'].forEach(function (k, j) { items.push({ kind: k, x: x0 + (SWATCHES.length + j) * (s + gap), y: y, s: s, long: k === 'clear' }); });
      return { items: items, x0: x0 - gap, x1: x0 + tw + gap, y0: y - gap, y1: y + s + gap };
    }
    function activate(it) {
      if (it.kind === 'color') { st.color = it.color; st.tool = 'draw'; }
      else if (it.kind === 'erase') st.tool = st.tool === 'erase' ? 'draw' : 'erase';
      else if (it.kind === 'undo') undo();
      else if (it.kind === 'clear') clearAll();
      flash = { it: it, t: performance.now() };
      syncControls();
    }

    // ---- hands
    function handState(key) {
      return hands[key] || (hands[key] = { fx: new Euro(), fy: new Euro(), mode: 'hover', pend: 'hover', cnt: 0, pinched: false, stroke: null, last: 0,
        x: 0, y: 0, dwellOn: null, dwell: 0, dwellDone: false, P: null, r: 0 });
    }
    function endStroke(h) { if (h.stroke) { commit(h.stroke); h.stroke = null; } }
    function process(list, now) {
      var seen = {};
      list.forEach(function (hd, i) {
        var key = (hd.label || 'hand') + (seen[hd.label || 'hand'] ? i : ''), h = handState(key);
        seen[key] = 1;
        if (now - h.last > 300) { h.fx = new Euro(); h.fy = new Euro(); h.mode = h.pend = 'hover'; h.cnt = 0; endStroke(h); }
        var dt = h.last ? Math.min(100, now - h.last) : 0; h.last = now;
        var P = hd.lm.map(function (p) { return { x: (st.mirror ? 1 - p.x : p.x) * W, y: p.y * H }; });
        h.P = P;
        var f = fingers(P), scale = dist(P[0], P[9]) || 1, g, px, py;
        var pinchD = dist(P[4], P[8]) / scale, on = st.pinch / 100;
        h.pinched = h.pinched ? pinchD < on * 1.45 : pinchD < on;
        var palm = st.palmErase && f.index && f.middle && f.ring && f.pinky;
        if (palm && !(st.drawWith === 'pinch' && h.pinched)) g = 'erase';
        else if (st.drawWith === 'pinch') g = h.pinched ? 'draw' : 'hover';
        else if (st.drawWith === 'always') g = (!f.index && !f.middle && !f.ring && !f.pinky) ? 'hover' : 'draw';
        else g = f.index && !f.middle && !f.ring && !f.pinky ? 'draw' : 'hover';
        if (g === h.pend) h.cnt++; else { h.pend = g; h.cnt = 1; }
        if (h.cnt >= st.hold) h.mode = g;
        // where the pen is
        if (h.mode === 'erase') { px = (P[0].x + P[5].x + P[9].x + P[13].x + P[17].x) / 5; py = (P[0].y + P[5].y + P[9].y + P[13].y + P[17].y) / 5; }
        else if (st.drawWith === 'pinch') { px = (P[4].x + P[8].x) / 2; py = (P[4].y + P[8].y) / 2; }
        else { px = P[8].x; py = P[8].y; }
        var sm = st.smooth / 100, minCut = 0.25 + Math.pow(1 - sm, 2) * 8, beta = 0.0015 + (1 - sm) * 0.02;
        h.x = h.fx.f(px, now, minCut, beta * 1280 / W); h.y = h.fy.f(py, now, minCut, beta * 1280 / W);
        h.r = scale * 0.85 * st.eraser / 100;
        // the air toolbar takes over near the top
        var bar = st.airbar ? barItems() : null, over = null;
        if (bar && h.mode !== 'erase' && h.y < bar.y1 && h.x > bar.x0 && h.x < bar.x1) {
          endStroke(h);
          bar.items.forEach(function (it) { if (h.x >= it.x - it.s * 0.14 && h.x <= it.x + it.s * 1.14 && h.y <= it.y + it.s * 1.2) over = it; });
        }
        if (over) {
          if (h.dwellOn && h.dwellOn.kind === over.kind && h.dwellOn.color === over.color) h.dwell += dt; else { h.dwellOn = over; h.dwell = 0; h.dwellDone = false; }
          if (!h.dwellDone && h.dwell >= st.dwell * (over.long ? 2 : 1)) { h.dwellDone = true; activate(over); }
          return;
        }
        h.dwellOn = null; h.dwell = 0;
        if (h.mode === 'erase') {
          if (!h.stroke || !h.stroke.erase || !h.stroke.palm) { endStroke(h); h.stroke = newStroke(true, h.r * 2 / W * 1000); h.stroke.palm = true; }
          h.stroke.size = h.r * 2 / W * 1000; addPoint(h.stroke, h.x, h.y);
        } else if (h.mode === 'draw') {
          var er = st.tool === 'erase';
          if (!h.stroke || h.stroke.palm) { endStroke(h); h.stroke = newStroke(er, er ? st.size * 3 : 0); }
          addPoint(h.stroke, h.x, h.y);
        } else endStroke(h);
      });
      Object.keys(hands).forEach(function (k) {
        var h = hands[k];
        if (!seen[k] && now - h.last > 160) endStroke(h);
        if (!seen[k] && now - h.last > 1500) delete hands[k];
      });
      if (list.length) noHandSince = 0; else if (!noHandSince) noHandSince = now;
    }

    // ---- drawing a frame
    function background(x, w, h) {
      var bg = st.bg;
      if ((bg === 'fade' || bg === 'dim' || bg === 'camera') && stream && video.readyState >= 2) {
        var vw = video.videoWidth, vh = video.videoHeight, sc = Math.max(w / vw, h / vh);
        x.save(); if (st.mirror) { x.translate(w, 0); x.scale(-1, 1); }
        x.drawImage(video, (w - vw * sc) / 2, (h - vh * sc) / 2, vw * sc, vh * sc); x.restore();
        if (bg !== 'camera') { x.globalAlpha = st.fade / 100; x.fillStyle = bg === 'fade' ? PAPER : '#000'; x.fillRect(0, 0, w, h); x.globalAlpha = 1; }
      } else {
        x.fillStyle = bg === 'board' || bg === 'dim' ? BOARD : PAPER; x.fillRect(0, 0, w, h);
      }
    }
    function liveStrokes(x) {
      Object.keys(hands).forEach(function (k) { var s = hands[k].stroke; if (s && !s.erase) drawStroke(x, s, W, H); });
      if (mouse && mouse.stroke && !mouse.stroke.erase) drawStroke(x, mouse.stroke, W, H);
    }
    function cursorOf(x, h, small) {
      var lw = Math.max(2, W / 640);
      if (h.mode === 'erase' || (st.tool === 'erase' && h.mode === 'draw')) {
        var r = h.mode === 'erase' ? h.r : st.size * 1.5 / 1000 * W;
        x.save(); x.setLineDash([lw * 3, lw * 2]); x.lineWidth = lw; x.strokeStyle = 'rgba(28,19,14,.85)';
        x.beginPath(); x.arc(h.x, h.y, r, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineDashOffset = lw * 2.5; x.stroke(); x.restore();
        return;
      }
      var rr = Math.max(st.size / 2000 * W, W / 160);
      x.save();
      if (h.mode === 'draw') { x.fillStyle = st.color; x.beginPath(); x.arc(h.x, h.y, rr, 0, 7); x.fill(); x.lineWidth = lw * 0.8; x.strokeStyle = '#fff'; x.stroke(); }
      else if (!small) { x.lineWidth = lw; x.strokeStyle = st.color; x.beginPath(); x.arc(h.x, h.y, rr + W / 110, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = lw * 0.5; x.stroke(); }
      x.restore();
    }
    function skeleton(x, P) {
      x.save(); x.lineWidth = Math.max(1.5, W / 900); x.strokeStyle = 'rgba(255,255,255,.75)'; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 3;
      x.beginPath(); BONES.forEach(function (b) { x.moveTo(P[b[0]].x, P[b[0]].y); x.lineTo(P[b[1]].x, P[b[1]].y); }); x.stroke();
      x.fillStyle = '#fff'; P.forEach(function (p, i) { x.beginPath(); x.arc(p.x, p.y, (i % 4 === 0 && i ? 2.4 : 1.6) * W / 1280, 0, 7); x.fill(); });
      x.restore();
    }
    function toolbar(x, now) {
      var bar = barItems(), u = W / 1280;
      x.save(); x.fillStyle = 'rgba(255,250,243,.82)'; x.shadowColor = 'rgba(28,19,14,.18)'; x.shadowBlur = 14 * u;
      roundRect(x, bar.x0, bar.y0, bar.x1 - bar.x0, bar.y1 - bar.y0, (bar.y1 - bar.y0) / 2); x.fill(); x.restore();
      bar.items.forEach(function (it) {
        var cx = it.x + it.s / 2, cy = it.y + it.s / 2, r = it.s / 2, on = (it.kind === 'color' && st.tool === 'draw' && st.color.toLowerCase() === it.color.toLowerCase()) || (it.kind === 'erase' && st.tool === 'erase');
        var fl = flash && flash.it.kind === it.kind && flash.it.color === it.color ? Math.max(0, 1 - (now - flash.t) / 350) : 0;
        x.save(); x.translate(cx, cy); x.scale(1 + fl * 0.25, 1 + fl * 0.25);
        if (it.kind === 'color') {
          x.fillStyle = it.color; x.beginPath(); x.arc(0, 0, r * 0.72, 0, 7); x.fill();
          x.lineWidth = 1.5 * u; x.strokeStyle = 'rgba(28,19,14,.25)'; x.stroke();
        } else {
          x.fillStyle = on ? BOARD : 'rgba(28,19,14,.07)'; x.beginPath(); x.arc(0, 0, r * 0.82, 0, 7); x.fill();
          x.strokeStyle = on ? PAPER : BOARD; x.fillStyle = x.strokeStyle; x.lineWidth = r * 0.11; x.lineCap = 'round'; x.lineJoin = 'round';
          if (it.kind === 'erase') { x.rotate(-0.6); roundRect(x, -r * 0.42, -r * 0.22, r * 0.84, r * 0.44, r * 0.08); x.stroke(); x.beginPath(); x.moveTo(-r * 0.05, -r * 0.22); x.lineTo(-r * 0.05, r * 0.22); x.stroke(); }
          else if (it.kind === 'undo') { x.beginPath(); x.arc(r * 0.05, r * 0.05, r * 0.36, Math.PI * 1.05, Math.PI * 2.55); x.stroke(); x.beginPath(); x.moveTo(-r * 0.46, -r * 0.3); x.lineTo(-r * 0.32, r * 0.08); x.lineTo(-r * 0.02, -r * 0.16); x.stroke(); }
          else { x.beginPath(); x.moveTo(-r * 0.3, -r * 0.3); x.lineTo(r * 0.3, r * 0.3); x.moveTo(r * 0.3, -r * 0.3); x.lineTo(-r * 0.3, r * 0.3); x.stroke(); }
        }
        if (on) { x.lineWidth = 3 * u; x.strokeStyle = BOARD; x.beginPath(); x.arc(0, 0, r * 0.98, 0, 7); x.stroke(); }
        x.restore();
      });
      // dwell rings
      Object.keys(hands).forEach(function (k) {
        var h = hands[k], it = h.dwellOn; if (!it || h.dwellDone) return;
        var p = Math.min(1, h.dwell / (st.dwell * (it.long ? 2 : 1)));
        x.save(); x.lineWidth = 4 * u; x.strokeStyle = '#A0522D'; x.lineCap = 'round';
        x.beginPath(); x.arc(it.x + it.s / 2, it.y + it.s / 2, it.s * 0.62, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); x.stroke(); x.restore();
      });
    }
    function recDraw(now) { // the recording gets the picture without the toolbar and hand lines
      var rx = recCv.getContext('2d'); rx.save(); rx.scale(recCv.width / W, recCv.height / H);
      background(rx, W, H); rx.drawImage(ink, 0, 0); liveStrokes(rx);
      Object.keys(hands).forEach(function (k) { if (now - hands[k].last < 200) cursorOf(rx, hands[k], true); });
      rx.restore();
    }
    function roundRect(x, a, b, w, h, r) {
      x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
    }
    function render(now) {
      background(ctx, W, H);
      ctx.drawImage(ink, 0, 0);
      liveStrokes(ctx);
      if (stream && st.skeleton) Object.keys(hands).forEach(function (k) { if (now - hands[k].last < 200 && hands[k].P) skeleton(ctx, hands[k].P); });
      if (stream && st.airbar) toolbar(ctx, now);
      Object.keys(hands).forEach(function (k) { if (now - hands[k].last < 200) cursorOf(ctx, hands[k]); });
      if (stream && noHandSince && now - noHandSince > 1200) {
        ctx.save(); ctx.font = '500 ' + Math.round(W / 50) + 'px Haffer VF, Arial, sans-serif'; ctx.textAlign = 'center';
        var t = 'Show your hand to the camera', tw = ctx.measureText(t).width + W / 40, th = W / 28;
        ctx.fillStyle = 'rgba(28,19,14,.78)'; roundRect(ctx, (W - tw) / 2, H - th * 1.9, tw, th, th / 2); ctx.fill();
        ctx.fillStyle = PAPER; ctx.textBaseline = 'middle'; ctx.fillText(t, W / 2, H - th * 1.4); ctx.restore();
      }
      if (rec) {
        recDraw(now);
        var s = Math.floor((now - recStart) / 1000);
        root.querySelector('[data-air-rec]').textContent = '■ Stop · ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
      }
    }

    // ---- the loop
    function loop() {
      if (!alive) return;
      if (!document.documentElement.contains(root)) { stop(); alive = false; return; }
      var now = performance.now();
      size();
      if (tracker && stream && video.readyState >= 2 && video.currentTime !== lastVT) {
        lastVT = video.currentTime;
        var ts = Math.max(now, lastTS + 1); lastTS = ts;
        try {
          var res = tracker.detectForVideo(video, ts), list = [];
          (res.landmarks || []).forEach(function (lm, i) {
            var hd = res.handedness && res.handedness[i] && res.handedness[i][0];
            list.push({ lm: lm, label: hd ? hd.categoryName : 'hand' + i });
          });
          process(list, now);
        } catch (e) { console.warn('hand tracking', e); }
      }
      render(now);
      raf = requestAnimationFrame(loop);
    }

    // ---- camera + tracker
    function loadTracker() {
      if (tracker || loading) return Promise.resolve(tracker);
      loading = true; status('Loading hand tracking (about 20 MB, only the first time)…', 'busy');
      return import(MP + '/vision_bundle.mjs').then(function (m) {
        return m.FilesetResolver.forVisionTasks(MP + '/wasm').then(function (fs) {
          var opts = function (d) { return { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numHands: st.hands, minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.55, minTrackingConfidence: 0.5 }; };
          return m.HandLandmarker.createFromOptions(fs, opts('GPU')).catch(function () { return m.HandLandmarker.createFromOptions(fs, opts('CPU')); });
        });
      }).then(function (t) { tracker = t; loading = false; return t; }, function (e) { loading = false; throw e; });
    }
    function start() {
      if (stream) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status('This browser cannot use the camera here. Try Chrome, Edge, Safari or Firefox over https.', 'err'); return; }
      startBtns.forEach(function (b) { b.disabled = true; }); status('Asking for the camera…', 'busy');
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then(function (s) {
        stream = s; video.srcObject = s; video.muted = true;
        return video.play().then(function () {
          if (video.videoWidth) setAspect(video.videoWidth / video.videoHeight);
          return loadTracker();
        });
      }).then(function () {
        root.classList.add('is--live'); noHandSince = performance.now();
        status('Camera on. Point with one finger to draw; open your hand to erase.', 'ok');
        syncControls();
      }).catch(function (e) {
        var n = e && e.name;
        if (stream) stop();
        status(n === 'NotAllowedError' ? 'The camera is blocked. Allow it from the camera icon in the address bar, then press Start camera again.'
          : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'No camera was found. You can still draw with your mouse, pen or finger on the board.'
          : n === 'NotReadableError' ? 'The camera is busy in another app. Close that app, then try again.'
          : 'Hand tracking could not load (' + (e && e.message || n || 'unknown error') + '). Check your connection and try again.', 'err');
      }).then(function () { startBtns.forEach(function (b) { b.disabled = false; }); syncControls(); });
    }
    function stop() {
      if (rec) toggleRec();
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      stream = null; video.srcObject = null; root.classList.remove('is--live');
      Object.keys(hands).forEach(function (k) { endStroke(hands[k]); }); hands = {};
      status('Camera off. You can still draw with your mouse, pen or finger.', ''); syncControls();
    }

    // ---- mouse, pen, touch
    function at(e) { // the canvas may be letterboxed (object-fit: contain) in full screen
      var r = cv.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H);
      return { x: (e.clientX - r.left - (r.width - W * s) / 2) / s, y: (e.clientY - r.top - (r.height - H * s) / 2) / s };
    }
    cv.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      cv.setPointerCapture(e.pointerId); root.classList.add('is--drawn'); var p = at(e), er = st.tool === 'erase';
      mouse = { id: e.pointerId, stroke: newStroke(er, er ? st.size * 3 : 0) }; addPoint(mouse.stroke, p.x, p.y); e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!mouse || mouse.id !== e.pointerId) return;
      var list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!list.length) list = [e];
      list.forEach(function (ev) { var p = at(ev); addPoint(mouse.stroke, p.x, p.y); });
    });
    function up(e) { if (!mouse || mouse.id !== e.pointerId) return; commit(mouse.stroke); mouse = null; }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    // ---- saving
    function download(blob, name) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }
    function savePng() {
      var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
      if (st.saveBg === 'shown') background(x, W, H); else if (st.saveBg === 'paper') { x.fillStyle = PAPER; x.fillRect(0, 0, W, H); }
      x.drawImage(ink, 0, 0);
      c.toBlob(function (b) { download(b, 'air-drawing.png'); status('Saved air-drawing.png', 'ok'); }, 'image/png');
    }
    function toggleRec() {
      var b = root.querySelector('[data-air-rec]');
      if (rec) { rec.stop(); return; }
      if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { status('This browser cannot record the board. Try Chrome or Edge.', 'err'); return; }
      recCv = document.createElement('canvas'); recCv.width = W - W % 2; recCv.height = H - H % 2;
      var types = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'], type = '';
      for (var i = 0; i < types.length; i++) if (MediaRecorder.isTypeSupported(types[i])) { type = types[i]; break; }
      var chunks = [], r = new MediaRecorder(recCv.captureStream(30), type ? { mimeType: type, videoBitsPerSecond: 8e6 } : undefined);
      r.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      r.onstop = function () {
        var mt = r.mimeType || type || 'video/webm', ext = /mp4/.test(mt) ? 'mp4' : 'webm';
        download(new Blob(chunks, { type: mt }), 'air-drawing.' + ext); rec = null; b.textContent = '● Record video'; b.classList.remove('is--on');
        status('Saved air-drawing.' + ext, 'ok');
      };
      recDraw(performance.now()); rec = r; recStart = performance.now(); r.start(500); b.classList.add('is--on');
    }

    // ---- controls
    function syncControls() {
      root.querySelectorAll('[data-air-opt]').forEach(function (el) {
        var k = el.getAttribute('data-air-opt');
        if (el.type === 'checkbox') el.checked = !!st[k]; else if (document.activeElement !== el) el.value = st[k];
      });
      root.querySelectorAll('[data-air-swatch]').forEach(function (el) { el.classList.toggle('is--on', st.tool === 'draw' && el.getAttribute('data-air-swatch').toLowerCase() === st.color.toLowerCase()); });
      root.querySelectorAll('[data-air-brush]').forEach(function (el) { el.classList.toggle('is--on', el.getAttribute('data-air-brush') === st.brush); });
      root.querySelectorAll('[data-air-tool]').forEach(function (el) { el.classList.toggle('is--on', el.getAttribute('data-air-tool') === st.tool); });
      root.querySelectorAll('[data-air-show]').forEach(function (el) { var c = el.getAttribute('data-air-show').split('='); el.hidden = String(st[c[0]]) !== c[1] && c[1].split('|').indexOf(String(st[c[0]])) < 0; });
      startBtns.forEach(function (b) { b.hidden = !!stream; }); root.querySelector('[data-air-stop]').hidden = !stream;
      root.querySelector('[data-air-cover]').hidden = !!stream;
    }
    root.addEventListener('input', function (e) {
      var el = e.target, k = el.getAttribute('data-air-opt'); if (!k) return;
      var v = el.type === 'checkbox' ? el.checked : el.value;
      if (NUM.indexOf(k) >= 0) { v = parseFloat(v); if (isNaN(v)) return; var lo = parseFloat(el.min), hi = parseFloat(el.max); if (!isNaN(lo)) v = Math.max(lo, v); if (!isNaN(hi)) v = Math.min(hi, v); }
      st[k] = v;
      if (k === 'color') st.tool = 'draw';
      if (k === 'hands' && tracker) tracker.setOptions({ numHands: v });
      syncControls();
    });
    root.addEventListener('change', function (e) { if (e.target.getAttribute('data-air-opt')) syncControls(); });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-air-swatch')) { st.color = b.getAttribute('data-air-swatch'); st.tool = 'draw'; }
      else if (b.hasAttribute('data-air-brush')) { st.brush = b.getAttribute('data-air-brush'); st.tool = 'draw'; }
      else if (b.hasAttribute('data-air-tool')) st.tool = b.getAttribute('data-air-tool');
      else if (b.hasAttribute('data-air-start')) start();
      else if (b.hasAttribute('data-air-stop')) stop();
      else if (b.hasAttribute('data-air-undo')) undo();
      else if (b.hasAttribute('data-air-redo')) redoIt();
      else if (b.hasAttribute('data-air-clear')) clearAll();
      else if (b.hasAttribute('data-air-png')) savePng();
      else if (b.hasAttribute('data-air-rec')) toggleRec();
      else if (b.hasAttribute('data-air-reset')) { var keep = { hands: st.hands }; st = JSON.parse(JSON.stringify(DEFAULTS)); st.hands = keep.hands; }
      else if (b.hasAttribute('data-air-full')) { var fs = stage.requestFullscreen || stage.webkitRequestFullscreen; if (document.fullscreenElement) document.exitFullscreen(); else if (fs) fs.call(stage); }
      else return;
      syncControls();
    });
    document.addEventListener('keydown', function (e) {
      if (!alive || !document.documentElement.contains(root)) return;
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redoIt(); else undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redoIt(); }
    });
    window.addEventListener('resize', size);

    // test hooks
    root._anvFeed = function (list, now) { process(list, now == null ? performance.now() : now); };
    root._anvState = st;
    root._anvStrokes = function () { return strokes; };
    root._anvHands = function () { return hands; };
    root._anvSize = function () { return [W, H]; };
    root._anvLoad = loadTracker;
    root._anvBar = barItems;

    setAspect(window.innerWidth < 600 ? 3 / 4 : 16 / 9); syncControls(); buttons();
    status('Press Start camera, then point one finger at the camera. Or just draw on the board.', '');
    raf = requestAnimationFrame(loop);
  }

  function init() {
    document.querySelectorAll('[data-air]:not([data-air-init])').forEach(function (r) { r.setAttribute('data-air-init', ''); new Widget(r); });
  }
  window.anvAir = { init: init, _fingers: fingers, _drawStroke: drawStroke };
  init();
})();
