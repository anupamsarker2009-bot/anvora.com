/* Anvora shared transparent export: WebM with an alpha channel (VP9/VP8 via WebCodecs + webm-muxer),
   or a ZIP of transparent PNG frames that works in every video editor. Used by all the animation tools. */
(function () {
  if (window.anvExport) return;
  function load(url, global) {
    if (window[global]) return Promise.resolve();
    return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = url; s.onload = function () { window[global] ? ok() : fail(new Error('load')); }; s.onerror = fail; document.head.appendChild(s); });
  }
  // yield to the browser without timers, so long exports keep going in background tabs
  var chan = window.MessageChannel ? new MessageChannel() : null, waiting = [];
  if (chan) chan.port1.onmessage = function () { var f = waiting.shift(); if (f) f(); };
  function yieldNow() { return new Promise(function (r) { if (chan) { waiting.push(r); chan.port2.postMessage(0); } else setTimeout(r, 0); }); }

  async function webmCodec(w, h, fps) {
    if (!window.VideoEncoder || !window.VideoFrame) return null;
    var list = ['vp09.00.10.08', 'vp8'];
    for (var i = 0; i < list.length; i++) {
      try { var s = await VideoEncoder.isConfigSupported({ codec: list[i], width: w, height: h, bitrate: 8000000, framerate: fps }); if (s.supported) return list[i]; } catch (e) {}
    }
    return null;
  }
  // ---- minimal WebM (Matroska) writer with alpha: each colour frame is stored with its alpha frame in a
  // BlockAdditions element (BlockAddID 1), and the track is flagged AlphaMode = 1. This is the standard WebM transparency format.
  function vsize(n) { var b = new Uint8Array(8); b[0] = 1; for (var i = 7; i >= 1; i--) { b[i] = n % 256; n = Math.floor(n / 256); } return b; }
  function idb(id) { var a = []; while (id > 0) { a.unshift(id & 255); id = Math.floor(id / 256); } return new Uint8Array(a); }
  function uint(n) { var a = []; do { a.unshift(n % 256); n = Math.floor(n / 256); } while (n > 0); return new Uint8Array(a); }
  function f64(x) { var b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, x); return b; }
  function str(s) { return new TextEncoder().encode(s); }
  function el(id, kids) { // kids: Uint8Array or el() results; returns { parts, len }
    var parts = [], len = 0;
    (Array.isArray(kids) ? kids : [kids]).forEach(function (k) { if (!k) return; if (k instanceof Uint8Array) { parts.push(k); len += k.length; } else { parts.push.apply(parts, k.parts); len += k.len; } });
    var head = [idb(id), vsize(len)];
    return { parts: head.concat(parts), len: head[0].length + 8 + len };
  }
  function block(frame, clusterMs, prevMs) {
    var rel = frame.ms - clusterMs, pre = new Uint8Array(4);
    pre[0] = 0x81; new DataView(pre.buffer).setInt16(1, rel); pre[3] = 0;
    return el(0xA0, [
      el(0xA1, [pre, frame.data]),
      frame.key ? null : el(0xFB, new Uint8Array(new Int8Array([Math.max(-128, prevMs - frame.ms)]).buffer)),
      el(0x75A1, el(0xA6, [el(0xEE, uint(1)), el(0xA5, frame.alpha)]))
    ]);
  }
  function buildWebm(frames, w, h, codecId, fps) {
    var durMs = frames.length ? frames[frames.length - 1].ms + 1000 / fps : 0;
    var ebml = el(0x1A45DFA3, [el(0x4286, uint(1)), el(0x42F7, uint(1)), el(0x42F2, uint(4)), el(0x42F3, uint(8)), el(0x4282, str('webm')), el(0x4287, uint(4)), el(0x4285, uint(2))]);
    var info = el(0x1549A966, [el(0x2AD7B1, uint(1000000)), el(0x4D80, str('Anvora')), el(0x5741, str('Anvora')), el(0x4489, f64(durMs))]);
    var tracks = el(0x1654AE6B, el(0xAE, [el(0xD7, uint(1)), el(0x73C5, uint(1)), el(0x83, uint(1)), el(0x86, str(codecId)), el(0x55EE, uint(1)),
      el(0xE0, [el(0xB0, uint(w)), el(0xBA, uint(h)), el(0x53C0, uint(1))])]));
    var clusters = [], cues = [], pos = info.len + tracks.len, cur = null, prev = 0;
    frames.forEach(function (fr) {
      if (!cur || fr.key) { if (cur) clusters.push(cur); cur = { ms: fr.ms, blocks: [] }; }
      cur.blocks.push(block(fr, cur.ms, prev)); prev = fr.ms;
    });
    if (cur) clusters.push(cur);
    var clusterEls = clusters.map(function (c) {
      var ce = el(0x1F43B675, [el(0xE7, uint(c.ms))].concat(c.blocks));
      cues.push(el(0xBB, [el(0xB3, uint(c.ms)), el(0xB7, [el(0xF7, uint(1)), el(0xF1, uint(pos))])]));
      pos += ce.len; return ce;
    });
    var segment = el(0x18538067, [info, tracks].concat(clusterEls, [el(0x1C53BB6B, cues)]));
    return new Blob(ebml.parts.concat(segment.parts), { type: 'video/webm' });
  }
  // Browsers can't encode alpha directly, so colour and transparency (a greyscale I420 picture where Y = alpha)
  // are encoded by two encoders with matching keyframes, then stored together.
  async function webm(o) {
    var fps = o.fps || 30, w = o.w, h = o.h, codec = await webmCodec(w, h, fps);
    if (!codec) throw new Error('webm-unsupported');
    var failed = null, colour = [], alpha = [], frames = [];
    function pump() {
      while (colour.length && alpha.length) {
        var c = colour.shift(), a = alpha.shift();
        frames.push({ data: c.data, alpha: a, key: c.key, ms: Math.round(c.ts / 1000) });
      }
    }
    function bytes(chunk) { var b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); return b; }
    var cfg = { codec: codec, width: w, height: h, bitrate: o.bitrate || 10000000, framerate: fps };
    var encC = new VideoEncoder({ output: function (chunk) { colour.push({ data: bytes(chunk), key: chunk.type === 'key', ts: chunk.timestamp }); pump(); }, error: function (e) { failed = e; } });
    var encA = new VideoEncoder({ output: function (chunk) { alpha.push(bytes(chunk)); pump(); }, error: function (e) { failed = e; } });
    encC.configure(cfg); encA.configure(Object.assign({}, cfg, { bitrate: Math.round(cfg.bitrate / 3) }));
    var scratch = document.createElement('canvas'); scratch.width = w; scratch.height = h;
    var sx = scratch.getContext('2d', { willReadFrequently: true });
    var ySize = w * h, cSize = (w / 2) * (h / 2), buf = new Uint8Array(ySize + 2 * cSize);
    buf.fill(128, ySize); // neutral chroma
    for (var i = 0; i < o.total; i++) {
      if (failed) throw failed;
      if (o.before) await o.before(i, fps);
      var cv = o.render(i, fps), ts = Math.round(i * 1e6 / fps), dur = Math.round(1e6 / fps), key = i % fps === 0;
      var fr = new VideoFrame(cv, { timestamp: ts, duration: dur, alpha: 'discard' });
      encC.encode(fr, { keyFrame: key }); fr.close();
      sx.clearRect(0, 0, w, h); sx.drawImage(cv, 0, 0);
      var px = sx.getImageData(0, 0, w, h).data;
      for (var p = 0, q = 3; p < ySize; p++, q += 4) buf[p] = px[q];
      var af = new VideoFrame(buf, { format: 'I420', codedWidth: w, codedHeight: h, timestamp: ts, duration: dur });
      encA.encode(af, { keyFrame: key }); af.close();
      while (encC.encodeQueueSize > 4 || encA.encodeQueueSize > 4) await yieldNow();
      if (i % 5 === 0) { o.onProgress(i / o.total); await yieldNow(); }
    }
    await encC.flush(); await encA.flush(); encC.close(); encA.close(); pump();
    if (failed) throw failed;
    return buildWebm(frames, w, h, codec === 'vp8' ? 'V_VP8' : 'V_VP9', fps);
  }

  // ---- minimal ZIP writer (files are stored; PNGs are already compressed)
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function header(size) { var b = new ArrayBuffer(size); return { b: b, v: new DataView(b) }; }
  async function pngZip(o) {
    var fps = o.fps || 30, enc = new TextEncoder(), parts = [], dir = [], offset = 0;
    for (var i = 0; i < o.total; i++) {
      if (o.before) await o.before(i, fps);
      var cv = o.render(i, fps);
      var blob = await new Promise(function (r) { cv.toBlob(r, 'image/png'); });
      var data = new Uint8Array(await blob.arrayBuffer()), crc = crc32(data);
      var name = enc.encode(o.prefix + '_' + String(i).padStart(5, '0') + '.png');
      var L = header(30); var v = L.v;
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0, true); v.setUint16(8, 0, true);
      v.setUint16(10, 0, true); v.setUint16(12, 0x21, true); v.setUint32(14, crc, true); v.setUint32(18, data.length, true); v.setUint32(22, data.length, true);
      v.setUint16(26, name.length, true); v.setUint16(28, 0, true);
      parts.push(L.b, name, data);
      dir.push({ name: name, crc: crc, size: data.length, offset: offset });
      offset += 30 + name.length + data.length;
      if (i % 3 === 0) { o.onProgress(i / o.total); await yieldNow(); }
    }
    var start = offset, cdSize = 0;
    dir.forEach(function (d) {
      var C = header(46); var v = C.v;
      v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); v.setUint16(6, 20, true); v.setUint16(8, 0, true); v.setUint16(10, 0, true);
      v.setUint16(12, 0, true); v.setUint16(14, 0x21, true); v.setUint32(16, d.crc, true); v.setUint32(20, d.size, true); v.setUint32(24, d.size, true);
      v.setUint16(28, d.name.length, true); v.setUint16(30, 0, true); v.setUint16(32, 0, true); v.setUint16(34, 0, true); v.setUint16(36, 0, true);
      v.setUint32(38, 0, true); v.setUint32(42, d.offset, true);
      parts.push(C.b, d.name); cdSize += 46 + d.name.length;
    });
    var E = header(22); var ev = E.v;
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, dir.length, true); ev.setUint16(10, dir.length, true); ev.setUint32(12, cdSize, true); ev.setUint32(16, start, true);
    parts.push(E.b);
    return new Blob(parts, { type: 'application/zip' });
  }

  // run({ kind: 'webm' | 'png', w, h, seconds, render(i, fps) -> canvas, onProgress, prefix })
  async function run(o) {
    var fps = o.kind === 'png' ? 30 : 30;
    var total = Math.round(o.seconds * fps);
    var opts = { w: o.w, h: o.h, fps: fps, total: total, render: o.render, before: o.before, onProgress: o.onProgress, prefix: o.prefix || 'frame' };
    var blob = o.kind === 'png' ? await pngZip(opts) : await webm(opts);
    return { blob: blob, ext: o.kind === 'png' ? 'zip' : 'webm', frames: total, fps: fps };
  }
  window.anvExport = { run: run, webmCodec: webmCodec };
})();
