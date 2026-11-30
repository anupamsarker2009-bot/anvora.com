/* Anvora chromatic background: a cinematic liquid-chrome backdrop drawn by a WebGL shader.
   Domain-warped noise makes soft silk folds; each pixel is sampled at seven offsets and mixed through a
   spectrum, so bright edges split into rainbow fringes (chromatic dispersion). Optional photo source,
   text overlay, seamless loops, MP4 / transparent export. Photos never leave the browser. */
(function () {
  if (window.anvChroma) return;

  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;varying vec2 v;',
    'uniform vec2 uRes;uniform float uA,uCyc,uDisp,uZoom,uExp,uCon,uSoft,uGrain,uVig,uClear,uUseImg,uImgCol,uWarp,uFringe,uIrid,uFrame;',
    'uniform vec3 uSeed,uLo,uHi;uniform sampler2D uImg;uniform vec2 uImgS;',
    'vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);',
    ' return mix(mix(dot(hash(i),f),dot(hash(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(hash(i+vec2(0,1)),f-vec2(0,1)),dot(hash(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}',
    'float fbm(vec2 p){float s=0.,a=.6;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){s+=a*noise(p);p=m*p;a*=(i<1?.5:.5*uSoft);}return s;}',
    // everything moves on circles of the loop angle, so the last frame meets the first
    'vec2 warp(vec2 p){float a=uA*uCyc;vec2 c1=vec2(cos(a),sin(a)),c2=vec2(cos(a+2.1),sin(a+2.1));',
    ' vec2 q=vec2(fbm(p*.7+.45*c1+uSeed.xy),fbm(p*.7+vec2(5.2,1.3)+.45*c2+uSeed.yz));',
    ' return vec2(fbm(p*.8+1.9*q+vec2(1.7,9.2)+.3*c2.yx),fbm(p*.8+1.9*q+vec2(8.3,2.8)-.3*c1.yx));}',
    // large soft sheets of light plus thin bright silk ridges, on mostly black
    'float silk(vec2 p,vec2 r){float b=fbm(p*.75+1.7*r+uSeed.zx);float sheet=smoothstep(.08,.42,b+.12*r.x);',
    ' float rg=1.-abs(fbm(p*.9+2.3*r.yx+uSeed.xz)*2.4);float ridge=pow(clamp(rg,0.,1.),12.)*smoothstep(-.25,.2,b);',
    ' return pow(clamp(max(sheet*.95,ridge*.85),0.,1.),uCon);}',
    'vec3 img(vec2 uv){vec3 c=texture2D(uImg,clamp((uv-.5)*uImgS+.5,0.,1.)).rgb;float l=dot(c,vec3(.299,.587,.114));return pow(mix(vec3(l),c,uImgCol),vec3(uCon*.85));}',
    'vec3 spec(float t){return clamp(vec3(abs(t*6.-3.)-1.,2.-abs(t*6.-2.),2.-abs(t*6.-4.)),0.,1.);}',
    'void main(){vec2 uv=v;float asp=uRes.x/uRes.y;vec2 p=(uv-.5)*vec2(asp,1.)*uZoom;',
    ' vec2 r=warp(p);vec2 rc=(uv-.5)*vec2(asp,1.);',
    ' vec2 dir=rc*1.2+(r-.5)*.8;',  // lens-like radial split plus a little flow, as in real glass
    ' vec3 acc=vec3(0.),wsum=vec3(0.);',
    ' for(int i=0;i<7;i++){float t=float(i)/6.;vec3 w=mix(vec3(1.),spec(t*.8),uFringe);vec2 o=dir*(t-.5)*uDisp;',
    '  vec3 s;if(uUseImg>.5){vec2 iu=uv+(r-.5)*uWarp*.35+o/vec2(asp,1.)/uZoom*.9;s=img(iu);}else{s=vec3(silk(p+o,r));}',
    '  acc+=s*w;wsum+=w;}',
    ' vec3 c=acc/wsum;float l=dot(c,vec3(.333));',
    ' vec3 tint=mix(uLo,uHi,smoothstep(0.,.8,l));c=c*tint*2.;',
    ' c=mix(c,c*spec(fract(l*1.3+r.x*.8+uA/6.2832*uCyc))*1.6,uIrid*smoothstep(.15,.7,l));',
    ' c*=uExp;float d=length(rc*vec2(.9/asp*1.6,1.));c*=1.-uVig*smoothstep(.35,1.25,d);',
    ' c=c/(1.+c*.35);',  // soft highlight roll-off
    ' float g=fract(sin(dot(uv*uRes+uFrame*1.37,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*uGrain*.12;',
    ' c=clamp(c,0.,1.);',
    ' if(uClear>.5){float a=max(max(c.r,c.g),c.b);gl_FragColor=vec4(a>0.?c/a:c,a);}else gl_FragColor=vec4(c,1.);}'
  ].join('\n');

  var LOOKS = {
    chrome: { lo: '#7f7f80', hi: '#808080', irid: 0, fringe: 1 },
    gold: { lo: '#5a4630', hi: '#9a7f55', irid: 0, fringe: 0.85 },
    ice: { lo: '#3d5670', hi: '#7c95ad', irid: 0, fringe: 0.9 },
    anvora: { lo: '#3a2496', hi: '#8fbf6a', irid: 0, fringe: 0.8 },
    holo: { lo: '#707070', hi: '#8a8a8a', irid: 0.55, fringe: 1 },
    ember: { lo: '#6a2414', hi: '#a8643a', irid: 0, fringe: 0.75 }
  };
  var FORMATS = { '16x9': [1920, 1080], '9x16': [1080, 1920], '1x1': [1080, 1080], '4x5': [1080, 1350] };
  var FONT = "'Haffer VF', 'Helvetica Neue', Helvetica, Arial, sans-serif";

  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }

  function Renderer(cv) {
    var gl = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false, alpha: true });
    if (!gl) return null;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; 'uRes uA uCyc uDisp uZoom uExp uCon uSoft uGrain uVig uClear uUseImg uImgCol uWarp uFringe uIrid uFrame uSeed uLo uHi uImg uImgS'.split(' ').forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T'].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE); });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.uniform1i(U.uImg, 0);
    var imgAspect = 1;
    return {
      gl: gl,
      setImage: function (src) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); imgAspect = src.width / src.height; },
      render: function (st, angle, frame) {
        var w = cv.width, h = cv.height, ca = w / h; gl.viewport(0, 0, w, h);
        var L = LOOKS[st.look] || LOOKS.chrome, lo = hex(L.lo), hi = hex(L.hi);
        gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uA, angle); gl.uniform1f(U.uCyc, st.cycles);
        gl.uniform1f(U.uDisp, st.disp); gl.uniform1f(U.uZoom, st.zoom); gl.uniform1f(U.uExp, st.exp); gl.uniform1f(U.uCon, st.con);
        gl.uniform1f(U.uSoft, st.soft); gl.uniform1f(U.uGrain, st.grain); gl.uniform1f(U.uVig, st.vig); gl.uniform1f(U.uClear, st.clear ? 1 : 0);
        gl.uniform1f(U.uUseImg, st.img ? 1 : 0); gl.uniform1f(U.uImgCol, st.imgCol ? 1 : 0); gl.uniform1f(U.uWarp, st.warp);
        gl.uniform1f(U.uFringe, L.fringe); gl.uniform1f(U.uIrid, L.irid); gl.uniform1f(U.uFrame, frame || 0);
        gl.uniform3f(U.uSeed, st.seed[0], st.seed[1], st.seed[2]); gl.uniform3f(U.uLo, lo[0], lo[1], lo[2]); gl.uniform3f(U.uHi, hi[0], hi[1], hi[2]);
        // photo covers the frame (like CSS object-fit: cover)
        gl.uniform2f(U.uImgS, ca > imgAspect ? 1 : ca / imgAspect, ca > imgAspect ? imgAspect / ca : 1);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
  }

  // ---------- text overlay, drawn on the 2D canvas over the shader
  function drawText(x, st, w, h) {
    if (!st.text || (!st.title && !st.sub)) return;
    var base = Math.min(w * 1.4, h * 1.78), big = base * 0.085 * st.tsize, small = big * 0.36;
    x.save(); x.textBaseline = 'alphabetic';
    var F = st.font && st.font.font, fam = F ? F.family : FONT, tr = F ? F.track : -0.035;
    function setFont(sz, wt) {
      if (st.font && st.font.weight) wt = wt === 700 ? st.font.weight : Math.min(wt, st.font.weight);  // the subtitle stays a little lighter
      if (F && window.anvFonts) wt = anvFonts.weight(F, wt);
      x.font = wt + ' ' + sz + 'px ' + fam; if ('letterSpacing' in x) x.letterSpacing = (tr * sz) + 'px';
    }
    setFont(big, 700); var tw = x.measureText(st.title).width;
    setFont(small, 500); var sw = x.measureText(st.sub).width;
    var blockW = Math.max(tw, sw), cx, ty;
    if (st.pos === 'left') { cx = w * 0.08; ty = h * 0.86 - small * 1.4; }
    else { cx = (w - blockW) / 2; ty = h / 2 + big * 0.35; }
    var off = st.textSplit ? Math.max(1, big * 0.018) : 0;
    function both(fill, dx) {
      x.fillStyle = fill;
      setFont(big, 700); x.fillText(st.title, cx + dx + (blockW - tw) * (st.pos === 'left' ? 0 : 0.5), ty);
      setFont(small, 500); x.fillText(st.sub, cx + dx + (st.pos === 'left' ? 0 : blockW - sw), ty + small * 1.25);
    }
    if (off) { x.globalAlpha = 0.85; both('rgba(255,40,60,.9)', -off); both('rgba(40,170,255,.9)', off); x.globalAlpha = 1; }
    both(st.tcolor === 'dark' ? '#111' : '#fff', 0);
    x.restore();
  }

  function loadFile(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c);
      };
      img.onerror = function () { URL.revokeObjectURL(url); fail(); };
      img.src = url;
    });
  }

  // ---------- export helpers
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
    for (var i = 0; i < list.length; i++) {
      try { var s = await VideoEncoder.isConfigSupported({ codec: list[i], width: w, height: h, bitrate: bitrate, framerate: fps }); if (s.supported) return list[i]; } catch (e) {}
    }
    return null;
  }
  function saveBlob(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  }
  // an offscreen renderer at full video size: returns a frame(i, fps) -> 2D canvas function
  function makeFrames(st, w, h) {
    var g = document.createElement('canvas'); g.width = w; g.height = h;
    var r = Renderer(g); if (!r) throw new Error('webgl');
    if (st.img) r.setImage(st.img);
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d');
    return {
      frame: function (i, fps) {
        var t = i / fps, ang = (t % st.len) / st.len * Math.PI * 2;
        r.render(st, ang, i); x.clearRect(0, 0, w, h); x.drawImage(g, 0, 0); drawText(x, st, w, h); return c;
      },
      done: function () { var l = r.gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); }
    };
  }
  async function exportMp4(st, onProgress) {
    if (!window.VideoEncoder || !window.VideoFrame) throw new Error('unsupported');
    var f = FORMATS[st.format], w = f[0], h = f[1], fps = 60, bitrate = 24000000, total = Math.round(st.len * st.repeats * fps);
    var codec = await pickCodec(w, h, fps, bitrate); if (!codec) throw new Error('codec');
    await loadScript(MUXER_URL, 'Mp4Muxer');
    var F = makeFrames(st, w, h);
    var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory' });
    var failed = null;
    var enc = new VideoEncoder({ output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); }, error: function (e) { failed = e; } });
    enc.configure({ codec: codec, width: w, height: h, bitrate: bitrate, framerate: fps, avc: { format: 'avc' } });
    for (var i = 0; i < total; i++) {
      if (failed) throw failed;
      var fr = new VideoFrame(F.frame(i, fps), { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      enc.encode(fr, { keyFrame: i % fps === 0 }); fr.close();
      while (enc.encodeQueueSize > 6) await yieldNow();
      if (i % 4 === 0) { onProgress(i / total); await yieldNow(); }
    }
    await enc.flush(); enc.close(); muxer.finalize(); F.done();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }

  // ---------- one widget per [data-chroma]
  function Widget(root) {
    var cv = root.querySelector('[data-chroma-canvas]'), stage = root.querySelector('.anv-chroma__stage');
    var x = cv.getContext('2d'), g = document.createElement('canvas'), r = Renderer(g);
    var status = root.querySelector('[data-chroma-status]'), bar = root.querySelector('[data-chroma-progress]');
    if (!r) { status.textContent = 'This browser can’t run WebGL, which the animation needs. Please try the latest Chrome, Edge or Safari.'; return; }
    var st = { look: 'chrome', cycles: 1, disp: 0.11, zoom: 1.2, exp: 1.15, con: 1.6, soft: 0.55, grain: 0.35, vig: 0.55, warp: 0.6,
      clear: false, img: null, imgCol: false, seed: [0, 0, 0], len: 8, repeats: 1, format: '16x9',
      text: true, title: 'CHROMATIC', sub: 'background', pos: 'center', tsize: 1, tcolor: 'light', textSplit: true };
    var playing = true, t = 0, scrub = root.querySelector('[data-chroma-scrub]');
    var PREVIEW = 900; // the look is soft, so the live preview renders smaller and is scaled up

    function size() {
      var f = FORMATS[st.format], k = Math.min(1, PREVIEW / Math.max(f[0], f[1]));
      g.width = Math.round(f[0] * k); g.height = Math.round(f[1] * k);
      var dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 600;
      cv.width = Math.round(cw * dpr); cv.height = Math.round(cw * dpr * f[1] / f[0]);
    }
    function draw() {
      var ang = (t % st.len) / st.len * Math.PI * 2;
      r.render(st, ang, Math.floor(t * 30)); x.clearRect(0, 0, cv.width, cv.height);
      x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, cv.width, cv.height); drawText(x, st, cv.width, cv.height);
    }
    function lenLabel() { root.querySelector('[data-chroma-len]').textContent = (st.len * st.repeats) + ' s'; }
    var last = 0;
    function tick() {
      if (!cv.isConnected) return;
      var now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      if (playing) { t = (t + dt) % st.len; scrub.value = Math.round(t / st.len * 1000); }
      draw(); requestAnimationFrame(tick);
    }
    size(); requestAnimationFrame(tick);
    window.addEventListener('resize', function () { size(); });
    if (document.fonts) Promise.all(["700 80px 'Haffer VF'", "500 80px 'Haffer VF'"].map(function (f) { return document.fonts.load(f); })).catch(function () {});
    var fontEl = root.querySelector('[data-font]');
    if (fontEl) loadScript('/js/anvora-fonts.js?v=0f7895bd', 'anvFonts').then(function () { anvFonts.bind(fontEl, 'haffer', function (v) { st.font = v; }); });

    var SCALE = { disp: 1, zoom: 1, exp: 1, con: 1, soft: 1, grain: 1, vig: 1, warp: 1, tsize: 1 };
    function shownPct(k, el) {
      var lo = +el.min, hi = +el.max; var b = root.querySelector('[data-chroma-val="' + k + '"]');
      if (b) b.textContent = Math.round((st[k] - lo) / (hi - lo) * 100) + '%';
    }
    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el === scrub) { playing = false; root.querySelector('[data-chroma-play]').textContent = 'Play'; t = el.value / 1000 * st.len; return; }
      var k = el.getAttribute('data-chroma-opt'); if (!k) return;
      if (el.type === 'checkbox') st[k] = el.checked;
      else if (el.type === 'range') { st[k] = +el.value; if (SCALE[k]) shownPct(k, el); }
      else st[k] = el.value;
      if (k === 'clear') { stage.classList.toggle('is--alpha', st.clear); root.querySelector('.anv-alpha__fmt').hidden = !st.clear; setDlLabel(); }
    });
    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.hasAttribute('data-chroma-format')) { st.format = el.value; stage.setAttribute('data-format', st.format); size(); }
      if (el.getAttribute('data-chroma-opt') === 'len') { st.len = +el.value; lenLabel(); }
      if (el.getAttribute('data-chroma-opt') === 'repeats') { st.repeats = +el.value; lenLabel(); }
      if (el.hasAttribute('data-chroma-file') && el.files[0]) useFile(el.files[0]);
    });
    function setDlLabel() {
      var b = root.querySelector('[data-chroma-export]');
      b.textContent = st.clear ? 'Download transparent video ↓' : 'Download video (MP4) ↓';
    }
    function pick(group, val) {
      Array.prototype.forEach.call(root.querySelectorAll('[data-chroma-pick^="' + group + ':"]'), function (b) { b.classList.toggle('is--on', b.getAttribute('data-chroma-pick') === group + ':' + val); });
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      var pk = b.getAttribute('data-chroma-pick');
      if (pk) {
        var gv = pk.split(':'); pick(gv[0], gv[1]);
        if (gv[0] === 'look') st.look = gv[1];
        if (gv[0] === 'flow') st.cycles = +gv[1];
        if (gv[0] === 'pos') st.pos = gv[1];
        if (gv[0] === 'tcolor') st.tcolor = gv[1];
        return;
      }
      if (b.hasAttribute('data-chroma-play')) { playing = !playing; b.textContent = playing ? 'Pause' : 'Play'; last = 0; }
      if (b.hasAttribute('data-chroma-shuffle')) { st.seed = [Math.random() * 40, Math.random() * 40, Math.random() * 40]; }
      if (b.hasAttribute('data-chroma-noimg')) { st.img = null; root.querySelector('[data-chroma-drop]').classList.remove('has--img'); root.querySelector('[data-chroma-thumb]').removeAttribute('src'); b.hidden = true; status.textContent = 'Back to the generated liquid chrome.'; }
      if (b.hasAttribute('data-chroma-export')) doExport(b);
    });
    var drop = root.querySelector('[data-chroma-drop]');
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is--over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is--over'); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('is--over'); var f = e.dataTransfer.files[0]; if (f) useFile(f); });
    function useFile(file) {
      loadFile(file).then(function (c) {
        st.img = c; r.setImage(c);
        root.querySelector('[data-chroma-thumb]').src = c.toDataURL('image/jpeg', 0.7); drop.classList.add('has--img');
        root.querySelector('[data-chroma-noimg]').hidden = false;
        status.textContent = 'Your photo now flows like liquid chrome. Untick “Keep photo colours” for the black-and-silver look.';
      }, function () { status.textContent = 'That file couldn’t be opened as an image. Please choose a JPG, PNG or WebP.'; });
    }

    function doExport(b) {
      if (b.disabled) return;
      var label = b.textContent, f = FORMATS[st.format], t0 = performance.now();
      var snap = Object.assign({}, st);
      b.disabled = true;
      if (snap.clear) {
        var kind = root.querySelector('[data-alpha-format]').value;
        status.textContent = kind === 'png' ? 'Saving every frame as a transparent PNG (30 per second)…' : 'Making a transparent WebM video (30 fps)…';
        var F;
        loadScript('/js/anvora-export.js?v=15ecaae5', 'anvExport').then(function () {
          F = makeFrames(snap, f[0], f[1]);
          return anvExport.run({ kind: kind, w: f[0], h: f[1], seconds: snap.len * snap.repeats, render: F.frame, prefix: 'anvora-chromatic',
            onProgress: function (p) { b.textContent = 'Making transparent file… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; } });
        }).then(function (res) {
          saveBlob(res.blob, 'anvora-chromatic-' + st.format + '-transparent.' + res.ext);
          var mb = Math.round(res.blob.size / 1048576 * 10) / 10;
          status.textContent = res.ext === 'zip' ? 'Saved ' + res.frames + ' transparent PNG frames (' + mb + ' MB ZIP). Unzip and import them as an image sequence.'
            : 'Saved a transparent WebM: ' + (snap.len * snap.repeats) + ' s, 30 fps, ' + mb + ' MB. The dark areas are see-through, so the light glows over whatever sits behind it.';
        }, function (e) {
          status.textContent = (e && /webm-unsupported/.test(e.message)) ? 'This browser can’t make transparent WebM videos. Choose “PNG frames (.zip)” instead.' : 'Couldn’t make the transparent file. Please try “PNG frames (.zip)” or the latest Chrome.';
        }).then(function () { if (F) F.done(); b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; });
        return;
      }
      b.textContent = 'Making video… 0%'; status.textContent = 'Drawing every frame at ' + f[0] + '×' + f[1] + ', 60 fps…';
      exportMp4(snap, function (p) { b.textContent = 'Making video… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; })
        .then(function (blob) {
          saveBlob(blob, 'anvora-chromatic-' + st.format + '.mp4');
          status.textContent = 'Saved: ' + (snap.len * snap.repeats) + ' s, ' + f[0] + '×' + f[1] + ', 60 fps, ' + Math.round(blob.size / 1048576 * 10) / 10 + ' MB. Made in ' + Math.round((performance.now() - t0) / 1000) + ' s. It loops seamlessly.';
        }, function () { status.textContent = 'This browser can’t make MP4 videos here. Please use the latest Chrome or Edge on a computer.'; })
        .then(function () { b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; });
    }
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-chroma]:not([data-chroma-init])'), function (el) { el.setAttribute('data-chroma-init', '1'); Widget(el); });
  }
  window.anvChroma = { init: init, Renderer: Renderer, LOOKS: LOOKS };
  init();
})();
