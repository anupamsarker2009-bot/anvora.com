/* Anvora live reel edit: the raw clip plays in the page and GSAP edits it in real time.
   A master GSAP timeline is driven by the video's own clock: titles, cards, canvas backgrounds,
   punch-ins, the grade, a cutout layer for words behind the head and Web Audio sound hits.
   A Customise panel changes the edit live: colour, grade, captions, motion, timing, sound and shots. */
(function () {
  var BASE = '/videos/reel-edit/';
  var ID = 'rl8';
  var BADGE = 'Edited live with GSAP';
  var DUR = 37.4;
  var SW = 1080, SH = 1920;
  var SRC = (window.VE_SRC_OVERRIDE || {})['rl8'] || 'rl8/trim.mp4', STREAM = false;
  var ACCENT = { red: '#e3121b', ism: '#1d3cc0', doc: '#ff5a36', min: '#f5b82e', kal: '#e3141b', gls: '#8b6cf0', prc: '#8b6cf0' }[ID] || '#e3121b';
  var VEBG;
  function VEC(el) { var c = el.getContext('2d'); c.scale(el.width / SW, el.height / SH); return c; }
  var RL8_DUR = 37.4;
var RL8_SFX = [{"src": "whoosh-short.mp3", "at": 0.44, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 2.25, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 4.06, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 4.28, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "whoosh-cinematic.mp3", "at": 6.37, "vol": 0.16, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 6.9, "vol": 0.12, "dur": 1.2, "fade": 0.6}, {"src": "pop.mp3", "at": 7.72, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 8.3, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 11.38, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 12.22, "vol": 0.07, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 12.87, "vol": 0.07, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 13.58, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 14.3, "vol": 0.12, "dur": 0.8, "fade": 0.3}, {"src": "whoosh-short.mp3", "at": 16.14, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 17.37, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 17.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 19.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 19.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 21.65, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 24.68, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 25.03, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 25.52, "vol": 0.07, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 26.12, "vol": 0.07, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 27.03, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 27.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 29.47, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 31.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 31.9, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 33.8, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 34.02, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 35.32, "vol": 0.1, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 36.32, "vol": 0.1, "dur": null, "fade": 0}];
var RL8_CAPS = [[0.0, 1.88, "More than 90% of my students", 0], [1.88, 2.5, "admire one editing style,", 0], [2.5, 4.4, "admire one editing style,", 1], [4.4, 6.5, "so which one is it?", 1], [6.5, 8.3, "It's the minimal and luxurious", 1], [8.3, 8.36, "It's the minimal and luxurious", 0], [8.36, 11.4, "Iman Gadzhi long-form editing style.", 0], [11.4, 13.16, "But the secrets behind this style", 0], [13.16, 15.24, "is what actually amazes me.", 0], [15.24, 17.26, "You see, one of its core pillars", 0], [17.26, 17.45, "is these animations", 0], [17.45, 18.54, "is these animations", 1], [18.54, 20.58, "which scream luxury and minimalism.", 1], [20.58, 20.68, "which scream luxury and minimalism.", 0], [20.68, 21.9, "And the genius part of this", 0], [21.9, 22.78, "And the genius part of this", 1], [22.78, 24.86, "is actually the execution.", 1], [24.86, 25.09, "is actually the execution.", 0], [25.09, 27.1, "By utilizing editing programs,", 0], [27.1, 28.84, "editors combine creative ideas", 0], [28.84, 30.52, "and advanced visuals", 0], [30.52, 32.11, "to create magic.", 0], [32.11, 32.92, "And that is how", 1], [32.92, 34.04, "viral short-form edits", 1], [34.04, 35.95, "are created using Premiere Pro.", 1]];
var RL8_CAMS = [{"t": 0.0, "m": "full", "s0": 1.0, "s1": 1.0523, "E": [570, 690]}, {"t": 2.3, "d": 2.06, "g": "frame", "m": "card"}, {"t": 4.36, "m": "full", "s0": 1.0, "s1": 1.0, "E": [570, 690]}, {"t": 6.45, "m": "full", "s0": 1.0, "s1": 1.0, "E": [570, 690]}, {"t": 8.3, "m": "full", "s0": 1.12, "s1": 1.1526, "E": [570, 690]}, {"t": 11.02, "m": "full", "s0": 1.25, "s1": 1.2754, "E": [570, 690]}, {"t": 13.14, "m": "full", "s0": 1.0, "s1": 1.024, "E": [570, 690]}, {"t": 15.14, "m": "full", "s0": 1.2, "s1": 1.26, "E": [570, 690]}, {"t": 20.58, "m": "full", "s0": 1.25, "s1": 1.3028, "E": [570, 690]}, {"t": 21.7, "d": 3.28, "g": "frame", "m": "card"}, {"t": 24.98, "m": "full", "s0": 1.2, "s1": 1.2242, "E": [570, 690]}, {"t": 27.0, "m": "full", "s0": 1.0, "s1": 1.06, "E": [570, 690]}, {"t": 31.95, "d": 2.15, "g": "band", "m": "card"}, {"t": 34.1, "m": "full", "s0": 1.0, "s1": 1.0, "E": [570, 690]}];
var RL8_BEATS = [{"k": "title", "t": 0.05, "d": 2.2, "l": "90%", "fs": 300, "y": 110, "ls": "of my students", "times": [0.45, 0.85]}, {"k": "card", "t": 2.3, "d": 2.06, "words": [["admire", 2.4, "pr-dark", 300, ""], ["one editing style", 3.3, "pr-pt", 392, "font-weight:700"]], "keys": [190, 1425, 700, 2], "cur": [700, 1180, 3.85, 150]}, {"k": "ring", "t": 4.36, "d": 2.09, "l1": "So which one", "l2": "is it?", "t1": 4.45, "t2": 5.5}, {"k": "stage", "t": 6.45, "d": 1.85, "l": "Minimal", "r": "Luxurious", "n": "+", "tl": 6.5, "tr": 7.7, "sub": "The style 90% of students admire", "ts": 7.95}, {"k": "title", "t": 8.3, "d": 2.65, "l": "Iman Gadzhi", "fs": 132, "y": 150, "ls": "long-form editing style", "times": [0.06, 0.9]}, {"k": "chat", "t": 11.4, "d": 2.3, "x": 40, "y": 1020, "w": 530, "light": 1, "title": "The secrets", "icon": "search", "items": [["Animations", 12.2], ["Execution", 12.85]]}, {"k": "neon", "t": 13.6, "d": 1.5, "x": 812, "y": 330, "w": 220, "h": 310, "label": "AMAZING", "st": 14.35}, {"k": "title", "t": 16.15, "d": 1.25, "l": "Core pillars", "fs": 150, "y": 150, "ls": "of the style", "times": [0.05, 0.4]}, {"k": "plate", "t": 17.45, "d": 3.13, "items": [["Animations", 17.6], ["Luxury", 19.0], ["Minimalism", 19.9]], "words": [["The core pillar", 17.55, "pr-dark", 300, "font-size:62px"]]}, {"k": "card", "t": 21.7, "d": 3.28, "words": [["The genius part?", 21.9, "pr-dark", 330, ""], ["execution.", 24.12, "pr-pt", 1420, "font:700 120px/1 var(--pr-f);letter-spacing:-0.045em"]], "cur": [880, 1440, 24.3, 140]}, {"k": "chat", "t": 25.05, "d": 1.95, "x": 540, "y": 1030, "w": 500, "light": 1, "title": "Editing programs", "icon": "layers", "items": [["Premiere Pro", 25.5], ["After Effects", 26.1]]}, {"k": "strip", "t": 27.05, "d": 4.85, "x": 40, "y": 1000, "light": 1, "items": [["Creative ideas", 27.8, "bulb"], ["Advanced visuals", 29.45, "palette"], ["Magic", 31.2, "star"]]}, {"k": "card", "t": 31.95, "d": 2.15, "words": [["viral", 32.95, "pr-pt", 270, "font:700 170px/1 var(--pr-f);letter-spacing:-0.05em"], ["short-form edits", 33.35, "pr-dark", 1350, ""]], "keys": [190, 1460, 700, 2, 5], "cur": [880, 1240, 33.9, 130]}, {"k": "end", "t": 34.1, "d": 3.3, "title": "Created using", "tile": "Premiere Pro", "tt": 35.3, "cta": "Follow for more", "ct": 36.3}];

  // ===== 'Minimal & luxurious style' reel, glass & clay style, on a 1080x1920 stage =====
  // Components are built from the beat sheet (RL8_BEATS); the footage camera from RL8_CAMS; captions from RL8_CAPS.
  var PS = "'VE Inter',Inter,Arial,sans-serif";
  var PU = '#8b6cf0', INK = '#1d1c21';
  var PI = {
    person: '<circle cx="50" cy="36" r="15" fill="#fff"/><path d="M24 78c3-16 13-24 26-24s23 8 26 24z" fill="#fff"/>',
    star: '<path d="M50 18l9.5 19.5 21.5 3-15.5 15 3.7 21.4L50 66.8 30.8 76.9l3.7-21.4L19 40.5l21.5-3z" fill="#fff"/>',
    film: '<rect x="20" y="26" width="60" height="48" rx="7" fill="none" stroke="#fff" stroke-width="7"/><path d="M44 40v20l16-10z" fill="#fff"/>',
    palette: '<path d="M50 20a30 30 0 1 0 0 60c6 0 7-6 4-10s0-9 6-9h8c7 0 12-5 12-12 0-16-14-29-30-29z" fill="#fff"/><circle cx="36" cy="44" r="5" fill="#8b6cf0"/><circle cx="50" cy="34" r="5" fill="#8b6cf0"/><circle cx="64" cy="42" r="5" fill="#8b6cf0"/>',
    bolt: '<path d="M56 16L28 56h20l-6 28 30-42H52z" fill="#fff"/>',
    bulb: '<path d="M50 18a22 22 0 0 0-13 40v8h26v-8a22 22 0 0 0-13-40z" fill="#fff"/><rect x="39" y="72" width="22" height="7" rx="3" fill="#fff"/>',
    layers: '<path d="M50 20l32 16-32 16-32-16z" fill="#fff"/><path d="M18 52l32 16 32-16M18 66l32 16 32-16" stroke="#fff" stroke-width="6" fill="none" stroke-linejoin="round"/>',
    search: '<circle cx="44" cy="44" r="20" fill="none" stroke="#fff" stroke-width="7"/><path d="M60 60l16 16" stroke="#fff" stroke-width="8" stroke-linecap="round"/>',
    play: '<path d="M38 28v44l36-22z" fill="#fff"/>',
    check: '<path d="M26 52l16 16 32-34" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  function pIcon(n, sz) {
    return '<svg viewBox="0 0 100 100" width="' + sz + '" height="' + sz + '" style="overflow:visible;filter:drop-shadow(0 10px 14px rgba(70,30,180,.3))"><rect x="6" y="13" width="88" height="85" rx="22" fill="#5b35d6"/>'
      + '<rect x="6" y="4" width="88" height="86" rx="22" fill="url(#rl8-ig)"/>' + (PI[n] || PI.star) + '</svg>';
  }
  function pCursor(w) {
    return '<svg class="pr-cur" width="' + w + '" height="' + w + '" viewBox="0 0 120 120" style="overflow:visible">'
      + '<path d="M14 10 112 48Q118 51 112 54L66 66 54 112Q51 118 48 112L10 14Q8 8 14 10Z" transform="translate(5 8)" fill="#3d1aa8" opacity=".9"/>'
      + '<path d="M14 10 112 48Q118 51 112 54L66 66 54 112Q51 118 48 112L10 14Q8 8 14 10Z" fill="url(#rl8-cg)"/>'
      + '<path d="M16 15 104 49" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
  }
  var PDEFS = '<svg width="0" height="0" style="position:absolute"><defs>'
    + '<linearGradient id="rl8-ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a4ff"/><stop offset="1" stop-color="#8462f0"/></linearGradient>'
    + '<linearGradient id="rl8-cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a88cff"/><stop offset=".55" stop-color="#7448f5"/><stop offset="1" stop-color="#5a2fe0"/></linearGradient></defs></svg>';
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function icoP(n, sz) { return '<svg viewBox="0 0 100 100" width="' + sz + '" height="' + sz + '">' + (PI[n || 'check'] || PI.check).replace(/#fff/g, '#7b58ee') + '</svg>'; }
  function blurIn(tl, el, at, d, from) {
    if (!el) return;
    tl.fromTo(el, Object.assign({ autoAlpha: 0, filter: 'blur(16px)', scale: 1.05 }, from || {}), { autoAlpha: 1, filter: 'blur(0px)', scale: 1, x: 0, y: 0, duration: d || 0.34, ease: 'power3.out' }, Math.max(0, at));
  }
  function blurOut(tl, el, at, d) { if (el) tl.to(el, { autoAlpha: 0, filter: 'blur(14px)', duration: d || 0.22, ease: 'power2.in' }, at); }
  function keys(x0, y0, w, rows, seed) {
    var h = '', cols = ['#ddd4fc', '#c4b3fa', '#9d80f6'], r, x, k = seed || 3;
    for (r = 0; r < rows; r++) {
      x = x0 + (r % 2 ? 18 : 0);
      while (x < x0 + w - 40) { k = (k * 37 + 11) % 97; var ww = 40 + (k % 5) * 34; if (x + ww > x0 + w) ww = x0 + w - x; h += '<div class="pr-key" style="left:' + x + 'px;top:' + (y0 + r * 52) + 'px;width:' + ww + 'px;background:' + cols[k % 3] + '"></div>'; x += ww + 12; }
    }
    return h;
  }
  // a line of text centred across the frame
  function cline(cls, y, txt, extra, attrs) {
    return '<div class="' + cls + '"' + (attrs || '') + ' style="left:0;width:1080px;text-align:center;top:' + y + 'px;' + (extra || '') + '">' + esc(txt) + '</div>';
  }

  var PCSS = [
    '[data-reel="rl8"] .ve-player{--ve-red:#8b6cf0}',
    '[data-reel="rl8"] .ve-stage{--pr-f:' + PS + '}',
    '[data-reel="rl8"] .ve-stage.is--raw #ve-aroll{clip-path:none!important}',
    '[data-reel="rl8"] .ve-stage.is--raw .pr-ring{display:none!important}',
    '.pr-ring{position:absolute;box-sizing:border-box;border:0 solid #fbfbfd;z-index:2;pointer-events:none;visibility:hidden}',
    '.pr-full{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden}',
    '.pr-canvas{background:radial-gradient(120% 90% at 28% 18%,#f2f1f5 0%,#e7e6eb 55%,#dcdbe1 100%)}',
    '.pr-rays{position:absolute;inset:-400px;background:linear-gradient(118deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.6) 29%,rgba(255,255,255,0) 37%,rgba(255,255,255,0) 50%,rgba(255,255,255,.42) 56%,rgba(255,255,255,0) 63%)}',
    '.pr-shadow{position:absolute;border-radius:26px;box-shadow:0 46px 90px -14px rgba(40,30,80,.34),0 14px 30px rgba(40,30,80,.12)}',
    '.pr-floor{position:absolute;left:-60px;right:-60px;bottom:-30px;height:260px;background:repeating-linear-gradient(90deg,#e9e8ed 0 150px,#cfced6 150px 156px);transform:perspective(500px) rotateX(62deg);transform-origin:50% 100%;filter:blur(3px);opacity:.85;-webkit-mask-image:linear-gradient(0deg,#000 40%,transparent);mask-image:linear-gradient(0deg,#000 40%,transparent)}',
    // type
    '.pr-big{position:absolute;font:700 200px/1 ' + PS + ';letter-spacing:-0.05em;color:#fff;white-space:nowrap;text-shadow:0 6px 40px rgba(0,0,0,.35)}',
    '.pr-thin{position:absolute;font:300 50px/1.15 ' + PS + ';letter-spacing:-0.02em;color:#fff;white-space:nowrap;text-shadow:0 3px 18px rgba(0,0,0,.45)}',
    '.pr-dark{position:absolute;font:400 64px/1 ' + PS + ';letter-spacing:-0.03em;color:' + INK + ';white-space:nowrap}',
    '.pr-pt{position:absolute;font:400 64px/1.1 ' + PS + ';letter-spacing:-0.03em;color:' + PU + ';white-space:nowrap}',
    '.pr-pt b{font-weight:700}',
    '.pr-key{position:absolute;height:40px;border-radius:7px;box-shadow:inset 0 -3px 0 rgba(60,30,160,.12)}',
    '.pr-curw{position:absolute;left:0;top:0;will-change:transform}',
    '.pr-cur{display:block;filter:drop-shadow(0 18px 22px rgba(60,20,160,.35))}',
    // glass
    '.pr-glass{position:absolute;background:linear-gradient(135deg,rgba(255,255,255,.34),rgba(255,255,255,.12));-webkit-backdrop-filter:blur(18px) saturate(1.2);backdrop-filter:blur(18px) saturate(1.2);border:1.5px solid rgba(255,255,255,.55);border-radius:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 20px 50px -20px rgba(0,0,0,.35);color:#fff;font-family:' + PS + '}',
    '.pr-glass.is--light{background:linear-gradient(135deg,rgba(255,255,255,.75),rgba(255,255,255,.45));color:' + INK + ';border-color:rgba(255,255,255,.9);box-shadow:inset 0 1px 0 #fff,0 26px 50px -22px rgba(40,30,80,.4)}',
    '.pr-slot{position:absolute;display:flex;flex-direction:column;align-items:center;width:280px}',
    '.pr-il{font:400 34px/1.2 ' + PS + ';letter-spacing:-0.02em;color:#fff;text-align:center;margin-top:12px;white-space:nowrap;text-shadow:0 1px 6px rgba(0,0,0,.35)}',
    '.pr-ch{display:flex;align-items:center;gap:18px;padding:26px 28px 18px;font:400 48px/1.1 ' + PS + ';letter-spacing:-0.03em;white-space:nowrap}',
    '.pr-av{flex:none;width:72px;height:72px;border-radius:50%;background:linear-gradient(160deg,#efe9ff,#c4b2fb);display:grid;place-items:center}',
    '.pr-glass.is--light .pr-bub{background:rgba(139,108,240,.12);border-color:rgba(139,108,240,.25)}',
    '.pr-bub{margin:0 28px 14px;padding:16px 24px;border-radius:12px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.3);font:400 38px/1.2 ' + PS + ';letter-spacing:-0.02em;display:inline-block;white-space:nowrap}',
    // neon frame + streaks
    '.pr-neon{position:absolute;border:7px solid #a58bff;border-radius:8px;box-shadow:0 0 22px rgba(150,110,255,.75),inset 0 0 18px rgba(150,110,255,.45)}',
    '.pr-neon b{position:absolute;left:-7px;right:-7px;top:-7px;height:34px;background:#a58bff;border-radius:6px 6px 0 0;font:700 19px/34px ' + PS + ';letter-spacing:.24em;color:#fff;text-align:center}',
    '.pr-streak{position:absolute;height:14px;border-radius:9px;background:linear-gradient(90deg,#cbb9ff,#a993ff);box-shadow:0 0 18px rgba(170,140,255,.9),0 0 4px #fff}',
    '.pr-orb{position:absolute;width:30px;height:30px;border-radius:50%;background:#fff;box-shadow:0 0 22px 6px rgba(255,255,255,.85)}',
    // clay
    '.pr-tile{position:absolute;border-radius:24px;background:linear-gradient(150deg,#f4f3f7 0%,#dedde3 100%);box-shadow:0 7px 0 #c9c8cf,16px 22px 26px rgba(50,40,80,.26)}',
    '.pr-tile i{position:absolute;inset:0;border-radius:inherit;background:linear-gradient(150deg,#ab93fb 0%,#8a6af2 55%,#7656ea 100%);opacity:0}',
    '.pr-tile em{position:absolute;inset:0;border-radius:inherit;background:radial-gradient(60% 60% at 40% 35%,rgba(255,255,255,.75),rgba(255,255,255,0));opacity:0}',
    '.pr-tlab{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font:700 64px/1.08 ' + PS + ';letter-spacing:-0.035em;color:' + INK + ';padding:0 18px}',
    '.pr-plate{position:absolute;border-radius:28px;background:radial-gradient(70% 70% at 50% 50%,#f7f7fa,#d6d5dc);box-shadow:0 4px 0 #c3c2ca,0 40px 70px -20px rgba(40,30,80,.35)}',
    '.pr-puz{position:absolute;display:flex;align-items:center;justify-content:center;font:700 104px/1 ' + PS + ';letter-spacing:-0.045em;white-space:nowrap}',
    '.pr-puz.is--w{background:linear-gradient(160deg,#ffffff,#e4e3e9);color:' + PU + ';box-shadow:0 6px 0 #cbcad1,0 30px 60px -20px rgba(40,30,80,.35);border-radius:30px 30px 0 0}',
    '.pr-puz.is--p{background:linear-gradient(160deg,#a78ef8,#7a58ec);color:#fff;box-shadow:0 6px 0 #5e3fd6,0 30px 60px -20px rgba(70,40,170,.45);border-radius:0 0 30px 30px}',
    '.pr-knob{position:absolute;width:104px;height:104px;border-radius:50%;background:linear-gradient(160deg,#b39cfb,#8a6af2);display:grid;place-items:center;font:700 58px/1 ' + PS + ';color:#fff;box-shadow:0 4px 0 #6a4ad6}',
    '.pr-chip{position:absolute;padding:10px 20px;border-radius:10px;background:' + PU + ';color:#fff;font:700 24px/1 ' + PS + ';letter-spacing:.08em;text-transform:uppercase;white-space:nowrap}',
    // captions: one short line, low and centred, below the mic
    '.pr-cap{position:absolute;left:0;top:1610px;width:1080px;text-align:center;font:400 54px/1.2 ' + PS + ';letter-spacing:-0.015em;color:#fff;-webkit-text-stroke:.5px #fff;white-space:nowrap;text-shadow:0 2px 14px rgba(0,0,0,.65),0 0 3px rgba(0,0,0,.4)}',
    '.pr-cap.is--ink{color:#2a2833;-webkit-text-stroke:.4px #2a2833;text-shadow:0 1px 0 rgba(255,255,255,.6)}'
  ].join('\n');

  // ---- components: each takes a beat b (absolute times in seconds) and returns {html, fn(Q, tl, host), z}
  var COMP = {};
  // a big white word in the dark band above the head, a thin line under it
  COMP.title = function (b) {
    var y = b.y || 150, fs = b.fs || 200, h = '';
    if (b.l) h += cline('pr-big pr-a', y, b.l, 'font-size:' + fs + 'px');
    if (b.ls) h += cline('pr-thin pr-d', y + Math.round(fs * 1.02), b.ls);
    return { z: 5, html: h, fn: function (Q, tl, host) {
      var T = b.times || [0, 0.3];
      blurIn(tl, Q('.pr-a'), T[0], 0.34, { y: -20 });
      blurIn(tl, Q('.pr-d'), T[1], 0.32, { y: 14 });
      if (b.d > 1.2) tl.to(host.children, { y: '-=10', duration: b.d - 0.6, ease: 'none' }, 0.4);
      blurOut(tl, host.children, b.d - 0.24);
    } };
  };
  // zoom-out to a card: dark words above / below the frame, keys and a cursor
  COMP.card = function (b) {
    var h = '';
    (b.words || []).forEach(function (w) { h += cline((w[2] || 'pr-dark') + ' pr-w', w[3], w[0], w[4] || '', ' data-t="' + w[1] + '"'); });
    if (b.keys) h += '<div class="pr-keys">' + keys(b.keys[0], b.keys[1], b.keys[2], b.keys[3] || 3, b.keys[4]) + '</div>';
    if (b.cur) h += '<div class="pr-curw">' + pCursor(b.cur[3] || 150) + '</div>';
    return { z: 10, html: PDEFS + h, fn: function (Q, tl, host) {
      host.querySelectorAll('.pr-w').forEach(function (el) { blurIn(tl, el, parseFloat(el.getAttribute('data-t')) - b.t, 0.32, { y: 16 }); });
      host.querySelectorAll('.pr-key').forEach(function (k, i, all) {
        tl.fromTo(k, { autoAlpha: 0, y: 10, scale: 0.8 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.18, ease: 'back.out(2)' }, 0.25 + ((i * 7) % all.length) * 0.02);
      });
      if (b.cur) {
        var cw = Q('.pr-curw'), c = b.cur; // [x, y, clickTime, size]
        tl.fromTo(cw, { x: 1250, y: c[1] + 300, rotation: 20, scale: 1.4, autoAlpha: 0 }, { x: c[0], y: c[1], rotation: 0, scale: 1, autoAlpha: 1, duration: 0.6, ease: 'expo.out' }, 0.3);
        tl.to(cw, { x: c[0] - 30, y: c[1] - 40, duration: Math.max(0.3, c[2] - b.t - 1.0), ease: 'power2.inOut' }, 0.9);
        tl.to(cw, { scale: 0.82, duration: 0.07, ease: 'power2.out', yoyo: true, repeat: 1 }, c[2] - b.t);
      }
      blurOut(tl, host.children, b.d - 0.42, 0.18);  // gone before the camera pushes back through the card
    } };
  };
  // full-screen light canvas: two clay puzzle pieces stacked, joined by a knob
  COMP.stage = function (b) {
    var w = 760, x0 = (1080 - w) / 2, y0 = 520, ph = 280;
    var h = '<div class="pr-full pr-canvas"><div class="pr-rays"></div><div class="pr-floor"></div>'
      + '<div class="pr-pair" style="position:absolute;left:0;top:0;width:1080px;height:1920px">'
      + '<div class="pr-puz is--w pr-pl" style="left:' + x0 + 'px;top:' + y0 + 'px;width:' + w + 'px;height:' + ph + 'px">' + esc(b.l) + '</div>'
      + '<div class="pr-puz is--p pr-pr" style="left:' + x0 + 'px;top:' + (y0 + ph) + 'px;width:' + w + 'px;height:' + ph + 'px">' + esc(b.r) + '</div>'
      + '<div class="pr-knob pr-pk" style="left:' + (540 - 52) + 'px;top:' + (y0 + ph - 52) + 'px">' + esc(b.n) + '</div></div>'
      + (b.sub ? cline('pr-pt pr-ps', y0 + 2 * ph + 110, b.sub, 'font-size:44px;color:#8a86a0') : '')
      + PDEFS + '<div class="pr-curw" style="z-index:3">' + pCursor(120) + '</div></div>';
    return { z: 14, html: h, fn: function (Q, tl) {
      tl.fromTo(Q('.pr-full'), { filter: 'blur(20px)' }, { filter: 'blur(0px)', duration: 0.45, ease: 'expo.out' }, 0);
      tl.fromTo(Q('.pr-pl'), { y: -260, rotation: -6, autoAlpha: 0 }, { y: 0, rotation: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out' }, Math.max(0.05, b.tl - b.t));
      tl.fromTo(Q('.pr-pr'), { y: 300, rotation: 5, autoAlpha: 0 }, { y: 0, rotation: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out' }, Math.max(0.12, b.tr - b.t));
      tl.fromTo(Q('.pr-pk'), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.4, ease: 'back.out(2.2)' }, Math.max(0.5, b.tr - b.t + 0.3));
      tl.fromTo(Q('.pr-pair'), { y: 30 }, { y: -14, duration: b.d, ease: 'none' }, 0);
      blurIn(tl, Q('.pr-ps'), (b.ts || b.t + 0.7) - b.t, 0.35);
      tl.fromTo(Q('.pr-curw'), { x: -200, y: 1500, rotation: 10, autoAlpha: 1 }, { x: 1250, y: 300, rotation: -6, duration: Math.min(2.0, b.d), ease: 'power1.inOut' }, 0.1);
    } };
  };
  // a plate of clay tiles stacked in a column that light up one by one, a word above it
  COMP.plate = function (b) {
    var n = b.items.length, tw = b.tw || 680, th = b.th || 230, g = 26;
    var pw = tw + 80, ph = n * th + (n - 1) * g + 80, px = (1080 - pw) / 2, py = b.py || 470;
    var h = '<div class="pr-full pr-canvas"><div class="pr-rays"></div><div class="pr-plate pr-pp" style="left:' + px + 'px;top:' + py + 'px;width:' + pw + 'px;height:' + ph + 'px"></div>';
    b.items.forEach(function (it, i) {
      h += '<div class="pr-tile pr-ti" style="left:' + (px + 40) + 'px;top:' + (py + 40 + i * (th + g)) + 'px;width:' + tw + 'px;height:' + th + 'px"><i></i><em></em><div class="pr-tlab">' + esc(it[0]) + '</div></div>';
    });
    (b.words || []).forEach(function (w) { h += cline((w[2] || 'pr-dark') + ' pr-pw', w[3], w[0], w[4] || '', ' data-t="' + w[1] + '"'); });
    h += '</div>';
    return { z: 14, html: h, fn: function (Q, tl, host) {
      tl.fromTo(Q('.pr-full'), { filter: 'blur(20px)' }, { filter: 'blur(0px)', duration: 0.45, ease: 'expo.out' }, 0);
      tl.fromTo(Q('.pr-pp'), { scale: 0.9, autoAlpha: 0, rotationX: 30, transformPerspective: 1600 }, { scale: 1, autoAlpha: 1, rotationX: 0, duration: 0.6, ease: 'expo.out' }, 0.02);
      host.querySelectorAll('.pr-ti').forEach(function (t, i) {
        var at = b.items[i][1] - b.t;
        tl.fromTo(t, { autoAlpha: 0, y: -40, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.6)' }, 0.12 + i * 0.06);
        tl.to(t.querySelector('i'), { opacity: 1, duration: 0.22 }, Math.max(0.2, at));
        tl.to(t.querySelector('.pr-tlab'), { color: '#ffffff', duration: 0.22 }, Math.max(0.2, at));
        tl.fromTo(t.querySelector('em'), { opacity: 0 }, { opacity: 1, duration: 0.12, yoyo: true, repeat: 1 }, Math.max(0.2, at));
        tl.fromTo(t, { y: 0 }, { y: 6, duration: 0.1, yoyo: true, repeat: 1 }, Math.max(0.2, at));
      });
      host.querySelectorAll('.pr-pw').forEach(function (w) { blurIn(tl, w, parseFloat(w.getAttribute('data-t')) - b.t, 0.32); });
    } };
  };
  // a ring of clay tiles round a question; a light sweep turns them purple from the top down
  COMP.ring = function (b) {
    var pos = [], cols = 5, rows = 8, tw = 150, g = 18, x0 = (1080 - (cols * tw + (cols - 1) * g)) / 2, y0 = 1530 - (rows * tw + (rows - 1) * g);
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) pos.push([x0 + c * (tw + g), y0 + r * (tw + g)]);
    }
    var mid = y0 + (rows * (tw + g) - g) / 2;
    var h = '<div class="pr-full pr-canvas"><div class="pr-rays"></div>' + pos.map(function (p) { return '<div class="pr-tile pr-rt" style="left:' + p[0] + 'px;top:' + p[1] + 'px;width:' + tw + 'px;height:' + tw + 'px"><i></i><em></em></div>'; }).join('')
      + cline('pr-pt pr-r1', mid - 80, b.l1, 'font-weight:700;font-size:72px;color:' + INK)
      + (b.l2 ? cline('pr-pt pr-r2', mid + 10, b.l2, 'font-weight:700;font-size:96px') : '') + '</div>';
    return { z: 14, html: h, fn: function (Q, tl, host) {
      tl.fromTo(Q('.pr-full'), { filter: 'blur(20px)', scale: 1.06 }, { filter: 'blur(0px)', scale: 1, duration: 0.45, ease: 'expo.out' }, 0);
      var tiles = host.querySelectorAll('.pr-rt');
      tiles.forEach(function (t, i) {
        var y = parseFloat(t.style.top);
        tl.fromTo(t, { autoAlpha: 0, y: 40, scale: 0.85 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'power3.out' }, ((i * 11) % tiles.length) * 0.008);
        tl.to(t.querySelector('i'), { opacity: 1, duration: 0.2 }, 0.3 + (y - y0) / 1400 * 0.6);
        tl.fromTo(t.querySelector('em'), { opacity: 0 }, { opacity: 1, duration: 0.1, yoyo: true, repeat: 1 }, 0.3 + (y - y0) / 1400 * 0.6);
      });
      blurIn(tl, Q('.pr-r1'), (b.t1 || b.t + 0.3) - b.t, 0.32);
      blurIn(tl, Q('.pr-r2'), (b.t2 || b.t + 0.7) - b.t, 0.32, { scale: 1.3 });
    } };
  };
  // a tilted glass strip with icons dropped in by the cursor (below the face, over the shirt)
  COMP.strip = function (b) {
    var x = b.x || 40, y = b.y || 1000, n = b.items.length, w = 120 + n * 290;
    var h = PDEFS + '<div class="pr-gs" style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + (w + 300) + 'px;height:300px"><div class="pr-glass' + (b.light ? ' is--light' : '') + '" style="position:absolute;inset:0;border-radius:22px 0 0 22px;border-right:0"></div>'
      + b.items.map(function (it, i) { return '<div class="pr-slot" style="left:' + (30 + i * 290) + 'px;top:40px">' + pIcon(it[2], 130) + '<div class="pr-il"' + (b.light ? ' style="color:#1d1c21;text-shadow:none"' : '') + '>' + esc(it[0]) + '</div></div>'; }).join('')
      + '</div><div class="pr-curw">' + pCursor(104) + '</div>';
    return { z: 9, html: h, fn: function (Q, tl, host) {
      var gs = Q('.pr-gs'), cw = Q('.pr-curw');
      gsap.set(gs, { transformPerspective: 1600, rotationY: -18, rotationX: 5, transformOrigin: '0% 50%' });
      tl.fromTo(gs, { x: 700, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.55, ease: 'expo.out' }, 0);
      tl.set(cw, { x: -200, y: y + 400, autoAlpha: 0 }, 0);
      host.querySelectorAll('.pr-slot').forEach(function (s, i) {
        var at = Math.max(0.25, b.items[i][1] - b.t), svg = s.querySelector('svg'), lb = s.querySelector('.pr-il');
        tl.fromTo(svg, { autoAlpha: 0, y: -90, scale: 0.6 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)' }, at);
        tl.fromTo(lb, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.25 }, at + 0.12);
        var cx = x + 215 + i * 262, cy = y + 50 + i * 4;
        tl.to(cw, { x: cx, y: cy, autoAlpha: 1, duration: i ? 0.36 : 0.45, ease: i ? 'power3.inOut' : 'expo.out' }, at - (i ? 0.34 : 0.4));
        tl.to(cw, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, at + 0.1);
      });
      tl.to(cw, { x: 1300, y: y + 500, autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, Math.max(0.6, b.items[n - 1][1] - b.t + 0.45));
      tl.to(gs, { x: -16, duration: b.d, ease: 'none' }, 0.55);
      blurOut(tl, gs, b.d - 0.24);
    } };
  };
  // glass chat card: a title and bubbles that pop in
  COMP.chat = function (b) {
    var h = '<div class="pr-glass' + (b.light ? ' is--light' : '') + ' pr-cc" style="left:' + (b.x || 40) + 'px;top:' + (b.y || 1000) + 'px;width:' + (b.w || 460) + 'px;padding-bottom:12px">'
      + '<div class="pr-ch"><div class="pr-av">' + icoP(b.icon || 'search', 38) + '</div>' + esc(b.title) + '</div>'
      + b.items.map(function (it) { return '<div><span class="pr-bub" data-t="' + it[1] + '">' + esc(it[0]) + '</span></div>'; }).join('') + '</div>';
    return { z: 9, html: h, fn: function (Q, tl, host) {
      var cc = Q('.pr-cc'), L = (b.x || 40) < 540;
      gsap.set(cc, { transformPerspective: 1300 });
      tl.fromTo(cc, { autoAlpha: 0, x: L ? -140 : 140, rotationY: L ? 40 : -40 }, { autoAlpha: 1, x: 0, rotationY: L ? 14 : -14, duration: 0.5, ease: 'expo.out' }, 0);
      host.querySelectorAll('.pr-bub').forEach(function (u) {
        tl.fromTo(u, { autoAlpha: 0, y: 12, scale: 0.9, transformOrigin: '0% 100%' }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.24, ease: 'back.out(2)' }, Math.max(0.2, parseFloat(u.getAttribute('data-t')) - b.t));
      });
      tl.to(cc, { y: -12, duration: b.d, ease: 'none' }, 0.5);
      blurOut(tl, cc, b.d - 0.22);
    } };
  };
  // a glowing outline frame floating beside the head; light streaks rush across the dark band above it at b.st
  COMP.neon = function (b) {
    var w = b.w || 220, hh = b.h || 310;
    var h = '<div class="pr-neon pr-nf" style="left:' + b.x + 'px;top:' + b.y + 'px;width:' + w + 'px;height:' + hh + 'px"><b>' + esc(b.label || '') + '</b></div>';
    if (b.st) h += [[640, b.y - 150, 300], [760, b.y - 95, 240], [700, b.y - 40, 200], [850, b.y - 190, 180]].map(function (s) { return '<div class="pr-streak" style="left:' + s[0] + 'px;top:' + s[1] + 'px;width:' + s[2] + 'px;transform:rotate(-14deg)"></div>'; }).join('')
      + '<div class="pr-orb" style="left:' + (b.x + w / 2 - 15) + 'px;top:' + (b.y + hh / 2 - 15) + 'px"></div>';
    return { z: 9, html: h, fn: function (Q, tl, host) {
      var n = Q('.pr-nf');
      gsap.set(n, { transformPerspective: 900, rotationY: -24, rotation: 4 });
      tl.fromTo(n, { autoAlpha: 0, scale: 0.6, filter: 'blur(10px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 0.42, ease: 'expo.out' }, 0);
      tl.to(n, { y: -16, rotationY: -14, duration: b.d, ease: 'sine.inOut' }, 0.2);
      if (b.st) {
        host.querySelectorAll('.pr-streak').forEach(function (s, i) {
          tl.fromTo(s, { autoAlpha: 0, x: -200, scaleX: 0.3, transformOrigin: '100% 50%' }, { autoAlpha: 1, x: 40, scaleX: 1, duration: 0.5, ease: 'expo.out' }, b.st - b.t + i * 0.06);
          tl.to(s, { autoAlpha: 0, x: 200, scaleX: 0.4, duration: 0.28 }, b.st - b.t + 0.6 + i * 0.04);
        });
        tl.fromTo(Q('.pr-orb'), { autoAlpha: 0, scale: 0.2 }, { autoAlpha: 1, scale: 1.4, duration: 0.3, ease: 'expo.out' }, b.st - b.t + 0.35);
        tl.to(Q('.pr-orb'), { autoAlpha: 0, scale: 3, duration: 0.35, ease: 'power2.out' }, b.st - b.t + 0.65);
      }
      blurOut(tl, host.children, b.d - 0.22);
    } };
  };
  // end card: a dark line, one lit clay tile with the tool's name and a follow chip the cursor clicks
  COMP.end = function (b) {
    var h = '<div class="pr-full pr-canvas"><div class="pr-rays"></div><div class="pr-floor"></div>'
      + cline('pr-dark pr-et', 540, b.title, 'font-size:80px')
      + '<div class="pr-tile pr-et2" style="left:150px;top:680px;width:780px;height:340px"><i></i><em></em><div class="pr-tlab" style="font-size:96px">' + esc(b.tile) + '</div></div>'
      + '<div style="position:absolute;left:0;top:1170px;width:1080px;text-align:center"><div class="pr-chip pr-sub" style="position:relative;display:inline-block;font-size:46px;padding:32px 64px;border-radius:18px;box-shadow:0 14px 30px rgba(90,50,220,.3)">' + esc(b.cta) + '</div></div>'
      + PDEFS + '<div class="pr-curw">' + pCursor(130) + '</div></div>';
    return { z: 14, html: h, fn: function (Q, tl) {
      tl.fromTo(Q('.pr-full'), { filter: 'blur(20px)' }, { filter: 'blur(0px)', duration: 0.5, ease: 'expo.out' }, 0);
      blurIn(tl, Q('.pr-et'), 0.15, 0.4);
      var t2 = Q('.pr-et2'), at = b.tt - b.t;
      tl.fromTo(t2, { autoAlpha: 0, y: 80, rotationX: 35, transformPerspective: 1400 }, { autoAlpha: 1, y: 0, rotationX: 0, duration: 0.6, ease: 'expo.out' }, 0.3);
      tl.to(t2.querySelector('i'), { opacity: 1, duration: 0.25 }, at);
      tl.to(t2.querySelector('.pr-tlab'), { color: '#ffffff', duration: 0.25 }, at);
      tl.fromTo(t2.querySelector('em'), { opacity: 0 }, { opacity: 1, duration: 0.12, yoyo: true, repeat: 1 }, at);
      tl.fromTo(t2, { y: 0 }, { y: 8, duration: 0.1, yoyo: true, repeat: 1 }, at);
      tl.fromTo(Q('.pr-sub'), { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }, at + 0.3);
      var cw = Q('.pr-curw'), ct = b.ct - b.t;
      tl.fromTo(cw, { x: 1200, y: 1600, autoAlpha: 0 }, { x: 700, y: 1220, autoAlpha: 1, duration: 0.7, ease: 'expo.out' }, ct - 0.8);
      tl.to(cw, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, ct);
      tl.to(Q('.pr-sub'), { background: '#ffffff', color: PU, duration: 0.15 }, ct + 0.05);
      tl.to(Q('.pr-sub'), { textContent: 'Following', duration: 0 }, ct + 0.05);
      tl.to(cw, { x: 1250, y: 1400, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, ct + 0.5);
    } };
  };

  // ---- the canvas behind everything (seen when the footage shrinks into a card) with a shadow under each card
  var CARD_GEOM = {
    frame: { crop: [90, 250, 900, 1110], X: 190, Y: 500, W: 700, R: 16, B: 14 },
    band: { crop: [0, 330, 1080, 760], X: 50, Y: 520, W: 980, R: 18, B: 13 },
    center: { crop: [0, 0, 1080, 1920], X: 120, Y: 170, W: 840, R: 22, B: 12 }
  };
  function geom(c) {
    var g = Object.assign({}, CARD_GEOM[c.g] || CARD_GEOM.center); if (c.crop) g.crop = c.crop;
    ['X', 'Y', 'W', 'R', 'B'].forEach(function (k) { if (c[k] != null) g[k] = c[k]; });
    var k = g.crop, s = g.W / k[2];
    return { crop: k, s: s, clip: 'inset(' + k[1] + 'px ' + (SW - k[0] - k[2]) + 'px ' + (SH - k[1] - k[3]) + 'px ' + k[0] + 'px round ' + (g.R / s).toFixed(2) + 'px)',
      ring: { left: k[0], top: k[1], width: k[2], height: k[3], borderWidth: g.B / s, borderRadius: g.R / s }, rect: [g.X, g.Y, g.W, k[3] * s], R: g.R };
  }
  var canvasHtml = '<div class="pr-full pr-canvas"><div class="pr-rays"></div>'
    + RL8_CAMS.filter(function (c) { return c.m === 'card'; }).map(function (c) {
      var r = geom(c).rect;
      return '<div class="pr-shadow" data-start="' + (c.t + 0.25).toFixed(2) + '" data-duration="' + (c.d - 0.4).toFixed(2) + '" style="left:' + (r[0] + 8) + 'px;top:' + (r[1] + 10) + 'px;width:' + (r[2] - 16) + 'px;height:' + (r[3] - 14) + 'px"></div>';
    }).join('') + '</div>';

  // ---- assemble the scenes
  var RL8_SCENES = [{ id: 'canvas', group: 'card', label: 'Zoom-outs into framed cards', start: 0, dur: DUR, z: 0, css: PCSS, html: canvasHtml,
    fn: function (Q) { var tl = gsap.timeline(); tl.fromTo(Q('.pr-rays'), { x: -200 }, { x: 200, duration: DUR, ease: 'none' }, 0); return tl; } }];
  var GROUP_LABEL = { title: 'Big titles above the head', card: 'Zoom-outs into framed cards', stage: 'Clay puzzle title card', plate: 'Clay tile plate', ring: 'Ring of clay tiles',
    strip: 'Glass strip with icons', chat: 'Glass chat cards', neon: 'Neon frame and light streaks', end: 'End card' };
  var PRC_RIDE = [];
  RL8_BEATS.forEach(function (b, i) {
    var c = COMP[b.k](b), id = b.k + i;
    RL8_SCENES.push({ id: id, group: b.k, label: GROUP_LABEL[b.k], start: b.t, dur: b.d, z: c.z, css: '', html: c.html,
      fn: function (Q, host) { var tl = gsap.timeline(); c.fn(Q, tl, host); return tl; } });
  });
  RL8_SCENES.push({ id: 'cap', label: 'Captions', cap: true, start: 0, dur: DUR, z: 20, css: '',
    html: RL8_CAPS.map(function (c) { return '<div class="pr-cap' + (c[3] ? ' is--ink' : '') + '" data-start="' + c[0] + '" data-duration="' + (c[1] - c[0]).toFixed(2) + '">' + esc(c[2]) + '</div>'; }).join(''),
    fn: function () { return gsap.timeline(); } });

  var SCENES = RL8_SCENES;
  var SFX = [{"src": "whoosh-short.mp3", "at": 0.44, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 2.25, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 4.06, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 4.28, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "whoosh-cinematic.mp3", "at": 6.37, "vol": 0.16, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 6.9, "vol": 0.12, "dur": 1.2, "fade": 0.6}, {"src": "pop.mp3", "at": 7.72, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 8.3, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 11.38, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 12.22, "vol": 0.07, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 12.87, "vol": 0.07, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 13.58, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 14.3, "vol": 0.12, "dur": 0.8, "fade": 0.3}, {"src": "whoosh-short.mp3", "at": 16.14, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 17.37, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 17.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 19.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 19.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 21.65, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 24.68, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 25.03, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 25.52, "vol": 0.07, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 26.12, "vol": 0.07, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 27.03, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 27.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 29.47, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 31.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 31.9, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 33.8, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 34.02, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 35.32, "vol": 0.1, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 36.32, "vol": 0.1, "dur": null, "fade": 0}];
  var CUTS = [];
  ACCENT = '#8b6cf0';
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

    var vig = slot.querySelector('.ve-vig'); if (vig) vig.style.display = 'none';
    var P = S.push / 100, A = '#ve-aroll-wrap';
    var GR = 'brightness(1.04) contrast(1.04) saturate(0.96)';
    var wrap = slot.querySelector(A), ring = wrap.querySelector('.pr-ring');
    if (!ring) { ring = document.createElement('div'); ring.className = 'pr-ring'; wrap.appendChild(ring); }
    G.set(ring, { clearProps: 'all' });
    // camera: origin 0 0; element point E stays at stage point F while the scale changes
    function cam(s, E, F) { return { x: F[0] - s * E[0], y: F[1] - s * E[1], scale: s }; }
    var NOCLIP = 'inset(0px 0px 0px 0px round 0px)', MID = [SW / 2, SH / 2];
    var tg = [A];
    master.set(tg, { transformOrigin: '0% 0%' }, 0);
    master.set(aroll, { filter: GR + ' blur(0px)', clipPath: NOCLIP }, 0);
    master.set(ring, { autoAlpha: 0 }, 0);
    function sc(s) { return 1 + (s - 1) * P; }
    var cams = RL8_CAMS.filter(function (c) { return c.m !== 'card' || !S.off.card; });
    // with the zoom-outs switched off, the shots around them simply run on
    cams.forEach(function (c, i) {
      var nx = cams[i + 1], pv = cams[i - 1], end = nx ? nx.t : DUR;
      if (c.m === 'full') {
        var d = end - c.t, s0 = sc(c.s0), s1 = sc(c.s1);
        master.fromTo(tg, cam(s0, c.E, c.E), Object.assign(cam(s1, c.E, c.E), { duration: d, ease: 'none', immediateRender: false }), c.t);
        return;
      }
      // card: the shot shrinks into a white-framed card on the light canvas, drifts, then the camera pushes back through it
      var g = geom(c), k = g.crop, Ec = [k[0] + k[2] / 2, k[1] + k[3] / 2], Fc = [g.rect[0] + g.rect[2] / 2, g.rect[1] + g.rect[3] / 2];
      var from = pv && pv.m === 'full' ? cam(sc(pv.s1), pv.E, pv.E) : cam(1, MID, MID);
      var IN = 0.4, OUT = 0.24, hold = end - c.t - IN - OUT;
      master.fromTo(tg, from, Object.assign(cam(g.s, Ec, Fc), { duration: IN, ease: 'power4.inOut', immediateRender: false }), c.t);
      master.set(ring, { autoAlpha: 1, left: 0, top: 0, width: SW, height: SH, borderWidth: 0, borderRadius: 0 }, c.t);
      master.to(ring, Object.assign({ duration: IN, ease: 'power4.inOut' }, g.ring), c.t);
      master.fromTo(aroll, { clipPath: NOCLIP }, { clipPath: g.clip, duration: IN, ease: 'power4.inOut', immediateRender: false }, c.t);
      master.to(aroll, { filter: GR + ' blur(6px)', duration: IN / 2, ease: 'power2.in' }, c.t);
      master.to(aroll, { filter: GR + ' blur(0px)', duration: IN / 2, ease: 'power2.out' }, c.t + IN / 2);
      master.to(tg, Object.assign(cam(g.s * (1 + 0.02 * P), Ec, Fc), { duration: hold, ease: 'none' }), c.t + IN);
      var to = nx && nx.m === 'full' ? cam(sc(nx.s0), nx.E, nx.E) : cam(1, MID, MID);
      master.to(tg, Object.assign(to, { duration: OUT, ease: 'power3.in' }), end - OUT);
      master.to(aroll, { clipPath: NOCLIP, duration: OUT, ease: 'power3.in' }, end - OUT);
      master.to(ring, { left: 0, top: 0, width: SW, height: SH, borderWidth: 0, borderRadius: 0, duration: OUT, ease: 'power3.in' }, end - OUT);
      master.set(ring, { autoAlpha: 0 }, end);
    });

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
    document.fonts && document.fonts.load('700 46px "VE Inter"').then(function () { render(); });
    render();
  }

  function init() { document.querySelectorAll('[data-reel="' + ID + '"]:not([data-reel-init])').forEach(build); }
  window.anvReels = window.anvReels || {};
  window.anvReels[ID] = { init: init };
  init();
})();
