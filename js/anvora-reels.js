/* Anvora reel effects: six overlay effects, plus the green glow reel set (a glowing emerald background and twelve motion pieces) and the red cinematic / dark documentary set (two backgrounds and eleven pieces), in the style of short-form "edited reel" videos.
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

  // ================================================================ green glow reel: a dark emerald glow background and the motion pieces placed on it
  // (glowing video card with avatar bubbles, brief workflow, prize cards, people network, tossed cards, typed text in brackets,
  //  rolling list, scramble text, big caption words, dot-grid stat and a scrolling thumbnail column)
  function V(v, d) { return (v === undefined || v === null || v === '' || (typeof v === 'number' && isNaN(v))) ? d : v; }
  function sb(x, v) { var m = x.getTransform ? x.getTransform() : null; return v * (m ? Math.sqrt(m.a * m.a + m.b * m.b) : 1); }
  function pk(t, at, d) { return c01((t - at) / Math.max(0.01, d || 0.45)); }
  function seg(x, x0, y0, x1, y1, k) { if (k <= 0) return; x.beginPath(); x.moveTo(x0, y0); x.lineTo(lerp(x0, x1, k), lerp(y0, y1, k)); x.stroke(); }
  function drawCover(x, img, l, t, w, h, r) {
    if (!img) return;
    var iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height; if (!iw || !ih) return;
    var k = Math.max(w / iw, h / ih); x.save(); rr(x, l, t, w, h, r); x.clip();
    try { x.drawImage(img, l + (w - iw * k) / 2, t + (h - ih * k) / 2, iw * k, ih * k); } catch (e) {}
    x.restore();
  }
  function brackets(x, l, t, w, h, arm, col, lw) {
    x.save(); x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'square';
    [[l, t, 1, 1], [l + w, t, -1, 1], [l, t + h, 1, -1], [l + w, t + h, -1, -1]].forEach(function (c) { x.beginPath(); x.moveTo(c[0], c[1] + arm * c[3]); x.lineTo(c[0], c[1]); x.lineTo(c[0] + arm * c[2], c[1]); x.stroke(); });
    x.restore();
  }
  function mixc(a, b, k) { return mixHex(a, b, c01(k)); }

  // sample head-and-shoulders portraits (used until you upload your own people)
  var FACE = [['#C68A6A', '#2A1C16'], ['#8D5A41', '#141010'], ['#E0B094', '#4A2E1E'], ['#A8704F', '#1D1512'], ['#D9A07F', '#0F0C0B'], ['#B97A58', '#3A2418'], ['#F0C3A6', '#5B3A24'], ['#9C6648', '#0E0B0A']];
  var faceCache = [];
  function sampleFace(i) {
    if (faceCache[i]) return faceCache[i];
    var c = document.createElement('canvas'); c.width = c.height = 300; var x = c.getContext('2d'), p = FACE[i % FACE.length];
    var g = x.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#F4F4F1'); g.addColorStop(1, '#D5D7D2'); x.fillStyle = g; x.fillRect(0, 0, 300, 300);
    if (i % 4 === 2) { x.fillStyle = p[1]; rr(x, 96, 80, 108, 150, 50); x.fill(); }                       // long hair behind
    x.fillStyle = '#FFFFFF'; x.beginPath(); x.ellipse(150, 330, 122, 112, 0, Math.PI, 0); x.fill();      // white tee
    x.strokeStyle = '#E4E4E0'; x.lineWidth = 3; x.beginPath(); x.ellipse(150, 222, 30, 14, 0, 0, Math.PI); x.stroke();
    x.fillStyle = p[0]; x.fillRect(130, 168, 40, 50);
    x.beginPath(); x.ellipse(150, 135, 45, 57, 0, 0, TAU); x.fill();
    x.fillStyle = p[1]; x.beginPath(); x.ellipse(150, 100, 49, i % 3 === 1 ? 40 : 30, 0, Math.PI, 0); x.fill();
    if (i % 3 === 0) { x.globalAlpha = 0.6; x.beginPath(); x.ellipse(150, 165, 40, 28, 0, 0, Math.PI); x.fill(); x.globalAlpha = 1; }
    x.fillStyle = '#2C6CF0'; x.beginPath(); x.arc(150, 262, 5, 0, TAU); x.fill();                          // a little logo on the tee
    return (faceCache[i] = c);
  }

  // ---- the background: near-black, a soft drifting emerald glow, a fine LED-screen mesh, vignette and grain
  var meshCache = {}, noiseTile = null;
  function meshTile(gap, dot, mode) {
    var g = Math.max(3, Math.round(gap)), key = g + '|' + dot + '|' + mode; if (meshCache[key]) return meshCache[key];
    var c = document.createElement('canvas'); c.width = c.height = g; var x = c.getContext('2d'), r = Math.max(0.5, g * dot / 200);
    if (mode === 'mesh') { x.fillStyle = '#000'; x.fillRect(0, 0, g, g); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(g / 2, g / 2, r, 0, TAU); x.fill(); }
    else { x.fillStyle = '#fff'; x.beginPath(); x.arc(g / 2, g / 2, r, 0, TAU); x.fill(); }
    return (meshCache[key] = c);
  }
  function noise() {
    if (noiseTile) return noiseTile;
    var c = document.createElement('canvas'); c.width = c.height = 192; var x = c.getContext('2d'), d = x.createImageData(192, 192);
    for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return (noiseTile = c);
  }
  function glowBg(x, st, W, H, t, P) {
    var m = Math.min(W, H), M = Math.max(W, H), s = V(st.gStrength, 100) / 100, col = V(st.gGlow, '#1F8A5B'), base = V(st.gBase, '#020805');
    var a = TAU * (t || 0) / (P || 8) * Math.max(1, Math.round(V(st.gSpeed, 1))), dr = V(st.gDrift, 8) / 100;
    x.save();
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    function blob(cx, cy, rad, k, sx) {
      if (k <= 0 || rad <= 0) return;
      x.save(); x.translate(cx, cy); x.scale(sx, 1);
      var g = x.createRadialGradient(0, 0, 0, 0, 0, rad);
      g.addColorStop(0, rgba(col, Math.min(1, 0.85 * k))); g.addColorStop(0.32, rgba(col, Math.min(1, 0.5 * k))); g.addColorStop(0.68, rgba(col, 0.14 * k)); g.addColorStop(1, rgba(col, 0));
      x.fillStyle = g; x.fillRect(-rad, -rad, rad * 2, rad * 2); x.restore();
    }
    var gx = W * V(st.gX, 40) / 100 + Math.sin(a) * W * dr, gy = H * V(st.gY, 10) / 100 + Math.sin(a + 1.3) * H * dr * 0.5;
    blob(gx, gy, M * V(st.gSize, 52) / 100, s, 1.45);
    if (V(st.g2, true)) blob(W - gx * 0.85 + Math.cos(a) * W * dr * 0.6, H * 0.62 + Math.cos(a + 0.7) * H * dr * 0.4, M * V(st.gSize, 52) / 100 * 0.62, s * 0.38, 1.3);
    var vig = V(st.gVig, 70) / 100;
    if (vig > 0) {
      var lg = x.createLinearGradient(0, H * 0.4, 0, H); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,' + (0.55 * vig) + ')'); x.fillStyle = lg; x.fillRect(0, 0, W, H);
      var vg = x.createRadialGradient(W / 2, H * 0.42, m * 0.3, W / 2, H * 0.42, M * 0.78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (0.7 * vig) + ')'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    }
    var mode = V(st.gDots, 'mesh');
    if (mode !== 'off') {
      var tile = meshTile(m * V(st.gDotGap, 8) / 1000, V(st.gDotSize, mode === 'mesh' ? 62 : 26), mode), pat = x.createPattern(tile, 'repeat');
      x.globalAlpha = V(st.gDotOp, mode === 'mesh' ? 32 : 22) / 100; x.globalCompositeOperation = mode === 'mesh' ? 'source-over' : 'overlay';
      x.fillStyle = pat; x.fillRect(0, 0, W, H);
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
    var gr = V(st.gGrain, 10) / 100;
    if (gr > 0) {
      var fr = Math.floor((t || 0) * 24), np = x.createPattern(noise(), 'repeat');
      x.save(); x.globalAlpha = gr * 0.45; x.globalCompositeOperation = 'overlay'; x.translate(-rand(fr) * 192, -rand(fr + 0.5) * 192);
      x.fillStyle = np; x.fillRect(0, 0, W + 192, H + 192); x.restore();
    }
    x.restore();
  }

  // ---- 1. Glow background (with optional title)
  FX.glowbg = {
    loop: true,
    len: function (st) { return st.len; },
    draw: function (x, st, t, W, H, A) {
      var L = lines(st.text); if (!L.length) return;
      var m = Math.min(W, H), size = m * st.size / 100, f = fontOf(st, 500), lh = size * 1.12, e = st.textIn ? E.out(pk(t, 0.2, 0.9)) : 1;
      x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; setFont(x, f, size); x.fillStyle = st.color; x.globalAlpha = e;
      if (e < 1) x.filter = 'blur(' + sb(x, (1 - e) * size * 0.2) + 'px)';
      var y0 = H * st.y / 100 - (L.length - 1) * lh / 2 + (1 - e) * size * 0.35;
      L.forEach(function (q, i) { x.fillText(q, W * st.x / 100, y0 + i * lh); });
      x.restore();
    }
  };

  // ---- 2. Glowing video card: your clip shrinks from full screen into a glowing card, avatar bubbles pop in below
  FX.glowcard = {
    photos: true, faces: true,
    len: function (st) { return st.len; },
    draw: function (x, st, t, W, H, A) {
      var m = Math.min(W, H), cw = m * st.size / 100, ch = cw / st.aspect, cx = W * st.x / 100, cy = H * st.y / 100;
      var k = pk(t, st.first, st.dur), ke = E.smooth(k), media = A.card ? A.card.el : samplePresenter(1280, 720);
      var l, tp, w, h, rad, al = 1, gk;
      if (st.zoom) { l = lerp(0, cx - cw / 2, ke); tp = lerp(0, cy - ch / 2, ke); w = lerp(W, cw, ke); h = lerp(H, ch, ke); rad = lerp(0, cw * st.radius / 100, ke); gk = ke; }
      else { if (k <= 0) return; var sc = lerp(0.82, 1, E.back(k)); w = cw * sc; h = ch * sc; l = cx - w / 2; tp = cy - h / 2; rad = cw * st.radius / 100 * sc; al = c01(k * 2.5); gk = E.out(k); }
      x.save(); x.globalAlpha = al;
      if (st.glow > 0 && gk > 0) {
        x.save(); x.fillStyle = st.glowColor; x.shadowColor = rgba(st.glowColor, Math.min(1, gk * st.glow / 100));
        x.shadowBlur = sb(x, m * 0.08 * st.glow / 100); rr(x, l, tp, w, h, rad); x.fill();
        x.shadowBlur = sb(x, m * 0.025 * st.glow / 100); x.fill(); x.restore();
      }
      drawCover(x, media, l, tp, w, h, rad);
      if (gk > 0 && st.glow > 0) { x.save(); x.globalAlpha = al * gk * 0.9; x.strokeStyle = lighten(st.glowColor, 0.35); x.lineWidth = m * 0.0035; rr(x, l, tp, w, h, rad); x.stroke(); x.restore(); }
      var N = Math.max(0, Math.round(st.count));
      if (N) {
        var br = m * st.bubble / 100, rowW = cw * st.row / 100, baseY = cy + ch / 2 + br * st.drop / 100, mid = (N - 1) / 2, order = [], draws = [], i;
        for (i = 0; i < N; i++) order.push(i);
        order.sort(function (a, b) { return Math.abs(a - mid) - Math.abs(b - mid) || a - b; });
        for (i = 0; i < N; i++) {
          var d = N > 1 ? Math.abs(i - mid) / mid : 0, r = br * (1 - 0.34 * d), px = cx + (N > 1 ? (i / (N - 1) - 0.5) * rowW : 0), py = baseY - br * 0.6 * d * d;
          var q = pk(t, st.bubblesAt + order.indexOf(i) * st.stagger, 0.45); if (q <= 0) continue;
          draws.push({ i: i, d: d, r: r * E.back(q), px: px, py: py, a: c01(q * 3) });
        }
        draws.sort(function (a, b) { return b.d - a.d; });
        draws.forEach(function (b) {
          x.save(); x.globalAlpha = al * b.a; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = sb(x, b.r * 0.45); x.fillStyle = '#fff';
          x.beginPath(); x.arc(b.px, b.py, b.r, 0, TAU); x.fill(); x.shadowBlur = 0;
          var ri = b.r * 0.9; drawCover(x, A.photos[b.i % A.photos.length], b.px - ri, b.py - ri, ri * 2, ri * 2, ri);
          x.restore();
        });
      }
      x.restore();
    }
  };

  // ---- 3. Brief workflow: a document tile, a code card that types itself, dashed lines branching out to people
  FX.flow = {
    photos: true, faces: true,
    len: function (st) { var n = String(st.code || '').replace(/\n/g, '').length; return st.first + 1.25 + n / Math.max(1, st.cps) + 0.75 + Math.max(1, Math.round(st.count)) * 0.15 + st.hold; },
    draw: function (x, st, t, W, H, A) {
      var L = String(st.code || '').split('\n').slice(0, 14), N = Math.max(1, Math.min(5, Math.round(st.count)));
      var s = W * st.size / 100 / 660, cx = W * st.x / 100, cy = H * st.y / 100, mint = st.mint, ink = st.ink, f = fontOf(st, 500);
      var mono = "'Haffer Mono', ui-monospace, Menlo, Consolas, monospace";
      var T0 = st.first, total = L.join('').length, tType = T0 + 1.25, tEnd = tType + total / Math.max(1, st.cps) + 0.15;
      x.save(); x.translate(cx, cy); x.scale(s, s); x.translate(25, 0);
      var leftEdge = -cx / s - 25, lineCol = rgba(st.line, 0.6);
      x.strokeStyle = lineCol; x.lineWidth = 1.6; x.setLineDash([6, 6]);
      seg(x, leftEdge, 0, -348, 0, pk(t, T0, 0.5));
      seg(x, -252, 0, -200, 0, pk(t, T0 + 0.7, 0.25));
      // the code card
      var cw = 330, chh = 52 + L.length * 22 + 22, cl = -200, ct = -chh / 2;
      var trunkX = 175, span = (N - 1) * 128;
      seg(x, 130, 0, trunkX, 0, pk(t, tEnd, 0.25));
      var kv = E.out(pk(t, tEnd + 0.2, 0.35));
      if (kv > 0 && N > 1) { x.beginPath(); x.moveTo(trunkX, -span / 2 * kv); x.lineTo(trunkX, span / 2 * kv); x.stroke(); }
      for (var i = 0; i < N; i++) { var yi = -span / 2 + i * 128; seg(x, trunkX, yi, 202, yi, pk(t, tEnd + 0.5 + i * 0.08, 0.2)); }
      x.setLineDash([]);
      function tile(tx, ty, sz, q, img) {
        if (q <= 0) return; var sc = E.back(q);
        x.save(); x.globalAlpha = c01(q * 3); x.translate(tx, ty); x.scale(sc, sc);
        x.shadowColor = rgba(mint, 0.35); x.shadowBlur = sb(x, 22); x.fillStyle = mint; rr(x, -sz / 2, -sz / 2, sz, sz, 16); x.fill(); x.shadowBlur = 0;
        if (img) drawCover(x, img, -sz / 2 + 5, -sz / 2 + 5, sz - 10, sz - 10, 12);
        x.restore();
      }
      // document tile
      var dq = pk(t, T0 + 0.35, 0.45);
      tile(-300, 0, 96, dq, null);
      if (dq > 0) {
        var ds = E.back(dq); x.save(); x.globalAlpha = c01(dq * 3); x.translate(-300, 0); x.scale(ds, ds);
        x.fillStyle = ink; rr(x, -19, -25, 38, 50, 5); x.fill(); x.fillStyle = mint;
        [-12, -3, 6].forEach(function (yy, j) { x.fillRect(-11, yy, j === 2 ? 14 : 22, 3.5); });
        x.restore();
      }
      var cq = pk(t, T0 + 0.85, 0.45);
      if (cq > 0) {
        var cs = lerp(0.9, 1, E.back(cq));
        x.save(); x.globalAlpha = c01(cq * 2.5); x.translate(cl + cw / 2, 0); x.scale(cs, cs); x.translate(-(cl + cw / 2), 0);
        x.shadowColor = rgba(mint, 0.3); x.shadowBlur = sb(x, 30); x.fillStyle = mint; rr(x, cl, ct, cw, chh, 12); x.fill(); x.shadowBlur = 0;
        x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5; x.stroke();
        x.fillStyle = st.mintHi; rr(x, cl + 7, ct + 7, cw - 14, 30, 7); x.fill();
        x.fillStyle = ink; rr(x, cl + 14, ct + 13, 50, 18, 4); x.fill();
        x.textBaseline = 'middle'; x.font = '700 10px ' + mono; x.fillStyle = mint; x.textAlign = 'center'; x.fillText(String(st.tag || 'BRIEF').slice(0, 8), cl + 39, ct + 22.5);
        x.textAlign = 'left'; x.font = '400 11px ' + mono; x.fillStyle = rgba(ink, 0.7); x.fillText(String(st.path || ''), cl + 72, ct + 22.5);
        var shown = Math.floor(Math.max(0, t - tType) * st.cps), used = 0, caretX = cl + 20, caretY = ct + 63;
        x.font = '400 13px ' + mono; x.fillStyle = ink;
        for (var j = 0; j < L.length; j++) {
          var ln = L[j], take = Math.max(0, Math.min(ln.length, shown - used)); used += ln.length;
          var y = ct + 63 + j * 22;
          if (take > 0) { x.fillText(ln.slice(0, take), cl + 20, y); caretX = cl + 20 + x.measureText(ln.slice(0, take)).width; caretY = y; }
          if (take < ln.length) break;
        }
        if (t < tEnd + 0.3 && t >= tType && Math.floor(t * 3) % 2 === 0) { x.fillRect(caretX + 1, caretY - 8, 7, 16); }
        x.restore();
      }
      for (var n = 0; n < N; n++) tile(250, -span / 2 + n * 128, 96, pk(t, tEnd + 0.6 + n * 0.15, 0.45), A.own ? A.photos[n % A.photos.length] : null);
      for (n = 0; n < N; n++) {
        var q2 = pk(t, tEnd + 0.6 + n * 0.15, 0.45); if (q2 <= 0 || A.own) continue;
        var s2 = E.back(q2); x.save(); x.globalAlpha = c01(q2 * 3); x.translate(250, -span / 2 + n * 128); x.scale(s2, s2);
        var g = x.createLinearGradient(0, -24, 0, 30); g.addColorStop(0, lighten(ink, 0.25)); g.addColorStop(1, ink);
        x.fillStyle = g; x.beginPath(); x.arc(0, -10, 13, 0, TAU); x.fill(); x.beginPath(); x.ellipse(0, 26, 25, 22, 0, Math.PI, 0); x.fill();
        x.restore();
      }
      x.restore();
    }
  };

  // ---- 4. Prize cards: labelled pills pop in, link down to a price card that counts up, then a total card with a swipe-to-confirm bar
  FX.prize = {
    len: function (st) { var tl = FX.prize.times(st); return (st.pool ? tl.swipe + 0.8 : tl.countEnd) + st.hold; },
    times: function (st) {
      var n = Math.max(1, lines(st.labels).length), tp = st.first + (n - 1) * st.stagger + 0.35, bus = tp + 0.1, price = bus + 0.45, countEnd = price + 0.15 + st.countDur;
      var p2 = countEnd + st.pause, pool = p2 + 0.35, poolEnd = pool + 0.25 + st.poolDur, swipe = poolEnd + 0.25;
      return { bus: bus, price: price, countEnd: countEnd, p2: p2, pool: pool, poolEnd: poolEnd, swipe: swipe };
    },
    draw: function (x, st, t, W, H, A) {
      var T = FX.prize.times(st), L = lines(st.labels); if (!L.length) L = ['Option 1'];
      var s = W * st.size / 100 / 760, f = fontOf(st, 500), fb = fontOf(st, 700), mint = st.mint, ink = st.ink;
      var opt = { decimals: 0, sep: st.sep };
      x.save(); x.translate(W * st.x / 100, H * st.y / 100); x.scale(s, s);
      var shift = st.pool ? E.smooth(pk(t, T.p2, 0.8)) * 235 : 0; x.translate(0, -shift + (st.pool ? 40 : 0));
      // pills
      setFont(x, f, 21); var ws = L.map(function (q) { return x.measureText(q).width + 44; }), gap = 24, rowW = ws.reduce(function (a, b) { return a + b; }, 0) + gap * (L.length - 1);
      var px = -rowW / 2, centres = [], py = -150, ph = 58;
      L.forEach(function (q, i) {
        var w = ws[i], c = px + w / 2; centres.push(c); px += w + gap;
        var k = pk(t, st.first + i * st.stagger, 0.4); if (k <= 0) return;
        var ke = E.out(k), sc = lerp(0.9, 1, ke);
        x.save(); x.globalAlpha = c01(k * 3); x.translate(c, py); x.scale(sc, sc);
        x.shadowColor = ke < 1 ? rgba('#3FD0C0', 0.6 * (1 - ke)) : 'rgba(0,0,0,.35)'; x.shadowBlur = sb(x, 18);
        x.fillStyle = mixc('#3FB8B0', st.pill, ke * 1.4); rr(x, -w / 2, -ph / 2, w, ph, 9); x.fill(); x.shadowBlur = 0;
        x.globalAlpha *= c01((k - 0.35) * 3); x.fillStyle = st.pillText; x.textAlign = 'center'; x.textBaseline = 'middle'; setFont(x, f, 21); x.fillText(q, 0, 1);
        x.restore();
      });
      // connector
      var kb = pk(t, T.bus, 0.45);
      if (kb > 0) {
        x.save(); x.strokeStyle = rgba(mint, 0.7); x.lineWidth = 1.6;
        var yb = py + ph / 2, ybus = -96, k1 = c01(kb * 3), k2 = c01(kb * 3 - 1), k3 = c01(kb * 3 - 2);
        centres.forEach(function (c) { seg(x, c, yb, c, ybus, k1); });
        if (centres.length > 1) { seg(x, 0, ybus, centres[0], ybus, k2); seg(x, 0, ybus, centres[centres.length - 1], ybus, k2); }
        seg(x, 0, ybus, 0, -55, k3); x.restore();
      }
      // price card
      var kp = pk(t, T.price, 0.45);
      function cardBox(cxp, cyp, w, h, k) {
        var sc = lerp(0.88, 1, E.back(k)); x.translate(cxp, cyp); x.scale(sc, sc); x.globalAlpha = c01(k * 3);
        x.shadowColor = rgba(mint, 0.35); x.shadowBlur = sb(x, 28); x.fillStyle = mint; rr(x, -w / 2, -h / 2, w, h, 20); x.fill(); x.shadowBlur = 0;
        x.strokeStyle = st.mintHi; x.lineWidth = 3; x.stroke();
      }
      function dollar(cx2, cy2, r, fill) {
        x.fillStyle = fill; x.beginPath(); x.arc(cx2, cy2, r, 0, TAU); x.fill();
        x.strokeStyle = ink; x.lineWidth = r * 0.09; x.beginPath(); x.arc(cx2, cy2, r * 0.55, 0, TAU); x.stroke();
        x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; setFont(x, fb, r * 0.62); x.fillText(st.prefix.trim() || '$', cx2, cy2 + r * 0.03);
      }
      if (kp > 0) {
        var w = 400, h = 110, v = lerp(st.from, st.to, E.out(pk(t, T.price + 0.15, st.countDur)));
        x.save(); cardBox(0, 0, w, h, kp);
        dollar(-w / 2 + 58, 0, 34, '#FFFFFF');
        x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = rgba(ink, 0.75); setFont(x, fb, 11.5); x.fillText(String(st.amountLabel).toUpperCase(), -w / 2 + 110, -20);
        var num = st.prefix + fmtNum(v, opt); x.fillStyle = ink; setFont(x, fb, 46); x.fillText(num, -w / 2 + 108, 28);
        var nw = x.measureText(num).width; setFont(x, f, 21); x.fillStyle = rgba(ink, 0.8); x.fillText(st.suffix, -w / 2 + 112 + nw, 28);
        x.restore();
      }
      // total card
      if (st.pool) {
        var kq = pk(t, T.pool, 0.5);
        if (kq > 0) {
          var w2 = 440, h2 = 200, top = -h2 / 2, l2 = -w2 / 2, v2 = lerp(st.poolFrom, st.poolTo, E.out(pk(t, T.pool + 0.25, st.poolDur))), sw = E.smooth(pk(t, T.swipe, 0.7));
          x.save(); cardBox(0, 250, w2, h2, kq);
          x.fillStyle = st.mintHi; rr(x, l2 + 22, top + 22, 26, 26, 6); x.fill();
          x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; setFont(x, fb, 15); x.fillText(st.prefix.trim() || '$', l2 + 35, top + 36);
          x.textAlign = 'left'; setFont(x, fb, 19); x.fillText(st.poolLabel, l2 + 58, top + 36);
          x.textBaseline = 'alphabetic'; setFont(x, f, 14); x.fillStyle = rgba(ink, 0.55); x.fillText(st.poolLabel, l2 + 24, top + 100);
          x.textAlign = 'right'; x.fillStyle = ink; setFont(x, fb, 30); x.fillText(st.prefix + fmtNum(v2, opt), l2 + w2 - 26, top + 102);
          var bl = l2 + 20, bt = top + 128, bw = w2 - 40, bh = 46;
          x.fillStyle = mixc('#E6F8EC', st.mintHi, sw); x.globalAlpha *= 1; rr(x, bl, bt, bw, bh, 10); x.fill();
          x.textAlign = 'center'; x.textBaseline = 'middle'; setFont(x, f, 13.5);
          if (sw < 1) { x.save(); x.globalAlpha *= 1 - sw; x.fillStyle = rgba(ink, 0.55); x.fillText(st.btn, bl + bw / 2, bt + bh / 2); x.restore(); }
          if (sw > 0.6) { x.save(); x.globalAlpha *= c01((sw - 0.6) / 0.4); x.fillStyle = rgba(ink, 0.85); setFont(x, fb, 13.5); x.fillText(st.done, bl + bw / 2, bt + bh / 2); x.restore(); }
          var kx = lerp(bl + 5, bl + bw - 41, sw);
          if (sw < 1) { x.save(); x.globalAlpha *= 1 - c01((sw - 0.8) / 0.2); x.fillStyle = ink; rr(x, kx, bt + 5, 36, 36, 8); x.fill();
            x.strokeStyle = mint; x.lineWidth = 3; x.beginPath(); x.moveTo(kx + 15, bt + 16); x.lineTo(kx + 22, bt + 23); x.lineTo(kx + 15, bt + 30); x.stroke(); x.restore(); }
          x.restore();
        }
      }
      x.restore();
    }
  };

  // ---- 5. People network: photos scattered across the frame, linked by lines to a glowing name pill in the middle
  FX.network = {
    photos: true, faces: true,
    len: function (st) { var N = Math.max(1, Math.round(st.count)); return Math.max(st.first + N * st.stagger + 0.5, st.first + st.pillAt + 0.3 + N * 0.035 + 1.1) + st.hold; },
    nodes: function (st, W, H, pw, ph) {
      var N = Math.max(1, Math.min(40, Math.round(st.count))), cols = Math.max(1, Math.round(Math.sqrt(N * W / H))), rows = Math.ceil(N / cols), out = [], cells = [];
      for (var i = 0; i < cols * rows; i++) cells.push(i);
      cells.sort(function (a, b) { return rand(a * 3.1 + st.seed) - rand(b * 3.1 + st.seed); });
      var mx = W * st.margin / 100, my = H * st.margin / 100, cwid = (W - mx * 2) / cols, chei = (H - my * 2) / rows, cx = W * st.x / 100, cy = H * st.y / 100;
      for (var n = 0; n < N; n++) {
        var c = cells[n], gx = c % cols, gy = Math.floor(c / cols), r1 = rand(n * 9.7 + st.seed * 2.3), r2 = rand(n * 4.3 + st.seed * 5.1);
        var px = mx + (gx + 0.5 + (r1 - 0.5) * 0.7) * cwid, py = my + (gy + 0.5 + (r2 - 0.5) * 0.7) * chei, sz = lerp(0.65, 1.2, rand(n * 2.9 + st.seed));
        if (Math.abs(px - cx) < pw / 2 + 30 && Math.abs(py - cy) < ph / 2 + 40) py = cy + (py < cy ? -1 : 1) * (ph / 2 + 60 + chei * 0.15);
        out.push({ x: px, y: py, s: sz, at: st.first + rand(n * 1.7 + st.seed * 0.7) * N * st.stagger, i: n });
      }
      return out;
    },
    draw: function (x, st, t, W, H, A) {
      var m = Math.min(W, H), f = fontOf(st, 500), cx = W * st.x / 100, cy = H * st.y / 100, ph = m * st.pillH / 100, ts = ph * 0.42;
      setFont(x, f, ts); var tw = x.measureText(st.label).width, logo = ph * 0.5, pw = tw + ph * 0.6 + (st.logo !== 'none' || A.avatar ? logo + ph * 0.22 : 0);
      var nodes = FX.network.nodes(st, W, H, pw, ph), nS = m * st.size / 100, tPill = st.first + st.pillAt;
      // lines first
      var kl = t - tPill - 0.3;
      if (kl > 0) {
        x.save(); x.strokeStyle = rgba(st.line, 0.55); x.lineWidth = Math.max(1, m * 0.0016);
        nodes.forEach(function (nd, j) {
          var q = E.out(c01((kl - j * 0.035) / 0.45)), dx = nd.x + Math.sin(t * 0.7 + nd.i) * m * 0.004 * st.float, dy = nd.y + Math.cos(t * 0.6 + nd.i * 1.3) * m * 0.004 * st.float;
          if (t >= nd.at) seg(x, cx, cy, dx, dy, q);
        });
        if (st.links) nodes.forEach(function (nd, j) {
          var best = null, bd = 1e12; nodes.forEach(function (o) { if (o === nd) return; var d = (o.x - nd.x) * (o.x - nd.x) + (o.y - nd.y) * (o.y - nd.y); if (d < bd) { bd = d; best = o; } });
          if (best && j % 2 === 0) seg(x, nd.x, nd.y, best.x, best.y, E.out(c01((kl - 0.4 - j * 0.03) / 0.45)));
        });
        x.restore();
      }
      nodes.forEach(function (nd) {
        var q = pk(t, nd.at, 0.4); if (q <= 0) return;
        var sz = nS * nd.s * E.back(q), dx = nd.x + Math.sin(t * 0.7 + nd.i) * m * 0.004 * st.float, dy = nd.y + Math.cos(t * 0.6 + nd.i * 1.3) * m * 0.004 * st.float;
        x.save(); x.globalAlpha = c01(q * 3); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = sb(x, sz * 0.25); x.fillStyle = '#ddd';
        rr(x, dx - sz / 2, dy - sz / 2, sz, sz, sz * st.radius / 100); x.fill(); x.shadowBlur = 0;
        drawCover(x, A.photos[nd.i % A.photos.length], dx - sz / 2, dy - sz / 2, sz, sz, sz * st.radius / 100); x.restore();
      });
      var kp = pk(t, tPill, 0.55);
      if (kp > 0) {
        var ke = E.out(kp), w = pw * lerp(0.15, 1, ke), wh = c01((kp - 0.35) / 0.4);
        x.save(); x.shadowColor = rgba(st.glow, 0.9); x.shadowBlur = sb(x, ph * 0.7); x.fillStyle = mixc(st.glow, st.pill, wh);
        x.globalAlpha = c01(kp * 3); rr(x, cx - w / 2, cy - ph / 2, w, ph, ph * 0.08); x.fill(); x.shadowBlur = sb(x, ph * 0.25); x.fill(); x.shadowBlur = 0;
        x.globalAlpha *= wh; var lx = cx - pw / 2 + ph * 0.3;
        if (A.avatar) { drawCover(x, A.avatar, lx, cy - logo / 2, logo, logo, logo * 0.2); lx += logo + ph * 0.22; }
        else if (st.logo !== 'none') { icon(x, st.logo, lx + logo / 2, cy, logo, st.accent, logo * 0.12); lx += logo + ph * 0.22; }
        x.fillStyle = st.pillText; x.textAlign = 'left'; x.textBaseline = 'middle'; setFont(x, f, ts); x.fillText(st.label, lx, cy + ts * 0.04);
        x.restore();
      }
    }
  };

  // ---- 6. Tossed cards: photo cards fly in from below and land overlapping
  FX.toss = {
    photos: true,
    len: function (st) { return st.len; },
    draw: function (x, st, t, W, H, A) {
      var N = Math.max(1, Math.min(10, Math.round(st.count))), cw = W * st.size / 100, ch = cw / st.aspect, cx = W * st.x / 100, cy = H * st.y / 100;
      var ex = st.exitAt > 0 ? E.smooth(pk(t, st.exitAt, 0.6)) : 0;
      for (var i = 0; i < N; i++) {
        var q = pk(t, st.first + i * st.stagger, st.fly); if (q <= 0) continue;
        var r1 = rand(i * 5.3 + st.seed), r2 = rand(i * 8.9 + st.seed * 1.7), r3 = rand(i * 2.1 + st.seed * 3.3), side = i % 2 ? 1 : -1;
        var fx = cx + (r1 - 0.5) * cw * st.spread / 100, fy = cy + (r2 - 0.5) * ch * st.spread / 100 * 1.2, rot = (r3 - 0.5) * 2 * st.tilt * Math.PI / 180;
        var ke = E.out(q), sx = fx + side * W * 0.18 * (1 - ke), sy = lerp(H + ch, fy, ke) - ex * (H + ch * 2) * (0.8 + r1 * 0.4);
        var a = rot + side * 0.5 * (1 - ke) + ex * side * 0.4, fl = Math.sin(t * 1.2 + i * 1.7) * ch * 0.012 * st.float;
        x.save(); x.translate(sx, sy + fl); x.rotate(a); x.globalAlpha = c01(q * 4) * (1 - ex * 0.6);
        x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = sb(x, ch * 0.12); x.shadowOffsetY = sb(x, ch * 0.04);
        var rad = cw * st.radius / 100, b = cw * st.border / 100;
        x.fillStyle = b > 0 ? st.borderColor : '#222'; rr(x, -cw / 2, -ch / 2, cw, ch, rad); x.fill(); x.shadowColor = 'rgba(0,0,0,0)';
        drawCover(x, A.photos[i % A.photos.length], -cw / 2 + b, -ch / 2 + b, cw - b * 2, ch - b * 2, Math.max(0, rad - b));
        x.restore();
      }
    }
  };

  // ---- 7. Typed text in focus brackets: letters type in, newest ones tinted, with corner brackets that grow around the words
  FX.focustype = {
    len: function (st) { var L = lines(st.text), s = st.first; L.forEach(function (q) { s += q.length / Math.max(1, st.cps) + st.hold + 0.25; }); return s + 0.3; },
    draw: function (x, st, t, W, H, A) {
      var L = lines(st.text), m = Math.min(W, H), size = m * st.size / 100, f = fontOf(st, 500), cx = W * st.x / 100, cy = H * st.y / 100, s0 = st.first;
      setFont(x, f, size); x.textBaseline = 'middle'; x.textAlign = 'left';
      for (var i = 0; i < L.length; i++) {
        var q = L[i], typeT = q.length / Math.max(1, st.cps), end = s0 + typeT + st.hold, last = i === L.length - 1;
        if (t >= s0 && (t < end + 0.25 || last)) {
          var u = t - s0, n = Math.min(q.length, Math.floor(u * st.cps + 1e-6) + (u > 0 ? 1 : 0)), exitA = last ? 1 : 1 - c01((t - end) / 0.25);
          var full = x.measureText(q).width, shown = x.measureText(q.slice(0, n)).width, bw = st.grow ? shown : full;
          var x0 = cx - (st.grow ? shown : full) / 2, padX = size * 0.45, padY = size * 0.42;
          x.save(); x.globalAlpha = exitA;
          if (st.brackets && n > 0) brackets(x, x0 - padX, cy - size * 0.5 - padY, bw + padX * 2, size + padY * 2, size * 0.2, st.accent, Math.max(1, size * 0.05));
          for (var c = 0; c < n; c++) {
            var age = u - c / st.cps; x.fillStyle = mixc(st.accent, st.color, age / st.tint);
            x.fillText(q.charAt(c), x0 + x.measureText(q.slice(0, c)).width, cy);
          }
          x.restore();
        }
        s0 = end + 0.25;
      }
    }
  };

  // ---- 8. Rolling list: lines roll upward through a focus point; the line in focus is bright, the others fade
  FX.roll = {
    loop: true,
    len: function (st) { return Math.max(1, lines(st.items).length) * st.step; },
    draw: function (x, st, t, W, H, A) {
      var L = lines(st.items); if (!L.length) return;
      var n = L.length, m = Math.min(W, H), size = m * st.size / 100, lh = size * st.lh / 100, f = fontOf(st, 500), cx = W * st.x / 100, cy = H * st.y / 100;
      var tl = t % (n * st.step), step = Math.floor(tl / st.step), local = tl - step * st.step, mv = Math.min(st.move, st.step * 0.95);
      var p = step + E.smooth(c01((local - (st.step - mv)) / mv));
      x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
      for (var j = 0; j < n; j++) {
        var d = ((j - p) % n + n * 1.5) % n - n / 2; if (n < 3 && Math.abs(d) > 1.01) continue;
        var ad = Math.abs(d); if (ad > 2.3) continue;
        var sc = 1 - (1 - st.small / 100) * Math.min(1, ad), a = lerp(1, st.dim / 100, Math.min(1, ad)) * c01(2.3 - ad);
        setFont(x, f, size * sc); x.globalAlpha = a; x.fillStyle = st.color; x.fillText(L[j], cx, cy + d * lh);
      }
      if (st.brackets) {
        var i0 = Math.floor(p) % n, i1 = (i0 + 1) % n, fr = p - Math.floor(p); setFont(x, f, size);
        var w = lerp(x.measureText(L[i0]).width, x.measureText(L[i1]).width, fr), padX = size * 0.35, padY = size * 0.2;
        x.globalAlpha = 1; brackets(x, cx - w / 2 - padX, cy - size / 2 - padY, w + padX * 2, size + padY * 2, size * 0.16, st.accent, Math.max(1, size * 0.045));
      }
      x.restore();
    }
  };

  // ---- 9. Scramble text: phrases slide in, or resolve out of random symbols letter by letter
  var GLYPHS = '!@#$%&*?/<>{}[]=+01ABDEGKMNRSTXZ';
  FX.scramble = {
    len: function (st) { return st.first + Math.max(1, lines(st.text).length) * st.hold + 0.4; },
    draw: function (x, st, t, W, H, A) {
      var L = lines(st.text), m = Math.min(W, H), size = m * st.size / 100, f = fontOf(st, 500), cx = W * st.x / 100, cy = H * st.y / 100;
      x.save(); x.textBaseline = 'middle'; x.textAlign = 'left'; setFont(x, f, size);
      for (var i = 0; i < L.length; i++) {
        var u = t - st.first - i * st.hold, last = i === L.length - 1; if (u < 0 || (u > st.hold && !last)) continue;
        var q = L[i], style = st.style === 'alt' ? (i % 2 ? 'scramble' : 'slide') : st.style, full = x.measureText(q).width, x0 = cx - full / 2;
        var out = last ? 0 : c01((u - (st.hold - 0.3)) / 0.3);
        x.save(); x.globalAlpha = 1 - out; if (out > 0) x.filter = 'blur(' + sb(x, out * size * 0.15) + 'px)';
        if (style === 'slide') {
          var k = E.out(c01(u / 0.6)); x.globalAlpha *= k; if (k < 1) x.filter = 'blur(' + sb(x, (1 - k) * size * 0.18) + 'px)';
          x.fillStyle = st.color; x.fillText(q, x0 - size * 1.6 * (1 - k) + size * st.drift / 100 * u, cy);
        } else {
          var fr = Math.floor(t * st.rate);
          for (var c = 0; c < q.length; c++) {
            var ch = q.charAt(c); if (ch === ' ') continue;
            var at = c / Math.max(1, q.length) * st.resolve, cxp = x0 + x.measureText(q.slice(0, c)).width;
            if (u < at * 0.35) continue;
            if (u >= at + 0.12) { x.fillStyle = st.color; x.fillText(ch, cxp, cy); }
            else { x.fillStyle = st.accent; x.fillText(GLYPHS.charAt(Math.floor(rand(c * 13.1 + fr * 7.7 + i) * GLYPHS.length)), cxp, cy); }
          }
        }
        x.restore();
      }
      x.restore();
    }
  };

  // ---- 10. Big caption words: a small lead-in line, then big bold words that pop in, newest one in the accent colour
  FX.bigword = {
    len: function (st) { return st.first + Math.max(1, lines(st.lines).length) * st.hold; },
    draw: function (x, st, t, W, H, A) {
      var L = lines(st.lines), m = Math.min(W, H), big = m * st.size / 100, small = big * st.small / 100, fb = fontOf(st, 800), fs = fontOf(st, 500);
      var ax = W * st.x / 100, ay = H * st.y / 100;
      for (var i = 0; i < L.length; i++) {
        var u = t - st.first - i * st.hold, last = i === L.length - 1; if (u < 0 || (u > st.hold && !last)) continue;
        var parts = L[i].split('|'), lead = parts.length > 1 ? parts[0].trim() : '', word = (parts.length > 1 ? parts[1] : parts[0]).trim();
        var lw = lead ? lead.split(/\s+/) : [], bw = word.split(/\s+/), bigAt = lw.length * 0.12 + (lead ? 0.15 : 0);
        var out = last ? 0 : c01((u - (st.hold - 0.3)) / 0.3);
        x.save(); x.globalAlpha = 1 - out; x.textBaseline = 'alphabetic';
        if (st.shadow) { x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = sb(x, big * 0.18); }
        setFont(x, fb, big); var totalW = x.measureText(word).width, bx = st.align === 'center' ? ax - totalW / 2 : ax;
        // lead-in words above the start of the big words
        setFont(x, fs, small); var sx = st.align === 'center' ? ax - x.measureText(lead).width / 2 : bx + big * 0.04;
        lw.forEach(function (w, j) {
          var k = E.out(pk(u, j * 0.12, 0.3)); if (k <= 0) return; var pre = lw.slice(0, j).join(' ') + (j ? ' ' : '');
          x.save(); x.globalAlpha *= k; x.fillStyle = st.leadColor; x.fillText(w, sx + x.measureText(pre).width, ay - big * 0.92 + small * 0.4 * (1 - k)); x.restore();
        });
        setFont(x, fb, big);
        bw.forEach(function (w, j) {
          var at = bigAt + j / st.wps, k = pk(u, at, 0.28); if (k <= 0) return;
          var pre = bw.slice(0, j).join(' ') + (j ? ' ' : ''), wx = bx + x.measureText(pre).width, ww = x.measureText(w).width, sc = lerp(1.35, 1, E.out(k));
          var newest = j === bw.length - 1 || u < bigAt + (j + 1) / st.wps, ageK = newest ? c01((u - at - st.accentFor) / 0.25) : 1;
          x.save(); x.globalAlpha *= c01(k * 2.5); x.translate(wx + ww / 2, ay - big * 0.35); x.scale(sc, sc);
          if (k < 1) x.filter = 'blur(' + sb(x, (1 - k) * big * 0.08) + 'px)';
          x.fillStyle = mixc(st.accent, st.color, st.keepAccent && j === bw.length - 1 ? 0 : ageK); x.fillText(w, -ww / 2, big * 0.35); x.restore();
        });
        x.restore();
      }
    }
  };

  // ---- 11. Dot-grid stat: a grid of dots ripples in, a line reaches out and a big percentage counts up
  FX.dotstat = {
    len: function (st) { return st.first + (st.cols + st.rows) * st.wave + 0.6 + st.dur + st.hold; },
    draw: function (x, st, t, W, H, A) {
      var m = Math.min(W, H), sp = m * st.spacing / 100, cols = Math.max(1, Math.round(st.cols)), rows = Math.max(1, Math.round(st.rows)), gw = (cols - 1) * sp, gh = (rows - 1) * sp;
      var big = m * st.size / 100, small = big * 0.2, sub = big * 0.1, fb = fontOf(st, 700), fs = fontOf(st, 500), lineLen = sp * st.line;
      var tLine = st.first + (cols + rows) * st.wave + 0.2, v = lerp(st.from, st.to, E.out(pk(t, tLine + 0.4, st.dur)));
      setFont(x, fb, big); var numTxt = st.prefix + fmtNum(st.to, { decimals: st.decimals, sep: 'comma' }) + st.suffix, numW = x.measureText(numTxt).width;
      var groupW = gw + lineLen + small * 0.4 + numW, gx0 = W * st.x / 100 - groupW / 2, gy0 = H * st.y / 100 - gh / 2, r = sp * st.dot / 100;
      x.save(); x.fillStyle = st.dotColor;
      for (var c = 0; c < cols; c++) for (var rw = 0; rw < rows; rw++) {
        var q = pk(t, st.first + ((cols - 1 - c) + rw) * st.wave, 0.3); if (q <= 0) continue;
        x.globalAlpha = c01(q * 2) * 0.85; x.beginPath(); x.arc(gx0 + c * sp, gy0 + rw * sp, r * E.back(q), 0, TAU); x.fill();
      }
      var hx = gx0 + gw, hk = pk(t, tLine, 0.35);
      if (hk > 0) {
        x.globalAlpha = 1; x.fillStyle = st.accent; x.beginPath(); x.arc(hx, gy0, r * lerp(1, 1.9, E.back(hk)), 0, TAU); x.fill();
        x.strokeStyle = st.accent; x.lineWidth = Math.max(1, m * 0.0018); seg(x, hx + r * 2.2, gy0, hx + lineLen, gy0, E.out(pk(t, tLine + 0.1, 0.4)));
      }
      var tx = hx + lineLen + small * 0.4, k1 = E.out(pk(t, tLine + 0.35, 0.4));
      x.textAlign = 'left'; x.textBaseline = 'middle';
      if (k1 > 0) { x.globalAlpha = k1; x.fillStyle = st.leadColor; setFont(x, fs, small); x.fillText(st.lead, tx, gy0); }
      var k2 = E.out(pk(t, tLine + 0.4, 0.5));
      if (k2 > 0) {
        x.globalAlpha = k2; x.textBaseline = 'alphabetic'; x.fillStyle = st.accent; setFont(x, fb, big);
        x.fillText(st.prefix + fmtNum(v, { decimals: st.decimals, sep: 'comma' }) + st.suffix, tx - big * 0.04, gy0 + small * 0.75 + big * 0.78 + big * 0.12 * (1 - k2));
      }
      var k3 = E.out(pk(t, tLine + 0.7, 0.5));
      if (k3 > 0) {
        x.globalAlpha = k3 * 0.85; x.fillStyle = st.leadColor; x.textBaseline = 'alphabetic'; setFont(x, fb, sub);
        if ('letterSpacing' in x) x.letterSpacing = (sub * 0.22) + 'px';
        x.fillText(String(st.label).toUpperCase(), tx, gy0 + small * 0.75 + big * 0.78 + sub * 1.9);
      }
      x.restore();
    }
  };

  // ---- 12. Thumbnail column: a glowing side panel opens beside your video with a column of thumbnails scrolling up
  FX.thumbs = {
    photos: true, usesGlow: true,
    len: function (st) { return st.len; },
    draw: function (x, st, t, W, H, A) {
      var m = Math.min(W, H), Wp = W * st.split / 100, open = E.smooth(pk(t, st.first, st.openDur)) * (st.exitAt > 0 ? 1 - E.smooth(pk(t, st.exitAt, st.openDur)) : 1), pw = Wp * open;
      if (pw <= 0.5) return;
      var left = st.side === 'right' ? W - pw : 0, edge = st.side === 'right' ? W - pw : pw, colX = st.side === 'right' ? W - pw + Wp / 2 : pw - Wp / 2;
      x.save(); x.beginPath(); x.rect(left, 0, pw, H); x.clip();
      glowBg(x, st, W, H, t, 8);
      var tw = Wp * st.thumbW / 100, th = tw / st.aspect, gap = th * st.gap / 100, step = th + gap, list = A.photos, n = Math.max(list.length, Math.ceil(H / step) + 2), total = n * step;
      var off = t * st.speed / 100 * H;
      for (var j = 0; j < n; j++) {
        var y = (((j * step - off) % total) + total) % total - step + (H % step) / 2; if (y > H || y + th < 0) continue;
        var a = c01(Math.min(y + th, H - y) / (H * 0.16));
        x.save(); x.globalAlpha = a; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = sb(x, th * 0.12); x.fillStyle = '#111';
        rr(x, colX - tw / 2, y, tw, th, tw * st.radius / 100); x.fill(); x.shadowBlur = 0;
        drawCover(x, list[j % list.length], colX - tw / 2, y, tw, th, tw * st.radius / 100); x.restore();
      }
      x.restore();
      x.save(); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = Math.max(1, m * 0.003); x.beginPath(); x.moveTo(edge, 0); x.lineTo(edge, H); x.stroke();
      if (st.link) {
        var ly = H * st.linkY / 100, r = m * st.linkSize / 100;
        x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = sb(x, r * 0.5); x.fillStyle = '#fff'; x.beginPath(); x.arc(edge, ly, r, 0, TAU); x.fill(); x.shadowBlur = 0;
        x.strokeStyle = st.ink; x.lineWidth = r * 0.11; x.lineCap = 'round';
        rr(x, edge - r * 0.56, ly - r * 0.22, r * 0.56, r * 0.44, r * 0.22); x.stroke(); rr(x, edge, ly - r * 0.22, r * 0.56, r * 0.44, r * 0.22); x.stroke();
        x.beginPath(); x.moveTo(edge - r * 0.22, ly); x.lineTo(edge + r * 0.22, ly); x.stroke();
      }
      x.restore();
    }
  };

  // ================================================================ red cinematic + dark documentary reel: a red stage and a dark map background,
  // glitch title, numbered skill cards, vertical smear transition, photo badges, giant word, level-card flowchart,
  // newspaper clippings, stacked headline captions, giant faded word and document icons
  var SANS = { fam: "'Inter', 'Helvetica Neue', Arial, sans-serif", tr: -0.01, w: 500 };
  var SERIF = { fam: "Georgia, 'Times New Roman', serif", tr: -0.01, w: 700 };
  function wrapWords(x, s, maxW) {
    var out = [], cur = '';
    String(s || '').split(/\s+/).filter(Boolean).forEach(function (w) {
      var tryS = cur ? cur + ' ' + w : w;
      if (cur && x.measureText(tryS).width > maxW) { out.push(cur); cur = w; } else cur = tryS;
    });
    if (cur) out.push(cur);
    return out;
  }
  function hx(a, b, k) { var A = rgb(a), B = rgb(b); return '#' + [0, 1, 2].map(function (i) { var v = Math.round(A[i] + (B[i] - A[i]) * c01(k)); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function grain(x, W, H, t, amt) {
    if (amt <= 0) return;
    var fr = Math.floor((t || 0) * 24), np = x.createPattern(noise(), 'repeat');
    x.save(); x.globalAlpha = amt * 0.45; x.globalCompositeOperation = 'overlay'; x.translate(-rand(fr) * 192, -rand(fr + 0.5) * 192);
    x.fillStyle = np; x.fillRect(0, 0, W + 192, H + 192); x.restore();
  }
  function vignette(x, W, H, amt, cy) {
    if (amt <= 0) return;
    var m = Math.min(W, H), M = Math.max(W, H), vg = x.createRadialGradient(W / 2, H * (cy || 0.45), m * 0.25, W / 2, H * (cy || 0.45), M * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (0.8 * amt) + ')'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
  }

  // ---- background: a red cinematic stage (back-wall glow, haze, rigging, bokeh lights, glossy floor, a lone figure)
  function figure(x, cx, foot, h, col) {
    var y0 = foot - h * 0.83, y1 = foot - h * 0.34, sw = h * 0.25, hw = h * 0.2, r = h * 0.068;
    x.fillStyle = col;
    x.beginPath(); x.arc(cx, foot - h + r, r, 0, TAU); x.fill();
    x.fillRect(cx - r * 0.45, foot - h + r * 1.6, r * 0.9, h * 0.06);
    x.beginPath(); x.moveTo(cx - sw / 2, y0 + h * 0.05); x.quadraticCurveTo(cx - sw / 2, y0, cx - sw * 0.22, y0);
    x.lineTo(cx + sw * 0.22, y0); x.quadraticCurveTo(cx + sw / 2, y0, cx + sw / 2, y0 + h * 0.05);
    x.lineTo(cx + hw / 2, y1); x.lineTo(cx - hw / 2, y1); x.closePath(); x.fill();
    x.fillRect(cx - h * 0.085, y1 - 1, h * 0.07, foot - y1 + 1); x.fillRect(cx + h * 0.015, y1 - 1, h * 0.07, foot - y1 + 1);
  }
  function stageBg(x, st, W, H, t, P) {
    var m = Math.min(W, H), M = Math.max(W, H), col = V(st.sCol, '#C3121E'), L = V(st.sLight, 100) / 100, a = TAU * (t || 0) / (P || 8);
    var hz = H * V(st.sHorizon, 70) / 100;
    x.save();
    var g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mixc('#000000', col, 0.06)); g.addColorStop(0.35, mixc('#000000', col, 0.38 * L)); g.addColorStop(hz / H, mixc('#000000', col, 0.78 * L));
    g.addColorStop(Math.min(1, hz / H + 0.015), mixc('#000000', col, 0.55 * L)); g.addColorStop(1, mixc('#000000', col, 0.14));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // back-wall glow and drifting haze
    function blob(cx, cy, r, al, sy) { var rg = x.createRadialGradient(0, 0, 0, 0, 0, r); rg.addColorStop(0, rgba(hx(col, '#FFFFFF', 0.25), al)); rg.addColorStop(1, rgba(col, 0)); x.save(); x.translate(cx, cy); x.scale(1, sy); x.fillStyle = rg; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); }
    blob(W / 2, hz - H * 0.1, M * 0.42, 0.55 * L, 0.8);
    for (var i = 0; i < 3; i++) blob(W * (0.5 + 0.32 * Math.sin(a + i * 2.1)), hz - H * (0.18 + 0.1 * i), M * 0.3, 0.16 * L * V(st.sHaze, 100) / 100, 0.5);
    // rigging and a lamp in the dark upper part
    if (V(st.sProps, true)) {
      x.save(); x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = m * 0.035; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-m * 0.1, H * 0.08); x.lineTo(W * 0.46, H * 0.2); x.stroke();
      x.lineWidth = m * 0.02; x.beginPath(); x.moveTo(W * 0.12, -m * 0.05); x.lineTo(W * 0.2, H * 0.34); x.stroke();
      x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.moveTo(W * 0.74, H * 0.13); x.lineTo(W * 0.86, H * 0.13); x.lineTo(W * 0.9, H * 0.19); x.lineTo(W * 0.7, H * 0.19); x.closePath(); x.fill();
      var lg = x.createRadialGradient(W * 0.8, H * 0.2, 0, W * 0.8, H * 0.2, m * 0.16); lg.addColorStop(0, rgba(hx(col, '#FFFFFF', 0.6), 0.5 * L)); lg.addColorStop(1, rgba(col, 0));
      x.fillStyle = lg; x.fillRect(W * 0.6, H * 0.12, m * 0.4, m * 0.3);
      x.restore();
    }
    // bokeh lights
    var nb = Math.round(V(st.sBokeh, 7)), bx = W * 0.24, by = hz - H * 0.17;
    for (i = 0; i < nb; i++) {
      var px = bx + (rand(i * 3.3) - 0.5) * m * 0.22, py = by + (rand(i * 5.1) - 0.5) * m * 0.14, r = m * (0.006 + rand(i * 7.7) * 0.008);
      var fl = 0.65 + 0.35 * Math.sin(a * (1 + (i % 3)) + i);
      x.save(); x.globalCompositeOperation = 'lighter';
      var bg2 = x.createRadialGradient(px, py, 0, px, py, r * 3.2); bg2.addColorStop(0, 'rgba(255,170,120,' + 0.9 * fl + ')'); bg2.addColorStop(0.25, 'rgba(255,90,60,' + 0.4 * fl + ')'); bg2.addColorStop(1, 'rgba(255,40,20,0)');
      x.fillStyle = bg2; x.fillRect(px - r * 3.2, py - r * 3.2, r * 6.4, r * 6.4); x.restore();
    }
    // glossy floor
    var fg = x.createLinearGradient(0, hz, 0, H); fg.addColorStop(0, rgba(hx(col, '#FFFFFF', 0.15), 0.35 * L)); fg.addColorStop(0.15, 'rgba(0,0,0,.15)'); fg.addColorStop(1, 'rgba(0,0,0,.55)');
    x.fillStyle = fg; x.fillRect(0, hz, W, H - hz);
    x.save(); x.translate(W / 2, hz + H * 0.02); x.scale(1, 0.12); var fl2 = x.createRadialGradient(0, 0, 0, 0, 0, M * 0.5); fl2.addColorStop(0, rgba(hx(col, '#FFFFFF', 0.4), 0.45 * L)); fl2.addColorStop(1, rgba(col, 0)); x.fillStyle = fl2; x.fillRect(-M * 0.5, -M * 0.5, M, M); x.restore();
    // the lone figure and its reflection
    var fh = H * V(st.sFig, 14) / 100;
    if (fh > 0) {
      var fx = W * V(st.sFigX, 50) / 100;
      figure(x, fx, hz + H * 0.01, fh, '#070102');
      x.save(); x.globalAlpha = 0.28; x.translate(0, (hz + H * 0.01) * 2); x.scale(1, -1); figure(x, fx, hz + H * 0.01, fh * 0.9, '#070102'); x.restore();
    }
    vignette(x, W, H, V(st.sVig, 70) / 100, 0.5);
    grain(x, W, H, t, V(st.sGrain, 14) / 100);
    x.restore();
  }
  var stageShotCache = {};
  function stageShot(W, H) {
    var k = W + 'x' + H; if (stageShotCache[k]) return stageShotCache[k];
    var c = document.createElement('canvas'); c.width = W; c.height = H; stageBg(c.getContext('2d'), {}, W, H, 0, 8); return (stageShotCache[k] = c);
  }

  // ---- background: a dark grey map (land, lakes, rivers, faint grid lines)
  var mapCache = {};
  function mapTex(seed) {
    if (mapCache[seed]) return mapCache[seed];
    var N = 64, gv = new Float32Array(N * N), i;
    for (i = 0; i < gv.length; i++) gv[i] = rand(seed * 977 + i * 1.37);
    function G(a, b) { return gv[(((b % N) + N) % N) * N + (((a % N) + N) % N)]; }
    function vn(px, py) { var xi = Math.floor(px), yi = Math.floor(py), u = px - xi, v = py - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(G(xi, yi), G(xi + 1, yi), u), lerp(G(xi, yi + 1), G(xi + 1, yi + 1), u), v); }
    var R = 512, c0 = document.createElement('canvas'); c0.width = c0.height = R; var x0 = c0.getContext('2d'), d = x0.createImageData(R, R);
    for (var yy = 0; yy < R; yy++) for (var xx = 0; xx < R; xx++) {
      var n = 0, amp = 0.5, fq = 4, tot = 0;
      for (var o = 0; o < 6; o++) { n += vn(xx / R * fq + o * 7.1, yy / R * fq + o * 3.7) * amp; tot += amp; amp *= 0.5; fq *= 2; }
      n /= tot;
      var land = c01((n - 0.4) / 0.03), d1 = vn(xx / R * 22 + 11, yy / R * 22 + 5), d2 = vn(xx / R * 60 + 3, yy / R * 60 + 9), ridge = 1 - Math.abs(2 * d1 - 1);
      var shade = lerp(13 + d2 * 7, 30 + d2 * 16 + Math.pow(ridge, 8) * 16 + (n - 0.5) * 44, land) + (land > 0 && land < 1 ? 10 : 0);
      var p = (yy * R + xx) * 4; d.data[p] = d.data[p + 1] = d.data[p + 2] = Math.max(0, Math.min(255, shade)); d.data[p + 3] = 255;
    }
    x0.putImageData(d, 0, 0);
    var S = 1400, c = document.createElement('canvas'); c.width = c.height = S; var x = c.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(c0, 0, 0, S, S);
    // rivers: wandering branching lines
    x.strokeStyle = 'rgba(255,255,255,.11)'; x.lineCap = 'round';
    for (i = 0; i < 26; i++) {
      var px = rand(seed + i * 4.1) * S, py = rand(seed + i * 9.3) * S, ang = rand(seed + i * 2.7) * TAU;
      x.lineWidth = 1 + rand(i * 3.9) * 1.6; x.beginPath(); x.moveTo(px, py);
      for (var s = 0; s < 90; s++) { ang += (vn(px / 70, py / 70) - 0.5) * 0.5 + (rand(i * 31 + s) - 0.5) * 0.35; px += Math.cos(ang) * 8; py += Math.sin(ang) * 8; x.lineTo(px, py); }
      x.stroke();
    }
    return (mapCache[seed] = c);
  }
  function mapBg(x, st, W, H, t, P) {
    var m = Math.min(W, H), M = Math.max(W, H), a = TAU * (t || 0) / (P || 8), tex = mapTex(Math.round(V(st.mSeed, 3)));
    x.save(); x.fillStyle = '#0c0c0d'; x.fillRect(0, 0, W, H);
    var sz = M * 1.25 * V(st.mZoom, 100) / 100, dr = M * 0.025 * V(st.mDrift, 100) / 100;
    x.globalAlpha = V(st.mBright, 100) / 100;
    try { x.drawImage(tex, (W - sz) / 2 + Math.sin(a) * dr, (H - sz) / 2 + Math.cos(a) * dr, sz, sz); } catch (e) {}
    x.globalAlpha = 1;
    if (V(st.mGrid, true)) {
      x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = m * 0.0018;
      [0.31, 0.73].forEach(function (k) { x.beginPath(); x.moveTo(W * k, 0); x.lineTo(W * k, H); x.stroke(); });
      [0.22, 0.58, 0.86].forEach(function (k) { x.beginPath(); x.moveTo(0, H * k); x.lineTo(W, H * k); x.stroke(); });
    }
    vignette(x, W, H, V(st.mVig, 80) / 100, 0.45);
    grain(x, W, H, t, V(st.mGrain, 16) / 100);
    x.restore();
  }

  // ---- 1. Red stage background and 2. Dark map background (both seamless loops, optional title)
  FX.stagebg = { loop: true, len: function (st) { return st.len; }, draw: function (x, st, t, W, H, A) { FX.glowbg.draw(x, st, t, W, H, A); } };
  FX.mapbg = { loop: true, len: function (st) { return st.len; }, draw: function (x, st, t, W, H, A) { FX.glowbg.draw(x, st, t, W, H, A); } };

  // ---- 3. Glitch title: a small kicker and a big word that glitches in red, then settles white with a glow
  function glowTitle(x, st, cx, cy, big, f, kick, word, al, glow) {
    x.save(); x.globalAlpha = al; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (kick) { setFont(x, SANS, big * 0.17, 500); if ('letterSpacing' in x) x.letterSpacing = (big * 0.01) + 'px'; x.fillStyle = st.color; x.fillText(kick, cx, cy - big * 0.6); }
    setFont(x, f, big); x.fillStyle = st.color;
    if (glow > 0) { x.shadowColor = rgba(st.color, Math.min(1, 0.85 * glow)); x.shadowBlur = sb(x, big * 0.22 * glow); x.fillText(word, cx, cy + big * 0.05); x.shadowBlur = sb(x, big * 0.06 * glow); }
    x.fillText(word, cx, cy + big * 0.05);
    x.restore();
  }
  var streakCv = null;
  FX.glitchtitle = {
    len: function (st) { return st.first + st.glitch + st.hold + (st.streak ? st.outDur : 0); },
    draw: function (x, st, t, W, H, A) {
      var u = t - st.first; if (u < 0) return;
      var m = Math.min(W, H), big = m * st.size / 100, f = fontOf(st, 800), cx = W * st.x / 100, cy = H * st.y / 100, word = st.text, kick = st.kicker;
      var g = c01(u / Math.max(0.05, st.glitch)), fr = Math.floor(u * st.rate), glow = st.glow / 100;
      var outK = st.streak ? c01((t - (st.first + st.glitch + st.hold)) / Math.max(0.05, st.outDur)) : 0;
      if (g >= 1 && outK <= 0) { glowTitle(x, st, cx, cy, big, f, kick, word, 1, glow * (0.9 + 0.1 * Math.sin(u * 3))); return; }
      if (outK > 0) {
        // streak out: the title stretches down in strips and fades
        var c = streakCv || (streakCv = document.createElement('canvas')), tw = W, th = Math.ceil(big * 2.2); c.width = tw; c.height = th;
        var cxx = c.getContext('2d'); glowTitle(cxx, st, cx, th * 0.55, big, f, kick, word, 1, glow);
        var n = 28, sw = tw / n, e = E.smooth(outK);
        x.save(); x.globalAlpha = 1 - e * 0.85;
        for (var j = 0; j < n; j++) { var r = rand(j * 1.7 + 3), str = 1 + e * (1 + r * 7); try { x.drawImage(c, j * sw, 0, sw + 1, th, j * sw, cy - th * 0.55 + e * r * H * 0.25, sw + 1, th * str); } catch (er) {} }
        x.restore(); return;
      }
      // glitch in
      var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', s = '';
      for (var i = 0; i < word.length; i++) { var ch = word[i]; s += (ch !== ' ' && rand(fr * 7.3 + i * 1.9) < 0.4 * (1 - g)) ? ABC[Math.floor(rand(fr * 3.1 + i) * 26)] : ch; }
      x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
      var on = rand(fr * 5.7) < 0.25 + 0.75 * g ? 1 : 0.35;
      if (kick) { setFont(x, SANS, big * 0.17, 500); x.globalAlpha = on * c01(g * 3); x.fillStyle = mixc(st.accent, st.color, g); x.fillText(kick, cx, cy - big * 0.6); }
      setFont(x, f, big); x.globalAlpha = on * c01(u / 0.12);
      x.fillStyle = st.accent; x.fillText(s, cx + (rand(fr * 2.3) - 0.5) * big * 0.08 * (1 - g), cy + big * 0.05);
      // white slices that take over as the glitch settles, each pushed sideways
      var bands = 7, bh = big * 1.1 / bands, top = cy + big * 0.05 - big * 0.55;
      for (var b = 0; b < bands; b++) {
        if (rand(fr * 13.7 + b * 2.9) > g * 1.1) continue;
        x.save(); x.beginPath(); x.rect(0, top + b * bh, W, bh + 1); x.clip(); x.globalAlpha = 1;
        x.fillStyle = st.color; x.fillText(s, cx + (rand(fr * 9.1 + b) - 0.5) * big * 0.5 * (1 - g), cy + big * 0.05); x.restore();
      }
      x.restore();
    }
  };

  // ---- 4. Numbered skill cards: a glowing title over a row of numbered glass cards; the camera visits each card in turn
  function skillIcon(x, kind, cx, cy, s, col) {
    x.save(); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = s * 0.045; x.lineCap = 'round'; x.lineJoin = 'round';
    var mg = x.createLinearGradient(cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2); mg.addColorStop(0, '#FFFFFF'); mg.addColorStop(0.5, '#9A9A9A'); mg.addColorStop(1, '#E8E8E8');
    if (kind === 'brain') {
      x.beginPath(); x.ellipse(cx, cy, s * 0.36, s * 0.27, 0, 0, TAU); x.stroke();
      x.beginPath(); x.moveTo(cx, cy - s * 0.27); x.bezierCurveTo(cx - s * 0.06, cy - s * 0.1, cx + s * 0.06, cy + s * 0.1, cx, cy + s * 0.27); x.stroke();
      for (var i = 0; i < 4; i++) { var yy = cy - s * 0.16 + i * s * 0.11; x.beginPath(); x.moveTo(cx - s * 0.3, yy); x.bezierCurveTo(cx - s * 0.2, yy - s * 0.08, cx - s * 0.12, yy + s * 0.08, cx - s * 0.04, yy); x.stroke(); x.beginPath(); x.moveTo(cx + s * 0.04, yy); x.bezierCurveTo(cx + s * 0.12, yy - s * 0.08, cx + s * 0.2, yy + s * 0.08, cx + s * 0.3, yy); x.stroke(); }
      x.save(); x.translate(cx, cy); x.rotate(-0.35); x.lineWidth = s * 0.03; x.beginPath(); x.ellipse(0, 0, s * 0.5, s * 0.13, 0, 0, TAU); x.stroke(); x.restore();
    } else if (kind === 'megaphone') {
      x.fillStyle = mg; x.beginPath(); x.moveTo(cx - s * 0.3, cy - s * 0.08); x.lineTo(cx + s * 0.12, cy - s * 0.3); x.lineTo(cx + s * 0.12, cy + s * 0.3); x.lineTo(cx - s * 0.3, cy + s * 0.08); x.closePath(); x.fill(); x.stroke();
      x.beginPath(); rr(x, cx - s * 0.4, cy - s * 0.09, s * 0.12, s * 0.18, s * 0.03); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(cx - s * 0.22, cy + s * 0.08); x.lineTo(cx - s * 0.16, cy + s * 0.3); x.stroke();
      [0.22, 0.34].forEach(function (r) { x.beginPath(); x.arc(cx + s * 0.12, cy, s * r, -0.55, 0.55); x.stroke(); });
    } else if (kind === 'knight') {
      x.fillStyle = mg; x.beginPath();
      x.moveTo(cx - s * 0.22, cy + s * 0.38); x.lineTo(cx + s * 0.26, cy + s * 0.38); x.lineTo(cx + s * 0.2, cy + s * 0.05);
      x.bezierCurveTo(cx + s * 0.3, cy - s * 0.15, cx + s * 0.12, cy - s * 0.4, cx - s * 0.05, cy - s * 0.4);
      x.lineTo(cx - s * 0.1, cy - s * 0.48); x.lineTo(cx - s * 0.14, cy - s * 0.36);
      x.bezierCurveTo(cx - s * 0.3, cy - s * 0.28, cx - s * 0.38, cy - s * 0.05, cx - s * 0.34, cy + s * 0.04);
      x.lineTo(cx - s * 0.18, cy + s * 0.06); x.lineTo(cx - s * 0.08, cy - s * 0.02); x.lineTo(cx - s * 0.2, cy + s * 0.2); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#222'; x.beginPath(); x.arc(cx - s * 0.08, cy - s * 0.22, s * 0.035, 0, TAU); x.fill();
    } else if (kind === 'lotus') {
      x.fillStyle = mg; x.beginPath(); x.arc(cx, cy - s * 0.3, s * 0.09, 0, TAU); x.fill();
      x.beginPath(); x.moveTo(cx - s * 0.12, cy - s * 0.16); x.lineTo(cx + s * 0.12, cy - s * 0.16); x.lineTo(cx + s * 0.14, cy + s * 0.12); x.lineTo(cx - s * 0.14, cy + s * 0.12); x.closePath(); x.fill();
      x.beginPath(); x.ellipse(cx, cy + s * 0.18, s * 0.36, s * 0.1, 0, 0, TAU); x.fill();
      x.beginPath(); x.moveTo(cx - s * 0.12, cy - s * 0.12); x.quadraticCurveTo(cx - s * 0.32, cy, cx - s * 0.2, cy + s * 0.12); x.stroke();
      x.beginPath(); x.moveTo(cx + s * 0.12, cy - s * 0.12); x.quadraticCurveTo(cx + s * 0.32, cy, cx + s * 0.2, cy + s * 0.12); x.stroke();
    } else if (kind === 'cycle') {
      x.lineWidth = s * 0.09; x.strokeStyle = mg;
      [0, Math.PI].forEach(function (o) {
        x.beginPath(); x.arc(cx, cy, s * 0.3, o + 0.35, o + 2.6); x.stroke();
        var ex = cx + Math.cos(o + 2.6) * s * 0.3, ey = cy + Math.sin(o + 2.6) * s * 0.3, ang = o + 2.6 + Math.PI / 2;
        x.fillStyle = col; x.beginPath(); x.moveTo(ex + Math.cos(ang) * s * 0.14, ey + Math.sin(ang) * s * 0.14); x.lineTo(ex + Math.cos(ang - 2.2) * s * 0.12, ey + Math.sin(ang - 2.2) * s * 0.12); x.lineTo(ex + Math.cos(ang + 2.2) * s * 0.12, ey + Math.sin(ang + 2.2) * s * 0.12); x.closePath(); x.fill();
      });
    } else if (kind === 'bulb') {
      x.beginPath(); x.arc(cx, cy - s * 0.08, s * 0.25, Math.PI * 0.8, Math.PI * 2.2); x.lineTo(cx + s * 0.1, cy + s * 0.25); x.lineTo(cx - s * 0.1, cy + s * 0.25); x.closePath(); x.stroke();
      x.beginPath(); x.moveTo(cx - s * 0.09, cy + s * 0.33); x.lineTo(cx + s * 0.09, cy + s * 0.33); x.stroke();
    } else if (kind === 'eye') {
      x.beginPath(); x.moveTo(cx - s * 0.42, cy); x.quadraticCurveTo(cx, cy - s * 0.38, cx + s * 0.42, cy); x.quadraticCurveTo(cx, cy + s * 0.38, cx - s * 0.42, cy); x.stroke();
      x.fillStyle = mg; x.beginPath(); x.arc(cx, cy, s * 0.13, 0, TAU); x.fill();
    } else if (kind === 'target') {
      [0.38, 0.25, 0.12].forEach(function (r) { x.beginPath(); x.arc(cx, cy, s * r, 0, TAU); x.stroke(); });
    } else icon(x, kind, cx, cy, s, col, s * 0.045);
    x.restore();
  }
  var SKILL_ICONS = ['brain', 'megaphone', 'knight', 'lotus', 'cycle', 'bulb', 'eye', 'target'];
  function parseItems(s) { return lines(s).map(function (q, i) { var p = q.split('|'); return { label: p[0].trim(), icon: (p[1] || '').trim().toLowerCase() || SKILL_ICONS[i % SKILL_ICONS.length] }; }); }
  FX.skillcards = {
    photos: true,
    len: function (st) { var N = Math.max(1, parseItems(st.items).length), base = st.first + 0.4 + N * st.stagger + st.pause; return (st.tour ? base + N * st.each + 0.9 : base + N * 0.2) + st.hold; },
    draw: function (x, st, t, W, H, A) {
      var items = parseItems(st.items), N = items.length; if (!N) return;
      var m = Math.min(W, H), cw = W * st.card / 100, ch = cw * st.cardH / 100, gap = cw * st.gap / 100, rowW = N * cw + (N - 1) * gap;
      var rowY = H * st.y / 100, x0 = W / 2 - rowW / 2 + cw / 2, f = fontOf(st, 800), big = m * st.titleSize / 100;
      function cxOf(i) { return x0 + i * (cw + gap); }
      var tCards = st.first + 0.4, tourAt = tCards + N * st.stagger + st.pause, Z = st.zoom, mv = st.move;
      // camera
      var wide = [W / 2, H / 2, 1], cam = wide;
      function foc(i) { return [cxOf(i), rowY, Z]; }
      function mix(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
      if (st.tour && t >= tourAt) {
        var i = Math.min(N - 1, Math.floor((t - tourAt) / st.each)), u = t - tourAt - i * st.each, tEnd = tourAt + N * st.each;
        if (t >= tEnd) cam = mix(foc(N - 1), wide, E.smooth(c01((t - tEnd) / 0.9)));
        else cam = mix(i ? foc(i - 1) : wide, foc(i), E.smooth(c01(u / mv)));
      }
      var fy = lerp(H / 2, H * st.focusY / 100, (cam[2] - 1) / Math.max(0.001, Z - 1));
      x.save(); x.translate(W / 2, fy); x.scale(cam[2], cam[2]); x.translate(-cam[0], -cam[1]);
      // title
      var tk = E.out(pk(t, st.first, 0.6));
      if (tk > 0 && (st.title || st.kicker)) {
        x.save(); if (tk < 1) x.filter = 'blur(' + sb(x, (1 - tk) * big * 0.15) + 'px)';
        glowTitle(x, st, W / 2, H * st.titleY / 100, big, f, st.kicker, st.title, tk, st.glow / 100); x.restore();
      }
      // cards
      for (var j = 0; j < N; j++) {
        var k = pk(t, tCards + j * st.stagger, 0.4); if (k <= 0) continue;
        var cx = cxOf(j), l = cx - cw / 2, tp = rowY - ch / 2, it = items[j];
        var revealAt = st.tour ? tourAt + j * st.each + mv * 0.7 : tourAt + j * 0.2, rk = pk(t, revealAt, 0.45);
        var flash = c01(1 - (t - tCards - j * st.stagger) / 0.5);
        x.save(); x.globalAlpha = c01(k * 2) * (rand(Math.floor(t * 20) + j) < 0.2 && k < 1 ? 0.4 : 1);
        x.fillStyle = 'rgba(0,0,0,' + (0.18 + 0.12 * rk) + ')'; rr(x, l, tp, cw, ch, cw * 0.06); x.fill();
        x.strokeStyle = 'rgba(255,255,255,' + (0.3 + 0.5 * flash + 0.15 * rk) + ')'; x.lineWidth = m * 0.0018; x.stroke();
        // number
        var ns = ch * (rk > 0 ? lerp(0.62, 0.55, E.out(rk)) : 0.62), nx = lerp(cx, l + cw * 0.1, E.out(rk)), ng = x.createLinearGradient(0, tp, 0, tp + ch * 0.7);
        ng.addColorStop(0, mixc(st.accent, '#FFFFFF', flash)); ng.addColorStop(1, mixc(st.accent, '#000000', 0.45));
        setFont(x, f, ns); x.textBaseline = 'alphabetic'; x.textAlign = rk > 0 ? 'left' : 'center'; x.fillStyle = ng;
        if (rk > 0) { x.textAlign = 'left'; }
        x.fillText(String(j + 1), rk > 0 ? nx : cx, tp + ch * (rk > 0 ? 0.62 : 0.68));
        if (rk > 0) {
          var is = cw * 0.52 * E.back(rk), ix = l + cw * 0.64, iy = tp + ch * 0.36;
          x.save(); x.globalAlpha *= c01(rk * 2);
          if (A.own && A.photos[j % A.photos.length]) { var ph = A.photos[j % A.photos.length], pw = ph.naturalWidth || ph.width, phh = ph.naturalHeight || ph.height, kk = Math.min(is / pw, is / phh); try { x.drawImage(ph, ix - pw * kk / 2, iy - phh * kk / 2, pw * kk, phh * kk); } catch (er) {} }
          else { x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = sb(x, is * 0.1); skillIcon(x, it.icon, ix, iy, is, '#F2F2F2'); }
          x.restore();
          x.strokeStyle = 'rgba(255,255,255,' + 0.28 * rk + ')'; x.lineWidth = m * 0.0014; seg(x, l, tp + ch * 0.72, l + cw, tp + ch * 0.72, E.out(rk));
          var lab = it.label.slice(0, Math.ceil(it.label.length * c01((t - revealAt - 0.15) / 0.5))), ls = cw * 0.085;
          setFont(x, SANS, ls, 400); var lw = x.measureText(it.label).width; if (lw > cw * 0.9) { ls *= cw * 0.9 / lw; setFont(x, SANS, ls, 400); }
          x.fillStyle = 'rgba(255,255,255,.88)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(lab, cx, tp + ch * 0.86);
        }
        x.restore();
      }
      x.restore();
    }
  };

  // ---- 5. Vertical smear transition: the frame tears into strips that stretch down, then the next shot settles in
  var coverCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  function coverShot(img, W, H) {
    var key = W + 'x' + H, box = coverCache && coverCache.get(img); if (box && box[key]) return box[key];
    var c = document.createElement('canvas'); c.width = W; c.height = H; drawCover(c.getContext('2d'), img, 0, 0, W, H, 0);
    if (coverCache) { box = box || {}; box[key] = c; coverCache.set(img, box); } return c;
  }
  function smearDraw(x, img, W, H, e, dir, st) {
    if (e <= 0.001) { x.drawImage(img, 0, 0, W, H); return; }
    var n = Math.max(4, Math.round(st.strips)), xx = 0, j = 0, amt = st.stretch / 100;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    while (xx < W) {
      var r = rand(j * 1.93 + st.seed), sw = W / n * (0.4 + r * 1.2), str = 1 + e * amt * (1 + rand(j * 4.1 + st.seed) * 6), dy = dir * e * amt * rand(j * 7.3 + st.seed) * H * 0.5;
      try { x.drawImage(img, xx, 0, sw, H, xx, dy - (str - 1) * H * (dir > 0 ? 0.1 : 0.9), sw + 1, H * str); } catch (er) {}
      xx += sw; j++;
    }
  }
  FX.smear = {
    photos: true,
    len: function (st) { return st.at + st.dur + st.hold; },
    draw: function (x, st, t, W, H, A) {
      var a = A.own ? A.photos[0] : samplePresenter(W, H), b = A.own && A.photos[1] ? A.photos[1] : stageShot(W, H);
      var ia = coverShot(a, W, H), ib = coverShot(b, W, H), k = c01((t - st.at) / Math.max(0.05, st.dur)), m = Math.min(W, H);
      x.save();
      if (k < 0.5) { var e = E.smooth(k * 2); if (e > 0) x.filter = 'blur(' + sb(x, e * m * 0.004 * st.blur / 100) + 'px)'; smearDraw(x, ia, W, H, e, 1, st); }
      else { var e2 = 1 - E.smooth((k - 0.5) * 2); if (e2 > 0) x.filter = 'blur(' + sb(x, e2 * m * 0.004 * st.blur / 100) + 'px)'; smearDraw(x, ib, W, H, e2, -1, st); }
      x.filter = 'none';
      if (st.tint && k > 0 && k < 1) { x.globalCompositeOperation = 'overlay'; x.globalAlpha = Math.sin(k * Math.PI) * 0.6; x.fillStyle = st.accent; x.fillRect(0, 0, W, H); }
      x.restore();
    }
  };

  // ---- 6. Photo badges: rounded photo tiles pop in near the top, optionally with little devil horns
  function horns(x, cx, cy, s, col) {
    x.save(); var g = x.createLinearGradient(0, cy - s, 0, cy); g.addColorStop(0, lighten(col, 0.25)); g.addColorStop(1, mixc(col, '#000000', 0.35)); x.fillStyle = g;
    [-1, 1].forEach(function (d) {
      var bx = cx + d * s * 0.62;
      x.beginPath(); x.moveTo(bx - s * 0.28, cy); x.quadraticCurveTo(bx - s * 0.2 * d * -1 - d * s * 0.1, cy - s * 0.6, bx + d * s * 0.32, cy - s * 1.05);
      x.quadraticCurveTo(bx + d * s * 0.02, cy - s * 0.45, bx + s * 0.28, cy); x.closePath(); x.fill();
    });
    x.restore();
  }
  FX.photobadge = {
    photos: true, faces: true,
    len: function (st) { return st.len; },
    draw: function (x, st, t, W, H, A) {
      var N = Math.max(1, Math.round(st.count)), m = Math.min(W, H), s = m * st.size / 100, gap = s * st.gap / 100, rowW = N * s + (N - 1) * gap;
      for (var i = 0; i < N; i++) {
        var k = pk(t, st.first + i * st.stagger, 0.55); if (k <= 0) continue;
        var exitK = st.exitAt > 0 ? pk(t, st.exitAt + i * 0.08, 0.35) : 0, e = E.back(k) * (1 - E.out(exitK)), cx = W * st.x / 100 - rowW / 2 + s / 2 + i * (s + gap) + (i % 2 ? 1 : -1) * s * st.jitter / 100, cy = H * st.y / 100 + (i % 2 ? s * st.jitter / 100 : 0);
        x.save(); x.translate(cx, cy); var sc = lerp(0.6, 1, e); x.scale(sc, sc); x.globalAlpha = c01(k * 2.5) * (1 - exitK);
        if (k < 1) x.filter = 'blur(' + sb(x, (1 - k) * s * 0.08) + 'px)';
        var rad = s * st.radius / 100, pad = st.frame ? s * 0.045 : 0;
        if (st.frame) { x.fillStyle = 'rgba(255,255,255,.22)'; rr(x, -s / 2, -s / 2, s, s, rad); x.fill(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = m * 0.002; x.stroke(); }
        var flt = st.mono ? 'grayscale(1) contrast(1.08)' : 'none'; if (k < 1) flt = (flt === 'none' ? '' : flt + ' ') + 'blur(' + sb(x, (1 - k) * s * 0.08) + 'px)';
        x.filter = flt || 'none'; drawCover(x, A.photos[i % A.photos.length], -s / 2 + pad, -s / 2 + pad, s - pad * 2, s - pad * 2, Math.max(0, rad - pad)); x.filter = 'none';
        if (st.horns) { var hk = E.back(pk(t, st.first + i * st.stagger + 0.35, 0.4)); if (hk > 0) horns(x, -s / 2 + s * st.hornX / 100, -s / 2 + s * st.hornY / 100, s * st.hornSize / 100 * hk, st.hornColor); }
        x.restore();
      }
    }
  };

  // ---- 7. Giant word behind you: a huge word or year lands at the top of the frame
  FX.bigyear = {
    photos: true,
    len: function (st) { return st.len; },
    draw: function (x, st, t, W, H, A) {
      var m = Math.min(W, H), big = m * st.size / 100, f = fontOf(st, 800), k = pk(t, st.first, st.dur), e = E.out(k); if (k <= 0) return;
      var sc = st.style === 'drop' ? lerp(1.3, 1, e) : 1, dy = st.style === 'rise' ? (1 - e) * big * 0.5 : 0, shake = st.style === 'slam' && k >= 1 ? Math.max(0, 1 - (t - st.first - st.dur) / 0.35) : 0;
      if (st.style === 'slam') sc = lerp(2.2, 1, E.expo(k));
      x.save(); x.translate(W * st.x / 100 + (rand(Math.floor(t * 40)) - 0.5) * big * 0.06 * shake, H * st.y / 100 + dy); x.scale(sc, sc);
      x.globalAlpha = c01(k * 2.2); if (k < 1) x.filter = 'blur(' + sb(x, (1 - e) * big * 0.08) + 'px)';
      setFont(x, f, big); x.textAlign = 'center'; x.textBaseline = 'middle';
      if (st.shadow) { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = sb(x, big * 0.12); x.shadowOffsetY = sb(x, big * 0.03); }
      x.fillStyle = st.color; x.fillText(st.text, 0, 0);
      x.restore();
      // optional cut-out of you on top, so the word sits behind your head
      if (A.own && A.photos[0]) { var p = A.photos[0], pw = p.naturalWidth || p.width, ph = p.naturalHeight || p.height, kk = Math.max(W / pw, H / ph); try { x.drawImage(p, (W - pw * kk) / 2, H - ph * kk, pw * kk, ph * kk); } catch (er) {} }
    }
  };

  // ---- 8. Giant faded word: a huge see-through word over black-and-white footage with scan lines
  var scanTile = null;
  function scanlines() { if (scanTile) return scanTile; var c = document.createElement('canvas'); c.width = 4; c.height = 6; var x = c.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 0, 4, 2); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(0, 3, 4, 1); return (scanTile = c); }
  FX.ghostword = {
    len: function (st) { return st.len; },
    draw: function (x, st, t, W, H, A) {
      var m = Math.min(W, H), big = m * st.size / 100, f = fontOf(st, 800);
      if (st.mono && st.bg !== 'transparent') { x.save(); x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, W, H); x.restore(); }
      var k = pk(t, st.first, st.fade), e = E.out(k), cx = W * st.x / 100, cy = H * st.y / 100 - (t * st.drift / 100) * big * 0.1;
      if (k > 0) {
        x.save(); x.globalAlpha = st.opacity / 100 * e; if (k < 1) x.filter = 'blur(' + sb(x, (1 - e) * big * 0.06) + 'px)';
        setFont(x, f, big); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        var g = x.createLinearGradient(0, cy - big * 0.8, 0, cy); g.addColorStop(0, st.color); g.addColorStop(1, rgba(st.color, 0.55)); x.fillStyle = g;
        x.fillText(st.text, cx, cy); var tw = x.measureText(st.text).width;
        if (st.sub) { var sk = E.out(pk(t, st.first + st.fade * 0.6, 0.6)); setFont(x, SANS, big * 0.16, 500); x.textAlign = 'right'; x.globalAlpha = st.opacity / 100 * sk; x.fillStyle = st.color; x.fillText(st.sub, cx + tw / 2, cy + big * 0.2); }
        x.restore();
      }
      if (st.scan && st.bg !== 'transparent') {
        x.save(); var p = x.createPattern(scanlines(), 'repeat'), sc = m / 1080 * st.scanSize / 100; x.scale(sc, sc); x.globalAlpha = st.scanOp / 100; x.fillStyle = p; x.fillRect(0, 0, W / sc, H / sc); x.restore();
      }
    }
  };

  // ---- 9. Level cards: glass cards with typed text and a white LEVEL bar; the camera climbs from one to the next, then pulls back to show the chain
  function levelsData(st) { return lines(st.items).map(function (q, i) { var p = q.split('|'); return p.length > 1 ? { label: p[0].trim(), text: p.slice(1).join('|').trim() } : { label: (st.prefix + ' ' + (i + 1)).trim(), text: q }; }); }
  function levelTimes(st) {
    var L = levelsData(st), T = [], tt = st.first;
    L.forEach(function (l, i) { T.push(tt); tt += (i ? st.move : 0) + 0.45 + l.text.length / st.cps + st.hold; });
    return { L: L, T: T, end: tt };
  }
  FX.levels = {
    len: function (st) { var r = levelTimes(st); return r.end + (st.overview ? 1.1 + st.endHold : 0); },
    draw: function (x, st, t, W, H, A) {
      var r = levelTimes(st), L = r.L, T = r.T, N = L.length; if (!N) return;
      var m = Math.min(W, H), cw = m * st.card / 100, ch = cw * st.cardH / 100, step = ch * st.spacing / 100, f = fontOf(st, 800), ts = cw * st.textSize / 100;
      var bx = W / 2, by0 = H * 0.5;
      function cyOf(i) { return by0 - i * step; }
      // camera: follow the current level, then pull back to show the chain
      var cur = 0; for (var q = 0; q < N; q++) if (t >= T[q]) cur = q;
      var camY = cyOf(0), sc = 1, blur = 0;
      if (cur > 0 && t < T[cur] + st.move) { var mk = E.smooth(c01((t - T[cur]) / st.move)); camY = lerp(cyOf(cur - 1), cyOf(cur), mk); blur = Math.sin(mk * Math.PI); }
      else camY = cyOf(cur);
      var ovK = st.overview ? E.smooth(c01((t - r.end) / 1.1)) : 0;
      if (ovK > 0) { var totalH = (N - 1) * step + ch * 1.4, s1 = Math.min(1, H * 0.8 / totalH, W * 0.8 / (cw * 1.6)); camY = lerp(camY, (cyOf(0) + cyOf(N - 1)) / 2 - ch * 0.05, ovK); sc = lerp(1, s1, ovK); }
      x.save(); x.translate(W / 2, H * st.focusY / 100); x.scale(sc, sc); x.translate(-bx, -camY);
      if (blur > 0.02 && st.moveBlur) x.filter = 'blur(' + sb(x, blur * m * 0.006) + 'px)';
      var lw = m * 0.0018 / Math.max(0.4, sc);
      for (var i = 0; i < N; i++) {
        var t0 = T[i] + (i ? st.move * 0.55 : 0); if (t < t0) continue;
        var u = t - t0, ak = E.out(c01(u / 0.4)), cy = cyOf(i), l = bx - cw / 2, tp = cy - ch / 2;
        var sweep = ovK >= 1 ? Math.max(0, 1 - Math.abs(((t - r.end - 1.1) * 1.2) % (N + 1) - i - 0.5)) : 0;
        x.save(); x.globalAlpha = ak * (i < cur && ovK <= 0 ? 0.75 : 1);
        var gg = x.createLinearGradient(0, tp, 0, tp + ch); gg.addColorStop(0, 'rgba(255,255,255,' + (0.1 + 0.2 * sweep) + ')'); gg.addColorStop(1, 'rgba(255,255,255,' + (0.03 + 0.12 * sweep) + ')');
        x.fillStyle = gg; rr(x, l, tp, cw, ch, cw * 0.03); x.fill(); x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = lw; x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.12)'; seg(x, l, tp + ch * 0.8, l + cw, tp + ch * 0.8, 1);
        // typed text
        setFont(x, SANS, ts, 400); x.fillStyle = st.color; x.textAlign = 'center'; x.textBaseline = 'top';
        var wl = wrapWords(x, L[i].text, cw * 0.84), shown = Math.floor(Math.max(0, u - 0.45) * st.cps), lh = ts * 1.15, ty = tp + ch * 0.14;
        wl.forEach(function (ln, j) { if (shown <= 0) return; x.fillText(ln.slice(0, shown), bx, ty + j * lh); shown -= ln.length + 1; });
        // the LEVEL bar
        var bw = cw * 1.06, bh = ch * 0.19, bk = E.out(c01(u / 0.35)), byy = tp + ch;
        x.save(); x.shadowColor = 'rgba(255,255,255,.7)'; x.shadowBlur = sb(x, bh * 0.9); x.fillStyle = st.bar; rr(x, bx - bw / 2 * bk, byy - bh / 2, bw * bk, bh, bh * 0.12); x.fill(); x.restore();
        var lab = L[i].label.slice(0, Math.ceil(L[i].label.length * c01(u / 0.4)));
        setFont(x, f, bh * 0.78); x.fillStyle = st.barText; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(lab, bx, byy + bh * 0.04);
        x.restore();
        // connector to the next level
        if (i < N - 1) {
          var ck = E.smooth(c01((t - T[i + 1]) / (st.move * 0.8))), side = i % 2 ? -1 : 1, ex = bx + side * (bw / 2 + cw * 0.22), y1 = byy, y2 = cyOf(i + 1) + ch / 2;
          if (ck > 0) {
            x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = lw * 1.2;
            var s1k = c01(ck * 3), s2k = c01(ck * 3 - 1), s3k = c01(ck * 3 - 2);
            seg(x, bx + side * bw / 2, y1, ex, y1, s1k); seg(x, ex, y1, ex, y2, s2k); seg(x, ex, y2, bx + side * bw / 2, y2, s3k);
          } else if (u > 0.3) { x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = lw * 1.2; seg(x, bx + side * bw / 2, y1, bx + side * (bw / 2 + cw * 0.22), y1, E.out(c01((u - 0.3) / 0.5))); }
        }
      }
      x.restore();
    }
  };

  // ---- 10. Newspaper headlines: torn paper clippings slide in and pile up while the camera pushes in
  function newsItems(st) { return lines(st.items).map(function (q) { var p = q.split('|').map(function (s) { return s.trim(); }); return { kick: p.length > 2 ? p[0] : '', head: (p.length > 2 ? p[1] : p[0]).split('/').map(function (s) { return s.trim(); }).filter(Boolean), small: p.length > 2 ? p[2] : (p[1] || '') }; }); }
  var paperTex = null;
  function paperTile() { if (paperTex) return paperTex; var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'), d = x.createImageData(256, 256); for (var i = 0; i < d.data.length; i += 4) { var v = 200 + Math.random() * 55; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return (paperTex = c); }
  function richLine(x, s, cx, y, size, col, hiBg, hiText, maxW) {
    // *word* is drawn on a dark red highlight box
    var parts = s.split('*'), widths = [], tot = 0, pad = size * 0.14;
    setFont(x, SERIF, size, 700);
    parts.forEach(function (p, i) { var w = x.measureText(p).width + (i % 2 && p ? pad * 2 : 0); widths.push(w); tot += w; });
    var k = maxW && tot > maxW ? maxW / tot : 1; if (k < 1) { size *= k; setFont(x, SERIF, size, 700); pad *= k; widths = widths.map(function (w) { return w * k; }); tot *= k; }
    var xx = cx - tot / 2; x.textBaseline = 'middle'; x.textAlign = 'left';
    parts.forEach(function (p, i) {
      if (!p) return;
      if (i % 2) { x.fillStyle = hiBg; x.fillRect(xx, y - size * 0.55, widths[i], size * 1.08); x.fillStyle = hiText; x.fillText(p, xx + pad, y + size * 0.03); }
      else { x.fillStyle = col; x.fillText(p, xx, y + size * 0.03); }
      xx += widths[i];
    });
    return size;
  }
  FX.newsclip = {
    len: function (st) { return st.first + Math.max(1, newsItems(st).length) * st.each + st.hold; },
    draw: function (x, st, t, W, H, A) {
      var items = newsItems(st), N = items.length, m = Math.min(W, H); if (!N) return;
      var cw = m * st.size / 100, push = 1 + st.push / 100 * c01(t / Math.max(1, FX.newsclip.len(st)));
      if (st.film && st.bg !== 'transparent') {
        x.save(); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, W, H); var fr = Math.floor(t * 12);
        for (var s = 0; s < 6; s++) { var sx = rand(fr * 3.7 + s) * W; x.fillStyle = 'rgba(255,255,255,' + (0.025 + rand(fr + s * 2.2) * 0.04) + ')'; x.fillRect(sx, 0, m * 0.002 + rand(s + fr) * m * 0.004, H); }
        x.restore();
      }
      x.save(); x.translate(W * st.x / 100, H * st.y / 100); x.scale(push, push);
      for (var i = 0; i < N; i++) {
        var k = pk(t, st.first + i * st.each, st.slide); if (k <= 0) continue;
        var it = items[i], e = E.out(k), side = i % 2 ? 1 : -1, ox = (rand(i * 4.3 + st.seed) - 0.5) * cw * st.spread / 100, oy = (rand(i * 7.9 + st.seed) - 0.5) * cw * st.spread / 100 * 0.8 + (i - (N - 1) / 2) * cw * 0.12;
        var rot = (rand(i * 2.1 + st.seed) - 0.5) * 2 * st.tilt * Math.PI / 180, hs = cw * 0.13;
        // measure the clipping
        var hh = cw * 0.11 + it.head.length * hs * 1.12 + (it.small ? cw * 0.12 : 0) + cw * 0.06;
        x.save(); x.translate(ox + side * (1 - e) * W * 0.8, oy + (1 - e) * cw * 0.2); x.rotate(rot + side * (1 - e) * 0.3);
        var newer = 0; for (var j = i + 1; j < N; j++) newer = Math.max(newer, pk(t, st.first + j * st.each, st.slide));
        // torn paper shape
        x.beginPath(); var l = -cw / 2, tp = -hh / 2, n = 26, sd = i * 13 + st.seed;
        x.moveTo(l, tp + rand(sd) * cw * 0.02);
        for (var p = 1; p <= n; p++) x.lineTo(l + cw * p / n, tp + (rand(sd + p * 1.3) - 0.3) * cw * 0.025);
        for (p = n; p >= 0; p--) x.lineTo(l + cw * p / n, tp + hh + (rand(sd + p * 2.7) - 0.7) * cw * 0.03);
        x.closePath();
        x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = sb(x, cw * 0.05); x.shadowOffsetY = sb(x, cw * 0.012); x.fillStyle = st.paper; x.fill(); x.restore();
        x.save(); x.clip();
        x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.35; x.fillStyle = x.createPattern(paperTile(), 'repeat'); x.fillRect(l, tp, cw, hh); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
        var ed = x.createRadialGradient(0, 0, cw * 0.2, 0, 0, cw * 0.7); ed.addColorStop(0, 'rgba(0,0,0,0)'); ed.addColorStop(1, 'rgba(60,50,40,.25)'); x.fillStyle = ed; x.fillRect(l, tp, cw, hh);
        var yy = tp + cw * 0.06;
        if (it.kick) { setFont(x, SERIF, cw * 0.042, 700); x.fillStyle = '#333'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(it.kick.toUpperCase(), l + cw * 0.06, yy); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(l + cw * 0.05, yy + cw * 0.03, cw * 0.9, Math.max(1, cw * 0.003)); }
        yy += cw * 0.05 + hs * 0.6;
        it.head.forEach(function (h) { richLine(x, h, 0, yy, hs, st.ink, st.hi, st.paper, cw * 0.9); yy += hs * 1.12; });
        if (it.small) { setFont(x, SERIF, cw * 0.036, 400); x.fillStyle = '#444'; x.textAlign = 'left'; x.textBaseline = 'top'; wrapWords(x, it.small, cw * 0.86).slice(0, 2).forEach(function (q, j) { x.fillText(q, l + cw * 0.07, yy - hs * 0.3 + j * cw * 0.045); }); }
        if (newer > 0) { x.fillStyle = 'rgba(0,0,0,' + 0.4 * newer + ')'; x.fillRect(l, tp - cw * 0.05, cw, hh + cw * 0.1); }
        x.restore();
        x.restore();
      }
      x.restore();
      if (st.film && st.bg !== 'transparent') grain(x, W, H, t, 0.25);
    }
  };

  // ---- 11. Stacked headline: small lines and big condensed lines build up word by word (put * before a line to make it big)
  function stackWords(st) {
    var out = [];
    lines(st.lines).forEach(function (q, li) { var big = q[0] === '*', s = big ? q.slice(1).trim() : q; s.split(/\s+/).filter(Boolean).forEach(function (w) { out.push({ w: w, li: li, big: big }); }); });
    return out;
  }
  FX.stackcap = {
    len: function (st) { return st.first + stackWords(st).length / st.wps + st.hold; },
    draw: function (x, st, t, W, H, A) {
      var words = stackWords(st); if (!words.length) return;
      var m = Math.min(W, H), big = m * st.size / 100, small = big * st.small / 100, f = fontOf(st, 800), cx = W * st.x / 100;
      var rows = [], i; words.forEach(function (w, j) { w.at = st.first + j / st.wps; (rows[w.li] = rows[w.li] || { big: w.big, words: [] }).words.push(w); });
      rows = rows.filter(Boolean);
      var y = H * st.y / 100, out = st.outAt > 0 ? E.out(pk(t, st.outAt, 0.35)) : 0;
      x.save(); x.globalAlpha = 1 - out; x.textBaseline = 'middle';
      if (st.shadow) { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = sb(x, big * 0.15); }
      rows.forEach(function (r) {
        var sz = r.big ? big : small, lh = sz * (r.big ? 0.92 : 1.15);
        if (r.big) setFont(x, f, sz); else setFont(x, SANS, sz, 600);
        var sp = x.measureText(' ').width, ws = r.words.map(function (w) { return x.measureText(w.w).width; }), tot = ws.reduce(function (a, b) { return a + b; }, 0) + sp * (ws.length - 1);
        var xx = st.align === 'center' ? cx - tot / 2 : cx, yy = y + lh / 2;
        r.words.forEach(function (w, j) {
          var k = pk(t, w.at, r.big ? 0.3 : 0.25);
          if (k > 0) {
            x.save(); x.globalAlpha *= c01(k * 2.5); x.fillStyle = r.big ? st.color : st.smallColor;
            if (r.big) { var sc = lerp(st.punch / 100 + 1, 1, E.out(k)); x.translate(xx + ws[j] / 2, yy); x.scale(sc, sc); if (k < 1) x.filter = 'blur(' + sb(x, (1 - k) * big * 0.06) + 'px)'; x.fillText(w.w, -ws[j] / 2, 0); }
            else x.fillText(w.w, xx, yy + (1 - E.out(k)) * sz * 0.4);
            x.restore();
          }
          xx += ws[j] + sp;
        });
        y += lh + sz * st.gap / 100;
      });
      x.restore();
    }
  };

  // ---- 12. Document icons: paper icons fly in one after another and settle in a row
  FX.docrow = {
    len: function (st) { return st.first + Math.max(1, Math.round(st.count)) * st.stagger + st.fly + st.hold; },
    draw: function (x, st, t, W, H, A) {
      var N = Math.max(1, Math.round(st.count)), m = Math.min(W, H), dw = W * st.size / 100, dh = dw * 1.25, gap = dw * st.gap / 100, rowW = N * dw + (N - 1) * gap;
      var f = fontOf(st, 800), labels = lines(st.labels);
      for (var i = 0; i < N; i++) {
        var k = pk(t, st.first + i * st.stagger, st.fly); if (k <= 0) continue;
        var e = E.out(k), fx = W * st.x / 100 - rowW / 2 + dw / 2 + i * (dw + gap), fy = H * st.y / 100;
        var px = lerp(fx - dw * 1.4, fx, e), py = lerp(fy - dh * 0.9, fy, e), sc = lerp(1.7, 1, e), rot = lerp(-0.45, (rand(i + 2) - 0.5) * 0.04, e);
        x.save(); x.translate(px, py); x.rotate(rot); x.scale(sc, sc); x.globalAlpha = c01(k * 3);
        if (k < 1) x.filter = 'blur(' + sb(x, (1 - e) * dw * 0.12) + 'px)';
        var l = -dw / 2, tp = -dh / 2, fold = dw * 0.22;
        x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = sb(x, dw * 0.12); x.shadowOffsetY = sb(x, dw * 0.04);
        x.fillStyle = st.paper; x.beginPath(); x.moveTo(l + dw * 0.06, tp); x.lineTo(l + dw - fold, tp); x.lineTo(l + dw, tp + fold); x.lineTo(l + dw, tp + dh - dw * 0.06); x.quadraticCurveTo(l + dw, tp + dh, l + dw - dw * 0.06, tp + dh);
        x.lineTo(l + dw * 0.06, tp + dh); x.quadraticCurveTo(l, tp + dh, l, tp + dh - dw * 0.06); x.lineTo(l, tp + dw * 0.06); x.quadraticCurveTo(l, tp, l + dw * 0.06, tp); x.closePath(); x.fill(); x.restore();
        x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.moveTo(l + dw - fold, tp); x.lineTo(l + dw - fold, tp + fold); x.lineTo(l + dw, tp + fold); x.closePath(); x.fill();
        var lab = labels[i] || (st.label + ' ' + (i + 1)), ls = dw * 0.2; setFont(x, f, ls); var lw = x.measureText(lab).width; if (lw > dw * 0.78) { ls *= dw * 0.78 / lw; setFont(x, f, ls); }
        x.fillStyle = st.ink; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(lab, l + dw * 0.1, tp + dh * 0.2);
        x.fillStyle = rgba(st.ink, 0.45);
        for (var j = 0; j < 4; j++) x.fillRect(l + dw * 0.1, tp + dh * (0.42 + j * 0.12), dw * (j === 3 ? 0.45 : 0.78), Math.max(1, dh * 0.035));
        x.restore();
      }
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
  function drawBackground(x, st, bg, W, H, t, P) {
    if (st.bg === 'glow') { glowBg(x, st, W, H, t || 0, P || 8); return; }
    if (st.bg === 'stage') { stageBg(x, st, W, H, t || 0, P || 8); return; }
    if (st.bg === 'map') { mapBg(x, st, W, H, t || 0, P || 8); return; }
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
    var fmtSel = root.querySelector('[data-rx-format]'), st = { format: (fmtSel && fmtSel.value) || '9x16', font: null }, A = { photos: [], avatar: null }, bgMedia = null, userPhotos = [];
    Array.prototype.forEach.call(root.querySelectorAll('[data-rx-opt]'), read);
    function read(el) {
      var k = el.getAttribute('data-rx-opt');
      if (el.type === 'checkbox') st[k] = el.checked;
      else if (el.type === 'range' || el.type === 'number' || el.hasAttribute('data-num')) st[k] = parseFloat(el.value);
      else st[k] = el.value;
    }
    function photos() { A.own = userPhotos.length > 0; A.photos = A.own ? userPhotos : F.faces ? [0, 1, 2, 3, 4, 5, 6, 7].map(sampleFace) : [0, 1, 2, 3, 4, 5].map(samplePhoto); }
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
      var gr = root.querySelector('[data-rx-bgglow]'); if (gr) gr.hidden = !(st.bg === 'glow' || F.usesGlow);
      var sr = root.querySelector('[data-rx-bgstage]'); if (sr) sr.hidden = st.bg !== 'stage';
    }
    function drawAt(tt) {
      var f = FORMATS[st.format], k = cv.width / f[0];
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, k, 0, 0); x.filter = 'none';
      drawBackground(x, st, bgMedia && bgMedia.el, f[0], f[1], tt, F.loop ? len() : 8);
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
      if (visible) drawAt(t); requestAnimationFrame(tick);
    }
    var visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; }, { rootMargin: '200px' }).observe(cv);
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
      if (el.hasAttribute('data-rx-cardfile') && el.files[0]) useCard(el.files[0]);
      if (el.hasAttribute('data-rx-avatar') && el.files[0]) loadImage(el.files[0]).then(function (c) { A.avatar = c; status.textContent = 'Profile picture added.'; });
      el.value = el.type === 'file' ? '' : el.value;
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-rx-play')) { playing = !playing; b.textContent = playing ? 'Pause' : 'Play'; last = 0; if (bgMedia && bgMedia.kind === 'video') playing ? bgMedia.el.play().catch(function () {}) : bgMedia.el.pause(); cardVid(playing); }
      if (b.hasAttribute('data-rx-replay')) { t = 0; playing = true; root.querySelector('[data-rx-play]').textContent = 'Pause'; if (bgMedia && bgMedia.kind === 'video') { bgMedia.el.currentTime = 0; bgMedia.el.play().catch(function () {}); } if (A.card && A.card.kind === 'video') { A.card.el.currentTime = 0; cardVid(true); } }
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
    function cardVid(on) { if (A.card && A.card.kind === 'video') { if (on) A.card.el.play().catch(function () {}); else A.card.el.pause(); } }
    function useCard(file) {
      var url = URL.createObjectURL(file);
      if (/^video\//.test(file.type)) {
        var v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
        v.onloadeddata = function () { cardVid(false); A.card = { kind: 'video', el: v }; v.play().catch(function () {}); status.textContent = 'Your clip is in the card (' + Math.round(v.duration * 10) / 10 + ' s). It stays on your device.'; };
        v.src = url; v.load();
      } else loadImage(file).then(function (c) { cardVid(false); A.card = { kind: 'image', el: c }; status.textContent = 'Your picture is in the card.'; });
    }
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
      b.disabled = true; playing = false; if (bgMedia && bgMedia.kind === 'video') bgMedia.el.pause(); cardVid(false);
      async function frameAt(i, fr) { var tt = i / fr; if (snap.bg === 'media' && bgMedia && bgMedia.kind === 'video') await seek(bgMedia.el, tt); if (A.card && A.card.kind === 'video') await seek(A.card.el, tt); ox.setTransform(1, 0, 0, 1, 0, 0); ox.filter = 'none'; drawBackground(ox, snap, bgMedia && bgMedia.el, W, H, tt, F.loop ? secs : 8); F.draw(ox, snap, tt, W, H, A); return out; }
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
      cardVid(true);
    }
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-rx]:not([data-rx-init])'), function (el) { el.setAttribute('data-rx-init', '1'); Widget(el); }); }
  window.anvRX = { init: init, FX: FX, glowBg: glowBg, stageBg: stageBg, mapBg: mapBg, samplePhoto: samplePhoto, samplePresenter: samplePresenter, fmtNum: fmtNum };
  init();
})();
