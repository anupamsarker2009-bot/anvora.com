/* Anvora live reel edit: the raw clip plays in the page and GSAP edits it in real time.
   A master GSAP timeline is driven by the video's own clock: titles, cards, canvas backgrounds,
   punch-ins, the grade, a cutout layer for words behind the head and Web Audio sound hits.
   A Customise panel changes the edit live: colour, grade, captions, motion, timing, sound and shots. */
(function () {
  var BASE = '/videos/reel-edit/';
  var ID = 'red';
  var BADGE = 'Edited live with GSAP';
  var DUR = 15.3;
  var SW = 1080, SH = 1920;
  var SRC = (window.VE_SRC_OVERRIDE || {})['red'] || 'raw.mp4', STREAM = false;
  var ACCENT = { red: '#e3121b', ism: '#1d3cc0', doc: '#ff5a36', min: '#f5b82e', kal: '#e3141b', gls: '#8b6cf0', prc: '#8b6cf0' }[ID] || '#e3121b';
  var VEBG;
  function VEC(el) { var c = el.getContext('2d'); c.scale(el.width / SW, el.height / SH); return c; }
  /* Shared, deterministic drawing for the Chris edit: the red stage and dark map backgrounds (canvas, drawn from timeline time)
   and the glitch-title state. Everything is a pure function of t, so any frame can be rendered on its own. */
(function () {
  var TAU = Math.PI * 2;
  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function rand(seed) { var s = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function rgb(h) { var n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function hx(a, b, k) { var A = rgb(a), B = rgb(b); return '#' + [0, 1, 2].map(function (i) { var v = Math.round(A[i] + (B[i] - A[i]) * c01(k)); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function rgba(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  // seeded grain tile
  var noiseTile = null;
  function noise() {
    if (noiseTile) return noiseTile;
    var c = document.createElement('canvas'); c.width = c.height = 192; var x = c.getContext('2d'), d = x.createImageData(192, 192);
    for (var i = 0; i < d.data.length; i += 4) { var v = rand(i * 0.731 + 17) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return (noiseTile = c);
  }
  function grain(x, W, H, t, amt) {
    if (amt <= 0) return;
    var fr = Math.floor((t || 0) * 24), np = x.createPattern(noise(), 'repeat');
    x.save(); x.globalAlpha = amt * 0.45; x.globalCompositeOperation = 'overlay'; x.translate(-rand(fr) * 192, -rand(fr + 0.5) * 192);
    x.fillStyle = np; x.fillRect(0, 0, W + 192, H + 192); x.restore();
  }
  function vignette(x, W, H, amt, cy) {
    var m = Math.min(W, H), M = Math.max(W, H), vg = x.createRadialGradient(W / 2, H * cy, m * 0.25, W / 2, H * cy, M * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (0.8 * amt) + ')'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
  }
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

  // ---- red stage: lit back wall, drifting haze, rigging and a lamp, bokeh, glossy floor, a lone figure and its reflection
  function stage(x, W, H, t, o) {
    o = o || {};
    var m = Math.min(W, H), M = Math.max(W, H), col = o.col || '#C3121E', a = TAU * t / 8, hz = H * (o.horizon || 0.7), fh = H * (o.fig === undefined ? 0.14 : o.fig);
    x.save();
    var g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, hx('#000000', col, 0.05)); g.addColorStop(0.35, hx('#000000', col, 0.36)); g.addColorStop(hz / H, hx('#000000', col, 0.8));
    g.addColorStop(Math.min(1, hz / H + 0.015), hx('#000000', col, 0.55)); g.addColorStop(1, hx('#000000', col, 0.13));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    function blob(cx, cy, r, al, sy) { var rg = x.createRadialGradient(0, 0, 0, 0, 0, r); rg.addColorStop(0, rgba(hx(col, '#FFFFFF', 0.25), al)); rg.addColorStop(1, rgba(col, 0)); x.save(); x.translate(cx, cy); x.scale(1, sy); x.fillStyle = rg; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); }
    blob(W / 2, hz - H * 0.1, M * 0.42, 0.55, 0.8);
    for (var i = 0; i < 3; i++) blob(W * (0.5 + 0.32 * Math.sin(a + i * 2.1)), hz - H * (0.18 + 0.1 * i), M * 0.3, 0.16, 0.5);
    x.save(); x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = m * 0.035; x.lineCap = 'round';
    x.beginPath(); x.moveTo(-m * 0.1, H * 0.08); x.lineTo(W * 0.46, H * 0.2); x.stroke();
    x.lineWidth = m * 0.02; x.beginPath(); x.moveTo(W * 0.12, -m * 0.05); x.lineTo(W * 0.2, H * 0.34); x.stroke();
    x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.moveTo(W * 0.74, H * 0.13); x.lineTo(W * 0.86, H * 0.13); x.lineTo(W * 0.9, H * 0.19); x.lineTo(W * 0.7, H * 0.19); x.closePath(); x.fill();
    var lg = x.createRadialGradient(W * 0.8, H * 0.2, 0, W * 0.8, H * 0.2, m * 0.16); lg.addColorStop(0, rgba(hx(col, '#FFFFFF', 0.6), 0.5)); lg.addColorStop(1, rgba(col, 0));
    x.fillStyle = lg; x.fillRect(W * 0.6, H * 0.12, m * 0.4, m * 0.3); x.restore();
    var bx = W * 0.24, by = hz - H * 0.17;
    for (i = 0; i < 7; i++) {
      var px = bx + (rand(i * 3.3) - 0.5) * m * 0.22, py = by + (rand(i * 5.1) - 0.5) * m * 0.14, r = m * (0.006 + rand(i * 7.7) * 0.008), fl = 0.65 + 0.35 * Math.sin(a * (1 + (i % 3)) * 3 + i);
      x.save(); x.globalCompositeOperation = 'lighter';
      var bg2 = x.createRadialGradient(px, py, 0, px, py, r * 3.2); bg2.addColorStop(0, 'rgba(255,170,120,' + 0.9 * fl + ')'); bg2.addColorStop(0.25, 'rgba(255,90,60,' + 0.4 * fl + ')'); bg2.addColorStop(1, 'rgba(255,40,20,0)');
      x.fillStyle = bg2; x.fillRect(px - r * 3.2, py - r * 3.2, r * 6.4, r * 6.4); x.restore();
    }
    var fg = x.createLinearGradient(0, hz, 0, H); fg.addColorStop(0, rgba(hx(col, '#FFFFFF', 0.15), 0.35)); fg.addColorStop(0.15, 'rgba(0,0,0,.15)'); fg.addColorStop(1, 'rgba(0,0,0,.55)');
    x.fillStyle = fg; x.fillRect(0, hz, W, H - hz);
    x.save(); x.translate(W / 2, hz + H * 0.02); x.scale(1, 0.12); var fl2 = x.createRadialGradient(0, 0, 0, 0, 0, M * 0.5); fl2.addColorStop(0, rgba(hx(col, '#FFFFFF', 0.4), 0.45)); fl2.addColorStop(1, rgba(col, 0)); x.fillStyle = fl2; x.fillRect(-M * 0.5, -M * 0.5, M, M); x.restore();
    if (fh > 0) {
      figure(x, W / 2, hz + H * 0.01, fh, '#070102');
      x.save(); x.globalAlpha = 0.28; x.translate(0, (hz + H * 0.01) * 2); x.scale(1, -1); figure(x, W / 2, hz + H * 0.01, fh * 0.9, '#070102'); x.restore();
    }
    vignette(x, W, H, 0.7, 0.5); grain(x, W, H, t, 0.14);
    x.restore();
  }

  // ---- dark map: value-noise land and lakes, wandering rivers, faint grid lines
  var mapCache = null;
  function mapTex(seed) {
    if (mapCache) return mapCache;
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
    x.strokeStyle = 'rgba(255,255,255,.11)'; x.lineCap = 'round';
    for (i = 0; i < 26; i++) {
      var px = rand(seed + i * 4.1) * S, py = rand(seed + i * 9.3) * S, ang = rand(seed + i * 2.7) * TAU;
      x.lineWidth = 1 + rand(i * 3.9) * 1.6; x.beginPath(); x.moveTo(px, py);
      for (var s = 0; s < 90; s++) { ang += (vn(px / 70, py / 70) - 0.5) * 0.5 + (rand(i * 31 + s) - 0.5) * 0.35; px += Math.cos(ang) * 8; py += Math.sin(ang) * 8; x.lineTo(px, py); }
      x.stroke();
    }
    return (mapCache = c);
  }
  function map(x, W, H, t, o) {
    o = o || {};
    var m = Math.min(W, H), M = Math.max(W, H), a = TAU * t / 8, tex = mapTex(3), z = o.zoom || 1;
    x.save(); x.fillStyle = '#0c0c0d'; x.fillRect(0, 0, W, H);
    var sz = M * 1.25 * z, dr = M * 0.025;
    x.drawImage(tex, (W - sz) / 2 + Math.sin(a) * dr, (H - sz) / 2 + Math.cos(a) * dr, sz, sz);
    x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = m * 0.0018;
    [0.31, 0.73].forEach(function (k) { x.beginPath(); x.moveTo(W * k, 0); x.lineTo(W * k, H); x.stroke(); });
    [0.22, 0.58, 0.86].forEach(function (k) { x.beginPath(); x.moveTo(0, H * k); x.lineTo(W, H * k); x.stroke(); });
    vignette(x, W, H, 0.8, 0.45); grain(x, W, H, t, 0.16);
    x.restore();
  }

  // ---- glitch title state for a word element built as: .gl > .gl-red + .gl-band × n (each holding the word)
  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function scramble(word, fr, amt) {
    var s = ''; for (var i = 0; i < word.length; i++) { var ch = word[i]; s += (/[A-Z]/.test(ch) && rand(fr * 7.3 + i * 1.9) < amt) ? ABC[Math.floor(rand(fr * 3.1 + i) * 26)] : ch; } return s;
  }
  function glitch(el, u, dur, rate) {
    // u: seconds since the glitch started (negative = not yet), dur: glitch length
    var word = el.getAttribute('data-word'), red = el.querySelector('.gl-red'), bands = el.querySelectorAll('.gl-band'), n = bands.length;
    if (u < 0) { el.style.opacity = 0; return; }
    var g = c01(u / dur), fr = Math.floor(u * (rate || 16)), on = rand(fr * 5.7) < 0.3 + 0.7 * g ? 1 : 0.35;
    el.style.opacity = c01(u / 0.08);
    if (g >= 1) {
      red.style.opacity = 0; el.classList.add('is-settled');
      for (var i = 0; i < n; i++) { bands[i].textContent = word; bands[i].style.transform = 'translateX(0)'; bands[i].style.opacity = i ? 0 : 1; bands[i].style.clipPath = i ? bands[i].dataset.clip : 'none'; }
      return;
    }
    el.classList.remove('is-settled');
    var s = scramble(word, fr, 0.45 * (1 - g));
    red.textContent = s; red.style.opacity = on; red.style.transform = 'translateX(' + ((rand(fr * 2.3) - 0.5) * 30 * (1 - g)) + 'px)';
    for (i = 0; i < n; i++) {
      var vis = rand(fr * 13.7 + i * 2.9) < g * 1.15;
      bands[i].textContent = s; bands[i].style.opacity = vis ? 1 : 0; bands[i].style.clipPath = bands[i].dataset.clip;
      bands[i].style.transform = 'translateX(' + ((rand(fr * 9.1 + i) - 0.5) * 160 * (1 - g)) + 'px)';
    }
  }
  // builds the band layers once (markup stays editable: the word lives in data-word)
  function buildGlitch(el, bandsN) {
    var w = el.getAttribute('data-word'); bandsN = bandsN || 6; el.innerHTML = '';
    var red = document.createElement('span'); red.className = 'gl-red'; red.textContent = w; el.appendChild(red);
    for (var i = 0; i < bandsN; i++) { var b = document.createElement('span'); b.className = 'gl-band'; b.textContent = w; b.dataset.clip = b.style.clipPath = 'inset(' + (i * 100 / bandsN) + '% -50% ' + (100 - (i + 1) * 100 / bandsN) + '% -50%)'; el.appendChild(b); }
  }
  VEBG = { stage: stage, map: map, glitch: glitch, buildGlitch: buildGlitch, rand: rand, c01: c01 };
})();

  var SCENES = [{id:"behind",label:"Giant words behind the head",cap:false,start:3.86,dur:8.14,z:5,css:"\n    \n    #ve-s-behind {\n      position: absolute;\n      inset: 0;\n    }\n    .b-word {\n      position: absolute;\n      left: 0;\n      width: 1080px;\n      text-align: center;\n      color: #fff;\n      font: 400 520px/1 \"Bebas Neue\";\n    }\n    .b-word > span {\n      display: inline-block;\n      text-shadow: 0 14px 40px rgba(0, 0, 0, 0.45);\n    }\n    .gl {\n      position: relative;\n      display: inline-block;\n    }\n    .gl-red {\n      color: #e3121b;\n      display: inline-block;\n    }\n    .gl-band {\n      position: absolute;\n      left: 0;\n      top: 0;\n      color: #fff;\n      white-space: nowrap;\n    }\n  ",html:"<div id=\"ve-s-behind\" class=\"ve-scene\"> <div id=\"b-gods\" class=\"b-word clip\" data-start=\"0.84\" data-duration=\"0.56\" style=\"top: 70px\" data-layout-allow-overflow><span id=\"b-gods-in\">GODS</span></div> <div id=\"b-price\" class=\"b-word clip\" data-start=\"6.88\" data-duration=\"0.9\" style=\"top: 70px\" data-layout-allow-overflow><span id=\"b-price-in\">PRICE</span></div> <div id=\"b-success\" class=\"b-word clip\" data-start=\"7.78\" data-duration=\"0.36\" style=\"top: 120px; font-size: 380px\" data-layout-allow-overflow> <span id=\"b-success-in\" class=\"gl\" data-word=\"SUCCESS\">SUCCESS</span> </div> </div>",fn:function(Q){
    const tl = gsap.timeline();
    const slam = (sel, at) => tl.fromTo(sel, { opacity: 0, scale: 1.35, filter: "blur(12px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.22, ease: "expo.out" }, at);
    slam("#b-gods-in", 0.84);
    slam("#b-price-in", 6.88);
    const succ = Q("#b-success-in");
    VEBG.buildGlitch(succ, 6);
    const clock = { t: 0 };
    tl.to(clock, { t: 8.14, duration: 8.14, ease: "none", onUpdate: () => VEBG.glitch(succ, clock.t - 7.78, 0.26, 20) }, 0);
    VEBG.glitch(succ, -1, 0.26, 20);
    return tl;
  }},
{id:"hook",label:"Hook clipping",cap:false,start:0,dur:1.36,z:10,css:"\n    #ve-s-hook {\n      position: absolute;\n      inset: 0;\n    }\n    #hook-clip {\n      position: absolute;\n      left: 140px;\n      top: 744px;\n      width: 800px;\n      height: 360px;\n    }\n    #hook-paper {\n      position: absolute;\n      inset: 0;\n      background: #e8e4da;\n      clip-path: polygon(0% 3%, 4% 1%, 8% 3.5%, 12% 0.5%, 17% 2.5%, 22% 0%, 27% 3%, 32% 1%, 37% 3.5%, 42% 0.5%, 47% 2%, 52% 0%, 57% 3%, 62% 1%, 67% 3.5%, 72% 0.5%, 77% 2.5%, 82% 0%, 87% 3%, 92% 1%, 96% 3%, 100% 1%,\n        100% 97%, 96% 99.5%, 92% 96.5%, 87% 99%, 82% 97%, 77% 100%, 72% 96.5%, 67% 99%, 62% 97.5%, 57% 100%, 52% 96%, 47% 99%, 42% 97%, 37% 99.5%, 32% 96.5%, 27% 99%, 22% 97%, 17% 100%, 12% 96.5%, 8% 99%, 4% 97%, 0% 99%);\n      background-image: radial-gradient(ellipse at 50% 50%, rgba(0, 0, 0, 0) 55%, rgba(70, 55, 40, 0.28) 100%);\n    }\n    #hook-shadow {\n      position: absolute;\n      inset: 14px -6px -18px 10px;\n      background: rgba(0, 0, 0, 0.55);\n      filter: blur(26px);\n    }\n    #hook-kicker {\n      position: absolute;\n      left: 48px;\n      top: 34px;\n      right: 48px;\n      font: 700 30px Georgia, \"Times New Roman\", serif;\n      letter-spacing: 0.08em;\n      color: #333;\n      padding-bottom: 12px;\n      border-bottom: 3px solid rgba(0, 0, 0, 0.35);\n    }\n    #hook-head {\n      position: absolute;\n      left: 0;\n      right: 0;\n      top: 104px;\n      text-align: center;\n      font: 700 112px/1 Georgia, \"Times New Roman\", serif;\n      color: #151515;\n      letter-spacing: -0.01em;\n    }\n    #hook-head b {\n      font-weight: 700;\n      background: #7e1620;\n      color: #e8e4da;\n      padding: 0 16px 6px;\n    }\n    #hook-sub {\n      position: absolute;\n      left: 48px;\n      right: 48px;\n      top: 258px;\n      font: 400 30px/1.3 Georgia, \"Times New Roman\", serif;\n      color: #3a3a3a;\n      text-align: center;\n    }\n  ",html:"<div id=\"ve-s-hook\" class=\"ve-scene\"> <div id=\"hook-clip\" data-layout-allow-overlap> <div id=\"hook-shadow\"></div> <div id=\"hook-paper\"></div> <div id=\"hook-kicker\">AUTHOR \u00b7 NOVELIST</div> <div id=\"hook-head\">Jason <b>Pargin</b></div> <div id=\"hook-sub\">\u201cYour heroes aren\u2019t gods.\u201d</div> </div> </div>",fn:function(Q){
    const tl = gsap.timeline();
    // slams in from the left, already moving on frame 0, then lands and holds still
    tl.fromTo("#hook-clip", { x: -520, rotation: -12, scale: 0.92, filter: "blur(10px)" }, { x: 0, rotation: -2.5, scale: 0.8, filter: "blur(0px)", duration: 0.42, ease: "expo.out" }, 0);
    return tl;
  }},
{id:"regular",label:"Black & white REGULAR",cap:false,start:5.26,dur:1.16,z:10,css:"\n    \n    #ve-s-regular {\n      position: absolute;\n      inset: 0;\n    }\n    #r-word {\n      position: absolute;\n      left: 0;\n      top: 300px;\n      width: 1080px;\n      text-align: center;\n      font: 400 340px/1 \"Bebas Neue\";\n      color: rgba(255, 255, 255, 0.26);\n    }\n  ",html:"<div id=\"ve-s-regular\" class=\"ve-scene\"> <div id=\"r-word\">REGULAR</div> </div>",fn:function(Q){
    const tl = gsap.timeline();
    tl.fromTo("#r-word", { opacity: 0, filter: "blur(18px)", y: 30 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 0.45, ease: "power3.out" }, 0.02);
    return tl;
  }},
{id:"heroes",label:"Red stage + glitch title",cap:false,start:1.3,dur:2.56,z:20,css:"\n    \n    #ve-s-heroes {\n      position: absolute;\n      inset: 0;\n      overflow: hidden;\n    }\n    #h-world {\n      position: absolute;\n      inset: 0;\n      transform-origin: 50% 50%;\n    }\n    #h-bg {\n      position: absolute;\n      left: 0;\n      top: 0;\n      width: 1080px;\n      height: 1920px;\n    }\n    .h-line {\n      position: absolute;\n      left: 0;\n      width: 1080px;\n      text-align: center;\n      color: #fff;\n    }\n    .h-small {\n      font: 600 44px/1 \"VE Inter\";\n      letter-spacing: 0.04em;\n      text-shadow: 0 4px 18px rgba(0, 0, 0, 0.5);\n    }\n    .h-small span {\n      display: inline-block;\n      margin: 0 0.14em;\n    }\n    .h-big {\n      font: 400 300px/1 \"Bebas Neue\";\n    }\n    .gl {\n      position: relative;\n      display: inline-block;\n    }\n    .gl-red {\n      color: #e3121b;\n      display: inline-block;\n    }\n    .gl-band {\n      position: absolute;\n      left: 0;\n      top: 0;\n      color: #fff;\n      white-space: nowrap;\n    }\n    .gl.is-settled .gl-band {\n      text-shadow: 0 0 34px rgba(255, 255, 255, 0.6), 0 0 8px rgba(255, 255, 255, 0.7);\n    }\n    #h-shit {\n      display: inline-block;\n      text-shadow: 0 0 34px rgba(255, 255, 255, 0.55), 0 0 8px rgba(255, 255, 255, 0.6);\n    }\n    #h-shit i {\n      font-style: normal;\n      color: #e3121b;\n      text-shadow: 0 0 30px rgba(227, 18, 27, 0.8);\n    }\n  ",html:"<div id=\"ve-s-heroes\" class=\"ve-scene\"> <div id=\"h-world\" data-layout-allow-overflow> <canvas id=\"h-bg\" width=\"540\" height=\"960\"></canvas> <div class=\"h-line h-small\" style=\"top: 440px\"><span id=\"h-w1\">ACCEPT</span><span id=\"h-w2\">THAT</span></div> <div class=\"h-line h-small\" style=\"top: 504px\"><span id=\"h-w3\">ALL</span><span id=\"h-w4\">OF</span><span id=\"h-w5\">YOUR</span></div> <div class=\"h-line h-big\" style=\"top: 560px\"><span id=\"h-heroes\" class=\"gl\" data-word=\"HEROES\">HEROES</span></div> <div class=\"h-line h-small\" style=\"top: 880px\"><span id=\"h-w6\">ARE</span><span id=\"h-w7\">FULL</span><span id=\"h-w8\">OF</span></div> <div class=\"h-line h-big\" style=\"top: 936px\"><span id=\"h-shit\">SH<i>*</i>T</span></div> </div> </div>",fn:function(Q){
    const tl = gsap.timeline();
    const cv = Q("#h-bg"), cx = VEC(cv), heroes = Q("#h-heroes");
    VEBG.buildGlitch(heroes, 6);
    const clock = { t: 0 };
    function draw(t) { VEBG.stage(cx, 1080, 1920, t + 1.3, {}); VEBG.glitch(heroes, t - 1.32, 0.6, 18); }
    tl.to(clock, { t: 2.56, duration: 2.56, ease: "none", onUpdate: () => draw(clock.t) }, 0);
    draw(0);
    // whip in from above
    tl.fromTo("#h-world", { y: -360, scaleY: 1.6, filter: "blur(22px)" }, { y: 0, scaleY: 1, filter: "blur(0px)", duration: 0.3, ease: "expo.out" }, 0);
    // small words, one by one on the voice
    [["#h-w1", 0.06], ["#h-w2", 0.78], ["#h-w3", 0.96], ["#h-w4", 1.1], ["#h-w5", 1.22], ["#h-w6", 1.6], ["#h-w7", 1.76], ["#h-w8", 1.9]].forEach(([s, at]) =>
      tl.fromTo(s, { opacity: 0, filter: "blur(6px)", scale: 0.9 }, { opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.13, ease: "power2.out" }, at));
    // SH*T punches in
    tl.fromTo("#h-shit", { opacity: 0, scale: 1.45, filter: "blur(12px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.2, ease: "expo.out" }, 2.08);
    // smear out downward, revealing the talking head underneath
    tl.to("#h-world", { y: 1500, scaleY: 1.5, filter: "blur(24px)", duration: 0.28, ease: "power3.in" }, 2.28);
    return tl;
  }},
{id:"cards",label:"Numbered cards fly-in",cap:false,start:6.42,dur:1.32,z:20,css:"\n    \n    #ve-s-cards {\n      position: absolute;\n      inset: 0;\n      overflow: hidden;\n    }\n    #c-world {\n      position: absolute;\n      inset: 0;\n    }\n    #c-bg {\n      position: absolute;\n      left: 0;\n      top: 0;\n      width: 1080px;\n      height: 1920px;\n    }\n    #c-kick {\n      position: absolute;\n      left: 0;\n      top: 400px;\n      width: 1080px;\n      text-align: center;\n      font: 600 44px/1 \"VE Inter\";\n      letter-spacing: 0.04em;\n      color: #fff;\n      text-shadow: 0 4px 18px rgba(0, 0, 0, 0.5);\n    }\n    #c-title {\n      position: absolute;\n      left: 0;\n      top: 456px;\n      width: 1080px;\n      text-align: center;\n      font: 400 230px/1 \"Bebas Neue\";\n      color: #fff;\n      text-shadow: 0 0 34px rgba(255, 255, 255, 0.6), 0 0 8px rgba(255, 255, 255, 0.7);\n    }\n    #c-row {\n      position: absolute;\n      left: 0;\n      top: 893px;\n      width: 1080px;\n      height: 214px;\n      transform-origin: 540px 107px;\n    }\n    .c-card {\n      position: absolute;\n      top: 0;\n      width: 172px;\n      height: 214px;\n      border-radius: 12px;\n      border: 2px solid rgba(255, 255, 255, 0.38);\n      background: rgba(0, 0, 0, 0.22);\n      overflow: hidden;\n    }\n    .c-num {\n      position: absolute;\n      left: 0;\n      right: 0;\n      top: 18px;\n      text-align: center;\n      font: 400 150px/1 \"Bebas Neue\";\n      background: linear-gradient(180deg, #ff4b4b 0%, #b00f19 70%, #5a060b 100%);\n      -webkit-background-clip: text;\n      background-clip: text;\n      color: transparent;\n    }\n    .c-line {\n      position: absolute;\n      left: 0;\n      right: 0;\n      top: 150px;\n      height: 1px;\n      background: rgba(255, 255, 255, 0.28);\n    }\n    .c-lab {\n      position: absolute;\n      left: 0;\n      right: 0;\n      top: 162px;\n      text-align: center;\n      font: 500 28px/1.2 \"VE Inter\";\n      color: rgba(255, 255, 255, 0.88);\n    }\n    #c-icon {\n      position: absolute;\n      left: 88px;\n      top: 26px;\n      width: 72px;\n      height: 72px;\n    }\n  ",html:"<div id=\"ve-s-cards\" class=\"ve-scene\"> <div id=\"c-world\" data-layout-allow-overflow> <canvas id=\"c-bg\" width=\"540\" height=\"960\"></canvas> <div id=\"c-kick\">GOOD AT</div> <div id=\"c-title\">ONE THING</div> <div id=\"c-row\" data-layout-allow-overflow data-layout-allow-overlap> <div id=\"c-card1\" class=\"c-card\" style=\"left: 82px\"><div id=\"c-num1\" class=\"c-num\">1</div><svg id=\"c-icon\" viewBox=\"0 0 72 72\" fill=\"none\" stroke=\"#f2f2f2\" stroke-width=\"4\"><circle cx=\"36\" cy=\"36\" r=\"30\"/><circle cx=\"36\" cy=\"36\" r=\"19\"/><circle cx=\"36\" cy=\"36\" r=\"8\" fill=\"#f2f2f2\"/></svg><div class=\"c-line\"></div><div id=\"c-lab1\" class=\"c-lab\">One skill</div></div> <div id=\"c-card2\" class=\"c-card\" style=\"left: 268px\"><div class=\"c-num\">2</div><div class=\"c-line\"></div><div class=\"c-lab\">Comfort</div></div> <div id=\"c-card3\" class=\"c-card\" style=\"left: 454px\"><div class=\"c-num\">3</div><div class=\"c-line\"></div><div class=\"c-lab\">Free time</div></div> <div id=\"c-card4\" class=\"c-card\" style=\"left: 640px\"><div class=\"c-num\">4</div><div class=\"c-line\"></div><div class=\"c-lab\">Balance</div></div> <div id=\"c-card5\" class=\"c-card\" style=\"left: 826px\"><div class=\"c-num\">5</div><div class=\"c-line\"></div><div class=\"c-lab\">Ease</div></div> </div> </div> </div>",fn:function(Q){
    const tl = gsap.timeline();
    const cx = VEC(Q("#c-bg")), clock = { t: 0 };
    tl.to(clock, { t: 1.32, duration: 1.32, ease: "none", onUpdate: () => VEBG.stage(cx, 1080, 1920, clock.t + 6.42, {}) }, 0);
    VEBG.stage(cx, 1080, 1920, 6.42, {});
    // whip in
    tl.fromTo("#c-world", { y: -360, scaleY: 1.6, filter: "blur(22px)" }, { y: 0, scaleY: 1, filter: "blur(0px)", duration: 0.28, ease: "expo.out" }, 0);
    // the five cards pop in, each flashing bright as it lands
    for (let i = 1; i <= 5; i++) {
      tl.fromTo("#c-card" + i, { opacity: 0, scale: 0.7, borderColor: "rgba(255,255,255,1)" }, { opacity: 1, scale: 1, borderColor: "rgba(255,255,255,.38)", duration: 0.32, ease: "back.out(1.6)" }, 0.06 + (i - 1) * 0.05);
    }
    // camera flies into card 1 while the other cards fall away
    tl.fromTo("#c-row", { x: 0, scale: 1 }, { x: 372 * 2.3, scale: 2.3, duration: 0.36, ease: "power2.inOut" }, 0.5);
    tl.fromTo(["#c-card2", "#c-card3", "#c-card4", "#c-card5"], { filter: "blur(0px)" }, { filter: "blur(3px)", opacity: 0.45, duration: 0.3, ease: "power2.out" }, 0.55);
    // icon and number shift as the card opens up
    tl.fromTo("#c-icon", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.8)" }, 0.84);
    tl.fromTo("#c-num1", { x: 0 }, { x: -40, duration: 0.3, ease: "expo.out" }, 0.84);
    // title on the voice: "good" 7.00, "one thing" 7.32
    tl.fromTo("#c-kick", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.13, ease: "power2.out" }, 0.58);
    tl.fromTo("#c-title", { opacity: 0, scale: 1.3, filter: "blur(12px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.2, ease: "expo.out" }, 0.9);
    // smear out downward into the next world
    tl.to("#c-world", { y: 1500, scaleY: 1.5, filter: "blur(24px)", duration: 0.2, ease: "power3.in" }, 1.12);
    return tl;
  }},
{id:"sacrifice",label:"Dark map + crossed cards",cap:false,start:7.74,dur:2.21,z:20,css:"\n    \n    #ve-s-sacrifice {\n      position: absolute;\n      inset: 0;\n      overflow: hidden;\n    }\n    #s-world {\n      position: absolute;\n      inset: 0;\n    }\n    #s-bg {\n      position: absolute;\n      left: 0;\n      top: 0;\n      width: 1080px;\n      height: 1920px;\n    }\n    #s-kick {\n      position: absolute;\n      left: 0;\n      top: 300px;\n      width: 1080px;\n      text-align: center;\n      font: 600 44px/1 \"VE Inter\";\n      letter-spacing: 0.04em;\n      color: #fff;\n      text-shadow: 0 4px 18px rgba(0, 0, 0, 0.6);\n    }\n    #s-kick span,\n    #s-big span {\n      display: inline-block;\n      margin: 0 0.12em;\n    }\n    #s-big {\n      position: absolute;\n      left: 0;\n      top: 372px;\n      width: 1080px;\n      text-align: center;\n      font: 400 170px/1 \"Bebas Neue\";\n      color: #fff;\n      text-shadow: 0 0 34px rgba(255, 255, 255, 0.5), 0 0 8px rgba(255, 255, 255, 0.6);\n    }\n    #s-big #s-else {\n      color: #e3121b;\n      text-shadow: 0 0 30px rgba(227, 18, 27, 0.75);\n    }\n    .s-card {\n      position: absolute;\n      width: 420px;\n      height: 250px;\n    }\n    .s-glass {\n      position: absolute;\n      inset: 0;\n      border-radius: 14px;\n      border: 2px solid rgba(255, 255, 255, 0.32);\n      background: linear-gradient(180deg, rgba(255, 255, 255, 0.11), rgba(255, 255, 255, 0.04));\n    }\n    .s-txt {\n      position: absolute;\n      left: 0;\n      right: 0;\n      top: 62px;\n      text-align: center;\n      font: 500 38px/1.15 \"VE Inter\";\n      color: #fff;\n    }\n    .s-bar {\n      position: absolute;\n      left: -12px;\n      right: -12px;\n      bottom: -30px;\n      height: 62px;\n      border-radius: 6px;\n      background: #fff;\n      box-shadow: 0 0 34px rgba(255, 255, 255, 0.55);\n      text-align: center;\n      font: 400 52px/62px \"Bebas Neue\";\n      color: #0b0b0b;\n    }\n    .s-strike {\n      position: absolute;\n      left: -24px;\n      right: -24px;\n      top: 112px;\n      height: 12px;\n      background: #e3121b;\n      box-shadow: 0 0 24px rgba(227, 18, 27, 0.8);\n      transform-origin: 0 50%;\n      rotate: -14deg;\n    }\n  ",html:"<div id=\"ve-s-sacrifice\" class=\"ve-scene\"> <div id=\"s-world\" data-layout-allow-overflow> <canvas id=\"s-bg\" width=\"540\" height=\"960\"></canvas> <div id=\"s-kick\"><span id=\"s-k1\">BY</span><span id=\"s-k2\">SACRIFICING</span><span id=\"s-k3\">LITERALLY</span></div> <div id=\"s-big\"><span id=\"s-every\">EVERYTHING</span><span id=\"s-else\">ELSE</span></div> <div id=\"s-c1\" class=\"s-card\" style=\"left: 80px; top: 640px\" data-layout-allow-overlap><div class=\"s-glass\"></div><div class=\"s-txt\">Nights out</div><div class=\"s-bar\">FRIENDS</div><div id=\"s-x1\" class=\"s-strike\"></div></div> <div id=\"s-c2\" class=\"s-card\" style=\"left: 580px; top: 640px\" data-layout-allow-overlap><div class=\"s-glass\"></div><div class=\"s-txt\">8 hours a night</div><div class=\"s-bar\">SLEEP</div><div id=\"s-x2\" class=\"s-strike\"></div></div> <div id=\"s-c3\" class=\"s-card\" style=\"left: 80px; top: 946px\" data-layout-allow-overlap><div class=\"s-glass\"></div><div class=\"s-txt\">Weekends off</div><div class=\"s-bar\">HOBBIES</div><div id=\"s-x3\" class=\"s-strike\"></div></div> <div id=\"s-c4\" class=\"s-card\" style=\"left: 580px; top: 946px\" data-layout-allow-overlap><div class=\"s-glass\"></div><div class=\"s-txt\">Sunday dinners</div><div class=\"s-bar\">FAMILY</div><div id=\"s-x4\" class=\"s-strike\"></div></div> </div> </div>",fn:function(Q){
    const tl = gsap.timeline();
    const cx = VEC(Q("#s-bg")), cam = { t: 0, z: 1.12 };
    const draw = () => VEBG.map(cx, 1080, 1920, cam.t + 7.74, { zoom: cam.z });
    tl.fromTo(cam, { t: 0, z: 1.12 }, { t: 2.21, z: 1, duration: 2.21, ease: "none", onUpdate: draw }, 0);
    draw();
    // whip in
    tl.fromTo("#s-world", { y: -360, scaleY: 1.6, filter: "blur(22px)" }, { y: 0, scaleY: 1, filter: "blur(0px)", duration: 0.28, ease: "expo.out" }, 0);
    // "by sacrificing"
    tl.fromTo("#s-k1", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.13 }, 0.04);
    tl.fromTo("#s-k2", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.13 }, 0.26);
    // the four life cards drop in
    ["#s-c1", "#s-c2", "#s-c3", "#s-c4"].forEach((s, i) =>
      tl.fromTo(s, { opacity: 0, y: -40, scale: 1.08 }, { opacity: 1, y: 0, scale: 1, duration: 0.32, ease: "expo.out" }, 0.14 + i * 0.08));
    // each one is crossed out in red on "literally everything"
    [0.76, 0.96, 1.2, 1.4].forEach((at, i) => {
      tl.fromTo("#s-x" + (i + 1), { scaleX: 0 }, { scaleX: 1, duration: 0.14, ease: "power3.out" }, at);
      tl.fromTo("#s-c" + (i + 1) + " .s-glass, #s-c" + (i + 1) + " .s-txt, #s-c" + (i + 1) + " .s-bar", { opacity: 1 }, { opacity: 0.4, duration: 0.2, ease: "power2.out" }, at + 0.06);
    });
    // "LITERALLY EVERYTHING" then "ELSE" punch in
    tl.fromTo("#s-k3", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.13 }, 0.76);
    tl.fromTo("#s-every", { opacity: 0, x: 143, scale: 1.3, filter: "blur(12px)" }, { opacity: 1, x: 143, scale: 1, filter: "blur(0px)", duration: 0.2, ease: "expo.out" }, 1.2);
    tl.fromTo("#s-every", { x: 143 }, { x: 0, duration: 0.22, ease: "expo.out", immediateRender: false }, 1.72);
    tl.fromTo("#s-else", { opacity: 0, scale: 1.5, filter: "blur(12px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.2, ease: "expo.out" }, 1.72);
    // smear out onto the talking head
    tl.to("#s-world", { y: 1500, scaleY: 1.5, filter: "blur(24px)", duration: 0.24, ease: "power3.in" }, 1.97);
    return tl;
  }},
{id:"outro",label:"Outro headline",cap:false,start:12,dur:3.3,z:20,css:"\n    \n    #ve-s-outro {\n      position: absolute;\n      inset: 0;\n      overflow: hidden;\n    }\n    #o-world {\n      position: absolute;\n      inset: 0;\n    }\n    #o-bg {\n      position: absolute;\n      left: 0;\n      top: 0;\n      width: 1080px;\n      height: 1920px;\n    }\n    .o-line {\n      position: absolute;\n      left: 0;\n      width: 1080px;\n      text-align: center;\n      color: #fff;\n    }\n    .o-small {\n      font: 600 46px/1 \"VE Inter\";\n      letter-spacing: 0.04em;\n      text-shadow: 0 4px 18px rgba(0, 0, 0, 0.5);\n    }\n    .o-small span {\n      display: inline-block;\n      margin: 0 0.14em;\n    }\n    .o-big {\n      font: 400 290px/1 \"Bebas Neue\";\n    }\n    .gl {\n      position: relative;\n      display: inline-block;\n    }\n    .gl-red {\n      color: #e3121b;\n      display: inline-block;\n    }\n    .gl-band {\n      position: absolute;\n      left: 0;\n      top: 0;\n      color: #fff;\n      white-space: nowrap;\n    }\n    .gl.is-settled .gl-band,\n    #o-pay {\n      text-shadow: 0 0 34px rgba(255, 255, 255, 0.6), 0 0 8px rgba(255, 255, 255, 0.7);\n    }\n    #o-pay {\n      display: inline-block;\n    }\n  ",html:"<div id=\"ve-s-outro\" class=\"ve-scene\"> <div id=\"o-world\" data-layout-allow-overflow> <canvas id=\"o-bg\" width=\"540\" height=\"960\"></canvas> <div class=\"o-line o-small\" style=\"top: 440px\"><span id=\"o-w1\">MOST</span><span id=\"o-w2\">PEOPLE</span></div> <div class=\"o-line o-big\" style=\"top: 500px\"><span id=\"o-would\" class=\"gl\" data-word=\"WOULDN\u2019T\">WOULDN\u2019T</span></div> <div class=\"o-line o-big\" style=\"top: 770px\"><span id=\"o-pay\">PAY IT</span></div> </div> </div>",fn:function(Q){
    const tl = gsap.timeline();
    const cx = VEC(Q("#o-bg")), would = Q("#o-would"), clock = { t: 0 };
    VEBG.buildGlitch(would, 6);
    function draw(t) { VEBG.stage(cx, 1080, 1920, t + 12, {}); VEBG.glitch(would, t - 0.72, 0.5, 18); }
    tl.to(clock, { t: 3.3, duration: 3.3, ease: "none", onUpdate: () => draw(clock.t) }, 0);
    draw(0);
    tl.fromTo("#o-world", { y: -360, scaleY: 1.6, filter: "blur(22px)" }, { y: 0, scaleY: 1, filter: "blur(0px)", duration: 0.3, ease: "expo.out" }, 0);
    tl.fromTo("#o-w1", { opacity: 0, filter: "blur(6px)", scale: 0.9 }, { opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.13 }, 0.38);
    tl.fromTo("#o-w2", { opacity: 0, filter: "blur(6px)", scale: 0.9 }, { opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.13 }, 0.54);
    tl.fromTo("#o-pay", { opacity: 0, scale: 1.4, filter: "blur(12px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.22, ease: "expo.out" }, 1.02);
    return tl;
  }},
{id:"captions",label:"Captions",cap:true,start:0,dur:12,z:15,css:"\n    #ve-s-captions {\n      position: absolute;\n      inset: 0;\n    }\n    .cap {\n      position: absolute;\n      left: 0;\n      top: 1080px;\n      width: 1080px;\n      text-align: center;\n      font: 600 66px/1.1 \"VE Inter\";\n      letter-spacing: -0.015em;\n      color: #fff;\n      overflow: visible;\n    }\n    .cap span {\n      display: inline-block;\n      margin: 0 0.12em;\n      text-shadow: 0 4px 18px rgba(0, 0, 0, 0.55), 0 1px 3px rgba(0, 0, 0, 0.4);\n    }\n  ",html:"<div id=\"ve-s-captions\" class=\"ve-scene\"> <div id=\"cg1\" class=\"cap clip\" data-start=\"0.86\" data-duration=\"0.44\"><span id=\"cw1-0\">says</span></div> <div id=\"cg2\" class=\"cap clip\" data-start=\"3.96\" data-duration=\"0.48\"><span id=\"cw2-0\">your</span><span id=\"cw2-1\">heroes</span></div> <div id=\"cg3\" class=\"cap clip\" data-start=\"4.44\" data-duration=\"0.26\"><span id=\"cw3-0\">aren\u2019t</span></div> <div id=\"cg4\" class=\"cap clip\" data-start=\"5.04\" data-duration=\"0.22\"><span id=\"cw4-0\">they\u2019re</span><span id=\"cw4-1\">just</span></div> <div id=\"cg5\" class=\"cap clip\" data-start=\"5.26\" data-duration=\"0.38\"><span id=\"cw5-0\">regular</span></div> <div id=\"cg6\" class=\"cap clip\" data-start=\"5.64\" data-duration=\"0.36\"><span id=\"cw6-0\">people</span></div> <div id=\"cg7\" class=\"cap clip\" data-start=\"6.0\" data-duration=\"0.36\"><span id=\"cw7-0\">who</span></div> <div id=\"cg8\" class=\"cap clip\" data-start=\"10.04\" data-duration=\"0.7\"><span id=\"cw8-0\">That\u2019s</span><span id=\"cw8-1\">the</span></div> <div id=\"cg9\" class=\"cap clip\" data-start=\"11.0\" data-duration=\"0.3\"><span id=\"cw9-0\">that</span><span id=\"cw9-1\">you</span></div> <div id=\"cg10\" class=\"cap clip\" data-start=\"11.3\" data-duration=\"0.34\"><span id=\"cw10-0\">pay</span><span id=\"cw10-1\">for</span></div> </div>",fn:function(Q){
    const tl = gsap.timeline();
    // each word arrives on its own spoken start: blur 6 px to sharp and 90% to full size in 0.13 s
    const word = (sel, at) => tl.fromTo(sel, { opacity: 0, filter: "blur(6px)", scale: 0.9 }, { opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.13, ease: "power2.out" }, at);
    word("#cw1-0", 0.86);
    word("#cw2-0", 3.96);
    word("#cw2-1", 4.12);
    word("#cw3-0", 4.44);
    word("#cw4-0", 5.04);
    word("#cw4-1", 5.16);
    word("#cw5-0", 5.26);
    word("#cw6-0", 5.64);
    word("#cw7-0", 6.0);
    word("#cw8-0", 10.04);
    word("#cw8-1", 10.44);
    word("#cw9-0", 11.0);
    word("#cw9-1", 11.22);
    word("#cw10-0", 11.3);
    word("#cw10-1", 11.48);
    return tl;
  }}];
  var SFX = [{"src": "whoosh-short.mp3", "at": 0.0, "vol": 0.5, "dur": 0.57, "fade": 0.0}, {"src": "whoosh.mp3", "at": 1.22, "vol": 0.55, "dur": 0.57, "fade": 0.0}, {"src": "glitch-1.mp3", "at": 2.62, "vol": 0.5, "dur": 0.8, "fade": 0.25}, {"src": "impact-bass-2.mp3", "at": 3.38, "vol": 0.6, "dur": 1.2, "fade": 0.4}, {"src": "whoosh-short.mp3", "at": 3.6, "vol": 0.5, "dur": 0.57, "fade": 0.0}, {"src": "impact-bass-1.mp3", "at": 4.7, "vol": 0.65, "dur": 1.2, "fade": 0.4}, {"src": "glitch-3.mp3", "at": 5.26, "vol": 0.35, "dur": 0.8, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 6.36, "vol": 0.5, "dur": 0.57, "fade": 0.0}, {"src": "pop.mp3", "at": 6.5, "vol": 0.35, "dur": 0.72, "fade": 0.0}, {"src": "whoosh-cinematic.mp3", "at": 7.66, "vol": 0.45, "dur": 1.4, "fade": 0.4}, {"src": "glitch-2.mp3", "at": 8.5, "vol": 0.35, "dur": 0.8, "fade": 0.25}, {"src": "impact-bass-2.mp3", "at": 9.46, "vol": 0.5, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 10.74, "vol": 0.6, "dur": 1.2, "fade": 0.4}, {"src": "glitch-1.mp3", "at": 11.64, "vol": 0.4, "dur": 0.8, "fade": 0.25}, {"src": "whoosh.mp3", "at": 11.92, "vol": 0.5, "dur": 0.57, "fade": 0.0}, {"src": "glitch-2.mp3", "at": 12.72, "vol": 0.45, "dur": 0.8, "fade": 0.25}, {"src": "impact-bass-2.mp3", "at": 13.02, "vol": 0.6, "dur": 2.2, "fade": 0.6}];
  var CUTS = [[3.86, 5.26], [9.95, 12.0]];
  
  var FONT_CSS = '@font-face{font-family:"Bebas Neue";src:url(' + BASE + 'BebasNeue.woff2) format("woff2");font-weight:400;font-display:block}'
    + '@font-face{font-family:"VE Inter";src:url(' + BASE + 'Inter-400.woff2) format("woff2");font-weight:300 450;font-display:block}'
    + '@font-face{font-family:"VE Inter";src:url(' + BASE + 'Inter-700.woff2) format("woff2");font-weight:451 900;font-display:block}';
  var PLAYER_CSS = "\n.ve-host.is--off{display:none!important}\n.ve-host.is--cap [data-start]{transform:translateY(var(--ve-cap-y,0px)) scale(var(--ve-cap-s,1));transform-origin:50% 50%}\n.ve-stage.is--raw .ve-wrap{filter:none!important}\n.ve-tune{margin-top:1.4rem;color:#fff}\n.ve-tune__toggle{display:inline-flex;align-items:center;gap:.6em;font:inherit;font-size:15px;cursor:pointer;color:#fff;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:.75em 1.3em;transition:background .2s,border-color .2s}\n.ve-tune__toggle:hover,.ve-tune__toggle[aria-expanded=\"true\"]{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.55)}\n.ve-tune__body{margin-top:1rem;border:1px solid rgba(255,255,255,.16);border-radius:20px;padding:1.4rem;background:rgba(255,255,255,.03)}\n.ve-tune__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:1.2rem 1.6rem}\n.ve-tune__grp{border:0;margin:0;padding:0;min-width:0;display:grid;gap:.85rem;align-content:start}\n.ve-tune__grp legend{font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.55;margin-bottom:.6rem;padding:0}\n.ve-tune__row{display:grid;gap:.4rem;font-size:14px}\n.ve-tune__lab{display:flex;justify-content:space-between;gap:1em;opacity:.9}\n.ve-tune__lab output{font-variant-numeric:tabular-nums;opacity:.65}\n.ve-tune__row input[type=range]{width:100%;accent-color:var(--ve-red,#e3121b)}\n.ve-tune__check{display:flex;align-items:center;gap:.6em;font-size:14px;cursor:pointer}\n.ve-tune__check input{width:17px;height:17px;accent-color:var(--ve-red,#e3121b)}\n.ve-tune__sw{display:flex;gap:.45rem;margin-top:-.2rem}\n.ve-tune__sw button{width:26px;height:26px;border-radius:50%;border:2px solid rgba(255,255,255,.35);cursor:pointer;padding:0}\n.ve-tune__sw button:hover{border-color:#fff}\n.ve-tune__foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.8rem;margin-top:1.4rem;padding-top:1.1rem;border-top:1px solid rgba(255,255,255,.12)}\n.ve-tune__note{font-size:13px;opacity:.55}\n.ve-tune__reset{font:inherit;font-size:14px;cursor:pointer;color:#fff;background:transparent;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:.6em 1.1em}\n.ve-tune__reset:hover{background:rgba(255,255,255,.1)}\n\n.ve-player{--ve-red:#e3121b;width:100%;max-width:420px;margin:0 auto;color:#fff}\n.ve-screen{position:relative;width:100%;aspect-ratio:9/16;border-radius:28px;overflow:hidden;background:#000;cursor:pointer;\n  box-shadow:0 0 0 1px rgba(255,255,255,.14),0 50px 120px -40px rgba(227,18,27,.55);isolation:isolate}\n.ve-stage{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0;overflow:hidden;background:#000}\n.ve-wrap{position:absolute;inset:0;transform-origin:50% 32%}\n.ve-wrap video{position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover}\n.ve-vig{position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 40%,transparent 55%,rgba(0,0,0,.55) 100%);pointer-events:none}\n.ve-scan,#ve-cut-wrap{visibility:hidden}\n.ve-scan{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.34) 0 3px,transparent 3px 9px)}\n.ve-host{position:absolute;inset:0;pointer-events:none}\n.ve-scene{position:absolute;inset:0}\n.ve-stage.is--raw .ve-fx{visibility:hidden!important}\n.ve-stage.is--raw #ve-aroll{filter:none!important}\n.ve-stage.is--raw .ve-wrap{transform:none!important}\n.ve-stage.is--raw .ve-vig{display:none}\n.ve-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;mix-blend-mode:overlay}\n.ve-big{position:absolute;left:50%;top:50%;width:92px;height:92px;margin:-46px 0 0 -46px;border-radius:50%;border:0;cursor:pointer;\n  background:var(--ve-red);color:#fff;display:grid;place-items:center;box-shadow:0 0 40px rgba(227,18,27,.7)}\n.ve-big svg{margin-left:4px}\n[data-reel].is--loading .ve-big{opacity:.55}\n[data-reel].is--loading .ve-big__ring{border-color:#fff;border-right-color:transparent;animation:veSpin .8s linear infinite}\n@keyframes veSpin{to{transform:rotate(360deg)}}\n.ve-big__ring{position:absolute;inset:-10px;border-radius:50%;border:2px solid rgba(255,255,255,.55);animation:vePulse 1.8s ease-out infinite}\n@keyframes vePulse{from{transform:scale(.9);opacity:1}to{transform:scale(1.35);opacity:0}}\n.ve-badge{position:absolute;left:14px;top:14px;display:flex;align-items:center;gap:.45em;padding:.45em .8em;border-radius:999px;\n  background:rgba(0,0,0,.62);font-size:12px;letter-spacing:.02em;pointer-events:none}\n.ve-badge__dot{width:7px;height:7px;border-radius:50%;background:var(--ve-red);box-shadow:0 0 10px var(--ve-red)}\n.ve-bar{display:flex;flex-wrap:wrap;align-items:center;gap:.7rem;margin-top:1rem;font-size:14px}\n.ve-pp{flex:none;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;display:grid;place-items:center;cursor:pointer}\n.ve-pp .ve-i-pause{display:none}[data-reel].is--playing .ve-pp .ve-i-pause{display:inline}[data-reel].is--playing .ve-pp .ve-i-play{display:none}\n.ve-time{flex:none;font-variant-numeric:tabular-nums;opacity:.8;min-width:5.6em}\n.ve-scrub{flex:1 1 120px;min-width:0;accent-color:var(--ve-red);height:4px}\n.ve-seg{flex:none;display:flex;border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:3px}\n.ve-seg button{font:inherit;font-size:13px;border:0;background:transparent;color:#fff;opacity:.7;padding:.45em .9em;border-radius:999px;cursor:pointer}\n.ve-seg button.is--on{background:#fff;color:#000;opacity:1}\n";

  // ---- the settings a viewer can tweak (defaults = the edit as designed)
  var DEFAULTS = { hue: 0, bright: 100, contrast: 100, sat: 100, warm: 0, caps: true, capS: 100, capY: 0, push: 100, shake: 100, offset: 0, voice: 100, fx: 100, off: {} };
  var CONTROLS = [
    ['Look', [
      ['hue', 'Graphics colour', 0, 359, 1, '°', 'swatch'],
      ['bright', 'Brightness', 60, 140, 1, '%'], ['contrast', 'Contrast', 60, 150, 1, '%'],
      ['sat', 'Saturation', 0, 200, 1, '%'], ['warm', 'Warmth', 0, 100, 1, '%']]],
    ['Captions', [
      ['caps', 'Show captions', 0, 0, 0, '', 'check'],
      ['capS', 'Caption size', 60, 160, 1, '%'], ['capY', 'Move captions', -500, 500, 5, 'px', 'signed']]],
    ['Motion & timing', [
      ['push', (ID === 'ism' || ID === 'min' || ID === 'kal' || ID === 'gls' || ID === 'prc') ? 'Push-in strength' : 'Punch-in strength', 0, 250, 1, '%']]
      .concat(ID === 'red' ? [['shake', 'Camera shake', 0, 250, 1, '%']] : [])
      .concat([['offset', 'Graphics timing', -0.4, 0.4, 0.02, 's', 'signed']])],
    ['Sound', [['voice', 'Voice volume', 0, 100, 1, '%'], ['fx', 'Sound effects', 0, 200, 1, '%']]]
  ];
  var REBUILD = { push: 1, shake: 1, off: 1 };

  function fmt(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
  var isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
  function loadS() {
    var S = JSON.parse(JSON.stringify(DEFAULTS));
    try { var j = JSON.parse(localStorage.getItem('ve-tune-' + ID) || 'null'); if (j) for (var k in j) if (k in DEFAULTS) S[k] = j[k]; } catch (e) {}
    return S;
  }
  function saveS(S) { try { localStorage.setItem('ve-tune-' + ID, JSON.stringify(S)); } catch (e) {} }

  function build(root) {
    root.setAttribute('data-reel-init', '1');
    var G = window.gsap;
    if (!G) return;
    if (!document.getElementById('ve-reel-css-' + ID)) {
      var st = document.createElement('style'); st.id = 've-reel-css-' + ID;
      st.textContent = FONT_CSS + PLAYER_CSS + SCENES.map(function (s) { return s.css; }).join('\n');
      document.head.appendChild(st);
    }
    var S = loadS();
    var slot = root.querySelector('[data-reel-player]') || root;
    slot.innerHTML =
      '<div class="ve-player">'
      + '<div class="ve-screen"><div class="ve-stage">'
      + '<div id="ve-aroll-wrap" class="ve-wrap" style="z-index:1"><video id="ve-aroll" playsinline preload="auto"></video><div class="ve-vig"></div></div>'
      + '<div id="ve-scan" class="ve-scan ve-fx" style="z-index:2"></div>'
      + '<div id="ve-cut-wrap" class="ve-wrap ve-fx" style="z-index:6"><video id="ve-cut" muted playsinline preload="auto"></video></div>'
      + SCENES.map(function (s) { return '<div class="ve-host ve-fx' + (s.cap ? ' is--cap' : '') + '" id="ve-h-' + s.id + '" style="z-index:' + s.z + '"></div>'; }).join('')
      + '</div>'
      + '<div class="ve-flash"></div>'
      + '<button type="button" class="ve-big" aria-label="Play the edit"><span class="ve-big__ring"></span><svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg></button>'
      + '<div class="ve-badge"><span class="ve-badge__dot"></span><span class="ve-badge__t">' + BADGE + '</span></div>'
      + '</div>'
      + '<div class="ve-bar">'
      + '<button type="button" class="ve-pp" aria-label="Play"><svg viewBox="0 0 24 24" width="18" height="18"><path class="ve-i-play" d="M8 5.5v13l10.5-6.5z" fill="currentColor"/><g class="ve-i-pause" fill="currentColor"><rect x="6.5" y="5.5" width="4" height="13" rx="1"/><rect x="13.5" y="5.5" width="4" height="13" rx="1"/></g></svg></button>'
      + '<span class="ve-time">0:00 / ' + fmt(DUR) + '</span>'
      + '<input class="ve-scrub" type="range" min="0" max="' + DUR + '" step="0.01" value="0" aria-label="Seek">'
      + '<div class="ve-seg" role="group" aria-label="Show"><button type="button" class="is--on" data-mode="edit">Edited</button><button type="button" data-mode="raw">Raw</button></div>'
      + '</div></div>';

    var screen = slot.querySelector('.ve-screen'), stage = slot.querySelector('.ve-stage');
    var aroll = slot.querySelector('#ve-aroll'), cut = slot.querySelector('#ve-cut');
    var big = slot.querySelector('.ve-big'), pp = slot.querySelector('.ve-pp'), timeEl = slot.querySelector('.ve-time');
    var scrub = slot.querySelector('.ve-scrub'), segBtns = slot.querySelectorAll('.ve-seg button'), flash = slot.querySelector('.ve-flash');
    var chaps = Array.prototype.slice.call(root.querySelectorAll('[data-ve-at]'));
    var wraps = slot.querySelectorAll('.ve-wrap');
    var useCut = !isSafari && CUTS.length > 0;
    if (!useCut) cut.parentNode.style.display = 'none';

    // load both clips into memory so seeking is instant on any host (falls back to the plain URL)
    function loadInto(v, file) {
      if (STREAM && file === SRC) { v.preload = 'auto'; v.src = BASE + file; return new Promise(function (ok) { if (v.readyState >= 2) ok(); else { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); } }); }
      return fetch(BASE + file).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
        .then(function (b) { v.src = URL.createObjectURL(b); })
        .catch(function () { v.src = BASE + file; })
        .then(function () { return new Promise(function (ok) { if (v.readyState >= 2) ok(); else { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); } }); });
    }
    root.classList.add('is--loading');
    var ready = Promise.all([loadInto(aroll, SRC), useCut ? loadInto(cut, 'cutout.webm') : null]).then(function () { root.classList.remove('is--loading'); seek(T); });

    // fit the stage into the screen
    function fit() { stage.style.transform = 'scale(' + (screen.clientWidth / SW) + ')'; }
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(screen); else window.addEventListener('resize', fit);

    // ---- the master timeline: every scene is its own GSAP timeline, nested at its start time.
    // Rebuilt from fresh markup whenever a setting that shapes the motion changes.
    var master = null;
    function makeMaster() {
      if (master) master.kill();
      G.set([].slice.call(wraps).concat([aroll, cut, slot.querySelector('#ve-scan')]).filter(Boolean), { clearProps: 'transform,filter,opacity,visibility' });
      master = G.timeline({ paused: true });
      var span = function (el, s, d) {
        if (s > 0) master.set(el, { autoAlpha: 0 }, 0);
        master.set(el, { autoAlpha: 1 }, s);
        master.set(el, { autoAlpha: 0 }, s + d);
      };
      SCENES.forEach(function (s) {
        var host = slot.querySelector('#ve-h-' + s.id);
        G.killTweensOf(host);
        host.innerHTML = s.html;
        host.classList.toggle('is--off', !!(S.off[s.group || s.id] || (s.cap && !S.caps)));
        if (host.classList.contains('is--off')) return;
        var Q = function (sel) { return host.querySelector(sel); };
        var tl = s.fn(Q, host);
        host.querySelectorAll('[data-start]').forEach(function (el) {
          var a = parseFloat(el.getAttribute('data-start')), d = parseFloat(el.getAttribute('data-duration'));
          if (a > 0) tl.set(el, { autoAlpha: 0 }, 0);
          tl.set(el, { autoAlpha: 1 }, a);
          tl.set(el, { autoAlpha: 0 }, a + d);
        });
        span(host, s.start, s.dur);
        master.add(tl, s.start);
      });
      // footage moves for this edit: grade, layout changes, punch-ins
      (function (master, span, aroll, cut, slot, G, S) {
    var WARM = 'contrast(1.14) saturate(0.88) sepia(0.14) brightness(0.95)';
    var MONO = 'grayscale(1) contrast(1.14) brightness(0.92)';
    var P = S.push / 100, K = S.shake / 100;
    master.set([aroll, cut], { filter: WARM }, 0);
    if (!S.off.regular) {
      master.set(aroll, { filter: MONO }, 5.26);
      master.set(aroll, { filter: WARM }, 6.42);
      span('#ve-scan', 5.26, 1.16);
    }
    if (!S.off.behind) {
      span('#ve-cut-wrap', 3.86, 1.4);
      master.set('#ve-cut-wrap', { autoAlpha: 1 }, 9.95);
      master.set('#ve-cut-wrap', { autoAlpha: 0 }, 12.0);
    }
    var W1 = ['#ve-aroll-wrap', '#ve-cut-wrap'];
    var shake = function (xs, at) { master.to(W1, { keyframes: xs.map(function (x, i) { return { x: x * K, duration: [0.04, 0.05, 0.05, 0.06, 0.08][i] }; }), ease: 'none' }, at); };
    master.set(W1, { scale: 1, x: 0 }, 0);
    master.set(W1, { scale: 1 + 0.12 * P }, 3.96);
    shake([-14, 12, -8, 5, 0], 4.7);
    master.set(W1, { scale: 1, x: 0 }, 5.26);
    master.set(W1, { scale: 1 + 0.1 * P }, 10.74);
    shake([-12, 10, -6, 0], 10.74);
    master.set(W1, { scale: 1 + 0.18 * P }, 11.64);
    master.set(W1, { scale: 1 }, 12.0);
      })(master, span, aroll, cut, slot, G, S);
      master.time(0.001); master.time(0);
    }

    // ---- the parts of the look that don't need a rebuild
    function applyLook() {
      var hue = S.hue ? 'hue-rotate(' + S.hue + 'deg)' : '';
      slot.querySelectorAll('.ve-host').forEach(function (h) { h.style.filter = hue; });
      var g = [];
      if (S.bright !== 100) g.push('brightness(' + S.bright / 100 + ')');
      if (S.contrast !== 100) g.push('contrast(' + S.contrast / 100 + ')');
      if (S.sat !== 100) g.push('saturate(' + S.sat / 100 + ')');
      if (S.warm) g.push('sepia(' + (S.warm / 200).toFixed(3) + ')');
      wraps.forEach(function (w) { w.style.filter = g.join(' '); });
      stage.style.setProperty('--ve-cap-s', S.capS / 100);
      stage.style.setProperty('--ve-cap-y', S.capY + 'px');
      aroll.volume = Math.max(0, Math.min(1, S.voice / 100));
    }

    // ---- sound: Web Audio buffers fired as the playhead crosses each hit
    var ctx = null, bufs = {}, rawMode = false;
    function audioInit() {
      if (ctx) return;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC();
      SFX.forEach(function (s) {
        if (bufs[s.src]) return; bufs[s.src] = 'loading';
        fetch(BASE + 'sfx/' + s.src).then(function (r) { return r.arrayBuffer(); })
          .then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); })
          .then(function (buf) { bufs[s.src] = buf; }).catch(function () { bufs[s.src] = null; });
      });
    }
    function hit(s) {
      var buf = bufs[s.src]; if (!ctx || !buf || buf === 'loading' || !S.fx) return;
      var src = ctx.createBufferSource(), g = ctx.createGain(), t0 = ctx.currentTime, vol = s.vol * S.fx / 100;
      src.buffer = buf; g.gain.value = vol; src.connect(g); g.connect(ctx.destination);
      var d = s.dur || buf.duration;
      if (s.fade) { g.gain.setValueAtTime(vol, t0 + Math.max(0, d - s.fade)); g.gain.linearRampToValueAtTime(0.0001, t0 + d); }
      src.start(t0, 0, d);
    }

    // ---- playback clock: the video leads while it runs, then a wall clock carries the outro
    var T = 0, prevT = 0, playing = false, wall = 0;
    function vidDur() { return aroll.duration || Math.min(DUR, 13.53); }
    function render() {
      master.time(Math.max(0, Math.min(T - S.offset, DUR - 0.001)));
      scrub.value = T; timeEl.textContent = fmt(T) + ' / ' + fmt(DUR);
      var on = -1; chaps.forEach(function (c, i) { if (T >= parseFloat(c.getAttribute('data-ve-at')) - 0.01) on = i; });
      chaps.forEach(function (c, i) { c.classList.toggle('is--on', i === on); });
    }
    function syncCut() {
      if (!useCut) return;
      var inWin = CUTS.some(function (w) { return T >= w[0] - 0.3 && T < w[1]; });
      if (inWin && !rawMode) {
        if (Math.abs(cut.currentTime - T) > 0.12) cut.currentTime = T;
        if (playing && cut.paused) cut.play().catch(function () {});
        if (!playing && !cut.paused) cut.pause();
      } else if (!cut.paused) cut.pause();
    }
    function setPlaying(v) {
      playing = v; root.classList.toggle('is--playing', v);
      pp.setAttribute('aria-label', v ? 'Pause' : 'Play');
    }
    function play() {
      if (root.classList.contains('is--loading')) { ready.then(play); return; }
      audioInit(); if (ctx && ctx.state === 'suspended') ctx.resume();
      if (T >= DUR - 0.02) seek(0);
      setPlaying(true); wall = performance.now();
      if (T < vidDur() - 0.05) { aroll.currentTime = T; aroll.play().catch(function () {}); }
      hideBig();
    }
    function hideBig() { if (big.style.display !== 'none' && !big.__hiding) { big.__hiding = 1; G.to(big, { autoAlpha: 0, scale: 1.4, duration: 0.35, ease: 'power2.in', onComplete: function () { big.style.display = 'none'; big.__hiding = 0; } }); } }
    function pause() { setPlaying(false); aroll.pause(); cut.pause(); }
    function seek(t) {
      T = prevT = Math.max(0, Math.min(DUR, t));
      if (T < vidDur() - 0.02) aroll.currentTime = T;
      if (useCut) cut.currentTime = T;
      wall = performance.now();
      if (playing && T < vidDur() - 0.05 && aroll.paused) aroll.play().catch(function () {});
      render(); syncCut();
    }
    function loop() {
      if (!document.body.contains(root)) { aroll.pause(); cut.pause(); return; }
      if (playing) {
        var nowMs = performance.now();
        if (!aroll.paused && !aroll.ended && aroll.currentTime > 0) T = aroll.currentTime;
        else if (T >= vidDur() - 0.06 || aroll.ended) T += (nowMs - wall) / 1000;
        wall = nowMs;
        if (!rawMode) SFX.forEach(function (s) { var at = s.at + S.offset; if (prevT < at && at <= T && T - at < 0.3) hit(s); });
        if (T >= DUR) { T = DUR; pause(); big.style.display = ''; G.killTweensOf(big); big.__hiding = 0; G.fromTo(big, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }); }
        prevT = T; render(); syncCut();
      }
      requestAnimationFrame(loop);
    }

    makeMaster(); applyLook();
    requestAnimationFrame(loop);
    // hooks for frame-accurate offline rendering
    root.__ve = { seek: function (t) { seek(t); }, pause: function () { pause(); }, video: aroll, ready: function () { return ready; }, sfx: SFX, dur: DUR };

    big.addEventListener('click', play);
    pp.addEventListener('click', function () { playing ? pause() : play(); });
    screen.addEventListener('click', function (e) { if (e.target.closest('.ve-big')) return; playing ? pause() : play(); });
    scrub.addEventListener('input', function () { hideBig(); seek(parseFloat(scrub.value)); });
    aroll.addEventListener('ended', function () { wall = performance.now(); });
    chaps.forEach(function (c) {
      c.addEventListener('click', function (e) {
        e.preventDefault();
        seek(parseFloat(c.getAttribute('data-ve-at')));
        if (!playing) play();
        var r = screen.getBoundingClientRect();
        if (r.bottom < 80 || r.top > window.innerHeight - 80) screen.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
    // edited vs raw: the effects layer wipes away with a flash
    segBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var raw = b.getAttribute('data-mode') === 'raw'; if (raw === rawMode) return;
        rawMode = raw;
        segBtns.forEach(function (x) { x.classList.toggle('is--on', x === b); });
        G.fromTo(flash, { opacity: 0.85 }, { opacity: 0, duration: 0.5, ease: 'power2.out' });
        stage.classList.toggle('is--raw', raw);
        syncCut();
      });
    });

    // ---- the Customise panel
    var tuneSlot = root.querySelector('[data-reel-tune]');
    var tune = document.createElement('div'); tune.className = 've-tune'; tune.style.setProperty('--ve-red', ID === 'ism' ? '#5b7cff' : ACCENT);
    function shown(v, c) { return c[6] === 'check' ? '' : ((c[6] === 'signed' && v > 0 ? '+' : '') + (c[4] < 1 ? (+v).toFixed(2) : v) + c[5]); }
    var html = '<button type="button" class="ve-tune__toggle" aria-expanded="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg><span>Customise the edit</span></button>'
      + '<div class="ve-tune__body" hidden><div class="ve-tune__grid">';
    CONTROLS.forEach(function (grp) {
      html += '<fieldset class="ve-tune__grp"><legend>' + grp[0] + '</legend>';
      grp[1].forEach(function (c) {
        var k = c[0];
        if (c[6] === 'check') { html += '<label class="ve-tune__check"><input type="checkbox" data-k="' + k + '"' + (S[k] ? ' checked' : '') + '><span>' + c[1] + '</span></label>'; return; }
        html += '<label class="ve-tune__row"><span class="ve-tune__lab">' + c[1] + '<output data-o="' + k + '">' + shown(S[k], c) + '</output></span>'
          + '<input type="range" data-k="' + k + '" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + S[k] + '"></label>';
        if (c[6] === 'swatch') html += '<div class="ve-tune__sw">' + [0, 40, 120, 170, 220, 300].map(function (h) { return '<button type="button" data-hue="' + h + '" aria-label="Colour ' + h + '" style="background:' + ACCENT + ';filter:hue-rotate(' + h + 'deg)"></button>'; }).join('') + '</div>';
      });
      html += '</fieldset>';
    });
    html += '<fieldset class="ve-tune__grp is--shots"><legend>Shots</legend>'
      + (function () { var seen = {}; return SCENES.filter(function (s) { var g = s.group || s.id; if (s.cap || seen[g]) return false; seen[g] = 1; return true; }); })().map(function (s) { var g = s.group || s.id; return '<label class="ve-tune__check"><input type="checkbox" data-shot="' + g + '"' + (S.off[g] ? '' : ' checked') + '><span>' + (s.label || g) + '</span></label>'; }).join('')
      + '</fieldset></div><div class="ve-tune__foot"><span class="ve-tune__note">Changes apply instantly and are remembered on this device.</span><button type="button" class="ve-tune__reset">Reset to the original edit</button></div></div>';
    tune.innerHTML = html;
    (tuneSlot || slot.querySelector('.ve-player')).appendChild(tune);
    var body = tune.querySelector('.ve-tune__body'), tog = tune.querySelector('.ve-tune__toggle');
    tog.addEventListener('click', function () {
      var open = body.hidden; body.hidden = !open; tog.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) G.fromTo(body, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' });
    });
    var rebuildT = 0;
    function changed(k) {
      saveS(S);
      if (REBUILD[k] || k === 'caps') { clearTimeout(rebuildT); rebuildT = setTimeout(function () { makeMaster(); applyLook(); render(); }, 60); }
      else { applyLook(); render(); }
    }
    function ctrlOf(k) { var r = null; CONTROLS.forEach(function (g) { g[1].forEach(function (c) { if (c[0] === k) r = c; }); }); return r; }
    tune.addEventListener('input', function (e) {
      var el = e.target, k = el.getAttribute('data-k'), sh = el.getAttribute('data-shot');
      if (k) { S[k] = el.type === 'checkbox' ? el.checked : parseFloat(el.value); var o = tune.querySelector('[data-o="' + k + '"]'); if (o) o.textContent = shown(S[k], ctrlOf(k)); changed(k); }
      else if (sh) { if (el.checked) delete S.off[sh]; else S.off[sh] = 1; changed('off'); }
    });
    tune.addEventListener('click', function (e) {
      var sw = e.target.closest('[data-hue]');
      if (sw) { S.hue = +sw.getAttribute('data-hue'); var r = tune.querySelector('[data-k="hue"]'); r.value = S.hue; tune.querySelector('[data-o="hue"]').textContent = S.hue + '°'; changed('hue'); }
      if (e.target.closest('.ve-tune__reset')) {
        S = JSON.parse(JSON.stringify(DEFAULTS)); saveS(S);
        tune.querySelectorAll('[data-k]').forEach(function (el) { var k = el.getAttribute('data-k'); if (el.type === 'checkbox') el.checked = !!S[k]; else el.value = S[k]; var o = tune.querySelector('[data-o="' + k + '"]'); if (o) o.textContent = shown(S[k], ctrlOf(k)); });
        tune.querySelectorAll('[data-shot]').forEach(function (el) { el.checked = true; });
        makeMaster(); applyLook(); render();
      }
    });

    // pause when the player scrolls out of view
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting && playing) pause(); }); }, { threshold: 0.15 }).observe(screen);
    document.fonts && document.fonts.load('400 100px "Bebas Neue"').then(function () { render(); });
    render();
  }

  function init() { document.querySelectorAll('[data-reel="' + ID + '"]:not([data-reel-init])').forEach(build); }
  window.anvReels = window.anvReels || {};
  window.anvReels[ID] = { init: init };
  init();
})();
