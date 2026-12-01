/* Anvora pixel bloom transition: a ragged ring of glowing mosaic blocks spreads out from a point and
   swaps photo/video 1 for photo/video 2 (and optionally back again), the way SaaS product videos cut
   between scenes. WebGL shader; photos and videos never leave the browser; frame-by-frame MP4 export. */
(function () {
  if (window.anvPX) return;
  var FORMATS = { '16x9': [1920, 1080], '9x16': [1080, 1920], '1x1': [1080, 1080], '4x5': [1080, 1350] };
  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;varying vec2 v;',
    'uniform sampler2D uA,uB;uniform vec2 uRes,uSA,uSB,uO;uniform float uP,uBlock,uMix,uBand,uRag,uGlow,uTint,uFlick,uFT,uZoom,uShape,uClear,uSeed;uniform vec3 uGC;',
    'float h(vec2 p){return fract(sin(dot(p+uSeed,vec2(127.1,311.7)))*43758.5453);}',
    // cover-fit sampling; z zooms around the centre
    'vec4 tx(sampler2D t,vec2 uv,vec2 s,float z){uv=(uv-.5)/z+.5;return texture2D(t,clamp((uv-.5)*s+.5,0.,1.));}',
    'float field(vec2 uv){vec2 a=vec2(uRes.x/uRes.y,1.);vec2 d=(uv-uO)*a;',
    ' vec2 c[4];c[0]=vec2(0.);c[1]=vec2(1.,0.);c[2]=vec2(0.,1.);c[3]=vec2(1.);float m=0.;',
    ' if(uShape<.5){for(int i=0;i<4;i++)m=max(m,length((c[i]-uO)*a));return length(d)/m;}',
    ' if(uShape<1.5){for(int i=0;i<4;i++){vec2 q=abs((c[i]-uO)*a);m=max(m,q.x+q.y);}return (abs(d.x)+abs(d.y))/m;}',
    ' if(uShape<2.5){for(int i=0;i<4;i++){vec2 q=abs((c[i]-uO)*a);m=max(m,max(q.x,q.y));}return max(abs(d.x),abs(d.y))/m;}',
    ' if(uShape<3.5)return uv.x;if(uShape<4.5)return 1.-uv.y;return h(floor(uv*uRes/uBlock));}',
    'void main(){vec2 uv=v;vec2 px=uv*uRes;',
    ' vec2 big=floor(px/(uBlock*2.));bool useBig=h(big+7.3)<uMix;',     // some blocks are double size, like the reference
    ' float bs=useBig?uBlock*2.:uBlock;vec2 cell=floor(px/bs);vec2 cuv=(cell+.5)*bs/uRes;',
    ' float r1=h(cell),r2=h(cell+vec2(3.1,9.7)),r3=h(cell+vec2(floor(uFT*14.),1.3));',
    ' float band=uBand;float R=uP*(1.+band*1.6)-band*.8;',               // ring radius sweeps from before the start to past the end
    ' float f=field(cuv)+(r1-.5)*band*uRag*1.4;float e=f-R;',             // e<0 is inside (new image)
    ' float w=1.-smoothstep(0.,band*.5,abs(e));',                          // 1 on the ring, 0 away from it
    ' float zB=1.+uZoom*(1.-smoothstep(-band,band*2.,-e+band));',
    ' vec4 A=tx(uA,uv,uSA,1.),B=tx(uB,uv,uSB,zB);vec4 Ap=tx(uA,cuv,uSA,1.),Bp=tx(uB,cuv,uSB,zB);',
    ' vec4 sharp=e<0.?B:A;vec4 mos=(r2<smoothstep(band*.5,-band*.5,e))?Bp:Ap;',
    ' float show=step(.15,w)*step(r2*.6,w);vec4 c=mix(sharp,mos,show);',
    ' float fl=1.-uFlick+uFlick*(.4+1.2*r3);',
    ' vec3 col=mix(c.rgb,uGC*(.75+.5*dot(c.rgb,vec3(.33))),uTint*w*show);',
    ' col=mix(col,1.-(1.-col)*(1.-uGC*.55),uGlow*w*w*fl*.6);col+=vec3(1.)*uGlow*.18*w*show*step(.93,r3)*uFlick;',  // soft bloom plus a few bright sparkle blocks
    ' gl_FragColor=vec4(clamp(col,0.,1.),uClear>.5?c.a:1.);}'
  ].join('\n');

  function hexRgb(hx) { var n = parseInt(String(hx).replace('#', ''), 16) || 0; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
  function toHex(c) { return '#' + c.map(function (x) { return ('0' + Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16)).slice(-2); }).join(''); }
  // the glow colour: the tone that stands out in the incoming image compared with the outgoing one
  // (e.g. pink grass arriving over a blue scene glows pink), lifted towards a light pastel
  function hues(src) {
    var c = document.createElement('canvas'); c.width = 48; c.height = 48; var x = c.getContext('2d', { willReadFrequently: true });
    var bins = []; for (var i = 0; i < 12; i++) bins.push({ w: 0, r: 0, g: 0, b: 0 });
    try { x.drawImage(src, 0, 0, 48, 48); } catch (e) { return bins; }
    var d = x.getImageData(0, 0, 48, 48).data;
    for (var j = 0; j < d.length; j += 4) {
      var r = d[j] / 255, g = d[j + 1] / 255, bl = d[j + 2] / 255, mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), sat = mx - mn;
      if (sat < 0.12) continue;
      var h = mx === r ? ((g - bl) / sat + 6) % 6 : mx === g ? (bl - r) / sat + 2 : (r - g) / sat + 4;
      var k = Math.floor(h * 2) % 12, w = sat * mx;
      bins[k].w += w; bins[k].r += r * w; bins[k].g += g * w; bins[k].b += bl * w;
    }
    var tot = bins.reduce(function (s, q) { return s + q.w; }, 0) || 1;
    bins.forEach(function (q) { q.f = q.w / tot; });
    return bins;
  }
  function glowColour(inc, out) {
    var A = hues(inc), B = out ? hues(out) : null, best = -1, bi = 0;
    A.forEach(function (q, i) { var sc = q.f - (B ? B[i].f : 0) * 0.9 + q.f * 0.15; if (q.w > 0 && sc > best) { best = sc; bi = i; } });
    var q = A[bi]; if (!q.w) return [0.85, 0.9, 1];
    var c3 = [q.r / q.w, q.g / q.w, q.b / q.w], m = Math.max.apply(null, c3) || 1;
    return c3.map(function (v) { return 0.42 + 0.58 * v / m; });
  }
  function Renderer(cv) {
    var gl = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false, alpha: true });
    if (!gl) return null;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; 'uA uB uRes uSA uSB uO uP uBlock uMix uBand uRag uGlow uTint uFlick uFT uZoom uShape uClear uSeed uGC'.split(' ').forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var tex = [gl.createTexture(), gl.createTexture()], asp = [1, 1];
    tex.forEach(function (t, i) {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T'].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE); });
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    });
    gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
    return {
      gl: gl,
      set: function (i, src, w, h) {
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); asp[i] = w / h; } catch (e) {}
      },
      render: function (st, p, ft, gc) {
        var W = cv.width, H = cv.height, ca = W / H; gl.viewport(0, 0, W, H);
        function sc(a) { return ca > a ? [1, a / ca] : [ca / a, 1]; }
        var sa = sc(asp[0]), sb = sc(asp[1]);
        gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uSA, sa[0], sa[1]); gl.uniform2f(U.uSB, sb[0], sb[1]);
        gl.uniform2f(U.uO, st.ox / 100, 1 - st.oy / 100); gl.uniform1f(U.uP, p);
        gl.uniform1f(U.uBlock, Math.max(2, st.block * H / 1080)); gl.uniform1f(U.uMix, st.mix / 100); gl.uniform1f(U.uBand, st.band / 100);
        gl.uniform1f(U.uRag, st.rag / 100); gl.uniform1f(U.uGlow, st.glow / 100); gl.uniform1f(U.uTint, st.tint / 100); gl.uniform1f(U.uFlick, st.flick / 100);
        gl.uniform1f(U.uFT, ft); gl.uniform1f(U.uZoom, st.zoom / 100); gl.uniform1f(U.uShape, { circle: 0, diamond: 1, square: 2, wipex: 3, wipey: 4, scatter: 5 }[st.shape] || 0);
        gl.uniform1f(U.uClear, st.clear ? 1 : 0); gl.uniform1f(U.uSeed, st.seed); gl.uniform3f(U.uGC, gc[0], gc[1], gc[2]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
  }

  var EASE = {
    smooth: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    out: function (x) { return 1 - Math.pow(1 - x, 3); },
    in: function (x) { return x * x * x; },
    linear: function (x) { return x; }
  };
  // timeline: hold 1 → transition → hold 2 → (back: transition → end)
  function total(st) { return st.holdA + st.dur + st.holdB + (st.back ? st.dur + st.holdEnd : 0); }
  function phase(st, t) {
    var e = EASE[st.ease] || EASE.smooth, a = st.holdA, b = a + st.dur, c = b + st.holdB;
    if (t < a) return { p: 0, swap: false };
    if (t < b) return { p: e((t - a) / st.dur), swap: false };
    if (!st.back || t < c) return { p: 1, swap: false };
    if (t < c + st.dur) return { p: e((t - c) / st.dur), swap: true };   // going back: 2 becomes the old image, 1 the new one
    return { p: 1, swap: true };
  }

  // ---------- media (photo or video) for slot 0/1
  function loadMedia(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file);
      if (/^video\//.test(file.type)) {
        var vd = document.createElement('video'); vd.muted = true; vd.loop = true; vd.playsInline = true; vd.preload = 'auto'; vd.crossOrigin = 'anonymous';
        vd.onloadeddata = function () { ok({ kind: 'video', el: vd, w: vd.videoWidth, h: vd.videoHeight, dur: vd.duration || 1, name: file.name }); };
        vd.onerror = function () { fail(); }; vd.src = url; vd.load();
      } else {
        var img = new Image();
        img.onload = function () {
          var k = Math.min(1, 2560 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url); ok({ kind: 'image', el: c, w: c.width, h: c.height, name: file.name });
        };
        img.onerror = function () { URL.revokeObjectURL(url); fail(); }; img.src = url;
      }
    });
  }
  function sample(which) { // two built-in scenes so the preview works before any upload
    var c = document.createElement('canvas'); c.width = 1920; c.height = 1080; var x = c.getContext('2d');
    var sky = x.createLinearGradient(0, 0, 0, 1080); sky.addColorStop(0, '#1d82dc'); sky.addColorStop(1, '#5cb4f0'); x.fillStyle = sky; x.fillRect(0, 0, 1920, 1080);
    x.fillStyle = 'rgba(255,255,255,.95)';
    [[260, 170, 70], [340, 150, 90], [430, 175, 65], [1500, 90, 45], [1560, 80, 55], [1620, 95, 40], [1560, 270, 40], [1620, 260, 50], [1680, 275, 38]].forEach(function (b) { x.beginPath(); x.arc(b[0], b[1], b[2], 0, 7); x.fill(); });
    function hill(cx, cy, rx, ry, c1, c2) { var g = x.createLinearGradient(0, cy - ry, 0, cy + ry); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); x.lineTo(cx + rx, 1080); x.lineTo(cx - rx, 1080); x.fill(); }
    if (which === 0) {
      hill(1150, 760, 520, 420, '#3b8fd0', '#1f5fa8'); hill(420, 880, 720, 360, '#8fdbe6', '#3aa6c2'); hill(1600, 930, 700, 330, '#2a6fc0', '#173f86');
      x.fillStyle = '#4cb6cc'; x.fillRect(0, 960, 1920, 120);
    } else {
      hill(960, 1250, 1300, 520, '#ff8fb8', '#e8467e');
    }
    return { kind: 'image', el: c, w: 1920, h: 1080, name: which ? 'Sample 2' : 'Sample 1' };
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
  function seek(vd, t) {
    return new Promise(function (ok) {
      t = vd.duration ? t % vd.duration : 0;
      if (Math.abs(vd.currentTime - t) < 0.001) return ok();
      var done = false; function fin() { if (!done) { done = true; vd.removeEventListener('seeked', fin); ok(); } }
      vd.addEventListener('seeked', fin); vd.currentTime = t; setTimeout(fin, 1500);
    });
  }
  // where each video should be at timeline time t (video 2 can start when the transition starts)
  function mediaTime(st, i, t) { return i === 1 && st.bStart ? Math.max(0, t - st.holdA) : t; }
  function makeFrames(st, media, gcs) {
    var f = FORMATS[st.format], c = document.createElement('canvas'); c.width = f[0]; c.height = f[1];
    var r = Renderer(c); if (!r) throw new Error('webgl');
    var cur = [null, null];
    return {
      canvas: c,
      frame: async function (i, fps) {
        var t = i / fps, ph = phase(st, t);
        for (var k = 0; k < 2; k++) { var m = media[k]; if (m.kind === 'video') await seek(m.el, mediaTime(st, k, t)); }
        for (var s = 0; s < 2; s++) {  // slot 0 = the image being replaced, slot 1 = the incoming one
          var mm = media[ph.swap ? 1 - s : s];
          if (mm.kind === 'video' || cur[s] !== mm) { r.set(s, mm.el, mm.w, mm.h); cur[s] = mm; }
        }
        r.render(st, ph.p, t, ph.swap ? gcs[0] : gcs[1]);
        return c;
      },
      done: function () { var l = r.gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); }
    };
  }
  async function exportMp4(st, media, gcs, onProgress) {
    if (!window.VideoEncoder || !window.VideoFrame) throw new Error('unsupported');
    var f = FORMATS[st.format], w = f[0], h = f[1], fps = st.fps, bitrate = fps > 30 ? 20000000 : 14000000, n = Math.round(total(st) * fps);
    var codec = await pickCodec(w, h, fps, bitrate); if (!codec) throw new Error('codec');
    await loadScript(MUXER_URL, 'Mp4Muxer');
    var F = makeFrames(st, media, gcs), failed = null;
    var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory' });
    var enc = new VideoEncoder({ output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); }, error: function (e) { failed = e; } });
    enc.configure({ codec: codec, width: w, height: h, bitrate: bitrate, framerate: fps, avc: { format: 'avc' } });
    for (var i = 0; i < n; i++) {
      if (failed) throw failed;
      var cv = await F.frame(i, fps);
      var fr = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      enc.encode(fr, { keyFrame: i % fps === 0 }); fr.close();
      while (enc.encodeQueueSize > 6) await yieldNow();
      if (i % 4 === 0) { onProgress(i / n); await yieldNow(); }
    }
    await enc.flush(); enc.close(); muxer.finalize(); F.done();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }

  // ---------- widget
  function Widget(root) {
    var cv = root.querySelector('[data-px-canvas]'), stage = root.querySelector('.anv-px__stage');
    var status = root.querySelector('[data-px-status]'), bar = root.querySelector('[data-px-progress]'), scrub = root.querySelector('[data-px-scrub]');
    var r = Renderer(cv);
    if (!r) { status.textContent = 'This browser can’t run WebGL, which the animation needs. Please try the latest Chrome, Edge or Safari.'; return; }
    var st = { format: '16x9', seed: 0 }, media = [sample(0), sample(1)], gcs = [];
    function regl() { gcs = [glowColour(media[0].el, media[1].el), glowColour(media[1].el, media[0].el)]; }
    regl();
    Array.prototype.forEach.call(root.querySelectorAll('[data-px-opt]'), read);
    function read(el) {
      var k = el.getAttribute('data-px-opt');
      if (el.type === 'checkbox') st[k] = el.checked;
      else if (el.type === 'range' || el.type === 'number' || el.hasAttribute('data-num')) st[k] = parseFloat(el.value);
      else st[k] = el.value;
    }
    function glowFor(i) { return st.glowMode === 'custom' ? hexRgb(st.glowColor) : gcs[i]; }
    function setThumb(i) {
      var box = root.querySelector('[data-px-drop="' + i + '"]'), m = media[i], im = box.querySelector('img');
      var c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * m.h / m.w);
      try { c.getContext('2d').drawImage(m.el, 0, 0, c.width, c.height); im.src = c.toDataURL('image/jpeg', 0.7); } catch (e) {}
      box.classList.add('has--img'); box.querySelector('[data-px-name]').textContent = (m.kind === 'video' ? '▶ ' : '') + m.name;
      if (st.glowMode !== 'custom') { var g = toHex(gcs[1]); root.querySelector('[data-px-auto]').style.background = g; }
    }
    setThumb(0); setThumb(1);
    media.forEach(function (m, i) { r.set(i, m.el, m.w, m.h); });
    var playing = true, t = 0, last = 0;
    function size() {
      var f = FORMATS[st.format], dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 700, k = Math.min(1, 1280 / f[0]);
      stage.setAttribute('data-format', st.format); stage.style.aspectRatio = f[0] + ' / ' + f[1];
      cv.width = Math.round(Math.min(cw * dpr, f[0] * k * 1.5)); cv.height = Math.round(cv.width * f[1] / f[0]);
    }
    function lenLabel() { root.querySelector('[data-px-len]').textContent = (Math.round(total(st) * 100) / 100) + ' s'; }
    var curSwap = null;
    function tick() {
      if (!cv.isConnected) return;
      var now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      var T = total(st);
      if (playing) { t = (t + dt) % T; scrub.value = Math.round(t / T * 1000); }
      drawAt(t);
      requestAnimationFrame(tick);
    }
    function drawAt(tt) {
      var ph = phase(st, tt);
      if (ph.swap !== curSwap || media[0].kind === 'video' || media[1].kind === 'video') {
        var a = ph.swap ? 1 : 0, b = ph.swap ? 0 : 1;
        r.set(0, media[a].el, media[a].w, media[a].h); r.set(1, media[b].el, media[b].w, media[b].h); curSwap = ph.swap;
      }
      r.render(st, ph.p, tt, glowFor(ph.swap ? 0 : 1));
    }
    root._anvDraw = drawAt; // lets the page (and tests) draw an exact moment
    size(); lenLabel(); requestAnimationFrame(tick);
    window.addEventListener('resize', size);

    // click the preview to set where the transition starts
    cv.addEventListener('click', function (e) {
      var b = cv.getBoundingClientRect();
      setOpt('ox', Math.round((e.clientX - b.left) / b.width * 1000) / 10); setOpt('oy', Math.round((e.clientY - b.top) / b.height * 1000) / 10);
      status.textContent = 'Start point set to ' + st.ox + '% across, ' + st.oy + '% down.';
    });
    function setOpt(k, v) { st[k] = v; Array.prototype.forEach.call(root.querySelectorAll('[data-px-opt="' + k + '"]'), function (o) { o.value = v; }); }

    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el === scrub) { playing = false; root.querySelector('[data-px-play]').textContent = 'Play'; t = el.value / 1000 * total(st); return; }
      var k = el.getAttribute('data-px-opt'); if (!k) return;
      read(el);
      Array.prototype.forEach.call(root.querySelectorAll('[data-px-opt="' + k + '"]'), function (o) { if (o !== el && o.type !== 'checkbox') o.value = el.value; });
      if (/^(holdA|dur|holdB|holdEnd|back)$/.test(k)) lenLabel();
      if (k === 'back') root.querySelector('[data-px-backonly]').hidden = !st.back;
      if (k === 'glowMode') root.querySelector('[data-px-glowcustom]').hidden = st.glowMode !== 'custom';
      if (k === 'clear') {
        stage.classList.toggle('is--alpha', st.clear); root.querySelector('.anv-alpha__fmt').hidden = !st.clear;
        root.querySelector('[data-px-export]').textContent = st.clear ? 'Download transparent video ↓' : 'Download video (MP4) ↓';
      }
    });
    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.hasAttribute('data-px-format')) { st.format = el.value; size(); }
      if (el.hasAttribute('data-px-file') && el.files[0]) use(+el.getAttribute('data-px-file'), el.files[0]);
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-px-play')) { playing = !playing; b.textContent = playing ? 'Pause' : 'Play'; last = 0; media.forEach(function (m) { if (m.kind === 'video') playing ? m.el.play().catch(function () {}) : m.el.pause(); }); }
      if (b.hasAttribute('data-px-swap')) { media.reverse(); regl(); setThumb(0); setThumb(1); curSwap = null; }
      if (b.hasAttribute('data-px-seed')) st.seed = Math.round(Math.random() * 1000) / 10;
      if (b.hasAttribute('data-px-replay')) { t = 0; playing = true; root.querySelector('[data-px-play]').textContent = 'Pause'; }
      if (b.hasAttribute('data-px-export')) doExport(b);
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-px-drop]'), function (d) {
      d.addEventListener('dragover', function (e) { e.preventDefault(); d.classList.add('is--over'); });
      d.addEventListener('dragleave', function () { d.classList.remove('is--over'); });
      d.addEventListener('drop', function (e) { e.preventDefault(); d.classList.remove('is--over'); var f = e.dataTransfer.files[0]; if (f) use(+d.getAttribute('data-px-drop'), f); });
    });
    function use(i, file) {
      status.textContent = 'Opening ' + file.name + '…';
      loadMedia(file).then(function (m) {
        var old = media[i]; if (old.kind === 'video') { old.el.pause(); URL.revokeObjectURL(old.el.src); }
        media[i] = m; regl(); setThumb(i); curSwap = null;
        if (m.kind === 'video') { m.el.play().catch(function () {}); status.textContent = 'Video ' + (i + 1) + ' added (' + Math.round(m.dur * 10) / 10 + ' s). Videos keep playing through the transition; the download is silent.'; }
        else status.textContent = 'Photo ' + (i + 1) + ' added.';
      }, function () { status.textContent = 'That file couldn’t be opened. Please choose a JPG, PNG or WebP photo, or an MP4 or WebM video.'; });
    }

    function doExport(b) {
      if (b.disabled) return;
      var label = b.textContent, f = FORMATS[st.format], t0 = performance.now(), snap = Object.assign({}, st), secs = Math.round(total(snap) * 100) / 100;
      var g = [glowFor(0), glowFor(1)];
      b.disabled = true; playing = false; media.forEach(function (m) { if (m.kind === 'video') m.el.pause(); });
      function restore() { b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; playing = true; root.querySelector('[data-px-play]').textContent = 'Pause'; media.forEach(function (m) { if (m.kind === 'video') m.el.play().catch(function () {}); }); }
      if (snap.clear) {
        var kind = root.querySelector('[data-alpha-format]').value, F;
        status.textContent = kind === 'png' ? 'Saving every frame as a transparent PNG (30 per second)…' : 'Making a transparent WebM video (30 fps)…';
        // before(i) draws each frame (seeking videos first), render() hands the finished canvas to the exporter
        loadScript('/js/anvora-export.js?v=f3731377', 'anvExport').then(async function () {
          F = makeFrames(snap, media, g);
          var res = await anvExport.run({ kind: kind, w: f[0], h: f[1], seconds: secs, prefix: 'anvora-pixel-transition',
            render: function () { return F.canvas; },
            onProgress: function (p) { b.textContent = 'Making transparent file… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; },
            before: async function (i, fps) { await F.frame(i, fps); } });
          return res;
        }).then(function (res) {
          saveBlob(res.blob, 'anvora-pixel-transition-' + snap.format + '-transparent.' + res.ext);
          status.textContent = 'Saved a transparent ' + (res.ext === 'zip' ? 'PNG sequence (ZIP)' : 'WebM') + ': ' + secs + ' s at 30 fps, ' + Math.round(res.blob.size / 1048576 * 10) / 10 + ' MB.';
        }, function (e) {
          status.textContent = (e && /webm-unsupported/.test(e.message)) ? 'This browser can’t make transparent WebM videos. Choose “PNG frames (.zip)” instead.' : 'Couldn’t make the transparent file. Please try “PNG frames (.zip)” or the latest Chrome.';
        }).then(function () { if (F) F.done(); restore(); });
        return;
      }
      b.textContent = 'Making video… 0%'; status.textContent = 'Drawing every frame at ' + f[0] + '×' + f[1] + ', ' + snap.fps + ' fps…';
      exportMp4(snap, media, g, function (p) { b.textContent = 'Making video… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; })
        .then(function (blob) {
          saveBlob(blob, 'anvora-pixel-transition-' + snap.format + '.mp4');
          status.textContent = 'Saved: ' + secs + ' s, ' + f[0] + '×' + f[1] + ', ' + snap.fps + ' fps, ' + Math.round(blob.size / 1048576 * 10) / 10 + ' MB. Made in ' + Math.round((performance.now() - t0) / 1000) + ' s.';
        }, function () { status.textContent = 'This browser can’t make MP4 videos here. Please use the latest Chrome or Edge on a computer.'; })
        .then(restore);
    }
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-px]:not([data-px-init])'), function (el) { el.setAttribute('data-px-init', '1'); Widget(el); }); }
  window.anvPX = { init: init };
  init();
})();
