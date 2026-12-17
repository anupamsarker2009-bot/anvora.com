/* Anvora Hand Powers: make energy effects with hand gestures, tracked by the camera.
   Open palm = energy orb (swing to throw it), fist = charge (open to release a shockwave), point = lightning,
   two fingers = rune shield, pinch = sparks, index + pinky = flame hands, two open hands = an arc between them.
   Hand tracking runs in the browser (MediaPipe Hand Landmarker from public CDNs); the camera picture never leaves the device. */
(function () {
  'use strict';
  var MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0';
  var MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  var THEMES = { emerald: ['#39FF88', '#D9FFE8'], inferno: ['#FF6A1A', '#FFE0A3'], arc: ['#3DB8FF', '#DDF4FF'], void: ['#A35BFF', '#EDE0FF'], gold: ['#FFC83D', '#FFF4CF'], crimson: ['#FF2D55', '#FFD0DA'], ice: ['#8FE3FF', '#F2FCFF'], tech: ['#5CF2FF', '#FFFFFF'], abyss: ['#7A5CFF', '#ECE6FF'], ember: ['#FF9A1F', '#FFE9B8'], mint: ['#5DFFD0', '#EDFFF8'] };
  // power styles: original takes on the classic hero types (no real characters, names or costumes)
  var STYLES = {
    sorcerer: { g_three: 'portal', g_thumb: 'forcefield', theme: 'emerald', g_palm: 'orb', g_fist: 'charge', g_point: 'beam', g_peace: 'shield', g_pinch: 'sparks', g_rock: 'flame', twoHand: 'arc', beamLen: 60, branches: 3, trail: 70 },
    thunder: { g_three: 'fingerarcs', g_thumb: 'meteor', theme: 'arc', g_palm: 'storm', g_fist: 'charge', g_point: 'beam', g_peace: 'shield', g_pinch: 'sparks', g_rock: 'storm', twoHand: 'arc', beamLen: 85, branches: 5, trail: 75 },
    tech: { g_three: 'forcefield', g_thumb: 'meteor', theme: 'tech', g_palm: 'ray', g_fist: 'charge', g_point: 'ray', g_peace: 'shield', g_pinch: 'sparks', g_rock: 'orb', twoHand: 'arc', beamLen: 60, branches: 2, trail: 55 },
    fire: { g_three: 'meteor', g_thumb: 'vortex', theme: 'inferno', g_palm: 'orb', g_fist: 'charge', g_point: 'flame', g_peace: 'flame', g_pinch: 'sparks', g_rock: 'flame', twoHand: 'arc', beamLen: 60, branches: 3, trail: 80 },
    frost: { g_three: 'forcefield', g_thumb: 'vortex', theme: 'ice', g_palm: 'frost', g_fist: 'charge', g_point: 'ray', g_peace: 'shield', g_pinch: 'sparks', g_rock: 'frost', twoHand: 'arc', beamLen: 60, branches: 2, trail: 65 },
    speed: { g_three: 'fingerarcs', g_thumb: 'whips', theme: 'gold', g_palm: 'trail', g_fist: 'charge', g_point: 'trail', g_peace: 'trail', g_pinch: 'sparks', g_rock: 'beam', twoHand: 'arc', beamLen: 55, branches: 3, trail: 85 },
    cosmic: { g_three: 'blackhole', g_thumb: 'meteor', theme: 'void', g_palm: 'orb', g_fist: 'charge', g_point: 'ray', g_peace: 'shield', g_pinch: 'sparks', g_rock: 'storm', twoHand: 'arc', beamLen: 60, branches: 3, trail: 80 },
    gravity: { g_three: 'vortex', g_thumb: 'meteor', theme: 'abyss', g_palm: 'blackhole', g_fist: 'charge', g_point: 'ray', g_peace: 'forcefield', g_pinch: 'sparks', g_rock: 'whips', twoHand: 'ball', beamLen: 60, branches: 2, trail: 85 },
    portal: { g_three: 'portal', g_thumb: 'meteor', theme: 'ember', g_palm: 'portal', g_fist: 'charge', g_point: 'beam', g_peace: 'shield', g_pinch: 'sparks', g_rock: 'whips', twoHand: 'ball', beamLen: 60, branches: 3, trail: 72 },
    tempest: { g_three: 'fingerarcs', g_thumb: 'meteor', theme: 'mint', g_palm: 'vortex', g_fist: 'charge', g_point: 'beam', g_peace: 'forcefield', g_pinch: 'sparks', g_rock: 'whips', twoHand: 'arc', beamLen: 75, branches: 4, trail: 80 },
    chaos: { g_three: 'whips', g_thumb: 'portal', theme: 'crimson', g_palm: 'orb', g_fist: 'charge', g_point: 'beam', g_peace: 'shield', g_pinch: 'sparks', g_rock: 'flame', twoHand: 'arc', beamLen: 65, branches: 4, trail: 75 }
  };
  var GESTURES = ['palm', 'fist', 'point', 'peace', 'pinch', 'rock', 'three', 'thumb'];
  var GNAME = { palm: 'Open palm', fist: 'Fist', point: 'Pointing', peace: 'Two fingers', pinch: 'Pinch', rock: 'Index + pinky', three: 'Three fingers', thumb: 'Thumbs up', none: '' };
  var FXNAME = { orb: 'Energy orb', charge: 'Charge', beam: 'Lightning', shield: 'Rune shield', sparks: 'Sparks', flame: 'Flame hands', ray: 'Power ray', storm: 'Storm hands', trail: 'Speed trail', frost: 'Frost spray', portal: 'Spark portal', blackhole: 'Black hole', whips: 'Energy whips', meteor: 'Meteor rain', vortex: 'Tornado', forcefield: 'Force field', fingerarcs: 'Finger lightning', none: '' };
  var BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
  var DEFAULTS = { style: 'sorcerer', theme: 'emerald', color: '#39FF88', core: '#D9FFE8', intensity: 100, psize: 100, glow: 100, trail: 70, hueVar: 14,
    g_palm: 'orb', g_fist: 'charge', g_point: 'beam', g_peace: 'shield', g_pinch: 'sparks', g_rock: 'flame', g_three: 'portal', g_thumb: 'forcefield', twoHand: 'arc', clap: true,
    orbSize: 100, chargeTime: 1.2, launch: 100, burst: 100, beamLen: 60, branches: 3, hold: 2, smooth: 50,
    bg: 'camera', dark: 55, mirror: true, skeleton: false, labels: true, shake: true, sound: true, volume: 40, hands: 2 };
  var NUM = ['intensity', 'psize', 'glow', 'trail', 'hueVar', 'orbSize', 'chargeTime', 'launch', 'burst', 'beamLen', 'branches', 'hold', 'smooth', 'dark', 'volume', 'hands'];

  // ---------------------------------------------------------------- helpers
  function lp(dt, cut) { var tau = 1 / (2 * Math.PI * cut); return 1 / (1 + tau / dt); }
  function Euro() { this.x = null; this.dx = 0; this.t = 0; }
  Euro.prototype.f = function (x, t, minCut, beta) {
    if (this.x === null) { this.x = x; this.t = t; return x; }
    var dt = Math.max(0.001, (t - this.t) / 1000); this.t = t;
    var d = (x - this.x) / dt; this.dx += lp(dt, 1) * (d - this.dx);
    this.x += lp(dt, minCut + beta * Math.abs(this.dx)) * (x - this.x); return this.x;
  };
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function extended(P, tip, pip) { return dist(P[0], P[tip]) > dist(P[0], P[pip]) * 1.12; }
  function fingers(P) { return { index: extended(P, 8, 6), middle: extended(P, 12, 10), ring: extended(P, 16, 14), pinky: extended(P, 20, 18) }; }
  function classify(P, wasPinch) {
    var f = fingers(P), scale = dist(P[0], P[9]) || 1, pd = dist(P[4], P[8]) / scale;
    var pinch = wasPinch ? pd < 0.42 : pd < 0.3, n = f.index + f.middle + f.ring + f.pinky;
    var g = 'none';
    if (pinch && f.middle + f.ring + f.pinky >= 2) g = 'pinch';
    else if (n === 4) g = 'palm';
    else if (n === 0) g = P[4].y < Math.min(P[5].y, P[9].y) - scale * 0.35 && dist(P[4], P[5]) / scale > 0.5 ? 'thumb' : 'fist';
    else if (f.index && f.middle && f.ring && n === 3) g = 'three';
    else if (f.index && n === 1) g = 'point';
    else if (f.index && f.middle && n === 2) g = 'peace';
    else if (f.index && f.pinky && n === 2) g = 'rock';
    return { g: g, pinch: pinch, f: f, scale: scale };
  }
  function rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hueShift(c, deg) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    h = (h + deg / 360 + 1) % 1;
    function f(p, q, t) { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    if (!s) return [l * 255, l * 255, l * 255];
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255].map(Math.round);
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function sprite(c) {
    var s = document.createElement('canvas'); s.width = s.height = 64; var x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, rgba(c, 1)); g.addColorStop(0.22, rgba(c, 0.6)); g.addColorStop(0.55, rgba(c, 0.14)); g.addColorStop(1, rgba(c, 0));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return s;
  }
  function shardSprite(c, k) {
    var s = document.createElement('canvas'); s.width = 64; s.height = 64; var x = s.getContext('2d');
    x.shadowColor = rgba(c, 1); x.shadowBlur = 10; x.fillStyle = rgba(k, 0.95);
    x.beginPath(); x.moveTo(6, 32); x.lineTo(32, 25); x.lineTo(58, 32); x.lineTo(32, 39); x.closePath(); x.fill(); return s;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  // a fixed set of made-up rune glyphs (segments on a 3x3 grid)
  var GLYPHS = (function () {
    var seed = 7, r = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, out = [];
    for (var i = 0; i < 12; i++) { var g = [], n = 2 + Math.floor(r() * 3); for (var k = 0; k < n; k++) g.push([Math.floor(r() * 3) - 1, Math.floor(r() * 3) - 1, Math.floor(r() * 3) - 1, Math.floor(r() * 3) - 1]); out.push(g); }
    return out;
  })();
  function bolt(x1, y1, x2, y2, disp, detail) {
    var pts = [[x1, y1], [x2, y2]];
    while (disp > detail) {
      var np = [pts[0]];
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, o = (Math.random() - 0.5) * disp;
        np.push([(a[0] + b[0]) / 2 - dy / l * o, (a[1] + b[1]) / 2 + dx / l * o], b);
      }
      pts = np; disp /= 2;
    }
    return pts;
  }

  // ---------------------------------------------------------------- sound (made in the browser, no files)
  function Sound() { this.ac = null; }
  Sound.prototype.init = function () {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    var ac = this.ac = new AC(), i;
    this.master = ac.createGain(); this.master.gain.value = 0; this.master.connect(ac.destination);
    if (ac.createMediaStreamDestination) { this.dest = ac.createMediaStreamDestination(); this.master.connect(this.dest); }
    var len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    var lpf = ac.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 520;
    this.humG = ac.createGain(); this.humG.gain.value = 0;
    this.o1 = ac.createOscillator(); this.o1.type = 'sawtooth'; this.o1.frequency.value = 55;
    this.o2 = ac.createOscillator(); this.o2.type = 'sine'; this.o2.frequency.value = 110;
    this.o1.connect(lpf); this.o2.connect(lpf); lpf.connect(this.humG); this.humG.connect(this.master); this.o1.start(); this.o2.start();
    var n = ac.createBufferSource(); n.buffer = buf; n.loop = true;
    var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.7;
    this.crG = ac.createGain(); this.crG.gain.value = 0; n.connect(bp); bp.connect(this.crG); this.crG.connect(this.master); n.start();
  };
  Sound.prototype.set = function (vol, hum, pitch, crackle) {
    if (!this.ac) return; var t = this.ac.currentTime;
    this.master.gain.setTargetAtTime(vol, t, 0.05);
    this.humG.gain.setTargetAtTime(hum * 0.32, t, 0.06);
    this.o1.frequency.setTargetAtTime(48 + pitch * 75, t, 0.12); this.o2.frequency.setTargetAtTime(96 + pitch * 150, t, 0.12);
    this.crG.gain.setTargetAtTime(crackle * (0.05 + Math.random() * 0.16), t, 0.012);
  };
  Sound.prototype.boom = function (s) {
    if (!this.ac) return; var ac = this.ac, t = ac.currentTime;
    var n = ac.createBufferSource(); n.buffer = this.noise;
    var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(60, t + 0.8);
    var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * s + 0.01, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t); n.stop(t + 1);
    var o = ac.createOscillator(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.55);
    var og = ac.createGain(); og.gain.setValueAtTime(0.7 * s, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(og); og.connect(this.master); o.start(t); o.stop(t + 0.65);
  };
  Sound.prototype.whoosh = function () {
    if (!this.ac) return; var ac = this.ac, t = ac.currentTime, n = ac.createBufferSource(); n.buffer = this.noise;
    var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.35);
    var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t); n.stop(t + 0.5);
  };

  // ---------------------------------------------------------------- the widget
  function Widget(root) {
    var st = JSON.parse(JSON.stringify(DEFAULTS));
    var cv = root.querySelector('[data-pw-canvas]'), ctx = cv.getContext('2d');
    var stage = root.querySelector('[data-pw-stage]'), video = root.querySelector('[data-pw-video]');
    var statusEl = root.querySelector('[data-pw-status]'), startBtns = root.querySelectorAll('[data-pw-start]');
    var fx = document.createElement('canvas'), fctx = fx.getContext('2d');
    var W = 1280, H = 720, aspect = 16 / 9, u = 1;
    var hands = {}, parts = [], shots = [], rings = [], spr = null, sound = new Sound();
    var tracker = null, loading = false, stream = null, lastVT = -1, lastTS = 0, alive = true, prevT = 0;
    var shake = 0, flash = 0, noHandSince = 0, rec = null, recStart = 0, bursts = 0, launched = 0, meteors = [], claps = 0, lastClap = 0, prevPD = 0;
    var ballH = { cx: 0, cy: 0, present: false, eff: 'orb', charge: 0, r: 0 };

    function status(t, kind) { statusEl.textContent = t; statusEl.setAttribute('data-kind', kind || ''); }
    function sprites() {
      var c = rgb(st.color), k = rgb(st.core);
      spr = { col: [-2, -1, 0, 1, 2].map(function (i) { return sprite(hueShift(c, i * st.hueVar / 2)); }), core: sprite(k), white: sprite([255, 255, 255]), shard: shardSprite(c, k), c: c, k: k };
    }
    function size() {
      var r = stage.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.round(Math.min(1280, Math.max(960, Math.min(r.width, r.height ? r.height * aspect : r.width) * dpr))), h = Math.round(w / aspect);
      if (w === W && h === H && cv.width === w) return;
      W = cv.width = fx.width = w; H = cv.height = fx.height = h; u = W / 1280;
    }
    function setAspect(a) { aspect = a; stage.style.aspectRatio = String(a); stage.style.maxWidth = a < 1 ? 'calc(78vh * ' + a.toFixed(4) + ')' : ''; size(); }

    // ---- particles
    function cap() { return Math.round(3000 * st.intensity / 100); }
    function spawn(x, y, vx, vy, life, sz, s, o) {
      if (parts.length >= cap()) return null;
      var p = { x: x, y: y, vx: vx, vy: vy, life: life, max: life, size: sz * u, s: s, drag: 0, g: 0, shrink: false, h: null, seek: 0, kill: 0 };
      if (o) for (var k in o) p[k] = o[k];
      parts.push(p); return p;
    }
    function many(rate, dt) { var n = rate * dt * st.intensity / 100, k = Math.floor(n); return k + (Math.random() < n - k ? 1 : 0); }
    function col() { return spr.col[Math.floor(Math.random() * spr.col.length)]; }
    function burst(x, y, s) {
      s = Math.max(0.15, s) * st.burst / 100; bursts++;
      var n = Math.round(170 * s * st.intensity / 100);
      for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = W * rnd(0.15, 1.1) * Math.min(1.6, s);
        spawn(x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(0.5, 1.3), rnd(3, 10), Math.random() < 0.25 ? spr.core : col(), { drag: 1.9, shrink: true }); }
      rings.push({ x: x, y: y, r: 8 * u, vr: W * 1.1 * s, life: 0.7, max: 0.7, w: 6 * u * s + 2 });
      rings.push({ x: x, y: y, r: 4 * u, vr: W * 0.62 * s, life: 0.85, max: 0.85, w: 3 * u * s + 1.5 });
      if (st.shake) shake = Math.max(shake, 26 * u * Math.min(1.5, s));
      flash = Math.max(flash, 0.32 * Math.min(1, s));
      if (st.sound) sound.boom(Math.min(1, s));
    }
    function easeOut(t) { return 1 - Math.pow(1 - Math.min(1, t), 3); }
    function whipStep(h, dt, now) {
      if (!h.P) return; if (!h.whips) h.whips = {};
      var N = 16, seg = h.scale * 0.17 * st.orbSize / 100, k = 1 - Math.pow(0.0008, dt);
      h.tips.forEach(function (t, ti) {
        var id = t[0]; if (!t[1]) { delete h.whips[id]; return; }
        var tip = h.P[id], d = h.fdir[id] || [0, -1], c = h.whips[id];
        if (!c) { c = h.whips[id] = []; for (var i = 0; i < N; i++) c.push({ x: tip.x + d[0] * seg * i, y: tip.y + d[1] * seg * i }); }
        c[0].x = tip.x; c[0].y = tip.y;
        for (var j = 1; j < N; j++) { var pv = c[j - 1], w = Math.sin(now / 160 - j * 0.55 + ti * 1.3) * seg * 0.9 * (j / N);
          var tx = pv.x + d[0] * seg - d[1] * w, ty = pv.y + d[1] * seg + d[0] * w;
          c[j].x += (tx - c[j].x) * k; c[j].y += (ty - c[j].y) * k; }
      });
    }
    function orbR(h) { return h.scale * 0.34 * (0.35 + 0.65 * h.charge) * st.orbSize / 100; }
    function velocity(h) {
      var q = h.hist; if (q.length < 2) return { x: 0, y: 0 };
      var a = q[0], b = q[q.length - 1], dt = Math.max(0.016, (b.t - a.t) / 1000);
      return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
    }
    function launch(h) {
      var v = velocity(h), sp = Math.hypot(v.x, v.y);
      if (sp > W * 0.75) {
        var k = Math.max(1, W * 1.3 / sp) * st.launch / 100 * 1.3;
        shots.push({ x: h.cx, y: h.cy, vx: v.x * k, vy: v.y * k, r: orbR(h), charge: h.charge, t: 0 }); launched++;
        if (st.sound) sound.whoosh();
      } else burst(h.cx, h.cy, h.charge * 0.65);
    }
    function leave(h, eff) {
      if (eff === 'orb' && h.charge > 0.25) launch(h);
      else if (eff === 'charge' && h.charge > 0.2) burst(h.cx, h.cy, h.charge * 1.15);
    }

    // ---- hands
    function handState(key) {
      return hands[key] || (hands[key] = { e: [new Euro(), new Euro(), new Euro(), new Euro(), new Euro(), new Euro()], gesture: 'none', pend: 'none', cnt: 0, pinch: false,
        eff: 'none', effT: 0, charge: 0, present: false, last: 0, P: null, scale: 80, cx: 0, cy: 0, tx: 0, ty: 0, px: 0, py: 0, dx: 0, dy: -1, hdx: 0, hdy: -1, hist: [], path: [], tips: [], appear: 0 });
    }
    function process(list, now) {
      var seen = {}, sm = st.smooth / 100, minCut = 0.3 + Math.pow(1 - sm, 2) * 8, beta = (0.002 + (1 - sm) * 0.02) * 1280 / W;
      list.forEach(function (hd, i) {
        var key = (hd.label || 'hand') + (seen[hd.label || 'hand'] ? i : ''), h = handState(key);
        seen[key] = 1;
        if (now - h.last > 300) { h.e = h.e.map(function () { return new Euro(); }); h.gesture = h.pend = 'none'; h.cnt = 0; h.hist = []; }
        h.last = now; h.present = true;
        var P = hd.lm.map(function (p) { return { x: (st.mirror ? 1 - p.x : p.x) * W, y: p.y * H }; }); h.P = P;
        var c = classify(P, h.pinch); h.pinch = c.pinch;
        if (c.g === h.pend) h.cnt++; else { h.pend = c.g; h.cnt = 1; }
        if (h.cnt >= st.hold) h.gesture = c.g;
        h.scale += (c.scale - h.scale) * 0.35;
        var pcx = (P[0].x + P[5].x + P[9].x + P[13].x + P[17].x) / 5, pcy = (P[0].y + P[5].y + P[9].y + P[13].y + P[17].y) / 5;
        h.cx = h.e[0].f(pcx, now, minCut, beta); h.cy = h.e[1].f(pcy, now, minCut, beta);
        h.tx = h.e[2].f(P[8].x, now, minCut, beta); h.ty = h.e[3].f(P[8].y, now, minCut, beta);
        h.px = h.e[4].f((P[4].x + P[8].x) / 2, now, minCut, beta); h.py = h.e[5].f((P[4].y + P[8].y) / 2, now, minCut, beta);
        var dx = P[8].x - P[5].x, dy = P[8].y - P[5].y, l = Math.hypot(dx, dy) || 1;
        h.dx += (dx / l - h.dx) * 0.5; h.dy += (dy / l - h.dy) * 0.5; var dl = Math.hypot(h.dx, h.dy) || 1; h.dx /= dl; h.dy /= dl;
        var hx = P[9].x - P[0].x, hy = P[9].y - P[0].y, hl = Math.hypot(hx, hy) || 1;
        h.hdx += (hx / hl - h.hdx) * 0.5; h.hdy += (hy / hl - h.hdy) * 0.5; var hdl = Math.hypot(h.hdx, h.hdy) || 1; h.hdx /= hdl; h.hdy /= hdl;
        h.path.push([h.cx, h.cy, now]); while (h.path.length > 2 && now - h.path[0][2] > 420) h.path.shift();
        h.fdir = {}; [[4, 3], [8, 7], [12, 11], [16, 15], [20, 19]].forEach(function (q) { var a = P[q[0]], b = P[q[1]], l = dist(a, b) || 1; h.fdir[q[0]] = [(a.x - b.x) / l, (a.y - b.y) / l]; });
        h.tips = [[4, true], [8, c.f.index], [12, c.f.middle], [16, c.f.ring], [20, c.f.pinky]];
        h.hist.push({ x: h.cx, y: h.cy, t: now }); while (h.hist.length > 2 && now - h.hist[0].t > 150) h.hist.shift();
      });
      Object.keys(hands).forEach(function (k) { if (k !== 'mouse' && !seen[k] && now - hands[k].last > 250) hands[k].present = false; });
      if (list.length) noHandSince = 0; else if (!noHandSince) noHandSince = now;
    }

    // ---- one step of the simulation
    function step(dt, now) {
      var keys = Object.keys(hands), hum = 0, pitch = 0, crackle = 0;
      var live = keys.filter(function (k) { return k !== 'mouse' && hands[k].present; }).map(function (k) { return hands[k]; });
      var palms = live.filter(function (h) { return h.gesture === 'palm'; }), ballOn = st.twoHand === 'ball' && palms.length >= 2;
      // a clap: two hands come together fast
      if (live.length >= 2) {
        var A0 = live[0], B0 = live[1], pd = Math.hypot(A0.cx - B0.cx, A0.cy - B0.cy), sc = (A0.scale + B0.scale) / 2;
        if (st.clap && prevPD && (prevPD - pd) / Math.max(dt, 0.001) > W * 0.9 && pd < sc * 1.5 && now - lastClap > 700) {
          lastClap = now; claps++; burst((A0.cx + B0.cx) / 2, (A0.cy + B0.cy) / 2, 1.35); }
        prevPD = pd;
      } else prevPD = 0;
      keys.forEach(function (k) {
        var h = hands[k], eff = !h.present ? 'none' : h.forced || st['g_' + h.gesture] || 'none';
        if (ballOn && palms.indexOf(h) >= 0) { eff = 'none'; if (h.eff === 'orb') h.charge = 0; }
        if (eff !== h.eff) { leave(h, h.eff); h.eff = eff; h.effT = now; h.appear = 0; if (eff === 'orb' || eff === 'charge') h.charge = 0; }
        h.appear = Math.min(1, h.appear + dt / 0.35);
        var i, n, a;
        if (eff === 'orb') {
          h.charge = Math.min(1, h.charge + dt / st.chargeTime); var r = orbR(h);
          n = many(240, dt);
          for (i = 0; i < n; i++) { a = Math.random() * 6.283; var rr = r * rnd(2.2, 3.6), tv = W * rnd(0.22, 0.4);
            spawn(h.cx + Math.cos(a) * rr, h.cy + Math.sin(a) * rr, -Math.sin(a) * tv, Math.cos(a) * tv, 1.2, rnd(4, 9), col(), { h: h, seek: W * 1.7, kill: r * 0.55, drag: 0.6 }); }
          hum = Math.max(hum, 0.4 + h.charge * 0.6); pitch = Math.max(pitch, h.charge);
        } else if (eff === 'charge') {
          h.charge = Math.min(1, h.charge + dt / st.chargeTime);
          n = many(280, dt);
          for (i = 0; i < n; i++) { a = Math.random() * 6.283; var R = h.scale * rnd(2.4, 3.8);
            spawn(h.cx + Math.cos(a) * R, h.cy + Math.sin(a) * R, 0, 0, 1.4, rnd(3, 8), col(), { h: h, seek: W * 2.4, kill: h.scale * 0.35, drag: 0.4 }); }
          hum = Math.max(hum, 0.3 + h.charge * 0.7); pitch = Math.max(pitch, h.charge * 1.3);
          if (h.charge > 0.6) crackle = Math.max(crackle, (h.charge - 0.6) * 2);
        } else if (eff === 'beam') {
          var len = W * st.beamLen / 100, ex = h.tx + h.dx * len, ey = h.ty + h.dy * len;
          h.beam = [h.tx, h.ty, ex, ey];
          if (ex > 0 && ex < W && ey > 0 && ey < H) { n = many(140, dt);
            for (i = 0; i < n; i++) { a = Math.random() * 6.283; var v = W * rnd(0.15, 0.6); spawn(ex, ey, Math.cos(a) * v, Math.sin(a) * v, rnd(0.25, 0.5), rnd(2, 6), Math.random() < 0.4 ? spr.core : col(), { drag: 3 }); } }
          crackle = Math.max(crackle, 1);
        } else if (eff === 'sparks') {
          n = many(220, dt);
          for (i = 0; i < n; i++) { a = -Math.PI / 2 + rnd(-1.3, 1.3); var sv = W * rnd(0.2, 0.7);
            spawn(h.px, h.py, Math.cos(a) * sv, Math.sin(a) * sv, rnd(0.8, 1.5), rnd(2.5, 5), Math.random() < 0.5 ? spr.core : col(), { g: W * 0.9, drag: 0.6 }); }
          crackle = Math.max(crackle, 0.25);
        } else if (eff === 'flame') {
          h.tips.forEach(function (t) {
            if (!t[1] || !h.P) return; var p = h.P[t[0]], m = many(80, dt);
            for (var j = 0; j < m; j++) spawn(p.x + rnd(-4, 4) * u, p.y, rnd(-1, 1) * W * 0.03, -W * rnd(0.12, 0.32), rnd(0.45, 0.85), rnd(8, 16), j % 3 === 0 ? spr.core : col(), { shrink: true, drag: 0.4 });
          });
          hum = Math.max(hum, 0.25); pitch = Math.max(pitch, 0.1); crackle = Math.max(crackle, 0.12);
        }
        else if (eff === 'ray') {
          var pt = h.gesture === 'point', ox = pt ? h.tx : h.cx, oy = pt ? h.ty : h.cy, rdx = pt ? h.dx : h.hdx, rdy = pt ? h.dy : h.hdy, rl = W * 1.6;
          h.ray = [ox, oy, ox + rdx * rl, oy + rdy * rl, pt ? 0.55 : 1];
          n = many(160, dt);
          for (i = 0; i < n; i++) { var tt = Math.random() * 0.9, rv = W * rnd(0.03, 0.12), ra = Math.random() * 6.283;
            spawn(ox + rdx * rl * tt * 0.6, oy + rdy * rl * tt * 0.6, Math.cos(ra) * rv + rdx * W * 0.3, Math.sin(ra) * rv + rdy * W * 0.3, rnd(0.2, 0.45), rnd(3, 7), Math.random() < 0.5 ? spr.core : col(), { drag: 2, shrink: true }); }
          hum = Math.max(hum, 0.55); pitch = Math.max(pitch, 1.4); crackle = Math.max(crackle, 0.35);
        } else if (eff === 'storm') {
          n = many(90, dt);
          for (i = 0; i < n; i++) { a = Math.random() * 6.283; var sv2 = W * rnd(0.1, 0.4); spawn(h.cx, h.cy, Math.cos(a) * sv2, Math.sin(a) * sv2, rnd(0.2, 0.4), rnd(2, 5), spr.core, { drag: 3 }); }
          crackle = Math.max(crackle, 1);
        } else if (eff === 'trail') {
          n = many(140, dt);
          for (i = 0; i < n; i++) spawn(h.cx + rnd(-1, 1) * h.scale * 0.4, h.cy + rnd(-1, 1) * h.scale * 0.4, rnd(-1, 1) * W * 0.05, rnd(-1, 1) * W * 0.05, rnd(0.4, 0.8), rnd(3, 8), col(), { shrink: true, drag: 1.5 });
          var sp2 = Math.hypot(velocity(h).x, velocity(h).y) / W; crackle = Math.max(crackle, Math.min(1, 0.2 + sp2)); hum = Math.max(hum, Math.min(0.6, sp2 * 0.5)); pitch = Math.max(pitch, Math.min(1.5, sp2));
        } else if (eff === 'frost') {
          n = many(230, dt); var fa = Math.atan2(h.hdy, h.hdx);
          for (i = 0; i < n; i++) { var aa = fa + rnd(-0.38, 0.38), fv = W * rnd(0.35, 0.95), mist = Math.random() < 0.3;
            spawn(h.cx + h.hdx * h.scale * 0.6, h.cy + h.hdy * h.scale * 0.6, Math.cos(aa) * fv, Math.sin(aa) * fv, rnd(0.55, 1.1), mist ? rnd(14, 26) : rnd(6, 12), mist ? col() : spr.shard, mist ? { drag: 2.4, shrink: false } : { drag: 1.1, rot: aa + rnd(-0.3, 0.3), g: W * 0.12 }); }
          hum = Math.max(hum, 0.25); pitch = Math.max(pitch, 0.8); crackle = Math.max(crackle, 0.45);
        }
        else if (eff === 'portal') {
          var PR = h.scale * 2.1 * st.orbSize / 100 * easeOut(h.appear); h.portalR = PR; n = many(560, dt);
          for (i = 0; i < n; i++) { a = Math.random() * 6.283; var q2 = rnd(0.96, 1.04), tv2 = W * rnd(0.15, 0.45);
            spawn(h.cx + Math.cos(a) * PR * q2, h.cy + Math.sin(a) * PR * q2, -Math.sin(a) * tv2 + Math.cos(a) * W * 0.05, Math.cos(a) * tv2 + Math.sin(a) * W * 0.05, rnd(0.25, 0.55), rnd(2, 4.5), Math.random() < 0.5 ? spr.core : col(), { drag: 1.2, shrink: true }); }
          crackle = Math.max(crackle, 0.55); hum = Math.max(hum, 0.3); pitch = Math.max(pitch, 0.5);
        } else if (eff === 'blackhole') {
          var BR = h.scale * 0.42 * st.orbSize / 100 * (0.4 + 0.6 * easeOut(h.appear)); h.bhR = BR; n = many(280, dt);
          for (i = 0; i < n; i++) { a = Math.random() * 6.283; var br2 = BR * rnd(3, 5.5), tv3 = W * rnd(0.3, 0.5);
            spawn(h.cx + Math.cos(a) * br2, h.cy + Math.sin(a) * br2 * 0.55, -Math.sin(a) * tv3, Math.cos(a) * tv3 * 0.55, 2.2, rnd(3, 7), col(), { h: h, seek: W * 1.1, kill: BR * 0.9, drag: 0.3 }); }
          hum = Math.max(hum, 0.9);
        } else if (eff === 'whips') {
          whipStep(h, dt, now); n = many(60, dt);
          Object.keys(h.whips).forEach(function (t) { var c2 = h.whips[t], e2 = c2[c2.length - 1]; for (var j = 0; j < n; j++) spawn(e2.x, e2.y, rnd(-1, 1) * W * 0.06, rnd(-1, 1) * W * 0.06, rnd(0.2, 0.45), rnd(2, 5), spr.core, { drag: 2 }); });
          crackle = Math.max(crackle, 0.3); hum = Math.max(hum, 0.25); pitch = Math.max(pitch, 0.9);
        } else if (eff === 'meteor') {
          var mlen = W * st.beamLen / 100, mx2 = Math.max(W * 0.05, Math.min(W * 0.95, h.tx + h.dx * mlen)), my2 = Math.max(H * 0.2, Math.min(H * 0.95, h.ty + h.dy * mlen));
          h.target = [mx2, my2]; h.metT = (h.metT || 0) - dt;
          if (h.metT <= 0) { h.metT = 0.3 / Math.sqrt(st.intensity / 100);
            meteors.push({ x: mx2 + rnd(-0.4, 0.4) * W, y: -H * 0.08, tx: mx2 + rnd(-1, 1) * 30 * u, ty: my2 + rnd(-1, 1) * 30 * u, sp: W * rnd(1.2, 1.7), r: rnd(9, 15) * u }); }
          hum = Math.max(hum, 0.2); pitch = Math.max(pitch, 0.3);
        } else if (eff === 'vortex') {
          n = many(320, dt);
          for (i = 0; i < n; i++) spawn(h.cx, h.cy, 0, 0, rnd(1.1, 1.8), rnd(3, 8), Math.random() < 0.3 ? spr.core : col(), { vt: { h: h, a: Math.random() * 6.283, w: rnd(5, 8), base: h.cy, oy: h.cy, rise: H * rnd(0.3, 0.55), r0: h.scale * 0.2 * st.orbSize / 100 } });
          crackle = Math.max(crackle, 0.25); hum = Math.max(hum, 0.45); pitch = Math.max(pitch, 0.7);
        } else if (eff === 'forcefield') {
          h.ffR = h.scale * 2.6 * st.orbSize / 100 * easeBack(h.appear); hum = Math.max(hum, 0.3); pitch = Math.max(pitch, 0.35);
        } else if (eff === 'fingerarcs') {
          crackle = Math.max(crackle, 1);
          if (h.P) h.tips.forEach(function (t) { if (t[1] && Math.random() < 0.4) { var p2 = h.P[t[0]]; spawn(p2.x, p2.y, rnd(-1, 1) * W * 0.1, rnd(-1, 1) * W * 0.1, rnd(0.15, 0.3), rnd(2, 4), spr.core, { drag: 3 }); } });
        }
        if (eff !== 'whips') h.whips = null;
        if (eff !== 'ray') h.ray = null;
        if (eff !== 'beam') h.beam = null;
        if (!h.present && k !== 'mouse' && now - h.last > 3000) delete hands[k];
      });
      // two open hands: lightning arcs between them
      st._arc = null;
      if (st.twoHand === 'arc' && palms.length >= 2) { st._arc = [palms[0], palms[1]]; crackle = Math.max(crackle, 1); }
      // two open hands: an energy ball grows between them; drop your hands to release it
      if (ballOn) {
        var P0 = palms[0], P1 = palms[1], bd = Math.hypot(P0.cx - P1.cx, P0.cy - P1.cy);
        ballH.present = true; ballH.cx = (P0.cx + P1.cx) / 2; ballH.cy = (P0.cy + P1.cy) / 2; ballH.charge = Math.min(1, ballH.charge + dt / st.chargeTime);
        ballH.r = Math.max(10 * u, bd * 0.2 * (0.4 + 0.6 * ballH.charge) * st.orbSize / 100); ballH.ends = [P0, P1];
        var bn = many(300, dt);
        for (var bi = 0; bi < bn; bi++) { var ba = Math.random() * 6.283, brr = ballH.r * rnd(2, 3.4), btv = W * rnd(0.25, 0.4);
          spawn(ballH.cx + Math.cos(ba) * brr, ballH.cy + Math.sin(ba) * brr, -Math.sin(ba) * btv, Math.cos(ba) * btv, 1.2, rnd(4, 9), col(), { h: ballH, seek: W * 1.8, kill: ballH.r * 0.55, drag: 0.6 }); }
        hum = Math.max(hum, 0.5 + ballH.charge * 0.5); pitch = Math.max(pitch, ballH.charge * 1.2); crackle = Math.max(crackle, 0.6);
      } else if (ballH.present) { ballH.present = false; if (ballH.charge > 0.35) burst(ballH.cx, ballH.cy, ballH.charge * 1.5); ballH.charge = 0; }
      // meteors
      meteors = meteors.filter(function (m) {
        var dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy) || 1, st2 = m.sp * dt;
        if (d <= st2) { burst(m.tx, m.ty, 0.4); return false; }
        m.x += dx / d * st2; m.y += dy / d * st2; m.dx = dx / d; m.dy = dy / d;
        var mn = many(200, dt);
        for (var mi = 0; mi < mn; mi++) spawn(m.x + rnd(-1, 1) * m.r * 0.5, m.y + rnd(-1, 1) * m.r * 0.5, -m.dx * W * rnd(0.05, 0.2) + rnd(-1, 1) * W * 0.03, -m.dy * W * rnd(0.05, 0.2) + rnd(-1, 1) * W * 0.03, rnd(0.25, 0.55), rnd(5, 11), Math.random() < 0.35 ? spr.core : col(), { shrink: true, drag: 1.5 });
        return true;
      });
      // thrown orbs
      shots = shots.filter(function (s) {
        s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
        var n = many(180, dt);
        for (var i = 0; i < n; i++) spawn(s.x + rnd(-1, 1) * s.r, s.y + rnd(-1, 1) * s.r, -s.vx * rnd(0.02, 0.12) + rnd(-1, 1) * W * 0.05, -s.vy * rnd(0.02, 0.12) + rnd(-1, 1) * W * 0.05, rnd(0.3, 0.6), rnd(4, 10), col(), { shrink: true, drag: 1 });
        var out = s.x < -s.r || s.x > W + s.r || s.y < -s.r || s.y > H + s.r;
        if (out || s.t > 1.6) { burst(Math.max(0, Math.min(W, s.x)), Math.max(0, Math.min(H, s.y)), s.charge); return false; }
        return true;
      });
      // particles
      var holes = []; keys.forEach(function (k) { var h = hands[k]; if (h && h.present && h.eff === 'blackhole' && h.bhR) holes.push(h); });
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        if (p.vt) { var v = p.vt; v.a += v.w * dt; v.oy -= v.rise * dt; var rad = v.r0 + (v.base - v.oy) * 0.42;
          p.x = v.h.cx + Math.cos(v.a) * rad; p.y = v.oy + Math.sin(v.a) * rad * 0.22; p.life -= dt;
          if (p.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); } continue; }
        for (var hi = 0; hi < holes.length; hi++) { var ho = holes[hi]; if (p.h === ho) continue; var hx2 = ho.cx - p.x, hy2 = ho.cy - p.y, hd = Math.hypot(hx2, hy2) || 1;
          if (hd < ho.bhR * 9) { var pull = W * 2.2 * ho.bhR * 2 / (hd + ho.bhR); p.vx += hx2 / hd * pull * dt; p.vy += hy2 / hd * pull * dt; if (hd < ho.bhR * 0.85) p.life = 0; } }
        if (p.h) { var dx = p.h.cx - p.x, dy = p.h.cy - p.y, d = Math.hypot(dx, dy) || 1;
          if (!p.h.present || (p.h.eff !== 'orb' && p.h.eff !== 'charge')) { p.h = null; p.life = Math.min(p.life, 0.35); }
          else { p.vx += dx / d * p.seek * dt; p.vy += dy / d * p.seek * dt; if (d < p.kill) p.life = 0; } }
        p.vy += p.g * dt; var dr = Math.max(0, 1 - p.drag * dt); p.vx *= dr; p.vy *= dr;
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); }
      }
      rings = rings.filter(function (r) { r.life -= dt; r.r += r.vr * dt; r.vr *= Math.max(0, 1 - 2.2 * dt); return r.life > 0; });
      shake *= Math.exp(-dt * 9); flash *= Math.exp(-dt * 7);
      sound.set(st.sound ? st.volume / 100 : 0, hum, pitch, crackle);
    }

    // ---- drawing
    function drawBolt(x, pts, lw, alpha) {
      x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]);
      var g = st.glow / 100;
      x.strokeStyle = rgba(spr.c, 0.1 * alpha); x.lineWidth = lw * 7 * g; x.stroke();
      x.strokeStyle = rgba(spr.c, 0.45 * alpha); x.lineWidth = lw * 2.6; x.stroke();
      x.strokeStyle = rgba(spr.k, 0.95 * alpha); x.lineWidth = lw; x.stroke();
    }
    function lightning(x, x1, y1, x2, y2, lw, branches) {
      var len = Math.hypot(x2 - x1, y2 - y1), pts = bolt(x1, y1, x2, y2, len * 0.22, 4 * u);
      drawBolt(x, pts, lw, 1);
      for (var b = 0; b < branches; b++) {
        var p = pts[Math.floor(rnd(0.25, 0.85) * pts.length)], ang = Math.atan2(y2 - y1, x2 - x1) + rnd(0.35, 0.9) * (Math.random() < 0.5 ? -1 : 1), bl = len * rnd(0.12, 0.32);
        drawBolt(x, bolt(p[0], p[1], p[0] + Math.cos(ang) * bl, p[1] + Math.sin(ang) * bl, bl * 0.3, 4 * u), lw * 0.6, 0.8);
      }
    }
    function glow(x, s, cx, cy, r, a) { x.globalAlpha = a; x.drawImage(s, cx - r, cy - r, r * 2, r * 2); x.globalAlpha = 1; }
    function shield(x, h, now) {
      var R = h.scale * 1.7 * (0.6 + 0.4 * easeBack(h.appear)), rot = now / 1000, a = Math.min(1, h.appear * 1.4) * (0.85 + Math.random() * 0.15), lw = 2.2 * u;
      x.save(); x.translate(h.cx, h.cy); x.globalAlpha = a; x.strokeStyle = rgba(spr.c, 0.9); x.lineWidth = lw;
      glow(x, spr.col[2], 0, 0, R * 1.5 * st.glow / 100, 0.35 * a); x.globalAlpha = a;
      ring(x, R, lw * 1.4); ring(x, R * 0.8, lw * 0.8); ring(x, R * 0.46, lw);
      x.save(); x.rotate(rot * 0.6);
      for (var i = 0; i < 60; i++) { var an = i / 60 * 6.283, l = i % 5 === 0 ? 0.07 : 0.035; x.beginPath(); x.moveTo(Math.cos(an) * R, Math.sin(an) * R); x.lineTo(Math.cos(an) * R * (1 - l), Math.sin(an) * R * (1 - l)); x.stroke(); }
      x.restore();
      x.save(); x.rotate(-rot * 0.35); x.strokeStyle = rgba(spr.k, 0.9); x.lineWidth = lw * 0.7;
      for (var g = 0; g < 10; g++) { var ga = g / 10 * 6.283; x.save(); x.rotate(ga); x.translate(0, -R * 0.9); var gs = R * 0.045;
        GLYPHS[g].forEach(function (s) { x.beginPath(); x.moveTo(s[0] * gs, s[1] * gs); x.lineTo(s[2] * gs, s[3] * gs); x.stroke(); }); x.restore(); }
      x.restore();
      x.save(); x.rotate(-rot * 0.9); x.strokeStyle = rgba(spr.c, 0.85); x.lineWidth = lw;
      for (var q = 0; q < 2; q++) { x.save(); x.rotate(q * Math.PI / 4); x.strokeRect(-R * 0.565, -R * 0.565, R * 1.13, R * 1.13); x.restore(); }
      x.restore();
      x.save(); x.rotate(rot * 1.4); x.beginPath(); for (var t = 0; t < 3; t++) { var ta = t / 3 * 6.283 - Math.PI / 2; x.lineTo(Math.cos(ta) * R * 0.46, Math.sin(ta) * R * 0.46); } x.closePath(); x.stroke(); x.restore();
      glow(x, spr.core, 0, 0, R * 0.35, 0.7 * a);
      x.restore();
    }
    function ray(x, R, now) {
      var w = (14 + Math.sin(now / 45) * 2.5 + rnd(-1, 1)) * u * R[4], g = st.glow / 100;
      x.lineCap = 'round';
      x.strokeStyle = rgba(spr.c, 0.12); x.lineWidth = w * 5 * g; line(x, R);
      x.strokeStyle = rgba(spr.c, 0.5); x.lineWidth = w * 1.8; line(x, R);
      x.strokeStyle = rgba(spr.k, 0.95); x.lineWidth = w * 0.7; line(x, R);
      glow(x, spr.col[2], R[0], R[1], w * 6 * g, 0.85); glow(x, spr.white, R[0], R[1], w * 2.2, 1);
    }
    function portal(x, cx, cy, R, now) {
      x.save(); x.globalCompositeOperation = 'source-over';
      var g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(0.8, rgba(spr.c.map(function (v) { return Math.round(v * 0.15); }), 0.5)); g.addColorStop(1, rgba(spr.c, 0));
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 6.283); x.fill();
      x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
      for (var i = 0; i < 7; i++) { var a = now / 1000 * (3 + i * 0.4) + i * 0.9, rr = R * rnd(0.97, 1.03);
        x.strokeStyle = rgba(i % 2 ? spr.k : spr.c, 0.75); x.lineWidth = rnd(1.5, 3.5) * u; x.beginPath(); x.arc(cx, cy, rr, a, a + rnd(0.8, 2.2)); x.stroke(); }
      glow(x, spr.col[2], cx, cy, R * 1.25 * st.glow / 100, 0.25);
      x.restore();
    }
    function blackhole(x, cx, cy, R, now) {
      x.save(); x.globalCompositeOperation = 'lighter'; glow(x, spr.col[2], cx, cy, R * 3.4 * st.glow / 100, 0.6); glow(x, spr.core, cx, cy, R * 1.6, 0.6);
      x.globalCompositeOperation = 'source-over'; var g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#000'); g.addColorStop(0.85, '#000'); g.addColorStop(1, 'rgba(0,0,0,.6)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 6.283); x.fill();
      x.globalCompositeOperation = 'lighter'; x.strokeStyle = rgba(spr.k, 0.85 + Math.random() * 0.15); x.lineWidth = 2.4 * u; x.beginPath(); x.arc(cx, cy, R * 1.04, 0, 6.283); x.stroke();
      x.strokeStyle = rgba(spr.c, 0.5); x.lineWidth = 1.4 * u; x.beginPath(); x.ellipse(cx, cy, R * 2.3, R * 0.55, 0, 0, 6.283); x.stroke();
      x.restore();
    }
    function forcefield(x, cx, cy, R, now) {
      x.save(); x.translate(cx, cy); x.beginPath(); x.arc(0, 0, R, 0, 6.283); x.save(); x.clip();
      var g = x.createRadialGradient(0, 0, R * 0.2, 0, 0, R); g.addColorStop(0, rgba(spr.c, 0.02)); g.addColorStop(1, rgba(spr.c, 0.22)); x.fillStyle = g; x.fillRect(-R, -R, R * 2, R * 2);
      var hs = R * 0.17, hw = hs * Math.sqrt(3), band = ((now / 900) % 2.6 - 1.3) * R; x.lineWidth = 1.3 * u;
      for (var row = -8; row <= 8; row++) for (var c = -8; c <= 8; c++) {
        var hx = c * hw + (row % 2 ? hw / 2 : 0), hy = row * hs * 1.5; if (Math.hypot(hx, hy) > R + hs) continue;
        var al = 0.12 + 0.55 * Math.max(0, 1 - Math.abs(hy - band) / (R * 0.28));
        x.strokeStyle = rgba(spr.k, al); x.beginPath();
        for (var v = 0; v < 6; v++) { var an = Math.PI / 6 + v * Math.PI / 3; x.lineTo(hx + Math.cos(an) * hs * 0.92, hy + Math.sin(an) * hs * 0.92); }
        x.closePath(); x.stroke(); }
      x.restore();
      x.strokeStyle = rgba(spr.c, 0.3); x.lineWidth = 10 * u * st.glow / 100; x.beginPath(); x.arc(0, 0, R, 0, 6.283); x.stroke();
      x.strokeStyle = rgba(spr.k, 0.9); x.lineWidth = 2.2 * u; x.stroke();
      x.restore();
    }
    function line(x, R) { x.beginPath(); x.moveTo(R[0], R[1]); x.lineTo(R[2], R[3]); x.stroke(); }
    function ring(x, r, lw) { x.lineWidth = lw; x.beginPath(); x.arc(0, 0, r, 0, 6.283); x.stroke(); }
    function easeBack(t) { var c = 1.7; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; }
    function orb(x, cx, cy, r, charge, now) {
      var fl = 0.9 + Math.random() * 0.2, g = st.glow / 100;
      glow(x, spr.col[2], cx, cy, r * 4.2 * g * fl, 0.55 + charge * 0.4);
      glow(x, spr.core, cx, cy, r * 1.7 * fl, 0.95);
      glow(x, spr.white, cx, cy, r * 0.8, 0.9);
      x.save(); x.translate(cx, cy); x.strokeStyle = rgba(spr.k, 0.75); x.lineWidth = Math.max(1.5, r * 0.08); x.lineCap = 'round';
      for (var i = 0; i < 3; i++) { var a = now / 1000 * (2.2 + i * 0.7) * (i % 2 ? -1 : 1) + i * 2; x.beginPath(); x.arc(0, 0, r * (1.05 + i * 0.18), a, a + 1.6); x.stroke(); }
      x.restore();
    }
    function skeleton(x, P) {
      x.save(); x.lineWidth = Math.max(1.5, 1.6 * u); x.strokeStyle = 'rgba(255,255,255,.55)';
      x.beginPath(); BONES.forEach(function (b) { x.moveTo(P[b[0]].x, P[b[0]].y); x.lineTo(P[b[1]].x, P[b[1]].y); }); x.stroke(); x.restore();
    }
    function pill(x, text, cx, cy) {
      x.save(); x.font = '500 ' + Math.round(15 * u) + 'px Haffer VF, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      var w = x.measureText(text).width + 22 * u, hh = 28 * u; x.fillStyle = 'rgba(10,12,10,.6)';
      x.beginPath(); x.moveTo(cx - w / 2 + hh / 2, cy - hh / 2); x.arcTo(cx + w / 2, cy - hh / 2, cx + w / 2, cy + hh / 2, hh / 2); x.arcTo(cx + w / 2, cy + hh / 2, cx - w / 2, cy + hh / 2, hh / 2);
      x.arcTo(cx - w / 2, cy + hh / 2, cx - w / 2, cy - hh / 2, hh / 2); x.arcTo(cx - w / 2, cy - hh / 2, cx + w / 2, cy - hh / 2, hh / 2); x.fill();
      x.fillStyle = '#F3E9DC'; x.fillText(text, cx, cy + 1); x.restore();
    }
    function render(now) {
      // background
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#050706'; ctx.fillRect(0, 0, W, H);
      var sx = shake ? rnd(-1, 1) * shake : 0, sy = shake ? rnd(-1, 1) * shake : 0;
      ctx.translate(sx, sy);
      if (st.bg !== 'void' && stream && video.readyState >= 2) {
        var vw = video.videoWidth, vh = video.videoHeight, sc = Math.max(W / vw, H / vh);
        ctx.save(); if (st.mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); }
        ctx.drawImage(video, (W - vw * sc) / 2, (H - vh * sc) / 2, vw * sc, vh * sc); ctx.restore();
        if (st.bg === 'camera') { ctx.fillStyle = 'rgba(2,4,3,' + st.dark / 100 + ')'; ctx.fillRect(0, 0, W, H); }
      } else {
        var g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.7); g.addColorStop(0, rgba(spr.c.map(function (v) { return Math.round(v * 0.08); }), 1)); g.addColorStop(1, '#030403');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      // the trail layer: particles and lightning leave a glow behind
      fctx.globalCompositeOperation = 'destination-out'; fctx.fillStyle = 'rgba(0,0,0,' + (1 - Math.pow(st.trail / 100, 0.6) * 0.9).toFixed(3) + ')'; fctx.fillRect(0, 0, W, H);
      fctx.globalCompositeOperation = 'lighter';
      var ps = st.psize / 100;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], a = p.life / p.max, s = p.size * ps * (p.shrink ? 0.25 + 0.75 * a : 1);
        fctx.globalAlpha = Math.min(1, a * 2.2);
        if (p.rot != null) { var cr = Math.cos(p.rot), sr = Math.sin(p.rot); fctx.setTransform(cr, sr, -sr, cr, p.x, p.y); fctx.drawImage(p.s, -s * 1.4, -s * 1.4, s * 2.8, s * 2.8); fctx.setTransform(1, 0, 0, 1, 0, 0); }
        else fctx.drawImage(p.s, p.x - s, p.y - s, s * 2, s * 2);
      }
      fctx.globalAlpha = 1;
      Object.keys(hands).forEach(function (k) { var h = hands[k];
        if (h.beam && Math.random() < 0.93) lightning(fctx, h.beam[0], h.beam[1], h.beam[2], h.beam[3], 2.2 * u, st.branches);
        if (h.eff === 'storm' && h.P) { h.tips.forEach(function (t) { if (!t[1] || Math.random() < 0.35) return; var p = h.P[t[0]], an = Math.atan2(p.y - h.cy, p.x - h.cx) + rnd(-0.9, 0.9), l = h.scale * rnd(0.5, 1.5);
            drawBolt(fctx, bolt(p.x, p.y, p.x + Math.cos(an) * l, p.y + Math.sin(an) * l, l * 0.4, 3 * u), 1.4 * u, 1); });
          if (Math.random() < 0.5) { var a2 = Math.random() * 6.283, l2 = h.scale * rnd(1.2, 2.4); lightning(fctx, h.cx, h.cy, h.cx + Math.cos(a2) * l2, h.cy + Math.sin(a2) * l2, 1.6 * u, 1); } }
        if (h.eff === 'trail' && h.path.length > 2) { var q = h.path, pts = [];
          for (var m = 0; m < q.length; m++) pts.push([q[m][0] + rnd(-1, 1) * 6 * u, q[m][1] + rnd(-1, 1) * 6 * u]);
          drawBolt(fctx, pts, 3 * u, 0.9);
          for (var m2 = 1; m2 < q.length; m2 += 3) { var bb = bolt(q[m2 - 1][0], q[m2 - 1][1], q[m2][0], q[m2][1], h.scale * 0.5, 4 * u); drawBolt(fctx, bb, 1.2 * u, 0.7); } }
        if (h.eff === 'charge' && h.charge > 0.6 && Math.random() < h.charge - 0.45) { var an = Math.random() * 6.283, l = h.scale * rnd(0.8, 1.6);
          drawBolt(fctx, bolt(h.cx, h.cy, h.cx + Math.cos(an) * l, h.cy + Math.sin(an) * l, l * 0.35, 4 * u), 1.4 * u, 0.9); }
      });
      Object.keys(hands).forEach(function (k) { var h = hands[k];
        if (h.eff === 'whips' && h.whips) Object.keys(h.whips).forEach(function (t) { var c3 = h.whips[t];
          drawBolt(fctx, c3.map(function (q) { return [q.x, q.y]; }), 2.6 * u, 0.9); });
        if (h.eff === 'fingerarcs' && h.P) { var ext = h.tips.filter(function (t) { return t[1]; }).map(function (t) { return h.P[t[0]]; });
          for (var e2 = 1; e2 < ext.length; e2++) if (Math.random() < 0.85) { var A1 = ext[e2 - 1], B1 = ext[e2], l3 = Math.hypot(B1.x - A1.x, B1.y - A1.y);
            drawBolt(fctx, bolt(A1.x, A1.y, B1.x, B1.y, l3 * 0.5, 3 * u), 1.5 * u, 1); }
          ext.forEach(function (q) { if (Math.random() < 0.3) drawBolt(fctx, bolt(q.x, q.y, h.cx, h.cy, h.scale * 0.4, 3 * u), 1.1 * u, 0.7); }); }
      });
      if (ballH.present && ballH.ends) ballH.ends.forEach(function (e3) { if (Math.random() < 0.8) lightning(fctx, e3.cx, e3.cy, ballH.cx, ballH.cy, 1.6 * u, 1); });
      if (st._arc) { var A = st._arc[0], B = st._arc[1]; for (var b = 0; b < 3; b++) lightning(fctx, A.cx, A.cy, B.cx, B.cy, (b ? 1.3 : 2.4) * u, 1); }
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(fx, 0, 0);
      // crisp layer: orbs, shields, charge glow, rings, flash
      Object.keys(hands).forEach(function (k) { var h = hands[k];
        if (h.eff === 'orb') orb(ctx, h.cx, h.cy, orbR(h), h.charge, now);
        else if (h.eff === 'charge') { var fl = 0.85 + Math.random() * 0.3; glow(ctx, spr.col[2], h.cx, h.cy, h.scale * (0.8 + h.charge * 1.6) * fl * st.glow / 100, 0.35 + h.charge * 0.5); glow(ctx, spr.core, h.cx, h.cy, h.scale * 0.5 * h.charge, 0.8); }
        else if (h.eff === 'shield') shield(ctx, h, now);
        else if (h.eff === 'beam') { glow(ctx, spr.core, h.tx, h.ty, 22 * u * st.glow / 100, 0.9); glow(ctx, spr.col[2], h.tx, h.ty, 50 * u * st.glow / 100, 0.6); }
        else if (h.eff === 'sparks') glow(ctx, spr.core, h.px, h.py, 16 * u, 0.8);
        else if (h.eff === 'ray' && h.ray) ray(ctx, h.ray, now);
        else if (h.eff === 'frost') glow(ctx, spr.col[2], h.cx + h.hdx * h.scale * 0.6, h.cy + h.hdy * h.scale * 0.6, h.scale * 0.9 * st.glow / 100, 0.7);
      });
      Object.keys(hands).forEach(function (k) { var h = hands[k];
        if (h.eff === 'portal' && h.portalR) portal(ctx, h.cx, h.cy, h.portalR, now);
        else if (h.eff === 'blackhole' && h.bhR) blackhole(ctx, h.cx, h.cy, h.bhR, now);
        else if (h.eff === 'forcefield' && h.ffR) forcefield(ctx, h.cx, h.cy, h.ffR, now);
        else if (h.eff === 'meteor' && h.target) { var tg = h.target; ctx.strokeStyle = rgba(spr.c, 0.35); ctx.lineWidth = 2 * u; ctx.setLineDash([6 * u, 8 * u]);
          ctx.beginPath(); ctx.arc(tg[0], tg[1], 26 * u + Math.sin(now / 120) * 3 * u, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); glow(ctx, spr.core, h.tx, h.ty, 14 * u, 0.7); }
      });
      if (ballH.present) orb(ctx, ballH.cx, ballH.cy, ballH.r, ballH.charge, now);
      meteors.forEach(function (m) { glow(ctx, spr.col[2], m.x, m.y, m.r * 4 * st.glow / 100, 0.8); glow(ctx, spr.core, m.x, m.y, m.r * 1.6, 1); glow(ctx, spr.white, m.x, m.y, m.r * 0.7, 1); });
      shots.forEach(function (s) { orb(ctx, s.x, s.y, s.r, s.charge, now); });
      rings.forEach(function (r) { var a = r.life / r.max; ctx.strokeStyle = rgba(spr.k, 0.9 * a); ctx.lineWidth = r.w * a + 1; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.283); ctx.stroke();
        ctx.strokeStyle = rgba(spr.c, 0.35 * a); ctx.lineWidth = r.w * 3 * a; ctx.stroke(); });
      if (flash > 0.01) { ctx.fillStyle = rgba(spr.c, flash * st.glow / 100); ctx.fillRect(-50, -50, W + 100, H + 100); }
      ctx.globalCompositeOperation = 'source-over';
      // helpers (not in recordings)
      if (!rec) {
        Object.keys(hands).forEach(function (k) { var h = hands[k]; if (!h.present || k === 'mouse' || !h.P) return;
          if (st.skeleton) skeleton(ctx, h.P);
          if (st.labels && h.gesture !== 'none') { var fxn = ballH.present && h.gesture === 'palm' ? 'Energy ball' : FXNAME[st['g_' + h.gesture]] || ''; pill(ctx, GNAME[h.gesture] + (fxn ? ' · ' + fxn : ''), h.P[0].x, Math.min(H - 20 * u, h.P[0].y + 34 * u)); }
        });
        if (stream && noHandSince && now - noHandSince > 1200) pill(ctx, 'Show your hands to the camera', W / 2, H - 40 * u);
      } else {
        var s2 = Math.floor((now - recStart) / 1000); root.querySelector('[data-pw-rec]').textContent = '■ Stop · ' + Math.floor(s2 / 60) + ':' + ('0' + s2 % 60).slice(-2);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    // ---- loop
    function loop() {
      if (!alive) return;
      if (!document.documentElement.contains(root)) { stop(); alive = false; sound.set(0, 0, 0, 0); return; }
      var now = performance.now(), dt = prevT ? Math.min(0.05, (now - prevT) / 1000) : 0.016; prevT = now;
      size();
      if (tracker && stream && video.readyState >= 2 && video.currentTime !== lastVT) {
        lastVT = video.currentTime; var ts = Math.max(now, lastTS + 1); lastTS = ts;
        try {
          var res = tracker.detectForVideo(video, ts), list = [];
          (res.landmarks || []).forEach(function (lm, i) { var hd = res.handedness && res.handedness[i] && res.handedness[i][0]; list.push({ lm: lm, label: hd ? hd.categoryName : 'hand' + i }); });
          process(list, now);
        } catch (e) { console.warn('hand tracking', e); }
      }
      step(dt, now); render(now);
      requestAnimationFrame(loop);
    }

    // ---- camera + tracker
    function loadTracker() {
      if (tracker || loading) return Promise.resolve(tracker);
      loading = true; status('Loading hand tracking (about 20 MB, only the first time)…', 'busy');
      return import(MP + '/vision_bundle.mjs').then(function (m) {
        return m.FilesetResolver.forVisionTasks(MP + '/wasm').then(function (fs) {
          var o = function (d) { return { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numHands: st.hands, minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.55, minTrackingConfidence: 0.5 }; };
          return m.HandLandmarker.createFromOptions(fs, o('GPU')).catch(function () { return m.HandLandmarker.createFromOptions(fs, o('CPU')); });
        });
      }).then(function (t) { tracker = t; loading = false; return t; }, function (e) { loading = false; throw e; });
    }
    function start() {
      if (stream) return;
      if (st.sound) sound.init();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status('This browser cannot use the camera here. Try Chrome, Edge, Safari or Firefox over https.', 'err'); return; }
      startBtns.forEach(function (b) { b.disabled = true; }); status('Asking for the camera…', 'busy');
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then(function (s) {
        stream = s; video.srcObject = s; video.muted = true;
        return video.play().then(function () { if (video.videoWidth) setAspect(video.videoWidth / video.videoHeight); return loadTracker(); });
      }).then(function () {
        root.classList.add('is--live'); noHandSince = performance.now();
        status('Camera on. Open your palm, make a fist, or point. Try both hands open.', 'ok');
      }).catch(function (e) {
        var n = e && e.name; if (stream) stop();
        status(n === 'NotAllowedError' ? 'The camera is blocked. Allow it from the camera icon in the address bar, then press Start camera again.'
          : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'No camera was found. You can still press and hold on the board, then fling.'
          : n === 'NotReadableError' ? 'The camera is busy in another app. Close that app, then try again.'
          : 'Hand tracking could not load (' + (e && e.message || n || 'unknown error') + '). Check your connection and try again.', 'err');
      }).then(function () { startBtns.forEach(function (b) { b.disabled = false; }); sync(); });
    }
    function stop() {
      if (rec) toggleRec();
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      stream = null; video.srcObject = null; root.classList.remove('is--live');
      Object.keys(hands).forEach(function (k) { if (k !== 'mouse') hands[k].present = false; });
      status('Camera off. Press and hold on the board to charge an orb, then fling it.', ''); sync();
    }

    // ---- mouse / touch: press and hold to charge an orb, fling to throw it
    function at(e) { var r = cv.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H); return { x: (e.clientX - r.left - (r.width - W * s) / 2) / s, y: (e.clientY - r.top - (r.height - H * s) / 2) / s }; }
    var mouseId = null;
    cv.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return; if (st.sound) sound.init();
      cv.setPointerCapture(e.pointerId); mouseId = e.pointerId; root.classList.add('is--drawn');
      var p = at(e), h = handState('mouse'); h.forced = 'orb'; h.present = true; h.scale = W * 0.07; h.cx = p.x; h.cy = p.y; h.hist = [{ x: p.x, y: p.y, t: performance.now() }];
      e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) {
      if (mouseId !== e.pointerId) return; var p = at(e), h = hands.mouse, now = performance.now();
      h.cx = p.x; h.cy = p.y; h.hist.push({ x: p.x, y: p.y, t: now }); while (h.hist.length > 2 && now - h.hist[0].t > 120) h.hist.shift();
    });
    function up(e) { if (mouseId !== e.pointerId) return; mouseId = null; var h = hands.mouse, now = performance.now(); if (h) { while (h.hist.length > 2 && now - h.hist[0].t > 120) h.hist.shift(); h.present = false; } }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    // ---- saving
    function download(blob, name) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }
    function savePng() { cv.toBlob(function (b) { download(b, 'hand-powers.png'); status('Saved hand-powers.png', 'ok'); }, 'image/png'); }
    function toggleRec() {
      var b = root.querySelector('[data-pw-rec]');
      if (rec) { rec.stop(); return; }
      if (!window.MediaRecorder || !cv.captureStream) { status('This browser cannot record the board. Try Chrome or Edge.', 'err'); return; }
      var s = cv.captureStream(30);
      if (st.sound) { sound.init(); if (sound.dest) sound.dest.stream.getAudioTracks().forEach(function (t) { s.addTrack(t); }); }
      var types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'], type = '';
      for (var i = 0; i < types.length; i++) if (MediaRecorder.isTypeSupported(types[i])) { type = types[i]; break; }
      var chunks = [], r = new MediaRecorder(s, type ? { mimeType: type, videoBitsPerSecond: 10e6 } : undefined);
      r.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      r.onstop = function () { var mt = r.mimeType || type || 'video/webm', ext = /mp4/.test(mt) ? 'mp4' : 'webm';
        download(new Blob(chunks, { type: mt }), 'hand-powers.' + ext); rec = null; b.textContent = '● Record video'; b.classList.remove('is--on'); status('Saved hand-powers.' + ext, 'ok'); };
      rec = r; recStart = performance.now(); r.start(500); b.classList.add('is--on');
    }

    // ---- controls
    function sync() {
      root.querySelectorAll('[data-pw-opt]').forEach(function (el) { var k = el.getAttribute('data-pw-opt');
        if (el.type === 'checkbox') el.checked = !!st[k]; else if (document.activeElement !== el) el.value = st[k]; });
      root.querySelectorAll('[data-pw-theme]').forEach(function (el) { el.classList.toggle('is--on', el.getAttribute('data-pw-theme') === st.theme); });
      root.querySelectorAll('[data-pw-style]').forEach(function (el) { el.classList.toggle('is--on', el.getAttribute('data-pw-style') === st.style); });
      root.querySelectorAll('[data-pw-show]').forEach(function (el) { var c = el.getAttribute('data-pw-show').split('='); el.hidden = c[1].split('|').indexOf(String(st[c[0]])) < 0; });
      startBtns.forEach(function (b) { b.hidden = !!stream; }); root.querySelector('[data-pw-stop]').hidden = !stream; root.querySelector('[data-pw-cover]').hidden = !!stream;
    }
    function setStyle(k) { var S = STYLES[k]; if (!S) return; st.style = k; for (var key in S) if (key !== 'theme') st[key] = S[key]; setTheme(S.theme); st.style = k; }
    function setTheme(t) { st.theme = t; if (THEMES[t]) { st.color = THEMES[t][0]; st.core = THEMES[t][1]; } sprites(); }
    root.addEventListener('input', function (e) {
      var el = e.target, k = el.getAttribute('data-pw-opt'); if (!k) return;
      var v = el.type === 'checkbox' ? el.checked : el.value;
      if (NUM.indexOf(k) >= 0) { v = parseFloat(v); if (isNaN(v)) return; var lo = parseFloat(el.min), hi = parseFloat(el.max); if (!isNaN(lo)) v = Math.max(lo, v); if (!isNaN(hi)) v = Math.min(hi, v); }
      st[k] = v;
      if (k === 'style') { setStyle(v); sync(); return; }
      if (/^g_|^twoHand$/.test(k)) st.style = 'custom';
      if (k === 'color') { st.theme = 'custom'; var c = rgb(v); st.core = '#' + c.map(function (x) { return ('0' + Math.round(x + (255 - x) * 0.78).toString(16)).slice(-2); }).join(''); }
      if (k === 'color' || k === 'hueVar') sprites();
      if (k === 'hands' && tracker) tracker.setOptions({ numHands: v });
      if (k === 'sound' && v) sound.init();
      sync();
    });
    root.addEventListener('change', function (e) { if (e.target.getAttribute('data-pw-opt')) sync(); });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-pw-theme')) setTheme(b.getAttribute('data-pw-theme'));
      else if (b.hasAttribute('data-pw-style')) setStyle(b.getAttribute('data-pw-style'));
      else if (b.hasAttribute('data-pw-start')) start();
      else if (b.hasAttribute('data-pw-stop')) stop();
      else if (b.hasAttribute('data-pw-png')) savePng();
      else if (b.hasAttribute('data-pw-rec')) toggleRec();
      else if (b.hasAttribute('data-pw-reset')) { var hs = st.hands; st = JSON.parse(JSON.stringify(DEFAULTS)); st.hands = hs; root._anvState = st; sprites(); }
      else if (b.hasAttribute('data-pw-full')) { var fs = stage.requestFullscreen || stage.webkitRequestFullscreen; if (document.fullscreenElement) document.exitFullscreen(); else if (fs) fs.call(stage); }
      else return;
      sync();
    });
    window.addEventListener('resize', size);
    root.querySelector('[data-pw-cover]').addEventListener('pointerdown', function (e) { if (!e.target.closest('button')) root.classList.add('is--drawn'); });

    // test hooks
    root._anvFeed = function (list, now) { process(list, now == null ? performance.now() : now); };
    root._anvState = st;
    root._anvStats = function () { var e = {}; Object.keys(hands).forEach(function (k) { e[k] = { gesture: hands[k].gesture, eff: hands[k].eff, charge: +hands[k].charge.toFixed(2) }; });
      return { particles: parts.length, shots: shots.length, rings: rings.length, bursts: bursts, launched: launched, arc: !!st._arc, ball: ballH.present ? +ballH.charge.toFixed(2) : 0, meteors: meteors.length, claps: claps, hands: e }; };
    root._anvSize = function () { return [W, H]; };

    sprites(); setAspect(window.innerWidth < 600 ? 3 / 4 : 16 / 9); sync();
    status('Press Start camera and show your hands. No camera? Press and hold on the board, then fling.', '');
    requestAnimationFrame(loop);
  }

  function init() { document.querySelectorAll('[data-pw]:not([data-pw-init])').forEach(function (r) { r.setAttribute('data-pw-init', ''); new Widget(r); }); }
  window.anvPowers = { init: init, _classify: classify, STYLES: STYLES };
  init();
})();
