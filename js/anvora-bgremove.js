/* Anvora video background remover: cut the background out of a video right in the browser.
   Two methods: an AI person cut-out (Google MediaPipe image segmenter, runs on the device) and a colour key
   for green/blue screens or any plain background. Preview live, then download a transparent video
   (WebM with alpha or PNG frames) or an MP4 on a new background. The video never leaves the device. */
(function () {
  if (window.anvBG) return;
  var MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/';
  var MODELS = {
    best: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
    fast: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite'
  };
  var MUXER_URL = 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.min.js';
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function rgb(h) { var n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function toHex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
  function loadScript(url, global) {
    if (window[global]) return Promise.resolve();
    return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = url; s.onload = function () { window[global] ? ok() : fail(new Error('load')); }; s.onerror = fail; document.head.appendChild(s); });
  }
  var chan = window.MessageChannel ? new MessageChannel() : null, waiting = [];
  if (chan) chan.port1.onmessage = function () { var f = waiting.shift(); if (f) f(); };
  function yieldNow() { return new Promise(function (r) { if (chan) { waiting.push(r); chan.port2.postMessage(0); } else setTimeout(r, 0); }); }
  function saveBlob(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  }
  function seek(vd, t) {
    return new Promise(function (ok) {
      if (Math.abs(vd.currentTime - t) < 0.0005 && vd.readyState >= 2) return ok();
      var done = false; function fin() { if (!done) { done = true; vd.removeEventListener('seeked', fin); ok(); } }
      vd.addEventListener('seeked', fin); vd.currentTime = t; setTimeout(fin, 2000);
    });
  }

  // ---------- AI segmenter (loaded once, on first use)
  var segs = {}, segTs = 0;
  function segmenter(kind) {
    if (segs[kind]) return segs[kind];
    segs[kind] = import(MP + 'vision_bundle.mjs').then(function (v) {
      return v.FilesetResolver.forVisionTasks(MP + 'wasm').then(function (fs) {
        function make(delegate) {
          return v.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: MODELS[kind], delegate: delegate }, runningMode: 'VIDEO', outputCategoryMask: false, outputConfidenceMasks: true });
        }
        return make('GPU').catch(function () { return make('CPU'); });
      });
    });
    segs[kind].catch(function () { delete segs[kind]; });
    return segs[kind];
  }
  // person probability (0..1) for each pixel of `src`, at src size
  function personMask(seg, kind, src) {
    var out = null;
    segTs += 33.4;   // the segmenter needs strictly increasing timestamps
    seg.segmentForVideo(src, segTs, function (r) {
      var m = r.confidenceMasks, w = m[0].width, h = m[0].height, a = m[0].getAsFloat32Array(), p = new Float32Array(w * h);
      if (kind === 'best' && m.length > 1) { for (var i = 0; i < p.length; i++) p[i] = 1 - a[i]; }   // multiclass: index 0 is background
      else { for (var j = 0; j < p.length; j++) p[j] = a[j]; }                                   // selfie: index 0 is the person
      out = { w: w, h: h, p: p };
    });
    return out;
  }

  // ---------- one frame: video frame → cut-out on the chosen background
  function Processor() {
    var work = document.createElement('canvas'), wx = work.getContext('2d', { willReadFrequently: true });
    var mc = document.createElement('canvas'), mx = mc.getContext('2d', { willReadFrequently: true });
    var big = document.createElement('canvas'), bx = big.getContext('2d', { willReadFrequently: true });
    var prev = null;
    function smooth(e0, e1, x) { var t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
    return {
      reset: function () { prev = null; },
      // returns a canvas (out) drawn at W×H
      frame: function (st, seg, video, out, W, H, bgImg) {
        var ox = out.getContext('2d');
        work.width = W; work.height = H; wx.drawImage(video, 0, 0, W, H);
        var img = wx.getImageData(0, 0, W, H), d = img.data, n = W * H, alpha = new Float32Array(n);
        if (st.method === 'ai' && seg) {
          // segment a smaller copy (fast), then scale the mask up smoothly and feather it
          var k = Math.min(1, 640 / Math.max(W, H)), sw = Math.max(16, Math.round(W * k)), sh = Math.max(16, Math.round(H * k));
          mc.width = sw; mc.height = sh; mx.drawImage(video, 0, 0, sw, sh);
          var m = personMask(seg, st.model, mc);
          if (m) {
            if (st.temporal > 0 && prev && prev.length === m.p.length) { var tk = st.temporal / 100 * 0.85; for (var q = 0; q < m.p.length; q++) m.p[q] = prev[q] * tk + m.p[q] * (1 - tk); }
            prev = m.p;
            var mi = mx.createImageData(m.w, m.h);
            for (var z = 0, zi = 0; z < m.p.length; z++, zi += 4) { var g = m.p[z] * 255; mi.data[zi] = mi.data[zi + 1] = mi.data[zi + 2] = g; mi.data[zi + 3] = 255; }
            mc.width = m.w; mc.height = m.h; mx.putImageData(mi, 0, 0);
            big.width = W; big.height = H; bx.filter = st.feather > 0 ? 'blur(' + (st.feather * W / 1080) + 'px)' : 'none'; bx.imageSmoothingQuality = 'high';
            bx.drawImage(mc, 0, 0, W, H); bx.filter = 'none';
            var md = bx.getImageData(0, 0, W, H).data, mid = 0.5 - st.grow / 200, soft = Math.max(0.01, st.softness / 100 * 0.5);
            for (var i = 0, j = 0; i < n; i++, j += 4) alpha[i] = smooth(mid - soft, mid + soft, md[j] / 255);
          }
        } else {
          // colour key: distance from the key colour in chroma (CbCr), so lighting changes matter less
          var kc = rgb(st.key), kcb = -0.1687 * kc[0] - 0.3313 * kc[1] + 0.5 * kc[2], kcr = 0.5 * kc[0] - 0.4187 * kc[1] - 0.0813 * kc[2];
          var tol = st.tolerance / 100 * 120, sft = Math.max(1, st.keySoft / 100 * 120), spill = st.spill / 100;
          var dom = kc[1] >= kc[0] && kc[1] >= kc[2] ? 1 : kc[2] >= kc[0] ? 2 : 0;
          for (var p = 0, b = 0; p < n; p++, b += 4) {
            var r = d[b], gg = d[b + 1], bb = d[b + 2];
            var cb = -0.1687 * r - 0.3313 * gg + 0.5 * bb, cr = 0.5 * r - 0.4187 * gg - 0.0813 * bb;
            var dist = Math.sqrt((cb - kcb) * (cb - kcb) + (cr - kcr) * (cr - kcr));
            alpha[p] = clamp((dist - tol) / sft, 0, 1);
            if (spill > 0) {   // pull the key colour out of edges and reflections
              var others = dom === 1 ? Math.max(r, bb) : dom === 2 ? Math.max(r, gg) : Math.max(gg, bb), ch = dom === 1 ? gg : dom === 2 ? bb : r;
              if (ch > others) { var v = ch - (ch - others) * spill; if (dom === 1) d[b + 1] = v; else if (dom === 2) d[b + 2] = v; else d[b] = v; }
            }
          }
          if (st.grow !== 0 || st.feather > 0) {   // tidy the key edge with the same grow / feather controls
            var kci = wx.createImageData(W, H);
            for (var a2 = 0, a4 = 0; a2 < n; a2++, a4 += 4) { var gv = alpha[a2] * 255; kci.data[a4] = kci.data[a4 + 1] = kci.data[a4 + 2] = gv; kci.data[a4 + 3] = 255; }
            mc.width = W; mc.height = H; mx.putImageData(kci, 0, 0);
            big.width = W; big.height = H; bx.filter = st.feather > 0 ? 'blur(' + (st.feather * W / 1080) + 'px)' : 'none'; bx.drawImage(mc, 0, 0); bx.filter = 'none';
            var kd = bx.getImageData(0, 0, W, H).data, mid2 = 0.5 - st.grow / 200;
            for (var a3 = 0, a5 = 0; a3 < n; a3++, a5 += 4) alpha[a3] = smooth(mid2 - 0.25, mid2 + 0.25, kd[a5] / 255);
          }
        }
        // write the cut-out (or the mask / original, for the preview views)
        if (st.view === 'original') { ox.clearRect(0, 0, W, H); ox.drawImage(work, 0, 0); return out; }
        for (var s = 0, t = 0; s < n; s++, t += 4) {
          if (st.view === 'mask') { var mv = alpha[s] * 255; d[t] = d[t + 1] = d[t + 2] = mv; d[t + 3] = 255; }
          else d[t + 3] = Math.round(alpha[s] * d[t + 3]);
        }
        wx.putImageData(img, 0, 0);
        ox.clearRect(0, 0, W, H);
        if (st.view !== 'mask') {
          if (st.bg === 'colour') { ox.fillStyle = st.bgColour; ox.fillRect(0, 0, W, H); }
          else if (st.bg === 'blur') { ox.save(); ox.filter = 'blur(' + Math.round(W / 60) + 'px) brightness(.9)'; ox.drawImage(video, -W * 0.03, -H * 0.03, W * 1.06, H * 1.06); ox.restore(); }
          else if (st.bg === 'image' && bgImg) { var kk = Math.max(W / bgImg.width, H / bgImg.height); ox.drawImage(bgImg, (W - bgImg.width * kk) / 2, (H - bgImg.height * kk) / 2, bgImg.width * kk, bgImg.height * kk); }
        }
        ox.drawImage(work, 0, 0);
        return out;
      }
    };
  }

  async function pickCodec(w, h, fps, bitrate) {
    var list = ['avc1.640033', 'avc1.64002A', 'avc1.4D0033', 'avc1.4D002A', 'avc1.640028'];
    for (var i = 0; i < list.length; i++) { try { var s = await VideoEncoder.isConfigSupported({ codec: list[i], width: w, height: h, bitrate: bitrate, framerate: fps }); if (s.supported) return list[i]; } catch (e) {} }
    return null;
  }

  // ---------- widget
  function Widget(root) {
    var cv = root.querySelector('[data-bg-canvas]'), stage = root.querySelector('.anv-bgr__stage'), empty = root.querySelector('[data-bg-empty]');
    var status = root.querySelector('[data-bg-status]'), bar = root.querySelector('[data-bg-progress]'), scrub = root.querySelector('[data-bg-scrub]');
    var st = { method: 'ai', view: 'result' }, video = null, name = 'video', bgImg = null, seg = null, proc = Processor(), busy = false, lastT = -1;
    Array.prototype.forEach.call(root.querySelectorAll('[data-bg-opt]'), read);
    function read(el) {
      var k = el.getAttribute('data-bg-opt');
      if (el.type === 'checkbox') st[k] = el.checked;
      else if (el.type === 'range' || el.type === 'number' || el.hasAttribute('data-num')) st[k] = parseFloat(el.value);
      else st[k] = el.value;
    }
    function previewSize() {
      if (!video) return [640, 360];
      var k = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
      return [Math.max(2, Math.round(video.videoWidth * k / 2) * 2), Math.max(2, Math.round(video.videoHeight * k / 2) * 2)];
    }
    function showState() {
      Array.prototype.forEach.call(root.querySelectorAll('[data-bg-only]'), function (el) { el.hidden = el.getAttribute('data-bg-only') !== st.method; });
      root.querySelector('[data-bg-colourrow]').hidden = st.bg !== 'colour';
      root.querySelector('[data-bg-imagerow]').hidden = st.bg !== 'image';
      var clear = st.bg === 'transparent';
      root.querySelector('.anv-alpha__fmt').hidden = !clear;
      stage.classList.toggle('is--alpha', clear || st.view === 'result' && st.bg === 'transparent');
      root.querySelector('[data-bg-export]').textContent = clear ? 'Download transparent video ↓' : 'Download video (MP4) ↓';
      root.querySelector('[data-bg-export]').disabled = !video;
    }
    function ensureSeg() {
      if (st.method !== 'ai') return Promise.resolve(null);
      if (seg && seg.kind === st.model) return Promise.resolve(seg.s);
      status.textContent = 'Loading the AI model (once, a few MB)…';
      return segmenter(st.model).then(function (s) { seg = { kind: st.model, s: s }; proc.reset(); status.textContent = 'AI model ready. It runs on your device; your video is not uploaded.'; return s; },
        function () { status.textContent = 'The AI model couldn’t load. Check your internet connection, or use the colour key instead.'; return null; });
    }
    function render(force) {
      if (!video || busy || video.readyState < 2) return;
      if (!force && video.currentTime === lastT) return;
      lastT = video.currentTime;
      var sz = previewSize();
      if (cv.width !== sz[0] || cv.height !== sz[1]) { cv.width = sz[0]; cv.height = sz[1]; stage.style.aspectRatio = sz[0] + ' / ' + sz[1]; }
      try { proc.frame(st, seg && st.method === 'ai' ? seg.s : null, video, cv, sz[0], sz[1], bgImg); } catch (e) { status.textContent = 'Couldn’t process this frame: ' + e.message; }
    }
    function loop() {
      if (!cv.isConnected) return;
      if (video && !busy) {
        render(false);
        var a = st.start || 0, b = st.end > a ? Math.min(st.end, video.duration) : video.duration;
        if (!video.paused && video.currentTime >= b - 0.03) video.currentTime = a;
        if (video.duration) scrub.value = Math.round(video.currentTime / video.duration * 1000);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    function useVideo(file) {
      if (!/^video\//.test(file.type)) { status.textContent = 'Please choose a video file (MP4, WebM or MOV).'; return; }
      if (video) { video.pause(); URL.revokeObjectURL(video.src); }
      var v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = false;
      v.onloadeddata = function () {
        video = v; name = file.name.replace(/\.[^.]+$/, ''); proc.reset(); lastT = -1;
        empty.hidden = true; cv.hidden = false;
        var endIn = root.querySelectorAll('[data-bg-opt="end"]');
        Array.prototype.forEach.call(endIn, function (el) { el.max = Math.ceil(v.duration * 100) / 100; el.value = Math.round(v.duration * 100) / 100; });
        Array.prototype.forEach.call(root.querySelectorAll('[data-bg-opt="start"]'), function (el) { el.max = Math.ceil(v.duration * 100) / 100; });
        st.end = Math.round(v.duration * 100) / 100; st.start = 0;
        root.querySelector('[data-bg-name]').textContent = file.name + ' · ' + v.videoWidth + '×' + v.videoHeight + ' · ' + (Math.round(v.duration * 10) / 10) + ' s';
        showState(); lenLabel();
        ensureSeg().then(function () { v.play().catch(function () {}); render(true); });
      };
      v.onerror = function () { status.textContent = 'That video couldn’t be opened in this browser. Try an MP4 (H.264) file.'; };
      v.src = URL.createObjectURL(file); v.load();
    }
    function lenLabel() {
      var el = root.querySelector('[data-bg-len]'); if (!video) { el.textContent = '–'; return; }
      var a = st.start || 0, b = st.end > a ? Math.min(st.end, video.duration) : video.duration;
      el.textContent = (Math.round((b - a) * 10) / 10) + ' s';
    }
    var drop = root.querySelector('[data-bg-drop]');
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is--over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is--over'); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('is--over'); var f = e.dataTransfer.files[0]; if (f) useVideo(f); });

    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el === scrub) { if (video && video.duration) { video.pause(); root.querySelector('[data-bg-play]').textContent = 'Play'; video.currentTime = el.value / 1000 * video.duration; } return; }
      var k = el.getAttribute('data-bg-opt'); if (!k) return;
      read(el);
      Array.prototype.forEach.call(root.querySelectorAll('[data-bg-opt="' + k + '"]'), function (o) { if (o !== el && o.type !== 'checkbox') o.value = el.value; });
      if (k === 'model') ensureSeg().then(function () { render(true); });
      if (k === 'start' || k === 'end') lenLabel();
      showState(); render(true);
    });
    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.hasAttribute('data-bg-file') && el.files[0]) useVideo(el.files[0]);
      if (el.hasAttribute('data-bg-bgfile') && el.files[0]) {
        var img = new Image(), u = URL.createObjectURL(el.files[0]);
        img.onload = function () { bgImg = img; render(true); }; img.src = u;
      }
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      var pk = b.getAttribute('data-bg-pick');
      if (pk) {
        var gv = pk.split(':');
        Array.prototype.forEach.call(root.querySelectorAll('[data-bg-pick^="' + gv[0] + ':"]'), function (o) { o.classList.toggle('is--on', o === b); });
        st[gv[0]] = gv[1]; showState();
        if (gv[0] === 'method') ensureSeg().then(function () { proc.reset(); render(true); }); else render(true);
        return;
      }
      if (b.hasAttribute('data-bg-play') && video) { if (video.paused) { video.play().catch(function () {}); b.textContent = 'Pause'; } else { video.pause(); b.textContent = 'Play'; } }
      if (b.hasAttribute('data-bg-autokey') && video) autoKey();
      if (b.hasAttribute('data-bg-export')) doExport(b);
    });
    // click the preview (in colour-key mode) to pick the key colour from the video
    cv.addEventListener('click', function (e) {
      if (!video || st.method !== 'key') return;
      var r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * cv.width), y = Math.floor((e.clientY - r.top) / r.height * cv.height);
      var c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; var cx = c.getContext('2d'); cx.drawImage(video, 0, 0, c.width, c.height);
      var px = cx.getImageData(Math.max(0, x - 2), Math.max(0, y - 2), 5, 5).data, s = [0, 0, 0];
      for (var i = 0; i < px.length; i += 4) { s[0] += px[i]; s[1] += px[i + 1]; s[2] += px[i + 2]; }
      setKey(toHex(s.map(function (v) { return v / (px.length / 4); })));
    });
    function setKey(h) { st.key = h; Array.prototype.forEach.call(root.querySelectorAll('[data-bg-opt="key"]'), function (o) { o.value = h; }); status.textContent = 'Key colour set to ' + h + '.'; render(true); }
    function autoKey() {   // average of the frame's edges = the backdrop colour in most green-screen shots
      var c = document.createElement('canvas'), w = 160, h = Math.round(160 * video.videoHeight / video.videoWidth); c.width = w; c.height = h;
      var x = c.getContext('2d'); x.drawImage(video, 0, 0, w, h); var d = x.getImageData(0, 0, w, h).data, s = [0, 0, 0], n = 0;
      for (var y = 0; y < h; y++) for (var xx = 0; xx < w; xx++) { if (y > 4 && y < h - 5 && xx > 4 && xx < w - 5) continue; var i = (y * w + xx) * 4; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; }
      setKey(toHex(s.map(function (v) { return v / n; })));
    }

    // ---------- export: every frame, in order, from the trimmed range
    function exportSize() {
      var w = video.videoWidth, h = video.videoHeight, cap = { original: 1920, '1080': 1080, '720': 720 }[st.out] || 1920;
      var shortSide = Math.min(w, h), k = st.out === 'original' ? Math.min(1, 1920 / Math.max(w, h)) : Math.min(1, cap / shortSide);
      return [Math.max(2, Math.round(w * k / 2) * 2), Math.max(2, Math.round(h * k / 2) * 2)];
    }
    async function doExport(b) {
      if (!video || b.disabled) return;
      var label = b.textContent, t0 = performance.now(), snap = Object.assign({}, st, { view: 'result' }), size = exportSize(), W = size[0], H = size[1];
      var a = snap.start || 0, e = snap.end > a ? Math.min(snap.end, video.duration) : video.duration, fps = snap.fps, total = Math.max(1, Math.round((e - a) * fps));
      var s = await ensureSeg(); if (snap.method === 'ai' && !s) return;
      busy = true; b.disabled = true; video.pause(); root.querySelector('[data-bg-play]').textContent = 'Play';
      var out = document.createElement('canvas'); out.width = W; out.height = H; var P = Processor();
      async function frameAt(i, f) { f = f || fps; await seek(video, Math.min(e - 0.001, a + (i + 0.5) / f)); P.frame(snap, s, video, out, W, H, bgImg); return out; }
      function progress(p) { b.textContent = 'Removing background… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; }
      try {
        if (snap.bg === 'transparent') {
          var kind = root.querySelector('[data-alpha-format]').value;
          status.textContent = kind === 'png' ? 'Saving every frame as a transparent PNG…' : 'Making a transparent WebM video…';
          await loadScript('/js/anvora-export.js?v=f3731377', 'anvExport');
          var res = await anvExport.run({ kind: kind, w: W, h: H, seconds: (e - a), prefix: name + '-cutout', render: function () { return out; },
            before: function (i, f) { return frameAt(i, f); }, onProgress: progress });
          saveBlob(res.blob, name + '-no-background.' + res.ext);
          status.textContent = 'Saved ' + (res.ext === 'zip' ? res.frames + ' transparent PNG frames' : 'a transparent WebM') + ' (' + W + '×' + H + ', ' + res.fps + ' fps, ' + Math.round(res.blob.size / 1048576 * 10) / 10 + ' MB) in ' + Math.round((performance.now() - t0) / 1000) + ' s. No sound: add the audio back in your editor.';
        } else {
          if (!window.VideoEncoder || !window.VideoFrame) throw new Error('unsupported');
          var bitrate = Math.round(W * H * fps * 0.18), codec = await pickCodec(W, H, fps, bitrate); if (!codec) throw new Error('codec');
          await loadScript(MUXER_URL, 'Mp4Muxer');
          var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: fps }, fastStart: 'in-memory' }), failed = null;
          var enc = new VideoEncoder({ output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); }, error: function (er) { failed = er; } });
          enc.configure({ codec: codec, width: W, height: H, bitrate: bitrate, framerate: fps, avc: { format: 'avc' } });
          status.textContent = 'Removing the background from every frame (' + W + '×' + H + ', ' + fps + ' fps)…';
          for (var i = 0; i < total; i++) {
            if (failed) throw failed;
            var fr = new VideoFrame(await frameAt(i), { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
            enc.encode(fr, { keyFrame: i % fps === 0 }); fr.close();
            while (enc.encodeQueueSize > 4) await yieldNow();
            if (i % 3 === 0) { progress(i / total); await yieldNow(); }
          }
          await enc.flush(); enc.close(); muxer.finalize();
          var blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
          saveBlob(blob, name + '-new-background.mp4');
          status.textContent = 'Saved an MP4 (' + W + '×' + H + ', ' + fps + ' fps, ' + Math.round(blob.size / 1048576 * 10) / 10 + ' MB) in ' + Math.round((performance.now() - t0) / 1000) + ' s. No sound: add the audio back in your editor.';
        }
      } catch (err) {
        status.textContent = (err && /webm-unsupported/.test(err.message)) ? 'This browser can’t make transparent WebM videos. Choose “PNG frames (.zip)” instead.'
          : (err && /unsupported|codec/.test(err.message)) ? 'This browser can’t make MP4 videos here. Please use the latest Chrome or Edge on a computer.'
          : 'Something went wrong while making the video: ' + (err && err.message ? err.message : err);
      }
      busy = false; b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; lastT = -1; render(true);
    }
    showState(); lenLabel();
    root._anvUse = useVideo;   // lets tests feed a file
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-bgr]:not([data-bgr-init])'), function (el) { el.setAttribute('data-bgr-init', '1'); Widget(el); }); }
  window.anvBG = { init: init };
  init();
})();
