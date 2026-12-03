/* Anvora phone showcase: a full-screen video (or photo) zooms out into a phone mock-up with a generic
   short-video app interface, on a dark glowing background, while captions appear word by word.
   2D canvas; every size and timing is a precise setting; video files never leave the browser. */
(function () {
  if (window.anvPH) return;
  var FORMATS = { '9x16': [1080, 1920], '16x9': [1920, 1080], '1x1': [1080, 1080], '4x5': [1080, 1350] };
  var FALLBACK = "'Haffer VF', 'Helvetica Neue', Arial, sans-serif";
  function c01(x) { return Math.max(0, Math.min(1, x)); }
  var EASE = {
    smooth: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    expo: function (x) { return x === 1 ? 1 : 1 - Math.pow(2, -10 * x); },
    out: function (x) { return 1 - Math.pow(1 - x, 3); },
    back: function (x) { var c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    linear: function (x) { return x; }
  };
  function rgb(h) { var n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgba(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function rr(x, l, t, w, h, r) { r = Math.max(0, Math.min(r, h / 2, w / 2)); x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }

  function phrases(st) { return String(st.captions || '').split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  // when each phrase starts and ends
  function capTimes(st) {
    var t = st.capStart, out = [];
    phrases(st).forEach(function (p) { var n = p.split(/\s+/).length, inT = n / Math.max(0.5, st.wps); out.push({ text: p, start: t, end: t + inT + st.capHold }); t += inT + st.capHold + st.capGap; });
    return out;
  }
  function total(st) {
    var caps = capTimes(st), capEnd = caps.length ? caps[caps.length - 1].end : 0;
    var zEnd = st.zoomAt + st.zoomDur;
    var body = Math.max(zEnd, capEnd) + st.endHold;
    return body + (st.zoomBack ? st.zoomDur : 0);
  }

  // ---------- interface icons (simple line drawings, drawn in "u" units = 1% of the screen width)
  function icon(x, kind, cx, cy, s, col, lw) {
    x.save(); x.translate(cx, cy); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = lw; x.lineJoin = 'round'; x.lineCap = 'round';
    x.beginPath();
    if (kind === 'heart') { x.translate(0, s * 0.1); x.moveTo(0, s * 0.35); x.bezierCurveTo(-s * 0.9, -s * 0.2, -s * 0.45, -s * 0.85, 0, -s * 0.35); x.bezierCurveTo(s * 0.45, -s * 0.85, s * 0.9, -s * 0.2, 0, s * 0.35); x.stroke(); }
    else if (kind === 'bubble') { x.arc(0, 0, s * 0.45, Math.PI * 0.75, Math.PI * 2.55); x.lineTo(-s * 0.48, s * 0.45); x.closePath(); x.stroke(); }
    else if (kind === 'send') { x.moveTo(-s * 0.5, -s * 0.35); x.lineTo(s * 0.5, -s * 0.45); x.lineTo(-s * 0.05, s * 0.5); x.lineTo(-s * 0.12, -s * 0.05); x.closePath(); x.stroke(); }
    else if (kind === 'dots') { [-1, 0, 1].forEach(function (k) { x.moveTo(k * s * 0.3 + s * 0.07, 0); x.arc(k * s * 0.3, 0, s * 0.07, 0, 7); }); x.fill(); }
    else if (kind === 'camera') { rr(x, -s * 0.48, -s * 0.36, s * 0.96, s * 0.72, s * 0.16); x.stroke(); x.beginPath(); x.arc(0, 0, s * 0.2, 0, 7); x.stroke(); }
    else if (kind === 'home') { x.moveTo(-s * 0.42, -s * 0.05); x.lineTo(0, -s * 0.45); x.lineTo(s * 0.42, -s * 0.05); x.lineTo(s * 0.42, s * 0.42); x.lineTo(-s * 0.42, s * 0.42); x.closePath(); x.stroke(); }
    else if (kind === 'search') { x.arc(-s * 0.06, -s * 0.06, s * 0.32, 0, 7); x.moveTo(s * 0.18, s * 0.18); x.lineTo(s * 0.45, s * 0.45); x.stroke(); }
    else if (kind === 'play') { rr(x, -s * 0.42, -s * 0.42, s * 0.84, s * 0.84, s * 0.2); x.stroke(); x.beginPath(); x.moveTo(-s * 0.12, -s * 0.18); x.lineTo(s * 0.2, 0); x.lineTo(-s * 0.12, s * 0.18); x.closePath(); x.fill(); }
    else if (kind === 'bag') { rr(x, -s * 0.38, -s * 0.22, s * 0.76, s * 0.66, s * 0.1); x.stroke(); x.beginPath(); x.arc(0, -s * 0.22, s * 0.18, Math.PI, 0); x.stroke(); }
    x.restore();
  }
  function ui(x, st, L, T, a) {
    if (a <= 0.01) return;
    var u = L.w / 100, l = L.x, t = L.y, H = L.h, col = 'rgba(255,255,255,' + (0.95 * a) + ')', soft = 'rgba(255,255,255,' + (0.8 * a) + ')', lw = Math.max(1, u * 0.45);
    x.save();
    // soft dark gradient at the bottom so the text stays readable
    var g = x.createLinearGradient(0, t + H * 0.55, 0, t + H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (0.55 * a) + ')');
    x.fillStyle = g; x.fillRect(l, t + H * 0.55, L.w, H * 0.45);
    x.textBaseline = 'middle'; x.textAlign = 'left';
    x.font = '600 ' + (u * 4.4) + 'px ' + FALLBACK; x.fillStyle = col; x.fillText(st.uiTitle, l + u * 6, t + u * 8);
    icon(x, 'camera', l + u * 92, t + u * 8, u * 5.4, col, lw);
    var by = t + H - u * (st.nav ? 31 : 20);
    // side buttons: an even column, each icon with its count tucked underneath, stacked up from just above the username row
    var rail = [['heart', st.likes], ['bubble', st.comments], ['send', st.shares], ['dots', '']];
    var iconS = u * 6.6 * st.railSize / 100, lab = u * 2.8 * st.railSize / 100, gap = u * st.railGap, rx = l + L.w - u * st.railInset;
    var blocks = rail.map(function (r) { var hgt = (r[0] === 'dots' ? iconS * 0.4 : iconS) + (r[1] ? lab * 1.6 : 0); return { r: r, h: hgt }; });
    var y = by + u * 2 - blocks.reduce(function (s, b) { return s + b.h; }, 0) - gap * (blocks.length - 1);
    x.save(); x.shadowColor = 'rgba(0,0,0,' + (0.35 * a) + ')'; x.shadowBlur = u * 1.2;
    blocks.forEach(function (b) {
      var ih = b.r[0] === 'dots' ? iconS * 0.4 : iconS;
      icon(x, b.r[0], rx, y + ih / 2, iconS, col, lw * st.railSize / 100);
      if (b.r[1]) { x.font = '600 ' + lab + 'px ' + FALLBACK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(b.r[1], rx, y + ih + lab * 0.95); x.textAlign = 'left'; }
      y += b.h + gap;
    });
    x.restore();
    x.fillStyle = col; x.beginPath(); x.arc(l + u * 8, by, u * 2.8, 0, 7); x.fill();
    x.font = '600 ' + (u * 3.2) + 'px ' + FALLBACK; x.fillText(st.uiUser, l + u * 13, by);
    x.font = '500 ' + (u * 3) + 'px ' + FALLBACK; x.fillStyle = soft; x.fillText(st.uiCaption, l + u * 5, by + u * 7);
    x.font = '500 ' + (u * 2.6) + 'px ' + FALLBACK; x.fillText(String.fromCharCode(9834) + ' ' + st.uiAudio, l + u * 5, by + u * 13);
    x.fillStyle = rgba(st.uiAccent, a); rr(x, l + u * 89, by + u * 10, u * 6, u * 6, u * 1.2); x.fill();
    if (st.nav) {
      var ny = t + H - u * 7;
      x.fillStyle = 'rgba(0,0,0,' + (0.35 * a) + ')'; x.fillRect(l, ny - u * 6, L.w, u * 13);
      ['home', 'search', 'play', 'bag'].forEach(function (k, i) { icon(x, k, l + u * (10 + i * 20), ny, u * 5.6, col, lw); });
      x.fillStyle = col; x.beginPath(); x.arc(l + u * 90, ny, u * 2.6, 0, 7); x.fill();
    }
    x.restore();
  }

  // ---------- captions: each phrase builds up word by word, then gives way to the next
  function captions(x, st, L, t, a) {
    var caps = capTimes(st), u = L.w / 100, size = u * st.capSize / 10;
    var F = st.font && st.font.font, fam = F ? F.family : FALLBACK, tr = F ? F.track : -0.03;
    var wt = (st.font && st.font.weight) || 400; if (F && window.anvFonts) wt = anvFonts.weight(F, wt);
    caps.forEach(function (c) {
      if (t < c.start || t > c.end + st.capOut) return;
      var out = c01((t - c.end) / Math.max(0.01, st.capOut)), words = c.text.split(/\s+/);
      x.save(); x.font = wt + ' ' + size + 'px ' + fam; if ('letterSpacing' in x) x.letterSpacing = (tr * size) + 'px'; x.textBaseline = 'alphabetic';
      var maxW = L.w * st.capWidth / 100, sp = x.measureText(' ').width, lines = [[]], lw = [0];
      words.forEach(function (w) { var ww = x.measureText(w).width, li = lines.length - 1; if (lines[li].length && lw[li] + sp + ww > maxW) { lines.push([]); lw.push(0); li++; } lw[li] += (lines[li].length ? sp : 0) + ww; lines[li].push({ w: w, ww: ww }); });
      var lh = size * st.capLine / 100, top = L.y + L.h * st.capY / 100 - (lines.length - 1) * lh / 2, idx = 0;
      lines.forEach(function (ln, li) {
        var xx = L.x + L.w / 2 - lw[li] / 2, yy = top + li * lh;
        ln.forEach(function (o) {
          var p = c01((t - (c.start + idx / Math.max(0.5, st.wps))) / Math.max(0.01, st.wordIn)); idx++;
          if (p > 0) {
            var e = EASE.out(p), alpha = e * (1 - out) * a, dy = 0, sc = 1, blur = 0;
            if (st.capFx === 'blur') { blur = (1 - e) * size * 0.22; dy = (1 - e) * size * 0.25; }
            else if (st.capFx === 'rise') dy = (1 - e) * size * 0.6;
            else if (st.capFx === 'pop') sc = 0.6 + 0.4 * EASE.back(p);
            x.save(); x.globalAlpha = alpha; x.translate(xx + o.ww / 2, yy + dy - out * size * 0.2); x.scale(sc, sc);
            if (blur > 0.3 && 'filter' in x) x.filter = 'blur(' + blur.toFixed(1) + 'px)';
            if (st.capShadow) { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = size * 0.25; }
            x.fillStyle = st.capColor; x.fillText(o.w, -o.ww / 2, 0); x.restore();
          }
          xx += o.ww + sp;
        });
      });
      x.restore();
    });
  }

  function background(x, st, W, H) {
    if (st.bg === 'transparent') { x.clearRect(0, 0, W, H); return; }
    var base = st.bg === 'custom' ? st.bgColor : '#121413';
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    if (st.ring > 0) { // soft glowing ring around the phone, like the reference
      var m = Math.min(W, H), g = x.createRadialGradient(W / 2, H / 2, m * 0.2, W / 2, H / 2, m * 0.75);
      var a = 0.22 * st.ring / 100;
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(255,255,255,' + a + ')'); g.addColorStop(0.75, 'rgba(255,255,255,' + (a * 0.25) + ')'); g.addColorStop(1, 'rgba(0,0,0,' + (0.3 * st.ring / 100) + ')');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
  }
  function cover(x, src, sw, sh, l, t, w, h) {
    var k = Math.max(w / sw, h / sh), dw = sw * k, dh = sh * k;
    try { x.drawImage(src, l + (w - dw) / 2, t + (h - dh) / 2, dw, dh); } catch (e) {}
  }

  function draw(x, st, media, t, W, H) {
    background(x, st, W, H);
    var T = total(st), E = EASE[st.ease] || EASE.smooth;
    var z = E(c01((t - st.zoomAt) / Math.max(0.05, st.zoomDur)));
    if (st.zoomBack) z *= 1 - E(c01((t - (T - st.zoomDur)) / Math.max(0.05, st.zoomDur)));
    // phone screen: 9:19.5-ish; at z=0 it covers the whole frame, at z=1 it sits at its final size
    var ar = 9 / 16, fh = H * st.phoneH / 100, fw = fh * ar, fx = W / 2 - fw / 2 + W * st.phoneX / 100, fy = H / 2 - fh / 2 + H * st.phoneY / 100;
    var sk = Math.max(W / fw, H / fh); if (!st.fromFull) sk = 1 + (st.startScale / 100 - 1);
    var k = sk + (1 - sk) * z, w = fw * k, h = fh * k, cx = W / 2 + (fx + fw / 2 - W / 2) * z, cy = H / 2 + (fy + fh / 2 - H / 2) * z;
    var L = { x: cx - w / 2, y: cy - h / 2, w: w, h: h }, rad = fw * st.radius / 100 * (st.fromFull ? z : 1);
    if (st.shadow > 0 && z > 0) { x.save(); x.shadowColor = 'rgba(0,0,0,' + (0.6 * st.shadow / 100 * z) + ')'; x.shadowBlur = fw * 0.12; x.shadowOffsetY = fw * 0.04; x.fillStyle = '#000'; rr(x, L.x, L.y, L.w, L.h, rad); x.fill(); x.restore(); }
    x.save(); rr(x, L.x, L.y, L.w, L.h, rad); x.clip();
    x.fillStyle = '#000'; x.fillRect(L.x, L.y, L.w, L.h);
    cover(x, media.el, media.w, media.h, L.x, L.y, L.w, L.h);
    if (st.ui) ui(x, st, L, t, c01((z - (1 - st.uiFade / 100)) / Math.max(0.01, st.uiFade / 100)));
    captions(x, st, L, t, 1);
    x.restore();
    if (st.border > 0 && z > 0) { rr(x, L.x, L.y, L.w, L.h, rad); x.strokeStyle = 'rgba(255,255,255,' + (st.borderOp / 100 * z) + ')'; x.lineWidth = fw * st.border / 1000; x.stroke(); }
  }

  // ---------- media
  function loadMedia(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file);
      if (/^video\//.test(file.type)) {
        var vd = document.createElement('video'); vd.muted = true; vd.loop = true; vd.playsInline = true; vd.preload = 'auto';
        vd.onloadeddata = function () { ok({ kind: 'video', el: vd, w: vd.videoWidth, h: vd.videoHeight, dur: vd.duration || 1, name: file.name }); };
        vd.onerror = function () { fail(); }; vd.src = url; vd.load();
      } else {
        var img = new Image();
        img.onload = function () {
          var k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url); ok({ kind: 'image', el: c, w: c.width, h: c.height, name: file.name });
        };
        img.onerror = function () { URL.revokeObjectURL(url); fail(); }; img.src = url;
      }
    });
  }
  function sample() { // a simple placeholder "presenter" so the preview works before an upload
    var c = document.createElement('canvas'); c.width = 1080; c.height = 1920; var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#1b0e0c'); g.addColorStop(1, '#2b2a2c'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    var w = x.createLinearGradient(820, 0, 1080, 0); w.addColorStop(0, 'rgba(255,110,80,0)'); w.addColorStop(1, 'rgba(255,120,90,.85)'); x.fillStyle = w; x.fillRect(700, 100, 380, 1100);
    x.fillStyle = '#8d8f93'; x.beginPath(); x.ellipse(540, 1700, 430, 640, 0, Math.PI, 0); x.lineTo(970, 1920); x.lineTo(110, 1920); x.fill();
    x.fillStyle = '#d6a58b'; x.beginPath(); x.ellipse(540, 700, 190, 240, 0, 0, 7); x.fill(); x.fillRect(470, 880, 140, 200);
    x.fillStyle = '#3a2a22'; x.beginPath(); x.ellipse(540, 520, 205, 120, 0, Math.PI, 0); x.fill();
    return { kind: 'image', el: c, w: 1080, h: 1920, name: 'Sample' };
  }
  function seek(vd, t) {
    return new Promise(function (ok) {
      t = vd.duration ? t % vd.duration : 0;
      if (Math.abs(vd.currentTime - t) < 0.001) return ok();
      var done = false; function fin() { if (!done) { done = true; vd.removeEventListener('seeked', fin); ok(); } }
      vd.addEventListener('seeked', fin); vd.currentTime = t; setTimeout(fin, 1500);
    });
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
  function makeFrames(st, media) {
    var f = FORMATS[st.format], c = document.createElement('canvas'); c.width = f[0]; c.height = f[1]; var x = c.getContext('2d');
    return { canvas: c, frame: async function (i, fps) { if (media.kind === 'video') await seek(media.el, i / fps); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none'; draw(x, st, media, i / fps, f[0], f[1]); return c; } };
  }
  async function exportMp4(st, media, onProgress) {
    if (!window.VideoEncoder || !window.VideoFrame) throw new Error('unsupported');
    var f = FORMATS[st.format], w = f[0], h = f[1], fps = st.fps, bitrate = fps > 30 ? 16000000 : 11000000, n = Math.round(total(st) * fps);
    var codec = await pickCodec(w, h, fps, bitrate); if (!codec) throw new Error('codec');
    await loadScript(MUXER_URL, 'Mp4Muxer');
    var F = makeFrames(st, media), failed = null;
    var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory' });
    var enc = new VideoEncoder({ output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); }, error: function (e) { failed = e; } });
    enc.configure({ codec: codec, width: w, height: h, bitrate: bitrate, framerate: fps, avc: { format: 'avc' } });
    for (var i = 0; i < n; i++) {
      if (failed) throw failed;
      var fr = new VideoFrame(await F.frame(i, fps), { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      enc.encode(fr, { keyFrame: i % fps === 0 }); fr.close();
      while (enc.encodeQueueSize > 6) await yieldNow();
      if (i % 4 === 0) { onProgress(i / n); await yieldNow(); }
    }
    await enc.flush(); enc.close(); muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }

  // ---------- widget
  function Widget(root) {
    var cv = root.querySelector('[data-ph-canvas]'), stage = root.querySelector('.anv-ph__stage'), x = cv.getContext('2d');
    var status = root.querySelector('[data-ph-status]'), bar = root.querySelector('[data-ph-progress]'), scrub = root.querySelector('[data-ph-scrub]');
    var st = { format: '9x16', font: null }, media = sample();
    Array.prototype.forEach.call(root.querySelectorAll('[data-ph-opt]'), read);
    function read(el) {
      var k = el.getAttribute('data-ph-opt');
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
    function lenLabel() { root.querySelector('[data-ph-len]').textContent = (Math.round(total(st) * 10) / 10) + ' s'; }
    function showState() {
      stage.classList.toggle('is--alpha', st.bg === 'transparent');
      root.querySelector('.anv-alpha__fmt').hidden = st.bg !== 'transparent';
      root.querySelector('[data-ph-export]').textContent = st.bg === 'transparent' ? 'Download transparent video ↓' : 'Download video (MP4) ↓';
      root.querySelector('[data-ph-bgcustom]').hidden = st.bg !== 'custom';
      root.querySelector('[data-ph-startonly]').hidden = st.fromFull;
    }
    function drawAt(tt) {
      var f = FORMATS[st.format], k = cv.width / f[0];
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, k, 0, 0); x.filter = 'none';
      draw(x, st, media, tt, f[0], f[1]);
    }
    root._anvDraw = drawAt;
    function tick() {
      if (!cv.isConnected) return;
      var now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      var T = total(st) + 0.4;
      if (playing) { t = (t + dt) % T; scrub.value = Math.round(t / T * 1000); }
      drawAt(t); requestAnimationFrame(tick);
    }
    size(); lenLabel(); showState(); requestAnimationFrame(tick);
    window.addEventListener('resize', size);
    var fontEl = root.querySelector('[data-font]');
    if (fontEl) loadScript('/js/anvora-fonts.js?v=0f7895bd', 'anvFonts').then(function () { anvFonts.bind(fontEl, 'dmsans', function (v) { st.font = v; }); });

    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el === scrub) { playing = false; root.querySelector('[data-ph-play]').textContent = 'Play'; t = el.value / 1000 * (total(st) + 0.4); return; }
      var k = el.getAttribute('data-ph-opt'); if (!k) return;
      read(el);
      Array.prototype.forEach.call(root.querySelectorAll('[data-ph-opt="' + k + '"]'), function (o) { if (o !== el && o.type !== 'checkbox') o.value = el.value; });
      lenLabel(); showState();
    });
    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.hasAttribute('data-ph-format')) { st.format = el.value; size(); }
      if (el.hasAttribute('data-ph-file') && el.files[0]) use(el.files[0]);
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-ph-play')) { playing = !playing; b.textContent = playing ? 'Pause' : 'Play'; last = 0; if (media.kind === 'video') playing ? media.el.play().catch(function () {}) : media.el.pause(); }
      if (b.hasAttribute('data-ph-replay')) { t = 0; playing = true; root.querySelector('[data-ph-play]').textContent = 'Pause'; if (media.kind === 'video') { media.el.currentTime = 0; media.el.play().catch(function () {}); } }
      if (b.hasAttribute('data-ph-sample')) { if (media.kind === 'video') media.el.pause(); media = sample(); setThumb(); status.textContent = 'Back to the sample picture.'; }
      if (b.hasAttribute('data-ph-export')) doExport(b);
    });
    var drop = root.querySelector('[data-ph-drop]');
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is--over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is--over'); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('is--over'); var f = e.dataTransfer.files[0]; if (f) use(f); });
    function setThumb() {
      var im = drop.querySelector('img'), c = document.createElement('canvas'); c.width = 180; c.height = Math.round(180 * media.h / media.w);
      try { c.getContext('2d').drawImage(media.el, 0, 0, c.width, c.height); im.src = c.toDataURL('image/jpeg', 0.7); } catch (e) {}
      drop.classList.add('has--img'); drop.querySelector('[data-ph-name]').textContent = (media.kind === 'video' ? '▶ ' : '') + media.name;
    }
    setThumb();
    function use(file) {
      status.textContent = 'Opening ' + file.name + '…';
      loadMedia(file).then(function (m) {
        if (media.kind === 'video') { media.el.pause(); URL.revokeObjectURL(media.el.src); }
        media = m; setThumb();
        if (m.kind === 'video') { m.el.currentTime = 0; m.el.play().catch(function () {}); status.textContent = 'Video added (' + Math.round(m.dur * 10) / 10 + ' s). It plays inside the phone; the download is silent, so add your audio in your editor.'; }
        else status.textContent = 'Photo added.';
      }, function () { status.textContent = 'That file couldn’t be opened. Please choose an MP4 or WebM video, or a JPG, PNG or WebP photo.'; });
    }

    function doExport(b) {
      if (b.disabled) return;
      var label = b.textContent, f = FORMATS[st.format], t0 = performance.now(), snap = Object.assign({}, st), secs = Math.round(total(snap) * 100) / 100;
      b.disabled = true; playing = false; if (media.kind === 'video') media.el.pause();
      function restore() { b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; playing = true; root.querySelector('[data-ph-play]').textContent = 'Pause'; if (media.kind === 'video') media.el.play().catch(function () {}); }
      if (snap.bg === 'transparent') {
        var kind = root.querySelector('[data-alpha-format]').value, F;
        status.textContent = kind === 'png' ? 'Saving every frame as a transparent PNG (30 per second)…' : 'Making a transparent WebM video (30 fps)…';
        loadScript('/js/anvora-export.js?v=f3731377', 'anvExport').then(function () {
          F = makeFrames(snap, media);
          return anvExport.run({ kind: kind, w: f[0], h: f[1], seconds: secs, prefix: 'anvora-phone', render: function () { return F.canvas; }, before: function (i, fps) { return F.frame(i, fps); },
            onProgress: function (p) { b.textContent = 'Making transparent file… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; } });
        }).then(function (res) {
          saveBlob(res.blob, 'anvora-phone-' + snap.format + '-transparent.' + res.ext);
          status.textContent = 'Saved a transparent ' + (res.ext === 'zip' ? 'PNG sequence (ZIP)' : 'WebM') + ': ' + secs + ' s at 30 fps, ' + Math.round(res.blob.size / 1048576 * 10) / 10 + ' MB.';
        }, function (e) {
          status.textContent = (e && /webm-unsupported/.test(e.message)) ? 'This browser can’t make transparent WebM videos. Choose “PNG frames (.zip)” instead.' : 'Couldn’t make the transparent file. Please try “PNG frames (.zip)” or the latest Chrome.';
        }).then(restore);
        return;
      }
      b.textContent = 'Making video… 0%'; status.textContent = 'Drawing every frame at ' + f[0] + '×' + f[1] + ', ' + snap.fps + ' fps…';
      exportMp4(snap, media, function (p) { b.textContent = 'Making video… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; })
        .then(function (blob) {
          saveBlob(blob, 'anvora-phone-' + snap.format + '.mp4');
          status.textContent = 'Saved: ' + secs + ' s, ' + f[0] + '×' + f[1] + ', ' + snap.fps + ' fps, ' + Math.round(blob.size / 1048576 * 10) / 10 + ' MB. Made in ' + Math.round((performance.now() - t0) / 1000) + ' s. No sound: add your audio in your editor.';
        }, function () { status.textContent = 'This browser can’t make MP4 videos here. Please use the latest Chrome or Edge on a computer.'; })
        .then(restore);
    }
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-ph]:not([data-ph-init])'), function (el) { el.setAttribute('data-ph-init', '1'); Widget(el); }); }
  window.anvPH = { init: init, draw: draw };
  init();
})();
