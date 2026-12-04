/* Anvora reel effects: six overlay effects in the style of short-form "edited reel" videos.
   hologram projector · floating photo cards · profile showcase · badge stack · emphasis captions · number counter.
   One shared framework: background (your video/photo, a sample presenter, a colour or transparent), photo uploads,
   play/scrub, and frame-by-frame MP4 or transparent export. Everything runs in the browser; files never leave it. */
(function () {
  if (window.anvRX) return;
  var FORMATS = { '9x16': [1080, 1920], '16x9': [1920, 1080], '1x1': [1080, 1080], '4x5': [1080, 1350] };
  var FALLBACK = "'Haffer VF', 'Helvetica Neue', Arial, sans-serif";
  var TAU = Math.PI * 2;

  // ---------------------------------------------------------------- small helpers
  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  var E = {
    out: function (x) { return 1 - Math.pow(1 - x, 3); },
    expo: function (x) { return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); },
    back: function (x) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    smooth: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    linear: function (x) { return x; }
  };
  function rgb(h) { var n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgba(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mixHex(a, b, k) { var A = rgb(a), B = rgb(b); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(A[i] + (B[i] - A[i]) * k); }).join(',') + ')'; }
  function lighten(h, k) { return mixHex(h, '#ffffff', k); }
  function darken(h, k) { return mixHex(h, '#000000', k); }
  function rr(x, l, t, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
  function rand(seed) { var s = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function lines(s) { return String(s || '').split(/\n/).map(function (q) { return q.trim(); }).filter(Boolean); }
  function fontOf(st, weight) {
    var F = st.font && st.font.font, fam = F ? F.family : FALLBACK, tr = F ? F.track : -0.02, w = weight;
    if (st.font && st.font.weight) w = weight >= 600 ? Math.max(st.font.weight, 600) : st.font.weight;
    if (F && window.anvFonts) w = anvFonts.weight(F, w);
    return { fam: fam, tr: tr, w: w };
  }
  function setFont(x, f, size, weight) { x.font = (weight || f.w) + ' ' + size + 'px ' + f.fam; if ('letterSpacing' in x) x.letterSpacing = (f.tr * size) + 'px'; }
  // a photo cropped to an aspect ratio with rounded corners, cached
  var cropCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function cropped(img, aspect, radius, maxW) {
    if (!img) return null;
    var key = aspect.toFixed(3) + '|' + radius.toFixed(3), bag = cropCache && cropCache.get(img);
    if (bag && bag[key]) return bag[key];
    var iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height;
    var w = Math.min(maxW || 720, iw), h = Math.round(w / aspect), c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'), k = Math.max(w / iw, h / ih);
    rr(x, 0, 0, w, h, radius * w); x.clip();
    x.drawImage(img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k);
    if (cropCache && !img.videoWidth) { bag = bag || {}; bag[key] = c; cropCache.set(img, bag); }
    return c;
  }

  // ---------------------------------------------------------------- sample artwork (used until you upload your own)
  var SAMPLE_HUES = [['#FF9AC1', '#FFD6E7', '#7B5CFF'], ['#7FE7FF', '#E1FBFF', '#2F6FE0'], ['#FFD36B', '#FFF3CF', '#EE6A2C'], ['#B8FF3B', '#F0FFD6', '#2F9A5F'], ['#C9B8FF', '#F1ECFF', '#6840FF'], ['#FFB199', '#FFE6DE', '#E8467E']];
  var sampleCache = [];
  function samplePhoto(i) {
    if (sampleCache[i]) return sampleCache[i];
    var c = document.createElement('canvas'); c.width = 600; c.height = 800; var x = c.getContext('2d'), h = SAMPLE_HUES[i % SAMPLE_HUES.length];
    var g = x.createLinearGradient(0, 0, 600, 800); g.addColorStop(0, h[1]); g.addColorStop(1, h[0]); x.fillStyle = g; x.fillRect(0, 0, 600, 800);
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(150 + (i * 97) % 300, 200 + (i * 53) % 200, 150, 0, TAU); x.fill();
    x.fillStyle = h[2]; rr(x, 170, 300, 260, 300, 60); x.fill();
    x.fillStyle = lighten(h[2], 0.5); x.beginPath(); x.arc(300, 300, 90, 0, TAU); x.fill();
    x.fillStyle = 'rgba(0,0,0,.65)'; x.font = '600 44px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('Your photo ' + (i + 1), 300, 720);
    return (sampleCache[i] = c);
  }
  var presenterCache = {};
  function samplePresenter(W, H) {
    var key = W + 'x' + H; if (presenterCache[key]) return presenterCache[key];
    var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), m = Math.min(W, H);
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a2440'); g.addColorStop(1, '#0d0b14'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(120,110,255,.9)'; x.fillRect(W * 0.86, H * 0.18, m * 0.012, H * 0.32);   // a neon light strip, like the reels
    var gl = x.createRadialGradient(W * 0.86, H * 0.34, 0, W * 0.86, H * 0.34, m * 0.3); gl.addColorStop(0, 'rgba(120,110,255,.35)'); gl.addColorStop(1, 'rgba(120,110,255,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H);
    x.fillStyle = '#121016'; x.beginPath(); x.ellipse(W / 2, H * 1.02, m * 0.46, H * 0.42, 0, Math.PI, 0); x.fill();
    x.fillStyle = '#c9967c'; x.fillRect(W / 2 - m * 0.06, H * 0.5, m * 0.12, H * 0.1);
    x.beginPath(); x.ellipse(W / 2, H * 0.43, m * 0.14, m * 0.18, 0, 0, TAU); x.fill();
    x.fillStyle = '#2b1d18'; x.beginPath(); x.ellipse(W / 2, H * 0.36, m * 0.155, m * 0.1, 0, Math.PI, 0); x.fill();
    var v = x.createRadialGradient(W / 2, H / 2, m * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
    return (presenterCache[key] = c);
  }

  // ---------------------------------------------------------------- icons (line icons drawn at size s, centred)
  function icon(x, kind, cx, cy, s, col, lw) {
    x.save(); x.translate(cx, cy); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = lw || s * 0.1; x.lineJoin = 'round'; x.lineCap = 'round';
    function shield() { x.beginPath(); x.moveTo(0, -s * 0.48); x.lineTo(s * 0.4, -s * 0.32); x.lineTo(s * 0.36, s * 0.1); x.quadraticCurveTo(s * 0.26, s * 0.38, 0, s * 0.5); x.quadraticCurveTo(-s * 0.26, s * 0.38, -s * 0.36, s * 0.1); x.lineTo(-s * 0.4, -s * 0.32); x.closePath(); }
    function star(r) { x.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); }
    if (kind === 'shield') { shield(); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.moveTo(-s * 0.15, 0); x.lineTo(-s * 0.03, s * 0.12); x.lineTo(s * 0.18, -s * 0.12); x.stroke(); }
    else if (kind === 'badge') { shield(); x.stroke(); x.translate(0, s * 0.02); star(s * 0.18); x.fill(); }
    else if (kind === 'people') { x.beginPath(); x.arc(-s * 0.16, -s * 0.18, s * 0.16, 0, TAU); x.fill(); x.beginPath(); x.ellipse(-s * 0.16, s * 0.3, s * 0.3, s * 0.22, 0, Math.PI, 0); x.fill(); x.globalAlpha *= 0.75; x.beginPath(); x.arc(s * 0.22, -s * 0.12, s * 0.13, 0, TAU); x.fill(); x.beginPath(); x.ellipse(s * 0.24, s * 0.3, s * 0.22, s * 0.18, 0, Math.PI, 0); x.fill(); }
    else if (kind === 'user') { x.beginPath(); x.arc(0, -s * 0.14, s * 0.2, 0, TAU); x.fill(); x.beginPath(); x.ellipse(0, s * 0.4, s * 0.36, s * 0.3, 0, Math.PI, 0); x.fill(); }
    else if (kind === 'check') { x.beginPath(); x.arc(0, 0, s * 0.44, 0, TAU); x.fill(); x.strokeStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.moveTo(-s * 0.18, 0); x.lineTo(-s * 0.04, s * 0.14); x.lineTo(s * 0.2, -s * 0.12); x.stroke(); }
    else if (kind === 'star') { star(s * 0.48); x.fill(); }
    else if (kind === 'bolt') { x.beginPath(); x.moveTo(s * 0.08, -s * 0.5); x.lineTo(-s * 0.3, s * 0.06); x.lineTo(-s * 0.02, s * 0.06); x.lineTo(-s * 0.1, s * 0.5); x.lineTo(s * 0.3, -s * 0.08); x.lineTo(s * 0.02, -s * 0.08); x.closePath(); x.fill(); }
    else if (kind === 'heart') { x.beginPath(); x.moveTo(0, s * 0.42); x.bezierCurveTo(-s * 0.6, 0, -s * 0.4, -s * 0.5, 0, -s * 0.2); x.bezierCurveTo(s * 0.4, -s * 0.5, s * 0.6, 0, 0, s * 0.42); x.fill(); }
    else if (kind === 'chart') { [[-0.32, 0.1], [-0.06, -0.12], [0.2, -0.34]].forEach(function (b) { x.fillRect(b[0] * s, b[1] * s, s * 0.18, (0.44 - b[1]) * s); }); }
    else if (kind === 'rocket') { x.beginPath(); x.moveTo(0, -s * 0.5); x.quadraticCurveTo(s * 0.26, -s * 0.2, s * 0.16, s * 0.24); x.lineTo(-s * 0.16, s * 0.24); x.quadraticCurveTo(-s * 0.26, -s * 0.2, 0, -s * 0.5); x.fill(); x.fillRect(-s * 0.3, s * 0.12, s * 0.14, s * 0.24); x.fillRect(s * 0.16, s * 0.12, s * 0.14, s * 0.24); }
    x.restore();
  }

  // ---------------------------------------------------------------- 3D quad helper: an image mapped onto a perspective quad, drawn in vertical strips
  function drawQuad(x, img, p0, p1, p2, p3, alpha, strips) {
    var iw = img.width, ih = img.height, S = strips || 12;
    x.save(); x.globalAlpha *= alpha;
    for (var s = 0; s < S; s++) {
      var u0 = s / S, u1 = (s + 1) / S;
      var a = [lerp(p0[0], p1[0], u0), lerp(p0[1], p1[1], u0)], b = [lerp(p0[0], p1[0], u1), lerp(p0[1], p1[1], u1)];
      var c = [lerp(p3[0], p2[0], u0), lerp(p3[1], p2[1], u0)], d = [lerp(p3[0], p2[0], u1), lerp(p3[1], p2[1], u1)];
      var sw = (u1 - u0) * iw, ov = s === S - 1 ? 0 : Math.max(2, Math.abs(b[0] - a[0]) * 0.08);
      x.save();
      x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0] + ov, b[1]); x.lineTo(d[0] + ov, d[1]); x.lineTo(c[0], c[1]); x.closePath(); x.clip();
      x.transform((b[0] - a[0]) / sw, (b[1] - a[1]) / sw, (c[0] - a[0]) / ih, (c[1] - a[1]) / ih, a[0], a[1]);
      var ext = s === S - 1 ? 0 : Math.min(iw - u1 * iw, sw * 0.12); x.drawImage(img, u0 * iw, 0, sw + ext, ih, 0, 0, sw + ext, ih);
      x.restore();
    }
    x.restore();
  }

  // ================================================================ the six effects
  var FX = {};

  // ---- 1. Hologram projector: photos on a rotating prism, beamed up from a glowing ring
  FX.holo = {
    photos: true, defaultBg: 'sample',
    len: function (st) { return st.len; },
    draw: function (x, st, t, W, H, A) {
      var m = Math.min(W, H), h = m * st.size / 100, w = h * st.aspect, N = Math.max(3, Math.round(st.faces));
      var cx = W * st.x / 100, base = H * st.y / 100, col = st.glow;
      var e = c01((t - st.enterAt) / Math.max(0.05, st.enterDur)), ex = st.exitAt > 0 ? c01((t - st.exitAt) / 0.6) : 0;
      if (e <= 0) return;
      var k = E.back(e) * (1 - E.smooth(ex)), al = c01(e * 2.5) * (1 - ex), ringA = c01(e * 4) * (1 - ex);
      // ring on the "hand": an ellipse with a glowing stroke
      var rx = h * 0.2 * st.ring / 100, ry = rx * 0.32;
      x.save(); x.globalAlpha = ringA;
      x.shadowColor = col; x.shadowBlur = h * 0.08; x.strokeStyle = col; x.lineWidth = h * 0.018;
      x.beginPath(); x.ellipse(cx, base, rx, ry, 0, 0, TAU); x.stroke(); x.stroke();
      x.fillStyle = rgba(col, 0.28); x.beginPath(); x.ellipse(cx, base, rx * 0.65, ry * 0.65, 0, 0, TAU); x.fill();
      x.restore();
      if (k <= 0.001) return;
      var rot = t * st.speed * TAU + 0.35, r = w / (2 * Math.tan(Math.PI / N)), R = r / Math.cos(Math.PI / N);
      var T = st.tilt * Math.PI / 180, f = h * 4.5, cy = base - h * 0.22 - h * 0.5 * k + Math.sin(t * 1.7) * h * 0.018;
      function P(px, py, pz) { var y2 = py * Math.cos(T) - pz * Math.sin(T), z2 = py * Math.sin(T) + pz * Math.cos(T), s = f / (f - z2); return [cx + px * s, cy + y2 * s, z2]; }
      var faces = [];
      for (var i = 0; i < N; i++) {
        var a0 = rot + i * TAU / N - Math.PI / N, a1 = a0 + TAU / N, hh = h / 2 * k;
        var tl = P(Math.sin(a0) * R * k, -hh, Math.cos(a0) * R * k), tr2 = P(Math.sin(a1) * R * k, -hh, Math.cos(a1) * R * k);
        var br = P(Math.sin(a1) * R * k, hh, Math.cos(a1) * R * k), bl = P(Math.sin(a0) * R * k, hh, Math.cos(a0) * R * k);
        faces.push({ i: i, pts: [tl, tr2, br, bl], z: (tl[2] + tr2[2] + br[2] + bl[2]) / 4, front: Math.cos(rot + i * TAU / N) > 0 });
      }
      faces.sort(function (a, b) { return a.z - b.z; });
      // light beam from the ring up to the prism
      var minX = 1e9, maxX = -1e9, botY = -1e9;
      faces.forEach(function (fc) { fc.pts.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); }); botY = Math.max(botY, fc.pts[2][1], fc.pts[3][1]); });
      if (st.beam) {
        x.save(); x.globalAlpha = al * 0.9; x.globalCompositeOperation = 'lighter';
        var bg = x.createLinearGradient(0, base, 0, botY - h * 0.6 * k); bg.addColorStop(0, rgba(col, 0.42)); bg.addColorStop(1, rgba(col, 0));
        x.fillStyle = bg; x.beginPath(); x.moveTo(cx - rx * 0.7, base); x.lineTo(minX, botY - h * 0.6 * k); x.lineTo(maxX, botY - h * 0.6 * k); x.lineTo(cx + rx * 0.7, base); x.closePath(); x.fill();
        x.restore();
      }
      var photos = A.photos, radius = st.radius / 100;
      faces.forEach(function (fc) {
        var img = cropped(photos[fc.i % photos.length], w / h, radius, 520);
        if (img) drawQuad(x, img, fc.pts[0], fc.pts[1], fc.pts[2], fc.pts[3], al * (fc.front ? 1 : 0.32), 6);
        // glowing edges
        x.save(); x.globalAlpha = al * (fc.front ? 0.9 : 0.35); x.strokeStyle = lighten(col, 0.35); x.lineWidth = Math.max(1, h * 0.006);
        x.shadowColor = col; x.shadowBlur = h * 0.05 * st.edge / 100;
        x.beginPath(); x.moveTo(fc.pts[0][0], fc.pts[0][1]); for (var q = 1; q < 4; q++) x.lineTo(fc.pts[q][0], fc.pts[q][1]); x.closePath(); x.stroke();
        x.restore();
      });
      // a soft hologram sheen over everything
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = al * 0.05;
      var sh = x.createRadialGradient(cx, cy, 0, cx, cy, h * 0.8); sh.addColorStop(0, rgba(col, 0.6)); sh.addColorStop(1, rgba(col, 0));
      x.fillStyle = sh; x.fillRect(cx - h, cy - h, h * 2, h * 2); x.restore();
    }
  };

  // ---- 2. Floating photo cards: tilted, glowing-edge cards pop out around the speaker and float
  var CARD_LAYOUTS = {
    around: [[0.17, 0.3], [0.82, 0.42], [0.2, 0.7], [0.8, 0.76], [0.5, 0.1], [0.1, 0.5], [0.9, 0.58], [0.5, 0.9]],
    sides: [[0.14, 0.26], [0.86, 0.34], [0.12, 0.52], [0.88, 0.6], [0.15, 0.78], [0.85, 0.86], [0.1, 0.1], [0.9, 0.12]],
    bottom: [[0.18, 0.78], [0.5, 0.82], [0.82, 0.78], [0.34, 0.66], [0.66, 0.66], [0.1, 0.62], [0.9, 0.62], [0.5, 0.56]],
    top: [[0.18, 0.2], [0.5, 0.14], [0.82, 0.2], [0.34, 0.34], [0.66, 0.34], [0.1, 0.38], [0.9, 0.38], [0.5, 0.42]]
  };
  FX.cards = {
    photos: true, defaultBg: 'sample',
    len: function (st) { return st.len; },
    draw: function (x, st, t, W, H, A) {
      var n = Math.max(1, Math.min(8, Math.round(st.count))), L = CARD_LAYOUTS[st.layout] || CARD_LAYOUTS.around;
      var cw = W * st.size / 100, ch = cw * 4 / 3;
      for (var i = 0; i < n; i++) {
        var start = st.first + i * st.stagger, p = c01((t - start) / 0.55);
        if (p <= 0) continue;
        var ex = st.exitAt > 0 ? c01((t - st.exitAt - i * 0.05) / 0.45) : 0;
        if (ex >= 1) continue;
        var pos = L[i % L.length], ang = (rand(i + st.seed * 7) * 2 - 1) * st.tilt;
        var bob = Math.sin(t * 1.25 + i * 1.9) * ch * 0.03 * st.float / 100, sway = Math.sin(t * 0.9 + i * 1.3) * 2.2 * st.float / 100;
        var sc = E.back(p) * (1 + 0.25 * E.smooth(ex)), al = c01(p * 2) * (1 - ex);
        var flip = 0.55 + 0.45 * E.out(p);   // a quick 3D "turn" towards the viewer as it pops in
        x.save(); x.globalAlpha = al;
        x.translate(W * pos[0], H * pos[1] + bob - (1 - E.out(p)) * ch * 0.15);
        x.rotate((ang + sway + (1 - E.out(p)) * 18) * Math.PI / 180); x.scale(sc * flip, sc);
        var img = cropped(A.photos[i % A.photos.length], 3 / 4, st.radius / 100, 480), rad = cw * st.radius / 100;
        // glow + light border
        x.shadowColor = st.edge; x.shadowBlur = cw * 0.12 * st.glow / 100;
        x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, -cw / 2 - cw * 0.018, -ch / 2 - cw * 0.018, cw * 1.036, ch + cw * 0.036, rad * 1.08); x.fill();
        x.shadowBlur = 0;
        if (img) x.drawImage(img, -cw / 2, -ch / 2, cw, ch);
        // glossy top highlight
        var gl = x.createLinearGradient(0, -ch / 2, 0, 0); gl.addColorStop(0, 'rgba(255,255,255,.22)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gl; rr(x, -cw / 2, -ch / 2, cw, ch, rad); x.fill();
        x.restore();
      }
    }
  };

  // ---- 3. Profile showcase: a channel card whose video frame cycles through your clips, with an arrow to a glowing label
  FX.profile = {
    photos: true, defaultBg: 'dark',
    len: function (st) { return st.first + Math.max(1, lines(st.labels).length) * st.itemDur + 0.6; },
    draw: function (x, st, t, W, H, A) {
      var labels = lines(st.labels); if (!labels.length) labels = ['Your label'];
      var cw = W * st.size / 100, u = cw / 100, cx = W * st.x / 100, top = H * st.y / 100 - cw * 0.55;
      var f = fontOf(st, 600), e = E.out(c01(t / 0.6));
      x.save(); x.globalAlpha = e; x.translate(0, (1 - e) * u * 6);
      var l = cx - cw / 2;
      // avatar
      var av = u * 22, ax = l + av / 2, ay = top + av / 2;
      x.save(); x.beginPath(); x.arc(ax, ay, av / 2, 0, TAU); x.clip();
      if (A.avatar) { var ai = cropped(A.avatar, 1, 0, 300); x.drawImage(ai, ax - av / 2, ay - av / 2, av, av); }
      else { var ag = x.createLinearGradient(ax - av / 2, ay - av / 2, ax + av / 2, ay + av / 2); ag.addColorStop(0, st.accent); ag.addColorStop(1, darken(st.accent, 0.5)); x.fillStyle = ag; x.fillRect(ax - av / 2, ay - av / 2, av, av);
        x.fillStyle = '#fff'; setFont(x, f, av * 0.42, 700); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(st.name || 'A').trim().charAt(0).toUpperCase(), ax, ay + av * 0.02); }
      x.restore();
      // name, tick, lines, buttons
      var tx = l + av + u * 5; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.fillStyle = '#fff'; setFont(x, f, u * 7.2, 700); x.fillText(st.name, tx, top + u * 7);
      var nw = x.measureText(st.name).width;
      if (st.verified) { var vx = tx + nw + u * 3.2, vy = top + u * 4.6; x.fillStyle = '#e8e8ea'; x.beginPath(); x.arc(vx, vy, u * 2.3, 0, TAU); x.fill(); x.strokeStyle = '#111'; x.lineWidth = u * 0.6; x.beginPath(); x.moveTo(vx - u, vy); x.lineTo(vx - u * 0.2, vy + u * 0.8); x.lineTo(vx + u * 1.1, vy - u * 0.8); x.stroke(); }
      x.fillStyle = 'rgba(255,255,255,.55)'; setFont(x, f, u * 3, 500); x.fillText(st.handle, tx, top + u * 11.5);
      x.fillStyle = 'rgba(255,255,255,.45)'; x.fillText(st.bio, tx, top + u * 15.5);
      setFont(x, f, u * 2.8, 600);
      var b1w = x.measureText(st.btn1).width + u * 7, by = top + u * 18.5, bh = u * 6;
      x.fillStyle = '#f2f2f2'; rr(x, tx, by, b1w, bh, bh / 2); x.fill(); x.fillStyle = '#111'; x.textAlign = 'center'; x.fillText(st.btn1, tx + b1w / 2, by + bh * 0.66);
      if (st.btn2) { var b2w = x.measureText(st.btn2).width + u * 7; x.fillStyle = 'rgba(255,255,255,.12)'; rr(x, tx + b1w + u * 2.5, by, b2w, bh, bh / 2); x.fill(); x.fillStyle = '#fff'; x.fillText(st.btn2, tx + b1w + u * 2.5 + b2w / 2, by + bh * 0.66); }
      // media frame cycling through the photos
      var fy = top + av + u * 8, fw = cw, fh = cw * 0.56, idx = Math.max(0, Math.min(labels.length - 1, Math.floor((t - st.first) / st.itemDur)));
      var local = t - st.first - idx * st.itemDur, sw = c01(local / 0.35);
      x.save(); rr(x, l, fy, fw, fh, u * 4); x.clip(); x.fillStyle = '#111'; x.fillRect(l, fy, fw, fh);
      function frame(j, a, z) { var img = cropped(A.photos[j % A.photos.length], fw / fh, 0, 900); if (!img) return; x.save(); x.globalAlpha = a; var zz = 1 + z; x.drawImage(img, l - fw * (zz - 1) / 2, fy - fh * (zz - 1) / 2, fw * zz, fh * zz); x.restore(); }
      if (idx > 0 && sw < 1 && t >= st.first) frame(idx - 1, 1, 0.06);
      frame(idx, t < st.first ? 1 : (idx === 0 ? 1 : E.out(sw)), 0.06 * c01(local / st.itemDur));
      x.restore();
      x.save(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = u * 0.5; rr(x, l, fy, fw, fh, u * 4); x.stroke(); x.restore();
      // curved arrow + glowing label for the current item
      if (t >= st.first) {
        var ap = E.out(c01(local / 0.5)), x0 = l + fw * 0.22, y0 = fy + fh + u * 2, x1 = l + fw * 0.34, y1 = fy + fh + u * 15;
        x.save(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = u * 0.6; x.lineCap = 'round';
        x.beginPath(); var STEPS = 24;
        for (var s = 0; s <= Math.round(STEPS * ap); s++) { var q = s / STEPS, px = (1 - q) * (1 - q) * x0 + 2 * (1 - q) * q * (x0 - u * 2) + q * q * x1, py = (1 - q) * (1 - q) * y0 + 2 * (1 - q) * q * y1 + q * q * y1; if (s === 0) x.moveTo(px, py); else x.lineTo(px, py); }
        x.stroke();
        if (ap > 0.95) { x.beginPath(); x.moveTo(x1 - u * 2.4, y1 - u * 2); x.lineTo(x1, y1); x.lineTo(x1 - u * 2.6, y1 + u * 1.6); x.stroke(); }
        x.restore();
        var lp = E.out(c01((local - 0.25) / 0.45)), lab = labels[idx];
        if (lp > 0) {
          setFont(x, f, u * st.labelSize, 700); x.textAlign = 'left'; x.textBaseline = 'middle';
          var lx = x1 + u * 2.5, ly = y1, lw = x.measureText(lab).width;
          x.save(); x.globalAlpha = lp; if ('filter' in x && lp < 1) x.filter = 'blur(' + ((1 - lp) * u * 1.5).toFixed(1) + 'px)';
          x.shadowColor = st.accent; x.shadowBlur = u * 6 * st.labelGlow / 100;
          var lg = x.createLinearGradient(lx, 0, lx + lw, 0); lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.45, lighten(st.accent, 0.55)); lg.addColorStop(1, st.accent);
          x.fillStyle = lg; x.fillText(lab, lx, ly); x.restore();
        }
      }
      x.restore();
    }
  };

  // ---- 4. Badge stack: labelled badges pop in with a bloom and stack up (neon pills, glass cards or solid)
  function parseBadges(s) { return lines(s).map(function (q) { var p = q.split('|'); return { text: p[0].trim(), icon: (p[1] || 'shield').trim().toLowerCase() }; }); }
  FX.badges = {
    photos: false, defaultBg: 'sample',
    len: function (st) { return st.first + Math.max(1, parseBadges(st.items).length) * st.gap + st.hold; },
    draw: function (x, st, t, W, H, A) {
      var items = parseBadges(st.items), m = Math.min(W, H), h = m * st.size / 100, f = fontOf(st, 500);
      var style = st.style, col = st.accent, n = items.length, shown = 0;
      for (var q = 0; q < n; q++) if (t >= st.first + q * st.gap) shown = q + 1;
      var step = style === 'glass' && st.direction === 'overlap' ? h * 0.62 : h * (1 + st.spacing / 100);
      var shift = st.recentre ? -(Math.max(0, shown - 1) * step) / 2 : 0;   // keep the stack centred as it grows
      var shiftPrev = st.recentre ? -(Math.max(0, shown - 2) * step) / 2 : 0, sp = shown ? E.out(c01((t - (st.first + (shown - 1) * st.gap)) / 0.4)) : 1;
      var oy = lerp(shiftPrev, shift, sp);
      for (var i = 0; i < n; i++) {
        var start = st.first + i * st.gap, p = (t - start) / 0.6;
        if (p <= 0) continue;
        var e = E.expo(c01(p)), pop = st.pop / 100, sc = lerp(pop, 1, e), bloom = 1 - c01(p * 1.4);
        var dir = st.direction === 'up' ? -1 : 1, cx = W * st.x / 100 + (st.direction === 'overlap' ? (i % 2 ? 1 : -1) * h * 0.25 * Math.min(1, i) : 0);
        var cy = H * st.y / 100 + dir * i * step + (st.direction === 'up' ? -oy : oy);
        var it = items[i], ih = h * 0.6;
        setFont(x, f, h * 0.48, style === 'glass' ? 500 : 500);
        var tw = x.measureText(it.text).width, hasIcon = it.icon !== 'none', bw = h * 0.55 * 2 + (hasIcon ? ih + h * 0.22 : 0) + tw;
        if (style === 'glass') bw = h * 0.3 + h * 0.86 + h * 0.3 + tw + h * 0.45;
        x.save(); x.translate(cx, cy); x.scale(sc, sc);
        if (st.direction === 'overlap') x.rotate(((i % 2 ? 1 : -1) * 3 + (1 - e) * 6) * Math.PI / 180);
        x.globalAlpha = c01(p * 3);
        var l = -bw / 2, tp = -h / 2;
        if (style === 'neon') {
          // bright pill with a strong cyan bloom, extra bright as it arrives
          x.shadowColor = col; x.shadowBlur = h * (0.55 + bloom * 1.4) * st.glow / 100;
          var g = x.createLinearGradient(0, tp, 0, tp + h); g.addColorStop(0, lighten(col, 0.25)); g.addColorStop(1, col);
          x.fillStyle = g; rr(x, l, tp, bw, h, h / 2); x.fill(); x.fill();
          x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = h * 0.035; rr(x, l, tp, bw, h, h / 2); x.stroke();
          if (bloom > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = bloom * 0.8; var bl = x.createRadialGradient(0, 0, 0, 0, 0, bw * 0.7); bl.addColorStop(0, rgba(col, 0.9)); bl.addColorStop(1, rgba(col, 0)); x.fillStyle = bl; x.fillRect(-bw, -bw * 0.6, bw * 2, bw * 1.2); x.globalCompositeOperation = 'source-over'; x.globalAlpha = c01(p * 3); }
          var ix = l + h * 0.55 + ih / 2;
          if (hasIcon) icon(x, it.icon, ix, 0, ih, '#ffffff', h * 0.06);
          x.fillStyle = '#ffffff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,80,90,.45)'; x.shadowBlur = h * 0.08;
          x.fillText(it.text, l + h * 0.55 + (hasIcon ? ih + h * 0.22 : 0), h * 0.03);
        } else if (style === 'glass') {
          // white card, purple icon tile, text that arrives in the accent colour and settles dark
          x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = h * 0.5; x.shadowOffsetY = h * 0.08;
          x.fillStyle = 'rgba(255,255,255,.97)'; rr(x, l, tp, bw, h * 1.15, h * 0.18); x.fill();
          x.shadowBlur = 0; x.shadowOffsetY = 0; x.strokeStyle = rgba(col, 0.35); x.lineWidth = h * 0.03; rr(x, l, tp, bw, h * 1.15, h * 0.18); x.stroke();
          var ts = h * 0.86, tl = l + h * 0.15, tt = tp + (h * 1.15 - ts) / 2;
          var tg = x.createLinearGradient(tl, tt, tl + ts, tt + ts); tg.addColorStop(0, '#2a2a33'); tg.addColorStop(1, '#141419');
          x.fillStyle = tg; rr(x, tl, tt, ts, ts, ts * 0.22); x.fill();
          if (hasIcon) icon(x, it.icon === 'shield' ? 'user' : it.icon, tl + ts / 2, tt + ts / 2 + ts * 0.04, ts * 0.75, col, h * 0.06);
          x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = mixHex(col, '#2b2b2e', c01((p - 0.6) / 0.8));
          x.fillText(it.text, tl + ts + h * 0.28, tp + h * 0.6);
        } else {
          x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = h * 0.4;
          x.fillStyle = '#121214'; rr(x, l, tp, bw, h, h / 2); x.fill(); x.shadowBlur = 0;
          x.strokeStyle = rgba(col, 0.6); x.lineWidth = h * 0.04; rr(x, l, tp, bw, h, h / 2); x.stroke();
          if (hasIcon) icon(x, it.icon, l + h * 0.55 + ih / 2, 0, ih, col, h * 0.06);
          x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(it.text, l + h * 0.55 + (hasIcon ? ih + h * 0.22 : 0), h * 0.03);
        }
        x.restore();
      }
    }
  };

  // ---- 5. Emphasis captions: words appear one by one; *starred* words get a highlighter, a circle, a pill or a glow
  function parsePhrase(s) {
    var out = [], re = /\*([^*]+)\*|(\S+)/g, mm;
    while ((mm = re.exec(s))) { if (mm[1]) mm[1].split(/\s+/).forEach(function (w) { out.push({ w: w, em: true }); }); else out.push({ w: mm[2], em: false }); }
    return out;
  }
  function capTimeline(st) {
    var t = st.first, out = [];
    lines(st.captions).forEach(function (p) { var ws = parsePhrase(p), dur = ws.length / Math.max(0.5, st.wps); out.push({ words: ws, start: t, end: t + dur + st.hold }); t += dur + st.hold + 0.15; });
    return { items: out, end: t };
  }
  FX.captions = {
    photos: false, defaultBg: 'sample',
    len: function (st) { return capTimeline(st).end + 0.4; },
    draw: function (x, st, t, W, H, A) {
      var TL = capTimeline(st), m = Math.min(W, H), size = m * st.size / 100, f = fontOf(st, 500), fe = fontOf(st, 700);
      TL.items.forEach(function (ph) {
        if (t < ph.start || t > ph.end + 0.25) return;
        var out = c01((t - ph.end) / 0.22);
        // lay the words out in centred lines
        var maxW = W * st.width / 100, rows = [[]], rw = [0], space = size * 0.28;
        ph.words.forEach(function (o) {
          var s = o.em ? size * st.emScale / 100 : size; setFont(x, o.em ? fe : f, s, o.em ? fe.w : f.w);
          o.s = s; o.ww = x.measureText(o.w).width; var r = rows.length - 1;
          if (rows[r].length && rw[r] + space + o.ww > maxW) { rows.push([]); rw.push(0); r++; }
          rw[r] += (rows[r].length ? space : 0) + o.ww; rows[r].push(o);
        });
        var lh = size * 1.12, cy = H * st.y / 100 - (rows.length - 1) * lh / 2, idx = 0;
        rows.forEach(function (row, ri) {
          var xx = W / 2 - rw[ri] / 2, yy = cy + ri * lh + (ri === rows.length - 1 && row.some(function (o) { return o.em; }) ? size * 0.12 : 0);
          row.forEach(function (o) {
            var at = ph.start + idx / Math.max(0.5, st.wps), p = c01((t - at) / 0.28); idx++;
            if (p > 0) {
              var e = E.out(p), al = e * (1 - out);
              x.save(); x.globalAlpha = al; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
              if (o.em) {
                var pe = c01((t - at) / 0.45), pop = 1 + (st.emStyle === 'pill' || st.emStyle === 'glow' ? 0.35 : 0.18) * (1 - E.back(pe));
                var mx = xx + o.ww / 2, my = yy - o.s * 0.35;
                x.translate(mx, my); x.scale(pop, pop); x.translate(-mx, -my);
                if (st.emStyle === 'highlight') {
                  var hp = E.out(c01((t - at) / 0.4)); x.fillStyle = st.accent; x.fillRect(xx - o.s * 0.06, yy - o.s * 0.82, (o.ww + o.s * 0.12) * hp, o.s * 0.98);
                } else if (st.emStyle === 'pill') {
                  x.fillStyle = st.accent; rr(x, xx - o.s * 0.14, yy - o.s * 0.86, o.ww + o.s * 0.28, o.s * 1.08, o.s * 0.22); x.fill();
                }
                setFont(x, fe, o.s, fe.w);
                if (st.emStyle === 'glow') { x.shadowColor = st.accent; x.shadowBlur = o.s * 0.5; x.fillStyle = lighten(st.accent, 0.2); }
                else x.fillStyle = st.emStyle === 'colour' ? st.accent : st.color;
                if (st.shadow && st.emStyle !== 'glow') { x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = o.s * 0.2; }
                x.fillText(o.w, xx, yy);
                if (st.emStyle === 'circle') {   // a hand-drawn loop around the word
                  var cp = E.out(c01((t - at - 0.1) / 0.55)); x.shadowColor = st.accent; x.shadowBlur = o.s * 0.25; x.strokeStyle = st.accent; x.lineWidth = o.s * 0.06; x.lineCap = 'round';
                  x.beginPath(); var a0 = Math.PI * 0.95, sweep = TAU * 1.06 * cp, ecx = xx + o.ww / 2, ecy = yy - o.s * 0.33, erx = o.ww * 0.62 + o.s * 0.2, ery = o.s * 0.62;
                  for (var s2 = 0; s2 <= 40; s2++) { var aa = a0 + sweep * s2 / 40, wob = 1 + 0.04 * Math.sin(aa * 3); var px = ecx + Math.cos(aa) * erx * wob, py = ecy + Math.sin(aa) * ery * 0.9 * wob - (s2 / 40) * o.s * 0.08; if (s2) x.lineTo(px, py); else x.moveTo(px, py); }
                  x.stroke();
                }
              } else {
                setFont(x, f, o.s, f.w); x.fillStyle = st.color;
                if (st.shadow) { x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = o.s * 0.2; }
                x.fillText(o.w, xx, yy + (1 - e) * o.s * 0.25);
              }
              x.restore();
            }
            xx += o.ww + space;
          });
        });
      });
    }
  };

  // ---- 6. Number counter: money that counts up with accent digits, or a big glowing number with a label
  function fmtNum(v, st) {
    var d = Math.max(0, Math.min(4, Math.round(st.decimals))), s = Math.abs(v).toFixed(d), parts = s.split('.'), sep = st.sep === 'comma' ? ',' : st.sep === 'dot' ? '.' : st.sep === 'space' ? ' ' : '';
    var int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    return (v < 0 ? '-' : '') + int + (d ? (st.sep === 'dot' ? ',' : '.') + parts[1] : '');
  }
  FX.counter = {
    photos: false, defaultBg: 'sample',
    len: function (st) { return st.len; },
    draw: function (x, st, t, W, H, A) {
      var m = Math.min(W, H), size = m * st.size / 100, f = fontOf(st, 700), cx = W * st.x / 100, cy = H * st.y / 100;
      var p = c01((t - st.first) / Math.max(0.05, st.dur)), v = lerp(st.from, st.to, (E[st.ease] || E.out)(p));
      if (t < st.first - 0.35) return;
      var inp = c01((t - st.first + 0.35) / 0.4), ex = st.exitAt > 0 ? c01((t - st.exitAt) / 0.4) : 0;
      if (ex >= 1) return;
      var txt = fmtNum(v, st), full = st.prefix + txt + st.suffix;
      x.save(); x.globalAlpha = c01(inp * 2) * (1 - ex);
      if (st.style === 'big') {
        var sc = lerp(0.35, 1, E.back(inp)) * (1 + 0.15 * ex), bl = (1 - inp) * size * 0.08;
        x.translate(cx, cy + Math.sin(t * 1.4) * size * 0.015); x.scale(sc, sc);
        setFont(x, f, size * 1.6, 800); x.textAlign = 'center'; x.textBaseline = 'middle';
        if (bl > 0.3 && 'filter' in x) x.filter = 'blur(' + bl.toFixed(1) + 'px)';
        var g = x.createLinearGradient(0, -size * 0.7, 0, size * 0.7); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, lighten(st.accent, 0.55)); g.addColorStop(1, st.accent);
        x.globalCompositeOperation = 'lighter'; x.shadowColor = st.accent; x.shadowBlur = size * 0.6 * st.glow / 100; x.fillStyle = rgba(st.accent, 0.6); x.fillText(full, 0, 0);
        x.globalCompositeOperation = 'source-over'; x.shadowBlur = size * 0.15; x.shadowColor = rgba(st.accent, 0.9); x.fillStyle = g; x.fillText(full, 0, 0); x.fillText(full, 0, 0);
        x.globalCompositeOperation = 'lighter'; x.shadowBlur = size * 0.9 * st.glow / 100; x.shadowColor = st.accent; x.globalAlpha *= 0.45; x.fillStyle = '#fff4e6'; x.fillText(full, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = c01(inp * 2) * (1 - ex);
        x.filter = 'none';
        if (st.label) {
          var nw = x.measureText(full).width; setFont(x, fontOf(st, 600), size * 0.2, 600); x.textAlign = 'left'; x.fillStyle = '#fff'; x.shadowBlur = size * 0.1; x.shadowColor = 'rgba(0,0,0,.6)';
          var ls = st.label.split('/'); for (var i = 0; i < ls.length; i++) x.fillText(ls[i].trim(), nw / 2 + size * 0.06, -size * 0.38 + i * size * 0.24);
        }
      } else {
        var sc2 = lerp(0.75, 1, E.back(inp)); x.translate(cx, cy); x.scale(sc2, sc2);
        setFont(x, f, size, 700); x.textBaseline = 'middle'; x.textAlign = 'left';
        var cut = st.style === 'money' ? (st.prefix + txt).search(/[,. ]/) : -1, head = cut > 0 ? (st.prefix + txt).slice(0, cut) : '', rest = full.slice(head.length);
        var tw = x.measureText(full).width, sx = -tw / 2;
        x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = size * 0.18;
        if (head) { x.fillStyle = st.accent; x.shadowColor = rgba(st.accent, 0.55); x.shadowBlur = size * 0.25 * st.glow / 100; x.fillText(head, sx, 0); sx += x.measureText(head).width; x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = size * 0.18; }
        x.fillStyle = st.color; x.fillText(rest, sx, 0);
      }
      x.restore();
    }
  };

  // ================================================================ shared widget
  var MUXER_URL = 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.min.js';
  function loadScript(url, global) {
    if (window[global]) return Promise.resolve();
    return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = url; s.onload = function () { window[global] ? ok() : fail(new Error('load')); }; s.onerror = fail; document.head.appendChild(s); });
  }
  var chan = window.MessageChannel ? new MessageChannel() : null, waiting = [];
  if (chan) chan.port1.onmessage = function () { var f = waiting.shift(); if (f) f(); };
  function yieldNow() { return new Promise(function (r) { if (chan) { waiting.push(r); chan.port2.postMessage(0); } else setTimeout(r, 0); }); }
  async function pickCodec(w, h, fps, bitrate) {
    var list = ['avc1.640033', 'avc1.64002A', 'avc1.4D0033', 'avc1.4D002A', 'avc1.640028'];
    for (var i = 0; i < list.length; i++) { try { var s = await VideoEncoder.isConfigSupported({ codec: list[i], width: w, height: h, bitrate: bitrate, framerate: fps }); if (s.supported) return list[i]; } catch (e) {} }
    return null;
  }
  function saveBlob(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000); }
  function seek(vd, t) {
    return new Promise(function (ok) {
      t = vd.duration ? t % vd.duration : 0;
      if (Math.abs(vd.currentTime - t) < 0.0005 && vd.readyState >= 2) return ok();
      var done = false; function fin() { if (!done) { done = true; vd.removeEventListener('seeked', fin); ok(); } }
      vd.addEventListener('seeked', fin); vd.currentTime = t; setTimeout(fin, 2000);
    });
  }
  function loadImage(file) {
    return new Promise(function (ok, fail) { var u = URL.createObjectURL(file), img = new Image(); img.onload = function () { var k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c); }; img.onerror = function () { URL.revokeObjectURL(u); fail(); }; img.src = u; });
  }
  function drawBackground(x, st, bg, W, H) {
    if (st.bg === 'transparent') { x.clearRect(0, 0, W, H); return; }
    if (st.bg === 'colour') { x.fillStyle = st.bgColor; x.fillRect(0, 0, W, H); return; }
    if (st.bg === 'dark') { x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, W, H); var v = x.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.7); v.addColorStop(0, 'rgba(255,255,255,.05)'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v; x.fillRect(0, 0, W, H); return; }
    if (st.bg === 'media' && bg) { var bw = bg.videoWidth || bg.width, bh = bg.videoHeight || bg.height, k = Math.max(W / bw, H / bh); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); try { x.drawImage(bg, (W - bw * k) / 2, (H - bh * k) / 2, bw * k, bh * k); } catch (e) {} return; }
    x.drawImage(samplePresenter(W, H), 0, 0);
  }

  function Widget(root) {
    var kind = root.getAttribute('data-rx'), F = FX[kind];
    var cv = root.querySelector('[data-rx-canvas]'), stage = root.querySelector('.anv-rx__stage'), x = cv.getContext('2d');
    var status = root.querySelector('[data-rx-status]'), bar = root.querySelector('[data-rx-progress]'), scrub = root.querySelector('[data-rx-scrub]');
    var st = { format: '9x16', font: null }, A = { photos: [], avatar: null }, bgMedia = null, userPhotos = [];
    Array.prototype.forEach.call(root.querySelectorAll('[data-rx-opt]'), read);
    function read(el) {
      var k = el.getAttribute('data-rx-opt');
      if (el.type === 'checkbox') st[k] = el.checked;
      else if (el.type === 'range' || el.type === 'number' || el.hasAttribute('data-num')) st[k] = parseFloat(el.value);
      else st[k] = el.value;
    }
    function photos() { A.photos = userPhotos.length ? userPhotos : [0, 1, 2, 3, 4, 5].map(samplePhoto); }
    photos();
    var playing = true, t = 0, last = 0;
    function len() { return Math.max(0.5, F.len(st)); }
    function size() {
      var f = FORMATS[st.format], dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 360;
      stage.setAttribute('data-format', st.format); stage.style.aspectRatio = f[0] + ' / ' + f[1];
      cv.width = Math.round(cw * dpr); cv.height = Math.round(cw * dpr * f[1] / f[0]);
    }
    function lenLabel() { root.querySelector('[data-rx-len]').textContent = (Math.round(len() * 10) / 10) + ' s'; }
    function showState() {
      stage.classList.toggle('is--alpha', st.bg === 'transparent');
      root.querySelector('.anv-alpha__fmt').hidden = st.bg !== 'transparent';
      root.querySelector('[data-rx-export]').textContent = st.bg === 'transparent' ? 'Download transparent video ↓' : 'Download video (MP4) ↓';
      var cr = root.querySelector('[data-rx-bgcolour]'); if (cr) cr.hidden = st.bg !== 'colour';
      var mr = root.querySelector('[data-rx-bgmedia]'); if (mr) mr.hidden = st.bg !== 'media';
    }
    function drawAt(tt) {
      var f = FORMATS[st.format], k = cv.width / f[0];
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, k, 0, 0); x.filter = 'none';
      drawBackground(x, st, bgMedia && bgMedia.el, f[0], f[1]);
      try { F.draw(x, st, tt, f[0], f[1], A); } catch (e) { status.textContent = 'Drawing error: ' + e.message; }
    }
    root._anvDraw = drawAt; root._anvState = st; root._anvAssets = A;
    function tick() {
      if (!cv.isConnected) return;
      var now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      var T = len() + 0.6;
      if (playing) {
        t += dt; if (t > T) { t = 0; if (bgMedia && bgMedia.kind === 'video') try { bgMedia.el.currentTime = 0; } catch (e) {} }
        scrub.value = Math.round(t / T * 1000);
      }
      drawAt(t); requestAnimationFrame(tick);
    }
    size(); lenLabel(); showState(); requestAnimationFrame(tick);
    window.addEventListener('resize', size);
    var fontEl = root.querySelector('[data-font]');
    if (fontEl) loadScript('/js/anvora-fonts.js?v=0f7895bd', 'anvFonts').then(function () { anvFonts.bind(fontEl, root.getAttribute('data-rx-font') || 'haffer', function (v) { st.font = v; lenLabel(); }); });

    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el === scrub) { playing = false; root.querySelector('[data-rx-play]').textContent = 'Play'; t = el.value / 1000 * (len() + 0.6); if (bgMedia && bgMedia.kind === 'video') { bgMedia.el.pause(); try { bgMedia.el.currentTime = t % (bgMedia.el.duration || 1); } catch (er) {} } return; }
      var k = el.getAttribute('data-rx-opt'); if (!k) return;
      read(el);
      Array.prototype.forEach.call(root.querySelectorAll('[data-rx-opt="' + k + '"]'), function (o) { if (o !== el && o.type !== 'checkbox') o.value = el.value; });
      lenLabel(); showState();
    });
    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.hasAttribute('data-rx-format')) { st.format = el.value; size(); }
      if (el.hasAttribute('data-rx-bgfile') && el.files[0]) useBg(el.files[0]);
      if (el.hasAttribute('data-rx-photos') && el.files.length) addPhotos(el.files);
      if (el.hasAttribute('data-rx-avatar') && el.files[0]) loadImage(el.files[0]).then(function (c) { A.avatar = c; status.textContent = 'Profile picture added.'; });
      el.value = el.type === 'file' ? '' : el.value;
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-rx-play')) { playing = !playing; b.textContent = playing ? 'Pause' : 'Play'; last = 0; if (bgMedia && bgMedia.kind === 'video') playing ? bgMedia.el.play().catch(function () {}) : bgMedia.el.pause(); }
      if (b.hasAttribute('data-rx-replay')) { t = 0; playing = true; root.querySelector('[data-rx-play]').textContent = 'Pause'; if (bgMedia && bgMedia.kind === 'video') { bgMedia.el.currentTime = 0; bgMedia.el.play().catch(function () {}); } }
      if (b.hasAttribute('data-rx-clearphotos')) { userPhotos = []; photos(); renderTray(); }
      if (b.hasAttribute('data-rx-export')) doExport(b);
    });
    function addPhotos(files) {
      var list = Array.prototype.slice.call(files, 0, 12);
      Promise.all(list.map(function (f) { return loadImage(f).catch(function () { return null; }); })).then(function (cs) {
        cs.forEach(function (c) { if (c) userPhotos.push(c); }); userPhotos = userPhotos.slice(-12); photos(); renderTray();
        status.textContent = userPhotos.length + ' photo' + (userPhotos.length === 1 ? '' : 's') + ' added. They stay on your device.';
      });
    }
    function renderTray() {
      var tray = root.querySelector('[data-rx-tray]'); if (!tray) return;
      tray.innerHTML = '';
      A.photos.forEach(function (c, i) { var im = document.createElement('img'); im.alt = ''; im.src = c.toDataURL('image/jpeg', 0.6); tray.appendChild(im); });
      var lab = root.querySelector('[data-rx-photocount]'); if (lab) lab.textContent = userPhotos.length ? userPhotos.length + ' yours' : 'Sample pictures';
    }
    renderTray();
    function useBg(file) {
      var url = URL.createObjectURL(file);
      if (/^video\//.test(file.type)) {
        var v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
        v.onloadeddata = function () { if (bgMedia && bgMedia.kind === 'video') bgMedia.el.pause(); bgMedia = { kind: 'video', el: v }; v.play().catch(function () {}); status.textContent = 'Background video added (' + Math.round(v.duration * 10) / 10 + ' s). The download is silent; add your audio in your editor.'; };
        v.src = url; v.load();
      } else loadImage(file).then(function (c) { bgMedia = { kind: 'image', el: c }; status.textContent = 'Background photo added.'; });
      var sel = root.querySelector('select[data-rx-opt="bg"]'); if (sel) { sel.value = 'media'; st.bg = 'media'; showState(); }
    }

    async function doExport(b) {
      if (b.disabled) return;
      var label = b.textContent, f = FORMATS[st.format], W = f[0], H = f[1], t0 = performance.now(), snap = Object.assign({}, st), secs = Math.round(len() * 100) / 100, fps = snap.fps || 30;
      var out = document.createElement('canvas'); out.width = W; out.height = H; var ox = out.getContext('2d');
      b.disabled = true; playing = false; if (bgMedia && bgMedia.kind === 'video') bgMedia.el.pause();
      async function frameAt(i, fr) { var tt = i / fr; if (snap.bg === 'media' && bgMedia && bgMedia.kind === 'video') await seek(bgMedia.el, tt); ox.setTransform(1, 0, 0, 1, 0, 0); ox.filter = 'none'; drawBackground(ox, snap, bgMedia && bgMedia.el, W, H); F.draw(ox, snap, tt, W, H, A); return out; }
      function progress(p) { b.textContent = 'Making video… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; }
      try {
        if (snap.bg === 'transparent') {
          var kindF = root.querySelector('[data-alpha-format]').value;
          status.textContent = kindF === 'png' ? 'Saving every frame as a transparent PNG (30 per second)…' : 'Making a transparent WebM video (30 fps)…';
          await loadScript('/js/anvora-export.js?v=f3731377', 'anvExport');
          var res = await anvExport.run({ kind: kindF, w: W, h: H, seconds: secs, prefix: 'anvora-' + kind, render: function () { return out; }, before: function (i, fr) { return frameAt(i, fr); }, onProgress: progress });
          saveBlob(res.blob, 'anvora-' + kind + '-' + snap.format + '-transparent.' + res.ext);
          status.textContent = 'Saved a transparent ' + (res.ext === 'zip' ? 'PNG sequence (ZIP)' : 'WebM') + ': ' + secs + ' s, 30 fps, ' + Math.round(res.blob.size / 1048576 * 10) / 10 + ' MB.';
        } else {
          if (!window.VideoEncoder || !window.VideoFrame) throw new Error('unsupported');
          var total = Math.round(secs * fps), bitrate = fps > 30 ? 14000000 : 10000000, codec = await pickCodec(W, H, fps, bitrate); if (!codec) throw new Error('codec');
          await loadScript(MUXER_URL, 'Mp4Muxer');
          var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: fps }, fastStart: 'in-memory' }), failed = null;
          var enc = new VideoEncoder({ output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); }, error: function (er) { failed = er; } });
          enc.configure({ codec: codec, width: W, height: H, bitrate: bitrate, framerate: fps, avc: { format: 'avc' } });
          for (var i = 0; i < total; i++) {
            if (failed) throw failed;
            var vf = new VideoFrame(await frameAt(i, fps), { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
            enc.encode(vf, { keyFrame: i % fps === 0 }); vf.close();
            while (enc.encodeQueueSize > 6) await yieldNow();
            if (i % 4 === 0) { progress(i / total); await yieldNow(); }
          }
          await enc.flush(); enc.close(); muxer.finalize();
          var blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
          saveBlob(blob, 'anvora-' + kind + '-' + snap.format + '.mp4');
          status.textContent = 'Saved: ' + secs + ' s, ' + W + '×' + H + ', ' + fps + ' fps, ' + Math.round(blob.size / 1048576 * 10) / 10 + ' MB. Made in ' + Math.round((performance.now() - t0) / 1000) + ' s.';
        }
      } catch (err) {
        status.textContent = (err && /webm-unsupported/.test(err.message)) ? 'This browser can’t make transparent WebM videos. Choose “PNG frames (.zip)” instead.'
          : (err && /unsupported|codec/.test(err.message)) ? 'This browser can’t make MP4 videos here. Please use the latest Chrome or Edge on a computer.' : 'Something went wrong: ' + (err && err.message ? err.message : err);
      }
      b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; playing = true; root.querySelector('[data-rx-play]').textContent = 'Pause';
      if (bgMedia && bgMedia.kind === 'video') bgMedia.el.play().catch(function () {});
    }
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-rx]:not([data-rx-init])'), function (el) { el.setAttribute('data-rx-init', '1'); Widget(el); }); }
  window.anvRX = { init: init, FX: FX, samplePhoto: samplePhoto, samplePresenter: samplePresenter, fmtNum: fmtNum };
  init();
})();
