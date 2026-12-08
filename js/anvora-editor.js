/* Anvora Studio: a video editor that runs in the browser. Files stay on the visitor's device. */
(function () {
'use strict';
if (window.anvEd) { window.anvEd.init(); return; }
// ===================================================================== 01 core: helpers, model, keyframes, history, storage
var P = null;   // the project being edited (plain JSON, saved as is)
var RT = { media: {}, els: {}, ac: null, master: null, meters: null, fontsReady: {} };   // runtime only: files, elements, audio
var S = { t: 0, playing: false, rate: 1, loop: false, sel: [], selTr: null, selKeys: [], tool: 'select', snap: true, ripple: false,
  pps: 60, scrollX: 0, scrollY: 0, prevQ: 0.5, view: 'timeline', graphProp: null, graphMode: 'value', inPt: null, outPt: null, active: false };
var UI = {};

function el(tag, attrs, kids) {
  var e = document.createElement(tag);
  if (attrs) for (var k in attrs) {
    var v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return e;
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function uid(p) { return (p || '') + Math.random().toString(36).slice(2, 9); }
function copy(o) { return JSON.parse(JSON.stringify(o)); }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function fps() { return P ? P.fps : 30; }
function snapT(t) { var f = fps(); return Math.round(t * f) / f; }   // every edit lands on a frame
function tc(t, f) {   // timecode HH:MM:SS:FF
  f = f || fps(); var fr = Math.round(Math.max(0, t) * f), ff = fr % f, s = Math.floor(fr / f), m = Math.floor(s / 60), hh = Math.floor(m / 60);
  function z(n) { return (n < 10 ? '0' : '') + n; }
  return z(hh) + ':' + z(m % 60) + ':' + z(s % 60) + ':' + z(ff);
}
function fmtDur(t) { var s = Math.max(0, t), m = Math.floor(s / 60); s -= m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }
function dbGain(db) { return db <= -59.9 ? 0 : Math.pow(10, db / 20); }
function hexRgb(h) { var n = parseInt(String(h || '#000').replace('#', ''), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

// --------------------------------------------------------------- animatable properties
// d default, a..b range, s step, u unit, g group
var PROPS = {
  x: { l: 'Position X', d: 0, a: -8000, b: 8000, s: 1, u: 'px', g: 'Transform' },
  y: { l: 'Position Y', d: 0, a: -8000, b: 8000, s: 1, u: 'px', g: 'Transform' },
  scale: { l: 'Scale', d: 100, a: 0, b: 2000, s: 0.1, u: '%', g: 'Transform' },
  sx: { l: 'Stretch X', d: 100, a: 0, b: 2000, s: 0.1, u: '%', g: 'Transform' },
  sy: { l: 'Stretch Y', d: 100, a: 0, b: 2000, s: 0.1, u: '%', g: 'Transform' },
  rot: { l: 'Rotation', d: 0, a: -3600, b: 3600, s: 0.1, u: '°', g: 'Transform' },
  opacity: { l: 'Opacity', d: 100, a: 0, b: 100, s: 0.1, u: '%', g: 'Compositing' },
  cropL: { l: 'Crop left', d: 0, a: 0, b: 100, s: 0.1, u: '%', g: 'Crop' },
  cropR: { l: 'Crop right', d: 0, a: 0, b: 100, s: 0.1, u: '%', g: 'Crop' },
  cropT: { l: 'Crop top', d: 0, a: 0, b: 100, s: 0.1, u: '%', g: 'Crop' },
  cropB: { l: 'Crop bottom', d: 0, a: 0, b: 100, s: 0.1, u: '%', g: 'Crop' },
  radius: { l: 'Corner radius', d: 0, a: 0, b: 50, s: 0.1, u: '%', g: 'Crop' },
  bright: { l: 'Brightness', d: 100, a: 0, b: 300, s: 0.5, u: '%', g: 'Colour' },
  contrast: { l: 'Contrast', d: 100, a: 0, b: 300, s: 0.5, u: '%', g: 'Colour' },
  sat: { l: 'Saturation', d: 100, a: 0, b: 300, s: 0.5, u: '%', g: 'Colour' },
  hue: { l: 'Hue shift', d: 0, a: -180, b: 180, s: 0.5, u: '°', g: 'Colour' },
  temp: { l: 'Temperature', d: 0, a: -100, b: 100, s: 0.5, u: '', g: 'Colour' },
  tint: { l: 'Tint', d: 0, a: -100, b: 100, s: 0.5, u: '', g: 'Colour' },
  blur: { l: 'Blur', d: 0, a: 0, b: 200, s: 0.1, u: 'px', g: 'Effects' },
  vignette: { l: 'Vignette', d: 0, a: 0, b: 100, s: 0.5, u: '%', g: 'Effects' },
  grain: { l: 'Film grain', d: 0, a: 0, b: 100, s: 0.5, u: '%', g: 'Effects' },
  shadow: { l: 'Drop shadow', d: 0, a: 0, b: 100, s: 0.5, u: '%', g: 'Effects' },
  vol: { l: 'Volume', d: 0, a: -60, b: 12, s: 0.1, u: 'dB', g: 'Audio' },
  pan: { l: 'Pan', d: 0, a: -100, b: 100, s: 1, u: '', g: 'Audio' }
};
var VISUAL = ['video', 'image', 'text', 'color', 'adjust'];
function isVisual(c) { return VISUAL.indexOf(c.type) >= 0; }
function hasAudio(c) { return c.type === 'audio' || (c.type === 'video' && media(c.media) && media(c.media).hasAudio && !c.noAudio); }
function propsFor(c) {
  var all = Object.keys(PROPS);
  return all.filter(function (k) {
    var g = PROPS[k].g;
    if (g === 'Audio') return hasAudio(c);
    if (c.type === 'audio') return false;
    if (c.type === 'adjust') return g === 'Colour' || g === 'Effects' && k !== 'shadow' || k === 'opacity';
    return true;
  });
}

// --------------------------------------------------------------- keyframes
// a key: { t (seconds from the clip start), v, ii/oi: 'linear'|'bezier'|'hold' (in/out), i/o: { f: influence 0..1, s: slope per second } }
function keysOf(c, k) { return c.kf && c.kf[k] && c.kf[k].length ? c.kf[k] : null; }
function staticVal(c, k) { var v = c.p && c.p[k]; return v == null ? PROPS[k].d : v; }
function bez(a, b, c, d, s) { var u = 1 - s; return u * u * u * a + 3 * u * u * s * b + 3 * u * s * s * c + s * s * s * d; }
function bezD(a, b, c, d, s) { var u = 1 - s; return 3 * u * u * (b - a) + 6 * u * s * (c - b) + 3 * s * s * (d - c); }
function segPts(a, b) {   // the four control points of the segment between two keys
  var dt = b.t - a.t, lin = (b.v - a.v) / (dt || 1);
  var bo = a.oi === 'bezier' && a.o ? a.o : { f: 1 / 3, s: a.oi === 'bezier' ? 0 : lin };
  var bi = b.ii === 'bezier' && b.i ? b.i : { f: 1 / 3, s: b.ii === 'bezier' ? 0 : lin };
  var fo = clamp(bo.f, 0.01, 1), fi = clamp(bi.f, 0.01, 1);
  return [a.t, a.v, a.t + fo * dt, a.v + bo.s * fo * dt, b.t - fi * dt, b.v - bi.s * fi * dt, b.t, b.v];
}
function segSolve(q, t) {   // the curve parameter where x = t
  var lo = 0, hi = 1, s = (t - q[0]) / ((q[6] - q[0]) || 1);
  for (var i = 0; i < 8; i++) {
    var x = bez(q[0], q[2], q[4], q[6], s) - t, dx = bezD(q[0], q[2], q[4], q[6], s);
    if (Math.abs(x) < 1e-6) return s;
    if (x > 0) hi = s; else lo = s;
    var n = dx ? s - x / dx : -1;
    s = n > lo && n < hi ? n : (lo + hi) / 2;
  }
  return s;
}
function evalKeys(ks, t) {
  if (t <= ks[0].t) return ks[0].v;
  var L = ks[ks.length - 1]; if (t >= L.t) return L.v;
  var i = 0; while (i < ks.length - 2 && ks[i + 1].t <= t) i++;
  var a = ks[i], b = ks[i + 1];
  if (a.oi === 'hold') return a.v;
  if (a.oi !== 'bezier' && b.ii !== 'bezier') return a.v + (b.v - a.v) * (t - a.t) / ((b.t - a.t) || 1);
  var q = segPts(a, b), s = segSolve(q, t);
  return bez(q[1], q[3], q[5], q[7], s);
}
function speedKeys(ks, t) {   // value change per second, for the speed graph
  var e = 1 / 600; return (evalKeys(ks, t + e) - evalKeys(ks, t - e)) / (2 * e);
}
function pv(c, k, lt) { var ks = keysOf(c, k); return ks ? evalKeys(ks, lt) : staticVal(c, k); }
function keyAt(c, k, lt) { var ks = keysOf(c, k); if (!ks) return -1; var e = 0.5 / fps(); for (var i = 0; i < ks.length; i++) if (Math.abs(ks[i].t - lt) < e) return i; return -1; }
function setProp(c, k, lt, v) {   // animated: set or add a key at the playhead; otherwise the plain value
  v = clamp(v, PROPS[k] ? PROPS[k].a : -1e9, PROPS[k] ? PROPS[k].b : 1e9);
  var ks = keysOf(c, k);
  if (!ks) { c.p = c.p || {}; c.p[k] = v; return; }
  var i = keyAt(c, k, lt);
  if (i >= 0) ks[i].v = v; else addKey(c, k, lt, v);
}
function addKey(c, k, lt, v) {
  c.kf = c.kf || {}; var ks = c.kf[k] || (c.kf[k] = []);
  if (v == null) v = pv(c, k, lt);
  var key = { t: snapT(lt), v: v, ii: 'linear', oi: 'linear' };
  var i = keyAt(c, k, lt); if (i >= 0) { ks[i].v = v; return ks[i]; }
  ks.push(key); ks.sort(function (a, b) { return a.t - b.t; });
  return key;
}
function toggleKey(c, k, lt) {
  var ks = keysOf(c, k);
  if (!ks) { addKey(c, k, lt, staticVal(c, k)); return true; }
  var i = keyAt(c, k, lt);
  if (i >= 0) { var v = ks[i].v; ks.splice(i, 1); if (!ks.length) { delete c.kf[k]; c.p = c.p || {}; c.p[k] = v; } return false; }
  addKey(c, k, lt); return true;
}
function setEase(key, kind) {   // presets like After Effects: linear, ease in, ease out, easy ease, hold
  if (kind === 'linear') { key.ii = key.oi = 'linear'; delete key.i; delete key.o; }
  else if (kind === 'hold') { key.oi = 'hold'; }
  else {
    if (kind === 'in' || kind === 'both') { key.ii = 'bezier'; key.i = { f: 0.333, s: 0 }; }
    if (kind === 'out' || kind === 'both') { key.oi = 'bezier'; key.o = { f: 0.333, s: 0 }; }
  }
}

// --------------------------------------------------------------- project model
function newProject(name) {
  return { v: 1, id: uid('p'), name: name || 'Untitled project', w: 1920, h: 1080, fps: 30, bg: '#000000', created: Date.now(), saved: Date.now(),
    tracks: [{ id: uid('t'), kind: 'video', name: 'V1' }, { id: uid('t'), kind: 'video', name: 'V2' }, { id: uid('t'), kind: 'audio', name: 'A1' }, { id: uid('t'), kind: 'audio', name: 'A2' }],
    clips: [], trans: [], markers: [], media: [] };
}
function media(id) { for (var i = 0; i < P.media.length; i++) if (P.media[i].id === id) return P.media[i]; return null; }
function track(id) { for (var i = 0; i < P.tracks.length; i++) if (P.tracks[i].id === id) return P.tracks[i]; return null; }
function clip(id) { for (var i = 0; i < P.clips.length; i++) if (P.clips[i].id === id) return P.clips[i]; return null; }
function trans(id) { for (var i = 0; i < P.trans.length; i++) if (P.trans[i].id === id) return P.trans[i]; return null; }
function cEnd(c) { return c.start + c.dur; }
function onTrack(tid) { return P.clips.filter(function (c) { return c.track === tid; }).sort(function (a, b) { return a.start - b.start; }); }
function vTracks() { return P.tracks.filter(function (t) { return t.kind === 'video'; }); }
function aTracks() { return P.tracks.filter(function (t) { return t.kind === 'audio'; }); }
function projEnd() { var e = 0; P.clips.forEach(function (c) { e = Math.max(e, cEnd(c)); }); return e; }
function srcLen(c) { var m = media(c.media); return m && (c.type === 'video' || c.type === 'audio') ? m.dur : Infinity; }
function maxDur(c) { return (srcLen(c) - c.in) / c.speed; }
function selClips() { return S.sel.map(clip).filter(Boolean); }
function sel1() { var s = selClips(); return s.length === 1 ? s[0] : null; }
function addTrack(kind) {
  var n = P.tracks.filter(function (t) { return t.kind === kind; }).length + 1;
  var t = { id: uid('t'), kind: kind, name: (kind === 'video' ? 'V' : 'A') + n };
  P.tracks.push(t); return t;
}
function makeClip(type, trackId, start, dur, extra) {
  var c = Object.assign({ id: uid('c'), type: type, track: trackId, start: snapT(start), dur: snapT(dur), in: 0, speed: 1, p: {}, kf: {}, fadeIn: 0, fadeOut: 0, name: type }, extra || {});
  return c;
}
// overwrite edit: whatever the clip now covers on its track is trimmed, split or removed
function overwrite(c, ignore) {
  ignore = ignore || [];
  var s = c.start, e = cEnd(c), eps = 1e-6;
  onTrack(c.track).forEach(function (o) {
    if (o === c || ignore.indexOf(o.id) >= 0) return;
    var os = o.start, oe = cEnd(o);
    if (oe <= s + eps || os >= e - eps) return;
    if (os >= s - eps && oe <= e + eps) { removeClip(o); return; }
    if (os < s && oe > e) { var r = splitAt(o, e); o.dur = snapT(s - os); if (r) {} return; }
    if (os < s) { o.dur = snapT(s - os); o.fadeOut = Math.min(o.fadeOut, o.dur); return; }
    var cut = e - os; o.in += cut * o.speed; o.start = snapT(e); o.dur = snapT(oe - e); shiftKeys(o, -cut); o.fadeIn = Math.min(o.fadeIn, o.dur);
  });
}
function shiftKeys(c, dt) { Object.keys(c.kf || {}).forEach(function (k) { c.kf[k].forEach(function (q) { q.t += dt; }); }); }
function removeClip(c) {
  P.clips = P.clips.filter(function (x) { return x !== c; });
  P.trans = P.trans.filter(function (r) { return r.a !== c.id && r.b !== c.id; });
  S.sel = S.sel.filter(function (id) { return id !== c.id; });
  if (RT.els[c.id]) { try { RT.els[c.id].el.pause(); } catch (e) {} delete RT.els[c.id]; }
}
function splitAt(c, t) {
  t = snapT(t);
  if (t <= c.start + 0.5 / fps() || t >= cEnd(c) - 0.5 / fps()) return null;
  var lt = t - c.start, b = copy(c);
  b.id = uid('c'); b.start = t; b.dur = snapT(cEnd(c) - t); b.in = c.in + lt * c.speed; b.fadeIn = 0;
  c.dur = snapT(lt); c.fadeOut = 0;
  Object.keys(c.kf || {}).forEach(function (k) {   // keys stay where they were; both halves get a key at the cut
    var v = evalKeys(c.kf[k], lt);
    c.kf[k] = c.kf[k].filter(function (q) { return q.t <= lt + 1e-6; });
    if (!c.kf[k].length || c.kf[k][c.kf[k].length - 1].t < lt - 1e-6) c.kf[k].push({ t: lt, v: v, ii: 'linear', oi: 'linear' });
    b.kf[k] = b.kf[k].filter(function (q) { return q.t >= lt - 1e-6; }).map(function (q) { q.t -= lt; return q; });
    if (!b.kf[k].length || b.kf[k][0].t > 1e-6) b.kf[k].unshift({ t: 0, v: v, ii: 'linear', oi: 'linear' });
  });
  if (c.type === 'text' && c.text) { b.text = copy(c.text); b.text.animIn = 'none'; c.text.animOut = 'none'; }
  P.clips.push(b);
  P.trans.forEach(function (r) { if (r.a === c.id) r.a = b.id; });
  return b;
}
// transitions only live on a cut: clip a ends exactly where clip b starts, on the same track
function validate() {
  P.trans = P.trans.filter(function (r) {
    var a = clip(r.a), b = clip(r.b);
    return a && b && a.track === b.track && Math.abs(cEnd(a) - b.start) < 0.5 / fps();
  });
  P.clips.forEach(function (c) { if (c.dur < 1 / fps()) c.dur = 1 / fps(); });
}
function transWin(r) {   // [start, cut, end] of a transition
  var a = clip(r.a), cut = cEnd(a);
  if (r.type === 'momentum') { if (!r.m) r.m = copy(MOMENTUM); return [cut - r.m.outDur, cut, cut + r.m.inDur]; }
  return [cut - r.dur / 2, cut, cut + r.dur / 2];
}

// --------------------------------------------------------------- history (undo / redo)
var HIST = { list: [], i: -1, last: '' };
function commit(label) {
  validate();
  var s = JSON.stringify(P);
  if (s === HIST.last) return;
  HIST.list = HIST.list.slice(0, HIST.i + 1); HIST.list.push({ s: s, l: label || 'Edit' });
  if (HIST.list.length > 150) HIST.list.shift();
  HIST.i = HIST.list.length - 1; HIST.last = s;
  dirty('all'); autosave();
}
function undo() { if (HIST.i <= 0) return toast('Nothing to undo'); var l = HIST.list[HIST.i].l; HIST.i--; restore(); toast('Undid: ' + l); }
function redo() { if (HIST.i >= HIST.list.length - 1) return toast('Nothing to redo'); HIST.i++; restore(); toast('Redid: ' + HIST.list[HIST.i].l); }
function restore() {
  var s = HIST.list[HIST.i].s; P = JSON.parse(s); HIST.last = s;
  S.sel = S.sel.filter(clip); if (S.selTr && !trans(S.selTr)) S.selTr = null; S.selKeys = [];
  Object.keys(RT.els).forEach(function (id) { if (!clip(id)) { try { RT.els[id].el.pause(); } catch (e) {} delete RT.els[id]; } });
  dirty('all'); autosave();
}
function resetHistory() { HIST.list = []; HIST.i = -1; HIST.last = ''; commit('Open'); }

// --------------------------------------------------------------- redraw scheduling
var NEED = {}, needT = 0;
function dirty(what) {
  if (what === 'all') NEED = { tl: 1, view: 1, insp: 1, graph: 1, media: 1, top: 1 }; else NEED[what] = 1;
  if (!needT) needT = requestAnimationFrame(flush);
}
function flush() {
  needT = 0; var n = NEED; NEED = {};
  try {
    if (n.media && UI.drawMedia) UI.drawMedia();
    if (n.insp && UI.buildInspector) UI.buildInspector();
    else if (n.inspv && UI.refreshInspector) UI.refreshInspector();
    if (n.top && UI.drawTop) UI.drawTop();
    if (n.tl && UI.drawTimeline) UI.drawTimeline();
    if (n.graph && UI.drawGraph) UI.drawGraph();
    if (n.view && UI.drawViewer) UI.drawViewer();
  } catch (e) { console.error(e); }
}
function toast(msg, ms) {
  if (!UI.toast) return;
  UI.toast.textContent = msg; UI.toast.classList.add('is--on');
  clearTimeout(UI.toastT); UI.toastT = setTimeout(function () { UI.toast.classList.remove('is--on'); }, ms || 2200);
}

// --------------------------------------------------------------- storage: projects and media files in this browser (IndexedDB)
var DB = null;
function db() {
  if (DB) return DB;
  DB = new Promise(function (ok, fail) {
    var r = indexedDB.open('anvora-studio', 1);
    r.onupgradeneeded = function () { var d = r.result; d.createObjectStore('projects', { keyPath: 'id' }); d.createObjectStore('media', { keyPath: 'id' }); };
    r.onsuccess = function () { ok(r.result); }; r.onerror = function () { fail(r.error); };
  });
  return DB;
}
function idb(store, mode, fn) {
  return db().then(function (d) {
    return new Promise(function (ok, fail) {
      var tx = d.transaction(store, mode), st = tx.objectStore(store), res = fn(st);
      tx.oncomplete = function () { ok(res && res.result !== undefined ? res.result : res); }; tx.onerror = function () { fail(tx.error); };
    });
  });
}
var saveT = 0;
function autosave() {
  clearTimeout(saveT);
  saveT = setTimeout(function () {
    if (!P) return; P.saved = Date.now();
    idb('projects', 'readwrite', function (st) { return st.put(JSON.parse(JSON.stringify(P))); }).then(function () {
      try { localStorage.setItem('anvStudioLast', P.id); } catch (e) {}
      if (UI.saved) UI.saved.textContent = 'Saved in this browser';
    }, function () { if (UI.saved) UI.saved.textContent = 'Could not save (browser storage full?)'; });
  }, 700);
  if (UI.saved) UI.saved.textContent = 'Saving…';
}
function listProjects() { return idb('projects', 'readonly', function (st) { return st.getAll(); }); }
function getProject(id) { return idb('projects', 'readonly', function (st) { return st.get(id); }); }
function delProject(id) { return idb('projects', 'readwrite', function (st) { return st.delete(id); }); }
function putMedia(rec) { return idb('media', 'readwrite', function (st) { return st.put(rec); }); }
function getMedia(id) { return idb('media', 'readonly', function (st) { return st.get(id); }); }
function delMedia(id) { return idb('media', 'readwrite', function (st) { return st.delete(id); }); }

// ===================================================================== 02 media: import, thumbnails, waveforms
// RT.media[id] = { url, blob, img (images), thumbs: [{t, c: canvas}], peaks: Uint8Array (100 per second), ready }
function kindOf(file) {
  var t = file.type || '', n = (file.name || '').toLowerCase();
  if (/^video\//.test(t) || /\.(mp4|webm|mov|m4v|mkv)$/.test(n)) return 'video';
  if (/^audio\//.test(t) || /\.(mp3|wav|m4a|aac|ogg|flac|opus)$/.test(n)) return 'audio';
  if (/^image\//.test(t) || /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/.test(n)) return 'image';
  return null;
}
function audioCtx() {
  if (!RT.ac) {
    var AC = window.AudioContext || window.webkitAudioContext;
    RT.ac = new AC({ latencyHint: 'interactive' });
    RT.master = RT.ac.createGain();
    var sp = RT.ac.createChannelSplitter(2), l = RT.ac.createAnalyser(), r = RT.ac.createAnalyser();
    l.fftSize = r.fftSize = 1024; RT.master.connect(sp); sp.connect(l, 0); sp.connect(r, 1);
    RT.master.connect(RT.ac.destination); RT.meters = [l, r];
  }
  return RT.ac;
}
function loadVideoMeta(url) {
  return new Promise(function (ok, fail) {
    var v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; v.playsInline = true;
    v.onloadedmetadata = function () { ok({ dur: v.duration, w: v.videoWidth, h: v.videoHeight }); v.removeAttribute('src'); v.load(); };
    v.onerror = function () { fail(new Error('video')); }; v.src = url;
  });
}
function loadImage(url) {
  return new Promise(function (ok, fail) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = fail; i.src = url; });
}
// waveform peaks; decoding also tells whether a video file has sound
function peaksOf(blob) {
  return blob.arrayBuffer().then(function (buf) {
    var off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 2, 44100);
    return off.decodeAudioData(buf);
  }).then(function (ab) {
    var n = Math.ceil(ab.duration * 100), out = new Uint8Array(n), chs = [], peak = 0, step = ab.sampleRate / 100;
    for (var c = 0; c < ab.numberOfChannels; c++) chs.push(ab.getChannelData(c));
    for (var i = 0; i < n; i++) {
      var a = Math.floor(i * step), b = Math.min(ab.length, Math.floor((i + 1) * step)), m = 0;
      for (var ch = 0; ch < chs.length; ch++) { var d = chs[ch]; for (var j = a; j < b; j += 4) { var x = d[j] < 0 ? -d[j] : d[j]; if (x > m) m = x; } }
      out[i] = Math.min(255, Math.round(Math.sqrt(m) * 255)); if (m > peak) peak = m;
    }
    return { peaks: out, dur: ab.duration, audible: peak > 0.002 };
  }, function () { return null; });
}
function thumbsOf(id, url, dur, w, h) {   // a strip of small frames, drawn on the clips in the timeline
  var R = RT.media[id]; R.thumbs = [];
  var n = clamp(Math.ceil(dur / 2), 1, 48), th = 72, tw = Math.round(th * w / h) || 128;
  var v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.playsInline = true; v.src = url;
  var i = 0;
  return new Promise(function (ok) {
    function next() {
      if (i >= n || !RT.media[id]) { v.removeAttribute('src'); v.load(); ok(); return; }
      v.currentTime = Math.min(dur - 0.05, (i + 0.5) * dur / n);
    }
    v.onseeked = function () {
      var c = document.createElement('canvas'); c.width = tw; c.height = th;
      try { c.getContext('2d').drawImage(v, 0, 0, tw, th); } catch (e) {}
      R.thumbs.push({ t: v.currentTime, c: c }); i++;
      if (i === 1) { R.poster = c; dirty('media'); }
      dirty('tl'); next();
    };
    v.onerror = function () { ok(); };
    v.onloadeddata = next;
  });
}
// a file chosen by the visitor: stored in this browser, added to the project's media
function importFile(file) {
  var kind = kindOf(file);
  if (!kind) return Promise.reject(new Error('That file type is not supported: ' + file.name));
  var id = uid('m'), blob = file, url = URL.createObjectURL(blob);
  var m = { id: id, name: file.name || 'Untitled', kind: kind, size: file.size, dur: 0, w: 0, h: 0, hasAudio: false, added: Date.now() };
  RT.media[id] = { url: url, blob: blob, thumbs: [], ready: false };
  P.media.push(m); dirty('media');
  var p;
  if (kind === 'video') p = loadVideoMeta(url).then(function (mt) {
    m.dur = mt.dur; m.w = mt.w; m.h = mt.h; dirty('media');
    thumbsOf(id, url, m.dur, m.w, m.h);
    return peaksOf(blob).then(function (pk) { if (pk && pk.audible) { m.hasAudio = true; RT.media[id].peaks = pk.peaks; } });
  });
  else if (kind === 'audio') p = peaksOf(blob).then(function (pk) {
    if (!pk) throw new Error('This audio file could not be read: ' + file.name);
    m.dur = pk.dur; m.hasAudio = true; RT.media[id].peaks = pk.peaks;
  });
  else p = loadImage(url).then(function (img) { m.w = img.naturalWidth || 1000; m.h = img.naturalHeight || 1000; m.dur = 5; RT.media[id].img = img; RT.media[id].poster = img; });
  return p.then(function () {
    RT.media[id].ready = true;
    return putMedia({ id: id, blob: blob, peaks: RT.media[id].peaks || null });
  }).then(function () { dirty('media'); commit('Import ' + m.name); return m; }, function (e) {
    P.media = P.media.filter(function (x) { return x !== m; }); delete RT.media[id]; dirty('media'); throw e;
  });
}
// a project opened again: fetch each file back out of browser storage
function loadProjectMedia() {
  return Promise.all(P.media.map(function (m) {
    if (RT.media[m.id] && RT.media[m.id].ready) return Promise.resolve();
    return getMedia(m.id).then(function (rec) {
      if (!rec) { m.missing = true; return; }
      var url = URL.createObjectURL(rec.blob);
      RT.media[m.id] = { url: url, blob: rec.blob, thumbs: [], peaks: rec.peaks || null, ready: true };
      if (m.kind === 'image') return loadImage(url).then(function (img) { RT.media[m.id].img = img; RT.media[m.id].poster = img; });
      if (m.kind === 'video') thumbsOf(m.id, url, m.dur, m.w, m.h);
    });
  })).then(function () { dirty('all'); });
}
function importFiles(files) {
  files = Array.prototype.slice.call(files || []);
  if (!files.length) return Promise.resolve([]);
  toast('Importing ' + files.length + (files.length === 1 ? ' file…' : ' files…'), 4000);
  var out = [];
  return files.reduce(function (pr, f) {
    return pr.then(function () { return importFile(f).then(function (m) { out.push(m); }, function (e) { toast(e.message, 4000); }); });
  }, Promise.resolve()).then(function () { if (out.length) toast('Imported ' + out.map(function (m) { return m.name; }).join(', ')); return out; });
}
var SAMPLES = [
  ['/videos/anvora-reel.mp4', 'Anvora reel (sample).mp4', 'video/mp4'],
  ['/videos/reel-edit/raw.mp4', 'Talking head (sample).mp4', 'video/mp4'],
  ['/videos/reel-edit/sfx/whoosh.mp3', 'Whoosh (sample).mp3', 'audio/mpeg'],
  ['/videos/reel-edit/sfx/impact-bass-1.mp3', 'Bass hit (sample).mp3', 'audio/mpeg']
];
function importSamples() {
  toast('Loading sample clips…', 6000);
  return Promise.all(SAMPLES.map(function (s) {
    return fetch(s[0]).then(function (r) { if (!r.ok) throw new Error(); return r.blob(); }).then(function (b) { return new File([b], s[1], { type: s[2] }); });
  })).then(importFiles, function () { toast('The sample clips could not be loaded.'); return []; });
}
function removeMedia(id) {
  P.clips.filter(function (c) { return c.media === id; }).forEach(removeClip);
  P.media = P.media.filter(function (m) { return m.id !== id; });
  var R = RT.media[id]; if (R && R.url) URL.revokeObjectURL(R.url); delete RT.media[id];
  commit('Remove media');
  // the file itself stays stored while any saved project still uses it
  listProjects().then(function (ps) {
    var used = ps.some(function (p) { return p.id !== P.id && p.media.some(function (m) { return m.id === id; }); });
    if (!used) delMedia(id);
  });
}
// one media element per clip, so two pieces of the same file can play at once (for transitions)
function mediaEl(c) {
  var e = RT.els[c.id];
  if (e && e.media === c.media) return e;
  var R = RT.media[c.media]; if (!R || !R.url) return null;
  var m = media(c.media), v = document.createElement(m.kind === 'audio' ? 'audio' : 'video');
  v.preload = 'auto'; v.playsInline = true; v.crossOrigin = 'anonymous'; v.src = R.url;
  v.addEventListener('seeked', function () { if (!S.playing) dirty('view'); });
  v.addEventListener('loadeddata', function () { dirty('view'); });
  e = RT.els[c.id] = { el: v, media: c.media, gain: null, pan: null };
  if (RT.ac) wireAudio(e);
  return e;
}
function wireAudio(e) {
  if (e.gain || !RT.ac) return;
  try {
    var src = RT.ac.createMediaElementSource(e.el);
    e.gain = RT.ac.createGain(); e.pan = RT.ac.createStereoPanner ? RT.ac.createStereoPanner() : null;
    src.connect(e.gain); if (e.pan) { e.gain.connect(e.pan); e.pan.connect(RT.master); } else e.gain.connect(RT.master);
  } catch (err) { e.gain = null; }
}

// ===================================================================== 03 render: compositing, text, transitions, playback
var LAYER = document.createElement('canvas'), LX = LAYER.getContext('2d');
var NOISE = (function () {   // a tile of film grain, moved every frame
  var c = document.createElement('canvas'); c.width = c.height = 192; var x = c.getContext('2d'), d = x.createImageData(192, 192);
  for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); return c;
})();
var FILTER_OK = (function () { try { var c = document.createElement('canvas').getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } })();
function cssBez(x1, y1, x2, y2, p) {   // CSS cubic-bezier easing
  if (p <= 0) return 0; if (p >= 1) return 1;
  var s = segSolve([0, 0, x1, 0, x2, 0, 1, 0], p);
  return bez(0, y1, y2, 1, s);
}
var TRANS = {   // label, default length, default easing
  cross: { l: 'Cross dissolve', d: 0.6, e: [0.42, 0, 0.58, 1] },
  dipblack: { l: 'Dip to black', d: 0.8, e: [0.42, 0, 0.58, 1] },
  dipwhite: { l: 'Dip to white', d: 0.8, e: [0.42, 0, 0.58, 1] },
  momentum: { l: 'Momentum push', d: 1.86, e: [0.42, 0, 0.58, 1] },
  pushL: { l: 'Push left', d: 0.6, e: [0.65, 0, 0.35, 1] },
  pushR: { l: 'Push right', d: 0.6, e: [0.65, 0, 0.35, 1] },
  pushU: { l: 'Push up', d: 0.6, e: [0.65, 0, 0.35, 1] },
  slideL: { l: 'Slide in from right', d: 0.6, e: [0.22, 1, 0.36, 1] },
  slideR: { l: 'Slide in from left', d: 0.6, e: [0.22, 1, 0.36, 1] },
  wipeL: { l: 'Wipe left', d: 0.6, e: [0.65, 0, 0.35, 1] },
  wipeR: { l: 'Wipe right', d: 0.6, e: [0.65, 0, 0.35, 1] },
  wipeD: { l: 'Wipe down', d: 0.6, e: [0.65, 0, 0.35, 1] },
  iris: { l: 'Circle reveal', d: 0.7, e: [0.65, 0, 0.35, 1] },
  zoom: { l: 'Zoom through', d: 0.5, e: [0.7, 0, 0.3, 1] },
  blur: { l: 'Blur dissolve', d: 0.7, e: [0.42, 0, 0.58, 1] },
  whip: { l: 'Whip pan', d: 0.4, e: [0.7, 0, 0.3, 1] }
};
var MOMENTUM = { dir: 'left', edge: 'mirror', outDist: 4.5, outDur: 0.78, outCurve: 3.3, inDist: 8.8, inDur: 1.08, inCurve: 5 };
var DIRV = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
function newTrans(type, a, b) {
  var T = TRANS[type], r = { id: uid('r'), type: type, a: a.id, b: b.id, dur: T.d, ease: T.e.slice() };
  if (type === 'momentum') r.m = copy(MOMENTUM);
  // never longer than the clips themselves
  r.dur = Math.min(r.dur, a.dur, b.dur);
  return r;
}
// --------------------------------------------------------------- text
var TEXT_DEF = { s: 'Your text', font: 'haffer', size: 96, weight: 700, italic: false, color: '#ffffff', align: 'center', lh: 1.15, ls: 0, wrap: 0,
  stroke: 0, strokeColor: '#000000', bg: false, bgColor: '#000000', bgOpacity: 70, bgPad: 28, bgRadius: 14, animIn: 'up', animOut: 'fade', inDur: 0.5, outDur: 0.35 };
function tx(c) { return Object.assign({}, TEXT_DEF, c.text || {}); }
function fontFam(id) { var F = window.anvFonts && anvFonts.get(id); return F ? F.family : "'Haffer VF', 'Helvetica Neue', Arial, sans-serif"; }
function ensureFont(t) {
  var key = t.font + ':' + t.weight;
  if (RT.fontsReady[key] || !window.anvFonts) return;
  RT.fontsReady[key] = 1; var F = anvFonts.get(t.font);
  if (F) anvFonts.ready(F, [t.weight]).then(function () { dirty('view'); dirty('tl'); });
}
function textLayout(x, t) {
  ensureFont(t);
  var font = (t.italic ? 'italic ' : '') + t.weight + ' ' + t.size + 'px ' + fontFam(t.font);
  x.font = font; if ('letterSpacing' in x) x.letterSpacing = (t.ls * t.size / 100) + 'px';
  var lines = [];
  String(t.s).split('\n').forEach(function (para) {
    if (!t.wrap) { lines.push(para); return; }
    var cur = '';
    para.split(' ').forEach(function (w) { var tryL = cur ? cur + ' ' + w : w; if (cur && x.measureText(tryL).width > t.wrap) { lines.push(cur); cur = w; } else cur = tryL; });
    lines.push(cur);
  });
  var widths = lines.map(function (l) { return x.measureText(l).width; }), w = Math.max.apply(null, widths.concat([1])), lh = t.size * t.lh;
  return { font: font, lines: lines, widths: widths, w: w, h: lines.length * lh, lh: lh };
}
function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
function backOut(p) { var s = 1.7; p -= 1; return p * p * ((s + 1) * p + s) + 1; }
function textSize(c) { var t = tx(c), L = textLayout(LX, t), pad = t.bg ? t.bgPad * 2 : 0; return [L.w + pad, L.h + pad]; }
function drawText(x, c, lt) {   // drawn around (0, 0) after the clip's transform
  var t = tx(c), L = textLayout(x, t), pi = t.animIn === 'none' ? 1 : clamp(lt / Math.max(0.01, t.inDur), 0, 1),
    po = t.animOut === 'none' ? 1 : clamp((c.dur - lt) / Math.max(0.01, t.outDur), 0, 1), ei = easeOut(pi), eo = easeOut(po);
  var a = 1, dy = 0, sc = 1, blur = 0, chars = Infinity, wipe = 1;
  if (t.animIn === 'fade') a *= ei; if (t.animIn === 'up') { a *= ei; dy += (1 - ei) * t.size * 0.6; } if (t.animIn === 'pop') { a *= Math.min(1, pi * 3); sc *= 0.55 + 0.45 * backOut(pi); }
  if (t.animIn === 'blur') { a *= ei; blur = (1 - ei) * 24; } if (t.animIn === 'type') chars = Math.floor(String(t.s).length * pi); if (t.animIn === 'wipe') wipe = ei;
  if (t.animOut === 'fade') a *= eo; if (t.animOut === 'down') { a *= eo; dy += (1 - eo) * t.size * 0.5; } if (t.animOut === 'pop') { a *= eo; sc *= 0.7 + 0.3 * eo; } if (t.animOut === 'blur') { a *= eo; blur += (1 - eo) * 24; }
  x.save(); x.globalAlpha *= a; x.translate(0, dy); x.scale(sc, sc);
  if (blur && FILTER_OK) x.filter = (x.filter && x.filter !== 'none' ? x.filter + ' ' : '') + 'blur(' + blur + 'px)';
  var W = L.w, H = L.h, left = -W / 2, top = -H / 2;
  if (wipe < 1) { x.beginPath(); x.rect(left - t.bgPad - 4, top - t.bgPad - 4, (W + t.bgPad * 2 + 8) * wipe, H + t.bgPad * 2 + 8); x.clip(); }
  if (t.bg) {
    var rgb = hexRgb(t.bgColor); x.fillStyle = 'rgba(' + rgb.join(',') + ',' + t.bgOpacity / 100 + ')';
    rrect(x, left - t.bgPad, top - t.bgPad, W + t.bgPad * 2, H + t.bgPad * 2, t.bgRadius); x.fill();
  }
  x.textBaseline = 'middle'; x.lineJoin = 'round';
  var shown = 0, words = t.animIn === 'words';
  L.lines.forEach(function (line, i) {
    var lw = L.widths[i], lx = t.align === 'left' ? left : t.align === 'right' ? left + W - lw : -lw / 2, ly = top + L.lh * (i + 0.5);
    if (chars !== Infinity) { var n = Math.max(0, Math.min(line.length, chars - shown)); shown += line.length + 1; line = line.slice(0, n); }
    if (words) {   // each word rises in on its own
      var ws = line.split(' '), cx = lx, total = String(t.s).split(/\s+/).length, idx = x.__w || 0;
      ws.forEach(function (w) {
        var k = clamp(pi * total * 1.6 - idx * 1.6 + 1, 0, 1), e = easeOut(k); idx++;
        x.save(); x.globalAlpha *= e; x.translate(0, (1 - e) * t.size * 0.35);
        strokeFill(x, t, w, cx, ly); x.restore(); cx += x.measureText(w + ' ').width;
      });
      x.__w = idx;
    } else strokeFill(x, t, line, lx, ly);
  });
  x.__w = 0;
  x.restore();
}
function strokeFill(x, t, s, px, py) {
  x.textAlign = 'left';
  if (t.stroke > 0) { x.strokeStyle = t.strokeColor; x.lineWidth = t.stroke * 2; x.strokeText(s, px, py); }
  x.fillStyle = t.color; x.fillText(s, px, py);
}
function rrect(x, X, Y, W, H, R) {
  R = Math.max(0, Math.min(R, W / 2, H / 2)); x.beginPath();
  x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath();
}
// --------------------------------------------------------------- one clip
function baseSize(c) {   // the clip's size in project pixels before its own scale
  if (c.type === 'text') return textSize(c);
  if (c.type === 'color' || c.type === 'adjust') return [P.w, P.h];
  var m = media(c.media); if (!m || !m.w) return [P.w, P.h];
  var fit = c.fit || 'fit', ma = m.w / m.h, pa = P.w / P.h;
  if (fit === 'stretch') return [P.w, P.h];
  if (fit === 'none') return [m.w, m.h];
  if ((fit === 'fit') === (ma > pa)) return [P.w, P.w / ma];
  return [P.h * ma, P.h];
}
function clipMatrix(c, lt) {   // centre, rotation and scale in project pixels
  var s = pv(c, 'scale', lt) / 100;
  return { cx: P.w / 2 + pv(c, 'x', lt), cy: P.h / 2 + pv(c, 'y', lt), rot: pv(c, 'rot', lt) * Math.PI / 180,
    sx: s * pv(c, 'sx', lt) / 100 * (c.flipH ? -1 : 1), sy: s * pv(c, 'sy', lt) / 100 * (c.flipV ? -1 : 1) };
}
function fadeK(c, lt) {
  var f = 1; if (c.fadeIn > 0) f = Math.min(f, lt / c.fadeIn); if (c.fadeOut > 0) f = Math.min(f, (c.dur - lt) / c.fadeOut); return clamp(f, 0, 1);
}
function filterOf(c, lt, k, extraBlur) {
  var f = [], b = pv(c, 'bright', lt), ct = pv(c, 'contrast', lt), s = pv(c, 'sat', lt), h = pv(c, 'hue', lt), bl = pv(c, 'blur', lt) + (extraBlur || 0), sh = c.type === 'adjust' ? 0 : pv(c, 'shadow', lt);
  if (bl > 0.05) f.push('blur(' + (bl * k).toFixed(2) + 'px)');
  if (b !== 100) f.push('brightness(' + b / 100 + ')'); if (ct !== 100) f.push('contrast(' + ct / 100 + ')');
  if (s !== 100) f.push('saturate(' + s / 100 + ')'); if (h) f.push('hue-rotate(' + h + 'deg)');
  if (sh > 0) f.push('drop-shadow(0 ' + (sh * 0.25 * k).toFixed(1) + 'px ' + (sh * 0.6 * k).toFixed(1) + 'px rgba(0,0,0,' + Math.min(0.85, sh / 100) + '))');
  return f.length && FILTER_OK ? f.join(' ') : 'none';
}
function needsLayer(c, lt) { return pv(c, 'temp', lt) || pv(c, 'tint', lt) || pv(c, 'vignette', lt) > 0 || pv(c, 'grain', lt) > 0; }
function washes(x, W, H, c, lt, T) {   // colour temperature, tint, vignette and grain, kept inside what was drawn
  var tp = pv(c, 'temp', lt), ti = pv(c, 'tint', lt), vg = pv(c, 'vignette', lt), gr = pv(c, 'grain', lt);
  x.save(); x.globalCompositeOperation = 'source-atop';
  if (tp) { x.fillStyle = tp > 0 ? 'rgba(255,138,30,' + (tp / 100 * 0.22) + ')' : 'rgba(30,120,255,' + (-tp / 100 * 0.22) + ')'; x.fillRect(0, 0, W, H); }
  if (ti) { x.fillStyle = ti > 0 ? 'rgba(220,40,220,' + (ti / 100 * 0.16) + ')' : 'rgba(40,220,80,' + (-ti / 100 * 0.16) + ')'; x.fillRect(0, 0, W, H); }
  if (vg > 0) {
    var g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (vg / 100 * 0.85) + ')'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
  if (gr > 0) {
    x.globalAlpha = gr / 100 * 0.22; var pat = x.createPattern(NOISE, 'repeat'), o = Math.floor(T * 24) * 37 % 192;
    x.translate(-o, -(o * 3 % 192)); x.fillStyle = pat; x.fillRect(0, 0, W + 192, H + 192);
  }
  x.restore();
}
function drawClip(x, k, c, lt, X, T) {
  X = X || {};
  var W = x.canvas.width, H = x.canvas.height;
  var alpha = pv(c, 'opacity', lt) / 100 * fadeK(c, lt) * (X.alpha == null ? 1 : X.alpha);
  if (alpha <= 0.001) return;
  if (c.type === 'adjust') {   // everything below gets the clip's colour and effects
    LAYER.width = W; LAYER.height = H; LX.clearRect(0, 0, W, H);
    LX.filter = filterOf(c, lt, k, X.blur); LX.drawImage(x.canvas, 0, 0); LX.filter = 'none';
    washes(LX, W, H, c, lt, T);
    x.save(); x.globalAlpha = alpha; x.drawImage(LAYER, 0, 0); x.restore(); return;
  }
  var src = null, sw = 0, sh = 0;
  if (c.type === 'video') { var e = RT.els[c.id]; if (!e || e.el.readyState < 2) return; src = e.el; sw = src.videoWidth; sh = src.videoHeight; }
  else if (c.type === 'image') { var R = RT.media[c.media]; if (!R || !R.img) return; src = R.img; sw = src.naturalWidth || src.width; sh = src.naturalHeight || src.height; }
  var layered = needsLayer(c, lt), t = layered ? LX : x;
  if (layered) { LAYER.width = W; LAYER.height = H; LX.clearRect(0, 0, W, H); }
  var M = clipMatrix(c, lt), bs = baseSize(c);
  t.save();
  if (!layered) {
    t.globalAlpha = alpha; t.globalCompositeOperation = c.blend || 'source-over';
    if (X.clip) X.clip(t, W, H);
  }
  t.filter = filterOf(c, lt, k, X.blur);
  t.translate((M.cx + (X.dx || 0) * P.w) * k, (M.cy + (X.dy || 0) * P.h) * k); t.rotate(M.rot);
  var xs = X.sc || 1; t.scale(M.sx * k * xs * (X.flipX ? -1 : 1), M.sy * k * xs * (X.flipY ? -1 : 1));
  var bw = bs[0], bh = bs[1], cl = pv(c, 'cropL', lt) / 100, cr = pv(c, 'cropR', lt) / 100, ct = pv(c, 'cropT', lt) / 100, cb = pv(c, 'cropB', lt) / 100;
  var rad = pv(c, 'radius', lt);
  var dx0 = -bw / 2 + cl * bw, dy0 = -bh / 2 + ct * bh, dw = bw * Math.max(0, 1 - cl - cr), dh = bh * Math.max(0, 1 - ct - cb);
  if (rad > 0 && c.type !== 'text') { rrect(t, dx0, dy0, dw, dh, rad / 100 * Math.min(bw, bh)); t.clip(); }
  if (c.type === 'text') drawText(t, c, lt);
  else if (c.type === 'color') { t.fillStyle = c.color || '#6840ff'; t.fillRect(dx0, dy0, dw, dh); }
  else if (dw > 0 && dh > 0 && sw) t.drawImage(src, cl * sw, ct * sh, sw * (1 - cl - cr), sh * (1 - ct - cb), dx0, dy0, dw, dh);
  t.restore();
  if (layered) {
    washes(LX, W, H, c, lt, T);
    x.save(); x.globalAlpha = alpha; x.globalCompositeOperation = c.blend || 'source-over'; if (X.clip) X.clip(x, W, H);
    x.drawImage(LAYER, 0, 0); x.restore();
  }
}
// --------------------------------------------------------------- transitions
function transP(r, T) { var w = transWin(r); return clamp((T - w[0]) / ((w[2] - w[0]) || 1), 0, 1); }
function drawTransition(x, k, r, T) {
  var a = clip(r.a), b = clip(r.b), W = x.canvas.width, H = x.canvas.height;
  var la = T - a.start, lb = T - b.start, p = cssBez(r.ease[0], r.ease[1], r.ease[2], r.ease[3], transP(r, T));
  function A(X) { drawClip(x, k, a, Math.min(la, a.dur - 1e-3), X, T); }   // a holds its last frame of animation past its end
  function B(X) { drawClip(x, k, b, Math.max(lb, 0), X, T); }
  var ty = r.type;
  if (ty === 'cross') { A({}); B({ alpha: p }); }
  else if (ty === 'dipblack' || ty === 'dipwhite') {
    if (p < 0.5) A({}); else B({});
    x.save(); x.globalAlpha = 1 - Math.abs(p - 0.5) * 2; x.fillStyle = ty === 'dipblack' ? '#000' : '#fff'; x.fillRect(0, 0, W, H); x.restore();
  }
  else if (ty === 'momentum') {
    var m = r.m, d = DIRV[m.dir] || DIRV.left, cut = cEnd(a), edge = m.edge || 'mirror';
    var mv = function (fn, o) {   // o: how far the clip has moved, as a share of the frame
      var X = { dx: d[0] * o, dy: d[1] * o }; if (edge === 'zoom') X.sc = 1 + 2 * Math.abs(o);
      fn(X);
      if (edge === 'mirror' && Math.abs(o) > 1e-4) { var q = o - (o > 0 ? 1 : -1); fn({ dx: d[0] * q, dy: d[1] * q, flipX: d[0] !== 0, flipY: d[1] !== 0 }); }   // a mirrored copy fills the gap seamlessly
    };
    if (T < cut) mv(A, m.outDist / 100 * Math.pow(clamp((T - (cut - m.outDur)) / m.outDur, 0, 1), m.outCurve));
    else mv(B, -m.inDist / 100 * Math.pow(1 - clamp((T - cut) / m.inDur, 0, 1), m.inCurve));
  }
  else if (ty === 'pushL' || ty === 'pushR' || ty === 'pushU') {
    var v = ty === 'pushL' ? [-1, 0] : ty === 'pushR' ? [1, 0] : [0, -1];
    A({ dx: v[0] * p, dy: v[1] * p }); B({ dx: -v[0] * (1 - p), dy: -v[1] * (1 - p) });
  }
  else if (ty === 'slideL' || ty === 'slideR') { A({}); B({ dx: (ty === 'slideL' ? 1 : -1) * (1 - p) }); }
  else if (ty === 'wipeL' || ty === 'wipeR' || ty === 'wipeD') {
    A({});
    B({ clip: function (t, w, h) { t.beginPath(); if (ty === 'wipeL') t.rect(w * (1 - p), 0, w * p + 1, h); else if (ty === 'wipeR') t.rect(0, 0, w * p, h); else t.rect(0, 0, w, h * p); t.clip(); } });
  }
  else if (ty === 'iris') { A({}); B({ clip: function (t, w, h) { t.beginPath(); t.arc(w / 2, h / 2, Math.hypot(w, h) / 2 * p + 0.5, 0, 7); t.clip(); } }); }
  else if (ty === 'zoom') { if (p < 0.5) A({ sc: 1 + p * 1.2, alpha: 1 - p * 0.6, blur: p * 30 }); else B({ sc: 0.7 + 0.3 * p, alpha: Math.min(1, (p - 0.5) * 3), blur: (1 - p) * 30 }); }
  else if (ty === 'blur') { A({ blur: p * 40 }); B({ alpha: p, blur: (1 - p) * 40 }); }
  else if (ty === 'whip') { if (p < 0.5) A({ dx: -p * 1.4, blur: p * 80 }); else B({ dx: (1 - p) * 1.4, blur: (1 - p) * 80 }); }
  else { A({}); B({ alpha: p }); }
}
// --------------------------------------------------------------- one frame
function trackShown(t) { return !t.hidden; }
function renderAt(x, T) {
  var W = x.canvas.width, H = x.canvas.height, k = W / P.w;
  x.save(); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none';
  x.fillStyle = P.bg || '#000'; x.fillRect(0, 0, W, H); x.restore();
  vTracks().forEach(function (tr) {
    if (!trackShown(tr)) return;
    var r = null;
    for (var i = 0; i < P.trans.length; i++) {
      var q = P.trans[i], a = clip(q.a); if (!a || a.track !== tr.id) continue;
      var w = transWin(q); if (T >= w[0] && T < w[2]) { r = q; break; }
    }
    if (r) { drawTransition(x, k, r, T); return; }
    var cs = onTrack(tr.id);
    for (var j = 0; j < cs.length; j++) { var c = cs[j]; if (T >= c.start && T < cEnd(c) && isVisual(c)) { drawClip(x, k, c, T - c.start, null, T); break; } }
  });
}
// --------------------------------------------------------------- playback
function clipWin(c) {   // when a clip's media is needed, including transition overlaps
  var s = c.start, e = cEnd(c);
  P.trans.forEach(function (r) { if (r.a === c.id || r.b === c.id) { var w = transWin(r); if (r.a === c.id) e = Math.max(e, w[2]); else s = Math.min(s, w[0]); } });
  return [s, e];
}
function audioMix(c, T) {   // sound crossfades through every transition
  var g = 1;
  P.trans.forEach(function (r) {
    if (r.a !== c.id && r.b !== c.id) return;
    var w = transWin(r); if (T < w[0] || T >= w[2]) return;
    var p = (T - w[0]) / ((w[2] - w[0]) || 1); g *= r.a === c.id ? Math.cos(p * Math.PI / 2) : Math.sin(p * Math.PI / 2);
  });
  if (T > cEnd(c) && !P.trans.some(function (r) { return r.a === c.id; })) g = 0;
  return g;
}
function audible(c) {
  var tr = track(c.track); if (!tr || tr.muted || !hasAudio(c)) return false;
  var solo = P.tracks.some(function (t) { return t.solo; });
  return !solo || tr.solo;
}
function clipGain(c, T) { var lt = clamp(T - c.start, 0, c.dur); return audible(c) ? dbGain(pv(c, 'vol', lt)) * fadeK(c, lt) * audioMix(c, T) : 0; }
function syncMedia(playing) {
  var T = S.t, want = {};
  P.clips.forEach(function (c) {
    if (c.type !== 'video' && c.type !== 'audio') return;
    var w = clipWin(c), tr = track(c.track);
    var soon = playing && T < w[0] && w[0] - T < 1.2;   // get the next clip ready before it starts
    if (!soon && (T < w[0] || T >= w[1])) return;
    if (c.type === 'video' && tr && tr.hidden && !hasAudio(c)) return;
    var e = mediaEl(c); if (!e) return; want[c.id] = 1;
    var m = media(c.media), st = clamp(c.in + (Math.max(T, w[0]) - c.start) * c.speed, 0, Math.max(0, m.dur - 0.02));
    if (soon) { if (!e.el.paused) e.el.pause(); if (Math.abs(e.el.currentTime - st) > 0.05) e.el.currentTime = st; return; }
    var g = clipGain(c, T);
    if (e.gain) { e.el.muted = false; e.gain.gain.value = g; if (e.pan) e.pan.pan.value = clamp(pv(c, 'pan', T - c.start) / 100, -1, 1); }
    else { e.el.muted = g <= 0; e.el.volume = clamp(g, 0, 1); }
    if (playing && S.rate > 0) {
      var rate = clamp(c.speed * S.rate, 0.0625, 16);
      if (Math.abs(e.el.playbackRate - rate) > 1e-3) e.el.playbackRate = rate;
      if (e.el.paused) { e.el.currentTime = st; var pr = e.el.play(); if (pr) pr.catch(function () {}); }
      else if (Math.abs(e.el.currentTime - st) > 0.3) e.el.currentTime = st;
    } else {
      if (!e.el.paused) e.el.pause();
      if (Math.abs(e.el.currentTime - st) > 0.4 / fps()) e.el.currentTime = st;
    }
  });
  Object.keys(RT.els).forEach(function (id) { if (!want[id] && !RT.els[id].el.paused) RT.els[id].el.pause(); });
}
function rangeEnd() { return S.outPt != null && S.loop ? S.outPt : Math.max(projEnd(), 0.001); }
function rangeStart() { return S.inPt != null && S.loop ? S.inPt : 0; }
var PB = { last: 0 };
function play(rate) {
  if (!P.clips.length) { toast('Add some media to the timeline first'); return; }
  audioCtx().resume(); Object.keys(RT.els).forEach(function (id) { wireAudio(RT.els[id]); });
  S.rate = rate || 1;
  if (S.rate > 0 && S.t >= rangeEnd() - 1e-3) S.t = rangeStart();
  if (S.playing) return;
  S.playing = true; PB.last = performance.now(); dirty('top'); requestAnimationFrame(tick);
}
function pause() { if (!S.playing) return; S.playing = false; S.rate = 1; S.t = snapT(S.t); syncMedia(false); dirty('all'); }
function tick(now) {
  if (!S.playing) return;
  if (!UI.root || !UI.root.isConnected) { S.playing = false; syncMedia(false); return; }
  var dt = Math.min(0.1, (now - PB.last) / 1000); PB.last = now;
  S.t += dt * S.rate;
  var e = rangeEnd(), s = rangeStart();
  if (S.rate > 0 && S.t >= e) { if (S.loop) S.t = s; else { S.t = e; pause(); return; } }
  if (S.rate < 0 && S.t <= 0) { S.t = 0; pause(); return; }
  syncMedia(S.rate > 0);
  if (UI.drawViewer) UI.drawViewer();
  if (UI.drawTimeline) UI.drawTimeline();
  if (UI.drawTime) UI.drawTime();
  if (S.view === 'graph' && UI.drawGraph) UI.drawGraph();
  if (UI.refreshInspector && Math.floor(now / 120) !== PB.ins) { PB.ins = Math.floor(now / 120); UI.refreshInspector(); }
  requestAnimationFrame(tick);
}
function seek(t) { S.t = snapT(clamp(t, 0, Math.max(projEnd() + 30, 60))); if (!S.playing) syncMedia(false); dirty('view'); dirty('tl'); dirty('inspv'); dirty('graph'); if (UI.drawTime) UI.drawTime(); }

// ===================================================================== 04 timeline: drawing, tools, drag and drop, edit operations
var TL = { HW: 172, RH: 30, W: 0, H: 0, dpr: 1, rows: [], drag: null, hover: null, snapX: null, ghost: null, contentH: 0 };
var CLIPC = { video: '#6840ff', image: '#3f6ff0', text: '#c6f432', color: '#ff7a45', adjust: '#8d8d93', audio: '#14a679' };
var DRAG = null;   // what is being dragged in from the side panels: { kind: 'media'|'trans'|'text'|'gen'|'fx', id }
function shade(col, k) { var c = hexRgb(col); return 'rgb(' + c.map(function (v) { return Math.round(v * k); }).join(',') + ')'; }
function dispList(kind) { return kind === 'video' ? vTracks().slice().reverse() : aTracks(); }   // top to bottom, as shown
function tlRows() {
  var rows = [], y = TL.RH - S.scrollY;
  dispList('video').forEach(function (t) { var h = t.h || 62; rows.push({ t: t, y: y, h: h }); y += h + 2; });
  y += 6;
  dispList('audio').forEach(function (t) { var h = t.h || 50; rows.push({ t: t, y: y, h: h }); y += h + 2; });
  TL.rows = rows; TL.contentH = y + S.scrollY - TL.RH; return rows;
}
function tx2x(t) { return TL.HW + t * S.pps - S.scrollX; }
function x2t(x) { return (x - TL.HW + S.scrollX) / S.pps; }
function rowAt(y) { for (var i = 0; i < TL.rows.length; i++) { var r = TL.rows[i]; if (y >= r.y && y < r.y + r.h + 2) return r; } return null; }
function rowOf(tid) { for (var i = 0; i < TL.rows.length; i++) if (TL.rows[i].t.id === tid) return TL.rows[i]; return null; }
function locked(c) { var t = track(c.track); return t && t.locked; }
function setSel(ids) { S.sel = ids; S.selTr = null; S.selKeys = []; dirty('insp'); dirty('tl'); dirty('graph'); dirty('view'); }

// --------------------------------------------------------------- snapping
function snapPts(excl) {
  excl = excl || [];
  var p = [0, S.t];
  P.clips.forEach(function (c) { if (excl.indexOf(c.id) < 0) p.push(c.start, cEnd(c)); });
  P.markers.forEach(function (m) { p.push(m.t); });
  if (S.inPt != null) p.push(S.inPt); if (S.outPt != null) p.push(S.outPt);
  return p;
}
function snapTo(t, pts, off) {   // off = the snap key was held down, which flips snapping
  var on = S.snap !== !!off;
  if (!on) return { t: t, hit: null };
  var best = null, th = 9 / S.pps;
  pts.forEach(function (p) { var d = Math.abs(p - t); if (d < th && (best == null || d < Math.abs(best - t))) best = p; });
  return best == null ? { t: t, hit: null } : { t: best, hit: best };
}

// --------------------------------------------------------------- hit testing
var HEADBTN = { video: ['eye', 'mute', 'lock'], audio: ['mute', 'solo', 'lock'] };
function headBtnAt(r, x, y) {
  var bs = HEADBTN[r.t.kind], cy = r.y + r.h / 2;
  if (Math.abs(y - cy) > 12) return null;
  for (var i = 0; i < bs.length; i++) { var bx = TL.HW - 10 - (bs.length - i) * 26; if (x >= bx && x < bx + 24) return bs[i]; }
  return null;
}
function transOnTrack(tid) { return P.trans.filter(function (r) { var a = clip(r.a); return a && a.track === tid; }); }
function keyTimes(c) {
  var ts = [];
  Object.keys(c.kf || {}).forEach(function (k) { (c.kf[k] || []).forEach(function (q) { if (!ts.some(function (t) { return Math.abs(t - q.t) < 1e-4; })) ts.push(q.t); }); });
  return ts.sort(function (a, b) { return a - b; });
}
function tlHit(x, y) {
  if (y < TL.RH) {
    if (x < TL.HW) return { k: 'corner', btn: x < TL.HW / 2 ? 'addV' : 'addA' };
    for (var i = 0; i < P.markers.length; i++) if (Math.abs(tx2x(P.markers[i].t) - x) < 6 && y > TL.RH - 16) return { k: 'marker', m: P.markers[i] };
    return { k: 'ruler' };
  }
  var r = rowAt(y); if (!r) return { k: 'empty' };
  if (x < TL.HW) return { k: 'head', r: r, btn: headBtnAt(r, x, y) };
  var t = x2t(x), band = y < r.y + r.h * 0.5;
  if (band) {
    var tl = transOnTrack(r.t.id);
    for (var j = 0; j < tl.length; j++) {
      var w = transWin(tl[j]), a = tx2x(w[0]), b = tx2x(w[2]);
      if (x >= a - 3 && x <= b + 3) return { k: Math.abs(x - a) < 6 ? 'trans-l' : Math.abs(x - b) < 6 ? 'trans-r' : 'trans', tr: tl[j], r: r, t: t };
    }
  }
  var cs = onTrack(r.t.id);
  for (var n = 0; n < cs.length; n++) {
    var c = cs[n], x0 = tx2x(c.start), x1 = tx2x(cEnd(c));
    if (x < x0 || x > x1) continue;
    var hit = { c: c, r: r, t: t };
    if (S.sel.indexOf(c.id) >= 0 && y > r.y + r.h - 15) {
      var kt = keyTimes(c);
      for (var q = 0; q < kt.length; q++) if (Math.abs(tx2x(c.start + kt[q]) - x) < 6) { hit.k = 'key'; hit.kt = kt[q]; return hit; }
    }
    var edge = Math.min(7, (x1 - x0) / 4);
    if (y < r.y + 13 && x1 - x0 > 24) {
      if (Math.abs(x - (x0 + c.fadeIn * S.pps)) < 7) { hit.k = 'fade-l'; return hit; }
      if (Math.abs(x - (x1 - c.fadeOut * S.pps)) < 7) { hit.k = 'fade-r'; return hit; }
    }
    hit.k = x - x0 < edge ? 'trim-l' : x1 - x < edge ? 'trim-r' : 'clip';
    return hit;
  }
  return { k: 'track', r: r, t: t };
}

// --------------------------------------------------------------- drawing
function tickStep() {
  var f = fps(), c = [1 / f, 2 / f, 5 / f, 10 / f, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800];
  for (var i = 0; i < c.length; i++) if (c[i] * S.pps >= 76) return c[i];
  return 3600;
}
function rulerLabel(t, step) {
  var m = Math.floor(t / 60 + 1e-6), s = Math.floor(t - m * 60 + 1e-6), f = Math.round((t - Math.floor(t + 1e-6)) * fps());
  var base = m + ':' + (s < 10 ? '0' : '') + s;
  return step < 1 ? base + ':' + (f < 10 ? '0' : '') + f : base;
}
function nearestThumb(th, t) { var b = th[0]; for (var i = 1; i < th.length; i++) if (Math.abs(th[i].t - t) < Math.abs(b.t - t)) b = th[i]; return b.c; }
function drawWave(x, c, x0, x1, top, h, col) {
  var R = RT.media[c.media]; if (!R || !R.peaks) return;
  var pk = R.peaks, mid = top + h / 2, a = Math.max(x0, TL.HW), b = Math.min(x1, TL.W), g = Math.min(1.6, dbGain(pv(c, 'vol', 0)) || 0);
  x.fillStyle = col;
  for (var px = Math.floor(a); px < b; px++) {
    var s0 = c.in + (px - x0) / S.pps * c.speed, s1 = s0 + c.speed / S.pps, i0 = Math.floor(s0 * 100), i1 = Math.max(i0 + 1, Math.floor(s1 * 100)), m = 0;
    for (var i = i0; i < i1 && i < pk.length; i++) if (pk[i] > m) m = pk[i];
    var v = m / 255 * g * fadeK(c, (px - x0) / S.pps) * h * 0.48; if (v < 0.5) continue;
    x.fillRect(px, mid - v, 1, v * 2);
  }
}
function drawClipBox(x, c, r) {
  var x0 = tx2x(c.start), x1 = tx2x(cEnd(c)); if (x1 < TL.HW || x0 > TL.W) return;
  var y = r.y + 1, h = r.h - 2, w = Math.max(2, x1 - x0), sel = S.sel.indexOf(c.id) >= 0, col = CLIPC[c.type] || '#888';
  var off = r.t.hidden || (r.t.kind === 'audio' && r.t.muted), lightTxt = c.type !== 'text';
  x.save(); x.globalAlpha = off ? 0.38 : 1;
  rrect(x, x0, y, w, h, 5); x.save(); x.clip();
  x.fillStyle = shade(col, 0.36); x.fillRect(x0, y, w, h);
  var wave = c.type === 'audio' || hasAudio(c), wh = c.type === 'audio' ? h - 16 : Math.round(h * 0.3);
  var R = RT.media[c.media];
  if ((c.type === 'video' || c.type === 'image') && R) {
    var ty = y + 16, th = h - 16 - (wave ? wh : 0), src = c.type === 'image' ? R.poster : null, tw = 0;
    if (src) tw = th * (src.naturalWidth || src.width) / (src.naturalHeight || src.height);
    else if (R.thumbs && R.thumbs.length) tw = th * R.thumbs[0].c.width / R.thumbs[0].c.height;
    if (tw > 4 && th > 6) {
      x.globalAlpha = (off ? 0.38 : 1) * 0.9;
      for (var k = Math.max(0, Math.floor((TL.HW - x0) / tw)); x0 + k * tw < Math.min(x1, TL.W); k++) {
        var px = x0 + k * tw, img = src || nearestThumb(R.thumbs, c.in + (k + 0.5) * tw / S.pps * c.speed);
        x.drawImage(img, px, ty, tw, th);
      }
      x.globalAlpha = off ? 0.38 : 1;
    }
  }
  if (c.type === 'color') { x.fillStyle = c.color || '#6840ff'; x.fillRect(x0, y + 16, w, h - 16); }
  if (c.type === 'text') { x.fillStyle = 'rgba(255,255,255,.82)'; x.font = '500 12px "Haffer VF", Arial, sans-serif'; x.fillText(String(tx(c).s).replace(/\n/g, ' ').slice(0, 80), Math.max(x0, TL.HW) + 8, y + 16 + (h - 16) / 2 + 4); }
  if (c.type === 'adjust') {
    x.fillStyle = 'rgba(255,255,255,.07)';
    for (var sx = x0 - h; sx < x1; sx += 12) { x.beginPath(); x.moveTo(sx, y + h); x.lineTo(sx + h, y + 16); x.lineTo(sx + h + 5, y + 16); x.lineTo(sx + 5, y + h); x.fill(); }
  }
  if (wave) {
    if (c.type !== 'audio') { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(x0, y + h - wh, w, wh); }
    drawWave(x, c, x0, x1, c.type === 'audio' ? y + 16 : y + h - wh, wh, c.type === 'audio' ? '#7ff0c6' : 'rgba(198,244,50,.85)');
  }
  // fades
  [[c.fadeIn, x0, 1], [c.fadeOut, x1, -1]].forEach(function (f) {
    if (!(f[0] > 0)) return; var fx = f[1] + f[2] * f[0] * S.pps;
    x.fillStyle = 'rgba(0,0,0,.42)'; x.beginPath(); x.moveTo(f[1], y); x.lineTo(fx, y); x.lineTo(f[1], y + h); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1; x.beginPath(); x.moveTo(f[1], y + h); x.lineTo(fx, y); x.stroke();
  });
  // name strip
  x.fillStyle = col; x.fillRect(x0, y, w, 16);
  x.fillStyle = lightTxt ? '#fff' : '#131313'; x.font = '600 11px "Haffer VF", Arial, sans-serif';
  var label = (c.name || c.type) + (c.speed !== 1 ? '  ·  ' + Math.round(c.speed * 100) + '%' : '') + (c.noAudio ? '  ·  sound off' : '');
  x.fillText(label, Math.max(x0, TL.HW) + 6, y + 12);
  x.restore();
  // fade handles
  if (w > 24) {
    x.fillStyle = '#fff';
    x.fillRect(x0 + c.fadeIn * S.pps - 3, y + 1, 6, 6); x.fillRect(x1 - c.fadeOut * S.pps - 3, y + 1, 6, 6);
  }
  // outline
  rrect(x, x0 + 0.5, y + 0.5, w - 1, h - 1, 5);
  x.lineWidth = sel ? 2 : 1; x.strokeStyle = sel ? '#fff' : 'rgba(0,0,0,.6)'; x.stroke();
  // keyframes of the selected clip
  if (sel) {
    keyTimes(c).forEach(function (t) {
      var kx = tx2x(c.start + t), ky = y + h - 7, on = Math.abs(c.start + t - S.t) < 0.5 / fps();
      x.fillStyle = on ? '#c6f432' : '#fff'; x.strokeStyle = '#131313'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(kx, ky - 5); x.lineTo(kx + 5, ky); x.lineTo(kx, ky + 5); x.lineTo(kx - 5, ky); x.closePath(); x.fill(); x.stroke();
    });
  }
  x.restore();
}
function drawTransBox(x, r, q) {
  var w = transWin(q), a = tx2x(w[0]), b = tx2x(w[2]), c = tx2x(w[1]), y = r.y + 3, h = Math.max(16, r.h * 0.5 - 4), sel = S.selTr === q.id;
  if (b < TL.HW || a > TL.W) return;
  x.save();
  rrect(x, a, y, Math.max(6, b - a), h, 4);
  x.fillStyle = sel ? 'rgba(198,244,50,.92)' : 'rgba(255,255,255,.86)'; x.fill();
  x.strokeStyle = '#131313'; x.lineWidth = 1; x.stroke();
  x.strokeStyle = 'rgba(19,19,19,.35)'; x.beginPath(); x.moveTo(a, y + h); x.lineTo(b, y); x.stroke();
  x.strokeStyle = '#131313'; x.setLineDash([2, 2]); x.beginPath(); x.moveTo(c, y); x.lineTo(c, y + h); x.stroke(); x.setLineDash([]);
  if (b - a > 50) { x.fillStyle = '#131313'; x.font = '600 10px "Haffer VF", Arial, sans-serif'; x.textAlign = 'center'; x.fillText(TRANS[q.type].l, (a + b) / 2, y + h / 2 + 3.5); x.textAlign = 'left'; }
  x.restore();
}
function drawIcon(x, kind, bx, by, on) {
  x.save(); x.strokeStyle = x.fillStyle = on ? '#131313' : 'rgba(255,255,255,.75)'; x.lineWidth = 1.5;
  var cx = bx + 12, cy = by + 11;
  if (kind === 'eye') {
    x.beginPath(); x.ellipse(cx, cy, 7, 4.2, 0, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, 1.9, 0, 7); x.fill();
    if (on) { x.beginPath(); x.moveTo(cx - 7, cy + 6); x.lineTo(cx + 7, cy - 6); x.stroke(); }
  } else if (kind === 'lock') {
    x.strokeRect(cx - 5, cy - 1, 10, 7); x.beginPath(); x.arc(cx, cy - 2, 3.4, Math.PI, 0); x.stroke();
  } else { x.font = '700 11px "Haffer Mono", monospace'; x.textAlign = 'center'; x.fillText(kind === 'mute' ? 'M' : 'S', cx, cy + 4); }
  x.restore();
}
function drawHeads(x, rows) {
  x.fillStyle = '#1b1919'; x.fillRect(0, TL.RH, TL.HW, TL.H - TL.RH);
  x.save(); x.beginPath(); x.rect(0, TL.RH, TL.HW, TL.H - TL.RH); x.clip();
  rows.forEach(function (r) {
    var t = r.t;
    x.fillStyle = t.kind === 'video' ? '#232020' : '#1f2321'; rrect(x, 6, r.y + 1, TL.HW - 10, r.h - 2, 6); x.fill();
    x.fillStyle = t.kind === 'video' ? '#6840ff' : '#14a679'; x.fillRect(6, r.y + 6, 3, r.h - 12);
    x.fillStyle = '#efeeec'; x.font = '600 12px "Haffer VF", Arial, sans-serif'; x.fillText(t.name, 16, r.y + r.h / 2 + 4);
    HEADBTN[t.kind].forEach(function (b, i) {
      var bx = TL.HW - 10 - (HEADBTN[t.kind].length - i) * 26, by = r.y + r.h / 2 - 11;
      var on = b === 'eye' ? t.hidden : b === 'mute' ? t.muted : b === 'solo' ? t.solo : t.locked;
      rrect(x, bx, by, 24, 22, 5); x.fillStyle = on ? (b === 'solo' ? '#c6f432' : b === 'lock' ? '#ff7a45' : '#efeeec') : 'rgba(255,255,255,.06)'; x.fill();
      drawIcon(x, b, bx, by, on);
    });
  });
  x.restore();
  // corner: add tracks
  x.fillStyle = '#1b1919'; x.fillRect(0, 0, TL.HW, TL.RH);
  x.font = '600 11px "Haffer VF", Arial, sans-serif'; x.fillStyle = 'rgba(255,255,255,.7)';
  x.fillText('+ Video track', 10, 19); x.fillText('+ Audio', TL.HW / 2 + 14, 19);
  x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(TL.HW / 2 + 4, 7, 1, 16); x.fillRect(TL.HW - 1, 0, 1, TL.H);
}
function drawRuler(x) {
  var W = TL.W, step = tickStep(), minor = step >= 1 / fps() * 5 ? step / 5 : 0;
  x.fillStyle = '#1b1919'; x.fillRect(TL.HW, 0, W - TL.HW, TL.RH);
  x.save(); x.beginPath(); x.rect(TL.HW, 0, W - TL.HW, TL.RH); x.clip();
  if (S.inPt != null || S.outPt != null) {
    var a = tx2x(S.inPt || 0), b = tx2x(S.outPt != null ? S.outPt : projEnd());
    x.fillStyle = 'rgba(104,64,255,.45)'; x.fillRect(a, 0, b - a, TL.RH);
  }
  var t0 = Math.max(0, Math.floor(x2t(TL.HW) / step) * step), t1 = x2t(W);
  x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '10px "Haffer Mono", monospace';
  for (var t = t0; t <= t1 + step; t += step) {
    var px = Math.round(tx2x(t)) + 0.5;
    x.fillRect(px, TL.RH - 12, 1, 12); x.fillText(rulerLabel(t, step), px + 4, 12);
    if (minor) for (var m = 1; m < 5; m++) x.fillRect(Math.round(tx2x(t + m * minor)), TL.RH - 5, 1, 5);
  }
  P.markers.forEach(function (mk) {
    var mx = tx2x(mk.t); x.fillStyle = mk.color || '#ffb020';
    x.beginPath(); x.moveTo(mx - 5, TL.RH - 14); x.lineTo(mx + 5, TL.RH - 14); x.lineTo(mx + 5, TL.RH - 6); x.lineTo(mx, TL.RH - 1); x.lineTo(mx - 5, TL.RH - 6); x.fill();
    if (mk.label) { x.font = '600 10px "Haffer VF", Arial'; x.fillText(mk.label, mx + 8, TL.RH - 6); }
  });
  var ph = tx2x(S.t);
  x.fillStyle = '#c6f432'; x.beginPath(); x.moveTo(ph - 6, TL.RH - 14); x.lineTo(ph + 6, TL.RH - 14); x.lineTo(ph + 6, TL.RH - 6); x.lineTo(ph, TL.RH); x.lineTo(ph - 6, TL.RH - 6); x.fill();
  x.restore();
  x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(TL.HW, TL.RH - 1, W - TL.HW, 1);
}
UI.drawTimeline = function () {
  var cv = UI.tl; if (!cv || !TL.W) return;
  var x = cv.getContext('2d'), W = TL.W, H = TL.H;
  x.setTransform(TL.dpr, 0, 0, TL.dpr, 0, 0);
  // keep the playhead on screen while playing
  if (S.playing) { var ph = tx2x(S.t); if (ph > W - 30 || ph < TL.HW) S.scrollX = Math.max(0, S.t * S.pps - (W - TL.HW) * 0.1); }
  x.fillStyle = '#121111'; x.fillRect(0, 0, W, H);
  var rows = tlRows();
  x.save(); x.beginPath(); x.rect(TL.HW, TL.RH, W - TL.HW, H - TL.RH); x.clip();
  rows.forEach(function (r) { x.fillStyle = r.t.kind === 'video' ? '#171616' : '#151716'; x.fillRect(TL.HW, r.y, W - TL.HW, r.h); });
  var step = tickStep(); x.fillStyle = 'rgba(255,255,255,.025)';
  for (var t = Math.floor(x2t(TL.HW) / step) * step; t < x2t(W); t += step) x.fillRect(Math.round(tx2x(t)), TL.RH, 1, H);
  if (S.inPt != null || S.outPt != null) {
    var ia = tx2x(S.inPt || 0), ib = tx2x(S.outPt != null ? S.outPt : projEnd());
    x.fillStyle = 'rgba(104,64,255,.07)'; x.fillRect(ia, TL.RH, ib - ia, H);
  }
  rows.forEach(function (r) { if (r.y + r.h < TL.RH || r.y > H) return; onTrack(r.t.id).forEach(function (c) { drawClipBox(x, c, r); }); });
  rows.forEach(function (r) { transOnTrack(r.t.id).forEach(function (q) { drawTransBox(x, r, q); }); });
  var g = TL.ghost;
  if (g && g.r) {
    if (g.cut != null) { var cx = tx2x(g.cut); x.fillStyle = 'rgba(198,244,50,.9)'; x.fillRect(cx - 18, g.r.y + 3, 36, g.r.h * 0.5 - 4); }
    else if (g.c) { var c0 = tx2x(g.c.start), c1 = tx2x(cEnd(g.c)); x.strokeStyle = '#c6f432'; x.lineWidth = 3; x.strokeRect(c0 + 1.5, g.r.y + 1.5, c1 - c0 - 3, g.r.h - 3); }
    else { var gx = tx2x(g.start); x.fillStyle = 'rgba(198,244,50,.28)'; x.fillRect(gx, g.r.y + 1, g.dur * S.pps, g.r.h - 2); x.strokeStyle = '#c6f432'; x.lineWidth = 1.5; x.strokeRect(gx + 0.5, g.r.y + 1.5, g.dur * S.pps - 1, g.r.h - 3); }
  }
  var d = TL.drag;
  if (d && d.k === 'marquee') { x.fillStyle = 'rgba(198,244,50,.1)'; x.strokeStyle = 'rgba(198,244,50,.8)'; x.lineWidth = 1; var mx = Math.min(d.x0, d.x1), my = Math.min(d.y0, d.y1); x.fillRect(mx, my, Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)); x.strokeRect(mx + 0.5, my + 0.5, Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)); }
  if (TL.snapX != null) { x.strokeStyle = '#c6f432'; x.setLineDash([4, 3]); x.lineWidth = 1; x.beginPath(); x.moveTo(tx2x(TL.snapX) + 0.5, TL.RH); x.lineTo(tx2x(TL.snapX) + 0.5, H); x.stroke(); x.setLineDash([]); }
  var hv = TL.hover;
  if (S.tool === 'blade' && hv && hv.c && !d) { var bx = tx2x(snapTo(hv.t, [S.t]).t); x.strokeStyle = '#ff5a5a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx, hv.r.y); x.lineTo(bx, hv.r.y + hv.r.h); x.stroke(); }
  P.markers.forEach(function (mk) { x.fillStyle = 'rgba(255,176,32,.35)'; x.fillRect(Math.round(tx2x(mk.t)), TL.RH, 1, H); });
  x.restore();
  drawRuler(x); drawHeads(x, rows);
  var px = tx2x(S.t);
  if (px >= TL.HW) { x.fillStyle = '#c6f432'; x.fillRect(Math.round(px) - 0.5, TL.RH - 1, 1.5, H); }
};

// --------------------------------------------------------------- edit operations (used by the mouse, keys and menus)
function firstTrack(kind, start, dur) {   // the lowest track of this kind that is free over the span (overlays go above the footage)
  var L = kind === 'video' ? vTracks() : aTracks();
  for (var i = 0; i < L.length; i++) {
    if (L[i].locked) continue;
    if (dur == null || !onTrack(L[i].id).some(function (c) { return c.start < start + dur - 1e-6 && cEnd(c) > start + 1e-6; })) return L[i];
  }
  return addTrack(kind);
}
function overlayTrack(start, dur) {   // titles and layers go above the footage when V1 has clips
  var V = vTracks();
  if (!onTrack(V[0].id).length && !V[0].locked) return V[0];
  for (var i = 1; i < V.length; i++) if (!V[i].locked && !onTrack(V[i].id).some(function (c) { return c.start < start + dur - 1e-6 && cEnd(c) > start + 1e-6; })) return V[i];
  return addTrack('video');
}
function placeMedia(mid, trackId, start) {
  var m = media(mid); if (!m) return null;
  if (m.missing) { toast('This file is no longer stored in this browser. Import it again.'); return null; }
  if (!m.dur) { toast('Still reading ' + m.name + '…'); return null; }
  var need = m.kind === 'audio' ? 'audio' : 'video', tr = track(trackId), dur = m.kind === 'image' ? 5 : Math.floor(m.dur * fps() + 1e-6) / fps();
  if (start == null) {   // the Add button: footage goes on the end of V1, sound starts at the playhead
    if (need === 'video') { tr = vTracks()[0]; start = onTrack(tr.id).reduce(function (e, c) { return Math.max(e, cEnd(c)); }, 0); }
    else { start = S.t; tr = firstTrack('audio', start, dur); }
  }
  if (!tr || tr.kind !== need || tr.locked) tr = firstTrack(need, start, dur);
  var c = makeClip(m.kind, tr.id, Math.max(0, start), dur, { media: mid, name: m.name.replace(/\.[^.]+$/, '') });
  P.clips.push(c); overwrite(c); setSel([c.id]); commit('Add ' + c.name);
  return c;
}
function placeText(preset, trackId, start) {
  start = start == null ? S.t : start;
  var tr = track(trackId); if (!tr || tr.kind !== 'video' || tr.locked) tr = overlayTrack(start, (preset && preset.dur) || 3);
  var pr = preset || {}, c = makeClip('text', tr.id, start, pr.dur || 3, { name: pr.name || 'Text', text: Object.assign({}, pr.text || {}) });
  if (pr.p) c.p = copy(pr.p);
  P.clips.push(c); overwrite(c); setSel([c.id]); commit('Add text');
  return c;
}
function placeGen(kind, trackId, start) {
  start = start == null ? S.t : start;
  var tr = track(trackId); if (!tr || tr.kind !== 'video' || tr.locked) tr = overlayTrack(start, 5);
  var c = makeClip(kind, tr.id, start, 5, kind === 'color' ? { name: 'Colour', color: '#6840ff' } : { name: 'Adjustment layer' });
  P.clips.push(c); overwrite(c); setSel([c.id]); commit(kind === 'color' ? 'Add colour' : 'Add adjustment layer');
  return c;
}
function findCut(r, t) {   // the nearest cut between two touching clips on a row
  var cs = onTrack(r.t.id), best = null, lim = Math.max(0.6, 44 / S.pps);
  for (var i = 0; i < cs.length - 1; i++) {
    var a = cs[i], b = cs[i + 1];
    if (Math.abs(cEnd(a) - b.start) > 0.5 / fps()) continue;
    var d = Math.abs(cEnd(a) - t); if (d < lim && (!best || d < best.d)) best = { a: a, b: b, d: d, cut: cEnd(a) };
  }
  return best;
}
function placeTrans(type, a, b) {
  var old = P.trans.filter(function (q) { return q.a === a.id && q.b === b.id; })[0];
  if (old) P.trans = P.trans.filter(function (q) { return q !== old; });
  var r = newTrans(type, a, b); P.trans.push(r);
  S.sel = []; S.selTr = r.id; dirty('insp'); commit('Add ' + TRANS[type].l);
  return r;
}
function transAtPlayhead(type) {   // the Add button on a transition: the cut nearest the playhead on a selected track (or any)
  var rows = tlRows(), best = null;
  rows.forEach(function (r) {
    if (r.t.kind !== 'video' || r.t.locked) return;
    var f = findCut(r, S.t); if (!f) return;
    if (S.sel.length && S.sel.indexOf(f.a.id) < 0 && S.sel.indexOf(f.b.id) < 0) f.d += 100;
    if (!best || f.d < best.d) best = f;
  });
  if (!best || best.d > 100 + 2) {
    // no cut near the playhead: take the nearest cut anywhere
    rows.forEach(function (r) { var cs = onTrack(r.t.id); for (var i = 0; i < cs.length - 1; i++) if (Math.abs(cEnd(cs[i]) - cs[i + 1].start) < 0.5 / fps()) { var d = Math.abs(cEnd(cs[i]) - S.t); if (!best || d < best.d) best = { a: cs[i], b: cs[i + 1], d: d }; } });
  }
  if (!best) { toast('Put two clips side by side on a track first: transitions go on the cut between them.', 3600); return null; }
  return placeTrans(type, best.a, best.b);
}
function opSplit(all) {
  var t = S.t, targets = selClips().filter(function (c) { return t > c.start && t < cEnd(c); });
  if (!targets.length || all) targets = P.clips.filter(function (c) { return t > c.start && t < cEnd(c) && !locked(c); });
  if (!targets.length) { toast('Nothing under the playhead to split'); return; }
  targets.forEach(function (c) { splitAt(c, t); });
  commit('Split'); toast('Split at ' + tc(t));
}
function opDelete(ripple) {
  if (S.selTr) { P.trans = P.trans.filter(function (q) { return q.id !== S.selTr; }); S.selTr = null; commit('Delete transition'); return; }
  var cs = selClips().filter(function (c) { return !locked(c); }); if (!cs.length) return;
  cs.sort(function (a, b) { return b.start - a.start; }).forEach(function (c) {
    removeClip(c);
    if (ripple) onTrack(c.track).forEach(function (o) { if (o.start >= cEnd(c) - 1e-6) o.start = snapT(o.start - c.dur); });
  });
  setSel([]); commit(ripple ? 'Ripple delete' : 'Delete');
}
function opDuplicate() {
  var cs = selClips(); if (!cs.length) return;
  var end = Math.max.apply(null, cs.map(cEnd)), st = Math.min.apply(null, cs.map(function (c) { return c.start; })), out = [];
  cs.forEach(function (c) { var n = copy(c); n.id = uid('c'); n.start = snapT(c.start - st + end); P.clips.push(n); out.push(n.id); });
  out.forEach(function (id) { overwrite(clip(id), out); }); setSel(out); commit('Duplicate');
}
var CB = null;
function opCopy(cut) {
  var cs = selClips(); if (!cs.length) return;
  CB = cs.map(copy); toast((cut ? 'Cut ' : 'Copied ') + cs.length + (cs.length === 1 ? ' clip' : ' clips'));
  if (cut) opDelete(false);
}
function opPaste() {
  if (!CB || !CB.length) return toast('Nothing copied yet');
  var st = Math.min.apply(null, CB.map(function (c) { return c.start; })), out = [];
  CB.forEach(function (c) {
    var n = copy(c); n.id = uid('c'); n.start = snapT(S.t + c.start - st);
    var tr = track(n.track); if (!tr || tr.locked) tr = firstTrack(n.type === 'audio' ? 'audio' : 'video', n.start, n.dur); n.track = tr.id;
    if (n.media && !media(n.media)) return;
    P.clips.push(n); out.push(n.id);
  });
  out.forEach(function (id) { overwrite(clip(id), out); }); setSel(out); commit('Paste');
  seek(S.t + Math.max.apply(null, CB.map(function (c) { return cEnd(c) - st; })));
}
function opNudge(frames) {
  var cs = selClips().filter(function (c) { return !locked(c); }); if (!cs.length) return false;
  var dt = frames / fps(), mn = Math.min.apply(null, cs.map(function (c) { return c.start; }));
  if (mn + dt < 0) dt = -mn;
  cs.forEach(function (c) { c.start = snapT(c.start + dt); });
  cs.forEach(function (c) { overwrite(c, S.sel); }); commit('Nudge'); return true;
}
function opMarker() {
  var ex = P.markers.filter(function (m) { return Math.abs(m.t - S.t) < 0.5 / fps(); })[0];
  if (ex) { P.markers = P.markers.filter(function (m) { return m !== ex; }); commit('Remove marker'); return; }
  P.markers.push({ id: uid('k'), t: snapT(S.t), label: '', color: '#ffb020' }); commit('Add marker');
}
function opSpeed(c, sp) {
  sp = clamp(sp, 0.1, 16); var k = c.speed / sp;
  c.dur = snapT(Math.min(c.dur * k, maxDur(Object.assign({}, c, { speed: sp }))));
  Object.keys(c.kf || {}).forEach(function (p) { c.kf[p].forEach(function (q) { q.t *= k; }); });
  c.speed = sp; c.fadeIn = Math.min(c.fadeIn, c.dur); c.fadeOut = Math.min(c.fadeOut, c.dur);
  overwrite(c); commit('Speed ' + Math.round(sp * 100) + '%');
}
function opExtractAudio(c) {   // move a video's sound onto its own audio track, so it can be cut on its own
  if (c.type !== 'video' || !hasAudio(c)) return;
  var tr = firstTrack('audio', c.start, c.dur);
  var a = makeClip('audio', tr.id, c.start, c.dur, { media: c.media, in: c.in, speed: c.speed, name: c.name + ' (sound)', fadeIn: c.fadeIn, fadeOut: c.fadeOut });
  ['vol', 'pan'].forEach(function (k) { if (c.p && c.p[k] != null) a.p[k] = c.p[k]; if (c.kf && c.kf[k]) { a.kf[k] = copy(c.kf[k]); delete c.kf[k]; } });
  c.noAudio = true; P.clips.push(a); overwrite(a); setSel([a.id]); commit('Separate the sound');
}
function opSelectAll() { setSel(P.clips.filter(function (c) { return !locked(c); }).map(function (c) { return c.id; })); }
function opCloseGap(r, t) {   // remove the empty space under the mouse, pulling later clips back
  var cs = onTrack(r.t.id), prevEnd = 0, next = null;
  cs.forEach(function (c) { if (cEnd(c) <= t + 1e-6) prevEnd = Math.max(prevEnd, cEnd(c)); else if (!next && c.start >= t) next = c; });
  if (!next) return; var gap = next.start - prevEnd; if (gap <= 1e-6) return;
  cs.forEach(function (c) { if (c.start >= next.start - 1e-6) c.start = snapT(c.start - gap); });
  commit('Close gap');
}
function tlZoom(f, px) {
  px = px == null ? Math.max(TL.HW, Math.min(TL.W, tx2x(S.t))) : px;
  var t = x2t(px); S.pps = clamp(S.pps * f, 1.5, 2400);
  S.scrollX = Math.max(0, t * S.pps - (px - TL.HW)); dirty('tl'); if (UI.syncZoom) UI.syncZoom();
}
function tlFit() { S.pps = clamp((TL.W - TL.HW - 40) / Math.max(projEnd(), 5), 1.5, 2400); S.scrollX = 0; dirty('tl'); if (UI.syncZoom) UI.syncZoom(); }

// --------------------------------------------------------------- a small context menu
function showMenu(px, py, items) {
  hideMenu();
  var m = el('div', { class: 'anv-ed__menu', role: 'menu' });
  items.forEach(function (it) {
    if (it === '-') { m.appendChild(el('hr')); return; }
    if (!it) return;
    m.appendChild(el('button', { type: 'button', role: 'menuitem', disabled: it.dis || null, onclick: function () { hideMenu(); it.fn(); } }, [el('span', { text: it.l }), it.k ? el('kbd', { text: it.k }) : null]));
  });
  UI.root.appendChild(m);
  var rb = UI.root.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.min(px - rb.left, rb.width - mw - 8) + 'px'; m.style.top = Math.min(py - rb.top, rb.height - mh - 8) + 'px';
  UI.menu = m;
  setTimeout(function () { document.addEventListener('pointerdown', menuAway, true); }, 0);
}
function menuAway(e) { if (UI.menu && !UI.menu.contains(e.target)) hideMenu(); }
function hideMenu() { if (UI.menu) { UI.menu.remove(); UI.menu = null; } document.removeEventListener('pointerdown', menuAway, true); }

// --------------------------------------------------------------- mouse
function tlPos(e) { var b = UI.tl.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
function neighbours(c) { var L = onTrack(c.track), i = L.indexOf(c); return [L[i - 1] || null, L[i + 1] || null]; }
function laterOn(c, from) { return onTrack(c.track).filter(function (o) { return o !== c && o.start >= from - 1e-6; }).map(function (o) { return { c: o, s: o.start }; }); }
function tlDown(e) {
  if (e.button !== 0) return;
  hideMenu();
  var p = tlPos(e), h = tlHit(p[0], p[1]), d = null, snapKey = e.ctrlKey || e.metaKey;
  if (UI.root) UI.root.focus({ preventScroll: true });
  if (h.k === 'corner') { var nt = addTrack(h.btn === 'addV' ? 'video' : 'audio'); commit('Add track ' + nt.name); return; }
  if (h.k === 'head') {
    if (!h.btn) return;
    var t = h.r.t, f = { eye: 'hidden', mute: 'muted', solo: 'solo', lock: 'locked' }[h.btn];
    t[f] = !t[f]; if (h.btn === 'lock' && t.locked) S.sel = S.sel.filter(function (id) { var c = clip(id); return c && c.track !== t.id; });
    commit((t[f] ? '' : 'Un-') + f + ' ' + t.name); syncMedia(S.playing); return;
  }
  if (h.k === 'ruler') { if (S.playing) pause(); d = { k: 'scrub' }; seek(snapTo(x2t(p[0]), snapPts(), snapKey).t); }
  else if (h.k === 'marker') d = { k: 'marker', m: h.m, x0: p[0], t0: h.m.t };
  else if (h.k === 'trans' || h.k === 'trans-l' || h.k === 'trans-r') {
    S.sel = []; S.selTr = h.tr.id; S.selKeys = []; dirty('insp'); dirty('tl'); dirty('graph');
    if (h.k !== 'trans') d = { k: h.k, tr: h.tr, o: copy(h.tr) };
  }
  else if (h.c) {
    var c = h.c;
    if (locked(c)) { toast('That track is locked'); return; }
    if (S.tool === 'blade') {
      var bt = snapTo(h.t, [S.t]).t;
      if (e.shiftKey) P.clips.filter(function (o) { return bt > o.start && bt < cEnd(o) && !locked(o); }).forEach(function (o) { splitAt(o, bt); });
      else splitAt(c, bt);
      commit('Split'); return;
    }
    var was = S.sel.indexOf(c.id) >= 0;
    if (e.shiftKey) { setSel(was ? S.sel.filter(function (id) { return id !== c.id; }) : S.sel.concat([c.id])); if (was) return; }
    else if (!was) setSel([c.id]);
    else { S.selTr = null; dirty('insp'); }
    var o = { start: c.start, dur: c.dur, in: c.in, kf: copy(c.kf || {}), fadeIn: c.fadeIn, fadeOut: c.fadeOut };
    if (h.k === 'clip') d = { k: 'move', x0: p[0], y0: p[1], lead: c, alt: e.altKey, reselect: was && !e.shiftKey && S.sel.length > 1 };
    else if (h.k === 'trim-l') d = { k: 'trim-l', c: c, o: o, later: laterOn(c, cEnd(c)), nb: neighbours(c), pts: snapPts([c.id]) };
    else if (h.k === 'trim-r') d = { k: 'trim-r', c: c, o: o, later: laterOn(c, cEnd(c)), nb: neighbours(c), pts: snapPts([c.id]) };
    else if (h.k === 'fade-l' || h.k === 'fade-r') d = { k: h.k, c: c };
    else if (h.k === 'key') {
      var ks = []; Object.keys(c.kf || {}).forEach(function (k) { c.kf[k].forEach(function (q) { if (Math.abs(q.t - h.kt) < 1e-4) ks.push(q); }); });
      d = { k: 'key', c: c, ks: ks, x0: p[0], kt: h.kt, moved: false };
    }
  }
  else { d = { k: 'marquee', x0: p[0], y0: p[1], x1: p[0], y1: p[1], base: e.shiftKey ? S.sel.slice() : [] }; if (!e.shiftKey) setSel([]); }
  if (d) { d.snapKey = snapKey; TL.drag = d; UI.tl.setPointerCapture(e.pointerId); }
}
function tlMove(e) {
  var p = tlPos(e), d = TL.drag;
  if (!d) {
    var h = tlHit(p[0], p[1]); TL.hover = h;
    var cur = { 'trim-l': 'ew-resize', 'trim-r': 'ew-resize', 'trans-l': 'ew-resize', 'trans-r': 'ew-resize', 'fade-l': 'nesw-resize', 'fade-r': 'nwse-resize', clip: 'grab', key: 'pointer', trans: 'pointer', ruler: 'text', marker: 'pointer', corner: 'pointer' }[h.k] || 'default';
    if (h.k === 'head' && h.btn) cur = 'pointer';
    if (S.tool === 'blade' && h.c) cur = 'crosshair';
    UI.tl.style.cursor = cur;
    if (S.tool === 'blade') dirty('tl');
    return;
  }
  var sk = e.ctrlKey || e.metaKey, t = x2t(p[0]);
  TL.snapX = null;
  if (d.k === 'scrub') { var s = snapTo(t, snapPts(), sk); seek(s.t); }
  else if (d.k === 'marker') { var sm = snapTo(t, snapPts(), sk); d.m.t = snapT(Math.max(0, sm.t)); d.moved = true; TL.snapX = sm.hit; }
  else if (d.k === 'marquee') {
    d.x1 = p[0]; d.y1 = p[1];
    var t0 = x2t(Math.min(d.x0, d.x1)), t1 = x2t(Math.max(d.x0, d.x1)), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1), ids = d.base.slice();
    TL.rows.forEach(function (r) {
      if (r.y + r.h < y0 || r.y > y1 || r.t.locked) return;
      onTrack(r.t.id).forEach(function (c) { if (cEnd(c) > t0 && c.start < t1 && ids.indexOf(c.id) < 0) ids.push(c.id); });
    });
    S.sel = ids; dirty('insp');
  }
  else if (d.k === 'move') moveDrag(d, p, sk);
  else if (d.k === 'trim-l') {
    var c = d.c, o = d.o, src = c.type === 'video' || c.type === 'audio';
    var minS = src ? o.start - o.in / c.speed : -1e9;
    if (!S.ripple) minS = Math.max(minS, d.nb[0] ? cEnd(d.nb[0]) : 0, 0);
    var sn = snapTo(t, d.pts, sk), ns = clamp(snapT(sn.t), minS, o.start + o.dur - 1 / fps()), dd = ns - o.start;
    TL.snapX = sn.hit != null && Math.abs(sn.hit - ns) < 1e-6 ? ns : null;
    c.in = Math.max(0, o.in + dd * c.speed); c.dur = snapT(o.dur - dd); c.kf = copy(o.kf); shiftKeys(c, -dd);
    c.fadeIn = Math.min(o.fadeIn, c.dur); c.fadeOut = Math.min(o.fadeOut, c.dur - c.fadeIn);
    if (S.ripple) { c.start = o.start; d.later.forEach(function (q) { q.c.start = snapT(q.s - dd); }); } else c.start = ns;
  }
  else if (d.k === 'trim-r') {
    var c2 = d.c, o2 = d.o, maxE = c2.start + maxDur(c2);
    if (!S.ripple && d.nb[1]) maxE = Math.min(maxE, d.nb[1].start);
    var sn2 = snapTo(t, d.pts, sk), ne = clamp(snapT(sn2.t), c2.start + 1 / fps(), maxE), dd2 = ne - (o2.start + o2.dur);
    TL.snapX = sn2.hit != null && Math.abs(sn2.hit - ne) < 1e-6 ? ne : null;
    c2.dur = snapT(ne - c2.start); c2.fadeOut = Math.min(o2.fadeOut, c2.dur); c2.fadeIn = Math.min(o2.fadeIn, c2.dur - c2.fadeOut);
    if (S.ripple) d.later.forEach(function (q) { q.c.start = snapT(q.s + dd2); });
  }
  else if (d.k === 'fade-l') { d.c.fadeIn = snapT(clamp(t - d.c.start, 0, d.c.dur - d.c.fadeOut)); }
  else if (d.k === 'fade-r') { d.c.fadeOut = snapT(clamp(cEnd(d.c) - t, 0, d.c.dur - d.c.fadeIn)); }
  else if (d.k === 'trans-l' || d.k === 'trans-r') {
    var r = d.tr, a = clip(r.a), b = clip(r.b), cut = cEnd(a);
    if (r.type === 'momentum') {
      if (d.k === 'trans-l') r.m.outDur = Math.round(clamp(cut - t, 0.05, Math.min(4, a.dur)) * 100) / 100;
      else r.m.inDur = Math.round(clamp(t - cut, 0.05, Math.min(4, b.dur)) * 100) / 100;
    } else r.dur = snapT(clamp(Math.abs(t - cut) * 2, 2 / fps(), Math.min(a.dur, b.dur) * 2));
    dirty('insp');
  }
  else if (d.k === 'key') {
    if (Math.abs(p[0] - d.x0) < 3 && !d.moved) return;
    d.moved = true;
    var nt = snapT(clamp(t - d.c.start, 0, d.c.dur)), ph = snapTo(d.c.start + nt, [S.t], sk);
    if (ph.hit != null) { nt = ph.hit - d.c.start; TL.snapX = ph.hit; }
    d.ks.forEach(function (q) { q.t = nt; });
    dirty('graph'); dirty('view');
  }
  dirty('tl'); if (d.k !== 'scrub' && d.k !== 'marquee') { dirty('view'); dirty('inspv'); }
}
function moveDrag(d, p, sk) {
  if (!d.started) {
    if (Math.abs(p[0] - d.x0) < 4 && Math.abs(p[1] - d.y0) < 4) return;
    d.started = true;
    if (d.alt) {   // Alt-drag leaves the original and moves a copy
      var ids = [], lead = null;
      selClips().forEach(function (c) { var n = copy(c); n.id = uid('c'); P.clips.push(n); ids.push(n.id); if (c === d.lead) lead = n; });
      S.sel = ids; d.lead = lead || clip(ids[0]);
    }
    d.ids = S.sel.slice(); d.orig = {}; d.ids.forEach(function (id) { var c = clip(id); d.orig[id] = { start: c.start, track: c.track }; });
    d.pts = snapPts(d.ids); d.delta = 0; UI.tl.style.cursor = 'grabbing';
  }
  var lo = d.orig[d.lead.id], dt = (p[0] - d.x0) / S.pps;
  var a = snapTo(lo.start + dt, d.pts, sk), b = snapTo(lo.start + d.lead.dur + dt, d.pts, sk), hit = null;
  if (a.hit != null && (b.hit == null || Math.abs(a.hit - lo.start - dt) <= Math.abs(b.hit - lo.start - d.lead.dur - dt))) { dt = a.hit - lo.start; hit = a.hit; }
  else if (b.hit != null) { dt = b.hit - lo.start - d.lead.dur; hit = b.hit; }
  var mn = Math.min.apply(null, d.ids.map(function (id) { return d.orig[id].start; }));
  if (mn + dt < 0) { dt = -mn; hit = null; }
  TL.snapX = hit;
  var hr = rowAt(p[1]), lt = track(lo.track);
  if (hr && hr.t.kind === lt.kind) {
    var L = dispList(lt.kind), delta = L.indexOf(hr.t) - L.indexOf(lt);
    var ok = d.ids.every(function (id) { var tr = track(d.orig[id].track), LL = dispList(tr.kind), ni = LL.indexOf(tr) + delta; return ni >= 0 && ni < LL.length && !LL[ni].locked; });
    if (ok) d.delta = delta;
  }
  d.ids.forEach(function (id) {
    var c = clip(id), o = d.orig[id], tr = track(o.track), LL = dispList(tr.kind);
    c.start = snapT(o.start + dt); c.track = LL[LL.indexOf(tr) + d.delta].id;
  });
}
function tlUp(e) {
  var d = TL.drag; TL.drag = null; TL.snapX = null;
  if (!d) return;
  try { UI.tl.releasePointerCapture(e.pointerId); } catch (er) {}
  if (d.k === 'move') {
    if (!d.started) { if (d.reselect) setSel([d.lead.id]); dirty('tl'); return; }
    d.ids.forEach(function (id) { var c = clip(id); if (c) overwrite(c, d.ids); });
    commit(d.alt ? 'Duplicate' : 'Move');
  }
  else if (d.k === 'trim-l' || d.k === 'trim-r') commit('Trim');
  else if (d.k === 'fade-l' || d.k === 'fade-r') commit('Fade');
  else if (d.k === 'trans-l' || d.k === 'trans-r') commit('Transition length');
  else if (d.k === 'marker') { if (d.moved) commit('Move marker'); else seek(d.m.t); }
  else if (d.k === 'key') {
    if (d.moved) { Object.keys(d.c.kf).forEach(function (k) { d.c.kf[k].sort(function (a, b) { return a.t - b.t; }); dedupeKeys(d.c, k); }); commit('Move keyframes'); }
    else seek(d.c.start + d.kt);
  }
  else if (d.k === 'marquee') { setSel(S.sel); }
  dirty('tl');
}
function dedupeKeys(c, k) {   // two keys on one frame: the one just moved wins
  var ks = c.kf[k], out = [];
  ks.forEach(function (q) { var l = out[out.length - 1]; if (l && Math.abs(l.t - q.t) < 0.5 / fps()) out[out.length - 1] = q; else out.push(q); });
  c.kf[k] = out;
}
function tlWheel(e) {
  e.preventDefault();
  var p = tlPos(e);
  if (e.ctrlKey || e.metaKey || e.altKey) { tlZoom(Math.pow(1.0018, -e.deltaY), Math.max(TL.HW, p[0])); return; }
  if (e.shiftKey || (p[0] < TL.HW && Math.abs(e.deltaY) > Math.abs(e.deltaX))) {
    S.scrollY = clamp(S.scrollY + e.deltaY, 0, Math.max(0, TL.contentH - (TL.H - TL.RH) + 24));
  } else S.scrollX = Math.max(0, S.scrollX + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY));
  dirty('tl');
}
function tlDbl(e) {
  var p = tlPos(e), h = tlHit(p[0], p[1]);
  if (h.k === 'marker') { var l = prompt('Marker name', h.m.label || ''); if (l != null) { h.m.label = l.slice(0, 40); commit('Rename marker'); } }
  else if (h.k === 'head') { var n = prompt('Track name', h.r.t.name); if (n) { h.r.t.name = n.slice(0, 16); commit('Rename track'); } }
  else if (h.k === 'trans' && UI.setView) UI.setView('graph');
  else if (h.c && h.k === 'clip' && keyTimes(h.c).length && UI.setView) UI.setView('graph');
  else if (h.k === 'track' && h.r) opCloseGap(h.r, h.t);
}
function tlMenu(e) {
  e.preventDefault();
  var p = tlPos(e), h = tlHit(p[0], p[1]);
  if (h.c && !locked(h.c)) {
    if (S.sel.indexOf(h.c.id) < 0) setSel([h.c.id]);
    var c = h.c, many = S.sel.length > 1, near = findCut(h.r, h.t);
    showMenu(e.clientX, e.clientY, [
      { l: 'Split at playhead', k: 'S', fn: function () { opSplit(false); }, dis: !(S.t > c.start && S.t < cEnd(c)) },
      { l: 'Split here', fn: function () { splitAt(c, h.t); commit('Split'); } },
      '-',
      { l: 'Cut', k: 'Ctrl X', fn: function () { opCopy(true); } },
      { l: 'Copy', k: 'Ctrl C', fn: function () { opCopy(false); } },
      { l: 'Duplicate', k: 'Ctrl D', fn: opDuplicate },
      { l: 'Delete', k: 'Del', fn: function () { opDelete(false); } },
      { l: 'Ripple delete (close the gap)', k: 'Shift Del', fn: function () { opDelete(true); } },
      '-',
      many ? null : { l: 'Speed…', fn: function () { var v = prompt('Speed in % (100 = normal, 50 = half speed, 200 = double)', Math.round(c.speed * 100)); if (v && +v > 0) opSpeed(c, +v / 100); } },
      many || c.type !== 'video' || !hasAudio(c) ? null : { l: 'Move the sound to its own track', fn: function () { opExtractAudio(c); } },
      many || c.type !== 'video' ? null : { l: c.noAudio ? 'Turn the clip’s sound on' : 'Turn the clip’s sound off', fn: function () { c.noAudio = !c.noAudio; commit('Clip sound'); } },
      many ? null : { l: 'Reset all settings', fn: function () { c.p = {}; c.kf = {}; c.fadeIn = c.fadeOut = 0; commit('Reset'); } },
      near ? '-' : null,
      near ? { l: 'Add a cross dissolve on this cut', fn: function () { placeTrans('cross', near.a, near.b); } } : null,
      near ? { l: 'Add a momentum push on this cut', fn: function () { placeTrans('momentum', near.a, near.b); } } : null
    ]);
  } else if (h.k === 'trans') {
    showMenu(e.clientX, e.clientY, [
      { l: 'Edit the curve', fn: function () { S.selTr = h.tr.id; S.sel = []; if (UI.setView) UI.setView('graph'); dirty('insp'); } },
      { l: 'Delete transition', k: 'Del', fn: function () { S.selTr = h.tr.id; opDelete(false); } }
    ]);
  } else if (h.k === 'marker') {
    showMenu(e.clientX, e.clientY, [
      { l: 'Rename marker', fn: function () { var l = prompt('Marker name', h.m.label || ''); if (l != null) { h.m.label = l.slice(0, 40); commit('Rename marker'); } } },
      { l: 'Delete marker', fn: function () { P.markers = P.markers.filter(function (m) { return m !== h.m; }); commit('Delete marker'); } }
    ]);
  } else if (h.k === 'head') {
    var t = h.r.t, same = P.tracks.filter(function (q) { return q.kind === t.kind; }).length;
    showMenu(e.clientX, e.clientY, [
      { l: 'Rename track', fn: function () { var n = prompt('Track name', t.name); if (n) { t.name = n.slice(0, 16); commit('Rename track'); } } },
      { l: 'Taller', fn: function () { t.h = Math.min(160, (t.h || (t.kind === 'video' ? 62 : 50)) + 20); commit('Track height'); } },
      { l: 'Shorter', fn: function () { t.h = Math.max(34, (t.h || (t.kind === 'video' ? 62 : 50)) - 20); commit('Track height'); } },
      '-',
      { l: 'Add video track', fn: function () { addTrack('video'); commit('Add track'); } },
      { l: 'Add audio track', fn: function () { addTrack('audio'); commit('Add track'); } },
      { l: 'Delete this track and its clips', dis: same < 2, fn: function () { onTrack(t.id).forEach(removeClip); P.tracks = P.tracks.filter(function (q) { return q !== t; }); commit('Delete track'); } }
    ]);
  } else {
    showMenu(e.clientX, e.clientY, [
      { l: 'Paste', k: 'Ctrl V', dis: !CB, fn: opPaste },
      h.r ? { l: 'Close this gap', fn: function () { opCloseGap(h.r, h.t); } } : null,
      { l: 'Add marker', k: 'M', fn: opMarker },
      { l: 'Add text', fn: function () { placeText(null, h.r && h.r.t.id, h.t != null ? snapT(Math.max(0, h.t)) : S.t); } },
      { l: 'Select all', k: 'Ctrl A', fn: opSelectAll }
    ]);
  }
}

// --------------------------------------------------------------- drag and drop from the panels (and from the computer)
function dropTarget(e) {
  var p = tlPos(e), r = rowAt(p[1]), t = Math.max(0, x2t(p[0])), g = { r: r, t: t };
  if (!r || p[0] < TL.HW) return g;
  var k = DRAG && DRAG.kind;
  if (k === 'trans') { var f = findCut(r, t); if (f) { g.cut = f.cut; g.a = f.a; g.b = f.b; } else g.r = null; return g; }
  if (k === 'fx') { var cs = onTrack(r.t.id).filter(function (c) { return t >= c.start && t < cEnd(c) && isVisual(c); }); if (cs[0]) g.c = cs[0]; else g.r = null; return g; }
  var dur = 3, kind = 'video';
  if (k === 'media') { var m = media(DRAG.id); if (m) { dur = m.kind === 'image' ? 5 : m.dur || 3; kind = m.kind === 'audio' ? 'audio' : 'video'; } }
  else if (k === 'gen') dur = 5;
  if (r.t.kind !== kind) { g.r = null; return g; }
  var s = snapTo(t, snapPts(), false); g.start = snapT(s.t); g.dur = dur;
  return g;
}
function tlDragOver(e) {
  var files = e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0;
  if (!DRAG && !files) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
  if (files && !DRAG) { var p = tlPos(e), r = rowAt(p[1]); TL.ghost = r && p[0] > TL.HW ? { r: r, start: snapT(Math.max(0, x2t(p[0]))), dur: 3 } : null; }
  else TL.ghost = dropTarget(e);
  dirty('tl');
}
function tlDrop(e) {
  e.preventDefault();
  var g = TL.ghost; TL.ghost = null; dirty('tl');
  var files = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length ? e.dataTransfer.files : null;
  if (files && !DRAG) {
    var at = g ? g.start : S.t, trk = g && g.r ? g.r.t.id : null;
    importFiles(files).then(function (ms) { ms.forEach(function (m) { var c = placeMedia(m.id, trk, at); if (c) at = cEnd(c); }); });
    return;
  }
  var D = DRAG; DRAG = null;
  if (!D || !g || !g.r) { if (D && D.kind === 'trans') toast('Drop a transition on the cut between two clips that touch.', 3200); return; }
  if (D.kind === 'media') placeMedia(D.id, g.r.t.id, g.start);
  else if (D.kind === 'text') placeText(UI.textPreset ? UI.textPreset(D.id) : null, g.r.t.id, g.start);
  else if (D.kind === 'gen') placeGen(D.id, g.r.t.id, g.start);
  else if (D.kind === 'trans') placeTrans(D.id, g.a, g.b);
  else if (D.kind === 'fx' && UI.applyFx) { setSel([g.c.id]); UI.applyFx(D.id, g.c); }
}
function tlMount(wrap) {
  var cv = el('canvas', { class: 'anv-ed__tlcanvas', 'aria-label': 'Timeline' }); wrap.appendChild(cv); UI.tl = cv;
  function size() {
    var r = wrap.getBoundingClientRect(); TL.dpr = Math.min(2, window.devicePixelRatio || 1);
    TL.W = Math.max(300, Math.floor(r.width)); TL.H = Math.max(120, Math.floor(r.height));
    cv.width = TL.W * TL.dpr; cv.height = TL.H * TL.dpr; cv.style.width = TL.W + 'px'; cv.style.height = TL.H + 'px';
    UI.drawTimeline();
  }
  new ResizeObserver(size).observe(wrap); size();
  cv.addEventListener('pointerdown', tlDown); cv.addEventListener('pointermove', tlMove);
  cv.addEventListener('pointerup', tlUp); cv.addEventListener('pointercancel', tlUp);
  cv.addEventListener('pointerleave', function () { if (!TL.drag) { TL.hover = null; dirty('tl'); } });
  cv.addEventListener('wheel', tlWheel, { passive: false });
  cv.addEventListener('dblclick', tlDbl); cv.addEventListener('contextmenu', tlMenu);
  wrap.addEventListener('dragover', tlDragOver); wrap.addEventListener('drop', tlDrop);
  wrap.addEventListener('dragleave', function (e) { if (!wrap.contains(e.relatedTarget)) { TL.ghost = null; dirty('tl'); } });
}

// ===================================================================== 05 ui: styles, shell, side panels, viewer, inspector
var CSS = `
.anv-ed{--ed-bg:#121111;--ed-panel:#1b1919;--ed-raise:#232020;--ed-line:rgba(255,255,255,.08);--ed-text:#efeeec;--ed-mute:rgba(239,238,236,.55);--ed-acc:#c6f432;--ed-pur:#6840ff;
  position:relative;display:grid;grid-template-rows:auto minmax(0,1fr) 7px var(--ed-tlh,320px);height:clamp(640px,90vh,1040px);background:var(--ed-bg);color:var(--ed-text);
  border-radius:1.25em;overflow:hidden;font-family:'Haffer VF','Helvetica Neue',Arial,sans-serif;font-size:13px;line-height:1.35;outline:none;box-shadow:0 30px 80px -30px rgba(0,0,0,.55);user-select:none;-webkit-user-select:none}
.anv-ed:fullscreen{height:100vh;border-radius:0}
.anv-ed *{box-sizing:border-box}
.anv-ed [hidden]{display:none!important}
.anv-ed button,.anv-ed input,.anv-ed select,.anv-ed textarea{font:inherit;color:inherit}
.anv-ed input,.anv-ed textarea{user-select:text;-webkit-user-select:text}
.anv-ed__top{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--ed-line);background:var(--ed-panel);min-width:0}
.anv-ed__brand{display:flex;align-items:center;gap:8px;font-weight:600;white-space:nowrap}
.anv-ed__brand i{width:22px;height:22px;border-radius:7px;background:conic-gradient(from 200deg,var(--ed-pur),var(--ed-acc),var(--ed-pur));display:inline-block}
.anv-ed__name{background:transparent;border:1px solid transparent;border-radius:8px;padding:5px 8px;min-width:80px;width:clamp(120px,22vw,300px);font-weight:500}
.anv-ed__name:hover,.anv-ed__name:focus{border-color:var(--ed-line);background:rgba(255,255,255,.04);outline:none}
.anv-ed__saved{color:var(--ed-mute);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.anv-ed__sp{flex:1}
.anv-ed__b{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 11px;border-radius:9px;border:1px solid var(--ed-line);background:rgba(255,255,255,.04);cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s}
.anv-ed__b:hover{background:rgba(255,255,255,.1)}
.anv-ed__b:disabled{opacity:.35;cursor:default}
.anv-ed__b.is--on{background:var(--ed-text);color:#131313;border-color:var(--ed-text)}
.anv-ed__b.is--ic{width:32px;padding:0}
.anv-ed__b.is--go{background:var(--ed-acc);color:#131313;border-color:var(--ed-acc);font-weight:600}
.anv-ed__b.is--go:hover{background:#d7ff52}
.anv-ed__b svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.anv-ed__main{display:grid;grid-template-columns:clamp(220px,21%,310px) minmax(0,1fr) clamp(250px,23%,330px);min-height:0}
.anv-ed__left,.anv-ed__insp{background:var(--ed-panel);display:flex;flex-direction:column;min-height:0;min-width:0}
.anv-ed__left{border-right:1px solid var(--ed-line)}.anv-ed__insp{border-left:1px solid var(--ed-line)}
.anv-ed__tabs{display:flex;gap:2px;padding:8px 8px 0;border-bottom:1px solid var(--ed-line)}
.anv-ed__tab{flex:1;padding:8px 4px 9px;border:0;background:none;color:var(--ed-mute);cursor:pointer;border-bottom:2px solid transparent;font-weight:500;font-size:12.5px;white-space:nowrap}
.anv-ed__tab.is--on{color:var(--ed-text);border-bottom-color:var(--ed-acc)}
.anv-ed__pane{flex:1;overflow:auto;padding:12px;min-height:0;scrollbar-width:thin}
.anv-ed__h{font-family:'Haffer Mono',monospace;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--ed-mute);margin:14px 0 8px}
.anv-ed__h:first-child{margin-top:0}
.anv-ed__note{color:var(--ed-mute);font-size:12px;margin:8px 0}
.anv-ed__row2{display:flex;gap:6px}.anv-ed__row2>*{flex:1}
.anv-ed__drop{border:1.5px dashed rgba(255,255,255,.18);border-radius:12px;padding:16px;text-align:center;color:var(--ed-mute);margin-top:10px;font-size:12px}
.anv-ed__drop.is--over{border-color:var(--ed-acc);color:var(--ed-acc)}
.anv-ed__grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}
.anv-ed__mi{position:relative;border-radius:10px;background:var(--ed-raise);overflow:hidden;cursor:grab;border:1px solid transparent}
.anv-ed__mi:hover{border-color:rgba(255,255,255,.25)}
.anv-ed__mi .th{aspect-ratio:16/9;background:#0d0d0d center/cover no-repeat;display:flex;align-items:center;justify-content:center;overflow:hidden}
.anv-ed__mi .th canvas,.anv-ed__mi .th img{width:100%;height:100%;object-fit:cover;display:block}
.anv-ed__mi .nm{padding:6px 8px 2px;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.anv-ed__mi .mt{padding:0 8px 7px;font-size:10.5px;color:var(--ed-mute);font-family:'Haffer Mono',monospace}
.anv-ed__mi .ad{position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:7px;border:0;background:var(--ed-acc);color:#131313;font-weight:700;cursor:pointer;opacity:0;transition:opacity .15s}
.anv-ed__mi:hover .ad,.anv-ed__mi:focus-within .ad{opacity:1}
.anv-ed__mi .kd{position:absolute;top:6px;left:6px;font-size:9.5px;font-family:'Haffer Mono',monospace;background:rgba(0,0,0,.6);padding:2px 6px;border-radius:5px;text-transform:uppercase}
.anv-ed__mi.is--miss{opacity:.5}
.anv-ed__card{display:flex;flex-direction:column;gap:6px;padding:10px;min-width:0;overflow:hidden;border-radius:12px;background:var(--ed-raise);cursor:grab;border:1px solid transparent;text-align:left;width:100%}
.anv-ed__card:hover{border-color:rgba(255,255,255,.25)}
.anv-ed__card b{font-weight:600;font-size:12.5px}.anv-ed__card small{color:var(--ed-mute);font-size:11px}
.anv-ed__cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.anv-ed__tp{height:54px;border-radius:8px;background:linear-gradient(135deg,#2a2440,#141414);display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap;color:#fff;padding:0 6px}.anv-ed__tp span{max-width:100%;overflow:hidden;text-overflow:ellipsis}
.anv-ed__tr{height:44px;border-radius:8px;position:relative;overflow:hidden;background:#6840ff}
.anv-ed__tr i{position:absolute;inset:0;background:#c6f432}
.anv-ed__sw{height:44px;border-radius:8px;background:linear-gradient(120deg,#e9a46b 0%,#5a7bd8 55%,#1d2a3a 100%)}
.anv-ed__view{display:flex;flex-direction:column;min-width:0;min-height:0;background:#0c0b0b}
.anv-ed__stage{flex:1;position:relative;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
.anv-ed__stage canvas{position:absolute;display:block}
.anv-ed__cv{background:#000;box-shadow:0 0 0 1px rgba(255,255,255,.06)}
.anv-ed__empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:20px;pointer-events:none}
.anv-ed__empty>*{pointer-events:auto}
.anv-ed__empty h3{font-size:22px;font-weight:600;margin:0;letter-spacing:-.02em}
.anv-ed__empty p{color:var(--ed-mute);margin:0;max-width:440px}
.anv-ed__transport{display:flex;align-items:center;gap:6px;padding:8px 10px;border-top:1px solid var(--ed-line);background:var(--ed-panel)}
.anv-ed__tc{font-family:'Haffer Mono',monospace;font-size:12.5px;letter-spacing:.02em;white-space:nowrap}
.anv-ed__tc b{color:var(--ed-acc);font-weight:400}
.anv-ed__sel{height:32px;border-radius:9px;border:1px solid var(--ed-line);background:#1b1919;padding:0 8px;max-width:100%}
.anv-ed__meter{width:14px;height:32px;display:flex;gap:2px}
.anv-ed__meter span{flex:1;background:rgba(255,255,255,.08);border-radius:2px;position:relative;overflow:hidden}
.anv-ed__meter span i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(to top,#14a679 0%,#c6f432 70%,#ff5a5a 100%);height:0}
.anv-ed__resize{cursor:ns-resize;background:var(--ed-panel);border-top:1px solid var(--ed-line);position:relative}
.anv-ed__resize::after{content:'';position:absolute;left:50%;top:2px;width:40px;height:3px;margin-left:-20px;border-radius:2px;background:rgba(255,255,255,.18)}
.anv-ed__bottom{display:flex;flex-direction:column;min-height:0;background:var(--ed-bg)}
.anv-ed__tbar{display:flex;align-items:center;gap:6px;padding:6px 10px;border-bottom:1px solid var(--ed-line);background:var(--ed-panel);flex-wrap:wrap}
.anv-ed__seg{display:inline-flex;background:rgba(255,255,255,.05);border-radius:10px;padding:2px;gap:2px}
.anv-ed__seg .anv-ed__b{border:0;height:28px;background:transparent}
.anv-ed__seg .anv-ed__b.is--on{background:var(--ed-text)}
.anv-ed__div{width:1px;height:20px;background:var(--ed-line);margin:0 2px}
.anv-ed__zoom{width:110px;accent-color:var(--ed-acc)}
.anv-ed__area{flex:1;position:relative;min-height:0}
.anv-ed__area>div{position:absolute;inset:0}
.anv-ed__tlcanvas{display:block;touch-action:none}
.anv-ed__insp .anv-ed__pane{padding:0}
.anv-ed__ihead{padding:12px 14px;border-bottom:1px solid var(--ed-line);display:flex;align-items:center;gap:8px}
.anv-ed__ihead b{font-weight:600;font-size:14px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.anv-ed__ihead span{font-size:10.5px;font-family:'Haffer Mono',monospace;text-transform:uppercase;padding:3px 7px;border-radius:6px;color:#131313}
.anv-ed details{border-bottom:1px solid var(--ed-line)}
.anv-ed summary{list-style:none;padding:10px 14px;cursor:pointer;font-weight:600;font-size:12.5px;display:flex;align-items:center;gap:8px}
.anv-ed summary::-webkit-details-marker{display:none}
.anv-ed summary::before{content:'';width:6px;height:6px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(-45deg);transition:transform .15s;opacity:.6}
.anv-ed details[open]>summary::before{transform:rotate(45deg)}
.anv-ed__sec{padding:0 14px 12px;display:flex;flex-direction:column;gap:6px}
.anv-ed__f{display:grid;grid-template-columns:18px minmax(0,1fr) 86px 40px;align-items:center;gap:6px;min-height:28px}
.anv-ed__f.is--plain{grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)}
.anv-ed__f label,.anv-ed__f .lb{color:rgba(239,238,236,.78);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.anv-ed__f .lb.is--scrub{cursor:ew-resize}
.anv-ed__f .lb.is--scrub:hover{color:var(--ed-acc)}
.anv-ed__f input[type=number],.anv-ed__f input[type=text],.anv-ed__f select,.anv-ed__ta{width:100%;height:28px;border-radius:7px;border:1px solid var(--ed-line);background:#141313;padding:0 7px;font-family:'Haffer Mono',monospace;font-size:12px;min-width:0}
.anv-ed__f select{font-family:inherit}
.anv-ed__f input:focus,.anv-ed__ta:focus,.anv-ed__f select:focus{outline:none;border-color:var(--ed-acc)}
.anv-ed__f input[type=color]{width:100%;height:28px;border:1px solid var(--ed-line);border-radius:7px;background:#141313;padding:2px;cursor:pointer}
.anv-ed__f input[type=checkbox]{accent-color:var(--ed-acc);width:16px;height:16px}
.anv-ed__ta{height:auto;min-height:64px;padding:7px;font-family:inherit;font-size:13px;resize:vertical}
.anv-ed__kf{width:18px;height:18px;border:0;background:none;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center}
.anv-ed__kf i{width:9px;height:9px;transform:rotate(45deg);border:1.5px solid rgba(255,255,255,.4);display:block}
.anv-ed__kf.is--anim i{border-color:var(--ed-acc)}
.anv-ed__kf.is--on i{background:var(--ed-acc);border-color:var(--ed-acc)}
.anv-ed__nav{display:flex;gap:1px}
.anv-ed__nav button{width:13px;height:22px;border:0;background:none;color:var(--ed-mute);cursor:pointer;padding:0;font-size:9px}
.anv-ed__nav button:hover{color:var(--ed-text)}
.anv-ed__nav button.rs{width:14px;font-size:12px}
.anv-ed__chips{display:flex;flex-wrap:wrap;gap:4px}
.anv-ed__chip{padding:5px 9px;border-radius:7px;border:1px solid var(--ed-line);background:rgba(255,255,255,.04);cursor:pointer;font-size:11.5px}
.anv-ed__chip:hover{background:rgba(255,255,255,.1)}.anv-ed__chip.is--on{background:var(--ed-acc);color:#131313;border-color:var(--ed-acc)}
.anv-ed__toast{position:absolute;left:50%;bottom:24px;transform:translate(-50%,16px);background:var(--ed-text);color:#131313;padding:9px 15px;border-radius:10px;font-weight:500;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;z-index:30;max-width:80%;text-align:center}
.anv-ed__toast.is--on{opacity:1;transform:translate(-50%,0)}
.anv-ed__menu{position:absolute;z-index:40;min-width:220px;background:#242121;border:1px solid rgba(255,255,255,.12);border-radius:11px;padding:5px;box-shadow:0 20px 50px rgba(0,0,0,.5)}
.anv-ed__menu button{display:flex;justify-content:space-between;gap:16px;width:100%;padding:7px 10px;border:0;background:none;border-radius:7px;cursor:pointer;text-align:left;font-size:12.5px}
.anv-ed__menu button:hover:not(:disabled){background:rgba(255,255,255,.08)}
.anv-ed__menu button:disabled{opacity:.35;cursor:default}
.anv-ed__menu kbd{font-family:'Haffer Mono',monospace;font-size:10.5px;color:var(--ed-mute)}
.anv-ed__menu hr{border:0;border-top:1px solid var(--ed-line);margin:4px 2px}
.anv-ed__dlg{position:absolute;inset:0;background:rgba(10,10,10,.62);backdrop-filter:blur(6px);z-index:35;display:flex;align-items:center;justify-content:center;padding:20px}
.anv-ed__dbox{background:var(--ed-panel);border:1px solid rgba(255,255,255,.1);border-radius:16px;width:min(560px,100%);max-height:100%;overflow:auto;padding:20px;box-shadow:0 30px 80px rgba(0,0,0,.5)}
.anv-ed__dbox h3{margin:0 0 4px;font-size:19px;font-weight:600;letter-spacing:-.01em}
.anv-ed__dbox .anv-ed__f{grid-template-columns:minmax(0,1fr) minmax(0,1.4fr)}
.anv-ed__prog{height:6px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden;margin:14px 0 8px}
.anv-ed__prog i{display:block;height:100%;width:0;background:var(--ed-acc);transition:width .2s}
.anv-ed__plist{display:flex;flex-direction:column;gap:6px;margin:12px 0}
.anv-ed__pitem{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ed-raise)}
.anv-ed__pitem div{flex:1;min-width:0}.anv-ed__pitem b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.anv-ed__pitem small{color:var(--ed-mute)}
.anv-ed__keys{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;margin-top:12px;font-size:12.5px}
.anv-ed__keys kbd{font-family:'Haffer Mono',monospace;font-size:11px;background:rgba(255,255,255,.08);padding:2px 7px;border-radius:5px;white-space:nowrap;justify-self:start}
.anv-ed__gside{position:absolute;left:0;top:0;bottom:0;width:172px;border-right:1px solid var(--ed-line);background:var(--ed-panel);overflow:auto;padding:10px;display:flex;flex-direction:column;gap:4px}
.anv-ed__gside button.pr{display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:7px;border:0;background:none;cursor:pointer;text-align:left;font-size:12px;color:var(--ed-mute)}
.anv-ed__gside button.pr.is--on{background:rgba(255,255,255,.08);color:var(--ed-text)}
.anv-ed__gside button.pr i{width:8px;height:8px;border-radius:2px;flex:none}
.anv-ed__gcv{position:absolute;left:172px;top:0;right:0;bottom:0}
.anv-ed__gcv canvas{display:block;touch-action:none}
@media (max-width:900px){.anv-ed{height:auto;grid-template-rows:auto auto 7px 340px}.anv-ed__main{grid-template-columns:1fr}.anv-ed__view{height:56vw;min-height:240px;order:-1}.anv-ed__left,.anv-ed__insp{max-height:340px;border:0;border-top:1px solid var(--ed-line)}.anv-ed__saved,.anv-ed__brand span{display:none}.anv-ed__top,.anv-ed__transport{flex-wrap:wrap}.anv-ed__name{width:auto;flex:1 1 120px}.anv-ed__tc{font-size:11px}}
`;
var ICON = {
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>',
  start: '<path d="M6 5v14M19 5 9 12l10 7z"/>', end: '<path d="M18 5v14M5 5l10 7-10 7z"/>', fb: '<path d="M15 6 9 12l6 6"/>', ff: '<path d="m9 6 6 6-6 6"/>',
  loop: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  sel: '<path d="m5 3 14 8-6 1.5L10 19z"/>', blade: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  split: '<path d="M12 3v18M5 8l-3 4 3 4M19 8l3 4-3 4"/>', del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  mark: '<path d="M6 3h12v13l-6 5-6-5z"/>', magnet: '<path d="M6 3v8a6 6 0 0 0 12 0V3M6 7h4M14 7h4"/>', ripple: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', key: '<path d="M12 3l9 9-9 9-9-9z"/>',
  safe: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="7" y="8.5" width="10" height="7" rx="1"/>', folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>', cog: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/>',
  dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', graph: '<path d="M3 20h18M4 17c4 0 5-11 9-11s5 6 8 6"/>', tl: '<rect x="3" y="5" width="9" height="5" rx="1"/><rect x="8" y="14" width="13" height="5" rx="1"/>'
};
function ic(n) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = ICON[n]; return s; }
function btn(label, opts, fn) {   // opts: { ic, title, cls, k }
  opts = opts || {};
  var b = el('button', { type: 'button', class: 'anv-ed__b' + (opts.cls ? ' ' + opts.cls : '') + (opts.ic && !label ? ' is--ic' : ''), title: opts.title || label || null, 'aria-label': opts.title || label || null, onclick: fn });
  if (opts.ic) b.appendChild(ic(opts.ic)); if (label) b.appendChild(el('span', { text: label }));
  return b;
}
function dec(step) { var s = String(step); return s.indexOf('.') < 0 ? 0 : s.length - s.indexOf('.') - 1; }
function fmtN(v, step) { return String(+(+v).toFixed(Math.min(3, dec(step)))); }

// --------------------------------------------------------------- presets
var TEXT_PRESETS = [
  { id: 'title', name: 'Big title', dur: 3, text: { s: 'Big title', size: 150, weight: 700, animIn: 'up', animOut: 'fade' } },
  { id: 'lower', name: 'Lower third', dur: 4, text: { s: 'Your name\nWhat you do', size: 52, weight: 600, align: 'left', bg: true, bgColor: '#131313', bgOpacity: 82, bgPad: 30, bgRadius: 16, animIn: 'wipe', animOut: 'fade', lh: 1.25 }, p: { x: -0.29, y: 0.31 } },
  { id: 'caption', name: 'Bold caption', dur: 2.5, text: { s: 'bold caption', size: 88, weight: 800, font: 'montserrat', stroke: 6, strokeColor: '#000000', animIn: 'pop', animOut: 'none' }, p: { y: 0.28 } },
  { id: 'words', name: 'Word by word', dur: 3, text: { s: 'Every word arrives on its own', size: 96, weight: 700, animIn: 'words', inDur: 0.9, wrap: 1300 } },
  { id: 'type', name: 'Typewriter', dur: 3.5, text: { s: 'Typing this out…', size: 82, weight: 500, font: 'jetbrains', animIn: 'type', inDur: 1.4 } },
  { id: 'quote', name: 'Serif quote', dur: 4, text: { s: '“Make it simple,\nbut significant.”', size: 104, weight: 400, font: 'instrument', animIn: 'blur', animOut: 'blur', inDur: 0.8, outDur: 0.6 } },
  { id: 'pill', name: 'Electric label', dur: 2.5, text: { s: 'NEW', size: 56, weight: 700, color: '#131313', bg: true, bgColor: '#c6f432', bgOpacity: 100, bgPad: 22, bgRadius: 60, animIn: 'pop' }, p: { y: -0.28 } },
  { id: 'impact', name: 'Impact word', dur: 1.5, text: { s: 'WOW', size: 340, weight: 400, font: 'anton', animIn: 'pop', animOut: 'pop', inDur: 0.35 } }
];
UI.textPreset = function (id) {
  var pr = TEXT_PRESETS.filter(function (q) { return q.id === id; })[0]; if (!pr) return null;
  pr = copy(pr); if (pr.p) { if (pr.p.x != null) pr.p.x = Math.round(pr.p.x * P.w); if (pr.p.y != null) pr.p.y = Math.round(pr.p.y * P.h); }
  return pr;
};
var LOOKS = [
  { id: 'warm', name: 'Warm film', p: { temp: 35, sat: 112, contrast: 106, grain: 18, vignette: 22 } },
  { id: 'teal', name: 'Cool teal', p: { temp: -30, tint: -10, sat: 92, contrast: 112 } },
  { id: 'vivid', name: 'Vivid', p: { sat: 145, contrast: 112, bright: 103 } },
  { id: 'mono', name: 'Black & white', p: { sat: 0, contrast: 118 } },
  { id: 'noir', name: 'Noir', p: { sat: 0, contrast: 150, bright: 88, vignette: 65, grain: 35 } },
  { id: 'faded', name: 'Faded', p: { contrast: 78, bright: 110, sat: 80 } },
  { id: 'vintage', name: 'Vintage', p: { sat: 72, temp: 32, contrast: 92, grain: 45, vignette: 42 } },
  { id: 'dream', name: 'Dreamy', p: { bright: 108, contrast: 90, sat: 110, blur: 1.2, tint: 12 } },
  { id: 'none', name: 'No look (reset colour)', p: { temp: 0, tint: 0, sat: 100, contrast: 100, bright: 100, hue: 0, grain: 0, vignette: 0, blur: 0 } }
];
function K(c, k, list) {   // set a property's keys from [time, value, ease] (time < 0 counts from the clip end)
  c.kf = c.kf || {};
  c.kf[k] = list.map(function (q) { var key = { t: snapT(q[0] < 0 ? c.dur + q[0] : q[0]), v: q[1], ii: 'linear', oi: 'linear' }; if (q[2]) setEase(key, q[2]); return key; });
  c.kf[k].sort(function (a, b) { return a.t - b.t; });
}
var MOTIONS = [
  { id: 'pushin', name: 'Slow push-in', fn: function (c) { K(c, 'scale', [[0, 100], [c.dur, 115]]); } },
  { id: 'pullout', name: 'Slow pull-out', fn: function (c) { K(c, 'scale', [[0, 115], [c.dur, 100]]); } },
  { id: 'pan', name: 'Pan left to right', fn: function (c) { c.p.scale = 118; K(c, 'x', [[0, -P.w * 0.07], [c.dur, P.w * 0.07]]); } },
  { id: 'popin', name: 'Pop in', fn: function (c) { K(c, 'scale', [[0, 0], [0.25, 108, 'both'], [0.42, 100, 'both']]); K(c, 'opacity', [[0, 0], [0.12, 100]]); } },
  { id: 'rise', name: 'Rise in', fn: function (c) { K(c, 'y', [[0, 120], [0.55, 0, 'both']]); K(c, 'opacity', [[0, 0], [0.35, 100]]); } },
  { id: 'spin', name: 'Spin in', fn: function (c) { K(c, 'rot', [[0, -90], [0.6, 0, 'both']]); K(c, 'scale', [[0, 0], [0.6, 100, 'both']]); } },
  { id: 'shake', name: 'Camera shake', fn: function (c) { var ks = [], f = 2 / fps(); for (var t = 0, i = 0; t < Math.min(0.7, c.dur); t += f, i++) ks.push([t, (i % 2 ? 1 : -1) * 14 * (1 - t / 0.7)]); ks.push([Math.min(0.7, c.dur), 0]); K(c, 'x', ks); c.p.scale = Math.max(c.p.scale || 100, 104); } },
  { id: 'pip', name: 'Picture in picture', fn: function (c) { c.p.scale = 34; c.p.x = Math.round(P.w * 0.31); c.p.y = Math.round(P.h * 0.27); c.p.radius = 6; c.p.shadow = 60; } },
  { id: 'fades', name: 'Fade in and out', fn: function (c) { c.fadeIn = Math.min(0.5, c.dur / 3); c.fadeOut = Math.min(0.5, c.dur / 3); } },
  { id: 'clear', name: 'Remove all motion', fn: function (c) { ['x', 'y', 'scale', 'sx', 'sy', 'rot', 'opacity'].forEach(function (k) { delete c.kf[k]; delete c.p[k]; }); c.fadeIn = c.fadeOut = 0; } }
];
UI.applyFx = function (id, c) {
  c = c || sel1(); if (!c) { toast('Select a clip first, or drop the effect onto one'); return; }
  if (!isVisual(c)) { toast('Looks and motion work on video, photo, text and colour clips'); return; }
  c.p = c.p || {}; c.kf = c.kf || {};
  var L = LOOKS.filter(function (q) { return q.id === id; })[0], M = MOTIONS.filter(function (q) { return q.id === id; })[0];
  var ok = propsFor(c);
  if (L) { Object.keys(L.p).forEach(function (k) { if (ok.indexOf(k) >= 0) { if (keysOf(c, k)) delete c.kf[k]; c.p[k] = L.p[k]; } }); commit('Look: ' + L.name); }
  else if (M) { M.fn(c); commit('Motion: ' + M.name); }
  toast((L || M).name + ' added to ' + (c.name || 'the clip'));
};

// --------------------------------------------------------------- shell
function buildShell(root) {
  var st = document.getElementById('anv-ed-css'); if (!st) document.head.appendChild(el('style', { id: 'anv-ed-css', text: CSS }));
  root.classList.add('anv-ed'); root.setAttribute('tabindex', '0'); root.setAttribute('data-lenis-prevent', ''); root.innerHTML = '';
  UI.root = root;
  // top bar
  UI.name = el('input', { class: 'anv-ed__name', type: 'text', 'aria-label': 'Project name', onchange: function () { P.name = UI.name.value.trim() || 'Untitled project'; commit('Rename project'); } });
  UI.saved = el('span', { class: 'anv-ed__saved', text: 'Saved in this browser' });
  UI.bUndo = btn('', { ic: 'undo', title: 'Undo (Ctrl+Z)' }, undo); UI.bRedo = btn('', { ic: 'redo', title: 'Redo (Ctrl+Shift+Z)' }, redo);
  root.appendChild(el('div', { class: 'anv-ed__top' }, [
    el('div', { class: 'anv-ed__brand' }, [el('i'), el('span', { text: 'Anvora Studio' })]), UI.name, UI.saved, el('div', { class: 'anv-ed__sp' }),
    UI.bUndo, UI.bRedo, btn('Projects', { ic: 'folder', title: 'Your projects' }, projectsDialog), btn('', { ic: 'cog', title: 'Project settings' }, function () { setSel([]); }),
    btn('', { ic: 'help', title: 'Keyboard shortcuts (?)' }, keysDialog), btn('', { ic: 'full', title: 'Full screen' }, toggleFull),
    btn('Export', { ic: 'dl', cls: 'is--go', title: 'Export video (Ctrl+E)' }, function () { exportDialog(); })
  ]));
  // main: panels | viewer | inspector
  var main = el('div', { class: 'anv-ed__main' });
  main.appendChild(buildLeft());
  main.appendChild(buildViewer());
  UI.insBody = el('div', { class: 'anv-ed__pane' });
  main.appendChild(el('aside', { class: 'anv-ed__insp', 'aria-label': 'Inspector' }, [UI.insBody]));
  root.appendChild(main);
  // resize handle + bottom
  var rs = el('div', { class: 'anv-ed__resize', role: 'separator', 'aria-label': 'Drag to resize the timeline' });
  rs.addEventListener('pointerdown', function (e) {
    rs.setPointerCapture(e.pointerId); var y0 = e.clientY, h0 = UI.bottom.getBoundingClientRect().height;
    function mv(ev) { root.style.setProperty('--ed-tlh', clamp(h0 - (ev.clientY - y0), 160, root.clientHeight - 300) + 'px'); }
    function up() { rs.removeEventListener('pointermove', mv); rs.removeEventListener('pointerup', up); }
    rs.addEventListener('pointermove', mv); rs.addEventListener('pointerup', up);
  });
  root.appendChild(rs);
  root.appendChild(buildBottom());
  UI.toast = el('div', { class: 'anv-ed__toast', role: 'status', 'aria-live': 'polite' }); root.appendChild(UI.toast);
  // files dropped anywhere on the editor are imported
  root.addEventListener('dragover', function (e) { if (!DRAG && e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') >= 0) e.preventDefault(); });
  root.addEventListener('drop', function (e) { if (e.defaultPrevented || DRAG) return; if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); importFiles(e.dataTransfer.files); } });
}
function toggleFull() { if (document.fullscreenElement) document.exitFullscreen(); else if (UI.root.requestFullscreen) UI.root.requestFullscreen(); }
UI.drawTop = function () {
  if (!UI.name) return;
  if (document.activeElement !== UI.name) UI.name.value = P.name;
  UI.bUndo.disabled = HIST.i <= 0; UI.bRedo.disabled = HIST.i >= HIST.list.length - 1;
  UI.bPlay.innerHTML = ''; UI.bPlay.appendChild(ic(S.playing ? 'pause' : 'play')); UI.bPlay.title = S.playing ? 'Pause (Space)' : 'Play (Space)';
  UI.bLoop.classList.toggle('is--on', S.loop);
  UI.bSafe.classList.toggle('is--on', !!S.safe);
  UI.tSel.classList.toggle('is--on', S.tool === 'select'); UI.tBlade.classList.toggle('is--on', S.tool === 'blade');
  UI.tSnap.classList.toggle('is--on', S.snap); UI.tRipple.classList.toggle('is--on', S.ripple);
  UI.vTl.classList.toggle('is--on', S.view === 'timeline'); UI.vGr.classList.toggle('is--on', S.view === 'graph');
  UI.empty.hidden = P.clips.length > 0;
  UI.drawTime();
};
UI.drawTime = function () {
  if (!UI.tc) return;
  UI.tc.innerHTML = '<b>' + tc(S.t) + '</b> / ' + tc(projEnd());
  if (UI.meters && RT.meters && S.playing) {
    RT.meters.forEach(function (a, i) {
      var buf = UI.mbuf || (UI.mbuf = new Float32Array(a.fftSize)); a.getFloatTimeDomainData(buf);
      var pk = 0; for (var j = 0; j < buf.length; j++) { var v = buf[j] < 0 ? -buf[j] : buf[j]; if (v > pk) pk = v; }
      var db = 20 * Math.log10(pk || 1e-6); UI.meters[i].style.height = clamp((db + 60) / 60 * 100, 0, 100) + '%';
    });
  } else if (UI.meters) UI.meters.forEach(function (m) { m.style.height = '0'; });
};

// --------------------------------------------------------------- left panels
function buildLeft() {
  var box = el('aside', { class: 'anv-ed__left', 'aria-label': 'Media and effects' }), tabs = el('div', { class: 'anv-ed__tabs', role: 'tablist' }), pane = el('div', { class: 'anv-ed__pane' });
  var defs = [['media', 'Media', paneMedia], ['text', 'Text', paneText], ['trans', 'Transitions', paneTrans], ['fx', 'Effects', paneFx]];
  UI.leftTab = 'media';
  function show(id) {
    UI.leftTab = id; Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle('is--on', b.dataset.id === id); b.setAttribute('aria-selected', b.dataset.id === id); });
    pane.innerHTML = ''; defs.filter(function (d) { return d[0] === id; })[0][2](pane);
  }
  defs.forEach(function (d) { tabs.appendChild(el('button', { type: 'button', class: 'anv-ed__tab', role: 'tab', 'data-id': d[0], text: d[1], onclick: function () { show(d[0]); } })); });
  box.appendChild(tabs); box.appendChild(pane); UI.leftPane = pane; UI.showLeft = show;
  setTimeout(function () { show('media'); }, 0);
  return box;
}
function dragSrc(node, kind, id) {
  node.setAttribute('draggable', 'true');
  node.addEventListener('dragstart', function (e) { DRAG = { kind: kind, id: id }; e.dataTransfer.effectAllowed = 'copy'; try { e.dataTransfer.setData('text/plain', kind + ':' + id); } catch (er) {} });
  node.addEventListener('dragend', function () { DRAG = null; TL.ghost = null; dirty('tl'); });
}
function paneMedia(p) {
  var inp = el('input', { type: 'file', multiple: true, accept: 'video/*,audio/*,image/*,.mov,.mkv,.m4a,.flac', hidden: true, onchange: function () { importFiles(inp.files); inp.value = ''; } });
  p.appendChild(inp);
  p.appendChild(el('div', { class: 'anv-ed__row2' }, [btn('Import', { ic: 'plus', cls: 'is--go' }, function () { inp.click(); }), btn('Sample clips', {}, importSamples)]));
  var drop = el('div', { class: 'anv-ed__drop', text: 'Drop videos, photos and music here' });
  drop.addEventListener('dragover', function (e) { if (!DRAG) { e.preventDefault(); drop.classList.add('is--over'); } });
  drop.addEventListener('dragleave', function () { drop.classList.remove('is--over'); });
  drop.addEventListener('drop', function (e) { drop.classList.remove('is--over'); if (DRAG) return; e.preventDefault(); importFiles(e.dataTransfer.files); });
  p.appendChild(drop);
  p.appendChild(el('p', { class: 'anv-ed__note', text: 'Your files never leave this device. They are kept in this browser so your project is here next time.' }));
  UI.mediaGrid = el('div', { class: 'anv-ed__grid' }); p.appendChild(UI.mediaGrid);
  UI.drawMedia();
}
UI.drawMedia = function () {
  var g = UI.mediaGrid; if (!g || !g.isConnected) return;
  g.innerHTML = '';
  if (!P.media.length) { g.appendChild(el('p', { class: 'anv-ed__note', text: 'Nothing imported yet.' })); return; }
  P.media.forEach(function (m) {
    var R = RT.media[m.id] || {}, th = el('div', { class: 'th' });
    if (R.poster) {
      if (m.kind === 'image') th.appendChild(el('img', { src: R.url, alt: '' }));
      else { var c = el('canvas'); c.width = R.poster.width; c.height = R.poster.height; c.getContext('2d').drawImage(R.poster, 0, 0); th.appendChild(c); }
    } else if (m.kind === 'audio' && R.peaks) {
      var w = el('canvas'); w.width = 240; w.height = 135; var x = w.getContext('2d'), pk = R.peaks; x.fillStyle = '#14a679';
      for (var i = 0; i < 240; i++) { var v = pk[Math.floor(i / 240 * pk.length)] / 255 * 60; x.fillRect(i, 67 - v, 1, v * 2 + 1); }
      th.appendChild(w);
    } else th.appendChild(el('span', { class: 'anv-ed__note', text: m.missing ? 'Missing' : 'Reading…' }));
    var meta = (m.dur ? fmtDur(m.dur) : '') + (m.w ? ' · ' + m.w + '×' + m.h : '');
    var it = el('div', { class: 'anv-ed__mi' + (m.missing ? ' is--miss' : ''), title: m.name + (m.missing ? ' (no longer stored in this browser)' : '') + '\nDrag onto the timeline, or press +', tabindex: '0' }, [
      th, el('span', { class: 'kd', text: m.kind }), el('div', { class: 'nm', text: m.name }), el('div', { class: 'mt', text: meta || '…' }),
      el('button', { type: 'button', class: 'ad', text: '+', title: 'Add to the timeline', 'aria-label': 'Add ' + m.name + ' to the timeline', onclick: function (e) { e.stopPropagation(); placeMedia(m.id); } })
    ]);
    dragSrc(it, 'media', m.id);
    it.addEventListener('dblclick', function () { placeMedia(m.id); });
    it.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      showMenu(e.clientX, e.clientY, [
        { l: 'Add to the timeline', fn: function () { placeMedia(m.id); } },
        { l: 'Remove from the project', fn: function () { if (!P.clips.some(function (c) { return c.media === m.id; }) || confirm('Clips using ' + m.name + ' will be removed from the timeline too.')) removeMedia(m.id); } }
      ]);
    });
    g.appendChild(it);
  });
};
function paneText(p) {
  p.appendChild(el('div', { class: 'anv-ed__h', text: 'Drag a style onto the timeline, or click to add it at the playhead' }));
  var g = el('div', { class: 'anv-ed__cards' });
  TEXT_PRESETS.forEach(function (pr) {
    var t = Object.assign({}, TEXT_DEF, pr.text), F = window.anvFonts && anvFonts.get(t.font);
    if (F && window.anvFonts) anvFonts.ready(F, [t.weight]);
    var prev = el('div', { class: 'anv-ed__tp' }, [el('span', { text: t.s.split('\n')[0], style: { fontFamily: fontFam(t.font), fontWeight: t.weight, fontSize: clamp(t.size / 6, 11, 26) + 'px', color: t.color, background: t.bg ? t.bgColor : 'none', padding: t.bg ? '3px 8px' : 0, borderRadius: t.bg ? Math.min(20, t.bgRadius / 3) + 'px' : 0, WebkitTextStroke: t.stroke ? '0.5px ' + t.strokeColor : '', paintOrder: 'stroke', fontStyle: t.italic ? 'italic' : '' } })]);
    var cd = el('button', { type: 'button', class: 'anv-ed__card', onclick: function () { placeText(UI.textPreset(pr.id)); } }, [prev, el('b', { text: pr.name }), el('small', { text: 'In: ' + t.animIn + ' · ' + pr.dur + ' s' })]);
    dragSrc(cd, 'text', pr.id); g.appendChild(cd);
  });
  p.appendChild(g);
  p.appendChild(el('p', { class: 'anv-ed__note', text: 'Every font, size, colour, outline, box and animation can be changed in the inspector on the right.' }));
}
function paneTrans(p) {
  p.appendChild(el('div', { class: 'anv-ed__h', text: 'Drop on the cut between two clips' }));
  var g = el('div', { class: 'anv-ed__cards' });
  Object.keys(TRANS).forEach(function (k) {
    var T = TRANS[k], art = el('div', { class: 'anv-ed__tr' }, [el('i', { style: transIconStyle(k) })]);
    var cd = el('button', { type: 'button', class: 'anv-ed__card', title: 'Click: add to the cut nearest the playhead', onclick: function () { transAtPlayhead(k); } }, [art, el('b', { text: T.l }), el('small', { text: k === 'momentum' ? 'With a speed graph' : T.d + ' s' })]);
    dragSrc(cd, 'trans', k); g.appendChild(cd);
  });
  p.appendChild(g);
  p.appendChild(el('p', { class: 'anv-ed__note', text: 'Select a transition on the timeline to change its length and easing; open the Graph editor to shape its curve by hand.' }));
}
function transIconStyle(k) {
  var m = { cross: { opacity: 0.5 }, dipblack: { background: '#000', opacity: 0.7 }, dipwhite: { background: '#fff', opacity: 0.7 }, momentum: { left: '38%' }, pushL: { left: '50%' }, pushR: { right: '50%' }, pushU: { top: '50%' },
    slideL: { left: '55%' }, slideR: { right: '55%' }, wipeL: { left: '50%' }, wipeR: { right: '50%' }, wipeD: { bottom: '50%' }, iris: { inset: '18% 32%', borderRadius: '50%' }, zoom: { inset: '22% 30%' }, blur: { filter: 'blur(6px)', opacity: 0.7 }, whip: { left: '45%', filter: 'blur(3px)' } };
  return m[k] || {};
}
function paneFx(p) {
  p.appendChild(el('div', { class: 'anv-ed__h', text: 'Looks · drop on a clip or click to use on the selected one' }));
  var g = el('div', { class: 'anv-ed__cards' });
  LOOKS.forEach(function (L) {
    var f = []; var q = L.p;
    if (q.bright != null) f.push('brightness(' + q.bright / 100 + ')'); if (q.contrast != null) f.push('contrast(' + q.contrast / 100 + ')'); if (q.sat != null) f.push('saturate(' + q.sat / 100 + ')');
    if (q.temp) f.push('sepia(' + Math.max(0, q.temp) / 200 + ')');
    var cd = el('button', { type: 'button', class: 'anv-ed__card', onclick: function () { UI.applyFx(L.id); } }, [el('div', { class: 'anv-ed__sw', style: { filter: f.join(' ') } }), el('b', { text: L.name })]);
    dragSrc(cd, 'fx', L.id); g.appendChild(cd);
  });
  p.appendChild(g);
  p.appendChild(el('div', { class: 'anv-ed__h', text: 'Motion · adds keyframes you can edit in the graph' }));
  var g2 = el('div', { class: 'anv-ed__chips' });
  MOTIONS.forEach(function (M) { var b = el('button', { type: 'button', class: 'anv-ed__chip', text: M.name, onclick: function () { UI.applyFx(M.id); } }); dragSrc(b, 'fx', M.id); g2.appendChild(b); });
  p.appendChild(g2);
  p.appendChild(el('div', { class: 'anv-ed__h', text: 'Layers' }));
  var g3 = el('div', { class: 'anv-ed__cards' });
  [['color', 'Solid colour', 'A colour background or overlay'], ['adjust', 'Adjustment layer', 'Its colour and effects change every layer below']].forEach(function (d) {
    var cd = el('button', { type: 'button', class: 'anv-ed__card', onclick: function () { placeGen(d[0]); } }, [el('b', { text: d[1] }), el('small', { text: d[2] })]);
    dragSrc(cd, 'gen', d[0]); g3.appendChild(cd);
  });
  p.appendChild(g3);
}

// --------------------------------------------------------------- viewer
function buildViewer() {
  var v = el('section', { class: 'anv-ed__view', 'aria-label': 'Viewer' });
  UI.stage = el('div', { class: 'anv-ed__stage' });
  UI.cv = el('canvas', { class: 'anv-ed__cv', 'aria-label': 'Video preview' }); UI.ov = el('canvas', { 'aria-hidden': 'true' });
  UI.stage.appendChild(UI.cv); UI.stage.appendChild(UI.ov);
  UI.empty = el('div', { class: 'anv-ed__empty' }, [
    el('h3', { text: 'Start with your own footage' }),
    el('p', { text: 'Import videos, photos and music, or drop them anywhere here. They stay on your device. Or load our sample clips to try every tool.' }),
    el('div', { class: 'anv-ed__row2' }, [btn('Import files', { ic: 'plus', cls: 'is--go' }, function () { if (UI.showLeft) UI.showLeft('media'); setTimeout(function () { var i = UI.leftPane.querySelector('input[type=file]'); if (i) i.click(); }, 0); }),
      btn('Use sample clips', {}, function () { importSamples().then(function (ms) { var at = 0; ms.forEach(function (m) { if (m.kind === 'video') { var c = placeMedia(m.id, null, at); if (c) at = cEnd(c); } }); var v1 = vTracks()[0], cs = onTrack(v1.id); if (cs.length > 1) placeTrans('momentum', cs[0], cs[1]); seek(0); tlFit(); }); })])
  ]);
  UI.stage.appendChild(UI.empty);
  v.appendChild(UI.stage);
  UI.bPlay = btn('', { ic: 'play', title: 'Play (Space)', cls: 'is--go' }, function () { if (S.playing) pause(); else play(1); });
  UI.bLoop = btn('', { ic: 'loop', title: 'Loop between In and Out (or the whole video)' }, function () { S.loop = !S.loop; dirty('top'); });
  UI.bSafe = btn('', { ic: 'safe', title: 'Safe-area guides' }, function () { S.safe = !S.safe; dirty('top'); dirty('view'); });
  UI.tc = el('span', { class: 'anv-ed__tc' });
  var q = el('select', { class: 'anv-ed__sel', title: 'Preview quality (the export is always full quality)', 'aria-label': 'Preview quality', onchange: function () { S.prevQ = +q.value; sizeViewer(); } },
    [['1', 'Full'], ['0.5', 'Half'], ['0.25', 'Quarter']].map(function (o) { return el('option', { value: o[0], text: o[1] + ' quality', selected: +o[0] === S.prevQ || null }); }));
  var mL = el('i'), mR = el('i'); UI.meters = [mL, mR];
  v.appendChild(el('div', { class: 'anv-ed__transport' }, [
    btn('', { ic: 'start', title: 'Go to start (Home)' }, function () { seek(0); }), btn('', { ic: 'fb', title: 'Back one frame (←)' }, function () { if (S.playing) pause(); seek(S.t - 1 / fps()); }),
    UI.bPlay, btn('', { ic: 'ff', title: 'Forward one frame (→)' }, function () { if (S.playing) pause(); seek(S.t + 1 / fps()); }), btn('', { ic: 'end', title: 'Go to end (End)' }, function () { seek(projEnd()); }),
    UI.bLoop, UI.tc, el('div', { class: 'anv-ed__sp' }), q, UI.bSafe, el('div', { class: 'anv-ed__meter', title: 'Sound level' }, [el('span', null, [mL]), el('span', null, [mR])])
  ]));
  new ResizeObserver(sizeViewer).observe(UI.stage);
  gizmoEvents();
  return v;
}
function sizeViewer() {
  if (!UI.stage || !P) return;
  var r = UI.stage.getBoundingClientRect(), pad = 16, aw = r.width - pad * 2, ah = r.height - pad * 2; if (aw < 10 || ah < 10) return;
  var s = Math.min(aw / P.w, ah / P.h), w = Math.floor(P.w * s), h = Math.floor(P.h * s), dpr = Math.min(2, window.devicePixelRatio || 1);
  UI.vbox = { x: (r.width - w) / 2, y: (r.height - h) / 2, w: w, h: h, k: w / P.w, dpr: dpr };
  var bw = Math.max(2, Math.round(Math.min(P.w * S.prevQ, w * dpr * 1.25))), bh = Math.max(2, Math.round(bw * P.h / P.w));
  if (UI.cv.width !== bw || UI.cv.height !== bh) { UI.cv.width = bw; UI.cv.height = bh; }
  [UI.cv, UI.ov].forEach(function (c) { c.style.left = UI.vbox.x + 'px'; c.style.top = UI.vbox.y + 'px'; c.style.width = w + 'px'; c.style.height = h + 'px'; });
  UI.ov.style.left = '0'; UI.ov.style.top = '0'; UI.ov.style.width = r.width + 'px'; UI.ov.style.height = r.height + 'px';
  UI.ov.width = Math.round(r.width * dpr); UI.ov.height = Math.round(r.height * dpr);
  dirty('view');
}
UI.drawViewer = function () {
  if (!UI.cv || !UI.vbox) return;
  var x = UI.cv.getContext('2d');
  renderAt(x, S.t);
  drawGizmo();
  if (S.playing) UI.drawTime();
};
// on-canvas transform box: drag to move, corners to scale, the top dot to rotate
function gizmoClip() { var c = sel1(); return c && isVisual(c) && c.type !== 'adjust' && S.t >= c.start && S.t < cEnd(c) && !locked(c) ? c : null; }
function clipCorners(c, lt) {   // corners in project pixels: tl, tr, br, bl
  var M = clipMatrix(c, lt), bs = baseSize(c), cs = Math.cos(M.rot), sn = Math.sin(M.rot);
  var cl = pv(c, 'cropL', lt) / 100, cr = pv(c, 'cropR', lt) / 100, ct = pv(c, 'cropT', lt) / 100, cb = pv(c, 'cropB', lt) / 100;
  var x0 = (-0.5 + cl) * bs[0], x1 = (0.5 - cr) * bs[0], y0 = (-0.5 + ct) * bs[1], y1 = (0.5 - cb) * bs[1];
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(function (p) { var px = p[0] * M.sx, py = p[1] * M.sy; return [M.cx + px * cs - py * sn, M.cy + px * sn + py * cs]; });
}
function p2s(p) { var b = UI.vbox; return [b.x + p[0] * b.k, b.y + p[1] * b.k]; }
function drawGizmo() {
  var o = UI.ov, b = UI.vbox, x = o.getContext('2d'); x.setTransform(b.dpr, 0, 0, b.dpr, 0, 0); x.clearRect(0, 0, o.width, o.height);
  if (S.safe) {
    x.strokeStyle = 'rgba(255,255,255,.45)'; x.setLineDash([5, 4]); x.lineWidth = 1;
    [0.9, 0.8].forEach(function (f) { x.strokeRect(b.x + b.w * (1 - f) / 2 + 0.5, b.y + b.h * (1 - f) / 2 + 0.5, b.w * f, b.h * f); });
    x.beginPath(); x.moveTo(b.x + b.w / 2 - 10, b.y + b.h / 2); x.lineTo(b.x + b.w / 2 + 10, b.y + b.h / 2); x.moveTo(b.x + b.w / 2, b.y + b.h / 2 - 10); x.lineTo(b.x + b.w / 2, b.y + b.h / 2 + 10); x.stroke(); x.setLineDash([]);
  }
  if (UI.guide) { x.strokeStyle = '#ff4fd8'; x.lineWidth = 1; x.beginPath(); if (UI.guide.v) { x.moveTo(b.x + b.w / 2, b.y); x.lineTo(b.x + b.w / 2, b.y + b.h); } if (UI.guide.h) { x.moveTo(b.x, b.y + b.h / 2); x.lineTo(b.x + b.w, b.y + b.h / 2); } x.stroke(); }
  var c = gizmoClip(); if (!c || S.playing) { UI.giz = null; return; }
  var pts = clipCorners(c, S.t - c.start).map(p2s);
  x.strokeStyle = '#c6f432'; x.lineWidth = 1.5; x.beginPath(); pts.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.stroke();
  var tm = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], cen = [(pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2];
  var dx = tm[0] - cen[0], dy = tm[1] - cen[1], L = Math.hypot(dx, dy) || 1, rh = [tm[0] + dx / L * 26, tm[1] + dy / L * 26];
  x.beginPath(); x.moveTo(tm[0], tm[1]); x.lineTo(rh[0], rh[1]); x.stroke();
  x.fillStyle = '#131313'; x.beginPath(); x.arc(rh[0], rh[1], 5.5, 0, 7); x.fill(); x.stroke();
  pts.forEach(function (p) { x.fillStyle = '#fff'; x.fillRect(p[0] - 4.5, p[1] - 4.5, 9, 9); x.strokeRect(p[0] - 4.5, p[1] - 4.5, 9, 9); });
  x.beginPath(); x.arc(cen[0], cen[1], 3, 0, 7); x.fillStyle = '#c6f432'; x.fill();
  UI.giz = { c: c, pts: pts, rh: rh, cen: cen };
}
function inPoly(p, pts) { var ins = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; }
function pickAt(sp) {   // the top visual clip under a point in the viewer
  var V = vTracks().slice().reverse();
  for (var i = 0; i < V.length; i++) {
    if (V[i].hidden || V[i].locked) continue;
    var cs = onTrack(V[i].id).filter(function (c) { return S.t >= c.start && S.t < cEnd(c) && isVisual(c) && c.type !== 'adjust'; });
    for (var j = 0; j < cs.length; j++) if (inPoly(sp, clipCorners(cs[j], S.t - cs[j].start).map(p2s))) return cs[j];
  }
  return null;
}
function gizmoEvents() {
  var o = UI.ov, d = null;
  function pos(e) { var r = o.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  o.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || !UI.vbox) return; UI.root.focus({ preventScroll: true });
    var p = pos(e), g = UI.giz, mode = null;
    if (S.playing) pause();
    if (g) {
      if (Math.hypot(p[0] - g.rh[0], p[1] - g.rh[1]) < 10) mode = 'rot';
      else if (g.pts.some(function (q) { return Math.abs(p[0] - q[0]) < 9 && Math.abs(p[1] - q[1]) < 9; })) mode = 'scale';
      else if (inPoly(p, g.pts)) mode = 'move';
    }
    if (!mode) { var c = pickAt(p); setSel(c ? [c.id] : []); if (!c) return; drawGizmo(); g = UI.giz; if (!g) return; mode = 'move'; }
    var c2 = g.c, lt = S.t - c2.start;
    d = { mode: mode, c: c2, lt: lt, p0: p, x: pv(c2, 'x', lt), y: pv(c2, 'y', lt), s: pv(c2, 'scale', lt), r: pv(c2, 'rot', lt), cen: g.cen, moved: false };
    d.d0 = Math.hypot(p[0] - g.cen[0], p[1] - g.cen[1]) || 1; d.a0 = Math.atan2(p[1] - g.cen[1], p[0] - g.cen[0]);
    o.setPointerCapture(e.pointerId);
  });
  o.addEventListener('pointermove', function (e) {
    var p = pos(e);
    if (!d) { var g = UI.giz, cur = 'default'; if (g) { if (Math.hypot(p[0] - g.rh[0], p[1] - g.rh[1]) < 10) cur = 'grab'; else if (g.pts.some(function (q) { return Math.abs(p[0] - q[0]) < 9 && Math.abs(p[1] - q[1]) < 9; })) cur = 'nwse-resize'; else if (inPoly(p, g.pts)) cur = 'move'; } o.style.cursor = cur; return; }
    d.moved = true; var k = UI.vbox.k, c = d.c;
    if (d.mode === 'move') {
      var nx = d.x + (p[0] - d.p0[0]) / k, ny = d.y + (p[1] - d.p0[1]) / k;
      if (e.shiftKey) { if (Math.abs(p[0] - d.p0[0]) > Math.abs(p[1] - d.p0[1])) ny = d.y; else nx = d.x; }
      UI.guide = {}; if (Math.abs(nx) * k < 7) { nx = 0; UI.guide.v = 1; } if (Math.abs(ny) * k < 7) { ny = 0; UI.guide.h = 1; }
      setProp(c, 'x', d.lt, Math.round(nx)); setProp(c, 'y', d.lt, Math.round(ny));
    } else if (d.mode === 'scale') {
      setProp(c, 'scale', d.lt, Math.round(d.s * Math.hypot(p[0] - d.cen[0], p[1] - d.cen[1]) / d.d0 * 10) / 10);
    } else {
      var a = d.r + (Math.atan2(p[1] - d.cen[1], p[0] - d.cen[0]) - d.a0) * 180 / Math.PI;
      if (e.shiftKey) a = Math.round(a / 15) * 15;
      setProp(c, 'rot', d.lt, Math.round(a * 10) / 10);
    }
    dirty('view'); dirty('inspv'); dirty('graph');
  });
  function up() { if (!d) return; var m = d.moved; d = null; UI.guide = null; if (m) commit('Transform'); dirty('view'); }
  o.addEventListener('pointerup', up); o.addEventListener('pointercancel', up);
  o.addEventListener('dblclick', function () { var ta = UI.insBody.querySelector('textarea'); if (ta) { ta.focus(); ta.select(); } });
  o.addEventListener('wheel', function (e) { var c = gizmoClip(); if (!c || !e.altKey) return; e.preventDefault(); var lt = S.t - c.start; setProp(c, 'scale', lt, Math.round(pv(c, 'scale', lt) * Math.pow(1.0015, -e.deltaY) * 10) / 10); dirty('view'); dirty('inspv'); clearTimeout(UI.wt); UI.wt = setTimeout(function () { commit('Scale'); }, 400); }, { passive: false });
}

// --------------------------------------------------------------- bottom: toolbar, timeline, graph editor
function buildBottom() {
  var b = el('section', { class: 'anv-ed__bottom' }); UI.bottom = b;
  UI.vTl = btn('Timeline', { ic: 'tl' }, function () { UI.setView('timeline'); }); UI.vGr = btn('Graph editor', { ic: 'graph' }, function () { UI.setView('graph'); });
  UI.tSel = btn('', { ic: 'sel', title: 'Select tool (V)' }, function () { S.tool = 'select'; dirty('top'); });
  UI.tBlade = btn('', { ic: 'blade', title: 'Blade tool (C): click a clip to cut it, Shift-click cuts every track' }, function () { S.tool = 'blade'; dirty('top'); });
  UI.tSnap = btn('', { ic: 'magnet', title: 'Snapping (N). Hold Ctrl while dragging to flip it' }, function () { S.snap = !S.snap; dirty('top'); });
  UI.tRipple = btn('', { ic: 'ripple', title: 'Ripple trims: later clips move with the edit' }, function () { S.ripple = !S.ripple; dirty('top'); });
  UI.zoom = el('input', { type: 'range', class: 'anv-ed__zoom', min: '0', max: '1000', 'aria-label': 'Timeline zoom', oninput: function () { var v = Math.pow(10, Math.log10(1.5) + (+UI.zoom.value / 1000) * (Math.log10(2400) - Math.log10(1.5))); tlZoom(v / S.pps); } });
  UI.syncZoom = function () { UI.zoom.value = Math.round((Math.log10(S.pps) - Math.log10(1.5)) / (Math.log10(2400) - Math.log10(1.5)) * 1000); };
  b.appendChild(el('div', { class: 'anv-ed__tbar' }, [
    el('div', { class: 'anv-ed__seg' }, [UI.vTl, UI.vGr]), el('div', { class: 'anv-ed__div' }),
    el('div', { class: 'anv-ed__seg' }, [UI.tSel, UI.tBlade]),
    btn('', { ic: 'split', title: 'Split at the playhead (S)' }, function () { opSplit(false); }),
    btn('', { ic: 'del', title: 'Delete (Del) · Shift+Del closes the gap' }, function () { opDelete(false); }),
    btn('', { ic: 'mark', title: 'Add marker (M)' }, opMarker),
    el('div', { class: 'anv-ed__div' }), UI.tSnap, UI.tRipple, el('div', { class: 'anv-ed__sp' }),
    btn('', { ic: 'fit', title: 'Fit the whole video (\\)' }, function () { if (S.view === 'graph' && UI.graphFit) UI.graphFit(); else tlFit(); }), UI.zoom
  ]));
  var area = el('div', { class: 'anv-ed__area' });
  UI.tlWrap = el('div'); UI.grWrap = el('div', { hidden: true });
  area.appendChild(UI.tlWrap); area.appendChild(UI.grWrap); b.appendChild(area);
  tlMount(UI.tlWrap); graphMount(UI.grWrap);
  return b;
}
UI.setView = function (v) {
  S.view = v; UI.tlWrap.hidden = v !== 'timeline'; UI.grWrap.hidden = v !== 'graph';
  dirty('top'); dirty('tl'); dirty('graph'); if (v === 'graph' && UI.graphSide) UI.graphSide();
};

// --------------------------------------------------------------- inspector
var OPEN = { Clip: 1, Text: 1, Transform: 1, Compositing: 1, Audio: 1, Transition: 1, Momentum: 1, Project: 1 };
function sect(box, title, build) {
  var d = el('details', { open: OPEN[title] ? true : null }), s = el('div', { class: 'anv-ed__sec' });
  d.appendChild(el('summary', { text: title })); d.appendChild(s); d.addEventListener('toggle', function () { OPEN[title] = d.open ? 1 : 0; });
  build(s); box.appendChild(d); return s;
}
function scrubber(lab, get, set, step, done) {   // drag a label left or right to change its number
  lab.classList.add('is--scrub');
  lab.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return; lab.setPointerCapture(e.pointerId);
    var x0 = e.clientX, v0 = get(), moved = false;
    function mv(ev) { var dx = ev.clientX - x0; if (Math.abs(dx) > 2) moved = true; set(v0 + dx * step * (ev.shiftKey ? 10 : ev.altKey ? 0.1 : 1)); }
    function up() { lab.removeEventListener('pointermove', mv); lab.removeEventListener('pointerup', up); if (moved) done(); else if (lab.onclick2) lab.onclick2(); }
    lab.addEventListener('pointermove', mv); lab.addEventListener('pointerup', up);
  });
}
function numRow(box, label, get, set, o) {   // o: { step, min, max, unit, label }
  o = o || {}; var step = o.step || 1;
  var inp = el('input', { type: 'number', step: String(step), min: o.min != null ? String(o.min) : null, max: o.max != null ? String(o.max) : null, 'aria-label': label });
  var lab = el('span', { class: 'lb', text: label + (o.unit ? ' (' + o.unit + ')' : ''), title: 'Drag left or right to change · Shift = faster, Alt = finer' });
  function put(v) { v = clamp(v, o.min != null ? o.min : -1e9, o.max != null ? o.max : 1e9); set(v); dirty('view'); dirty('tl'); dirty('graph'); if (document.activeElement !== inp) inp.value = fmtN(get(), step); }
  inp.addEventListener('input', function () { if (inp.value !== '' && !isNaN(+inp.value)) put(+inp.value); });
  function fin() { if (o.done) o.done(); commit(label); }
  inp.addEventListener('change', fin);
  scrubber(lab, get, put, step, fin);
  var row = el('div', { class: 'anv-ed__f is--plain' }, [lab, inp]); box.appendChild(row);
  function up() { if (document.activeElement !== inp) inp.value = fmtN(get(), step); } up(); UI.insUp.push(up);
  return row;
}
function selRow(box, label, opts, get, set) {
  var s = el('select', { 'aria-label': label, onchange: function () { set(s.value); commit(label); } }, opts.map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
  s.value = get(); box.appendChild(el('div', { class: 'anv-ed__f is--plain' }, [el('span', { class: 'lb', text: label }), s])); return s;
}
function colorRow(box, label, get, set) {
  var c = el('input', { type: 'color', value: get(), 'aria-label': label, oninput: function () { set(c.value); dirty('view'); dirty('tl'); }, onchange: function () { commit(label); } });
  box.appendChild(el('div', { class: 'anv-ed__f is--plain' }, [el('span', { class: 'lb', text: label }), c])); return c;
}
function checkRow(box, label, get, set) {
  var c = el('input', { type: 'checkbox', checked: get() || null, 'aria-label': label, onchange: function () { set(c.checked); commit(label); } });
  box.appendChild(el('label', { class: 'anv-ed__f is--plain' }, [el('span', { class: 'lb', text: label }), el('span', null, [c])])); return c;
}
function chips(box, opts, get, set) {
  var w = el('div', { class: 'anv-ed__chips' });
  opts.forEach(function (o) { w.appendChild(el('button', { type: 'button', class: 'anv-ed__chip' + (get() === o[0] ? ' is--on' : ''), text: o[1], title: o[2] || null, onclick: function () { set(o[0]); } })); });
  box.appendChild(w); return w;
}
function propRow(box, c, k) {   // ◆ label  value  ◀ ▶ ↺
  var D = PROPS[k], lt = function () { return clamp(S.t - c.start, 0, c.dur); };
  var kb = el('button', { type: 'button', class: 'anv-ed__kf', title: 'Add or remove a keyframe here (the property animates once it has one)', 'aria-label': 'Keyframe ' + D.l }, [el('i')]);
  kb.onclick = function () { if (S.t < c.start || S.t > cEnd(c)) { toast('Move the playhead over the clip to add a keyframe'); return; } toggleKey(c, k, lt()); commit((keyAt(c, k, lt()) >= 0 ? 'Add' : 'Remove') + ' keyframe'); };
  var lab = el('span', { class: 'lb', text: D.l, title: 'Drag to change · click to open its graph' });
  lab.onclick2 = function () { S.graphProp = k; UI.setView('graph'); };
  var inp = el('input', { type: 'number', step: String(D.s), 'aria-label': D.l });
  function put(v) { setProp(c, k, lt(), Math.round(v / D.s) * D.s); dirty('view'); dirty('tl'); dirty('graph'); up(); }
  inp.addEventListener('input', function () { if (inp.value !== '' && !isNaN(+inp.value)) put(+inp.value); });
  inp.addEventListener('change', function () { commit(D.l); });
  scrubber(lab, function () { return pv(c, k, lt()); }, put, D.s * (D.b - D.a > 500 ? 1 : 0.5), function () { commit(D.l); });
  function jump(dir) { var ks = keysOf(c, k); if (!ks) return; var l = lt(), t = null; ks.forEach(function (q) { if (dir > 0 ? q.t > l + 1e-4 && (t == null || q.t < t) : q.t < l - 1e-4 && (t == null || q.t > t)) t = q.t; }); if (t != null) seek(c.start + t); }
  var nav = el('div', { class: 'anv-ed__nav' }, [
    el('button', { type: 'button', text: '◀', title: 'Previous keyframe', 'aria-label': 'Previous keyframe', onclick: function () { jump(-1); } }),
    el('button', { type: 'button', text: '▶', title: 'Next keyframe', 'aria-label': 'Next keyframe', onclick: function () { jump(1); } }),
    el('button', { type: 'button', class: 'rs', text: '↺', title: 'Reset', 'aria-label': 'Reset ' + D.l, onclick: function () { if (c.kf) delete c.kf[k]; if (c.p) delete c.p[k]; commit('Reset ' + D.l); } })
  ]);
  box.appendChild(el('div', { class: 'anv-ed__f' }, [kb, lab, inp, nav]));
  function up() {
    var anim = !!keysOf(c, k), on = anim && keyAt(c, k, lt()) >= 0;
    kb.classList.toggle('is--anim', anim); kb.classList.toggle('is--on', on);
    if (document.activeElement !== inp) inp.value = fmtN(pv(c, k, lt()), D.s);
  }
  up(); UI.insUp.push(up);
}
UI.buildInspector = function () {
  var box = UI.insBody; if (!box) return;
  var sc = box.scrollTop; box.innerHTML = ''; UI.insUp = [];
  var r = S.selTr && trans(S.selTr), cs = selClips();
  if (r) insTrans(box, r); else if (cs.length > 1) insMany(box, cs); else if (cs.length === 1) insClip(box, cs[0]); else insProject(box);
  box.scrollTop = sc;
};
UI.refreshInspector = function () { (UI.insUp || []).forEach(function (f) { f(); }); };
function ihead(box, title, tag, col) { box.appendChild(el('div', { class: 'anv-ed__ihead' }, [el('b', { text: title }), tag ? el('span', { text: tag, style: { background: col || '#efeeec' } }) : null])); }
var SIZES = [['1920x1080', '16:9 · 1920×1080 (YouTube)'], ['3840x2160', '16:9 · 3840×2160 (4K)'], ['1280x720', '16:9 · 1280×720'], ['1080x1920', '9:16 · 1080×1920 (Reels, TikTok, Shorts)'], ['1080x1080', '1:1 · 1080×1080 (square)'], ['1080x1350', '4:5 · 1080×1350 (feed)'], ['2560x1080', '21:9 · 2560×1080 (cinema)'], ['custom', 'Custom size']];
function insProject(box) {
  ihead(box, 'Project settings', 'Project');
  sect(box, 'Project', function (s) {
    var cur = P.w + 'x' + P.h, has = SIZES.some(function (q) { return q[0] === cur; });
    selRow(s, 'Size', SIZES, function () { return has ? cur : 'custom'; }, function (v) { if (v === 'custom') return; var a = v.split('x'); P.w = +a[0]; P.h = +a[1]; sizeViewer(); });
    numRow(s, 'Width', function () { return P.w; }, function (v) { P.w = Math.round(v / 2) * 2; sizeViewer(); }, { step: 2, min: 64, max: 7680, unit: 'px' });
    numRow(s, 'Height', function () { return P.h; }, function (v) { P.h = Math.round(v / 2) * 2; sizeViewer(); }, { step: 2, min: 64, max: 7680, unit: 'px' });
    selRow(s, 'Frame rate', [['24', '24 fps · film'], ['25', '25 fps · PAL'], ['30', '30 fps'], ['50', '50 fps'], ['60', '60 fps · smoothest']], function () { return String(P.fps); }, function (v) { P.fps = +v; });
    colorRow(s, 'Background', function () { return P.bg || '#000000'; }, function (v) { P.bg = v; });
  });
  sect(box, 'How to edit', function (s) {
    [['Import', 'Drop files on the editor, or use Import in Media.'], ['Arrange', 'Drag clips onto the tracks; drag edges to trim; drag the white squares at the top corners to fade.'],
      ['Cut', 'Press S to split at the playhead, or pick the blade (C) and click a clip.'], ['Animate', 'Click the ◆ next to a setting to keyframe it, move the playhead, change the value. Shape the motion in the Graph editor.'],
      ['Transitions', 'Drop one on the cut between two clips, then edit its curve in the Graph editor.'], ['Export', 'Export writes an MP4 with sound, all inside your browser.']].forEach(function (q) {
      s.appendChild(el('p', { class: 'anv-ed__note', html: '<b style="color:#efeeec">' + q[0] + '.</b> ' + esc(q[1]) }));
    });
  });
}
function insMany(box, cs) {
  ihead(box, cs.length + ' clips selected', 'Multiple');
  sect(box, 'Clip', function (s) {
    s.appendChild(el('div', { class: 'anv-ed__chips' }, [
      el('button', { type: 'button', class: 'anv-ed__chip', text: 'Duplicate', onclick: opDuplicate }),
      el('button', { type: 'button', class: 'anv-ed__chip', text: 'Delete', onclick: function () { opDelete(false); } }),
      el('button', { type: 'button', class: 'anv-ed__chip', text: 'Ripple delete', onclick: function () { opDelete(true); } }),
      el('button', { type: 'button', class: 'anv-ed__chip', text: 'Split at playhead', onclick: function () { opSplit(false); } })
    ]));
    numRow(s, 'Opacity of all', function () { return pv(cs[0], 'opacity', 0); }, function (v) { cs.forEach(function (c) { if (isVisual(c)) setProp(c, 'opacity', clamp(S.t - c.start, 0, c.dur), v); }); }, { step: 1, min: 0, max: 100, unit: '%' });
    numRow(s, 'Volume of all', function () { return pv(cs[0], 'vol', 0); }, function (v) { cs.forEach(function (c) { if (hasAudio(c)) setProp(c, 'vol', clamp(S.t - c.start, 0, c.dur), v); }); }, { step: 0.5, min: -60, max: 12, unit: 'dB' });
    s.appendChild(el('p', { class: 'anv-ed__note', text: 'Drag any of them on the timeline to move them all. Alt-drag makes copies.' }));
  });
}
var BLENDS = [['source-over', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'], ['darken', 'Darken'], ['lighten', 'Lighten'], ['color-dodge', 'Colour dodge'], ['color-burn', 'Colour burn'], ['hard-light', 'Hard light'], ['soft-light', 'Soft light'], ['difference', 'Difference'], ['exclusion', 'Exclusion'], ['hue', 'Hue'], ['saturation', 'Saturation'], ['color', 'Colour'], ['luminosity', 'Luminosity']];
var TYPE_NAME = { video: 'Video', image: 'Photo', text: 'Text', color: 'Colour', adjust: 'Adjustment', audio: 'Audio' };
function insClip(box, c) {
  ihead(box, c.name || TYPE_NAME[c.type], TYPE_NAME[c.type], c.type === 'text' ? '#c6f432' : c.type === 'audio' ? '#7ff0c6' : '#b9a8ff');
  sect(box, 'Clip', function (s) {
    var nm = el('input', { type: 'text', value: c.name || '', 'aria-label': 'Clip name', onchange: function () { c.name = nm.value.slice(0, 60); commit('Rename clip'); } });
    s.appendChild(el('div', { class: 'anv-ed__f is--plain' }, [el('span', { class: 'lb', text: 'Name' }), nm]));
    numRow(s, 'Starts at', function () { return c.start; }, function (v) { c.start = snapT(Math.max(0, v)); }, { step: 0.01, min: 0, unit: 's', done: function () { overwrite(c); } });
    numRow(s, 'Length', function () { return c.dur; }, function (v) { c.dur = clamp(snapT(v), 1 / fps(), maxDur(c)); c.fadeIn = Math.min(c.fadeIn, c.dur); c.fadeOut = Math.min(c.fadeOut, c.dur - c.fadeIn); }, { step: 0.01, min: 1 / fps(), unit: 's', done: function () { overwrite(c); } });
    if (c.type === 'video' || c.type === 'audio') {
      var sp = numRow(s, 'Speed', function () { return Math.round(c.speed * 1000) / 10; }, function () {}, { step: 1, min: 10, max: 1600, unit: '%' });
      var si = sp.querySelector('input'); si.onchange = function () { if (+si.value > 0) opSpeed(c, +si.value / 100); }; si.oninput = null;
      s.appendChild(el('div', { class: 'anv-ed__chips' }, [25, 50, 100, 200, 400].map(function (v) { return el('button', { type: 'button', class: 'anv-ed__chip' + (Math.abs(c.speed * 100 - v) < 0.5 ? ' is--on' : ''), text: v + '%', onclick: function () { opSpeed(c, v / 100); } }); })));
    }
    if (c.type !== 'audio') {
      numRow(s, 'Fade in', function () { return c.fadeIn; }, function (v) { c.fadeIn = snapT(clamp(v, 0, c.dur - c.fadeOut)); }, { step: 0.05, min: 0, unit: 's' });
      numRow(s, 'Fade out', function () { return c.fadeOut; }, function (v) { c.fadeOut = snapT(clamp(v, 0, c.dur - c.fadeIn)); }, { step: 0.05, min: 0, unit: 's' });
    }
    if (c.type === 'video' || c.type === 'image') {
      selRow(s, 'Fit in frame', [['fit', 'Fit (whole picture)'], ['fill', 'Fill (crop to frame)'], ['stretch', 'Stretch'], ['none', 'Original size']], function () { return c.fit || 'fit'; }, function (v) { c.fit = v; });
      checkRow(s, 'Flip horizontally', function () { return c.flipH; }, function (v) { c.flipH = v; });
      checkRow(s, 'Flip vertically', function () { return c.flipV; }, function (v) { c.flipV = v; });
    }
    if (c.type === 'color') colorRow(s, 'Colour', function () { return c.color || '#6840ff'; }, function (v) { c.color = v; });
    if (isVisual(c) && c.type !== 'adjust') selRow(s, 'Blend mode', BLENDS, function () { return c.blend || 'source-over'; }, function (v) { c.blend = v; });
    if (c.type === 'video' && media(c.media) && media(c.media).hasAudio) {
      checkRow(s, 'Play the clip’s sound', function () { return !c.noAudio; }, function (v) { c.noAudio = !v; });
      if (!c.noAudio) s.appendChild(el('button', { type: 'button', class: 'anv-ed__chip', text: 'Move the sound to its own track', onclick: function () { opExtractAudio(c); } }));
    }
    if (c.type === 'audio') {
      numRow(s, 'Fade in', function () { return c.fadeIn; }, function (v) { c.fadeIn = snapT(clamp(v, 0, c.dur - c.fadeOut)); }, { step: 0.05, min: 0, unit: 's' });
      numRow(s, 'Fade out', function () { return c.fadeOut; }, function (v) { c.fadeOut = snapT(clamp(v, 0, c.dur - c.fadeIn)); }, { step: 0.05, min: 0, unit: 's' });
    }
  });
  if (c.type === 'text') insText(box, c);
  var groups = {}; propsFor(c).forEach(function (k) { (groups[PROPS[k].g] = groups[PROPS[k].g] || []).push(k); });
  Object.keys(groups).forEach(function (g) { sect(box, g, function (s) { groups[g].forEach(function (k) { propRow(s, c, k); }); }); });
}
var ANIM_IN = [['none', 'None'], ['fade', 'Fade'], ['up', 'Rise'], ['pop', 'Pop'], ['blur', 'Blur in'], ['wipe', 'Wipe'], ['type', 'Typewriter'], ['words', 'Word by word']];
var ANIM_OUT = [['none', 'None'], ['fade', 'Fade'], ['down', 'Sink'], ['pop', 'Shrink'], ['blur', 'Blur out']];
function insText(box, c) {
  function T() { c.text = Object.assign({}, TEXT_DEF, c.text || {}); return c.text; }
  sect(box, 'Text', function (s) {
    var ta = el('textarea', { class: 'anv-ed__ta', 'aria-label': 'Text', rows: '3' }); ta.value = tx(c).s;
    ta.addEventListener('input', function () { T().s = ta.value; dirty('view'); dirty('tl'); });
    ta.addEventListener('change', function () { commit('Edit text'); });
    s.appendChild(ta);
    if (window.anvFonts) {
      var fs = el('select', { 'aria-label': 'Font', onchange: function () { T().font = fs.value; var F = anvFonts.get(fs.value); if (F) T().weight = anvFonts.weight(F, T().weight); commit('Font'); } });
      var groups = {}; anvFonts.list.forEach(function (f) { (groups[f.group] = groups[f.group] || []).push(f); });
      Object.keys(groups).forEach(function (g) { fs.appendChild(el('optgroup', { label: g }, groups[g].map(function (f) { return el('option', { value: f.id, text: f.label }); }))); });
      fs.value = tx(c).font; s.appendChild(el('div', { class: 'anv-ed__f is--plain' }, [el('span', { class: 'lb', text: 'Font' }), fs]));
      var F = anvFonts.get(tx(c).font), ws = (F && !F.any ? F.weights : [300, 400, 500, 600, 700, 800, 900]);
      selRow(s, 'Weight', ws.map(function (w) { return [String(w), String(w)]; }), function () { return String(tx(c).weight); }, function (v) { T().weight = +v; });
    }
    numRow(s, 'Size', function () { return tx(c).size; }, function (v) { T().size = v; }, { step: 1, min: 6, max: 1200, unit: 'px' });
    colorRow(s, 'Colour', function () { return tx(c).color; }, function (v) { T().color = v; });
    chips(s, [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']], function () { return tx(c).align; }, function (v) { T().align = v; commit('Align'); });
    checkRow(s, 'Italic', function () { return tx(c).italic; }, function (v) { T().italic = v; });
    numRow(s, 'Line height', function () { return tx(c).lh; }, function (v) { T().lh = v; }, { step: 0.01, min: 0.6, max: 3 });
    numRow(s, 'Letter spacing', function () { return tx(c).ls; }, function (v) { T().ls = v; }, { step: 0.1, min: -20, max: 100, unit: '%' });
    numRow(s, 'Wrap width', function () { return tx(c).wrap; }, function (v) { T().wrap = Math.round(v); }, { step: 10, min: 0, max: 8000, unit: 'px, 0 = off' });
    numRow(s, 'Outline', function () { return tx(c).stroke; }, function (v) { T().stroke = v; }, { step: 0.5, min: 0, max: 60, unit: 'px' });
    colorRow(s, 'Outline colour', function () { return tx(c).strokeColor; }, function (v) { T().strokeColor = v; });
    checkRow(s, 'Box behind the text', function () { return tx(c).bg; }, function (v) { T().bg = v; });
    if (tx(c).bg) {
      colorRow(s, 'Box colour', function () { return tx(c).bgColor; }, function (v) { T().bgColor = v; });
      numRow(s, 'Box opacity', function () { return tx(c).bgOpacity; }, function (v) { T().bgOpacity = v; }, { step: 1, min: 0, max: 100, unit: '%' });
      numRow(s, 'Box padding', function () { return tx(c).bgPad; }, function (v) { T().bgPad = v; }, { step: 1, min: 0, max: 400, unit: 'px' });
      numRow(s, 'Box corners', function () { return tx(c).bgRadius; }, function (v) { T().bgRadius = v; }, { step: 1, min: 0, max: 400, unit: 'px' });
    }
    selRow(s, 'Comes in', ANIM_IN, function () { return tx(c).animIn; }, function (v) { T().animIn = v; });
    numRow(s, 'In time', function () { return tx(c).inDur; }, function (v) { T().inDur = v; }, { step: 0.05, min: 0.05, max: 10, unit: 's' });
    selRow(s, 'Goes out', ANIM_OUT, function () { return tx(c).animOut; }, function (v) { T().animOut = v; });
    numRow(s, 'Out time', function () { return tx(c).outDur; }, function (v) { T().outDur = v; }, { step: 0.05, min: 0.05, max: 10, unit: 's' });
  });
}
var EASES = [['linear', 'Linear', [0, 0, 1, 1]], ['ease', 'Ease', [0.42, 0, 0.58, 1]], ['in', 'Ease in', [0.55, 0, 1, 0.45]], ['out', 'Ease out', [0, 0.55, 0.45, 1]], ['expo', 'Expo', [0.87, 0, 0.13, 1]], ['back', 'Overshoot', [0.34, 1.56, 0.64, 1]]];
function insTrans(box, r) {
  ihead(box, TRANS[r.type].l, 'Transition', '#c6f432');
  sect(box, 'Transition', function (s) {
    selRow(s, 'Type', Object.keys(TRANS).map(function (k) { return [k, TRANS[k].l]; }), function () { return r.type; }, function (v) {
      r.type = v; r.ease = TRANS[v].e.slice(); if (v === 'momentum' && !r.m) r.m = copy(MOMENTUM); if (v !== 'momentum') r.dur = Math.min(TRANS[v].d, clip(r.a).dur, clip(r.b).dur);
    });
    if (r.type !== 'momentum') {
      numRow(s, 'Length', function () { return r.dur; }, function (v) { r.dur = snapT(clamp(v, 2 / fps(), Math.min(clip(r.a).dur, clip(r.b).dur) * 2)); }, { step: 0.05, min: 0.05, unit: 's' });
      s.appendChild(el('span', { class: 'lb', text: 'Easing', style: { fontSize: '12px', color: 'rgba(239,238,236,.78)' } }));
      chips(s, EASES.map(function (e) { return [e[0], e[1]]; }), function () { var m = EASES.filter(function (e) { return e[2].join() === r.ease.join(); })[0]; return m ? m[0] : ''; },
        function (v) { r.ease = EASES.filter(function (e) { return e[0] === v; })[0][2].slice(); commit('Easing'); });
      s.appendChild(el('button', { type: 'button', class: 'anv-ed__chip', text: 'Shape the curve by hand in the Graph editor →', onclick: function () { UI.setView('graph'); } }));
    }
  });
  if (r.type === 'momentum') {
    var m = r.m;
    sect(box, 'Momentum', function (s) {
      selRow(s, 'Direction', [['left', 'To the left'], ['right', 'To the right'], ['up', 'Up'], ['down', 'Down']], function () { return m.dir; }, function (v) { m.dir = v; });
      selRow(s, 'Fill the gap', [['mirror', 'Mirror the edge (seamless)'], ['zoom', 'Zoom in to hide it'], ['none', 'Leave it (background colour)']], function () { return m.edge || 'mirror'; }, function (v) { m.edge = v; });
      s.appendChild(el('b', { text: 'First clip leaves', style: { fontSize: '12px', marginTop: '4px' } }));
      numRow(s, 'Distance', function () { return m.outDist; }, function (v) { m.outDist = v; }, { step: 0.1, min: 0, max: 100, unit: '% of frame' });
      numRow(s, 'Time', function () { return m.outDur; }, function (v) { m.outDur = Math.min(v, clip(r.a).dur); }, { step: 0.01, min: 0.05, max: 4, unit: 's' });
      numRow(s, 'Speed-up curve', function () { return m.outCurve; }, function (v) { m.outCurve = v; }, { step: 0.1, min: 1, max: 10 });
      s.appendChild(el('b', { text: 'Second clip arrives', style: { fontSize: '12px', marginTop: '4px' } }));
      numRow(s, 'Starts this far back', function () { return m.inDist; }, function (v) { m.inDist = v; }, { step: 0.1, min: 0, max: 100, unit: '% of frame' });
      numRow(s, 'Time to settle', function () { return m.inDur; }, function (v) { m.inDur = Math.min(v, clip(r.b).dur); }, { step: 0.01, min: 0.05, max: 4, unit: 's' });
      numRow(s, 'Slow-down curve', function () { return m.inCurve; }, function (v) { m.inCurve = v; }, { step: 0.1, min: 1, max: 10 });
      var sp = el('p', { class: 'anv-ed__note' }); s.appendChild(sp);
      UI.insUp.push(function () { sp.textContent = 'Speed at the cut: ' + (m.outDist * m.outCurve / m.outDur).toFixed(1) + ' → ' + (m.inDist * m.inCurve / m.inDur).toFixed(1) + ' % of the frame per second.'; }); UI.insUp[UI.insUp.length - 1]();
      s.appendChild(el('div', { class: 'anv-ed__chips' }, [
        el('button', { type: 'button', class: 'anv-ed__chip', text: 'Match the speed at the cut', onclick: function () { m.inDist = Math.round(m.outDist * m.outCurve / m.outDur * m.inDur / m.inCurve * 10) / 10; commit('Match speed'); } }),
        el('button', { type: 'button', class: 'anv-ed__chip', text: 'Reset to the reference feel', onclick: function () { var d = m.dir; r.m = copy(MOMENTUM); r.m.dir = d; commit('Reset momentum'); } }),
        el('button', { type: 'button', class: 'anv-ed__chip', text: 'Edit in the graph →', onclick: function () { UI.setView('graph'); } })
      ]));
    });
  }
  box.appendChild(el('div', { style: { padding: '12px 14px' } }, [btn('Delete transition', { ic: 'del' }, function () { opDelete(false); })]));
}

// --------------------------------------------------------------- dialogs
function dialog(title, build) {
  closeDialog();
  var box = el('div', { class: 'anv-ed__dbox', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [el('h3', { text: title })]);
  var d = el('div', { class: 'anv-ed__dlg', onclick: function (e) { if (e.target === d && !UI.busy) closeDialog(); } }, [box]);
  build(box); UI.root.appendChild(d); UI.dlg = d;
  var f = box.querySelector('button, select, input'); if (f) f.focus();
  return box;
}
function closeDialog() { if (UI.dlg) { UI.dlg.remove(); UI.dlg = null; UI.root.focus({ preventScroll: true }); } }
function projectsDialog() {
  dialog('Your projects', function (b) {
    b.appendChild(el('p', { class: 'anv-ed__note', text: 'Projects and their files are saved in this browser on this device only.' }));
    var list = el('div', { class: 'anv-ed__plist' }, [el('p', { class: 'anv-ed__note', text: 'Loading…' })]); b.appendChild(list);
    b.appendChild(el('div', { class: 'anv-ed__row2' }, [btn('New project', { ic: 'plus', cls: 'is--go' }, function () { openProject(newProject()); closeDialog(); }), btn('Close', {}, closeDialog)]));
    listProjects().then(function (ps) {
      list.innerHTML = ''; ps.sort(function (a, c) { return c.saved - a.saved; });
      if (!ps.length) list.appendChild(el('p', { class: 'anv-ed__note', text: 'No saved projects yet.' }));
      ps.forEach(function (p) {
        list.appendChild(el('div', { class: 'anv-ed__pitem' }, [
          el('div', null, [el('b', { text: p.name + (p.id === P.id ? ' (open)' : '') }), el('small', { text: p.w + '×' + p.h + ' · ' + p.clips.length + ' clips · ' + new Date(p.saved).toLocaleString() })]),
          p.id === P.id ? null : btn('Open', {}, function () { getProject(p.id).then(function (q) { openProject(q); closeDialog(); }); }),
          btn('', { ic: 'del', title: 'Delete project' }, function () {
            if (!confirm('Delete "' + p.name + '"? This cannot be undone.')) return;
            delProject(p.id).then(function () {
              var mine = p.media.map(function (m) { return m.id; });
              return listProjects().then(function (rest) { mine.forEach(function (id) { if (!rest.some(function (q) { return q.media.some(function (m) { return m.id === id; }); }) && !P.media.some(function (m) { return m.id === id; })) delMedia(id); }); });
            }).then(function () { if (p.id === P.id) openProject(newProject()); projectsDialog(); });
          })
        ]));
      });
    });
  });
}
function keysDialog() {
  dialog('Keyboard shortcuts', function (b) {
    var k = [['Space / K', 'Play or pause'], ['J / L', 'Play backwards / forwards (press again for faster)'], ['← / →', 'One frame back / forward (Shift: one second)'], ['Home / End', 'Start / end'],
      ['↑ / ↓', 'Previous / next cut'], ['I / O', 'Set In / Out (Alt+X clears)'], ['M', 'Add or remove a marker'], ['V / C', 'Select tool / blade tool'], ['S or Ctrl+K', 'Split at the playhead (Shift: every track)'],
      ['Del / Shift+Del', 'Delete / ripple delete'], [', / .', 'Nudge selected clips one frame'], ['Ctrl+Z / Ctrl+Shift+Z', 'Undo / redo'], ['Ctrl+C / X / V', 'Copy / cut / paste at the playhead'], ['Ctrl+D', 'Duplicate'],
      ['Ctrl+A', 'Select all'], ['+ / − / \\', 'Zoom in / out / fit'], ['N', 'Snapping on or off (hold Ctrl while dragging to flip it)'], ['G', 'Switch timeline / graph editor'], ['F9 / Shift+F9 / Ctrl+F9', 'Easy ease / ease in / ease out on selected keys'],
      ['Alt-drag', 'Copy clips while dragging'], ['Alt+wheel on the viewer', 'Scale the selected clip'], ['Ctrl+E', 'Export'], ['?', 'This list']];
    b.appendChild(el('div', { class: 'anv-ed__keys' }, k.reduce(function (a, q) { a.push(el('kbd', { text: q[0] }), el('span', { text: q[1] })); return a; }, [])));
    b.appendChild(el('div', { style: { marginTop: '16px' } }, [btn('Close', {}, closeDialog)]));
  });
}

// ===================================================================== 06 graph editor: keyframe value / speed graphs, transition curves
var GR = { W: 0, H: 0, dpr: 1, view: null, sig: '', drag: null, hits: [], ML: 58, MT: 24, MB: 18, MR: 16 };
var GCOL = ['#c6f432', '#8f72ff', '#ff7a45', '#3fd0ff', '#ff4fd8', '#ffd23f', '#7ff0c6'];
function gX(t) { var v = GR.view; return GR.ML + (t - v.t0) / (v.t1 - v.t0) * (GR.W - GR.ML - GR.MR); }
function gT(x) { var v = GR.view; return v.t0 + (x - GR.ML) / (GR.W - GR.ML - GR.MR) * (v.t1 - v.t0); }
function gY(y) { var v = GR.view; return GR.MT + (1 - (y - v.v0) / (v.v1 - v.v0)) * (GR.H - GR.MT - GR.MB); }
function gV(py) { var v = GR.view; return v.v0 + (1 - (py - GR.MT) / (GR.H - GR.MT - GR.MB)) * (v.v1 - v.v0); }
function niceStep(range, px, minPx) {
  var raw = Math.abs(range) * minPx / Math.max(1, px), p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  var ms = [1, 2, 5, 10]; for (var i = 0; i < ms.length; i++) if (ms[i] * p >= raw) return ms[i] * p;
  return 10 * p;
}
function gctx() {
  var r = S.selTr && trans(S.selTr);
  if (r) return { kind: r.type === 'momentum' ? 'mom' : 'ease', r: r, id: r.id };
  var c = sel1();
  if (!c) return { kind: 'none', id: '' };
  var anim = Object.keys(c.kf || {}).filter(function (k) { return PROPS[k] && c.kf[k] && c.kf[k].length; });
  var k = S.graphProp && propsFor(c).indexOf(S.graphProp) >= 0 ? S.graphProp : anim[0] || null;
  return { kind: 'keys', c: c, k: k, anim: anim, id: c.id };
}
// what each graph shows, before any zooming
function gFit(g, keepT) {
  var v = GR.view || {};
  if (g.kind === 'keys') {
    var c = g.c, ks = g.k && keysOf(c, g.k);
    if (!keepT) { var a = Math.min(0, ks ? ks[0].t : 0), b = Math.max(c.dur, ks ? ks[ks.length - 1].t : c.dur), pd = (b - a) * 0.05 + 0.05; v.t0 = a - pd; v.t1 = b + pd; }
    var lo = Infinity, hi = -Infinity;
    if (ks) {
      var n = 120; for (var i = 0; i <= n; i++) { var t = ks[0].t + (ks[ks.length - 1].t - ks[0].t) * i / n, y = S.graphMode === 'speed' ? speedKeys(ks, t) : evalKeys(ks, t); if (y < lo) lo = y; if (y > hi) hi = y; }
      ks.forEach(function (q, j) {
        if (S.graphMode === 'speed') { [q.i, q.o].forEach(function (h) { if (h) { lo = Math.min(lo, h.s); hi = Math.max(hi, h.s); } }); lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
        else {
          lo = Math.min(lo, q.v); hi = Math.max(hi, q.v);
          if (ks[j + 1]) { var sp = segPts(q, ks[j + 1]); lo = Math.min(lo, sp[3], sp[5]); hi = Math.max(hi, sp[3], sp[5]); }
        }
      });
    } else { var y0 = g.k ? pv(c, g.k, 0) : 0; lo = y0; hi = y0; }
    if (hi - lo < 1e-6) { var m = Math.max(1, Math.abs(hi) * 0.1); lo -= m; hi += m; }
    var pv2 = (hi - lo) * 0.14; v.v0 = lo - pv2; v.v1 = hi + pv2;
  } else if (g.kind === 'ease') {
    var w = transWin(g.r), len = w[2] - w[0];
    if (!keepT) { v.t0 = w[0] - len * 0.12; v.t1 = w[2] + len * 0.12; }
    v.v0 = Math.min(-0.12, g.r.ease[1] - 0.1, g.r.ease[3] - 0.1); v.v1 = Math.max(1.12, g.r.ease[1] + 0.1, g.r.ease[3] + 0.1);
  } else if (g.kind === 'mom') {
    var m2 = g.r.m, w2 = transWin(g.r), l2 = w2[2] - w2[0];
    if (!keepT) { v.t0 = w2[0] - l2 * 0.12; v.t1 = w2[2] + l2 * 0.12; }
    var top = Math.max(m2.outDist, 1), bot = Math.max(m2.inDist, 1); v.v0 = -bot * 1.25; v.v1 = top * 1.25;
  } else { v.t0 = 0; v.t1 = 1; v.v0 = 0; v.v1 = 1; }
  GR.view = v;
}
function gSig(g) { return g.kind + '|' + g.id + '|' + (g.k || '') + '|' + (g.anim ? g.anim.join(',') : '') + '|' + S.graphMode + '|' + (g.r ? g.r.type : ''); }
UI.graphFit = function () { gFit(gctx(), false); UI.drawGraph(); };
// --------------------------------------------------------------- side panel
UI.graphSide = function () {
  var s = UI.gside; if (!s) return; s.innerHTML = ''; UI.gread = null;
  var g = gctx();
  function chip(label, on, fn, title) { return el('button', { type: 'button', class: 'anv-ed__chip' + (on ? ' is--on' : ''), text: label, title: title || null, onclick: fn }); }
  if (g.kind === 'none') {
    s.appendChild(el('div', { class: 'anv-ed__h', text: 'Graph editor' }));
    s.appendChild(el('p', { class: 'anv-ed__note', text: 'Select a clip with keyframes, or a transition, to shape its motion here.' }));
    return;
  }
  if (g.kind === 'ease' || g.kind === 'mom') {
    s.appendChild(el('div', { class: 'anv-ed__h', text: TRANS[g.r.type].l }));
    if (g.kind === 'ease') {
      s.appendChild(el('p', { class: 'anv-ed__note', text: 'Drag the two round handles to shape how the transition speeds up and slows down.' }));
      s.appendChild(el('div', { class: 'anv-ed__chips' }, EASES.map(function (e) { return chip(e[1], g.r.ease.join() === e[2].join(), function () { g.r.ease = e[2].slice(); commit('Easing'); UI.graphSide(); }); })));
      var ro = el('p', { class: 'anv-ed__note' }); s.appendChild(ro);
      UI.gread = function () { ro.textContent = 'cubic-bezier(' + g.r.ease.map(function (x) { return Math.round(x * 100) / 100; }).join(', ') + ')'; }; UI.gread();
    } else {
      s.appendChild(el('p', { class: 'anv-ed__note', text: 'Green: the first clip leaving. Purple: the second arriving. Drag the square ends to change time and distance, the round middles to change the curve.' }));
      s.appendChild(chip('Match the speed at the cut', false, function () { var m = g.r.m; m.inDist = Math.round(m.outDist * m.outCurve / m.outDur * m.inDur / m.inCurve * 10) / 10; commit('Match speed'); }));
      s.appendChild(chip('Reset to the reference feel', false, function () { var d = g.r.m.dir; g.r.m = copy(MOMENTUM); g.r.m.dir = d; commit('Reset momentum'); }));
      var sp = el('p', { class: 'anv-ed__note' }); s.appendChild(sp);
      UI.gread = function () { var m = g.r.m; sp.textContent = 'Out ' + m.outDist.toFixed(1) + '% in ' + m.outDur.toFixed(2) + ' s, curve ' + m.outCurve.toFixed(1) + '. In ' + m.inDist.toFixed(1) + '% over ' + m.inDur.toFixed(2) + ' s, curve ' + m.inCurve.toFixed(1) + '.'; }; UI.gread();
    }
    return;
  }
  var c = g.c;
  s.appendChild(el('div', { class: 'anv-ed__h', text: 'Animated' }));
  if (!g.anim.length) s.appendChild(el('p', { class: 'anv-ed__note', text: 'Nothing is animated yet. Pick a setting below, or click ◆ in the inspector.' }));
  g.anim.forEach(function (k, i) {
    s.appendChild(el('button', { type: 'button', class: 'pr' + (k === g.k ? ' is--on' : ''), onclick: function () { S.graphProp = k; S.selKeys = []; GR.sig = ''; UI.drawGraph(); } }, [el('i', { style: { background: GCOL[i % GCOL.length] } }), el('span', { text: PROPS[k].l })]));
  });
  var add = el('select', { class: 'anv-ed__sel', 'aria-label': 'Animate another setting', onchange: function () {
    var k = add.value; if (!k) return; var lt = clamp(S.t - c.start, 0, c.dur); addKey(c, k, lt, pv(c, k, lt)); S.graphProp = k; commit('Animate ' + PROPS[k].l);
  } }, [el('option', { value: '', text: '+ Animate a setting…' })].concat(propsFor(c).filter(function (k) { return g.anim.indexOf(k) < 0; }).map(function (k) { return el('option', { value: k, text: PROPS[k].l }); })));
  s.appendChild(add);
  if (!g.k || !keysOf(c, g.k)) return;
  s.appendChild(el('div', { class: 'anv-ed__h', text: 'Graph' }));
  s.appendChild(el('div', { class: 'anv-ed__chips' }, [
    chip('Value', S.graphMode === 'value', function () { S.graphMode = 'value'; GR.sig = ''; UI.drawGraph(); }, 'How the value changes over time'),
    chip('Speed', S.graphMode === 'speed', function () { S.graphMode = 'speed'; GR.sig = ''; UI.drawGraph(); }, 'How fast it changes: drag the handles to set speed and influence')
  ]));
  s.appendChild(el('div', { class: 'anv-ed__h', text: 'Keyframes' }));
  s.appendChild(el('div', { class: 'anv-ed__chips' }, [['linear', 'Linear'], ['in', 'Ease in'], ['out', 'Ease out'], ['both', 'Easy ease'], ['hold', 'Hold']].map(function (e) {
    return chip(e[1], false, function () { gEase(e[0]); }, e[0] === 'both' ? 'F9' : e[0] === 'in' ? 'Shift+F9' : e[0] === 'out' ? 'Ctrl+F9' : null);
  })));
  s.appendChild(el('div', { class: 'anv-ed__chips', style: { marginTop: '4px' } }, [
    chip('Key at playhead', false, function () { if (S.t < c.start || S.t > cEnd(c)) return toast('Move the playhead over the clip'); var q = addKey(c, g.k, S.t - c.start); S.selKeys = [q]; commit('Add keyframe'); }),
    chip('Delete selected', false, gDeleteKeys)
  ]));
  s.appendChild(el('p', { class: 'anv-ed__note', text: 'Drag keys and handles. Double-click the graph to add a key. Shift keeps the move straight; Alt breaks a smooth handle.' }));
};
function gKeys() { var g = gctx(); return g.kind === 'keys' && g.k ? keysOf(g.c, g.k) : null; }
function gEase(kind) {
  var ks = gKeys(); if (!ks) return;
  var list = S.selKeys.filter(function (q) { return ks.indexOf(q) >= 0; }); if (!list.length) list = ks;
  list.forEach(function (q) { setEase(q, kind); if (kind === 'hold') q.oi = 'hold'; else if (q.oi === 'hold') q.oi = 'linear'; });
  commit('Keyframe easing');
}
function gDeleteKeys() {
  var g = gctx(); if (g.kind !== 'keys' || !g.k) return false;
  var ks = keysOf(g.c, g.k); if (!ks) return false;
  var del = S.selKeys.filter(function (q) { return ks.indexOf(q) >= 0; }); if (!del.length) return false;
  var left = ks.filter(function (q) { return del.indexOf(q) < 0; });
  if (!left.length) { var v = del[0].v; delete g.c.kf[g.k]; g.c.p[g.k] = v; } else g.c.kf[g.k] = left;
  S.selKeys = []; commit('Delete keyframes'); return true;
}
// --------------------------------------------------------------- drawing
function gGrid(x, unitT, fmtV) {
  var v = GR.view, W = GR.W, H = GR.H;
  var ts = niceStep(v.t1 - v.t0, W - GR.ML - GR.MR, 80), vs = niceStep(v.v1 - v.v0, H - GR.MT - GR.MB, 34);
  x.font = '10px "Haffer Mono", monospace'; x.lineWidth = 1;
  for (var t = Math.ceil(v.t0 / ts) * ts; t <= v.t1; t += ts) {
    var px = Math.round(gX(t)) + 0.5; x.strokeStyle = 'rgba(255,255,255,.05)'; x.beginPath(); x.moveTo(px, GR.MT); x.lineTo(px, H - GR.MB); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.45)'; x.fillText(unitT(t, ts), px + 3, 15);
  }
  for (var y = Math.ceil(v.v0 / vs) * vs; y <= v.v1; y += vs) {
    var py = Math.round(gY(y)) + 0.5; x.strokeStyle = Math.abs(y) < vs / 1000 ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.05)';
    x.beginPath(); x.moveTo(GR.ML, py); x.lineTo(W - GR.MR, py); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.45)'; x.textAlign = 'right'; x.fillText(fmtV(y, vs), GR.ML - 6, py + 3.5); x.textAlign = 'left';
  }
  x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(GR.ML, GR.MT - 1, W - GR.ML - GR.MR, 1);
}
function gSec(t, st) { var d = st < 0.1 ? 2 : st < 1 ? 1 : 0; return t.toFixed(d) + 's'; }
function gNum(v, st) { var d = st < 0.01 ? 3 : st < 0.1 ? 2 : st < 1 ? 1 : 0; return (+v.toFixed(d)).toString(); }
function gHandle(x, px, py, col, sq, on) {
  x.fillStyle = on ? col : '#121111'; x.strokeStyle = col; x.lineWidth = 1.6; x.beginPath();
  if (sq) x.rect(px - 4.5, py - 4.5, 9, 9); else x.arc(px, py, 5, 0, 7);
  x.fill(); x.stroke();
}
function gPlayhead(x, t) { var px = gX(t); if (px < GR.ML || px > GR.W - GR.MR) return; x.fillStyle = '#c6f432'; x.fillRect(Math.round(px) - 0.5, GR.MT, 1.5, GR.H - GR.MT - GR.MB); x.beginPath(); x.moveTo(px - 5, GR.MT - 8); x.lineTo(px + 5, GR.MT - 8); x.lineTo(px, GR.MT); x.fill(); }
UI.drawGraph = function () {
  if (!UI.gc || S.view !== 'graph' || !GR.W) return;
  var g = gctx(), sig = gSig(g);
  if (sig !== GR.sig) { GR.sig = sig; S.selKeys = S.selKeys.filter(function (q) { var ks = gKeys(); return ks && ks.indexOf(q) >= 0; }); gFit(g, false); UI.graphSide(); }
  else if (!GR.drag && g.kind !== 'none') gFit(g, true);
  var x = UI.gc.getContext('2d'), W = GR.W, H = GR.H; x.setTransform(GR.dpr, 0, 0, GR.dpr, 0, 0);
  x.fillStyle = '#121111'; x.fillRect(0, 0, W, H); GR.hits = [];
  if (UI.gread) UI.gread();
  if (g.kind === 'none' || (g.kind === 'keys' && (!g.k || !keysOf(g.c, g.k)))) {
    x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '500 14px "Haffer VF", Arial'; x.textAlign = 'center';
    x.fillText(g.kind === 'none' ? 'Select a clip or a transition' : (g.k ? PROPS[g.k].l + ' is not animated yet. Click ◆ next to it in the inspector, or use "Key at playhead".' : 'Nothing animated on this clip yet.'), W / 2, H / 2);
    x.textAlign = 'left'; return;
  }
  x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
  if (g.kind === 'keys') drawKeysGraph(x, g); else if (g.kind === 'ease') drawEaseGraph(x, g); else drawMomGraph(x, g);
  x.restore();
  if (GR.drag && GR.drag.k === 'marquee') { var d = GR.drag; x.strokeStyle = 'rgba(198,244,50,.8)'; x.fillStyle = 'rgba(198,244,50,.08)'; x.fillRect(Math.min(d.x0, d.x1), Math.min(d.y0, d.y1), Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)); x.strokeRect(Math.min(d.x0, d.x1) + 0.5, Math.min(d.y0, d.y1) + 0.5, Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)); }
};
function drawKeysGraph(x, g) {
  var c = g.c, ks = keysOf(c, g.k), D = PROPS[g.k], col = GCOL[Math.max(0, g.anim.indexOf(g.k)) % GCOL.length], speed = S.graphMode === 'speed';
  gGrid(x, gSec, function (v, st) { return gNum(v, st) + (speed ? '' : D.u === '%' ? '%' : ''); });
  x.fillStyle = 'rgba(104,64,255,.07)'; x.fillRect(gX(0), GR.MT, gX(c.dur) - gX(0), GR.H - GR.MT - GR.MB);
  x.fillStyle = 'rgba(255,255,255,.4)'; x.font = '600 11px "Haffer VF", Arial';
  x.fillText(D.l + (speed ? ' · speed (' + (D.u || 'units') + ' per second)' : ' · value' + (D.u ? ' (' + D.u + ')' : '')), GR.ML + 8, GR.MT + 16);
  // curve
  x.strokeStyle = col; x.lineWidth = 2; x.beginPath();
  var a = Math.max(GR.ML, gX(ks[0].t - 10)), b = Math.min(GR.W - GR.MR, gX(ks[ks.length - 1].t + 10));
  for (var px = a; px <= b; px += 1) { var t = gT(px), y = speed ? speedKeys(ks, t) : evalKeys(ks, t), py = gY(y); if (px === a) x.moveTo(px, py); else x.lineTo(px, py); }
  x.stroke();
  // handles and keys
  ks.forEach(function (q, i) {
    var sel = S.selKeys.indexOf(q) >= 0, kx = gX(q.t);
    [['i', ks[i - 1], -1], ['o', ks[i + 1], 1]].forEach(function (h) {
      var nb = h[1]; if (!nb) return;
      var side = h[0], bez = side === 'i' ? q.ii === 'bezier' : q.oi === 'bezier';
      if (!bez && !sel) return; if (side === 'o' && q.oi === 'hold') return;
      var seg = side === 'o' ? segPts(q, nb) : segPts(nb, q), hx, hy;
      if (speed) { var hh = side === 'o' ? (q.o && q.oi === 'bezier' ? q.o : { f: 1 / 3, s: (nb.v - q.v) / (nb.t - q.t) }) : (q.i && q.ii === 'bezier' ? q.i : { f: 1 / 3, s: (q.v - nb.v) / (q.t - nb.t) }); hx = q.t + h[2] * hh.f * Math.abs(nb.t - q.t); hy = hh.s; }
      else if (side === 'o') { hx = seg[2]; hy = seg[3]; } else { hx = seg[4]; hy = seg[5]; }
      var ky = speed ? hy : q.v, sx = gX(hx), sy = gY(hy);
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(kx, gY(ky)); x.lineTo(sx, sy); x.stroke();
      gHandle(x, sx, sy, '#fff', false, false);
      GR.hits.push({ k: 'h', q: q, nb: nb, side: side, x: sx, y: sy });
    });
    var ky2 = speed ? (q.oi === 'bezier' && q.o ? q.o.s : speedKeys(ks, q.t + 1e-3)) : q.v;
    gHandle(x, kx, gY(ky2), q.oi === 'hold' ? '#ff7a45' : col, true, sel);
    GR.hits.push({ k: 'key', q: q, x: kx, y: gY(ky2) });
  });
  gPlayhead(x, S.t - c.start);
}
function drawEaseGraph(x, g) {
  var r = g.r, w = transWin(r), e = r.ease, len = w[2] - w[0];
  gGrid(x, gSec, function (v) { return Math.round(v * 100) + '%'; });
  x.fillStyle = 'rgba(104,64,255,.08)'; x.fillRect(gX(w[0]), gY(1), gX(w[2]) - gX(w[0]), gY(0) - gY(1));
  x.strokeStyle = 'rgba(255,80,80,.6)'; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(gX(w[1]), GR.MT); x.lineTo(gX(w[1]), GR.H - GR.MB); x.stroke(); x.setLineDash([]);
  x.fillStyle = 'rgba(255,255,255,.4)'; x.font = '600 11px "Haffer VF", Arial'; x.fillText('Progress of the transition', GR.ML + 8, GR.MT + 16);
  x.strokeStyle = '#c6f432'; x.lineWidth = 2.2; x.beginPath();
  for (var i = 0; i <= 200; i++) { var p = i / 200, px = gX(w[0] + p * len), py = gY(cssBez(e[0], e[1], e[2], e[3], p)); if (i) x.lineTo(px, py); else x.moveTo(px, py); }
  x.stroke();
  var h1 = [gX(w[0] + e[0] * len), gY(e[1])], h2 = [gX(w[0] + e[2] * len), gY(e[3])];
  x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1;
  x.beginPath(); x.moveTo(gX(w[0]), gY(0)); x.lineTo(h1[0], h1[1]); x.moveTo(gX(w[2]), gY(1)); x.lineTo(h2[0], h2[1]); x.stroke();
  gHandle(x, gX(w[0]), gY(0), '#c6f432', true, true); gHandle(x, gX(w[2]), gY(1), '#c6f432', true, true);
  gHandle(x, h1[0], h1[1], '#fff', false, false); gHandle(x, h2[0], h2[1], '#fff', false, false);
  GR.hits.push({ k: 'e1', x: h1[0], y: h1[1] }, { k: 'e2', x: h2[0], y: h2[1] });
  if (S.t >= w[0] && S.t <= w[2]) { var pp = (S.t - w[0]) / len; gHandle(x, gX(S.t), gY(cssBez(e[0], e[1], e[2], e[3], pp)), '#c6f432', false, true); }
  gPlayhead(x, S.t);
}
function drawMomGraph(x, g) {
  var r = g.r, m = r.m, cut = cEnd(clip(r.a));
  gGrid(x, gSec, function (v) { return gNum(v, 1) + '%'; });
  x.fillStyle = 'rgba(255,255,255,.4)'; x.font = '600 11px "Haffer VF", Arial'; x.fillText('How far each clip has moved (% of the frame, towards ' + m.dir + ')', GR.ML + 8, GR.MT + 16);
  x.strokeStyle = 'rgba(255,80,80,.7)'; x.setLineDash([4, 3]); x.lineWidth = 1; x.beginPath(); x.moveTo(gX(cut), GR.MT); x.lineTo(gX(cut), GR.H - GR.MB); x.stroke(); x.setLineDash([]);
  function curve(col, t0, t1, f) { x.strokeStyle = col; x.lineWidth = 2.4; x.beginPath(); for (var i = 0; i <= 120; i++) { var t = t0 + (t1 - t0) * i / 120, px = gX(t), py = gY(f(t)); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); }
  x.strokeStyle = 'rgba(198,244,50,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(gX(GR.view.t0), gY(0)); x.lineTo(gX(cut - m.outDur), gY(0)); x.stroke();
  curve('#c6f432', cut - m.outDur, cut, function (t) { return m.outDist * Math.pow(clamp((t - cut + m.outDur) / m.outDur, 0, 1), m.outCurve); });
  curve('#8f72ff', cut, cut + m.inDur, function (t) { return -m.inDist * Math.pow(1 - clamp((t - cut) / m.inDur, 0, 1), m.inCurve); });
  x.strokeStyle = 'rgba(143,114,255,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(gX(cut + m.inDur), gY(0)); x.lineTo(gX(GR.view.t1), gY(0)); x.stroke();
  var H = [
    { k: 'm1', t: cut - m.outDur, v: 0, col: '#c6f432', sq: true }, { k: 'm2', t: cut, v: m.outDist, col: '#c6f432', sq: true },
    { k: 'm5', t: cut - m.outDur / 2, v: m.outDist * Math.pow(0.5, m.outCurve), col: '#c6f432' },
    { k: 'm3', t: cut, v: -m.inDist, col: '#8f72ff', sq: true }, { k: 'm4', t: cut + m.inDur, v: 0, col: '#8f72ff', sq: true },
    { k: 'm6', t: cut + m.inDur / 2, v: -m.inDist * Math.pow(0.5, m.inCurve), col: '#8f72ff' }
  ];
  H.forEach(function (h) { var px = gX(h.t), py = gY(h.v); gHandle(x, px, py, h.col, h.sq, !!h.sq); GR.hits.push({ k: h.k, x: px, y: py }); });
  // the playhead's position on the curves
  gPlayhead(x, S.t);
}
// --------------------------------------------------------------- mouse
function gPos(e) { var b = UI.gc.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
function gHitAt(p) { var best = null, bd = 9; GR.hits.forEach(function (h) { var d = Math.hypot(h.x - p[0], h.y - p[1]); if (d < bd) { bd = d; best = h; } }); return best; }
function gDown(e) {
  if (e.button !== 0) return; UI.root.focus({ preventScroll: true });
  var p = gPos(e), g = gctx(), h = gHitAt(p), d = null;
  if (g.kind === 'none') return;
  if (p[1] < GR.MT && !h) { if (S.playing) pause(); d = { k: 'scrub', g: g }; seek(gT(p[0]) + (g.kind === 'keys' ? g.c.start : 0)); }
  else if (h && h.k === 'key') {
    if (e.shiftKey) { var i = S.selKeys.indexOf(h.q); if (i >= 0) S.selKeys.splice(i, 1); else S.selKeys.push(h.q); }
    else if (S.selKeys.indexOf(h.q) < 0) S.selKeys = [h.q];
    d = { k: 'keys', g: g, p0: p, o: S.selKeys.map(function (q) { return { q: q, t: q.t, v: q.v }; }) };
    seek(g.c.start + h.q.t);
  }
  else if (h) d = { k: h.k, g: g, h: h, p0: p };
  else if (g.kind === 'keys') { d = { k: 'marquee', g: g, x0: p[0], y0: p[1], x1: p[0], y1: p[1], base: e.shiftKey ? S.selKeys.slice() : [] }; if (!e.shiftKey) S.selKeys = []; }
  if (d) { d.alt = e.altKey; GR.drag = d; UI.gc.setPointerCapture(e.pointerId); UI.drawGraph(); }
}
function gMove(e) {
  var p = gPos(e), d = GR.drag;
  if (!d) { var h = gHitAt(p); UI.gc.style.cursor = h ? (h.k === 'm1' || h.k === 'm4' ? 'ew-resize' : h.k === 'm2' || h.k === 'm3' || h.k === 'm5' || h.k === 'm6' ? 'ns-resize' : 'grab') : p[1] < GR.MT ? 'text' : 'default'; return; }
  var g = d.g, t = gT(p[0]), v = gV(p[1]);
  d.moved = true;
  if (d.k === 'scrub') seek(t + (g.kind === 'keys' ? g.c.start : 0));
  else if (d.k === 'marquee') {
    d.x1 = p[0]; d.y1 = p[1]; var x0 = Math.min(d.x0, d.x1), x1 = Math.max(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1);
    S.selKeys = d.base.slice(); GR.hits.forEach(function (h) { if (h.k === 'key' && h.x >= x0 && h.x <= x1 && h.y >= y0 && h.y <= y1 && S.selKeys.indexOf(h.q) < 0) S.selKeys.push(h.q); });
  }
  else if (d.k === 'keys') {
    var dt = t - gT(d.p0[0]), dv = v - gV(d.p0[1]), D = PROPS[g.k];
    if (e.shiftKey) { if (Math.abs(p[0] - d.p0[0]) > Math.abs(p[1] - d.p0[1])) dv = 0; else dt = 0; }
    if (S.graphMode === 'speed') dv = 0;
    d.o.forEach(function (o) { o.q.t = clamp(snapT(o.t + dt), 0, g.c.dur); o.q.v = clamp(Math.round((o.v + dv) / D.s) * D.s, D.a, D.b); });
    keysOf(g.c, g.k).sort(function (a, b) { return a.t - b.t; });
  }
  else if (d.k === 'h') {
    var q = d.h.q, nb = d.h.nb, side = d.h.side, dtn = Math.abs(nb.t - q.t) || 1e-3, f, s;
    if (side === 'o') { f = clamp((t - q.t) / dtn, 0.01, 1); s = S.graphMode === 'speed' ? v : (v - q.v) / (f * dtn); q.oi = 'bezier'; q.o = { f: f, s: s }; }
    else { f = clamp((q.t - t) / dtn, 0.01, 1); s = S.graphMode === 'speed' ? v : (q.v - v) / (f * dtn); q.ii = 'bezier'; q.i = { f: f, s: s }; }
    if (!d.alt && d.smooth == null) d.smooth = q.ii === 'bezier' && q.oi === 'bezier' && q.i && q.o && Math.abs(q.i.s - q.o.s) < 1e-6;
    if (!d.alt && d.smooth) { var other = side === 'o' ? 'i' : 'o'; if (q[other]) q[other].s = s; }
  }
  else if (d.k === 'e1' || d.k === 'e2') {
    var r = g.r, w = transWin(r), px = clamp((t - w[0]) / (w[2] - w[0]), 0, 1), py = clamp(v, -1, 2);
    if (d.k === 'e1') { r.ease[0] = Math.round(px * 1000) / 1000; r.ease[1] = Math.round(py * 1000) / 1000; } else { r.ease[2] = Math.round(px * 1000) / 1000; r.ease[3] = Math.round(py * 1000) / 1000; }
  }
  else if (d.k.charAt(0) === 'm') {
    var m = g.r.m, cut = cEnd(clip(g.r.a)), a = clip(g.r.a), b = clip(g.r.b);
    if (d.k === 'm1') m.outDur = Math.round(clamp(cut - t, 0.05, Math.min(4, a.dur)) * 100) / 100;
    if (d.k === 'm4') m.inDur = Math.round(clamp(t - cut, 0.05, Math.min(4, b.dur)) * 100) / 100;
    if (d.k === 'm2') m.outDist = Math.round(clamp(v, 0, 100) * 10) / 10;
    if (d.k === 'm3') m.inDist = Math.round(clamp(-v, 0, 100) * 10) / 10;
    if (d.k === 'm5' && m.outDist > 0) m.outCurve = Math.round(clamp(Math.log(clamp(v, 1e-4, m.outDist) / m.outDist) / Math.log(0.5), 1, 10) * 10) / 10;
    if (d.k === 'm6' && m.inDist > 0) m.inCurve = Math.round(clamp(Math.log(clamp(-v, 1e-4, m.inDist) / m.inDist) / Math.log(0.5), 1, 10) * 10) / 10;
  }
  UI.drawGraph(); dirty('view'); dirty('inspv'); if (d.k === 'keys') dirty('tl');
}
function gUp(e) {
  var d = GR.drag; GR.drag = null; if (!d) return;
  try { UI.gc.releasePointerCapture(e.pointerId); } catch (er) {}
  if (d.moved) {
    if (d.k === 'keys') { dedupeKeys(d.g.c, d.g.k); commit('Move keyframes'); }
    else if (d.k === 'h') commit('Keyframe handle');
    else if (d.k === 'e1' || d.k === 'e2') commit('Transition curve');
    else if (d.k.charAt(0) === 'm' && d.k !== 'marquee') commit('Momentum curve');
  }
  UI.drawGraph();
}
function gDbl(e) {
  var p = gPos(e), g = gctx(); if (g.kind !== 'keys' || !g.k || p[1] < GR.MT) return;
  var t = clamp(snapT(gT(p[0])), 0, g.c.dur), q = addKey(g.c, g.k, t);
  if (S.graphMode === 'value') { var D = PROPS[g.k], v = gV(p[1]), cur = pv(g.c, g.k, t); if (Math.abs(gY(cur) - p[1]) > 14) q.v = clamp(Math.round(v / D.s) * D.s, D.a, D.b); }
  S.selKeys = [q]; commit('Add keyframe');
}
function gWheel(e) {
  e.preventDefault(); var v = GR.view; if (!v) return;
  var p = gPos(e), t = gT(p[0]);
  if (e.shiftKey) { var sh = (v.t1 - v.t0) * e.deltaY / 800; v.t0 += sh; v.t1 += sh; }
  else { var f = Math.pow(1.0018, e.deltaY); v.t0 = t - (t - v.t0) * f; v.t1 = t + (v.t1 - t) * f; }
  UI.drawGraph();
}
function graphMount(wrap) {
  UI.gside = el('div', { class: 'anv-ed__gside' }); var box = el('div', { class: 'anv-ed__gcv' });
  UI.gc = el('canvas', { 'aria-label': 'Graph editor' }); box.appendChild(UI.gc); wrap.appendChild(UI.gside); wrap.appendChild(box);
  function size() {
    var r = box.getBoundingClientRect(); if (r.width < 10) return; GR.dpr = Math.min(2, window.devicePixelRatio || 1);
    GR.W = Math.floor(r.width); GR.H = Math.floor(r.height); UI.gc.width = GR.W * GR.dpr; UI.gc.height = GR.H * GR.dpr;
    UI.gc.style.width = GR.W + 'px'; UI.gc.style.height = GR.H + 'px'; UI.drawGraph();
  }
  new ResizeObserver(size).observe(box);
  UI.gc.addEventListener('pointerdown', gDown); UI.gc.addEventListener('pointermove', gMove);
  UI.gc.addEventListener('pointerup', gUp); UI.gc.addEventListener('pointercancel', gUp);
  UI.gc.addEventListener('dblclick', gDbl); UI.gc.addEventListener('wheel', gWheel, { passive: false });
}

// ===================================================================== 07 export: MP4 (H.264 + AAC/Opus), PNG frame, WAV sound
var MUXER_URL = 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.min.js';
function loadScript(url, global) {
  if (window[global]) return Promise.resolve();
  return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = url; s.onload = function () { window[global] ? ok() : fail(new Error('load')); }; s.onerror = function () { fail(new Error('The video writer could not be loaded. Check the internet connection.')); }; document.head.appendChild(s); });
}
var chan = window.MessageChannel ? new MessageChannel() : null, waiting = [];
if (chan) chan.port1.onmessage = function () { var f = waiting.shift(); if (f) f(); };
function yieldNow() { return new Promise(function (r) { if (chan) { waiting.push(r); chan.port2.postMessage(0); } else setTimeout(r, 0); }); }
async function pickCodec(w, h, f, bitrate) {
  var list = ['avc1.640033', 'avc1.64002A', 'avc1.4D0033', 'avc1.4D002A', 'avc1.640028', 'avc1.42E01F'];
  for (var i = 0; i < list.length; i++) { try { var s = await VideoEncoder.isConfigSupported({ codec: list[i], width: w, height: h, bitrate: bitrate, framerate: f }); if (s.supported) return list[i]; } catch (e) {} }
  return null;
}
async function pickAudio() {
  if (!window.AudioEncoder) return null;
  var opts = [{ codec: 'mp4a.40.2', mux: 'aac' }, { codec: 'opus', mux: 'opus' }];
  for (var i = 0; i < opts.length; i++) { try { var s = await AudioEncoder.isConfigSupported({ codec: opts[i].codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }); if (s.supported) return opts[i]; } catch (e) {} }
  return null;
}
function saveBlob(blob, name) {
  if (UI.onSave) { UI.onSave(blob, name); return; }   // tests read the file instead
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 20000);
}
function fileName(ext) { return (P.name || 'video').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 80) + '.' + ext; }
function seekEl(v, t) {   // resolves once the element really shows time t (a stale "seeked" from an earlier seek does not count)
  return new Promise(function (ok) {
    var done = false;
    function there() { return !v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - t) < 0.002; }
    function fin(force) { if (done || (!force && !there())) return; done = true; v.removeEventListener('seeked', chk); v.removeEventListener('loadeddata', chk); v.removeEventListener('canplay', chk); ok(); }
    function chk() { fin(false); }
    if (there()) return ok();
    v.addEventListener('seeked', chk); v.addEventListener('loadeddata', chk); v.addEventListener('canplay', chk);
    if (!v.paused) v.pause();
    if (Math.abs(v.currentTime - t) >= 0.002 || v.readyState < 2) v.currentTime = t;
    setTimeout(function () { fin(true); }, 5000);
  });
}
async function prepFrame(T) {   // every video the frame needs, seeked to exactly the right picture
  var jobs = [];
  P.clips.forEach(function (c) {
    if (c.type !== 'video') return;
    var tr = track(c.track); if (!tr || tr.hidden) return;
    var w = clipWin(c); if (T < w[0] || T >= w[1]) return;
    var e = mediaEl(c), m = media(c.media); if (!e || !m) return;
    jobs.push(seekEl(e.el, clamp(c.in + (T - c.start) * c.speed, 0, Math.max(0, m.dur - 0.001))));
  });
  await Promise.all(jobs);
}
async function decoded(mid) {
  var R = RT.media[mid]; if (!R || !R.blob) return null;
  if (R.abuf) return R.abuf;
  try {
    var buf = await R.blob.arrayBuffer(), off = new OfflineAudioContext(2, 1, 48000);
    R.abuf = await off.decodeAudioData(buf); return R.abuf;
  } catch (e) { return null; }
}
async function mixAudio(t0, t1, sr) {
  var cs = P.clips.filter(function (c) { return hasAudio(c) && audible(c); }); if (!cs.length) return null;
  var len = Math.max(1, Math.ceil((t1 - t0) * sr)), ctx = new OfflineAudioContext(2, len, sr), any = false;
  for (var n = 0; n < cs.length; n++) {
    var c = cs[n], buf = await decoded(c.media); if (!buf) continue;
    var w = clipWin(c), s = Math.max(w[0], t0), e = Math.min(w[1], t1); if (e - s < 0.01) continue;
    var off = c.in + (s - c.start) * c.speed; if (off >= buf.duration) continue;
    var src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = c.speed;
    var g = ctx.createGain(), pan = ctx.createStereoPanner();
    var N = Math.max(2, Math.ceil((e - s) * 100) + 1), gv = new Float32Array(N), pvv = new Float32Array(N);
    for (var i = 0; i < N; i++) { var T = s + (e - s) * i / (N - 1); gv[i] = clipGain(c, Math.min(T, e - 1e-4)); pvv[i] = clamp(pv(c, 'pan', clamp(T - c.start, 0, c.dur)) / 100, -1, 1); }
    g.gain.setValueCurveAtTime(gv, s - t0, e - s); pan.pan.setValueCurveAtTime(pvv, s - t0, e - s);
    src.connect(g); g.connect(pan); pan.connect(ctx.destination);
    src.start(s - t0, Math.max(0, off), (e - s) * c.speed); any = true;
  }
  if (!any) return null;
  return ctx.startRendering();
}
function even(v) { return Math.max(2, Math.round(v / 2) * 2); }
async function renderMp4(o, prog, stop) {
  if (!window.VideoEncoder || !window.VideoFrame) throw new Error('This browser cannot write video files. Please use a recent Chrome, Edge, Safari or Firefox.');
  var w = even(P.w * o.scale), h = even(P.h * o.scale), f = o.fps, n = Math.max(1, Math.round((o.t1 - o.t0) * f));
  var codec = await pickCodec(w, h, f, o.bitrate); if (!codec) throw new Error('This browser cannot encode H.264 at ' + w + '×' + h + '. Try a smaller size.');
  await loadScript(MUXER_URL, 'Mp4Muxer');
  prog(0.01, 'Mixing the sound…');
  var audio = o.audio ? await mixAudio(o.t0, o.t1, 48000) : null, ac = audio ? await pickAudio() : null;
  if (audio && !ac) toast('This browser cannot encode sound, so the video will be silent. Use Export sound (WAV) for the audio.', 5000);
  var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: f },
    audio: ac ? { codec: ac.mux, numberOfChannels: 2, sampleRate: 48000 } : undefined, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  var err = null;
  var venc = new VideoEncoder({ output: function (ch, meta) { muxer.addVideoChunk(ch, meta); }, error: function (e) { err = e; } });
  venc.configure({ codec: codec, width: w, height: h, bitrate: o.bitrate, framerate: f, latencyMode: 'quality' });
  var aenc = null, aPos = 0;
  if (ac) {
    aenc = new AudioEncoder({ output: function (ch, meta) { muxer.addAudioChunk(ch, meta); }, error: function (e) { err = e; } });
    aenc.configure({ codec: ac.codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 });
  }
  function feedAudio(until) {   // sound is written alongside the pictures, a little ahead of them
    if (!aenc) return; var L = audio.getChannelData(0), R = audio.getChannelData(1), N = 1024, end = Math.min(audio.length, Math.ceil(until * 48000));
    while (aPos < end) {
      var m = Math.min(N, audio.length - aPos), data = new Float32Array(m * 2); data.set(L.subarray(aPos, aPos + m), 0); data.set(R.subarray(aPos, aPos + m), m);
      var ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(aPos / 48000 * 1e6), data: data });
      aenc.encode(ad); ad.close(); aPos += m;
    }
  }
  var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var x = cv.getContext('2d', { alpha: false });
  for (var i = 0; i < n; i++) {
    if (stop.on) throw new Error('cancel'); if (err) throw err;
    var T = o.t0 + i / f;
    await prepFrame(T); renderAt(x, T);
    var vf = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / f), duration: Math.round(1e6 / f) });
    venc.encode(vf, { keyFrame: i % Math.round(f * 2) === 0 }); vf.close();
    feedAudio((i + 1) / f + 0.5);
    while (venc.encodeQueueSize > 6) await yieldNow();
    if (i % 2 === 0) { prog(0.05 + 0.93 * i / n, 'Frame ' + (i + 1) + ' of ' + n); await yieldNow(); }
  }
  feedAudio(1e9);
  await venc.flush(); if (aenc) await aenc.flush(); if (err) throw err;
  muxer.finalize();
  return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}
function wavOf(ab) {
  var n = ab.length, ch = ab.numberOfChannels, sr = ab.sampleRate, b = new ArrayBuffer(44 + n * ch * 2), v = new DataView(b);
  function s(o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }
  s(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * ch * 2, true);
  var data = []; for (var c = 0; c < ch; c++) data.push(ab.getChannelData(c));
  for (var i = 0, o = 44; i < n; i++) for (var c2 = 0; c2 < ch; c2++, o += 2) { var x = clamp(data[c2][i], -1, 1); v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
  return new Blob([b], { type: 'audio/wav' });
}
async function savePng() {
  var cv = document.createElement('canvas'); cv.width = P.w; cv.height = P.h;
  await prepFrame(S.t); renderAt(cv.getContext('2d'), S.t);
  return new Promise(function (ok) { cv.toBlob(function (b) { saveBlob(b, fileName('png').replace(/\.png$/, ' ' + tc(S.t).replace(/:/g, '-') + '.png')); ok(b); }, 'image/png'); });
}
function exportDialog() {
  if (!P.clips.length) { toast('Add something to the timeline first'); return; }
  if (S.playing) pause();
  var stop = { on: false };
  dialog('Export', function (b) {
    b.appendChild(el('p', { class: 'anv-ed__note', text: 'The video is made right here in your browser: nothing is uploaded. Keep this tab open until it finishes.' }));
    var fs = el('div', { class: 'anv-ed__sec', style: { padding: '8px 0 0' } }); b.appendChild(fs);
    var scales = [[1, 'Full · ' + P.w + '×' + P.h], [0.75, '75% · ' + even(P.w * 0.75) + '×' + even(P.h * 0.75)], [0.5, 'Half · ' + even(P.w / 2) + '×' + even(P.h / 2)]];
    if (P.w * 2 <= 3840 && P.h * 2 <= 3840) scales.push([2, 'Double · ' + P.w * 2 + '×' + P.h * 2]);
    var o = { scale: 1, fps: P.fps, q: 'high', range: S.inPt != null || S.outPt != null ? 'io' : 'all', audio: P.clips.some(hasAudio) };
    selRow(fs, 'Size', scales.map(function (q) { return [String(q[0]), q[1]]; }), function () { return String(o.scale); }, function (v) { o.scale = +v; });
    selRow(fs, 'Frame rate', [24, 25, 30, 50, 60].map(function (v) { return [String(v), v + ' fps' + (v === P.fps ? ' (project)' : '')]; }), function () { return String(o.fps); }, function (v) { o.fps = +v; });
    selRow(fs, 'Quality', [['high', 'High (bigger file)'], ['std', 'Standard'], ['small', 'Small file']], function () { return o.q; }, function (v) { o.q = v; });
    selRow(fs, 'Part', [['all', 'The whole video · ' + fmtDur(projEnd())]].concat(S.inPt != null || S.outPt != null ? [['io', 'Between In and Out · ' + fmtDur((S.outPt != null ? S.outPt : projEnd()) - (S.inPt || 0))]] : []), function () { return o.range; }, function (v) { o.range = v; });
    checkRow(fs, 'Include sound', function () { return o.audio; }, function (v) { o.audio = v; });
    fs.querySelectorAll('select,input').forEach(function (x) { x.addEventListener('change', function (e) { e.stopPropagation(); }); });
    var bar = el('i'), st = el('p', { class: 'anv-ed__note', 'data-ed-status': '', text: 'Ready.' });
    b.appendChild(el('div', { class: 'anv-ed__prog' }, [bar])); b.appendChild(st);
    var go = btn('Export MP4', { ic: 'dl', cls: 'is--go' }, run), png = btn('This frame (PNG)', {}, function () { savePng().then(function () { st.textContent = 'Saved the frame at ' + tc(S.t) + '.'; }); });
    var wav = btn('Sound only (WAV)', {}, function () {
      var r = range(); st.textContent = 'Mixing the sound…';
      mixAudio(r[0], r[1], 48000).then(function (ab) { if (!ab) { st.textContent = 'There is no sound on the timeline.'; return; } saveBlob(wavOf(ab), fileName('wav')); st.textContent = 'Saved ' + fileName('wav') + '.'; });
    });
    var cancel = btn('Close', {}, function () { if (UI.busy) { stop.on = true; st.textContent = 'Stopping…'; } else closeDialog(); });
    b.appendChild(el('div', { class: 'anv-ed__chips', style: { gap: '8px', marginTop: '8px' } }, [go, png, wav, cancel]));
    function range() { return o.range === 'io' ? [S.inPt || 0, S.outPt != null ? S.outPt : projEnd()] : [0, projEnd()]; }
    function run() {
      var r = range(), px = P.w * P.h * o.scale * o.scale, bpp = { high: 0.16, std: 0.09, small: 0.05 }[o.q];
      var opts = { scale: o.scale, fps: o.fps, t0: r[0], t1: r[1], audio: o.audio, bitrate: Math.round(clamp(px * o.fps * bpp, 1e6, 80e6)) };
      var wasT = S.t, t0 = performance.now(); UI.busy = true; stop.on = false; go.disabled = png.disabled = wav.disabled = true; cancel.querySelector('span').textContent = 'Stop';
      renderMp4(opts, function (p, msg) { bar.style.width = (p * 100).toFixed(1) + '%'; st.textContent = msg; }, stop).then(function (blob) {
        bar.style.width = '100%'; saveBlob(blob, fileName('mp4'));
        st.textContent = 'Saved ' + fileName('mp4') + ' (' + (blob.size / 1048576).toFixed(1) + ' MB, ' + ((performance.now() - t0) / 1000).toFixed(0) + ' s to make).';
      }, function (e) {
        st.textContent = e && e.message === 'cancel' ? 'Stopped.' : 'The export failed: ' + (e && e.message || e);
        if (!(e && e.message === 'cancel')) console.error(e);
      }).then(function () { UI.busy = false; go.disabled = png.disabled = wav.disabled = false; cancel.querySelector('span').textContent = 'Close'; seek(wasT); });
    }
  });
}

// ===================================================================== 08 main: keyboard, opening projects, start-up
function editPoints() {
  var p = [0]; P.clips.forEach(function (c) { p.push(c.start, cEnd(c)); });
  return p.sort(function (a, b) { return a - b; }).filter(function (v, i, a) { return !i || v - a[i - 1] > 1e-6; });
}
function onKey(e) {
  var tg = e.target, typing = tg && (tg.tagName === 'INPUT' && !/^(checkbox|radio|range|color|button)$/.test(tg.type) || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable);
  var k = e.key, ctrl = e.ctrlKey || e.metaKey, lk = k.length === 1 ? k.toLowerCase() : k;
  if (k === 'Escape') { if (UI.menu) hideMenu(); else if (UI.dlg && !UI.busy) closeDialog(); else if (!typing) setSel([]); return; }
  if (typing || UI.dlg) return;
  var done = true, f = 1 / fps();
  if (ctrl && lk === 'z') { if (e.shiftKey) redo(); else undo(); }
  else if (ctrl && lk === 'y') redo();
  else if (ctrl && lk === 'c') opCopy(false);
  else if (ctrl && lk === 'x') opCopy(true);
  else if (ctrl && lk === 'v') opPaste();
  else if (ctrl && lk === 'd') opDuplicate();
  else if (ctrl && lk === 'a') opSelectAll();
  else if (ctrl && lk === 'k') opSplit(e.shiftKey);
  else if (ctrl && lk === 'e') exportDialog();
  else if (ctrl && lk === 's') { autosave(); toast('Saved in this browser'); }
  else if (k === 'F9') gEase(e.shiftKey ? 'in' : ctrl ? 'out' : 'both');
  else if (ctrl) done = false;
  else if (k === ' ' || lk === 'k') { if (S.playing) pause(); else if (k === ' ') play(1); }
  else if (lk === 'l') { if (S.playing && S.rate > 0) S.rate = Math.min(8, S.rate * 2); else { if (S.playing) pause(); play(1); } }
  else if (lk === 'j') { if (S.playing && S.rate < 0) S.rate = Math.max(-8, S.rate * 2); else { if (S.playing) pause(); play(-1); } }
  else if (k === 'ArrowLeft') { if (S.playing) pause(); seek(S.t - (e.shiftKey ? 1 : f)); }
  else if (k === 'ArrowRight') { if (S.playing) pause(); seek(S.t + (e.shiftKey ? 1 : f)); }
  else if (k === 'ArrowUp') { var pu = editPoints().filter(function (t) { return t < S.t - 1e-4; }); seek(pu.length ? pu[pu.length - 1] : 0); }
  else if (k === 'ArrowDown') { var pd = editPoints().filter(function (t) { return t > S.t + 1e-4; }); if (pd.length) seek(pd[0]); }
  else if (k === 'Home') seek(0);
  else if (k === 'End') seek(projEnd());
  else if (lk === 'i') { S.inPt = snapT(S.t); if (S.outPt != null && S.outPt <= S.inPt) S.outPt = null; dirty('tl'); toast('In point ' + tc(S.inPt)); }
  else if (lk === 'o') { S.outPt = snapT(S.t); if (S.inPt != null && S.inPt >= S.outPt) S.inPt = null; dirty('tl'); toast('Out point ' + tc(S.outPt)); }
  else if (e.altKey && lk === 'x') { S.inPt = S.outPt = null; dirty('tl'); }
  else if (lk === 'm') opMarker();
  else if (lk === 'v') { S.tool = 'select'; dirty('top'); }
  else if (lk === 'c') { S.tool = 'blade'; dirty('top'); }
  else if (lk === 's') opSplit(e.shiftKey);
  else if (lk === 'n') { S.snap = !S.snap; dirty('top'); toast('Snapping ' + (S.snap ? 'on' : 'off')); }
  else if (lk === 'g') UI.setView(S.view === 'graph' ? 'timeline' : 'graph');
  else if (k === 'Delete' || k === 'Backspace') { if (!(S.view === 'graph' && gDeleteKeys())) opDelete(e.shiftKey); }
  else if (k === ',' || k === '.') { if (!opNudge(k === ',' ? -1 : 1)) done = false; }
  else if (k === '+' || k === '=') tlZoom(1.4);
  else if (k === '-' || k === '_') tlZoom(1 / 1.4);
  else if (k === '\\') { if (S.view === 'graph') UI.graphFit(); else tlFit(); }
  else if (k === '?') keysDialog();
  else done = false;
  if (done) { e.preventDefault(); e.stopPropagation(); }
}
function migrate(p) {   // older or partial projects get every field the editor expects
  p.tracks = p.tracks && p.tracks.length ? p.tracks : newProject().tracks;
  if (!p.tracks.some(function (t) { return t.kind === 'video'; })) p.tracks.unshift({ id: uid('t'), kind: 'video', name: 'V1' });
  if (!p.tracks.some(function (t) { return t.kind === 'audio'; })) p.tracks.push({ id: uid('t'), kind: 'audio', name: 'A1' });
  p.clips = p.clips || []; p.trans = p.trans || []; p.markers = p.markers || []; p.media = p.media || [];
  p.fps = p.fps || 30; p.w = p.w || 1920; p.h = p.h || 1080;
  p.clips.forEach(function (c) { c.p = c.p || {}; c.kf = c.kf || {}; c.speed = c.speed || 1; c.in = c.in || 0; c.fadeIn = c.fadeIn || 0; c.fadeOut = c.fadeOut || 0; });
  return p;
}
function openProject(p) {
  if (S.playing) pause();
  Object.keys(RT.els).forEach(function (id) { try { RT.els[id].el.pause(); } catch (e) {} }); RT.els = {};
  P = migrate(p);
  S.sel = []; S.selTr = null; S.selKeys = []; S.t = 0; S.inPt = S.outPt = null; S.scrollX = 0; S.scrollY = 0; S.graphProp = null;
  resetHistory(); sizeViewer();
  try { localStorage.setItem('anvStudioLast', P.id); } catch (e) {}
  return loadProjectMedia().then(function () { tlFit(); seek(0); dirty('all'); });
}
function loadFonts() {
  if (window.anvFonts) return Promise.resolve();
  return new Promise(function (ok) { var s = document.createElement('script'); s.src = '/js/anvora-fonts.js'; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
}
function init(root) {
  if (!root || root.hasAttribute('data-ed-init')) return;
  root.setAttribute('data-ed-init', '');
  if (UI.root && UI.root.isConnected && UI.root !== root) { root.textContent = 'The editor is already open on this page.'; return; }
  S.active = true;
  if (!P) P = migrate(newProject());   // drawn until the saved project is read back
  buildShell(root);
  root.addEventListener('keydown', onKey);
  window.addEventListener('pagehide', function () { if (P) autosave(); });
  document.addEventListener('fullscreenchange', function () { setTimeout(sizeViewer, 50); });
  loadFonts().then(function () {
    var last = null; try { last = localStorage.getItem('anvStudioLast'); } catch (e) {}
    return (last ? getProject(last).catch(function () { return null; }) : Promise.resolve(null));
  }).then(function (p) { return openProject(p || newProject()); }).catch(function (e) { console.error(e); openProject(newProject()); }).then(function () {
    if (UI.showLeft) UI.showLeft('media');
    root.dispatchEvent(new CustomEvent('anv-ed-ready'));
  });
}
window.anvEd = {
  init: function () { document.querySelectorAll('[data-ed]:not([data-ed-init])').forEach(init); },
  // for automated tests
  test: { P: function () { return P; }, S: S, RT: RT, UI: UI, HIST: HIST, importSamples: importSamples, placeMedia: placeMedia, placeTrans: placeTrans, placeText: placeText, placeGen: placeGen,
    addKey: addKey, setEase: setEase, setProp: setProp, commit: commit, seek: seek, play: play, pause: pause, opSplit: opSplit, opDelete: opDelete, undo: undo, redo: redo,
    renderAt: renderAt, prepFrame: prepFrame, renderMp4: renderMp4, mixAudio: mixAudio, setSel: setSel, evalKeys: evalKeys, pv: pv, applyFx: UI.applyFx, textPreset: UI.textPreset, openProject: openProject, newProject: newProject, TL: TL, GR: GR, tx2x: tx2x, rowOf: rowOf, tlFit: tlFit, gX: gX, gY: gY, p2s: p2s }
};
anvEd.init();

})();
