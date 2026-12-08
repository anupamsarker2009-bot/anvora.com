/* Anvora live reel edit: the raw clip plays in the page and GSAP edits it in real time.
   A master GSAP timeline is driven by the video's own clock: titles, cards, canvas backgrounds,
   punch-ins, the grade, a cutout layer for words behind the head and Web Audio sound hits.
   A Customise panel changes the edit live: colour, grade, captions, motion, timing, sound and shots. */
(function () {
  var BASE = '/videos/reel-edit/';
  var ID = 'dz9';
  var BADGE = 'Edited live with GSAP';
  var DUR = 36.3;
  var SW = 1080, SH = 1920;
  var SRC = (window.VE_SRC_OVERRIDE || {})['dz9'] || 'rl8/trim.mp4', STREAM = false;
  var ACCENT = { red: '#e3121b', ism: '#1d3cc0', doc: '#ff5a36', min: '#f5b82e', kal: '#e3141b', gls: '#8b6cf0', prc: '#8b6cf0' }[ID] || '#e3121b';
  var VEBG;
  function VEC(el) { var c = el.getContext('2d'); c.scale(el.width / SW, el.height / SH); return c; }
    // ===== dz9: the 'case file' style (paper dossier, blueprint, collage, retro windows, two-font captions,
  // slice-glitch cuts) on the 'minimal & luxurious style' talking-head reel. 1080x1920 stage, trimmed cut rl8/trim.mp4.
  // Times are seconds of the trimmed cut; every graphic is timed to the word timestamps.
  var DZ_FACE = [570, 690];
  var FB = 'https://cdn.jsdelivr.net/fontsource/fonts/';
  var DZ_FONTS = [['DZ Serif', 'instrument-serif@5.2.5/latin-400-italic.woff2', 400, 'italic'],
    ['DZ Grot', 'inter-tight@5.2.5/latin-500-normal.woff2', 500, 'normal'], ['DZ Grot', 'inter-tight@5.2.5/latin-800-normal.woff2', 800, 'normal'],
    ['DZ Grot', 'inter-tight@5.2.5/latin-900-normal.woff2', 900, 'normal'], ['DZ Type', 'special-elite@5.2.5/latin-400-normal.woff2', 400, 'normal'],
    ['DZ Cond', 'anton@5.2.5/latin-400-normal.woff2', 400, 'normal'], ['DZ Mono', 'courier-prime@5.2.5/latin-700-normal.woff2', 700, 'normal']];
  (function () {
    if (document.getElementById('dz9-fonts')) return;
    var st = document.createElement('style'); st.id = 'dz9-fonts';
    st.textContent = DZ_FONTS.map(function (f) { return '@font-face{font-family:"' + f[0] + '";src:url(' + FB + f[1] + ') format("woff2");font-weight:' + f[2] + ';font-style:' + f[3] + ';font-display:block}'; }).join('');
    document.head.appendChild(st);
    if (document.fonts) DZ_FONTS.forEach(function (f) { document.fonts.load(f[3] + ' ' + f[2] + ' 60px "' + f[0] + '"').catch(function () {}); });
  })();
  var SERIF = "'DZ Serif','Instrument Serif',Georgia,serif", GROT = "'DZ Grot','VE Inter',Inter,Arial,sans-serif",
    TYPE = "'DZ Type','Courier New',monospace", COND = "'DZ Cond','Bebas Neue',Impact,sans-serif", MONO = "'DZ Mono','Courier New',monospace";
  var IMG = BASE + 'dz9/';
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function rnd(seed) { var s = seed % 2147483647; if (s <= 0) s += 2147483646; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }
  function svgUrl(svg) { return "url('data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, '%27') + "')"; }
  // procedural textures: wood grain, paper fibre, film grain
  function woodSvg(seed, base, dark) {
    return svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><filter id="a" x="0" y="0" width="100%" height="100%">'
      + '<feTurbulence type="fractalNoise" baseFrequency="0.11 0.0035" numOctaves="4" seed="' + seed + '"/>'
      + '<feColorMatrix values="0 0 0 0 ' + dark[0] + ' 0 0 0 0 ' + dark[1] + ' 0 0 0 0 ' + dark[2] + ' 1.9 0 0 0 -0.62"/></filter>'
      + '<filter id="b" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.0016" numOctaves="2" seed="' + (seed + 7) + '"/>'
      + '<feColorMatrix values="0 0 0 0 1 0 0 0 0 0.85 0 0 0 0 0.65 1.2 0 0 0 -0.55"/></filter>'
      + '<rect width="1080" height="1920" fill="' + base + '"/><rect width="1080" height="1920" filter="url(#b)" opacity=".35"/><rect width="1080" height="1920" filter="url(#a)"/></svg>');
  }
  var PAPER = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><filter id="p"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4"/>'
    + '<feColorMatrix values="0 0 0 0 0.45 0 0 0 0 0.42 0 0 0 0 0.36 0 0 0 -0.9 0.55"/></filter><rect width="600" height="600" filter="url(#p)"/></svg>');
  var GRAIN = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" stitchTiles="stitch"/>'
    + '<feColorMatrix values="0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 0 1"/></filter><rect width="360" height="360" filter="url(#g)"/></svg>');
  var INK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><filter id="i"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="2"/>'
    + '<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.4 1.5"/></filter><rect width="300" height="300" filter="url(#i)"/></svg>');

  // ---------------------------------------------------------------- CSS
  var DCSS = [
    '[data-reel="dz9"] .ve-player{--ve-red:#a99cf2}',
    '[data-reel="dz9"] .ve-stage.is--raw #ve-aroll{clip-path:none!important;-webkit-mask-image:none!important;mask-image:none!important}',
    '[data-reel="dz9"] .ve-stage.is--raw .ve-wrap{mix-blend-mode:normal!important}',
    '.dz-full{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden}',
    '.dz-world{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0;will-change:transform}',
    '.dz-abs{position:absolute}',
    // two-font talking-head captions
    '.dz-cb{position:absolute;left:0;width:1080px;text-align:center;pointer-events:none}',
    '.dz-row{display:block;white-space:nowrap;line-height:1}',
    '.dz-w{display:inline-block;will-change:transform,filter}',
    '.dz-s{font:500 46px/1.05 ' + GROT + ';letter-spacing:-0.025em;color:#fff;margin:0 .11em;text-shadow:0 2px 14px rgba(0,0,0,.55),0 0 2px rgba(0,0,0,.4)}',
    '.dz-vv{display:inline-block;filter:drop-shadow(0 4px 16px rgba(18,10,60,.55))}', '.dz-v,.dz-c{font:italic 400 134px/.86 ' + SERIF + ';letter-spacing:-0.035em;margin:0 .07em;padding:0 .04em}',
    '.dz-v{color:#c8c0fa;background:linear-gradient(180deg,#f1efff 8%,#cdc5fb 52%,#a698ee 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;display:inline-block}',
    '.dz-c{font-size:150px;color:#f4ecd8;text-shadow:0 4px 26px rgba(0,0,0,.45)}',
    '.dz-row.is--v{margin-top:-14px}', '.dz-row.is--s2{margin-top:-6px}',
    // paper dossier on a wood desk
    '.dz-paper{position:absolute;background-color:#ebe7de;background-image:' + PAPER + ',radial-gradient(130% 90% at 40% 30%,rgba(255,255,255,.55),rgba(255,255,255,0) 60%),linear-gradient(180deg,#efece4,#ddd8cc);'
      + 'box-shadow:0 2px 2px rgba(0,0,0,.25),0 40px 70px -20px rgba(0,0,0,.65);border-radius:3px}',
    '.dz-paper.is--under{background-color:#d9d2c1;filter:brightness(.93)}',
    '.dz-tw{position:absolute;font:400 30px/1.5 ' + TYPE + ';color:#2c2a27;white-space:nowrap;letter-spacing:.02em}',
    '.dz-tw u{text-decoration:none;border-bottom:2px solid #7d3b33;padding-bottom:2px}',
    '.dz-blank{display:inline-block;width:120px;border-bottom:2px solid #7d3b33;margin-left:10px;vertical-align:baseline}',
    '.dz-cur{display:inline-block;width:.08em;margin-left:.04em;background:currentColor;height:.95em;vertical-align:-.12em}',
    '.dz-id{position:absolute;width:100px;height:126px;background:#f3f1ea;padding:6px;box-shadow:0 2px 4px rgba(0,0,0,.35);box-sizing:border-box}',
    '.dz-id svg{display:block;width:100%;height:100%}',
    '.dz-ink{-webkit-mask-image:' + INK + ';mask-image:' + INK + ';-webkit-mask-size:300px;mask-size:300px}',
    // blueprint board
    '.dz-bp{position:absolute;left:-500px;top:-500px;width:2080px;height:2920px;background-color:#33536d;'
      + 'background-image:linear-gradient(rgba(190,215,235,.16) 2px,transparent 2px),linear-gradient(90deg,rgba(190,215,235,.16) 2px,transparent 2px),'
      + 'linear-gradient(rgba(190,215,235,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(190,215,235,.07) 1px,transparent 1px);'
      + 'background-size:120px 120px,120px 120px,24px 24px,24px 24px}',
    '.dz-vig{position:absolute;inset:0;background:radial-gradient(85% 70% at 50% 45%,rgba(0,0,0,0) 55%,rgba(5,15,30,.5) 100%);pointer-events:none}',
    '.dz-sheet{position:absolute;background-color:#f2f1ee;background-image:' + PAPER + ',linear-gradient(rgba(70,110,160,.13) 1px,transparent 1px),linear-gradient(90deg,rgba(70,110,160,.13) 1px,transparent 1px);'
      + 'background-size:600px,30px 30px,30px 30px;box-shadow:0 30px 60px -18px rgba(0,10,30,.6),0 2px 3px rgba(0,0,0,.25)}',
    '.dz-hole{position:absolute;left:26px;width:22px;height:22px;border-radius:50%;background:#33536d;box-shadow:inset 0 2px 3px rgba(0,0,0,.5)}',
    '.dz-pola{position:absolute;background:#f7f6f2;box-shadow:0 18px 40px -12px rgba(0,0,0,.55),0 1px 2px rgba(0,0,0,.3)}',
    '.dz-pola i{position:absolute;background:#16181c}',
    '.dz-head{position:absolute;font:400 300px/.86 ' + COND + ';color:#e9e9e6;letter-spacing:.005em;white-space:nowrap;text-shadow:0 6px 0 rgba(20,35,55,.45),0 18px 40px rgba(0,10,30,.5)}',
    '.dz-label{position:absolute;background:#2c3f94;border:4px solid #fff;outline:3px solid #2c3f94;padding:10px 26px 4px;font:400 96px/1 ' + COND + ';color:#fff;letter-spacing:.01em;white-space:nowrap;box-shadow:0 14px 30px rgba(0,10,40,.45)}',
    '.dz-twl{position:absolute;font:400 64px/1.12 ' + TYPE + ';color:#f4f4f2;white-space:nowrap;letter-spacing:.01em;text-shadow:0 2px 0 rgba(0,0,0,.25)}',
    // collage
    '.dz-tile{position:absolute;display:block;box-shadow:0 20px 40px -10px rgba(0,0,0,.65)}',
    '.dz-big{position:absolute;left:0;width:1080px;text-align:center;font:800 124px/1 ' + GROT + ';letter-spacing:-0.035em;color:#b9bcd4;white-space:nowrap;text-shadow:0 3px 0 rgba(20,20,40,.4),0 12px 36px rgba(0,0,0,.55)}',
    // retro windows
    '.dz-win{position:absolute;background:#c3c3c3;box-shadow:inset -3px -3px 0 #6d6d6d,inset 3px 3px 0 #fff,inset -6px -6px 0 #9b9b9b,0 26px 50px -14px rgba(0,20,50,.55)}',
    '.dz-tb{position:absolute;left:6px;right:6px;top:6px;height:44px;background:linear-gradient(90deg,#0d0b6b,#2f5ea8);display:flex;align-items:center;padding:0 10px;font:800 26px/1 ' + GROT + ';color:#fff;letter-spacing:.01em;box-sizing:border-box}',
    '.dz-tb b{margin-left:auto;display:flex;gap:5px}',
    '.dz-tb b i{width:30px;height:28px;background:#c3c3c3;box-shadow:inset -2px -2px 0 #6d6d6d,inset 2px 2px 0 #fff;display:block}',
    '.dz-menu{position:absolute;left:16px;top:58px;font:500 26px/1 ' + GROT + ';color:#111;word-spacing:22px}',
    '.dz-inset{position:absolute;background:#fff;box-shadow:inset 3px 3px 0 #6d6d6d,inset -3px -3px 0 #fff}',
    '.dz-field{position:absolute;font:500 38px/1 ' + GROT + ';color:#1b1b1b;letter-spacing:-0.01em;white-space:nowrap}',
    '.dz-btn{position:absolute;background:#c3c3c3;box-shadow:inset -3px -3px 0 #6d6d6d,inset 3px 3px 0 #fff}',
    '.dz-sky{position:absolute;left:-200px;top:-200px;width:1480px;height:2320px;image-rendering:pixelated;filter:blur(2.5px) saturate(.95)}',
    '.dz-hv{position:absolute;left:0;width:1080px;text-align:center;font:900 120px/.92 ' + GROT + ';letter-spacing:-0.045em;white-space:nowrap}',
    '.dz-hvt{display:inline-block;color:#fbfbff;padding:0 .03em;'
      + 'background:linear-gradient(180deg,#ffffff 30%,#d6d2ea 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 3px 0 rgba(120,116,150,.55)) drop-shadow(0 14px 26px rgba(20,30,60,.4))}',
    // black-box captions
    '.dz-bx{position:absolute;left:64px;font:800 74px/1 ' + GROT + ';letter-spacing:-0.03em;color:#fff;white-space:nowrap}',
    '.dz-bx span.dz-ln{display:inline-block;background:#0a0a0a;padding:8px 16px 12px;margin-bottom:8px;text-shadow:-2px 0 rgba(255,40,70,.55),2px 0 rgba(40,220,255,.55)}',
    '.dz-hl{background:#b3c445;color:#0b0b0b;padding:0 10px;margin-left:4px;text-shadow:none}',
    '.dz-q{position:absolute;font:700 25px/1.28 ' + MONO + ';color:#2d2d2d;letter-spacing:.01em;white-space:pre}',
    // desktop + blinds
    '.dz-dsky{position:absolute;inset:-60px;background:radial-gradient(60% 18% at 70% 14%,rgba(255,255,255,.75),rgba(255,255,255,0)),radial-gradient(45% 12% at 22% 26%,rgba(255,255,255,.55),rgba(255,255,255,0)),radial-gradient(70% 16% at 60% 38%,rgba(255,255,255,.45),rgba(255,255,255,0)),linear-gradient(180deg,#1f6f9f 0%,#3d93c4 38%,#7cc0e2 60%)}',
    '.dz-icon{position:absolute;left:30px;width:130px;text-align:center;font:500 22px/1.15 ' + GROT + ';color:#fff;text-shadow:0 1px 3px #000}',
    '.dz-task{position:absolute;left:0;right:0;bottom:0;height:62px;background:#c3c3c3;box-shadow:inset 0 3px 0 #fff;display:flex;align-items:center;padding:0 10px;box-sizing:border-box;font:800 28px/1 ' + GROT + ';color:#111}',
    '.dz-dt{position:absolute;left:0;width:1080px;text-align:center;font:900 112px/.95 ' + GROT + ';letter-spacing:-0.045em;color:#1c3557;white-space:nowrap;text-shadow:0 2px 0 rgba(255,255,255,.35),0 10px 30px rgba(0,20,50,.25)}',
    '.dz-slat{position:absolute;left:0;width:1080px;height:80px;background:linear-gradient(180deg,#86a6b9 0%,#5f8195 30%,#4b6c80 62%,#2f4b5c 100%);box-shadow:0 2px 0 rgba(255,255,255,.18) inset,0 3px 4px rgba(0,0,0,.35);transform-origin:50% 0}',
    '.dz-bt{position:absolute;left:0;width:1080px;text-align:center;font:900 136px/.92 ' + GROT + ';letter-spacing:-0.045em;color:#26405a;white-space:nowrap;text-shadow:0 2px 0 rgba(255,255,255,.22),0 -2px 0 rgba(0,0,0,.35)}',
    // transitions + grain
    '.dz-bar{position:absolute}', '.dz-grain{position:absolute;inset:0;background-image:' + GRAIN + ';background-size:360px;opacity:.2}',
    '.dz-pix{position:absolute;left:0;top:0;width:1080px;height:1920px;image-rendering:pixelated}'
  ].join('\n');

  // ---------------------------------------------------------------- shared helpers
  // char-by-char typing: words [[text, time]] reveal one character at a time (display toggles so a box or cursor follows)
  function typeHtml(words, cls, cursor) {
    return words.map(function (w, i) {
      return (i ? '<span class="dz-ch" style="display:none"> </span>' : '') + w[0].split('').map(function (c) { return '<span class="dz-ch" style="display:none">' + esc(c) + '</span>'; }).join('');
    }).join('') + (cursor ? '<span class="dz-cur"></span>' : '');
  }
  function typeRun(tl, el, words, off, rate) {
    var chs = el.querySelectorAll('.dz-ch'), k = 0;
    words.forEach(function (w, i) {
      var n = w[0].length + (i ? 1 : 0), nx = words[i + 1] ? words[i + 1][1] : w[1] + 0.6;
      var step = Math.min(rate || 0.045, Math.max(0.012, (nx - w[1] - 0.04) / n));
      for (var j = 0; j < n && k < chs.length; j++, k++) tl.set(chs[k], { display: 'inline' }, Math.max(0, w[1] - off + j * step));
    });
  }
  function blink(tl, el, a, b) { if (el) for (var t = a; t < b; t += 0.5) tl.set(el, { opacity: 0 }, t + 0.25).set(el, { opacity: 1 }, t + 0.5); }
  function blurIn(tl, el, at, d, from) {
    if (!el) return;
    tl.fromTo(el, Object.assign({ autoAlpha: 0, filter: 'blur(12px)', y: 18 }, from || {}), { autoAlpha: 1, filter: 'blur(0px)', y: 0, x: 0, scale: 1, duration: d || 0.32, ease: 'power3.out' }, Math.max(0, at));
  }
  // world camera keys, shared by the footage and the graphics drawn around it so both move as one
  // key: {t, s, x, y} sets / tweens the world transform; {b} the blur; d + e = duration + ease of a tween
  function worldKeys(tl, el, keys, off, map, blurEl, blurF) {
    keys.forEach(function (k, i) {
      var at = Math.max(0, k.t - off), v = k.s != null ? map(k) : null;
      if (i === 0) {
        if (v) tl.set(el, Object.assign({ transformOrigin: '0% 0%' }, v), at);
        if (k.b != null && blurEl) tl.set(blurEl, { filter: blurF(k.b) }, at);
        return;
      }
      if (v) tl.to(el, Object.assign({ duration: k.d, ease: k.e || 'none' }, v), at);
      if (k.b != null && blurEl) tl.to(blurEl, { filter: blurF(k.b), duration: k.d, ease: k.e || 'none' }, at);
    });
  }
  function wMap(k) { return { scale: k.s, x: k.x, y: k.y }; }
  function aMap(F) { var sl = F.P[2] / F.crop[2]; return function (k) { var s = k.s * sl; return { scale: s, x: k.x + k.s * F.P[0] - s * F.crop[0], y: k.y + k.s * F.P[1] - s * F.crop[1] }; }; }
  function cz(s, dx, dy) { return { s: s, x: 540 * (1 - s) + (dx || 0), y: 960 * (1 - s) + (dy || 0) }; } // scale about the frame centre
  function K(t, s, dx, dy, d, e, b) { var k = cz(s, dx, dy); k.t = t; if (d) { k.d = d; k.e = e; } if (b != null) k.b = b; return k; }
  function KB(t, b, d, e) { return { t: t, b: b, d: d, e: e }; }

  // the footage shown inside graphics: crop of the source -> rect P [x, y, w] in world coordinates
  var DZ_FRAMES = {
    BP: { crop: [220, 250, 640, 722], P: [262, 502, 496], R: 2, f: 'contrast(1.03)',
      keys: [K(6.45, 1.09, 0, 260, 0, 0, 14), K(6.45, 1, 0, 0, 0.55, 'expo.out', 0), K(7.0, 1.015, 0, -24, 1.33, 'none'),
        K(8.33, 1.06, 0, -24, 0.34, 'power4.inOut'), KB(8.33, 9, 0.17, 'power2.in'), KB(8.5, 0, 0.17, 'power2.out'), K(8.67, 1.075, 0, -40, 2.35, 'none')] },
    WIN: { crop: [160, 390, 820, 600], P: [150, 742, 780], R: 0, f: 'grayscale(1) contrast(1.2) brightness(1.06)',
      keys: [K(17.26, 0.88, 0, 0, 0, 0, 12), K(17.26, 1, 0, 0, 0.45, 'expo.out', 0), K(17.71, 1.03, 0, 0, 1.03, 'none'),
        K(18.74, 1.3, 0, 40, 0.21, 'power3.in'), KB(18.74, 14, 0.21, 'power3.in')] },
    SKY: { crop: [0, 0, 1080, 1920], P: [0, 210, 1080], R: 0, f: 'contrast(1.1) brightness(1.08) saturate(1.05)',
      mask: 'radial-gradient(ellipse 50% 36% at 52% 44%,#000 46%,rgba(0,0,0,0) 100%)',
      keys: [K(18.95, 1.14, 0, 0, 0, 0, 12), K(18.95, 1, 0, 0, 0.45, 'expo.out', 0), K(19.4, 1.035, 0, 0, 1.18, 'none')] },
    FORM: { crop: [300, 210, 480, 1540], P: [300, 210, 480], R: 0, f: 'saturate(0.85) contrast(1.06) brightness(1.04)',
      mask: 'linear-gradient(180deg,#000 80%,rgba(0,0,0,0) 91%)',
      keys: [K(22.78, 1, 0, 0), K(22.78, 1.025, 0, 0, 1.94, 'none')] }
  };
  // the camera on the footage: full shots (s0 -> s1 about E) and shots framed inside graphics
  var DZ_CAMS = [
    { t: 0, m: 'full', s0: 1.0, s1: 1.03, E: DZ_FACE },
    { t: 0.92, m: 'full', s0: 1, s1: 1, E: DZ_FACE, g: 'dossier' },
    { t: 4.36, m: 'full', s0: 1.12, s1: 1.15, E: DZ_FACE },
    { t: 6.45, m: 'frame', fr: 'BP', g: 'blueprint' },
    { t: 11.02, m: 'full', s0: 1.0, s1: 1.02, E: DZ_FACE },
    { t: 12.56, m: 'full', s0: 1.15, s1: 1.17, E: DZ_FACE },
    { t: 13.44, m: 'full', s0: 1, s1: 1, E: DZ_FACE, g: 'collage' },
    { t: 15.14, m: 'full', s0: 1.18, s1: 1.21, E: DZ_FACE },
    { t: 17.26, m: 'frame', fr: 'WIN', g: 'window' },
    { t: 18.95, m: 'frame', fr: 'SKY', g: 'sky' },
    { t: 20.58, m: 'full', s0: 1.12, s1: 1.17, E: DZ_FACE, f: 'grayscale(1) contrast(1.38) brightness(0.9)', g: 'bw' },
    { t: 22.78, m: 'frame', fr: 'FORM', g: 'form' },
    { t: 24.72, m: 'full', s0: 1.0, s1: 1.005, E: DZ_FACE },
    { t: 24.98, m: 'full', s0: 1.12, s1: 1.15, E: DZ_FACE },
    { t: 27.05, m: 'full', s0: 2.0, s1: 2.06, E: [540, 1800], f: 'saturate(1.15) contrast(1.06)', g: 'broll' },
    { t: 28.84, m: 'full', s0: 1.55, s1: 1.6, E: DZ_FACE, f: 'saturate(0.88) contrast(1.1) brightness(0.97) hue-rotate(-6deg)', g: 'broll' },
    { t: 30.45, m: 'full', s0: 1.2, s1: 1.22, E: DZ_FACE },
    { t: 31.95, m: 'full', s0: 1, s1: 1, E: DZ_FACE, g: 'desk' },
    { t: 34.04, m: 'full', s0: 1, s1: 1, E: DZ_FACE, g: 'blinds' },
    { t: 35.25, m: 'full', s0: 1.12, s1: 1.14, E: DZ_FACE }
  ];

  // ---------------------------------------------------------------- the scenes
  var DZ_SCENES = [];
  function scene(id, group, label, start, end, z, html, fn) {
    DZ_SCENES.push({ id: id, group: group, label: label, start: start, dur: +(end - start).toFixed(3), z: z, css: DZ_SCENES.length ? '' : DCSS, html: html,
      fn: function (Q, host) { var tl = gsap.timeline(); fn(Q, tl, host, start); return tl; } });
  }

  // ===== 1. dossier on a wood desk (0.92 - 4.36): typed heading, ID-photo tree, purple stamp, then a close-up that follows the typing
  function idPhoto(r, i) {
    var bg = ['#cfcac0', '#bdb8ae', '#d6d2c9', '#c4c0b6', '#b5b1a8'][i % 5], sk = ['#55524d', '#47443f', '#5e5a54', '#3d3b37'][i % 4];
    var hair = r() > 0.5 ? '<path d="M31 40c0-15 9-24 19-24s19 9 19 24c-4-8-10-11-19-11s-15 3-19 11z" fill="#1f1e1c"/>' : '<path d="M30 46c-2-20 8-31 20-31s23 11 20 31l-4-9c-5-5-11-7-16-7s-12 2-16 7z" fill="#262421"/>';
    return '<svg viewBox="0 0 100 126" preserveAspectRatio="none"><rect width="100" height="126" fill="' + bg + '"/>'
      + '<path d="M10 126c3-26 18-36 40-36s37 10 40 36z" fill="' + sk + '"/><ellipse cx="50" cy="52" rx="17" ry="21" fill="#8d8780"/>' + hair
      + '<rect width="100" height="126" fill="url(#dz-pgrad)"/></svg>';
  }
  (function () {
    var r = rnd(31), ids = '', pos = [[230, 300], [390, 300], [550, 300], [150, 520], [310, 520], [470, 520], [630, 520], [230, 740], [390, 740], [550, 740]];
    pos.forEach(function (p, i) { ids += '<div class="dz-id dz-idp" style="left:' + (p[0] - 50) + 'px;top:' + p[1] + 'px">' + idPhoto(r, i) + '</div>'; });
    var ln = '<svg class="dz-abs dz-tree" width="780" height="1120" style="left:0;top:0" fill="none" stroke="#3f3b36" stroke-width="2.5">'
      + '<path d="M230 426v24H550v-24M390 426v24M390 450v46M150 496H630M150 496v24M310 496v24M470 496v24M630 496v24"/>'
      + '<path d="M310 646v24h160v-24M390 670v46M230 716H550M230 716v24M390 716v24M550 716v24"/>'
      + '<path d="M70 968H700" stroke="#7d3b33" stroke-width="2"/></svg>';
    var stamp = '<div class="dz-abs dz-stamp" style="left:40px;top:640px;width:230px;height:230px;transform:rotate(-14deg)"><svg viewBox="0 0 230 230" width="230" height="230" class="dz-ink">'
      + '<defs><path id="dz-sc" d="M115 115m-82 0a82 82 0 1 1 164 0a82 82 0 1 1-164 0"/></defs>'
      + '<g fill="none" stroke="#6b55b9" stroke-width="5"><circle cx="115" cy="115" r="106"/><circle cx="115" cy="115" r="96" stroke-width="2.5"/><circle cx="115" cy="115" r="58" stroke-width="3"/></g>'
      + '<text font-family=\'"DZ Type",monospace\' font-size="25" fill="#6b55b9" letter-spacing="3"><textPath href="#dz-sc">ADMIRED · 9 OUT OF 10 · STUDENTS ·</textPath></text>'
      + '<text x="115" y="128" text-anchor="middle" font-family=\'"DZ Type",monospace\' font-size="44" fill="#6b55b9">90%</text>'
      + '<text x="115" y="156" text-anchor="middle" font-family=\'"DZ Type",monospace\' font-size="17" fill="#6b55b9" letter-spacing="2">STYLE</text></svg></div>';
    var clip = '<svg class="dz-abs" width="60" height="150" viewBox="0 0 60 150" style="left:36px;top:-46px" fill="none" stroke="#8f9399" stroke-width="5" stroke-linecap="round">'
      + '<path d="M18 120V24a12 12 0 0 1 24 0v88a18 18 0 0 1-36 0V40"/></svg>';
    var w1 = [['MORE', 0.95], ['THAN', 1.06], ['90%', 1.17], ['OF', 1.34], ['MY', 1.64], ['STUDENTS', 1.88]],
      w2 = [['ADMIRE', 2.34], ['ONE', 2.84], ['EDITING', 3.32], ['STYLE', 3.82]];
    var paper = '<div class="dz-paper dz-main" style="left:150px;top:330px;width:780px;height:1120px;transform:rotate(-1.2deg)">'
      + '<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="dz-pgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs></svg>'
      + '<div class="dz-tw" style="left:70px;top:96px"><span class="dz-l1">' + typeHtml(w1, '', false) + '</span></div>'
      + '<div class="dz-tw" style="left:70px;top:146px"><span class="dz-l2">' + typeHtml(w2, '', false) + '</span><span class="dz-cur dz-c2"></span><span class="dz-blank"></span></div>'
      + ln + ids + stamp
      + '<div class="dz-tw" style="left:70px;top:985px;font-size:19px;line-height:1.45;color:#3a3733">case file no. 090 &nbsp;/&nbsp; the one editing style<br>nine out of ten students admire</div>'
      + clip + '</div>';
    var html = '<div class="dz-full" style="background-image:' + woodSvg(3, '#4f3626', [0.13, 0.075, 0.04]) + '"></div><div class="dz-world">'
      + '<div class="dz-paper is--under" style="left:178px;top:356px;width:760px;height:1100px;transform:rotate(3.2deg)"></div>'
      + '<div class="dz-paper is--under" style="left:140px;top:346px;width:780px;height:1110px;transform:rotate(-3.4deg)"></div>'
      + paper + '</div><div class="dz-vig"></div>';
    scene('dossier', 'dossier', 'Paper dossier on a wood desk', 0.92, 4.36, 6, html, function (Q, tl, host, off) {
      var w = Q('.dz-world');
      tl.set(w, { transformOrigin: '0% 0%' }, 0);
      tl.fromTo(w, Object.assign(wMap(cz(1.3, 0, 60)), { filter: 'blur(16px)' }), Object.assign(wMap(cz(1.12, 0, -20)), { filter: 'blur(0px)', duration: 0.42, ease: 'expo.out' }), 0);
      tl.to(w, Object.assign(wMap(cz(1.16, 0, -26)), { duration: 2.8 - 1.34, ease: 'none' }), 0.42);
      // close-up on the heading: the camera rides along the second line as it types
      tl.set(w, { scale: 2.15, x: 80 - 2.15 * 226, y: 690 - 2.15 * 488 }, 2.8 - off);
      tl.fromTo(w, { filter: 'blur(10px)' }, { filter: 'blur(0px)', duration: 0.16, ease: 'power2.out' }, 2.8 - off);
      tl.to(w, { x: 80 - 2.15 * 300, y: 690 - 2.15 * 500, duration: 4.36 - 2.8, ease: 'none' }, 2.8 - off);
      typeRun(tl, Q('.dz-l1'), w1, off, 0.04); typeRun(tl, Q('.dz-l2'), w2, off, 0.05);
      blink(tl, Q('.dz-c2'), 0, 4.36 - off);
      host.querySelectorAll('.dz-idp').forEach(function (p, i) {
        tl.fromTo(p, { autoAlpha: 0, y: -14, rotation: (i % 2 ? 3 : -3) }, { autoAlpha: 1, y: 0, rotation: 0, duration: 0.16, ease: 'power3.out' }, 1.34 - off + i * 0.055);
      });
      tl.fromTo(Q('.dz-tree'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 1.3 - off);
      tl.fromTo(Q('.dz-stamp'), { autoAlpha: 0, scale: 1.9, rotation: -30 }, { autoAlpha: 0.9, scale: 1, rotation: -14, duration: 0.13, ease: 'power4.in' }, 2.34 - off - 0.13);
      tl.to(Q('.dz-main'), { x: 3, y: 4, duration: 0.05, yoyo: true, repeat: 1 }, 2.34 - off);
    });
  })();

  // ===== 2. blueprint board (6.45 - 11.02): headline + label box, graph-paper sheet with a polaroid of the live footage
  (function () {
    var F = DZ_FRAMES.BP, bio = [['STYLE:', 8.4], ['MINIMAL', 8.6], ['+', 8.75], ['LUXURIOUS', 8.85]], bio2 = [['FORMAT:', 9.5], ['LONG-FORM', 9.6], ['VIDEO', 9.95]],
      bio3 = [['ADMIRED', 10.05], ['BY:', 10.2], ['9', 10.3], ['IN', 10.35], ['10', 10.42], ['STUDENTS', 10.5]];
    var holes = ''; for (var i = 0; i < 16; i++) holes += '<div class="dz-hole" style="top:' + (40 + i * 70) + 'px"></div>';
    var bg = '<div class="dz-world"><div class="dz-bp"></div>'
      + '<div class="dz-sheet" style="left:96px;top:410px;width:830px;height:1140px;transform:rotate(-3deg);filter:brightness(.9)"></div>'
      + '<div class="dz-sheet" style="left:120px;top:390px;width:800px;height:1150px;transform:rotate(1.2deg)">' + holes
      + '<div class="dz-tw" style="left:90px;top:800px;font-size:27px;line-height:1.6;color:#23272e"><div class="dz-b1">' + typeHtml(bio) + '</div><div class="dz-b2">' + typeHtml(bio2) + '</div><div class="dz-b3">' + typeHtml(bio3) + '</div></div></div>'
      + '<div class="dz-pola" style="left:230px;top:470px;width:560px;height:690px"><i style="left:32px;top:32px;width:496px;height:560px"></i>'
      + '<div class="dz-tw" style="left:0;width:560px;text-align:center;top:612px;font-size:30px;color:#2a2a2a">SUBJECT: THE STYLE</div></div></div>';
    scene('bpbg', 'blueprint', 'Blueprint board with a polaroid', 6.45, 11.02, 0, bg, function (Q, tl, host, off) {
      var w = Q('.dz-world');
      worldKeys(tl, w, F.keys, off, wMap, w, function (b) { return 'blur(' + b + 'px)'; });
      typeRun(tl, Q('.dz-b1'), bio, off, 0.03); typeRun(tl, Q('.dz-b2'), bio2, off, 0.03); typeRun(tl, Q('.dz-b3'), bio3, off, 0.03);
    });
    var clip = '<svg class="dz-abs" width="170" height="190" viewBox="0 0 170 190" style="left:170px;top:368px;filter:drop-shadow(0 10px 10px rgba(0,0,0,.45))">'
      + '<path d="M52 104L40 18Q39 8 49 8h14Q72 8 72 18l-4 86M118 104l12-86q1-10-9-10h-14q-9 0-9 10l4 86" fill="none" stroke="#c9cdd2" stroke-width="7" stroke-linecap="round"/>'
      + '<path d="M50 18h20M100 18h20" stroke="#fff" stroke-width="2" opacity=".7"/>'
      + '<path d="M22 100h126l-12 82H34z" fill="#121214"/><path d="M22 100h126l-3 16H25z" fill="#3b3b40"/><path d="M40 122h90" stroke="#2c2c31" stroke-width="3"/></svg>';
    var bot = [['IMAN', 8.36], ['GADZHI\'S', 9.04]], bot2 = [['LONG-FORM', 9.5], ['EDITING', 10.02], ['STYLE', 10.42]];
    var ov = '<div class="dz-world">'
      + '<div class="dz-head dz-mh" style="left:0;width:1080px;text-align:center;top:58px">MINIMAL</div>'
      + '<div class="dz-label dz-lb" style="left:520px;top:328px">&amp; LUXURIOUS</div>' + clip
      + '<div class="dz-twl" style="left:56px;top:1585px"><div class="dz-o1">' + typeHtml(bot) + '</div><div class="dz-o2">' + typeHtml(bot2, '', false) + '<span class="dz-cur dz-oc"></span></div></div></div>';
    scene('bpov', 'blueprint', 'Blueprint board with a polaroid', 6.45, 11.02, 5, ov, function (Q, tl, host, off) {
      var w = Q('.dz-world');
      worldKeys(tl, w, F.keys, off, wMap, w, function (b) { return 'blur(' + b + 'px)'; });
      var mh = Q('.dz-mh');
      tl.fromTo(mh, { autoAlpha: 0, y: -60, scaleY: 1.3, transformOrigin: '50% 0%' }, { autoAlpha: 1, y: 0, scaleY: 1, duration: 0.42, ease: 'expo.out' }, 6.94 - off - 0.05);
      tl.fromTo(Q('.dz-lb'), { autoAlpha: 0, scaleX: 0, transformOrigin: '0% 50%' }, { autoAlpha: 1, scaleX: 1, duration: 0.3, ease: 'expo.out' }, 7.3 - off);
      typeRun(tl, Q('.dz-o1'), bot, off, 0.05); typeRun(tl, Q('.dz-o2'), bot2, off, 0.05);
      blink(tl, Q('.dz-oc'), 8.3 - off, 11.02 - off);
      tl.set(Q('.dz-oc'), { opacity: 0 }, 0); tl.set(Q('.dz-oc'), { opacity: 1 }, 8.3 - off);
    });
  })();

  // ===== 3. collage on dark planks (13.44 - 15.14): stills of the shoot cut in, one big word at a time
  (function () {
    var tiles = [['c1', 40, 110, 430, 13.44], ['c4', 18, 640, 350, 13.52], ['c2', 560, 70, 520, 13.6], ['c6', 70, 1235, 390, 13.7],
      ['c3', 420, 520, 640, 13.86], ['c5', 590, 1300, 470, 14.02], ['c7', 430, 1580, 360, 14.38]];
    var words = [['IS', 13.44], ['WHAT', 13.64], ['ACTUALLY', 13.86], ['AMAZES', 14.38], ['ME.', 14.8]];
    var h = '<div class="dz-full" style="background-image:repeating-linear-gradient(90deg,rgba(0,0,0,0) 0 214px,rgba(0,0,0,.45) 214px 218px),' + woodSvg(11, '#3e2a1e', [0.1, 0.06, 0.03]).slice(0) + '"></div><div class="dz-world">'
      + tiles.map(function (t) { return '<img class="dz-tile" alt="" src="' + IMG + t[0] + '.jpg" style="left:' + t[1] + 'px;top:' + t[2] + 'px;width:' + t[3] + 'px">'; }).join('')
      + words.map(function (w, i) { return '<div class="dz-big" data-start="' + (w[1] - 13.44).toFixed(2) + '" data-duration="' + ((words[i + 1] ? words[i + 1][1] : 15.14) - w[1]).toFixed(2) + '" style="top:905px">' + w[0] + '</div>'; }).join('')
      + '</div>';
    scene('collage', 'collage', 'Photo collage with big words', 13.44, 15.14, 6, h, function (Q, tl, host, off) {
      var w = Q('.dz-world');
      tl.set(w, { transformOrigin: '50% 50%' }, 0);
      tl.fromTo(w, { scale: 1.06, filter: 'blur(10px)' }, { scale: 1.0, filter: 'blur(0px)', duration: 0.3, ease: 'expo.out' }, 0);
      tl.to(w, { scale: 1.035, y: -20, duration: 1.4, ease: 'none' }, 0.3);
      host.querySelectorAll('.dz-tile').forEach(function (el, i) {
        tl.fromTo(el, { autoAlpha: 0, y: 36, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.2, ease: 'power3.out' }, tiles[i][4] - off);
      });
      host.querySelectorAll('.dz-big').forEach(function (el) { tl.fromTo(el, { scale: 1.12 }, { scale: 1, duration: 0.16, ease: 'power3.out' }, parseFloat(el.getAttribute('data-start'))); });
    });
  })();

  // pixel clouds on a tiny canvas, blown up (window + sky beats)
  function skyCanvas(el, seed) {
    if (!el || !el.getContext) return;
    var W = 74, H = 116, c = el.getContext('2d'), r = rnd(seed), g = [], gx = 12, gy = 19, x, y;
    for (y = 0; y <= gy; y++) { g[y] = []; for (x = 0; x <= gx; x++) g[y][x] = r(); }
    function vn(px, py, sx, sy) { var fx = px / W * sx, fy = py / H * sy, ix = Math.floor(fx) % gx, iy = Math.floor(fy) % gy, tx = fx - Math.floor(fx), ty = fy - Math.floor(fy);
      tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      var a = g[iy][ix], b = g[iy][ix + 1], cc = g[iy + 1][ix], d = g[iy + 1][ix + 1]; return a + (b - a) * tx + (cc - a) * ty + (a - b - cc + d) * tx * ty; }
    var im = c.createImageData(W, H);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var n = vn(x, y, 6, 9) * 0.6 + vn(x * 2.3 + 7, y * 2.3 + 3, 6, 9) * 0.3 + r() * 0.1, k = Math.max(0, Math.min(1, (n - 0.42) / 0.3)), i = (y * W + x) * 4;
      im.data[i] = 78 + (240 - 78) * k; im.data[i + 1] = 140 + (246 - 140) * k; im.data[i + 2] = 186 + (250 - 186) * k; im.data[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  }
  function star(x, y, s, cls) {
    return '<svg class="dz-abs ' + cls + '" width="' + s + '" height="' + s + '" viewBox="0 0 100 100" style="left:' + x + 'px;top:' + y + 'px;overflow:visible">'
      + '<path d="M50 0L58 34 90 12 66 42 100 50 66 58 90 88 58 66 50 100 42 66 10 88 34 58 0 50 34 42 10 12 42 34z" fill="#4a3cf0"/></svg>';
  }

  // ===== 4. retro app window on pixel clouds (17.26 - 18.95): the footage in black and white, the line typed in the field
  (function () {
    var F = DZ_FRAMES.WIN, fw = [['these', 17.26], ['animations', 17.52], ['which', 18.18], ['scream', 18.54]];
    var bg = '<canvas class="dz-sky" width="74" height="116"></canvas><div class="dz-world">'
      + '<div class="dz-win" style="left:120px;top:420px;width:840px;height:1060px">'
      + '<div class="dz-tb"><svg width="26" height="26" viewBox="0 0 26 26" style="margin-right:10px"><rect width="26" height="26" rx="6" fill="#d6c8ff"/><path d="M8 7v12l11-6z" fill="#3b2ca8"/></svg>animations.exe<b><i></i><i></i><i></i></b></div>'
      + '<div class="dz-menu">File Edit View Options Help</div>'
      + '<div class="dz-abs" style="left:24px;top:104px;width:118px;height:118px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 3px #fff,0 0 0 5px #6d6d6d"><img alt="" src="' + IMG + 'd4.jpg" style="width:160px;margin:-8px 0 0 -22px;filter:grayscale(1) contrast(1.1)"></div>'
      + '<div class="dz-abs" style="left:176px;top:118px;display:flex;gap:44px;font:500 26px/1.15 ' + GROT + ';color:#222;text-align:center"><div><b style="font-weight:800;font-size:34px">1</b><br>style</div><div><b style="font-weight:800;font-size:34px">3</b><br>pillars</div><div><b style="font-weight:800;font-size:34px">90%</b><br>admire</div></div>'
      + '<div class="dz-btn" style="left:176px;top:192px;width:520px;height:40px;font:500 24px/40px ' + GROT + ';text-align:center;color:#222">+ Follow</div>'
      + '<div class="dz-inset" style="left:24px;top:246px;width:792px;height:62px"></div>'
      + '<div class="dz-field" style="left:42px;top:258px"><span class="dz-fl">' + typeHtml(fw) + '</span><span class="dz-cur dz-fc"></span></div>'
      + '<div class="dz-inset" style="left:24px;top:316px;width:792px;height:592px;background:#151515"></div>'
      + '<div class="dz-abs" style="left:792px;top:322px;width:20px;height:580px;background:#dcdcdc"><div class="dz-btn" style="left:0;top:40px;width:20px;height:120px"></div></div>'
      + [0, 1, 2, 3, 4].map(function (i) { return '<div class="dz-btn" style="left:' + (24 + i * 160) + 'px;top:928px;width:150px;height:96px"></div>'; }).join('')
      + '</div></div>';
    scene('winbg', 'window', 'Retro app window on pixel clouds', 17.26, 18.95, 0, bg, function (Q, tl, host, off) {
      skyCanvas(Q('.dz-sky'), 77);
      var w = Q('.dz-world');
      worldKeys(tl, w, F.keys, off, wMap, w, function (b) { return 'blur(' + b + 'px)'; });
      tl.fromTo(Q('.dz-sky'), { scale: 1.08 }, { scale: 1, duration: 1.69, ease: 'power2.out' }, 0);
      typeRun(tl, Q('.dz-fl'), fw, off, 0.04); blink(tl, Q('.dz-fc'), 0, 1.69);
    });
    var ov = '<div class="dz-world">' + star(860, 690, 120, 'dz-st1') + star(110, 1150, 96, 'dz-st2') + '</div>';
    scene('winov', 'window', 'Retro app window on pixel clouds', 17.26, 18.95, 5, ov, function (Q, tl, host, off) {
      var w = Q('.dz-world');
      worldKeys(tl, w, F.keys, off, wMap, w, function (b) { return 'blur(' + b + 'px)'; });
      [['.dz-st1', 17.52], ['.dz-st2', 18.18]].forEach(function (s) {
        tl.fromTo(Q(s[0]), { autoAlpha: 0, scale: 0.2, rotation: -40 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.3, ease: 'back.out(2.4)' }, s[1] - off);
        tl.to(Q(s[0]), { rotation: 25, duration: 1.2, ease: 'none' }, s[1] - off + 0.3);
      });
    });
  })();

  // ===== 5. stacked headline on clouds over a hill, the footage double-exposed (18.95 - 20.58)
  (function () {
    var F = DZ_FRAMES.SKY;
    var bg = '<canvas class="dz-sky" width="74" height="116"></canvas><div class="dz-world">'
      + '<svg class="dz-abs" width="1400" height="760" viewBox="0 0 1400 760" style="left:-160px;top:1260px"><defs><linearGradient id="dz-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fae3a"/><stop offset=".5" stop-color="#4f7d22"/><stop offset="1" stop-color="#2d4d12"/></linearGradient>'
      + '<linearGradient id="dz-hill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9cc44e"/><stop offset="1" stop-color="#3f6a1a"/></linearGradient></defs>'
      + '<path d="M0 260C260 120 520 90 800 170S1250 250 1400 160V760H0z" fill="url(#dz-hill)"/><path d="M0 420C330 300 640 330 900 400S1260 470 1400 420V760H0z" fill="url(#dz-hill2)" opacity=".9"/></svg></div>';
    scene('skybg', 'sky', 'Stacked headline on clouds', 18.95, 20.58, 0, bg, function (Q, tl, host, off) {
      skyCanvas(Q('.dz-sky'), 501);
      var w = Q('.dz-world');
      worldKeys(tl, w, F.keys, off, wMap, w, function (b) { return 'blur(' + b + 'px)'; });
      tl.fromTo(Q('.dz-sky'), { scale: 1.1 }, { scale: 1.0, duration: 1.63, ease: 'power2.out' }, 0);
    });
    var ov = '<div class="dz-world"><div class="dz-hv dz-h1" style="top:236px;font-size:74px"><span class="dz-hvt">WHICH SCREAM</span></div><div class="dz-hv dz-h2" style="top:300px;font-size:236px"><span class="dz-hvt">LUXURY</span></div>'
      + '<div class="dz-hv" style="top:512px;font-size:112px"><span class="dz-h3a" style="display:inline-block"><span class="dz-hvt">&amp;</span></span> <span class="dz-h3b" style="display:inline-block"><span class="dz-hvt">MINIMALISM</span></span></div></div>';
    scene('skyov', 'sky', 'Stacked headline on clouds', 18.95, 20.58, 5, ov, function (Q, tl, host, off) {
      blurIn(tl, Q('.dz-h1'), 0, 0.3, { y: -20 });
      blurIn(tl, Q('.dz-h2'), 19.0 - off, 0.36, { scale: 1.25, y: 0, filter: 'blur(18px)' });
      blurIn(tl, Q('.dz-h3a'), 19.5 - off, 0.25, { y: 20 });
      blurIn(tl, Q('.dz-h3b'), 19.88 - off, 0.3, { y: 20 });
      tl.fromTo(Q('.dz-world'), { y: 0 }, { y: -18, duration: 1.63, ease: 'none' }, 0);
    });
  })();

  // ===== 6. black & white punch-in with a huge word and black caption boxes (20.58 - 22.78)
  (function () {
    var l1 = [['And', 21.06], ['the', 21.78]], l3 = [['of', 22.44], ['this', 22.58]];
    var h = '<div class="dz-abs dz-gen" style="left:-24px;top:70px;font:500 318px/1 ' + GROT + ';letter-spacing:-0.06em;color:#f2f2f2;white-space:nowrap;opacity:.94">genius.</div>'
      + '<div class="dz-bx" style="top:1010px"><span class="dz-ln dz-x1">' + typeHtml(l1) + '</span><br>'
      + '<span class="dz-ln dz-x2"><span class="dz-hl dz-g">genius</span><span class="dz-x2b">' + typeHtml([[' part', 22.16]]) + '</span></span><br>'
      + '<span class="dz-ln dz-x3">' + typeHtml(l3) + '</span></div>';
    scene('bw', 'bw', 'Black and white punch-in with caption boxes', 20.58, 22.78, 5, h, function (Q, tl, host, off) {
      tl.fromTo(Q('.dz-gen'), { autoAlpha: 0, x: 80, filter: 'blur(20px)' }, { autoAlpha: 0.94, x: 0, filter: 'blur(0px)', duration: 0.5, ease: 'expo.out' }, 21.9 - off);
      tl.to(Q('.dz-gen'), { x: -40, duration: 22.78 - 21.9 - 0.5, ease: 'none' }, 21.9 - off + 0.5);
      tl.set(Q('.dz-x1'), { autoAlpha: 0 }, 0).set(Q('.dz-x1'), { autoAlpha: 1 }, 21.06 - off);
      typeRun(tl, Q('.dz-x1'), l1, off, 0.04);
      tl.set(Q('.dz-x2'), { autoAlpha: 0 }, 0).set(Q('.dz-x2'), { autoAlpha: 1 }, 21.9 - off);
      tl.fromTo(Q('.dz-g'), { scaleX: 0.2, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.14, ease: 'power3.out' }, 21.9 - off);
      typeRun(tl, Q('.dz-x2b'), [[' part', 22.16]], off, 0.04);
      tl.set(Q('.dz-x3'), { autoAlpha: 0 }, 0).set(Q('.dz-x3'), { autoAlpha: 1 }, 22.44 - off);
      typeRun(tl, Q('.dz-x3'), l3, off, 0.03);
    });
  })();

  // ===== 7. typed question sheet with the footage in a column, black caption boxes (22.78 - 24.72)
  (function () {
    var F = DZ_FRAMES.FORM;
    var QL = [['01', 'WHAT MAKES AN EDIT\nFEEL PREMIUM?'], ['03', 'WHERE DOES THE EYE\nGO FIRST?'], ['05', 'WHY DOES SLOW MOTION\nFEEL EXPENSIVE?'], ['07', 'HOW MUCH EMPTY SPACE\nIS ENOUGH?'], ['09', 'WHAT DO YOU\nCUT FIRST?'], ['11', 'WHEN SHOULD THE\nMUSIC DROP?']],
      QR = [['02', 'WHICH FONT\nSAYS LUXURY?'], ['04', 'HOW LONG SHOULD\nA TITLE HOLD?'], ['06', 'WHEN DOES A\nTRANSITION HELP?'], ['08', 'WHAT DOES THE\nSOUND ADD?'], ['10', 'IS IT THE IDEA OR\nTHE EXECUTION?'], ['12', 'WHO IS IT\nREALLY FOR?']];
    function col(list, x) { return list.map(function (q, i) { return '<div class="dz-q" style="left:' + x + 'px;top:' + (150 + i * 290) + 'px">QUESTION ' + q[0] + ' OF 12\n' + q[1] + '</div>'; }).join(''); }
    var bg = '<div class="dz-full" style="background:radial-gradient(90% 70% at 50% 40%,#eeefef,#d3d6d8)"><div class="dz-full" style="background-image:' + PAPER + ';opacity:.5"></div></div>'
      + '<div class="dz-world">' + col(QL, 36) + col(QR, 640) + '</div>';
    scene('formbg', 'form', 'Typed question sheet', 22.78, 24.72, 0, bg, function (Q, tl, host, off) {
      var w = Q('.dz-world');
      worldKeys(tl, w, F.keys, off, wMap);
      host.querySelectorAll('.dz-q').forEach(function (q, i) { tl.fromTo(q, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.02 + (i % 6) * 0.04 + (i > 5 ? 0.02 : 0)); });
    });
    var l1 = [['is', 22.78], ['actually', 23.16]];
    var ov = '<div class="dz-bx" style="top:770px"><span class="dz-ln">' + typeHtml(l1) + '</span><br><span class="dz-ln dz-y2">' + typeHtml([['the', 23.8]]) + '<span class="dz-hl dz-ex">execution.</span></span></div>'
      + '<div class="dz-bar dz-gb1" style="left:250px;top:1290px;width:830px;height:120px;background:#1c1d20"></div>'
      + '<div class="dz-bar dz-gb2" style="left:330px;top:1320px;width:420px;height:70px;-webkit-backdrop-filter:blur(8px) brightness(1.6) saturate(1.4);backdrop-filter:blur(8px) brightness(1.6) saturate(1.4);background:rgba(160,190,255,.25)"></div>';
    scene('formov', 'form', 'Typed question sheet', 22.78, 24.72, 5, ov, function (Q, tl, host, off) {
      typeRun(tl, host.querySelector('.dz-ln'), l1, off, 0.035);
      tl.set(Q('.dz-y2'), { autoAlpha: 0 }, 0).set(Q('.dz-y2'), { autoAlpha: 1 }, 23.8 - off);
      typeRun(tl, Q('.dz-y2'), [['the', 23.8]], off, 0.03);
      tl.set(Q('.dz-ex'), { autoAlpha: 0 }, 0);
      tl.fromTo(Q('.dz-ex'), { autoAlpha: 1, scaleX: 0.15, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.14, ease: 'power3.out' }, 24.14 - off);
      [['.dz-gb1', 23.2, 0.1], ['.dz-gb2', 23.24, 0.08]].forEach(function (g) { tl.set(Q(g[0]), { autoAlpha: 0 }, 0).set(Q(g[0]), { autoAlpha: 1, x: 0 }, g[1] - off).set(Q(g[0]), { x: -40 }, g[1] - off + 0.04).set(Q(g[0]), { autoAlpha: 0 }, g[1] - off + g[2]); });
    });
  })();

  // ===== 8. b-roll style punch-ins with stacked heavy words (27.05 - 30.45)
  (function () {
    var A = [['EDITORS COMBINE', 27.1, 58, 236], ['CREATIVE', 27.76, 128, 296], ['IDEAS', 28.34, 250, 412]],
      B = [['AND', 28.84, 58, 1030], ['ADVANCED', 29.4, 128, 1090], ['VISUALS', 29.98, 236, 1200]];
    function stack(list, align, cls) {
      return list.map(function (w) { return '<div class="dz-hv ' + cls + '" data-t="' + w[1] + '" style="top:' + w[3] + 'px;font-size:' + w[2] + 'px;text-align:' + align + ';' + (align === 'left' ? 'left:54px' : 'left:auto;right:54px') + ';width:auto"><span class="dz-hvt">' + w[0] + '</span></div>'; }).join('');
    }
    var h = '<div class="dz-sa">' + stack(A, 'left', 'dz-wa') + '</div><div class="dz-sb">' + stack(B, 'right', 'dz-wb') + '</div>';
    scene('broll', 'broll', 'B-roll punch-ins with stacked words', 27.05, 30.45, 5, h, function (Q, tl, host, off) {
      tl.set(Q('.dz-sa'), { autoAlpha: 1 }, 0).set(Q('.dz-sa'), { autoAlpha: 0 }, 28.84 - off);
      tl.set(Q('.dz-sb'), { autoAlpha: 0 }, 0).set(Q('.dz-sb'), { autoAlpha: 1 }, 28.84 - off);
      host.querySelectorAll('.dz-hv').forEach(function (el) { blurIn(tl, el, parseFloat(el.getAttribute('data-t')) - off, 0.28, { scale: 1.18, y: 0, filter: 'blur(16px)' }); });
    });
  })();

  // ===== 9. retro desktop (31.95 - 34.6): windows of stills pop up, the line types across the sky
  (function () {
    var wins = [['d1', 'edit_01.mp4', 60, 640, 32.06], ['d2', 'edit_02.mp4', 520, 600, 32.4], ['d3', 'edit_03.mp4', 150, 1000, 32.92], ['d4', 'final_cut.mp4', 560, 1060, 33.3]];
    function win(w) {
      return '<div class="dz-win dz-dw" data-t="' + w[4] + '" style="left:' + w[2] + 'px;top:' + w[3] + 'px;width:470px;height:432px"><div class="dz-tb" style="height:36px;font-size:21px">' + w[1] + '<b><i style="width:24px;height:22px"></i><i style="width:24px;height:22px"></i></b></div>'
        + '<div class="dz-menu" style="top:48px;font-size:19px;word-spacing:14px">File Edit View Help</div>'
        + '<img alt="" src="' + IMG + w[0] + '.jpg" style="position:absolute;left:12px;top:78px;width:446px;height:300px;object-fit:cover;box-shadow:inset 0 0 0 2px #6d6d6d">'
        + '<div class="dz-abs" style="left:14px;top:392px;font:500 19px/1 ' + GROT + ';color:#222">1 object(s)</div></div>';
    }
    var icons = [['My Edits', '#f2c94c', 150], ['Projects', '#f2c94c', 300], ['Notes', '#ffffff', 450], ['Recycle Bin', '#cfd8dc', 600]];
    var h = '<div class="dz-full"><div class="dz-dsky"></div>'
      + '<svg class="dz-abs" width="1300" height="900" viewBox="0 0 1300 900" style="left:-110px;top:1080px"><defs><linearGradient id="dz-dh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc23f"/><stop offset=".45" stop-color="#4f8a1e"/><stop offset="1" stop-color="#2b5a10"/></linearGradient></defs>'
      + '<path d="M0 300C300 120 620 70 900 150S1200 260 1300 230V900H0z" fill="url(#dz-dh)"/></svg>'
      + icons.map(function (c) { return '<div class="dz-icon" style="top:' + c[2] + 'px"><svg width="64" height="56" viewBox="0 0 64 56"><path d="M2 8h22l6 6h32v40H2z" fill="' + c[1] + '" stroke="#5a4a12" stroke-width="2"/></svg><br>' + c[0] + '</div>'; }).join('')
      + '<div class="dz-world">'
      + '<div class="dz-dt dz-g1" style="top:258px;font-size:46px;letter-spacing:.02em;color:rgba(255,255,255,.8);text-shadow:0 2px 8px rgba(0,30,60,.4);font-weight:800">' + typeHtml([['AND', 32.2], ['THAT', 32.24], ['IS', 32.5], ['HOW', 32.72]]) + '</div>'
      + '<div class="dz-dt dz-v1" style="top:326px;font-size:84px">' + typeHtml([['VIRAL', 32.92], ['SHORT-FORM', 33.3]]) + '</div>'
      + '<div class="dz-dt dz-v2" style="top:416px;font-size:176px">' + typeHtml([['EDITS', 33.82]]) + '</div>'
      + wins.map(win).join('') + '</div>'
      + '<div class="dz-task"><div class="dz-btn" style="position:relative;height:46px;padding:0 18px;display:flex;align-items:center;gap:10px;font-size:26px"><svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="11" fill="#2f5ea8"/><path d="M8 13h10M13 8v10" stroke="#fff" stroke-width="3"/></svg>Start</div>'
      + '<div style="margin-left:auto;font:500 24px/1 ' + GROT + ';padding:12px 18px;box-shadow:inset 2px 2px 0 #6d6d6d,inset -2px -2px 0 #fff">8:52 PM</div></div></div>';
    scene('desk', 'desk', 'Retro desktop with pop-up windows', 31.95, 34.6, 6, h, function (Q, tl, host, off) {
      var w = Q('.dz-world');
      tl.set(w, { transformOrigin: '50% 40%' }, 0);
      tl.fromTo(host.firstChild, { filter: 'blur(14px)', scale: 1.08 }, { filter: 'blur(0px)', scale: 1, duration: 0.34, ease: 'expo.out' }, 0);
      tl.to(w, { scale: 1.04, duration: 2.6, ease: 'none' }, 0);
      host.querySelectorAll('.dz-dw').forEach(function (el) {
        tl.fromTo(el, { autoAlpha: 0, scale: 0.86, y: 30 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.18, ease: 'back.out(1.6)' }, parseFloat(el.getAttribute('data-t')) - off);
      });
      typeRun(tl, Q('.dz-g1'), [['AND', 32.2], ['THAT', 32.24], ['IS', 32.5], ['HOW', 32.72]], off, 0.03);
      typeRun(tl, Q('.dz-v1'), [['VIRAL', 32.92], ['SHORT-FORM', 33.3]], off, 0.04);
      typeRun(tl, Q('.dz-v2'), [['EDITS', 33.82]], off, 0.04);
    });
  })();

  // ===== 10. venetian blinds close, embossed words (34.0 - 35.25)
  (function () {
    var sl = ''; for (var i = 0; i < 24; i++) sl += '<div class="dz-slat" style="top:' + (i * 80) + 'px"></div>';
    var h = '<div class="dz-full">' + sl + '<div class="dz-world"><div class="dz-bt dz-b1" style="top:770px">ARE CREATED</div><div class="dz-bt dz-b2" style="top:900px;font-size:210px">USING</div></div>'
      + '<div class="dz-task" style="opacity:.9"><div class="dz-btn" style="position:relative;height:46px;padding:0 18px;display:flex;align-items:center;font-size:26px">Start</div><div style="margin-left:auto;font:500 24px/1 ' + GROT + ';padding:12px 18px">8:52 PM</div></div></div>';
    scene('blinds', 'blinds', 'Venetian blinds with embossed words', 34.0, 35.25, 7, h, function (Q, tl, host, off) {
      host.querySelectorAll('.dz-slat').forEach(function (s, i) { tl.fromTo(s, { scaleY: 0 }, { scaleY: 1, duration: 0.22, ease: 'power2.out' }, i * 0.011); });
      tl.fromTo(Q('.dz-task'), { autoAlpha: 0 }, { autoAlpha: 0.9, duration: 0.01 }, 0);
      blurIn(tl, Q('.dz-b1'), 34.32 - off, 0.3, { scale: 1.1, y: 0 });
      blurIn(tl, Q('.dz-b2'), 34.7 - off, 0.32, { scale: 1.14, y: 0 });
      tl.fromTo(Q('.dz-world'), { scale: 1 }, { scale: 1.05, duration: 1.25, ease: 'none', transformOrigin: '50% 50%' }, 0);
    });
  })();

  // ===== film grain over the graphics
  (function () {
    var R = [[0.92, 4.36], [6.45, 11.02], [13.44, 15.14], [17.26, 20.58], [22.78, 24.72], [31.95, 35.25]];
    var h = R.map(function (r) { return '<div class="dz-full" data-start="' + r[0] + '" data-duration="' + (r[1] - r[0]).toFixed(2) + '"><div class="dz-grain"></div></div>'; }).join('');
    scene('grain', 'grain', 'Film grain on the graphics', 0, DUR, 14, h, function (Q, tl, host) {
      host.style.mixBlendMode = 'overlay';  // blend the whole layer with the picture below it
      var g = host.querySelectorAll('.dz-grain'), r = rnd(5);
      for (var t = 0; t < DUR; t += 1 / 12) { var p = Math.floor(r() * 300) + 'px ' + Math.floor(r() * 300) + 'px'; g.forEach(function (el) { tl.set(el, { backgroundPosition: p }, t); }); }
    });
  })();

  // ===== slice-glitch cuts: bars of the next shot's colours and smeared slices for two frames each
  var DZ_CUTS = [[0.92, ['#5a3e2a', '#e9e5dc', '#2a1d14']], [4.36, ['#2b3a55', '#c08a4a', '#0e0f12']], [6.45, ['#33536d', '#e6e6e6', '#2c3f94']],
    [11.02, ['#c08a4a', '#2b3a55', '#0e0f12']], [13.44, ['#3e2a1e', '#b9bcd4', '#d6d2c9']], [15.14, ['#2b3a55', '#a98a6a', '#0e0f12']],
    [17.26, ['#8fc0dc', '#c3c3c3', '#0d0b6b']], [20.58, ['#0c0c0c', '#D5C3AD', '#555']], [24.72, ['#2b3a55', '#c08a4a', '#e9eaea']],
    [27.05, ['#d02ad8', '#2be0ff', '#1b2233']], [30.45, ['#2b3a55', '#c08a4a', '#0e0f12']], [31.95, ['#3d93c4', '#8fc23f', '#c3c3c3']], [35.25, ['#2b3a55', '#c08a4a', '#4c6c7f']]];
  (function () {
    var r = rnd(97), h = '';
    DZ_CUTS.forEach(function (c) {
      [[-0.067, 0.067], [0, 0.067]].forEach(function (ph, j) {
        h += '<div class="dz-gset" data-start="' + Math.max(0, c[0] + ph[0]).toFixed(3) + '" data-duration="' + ph[1] + '">';
        var n = 2 + Math.floor(r() * 2);
        for (var i = 0; i < n; i++) {
          var y = Math.floor(r() * 1700), hh = 50 + Math.floor(r() * 130), x = Math.floor(r() * 600) - 120, w = 300 + Math.floor(r() * 760), k = Math.floor(r() * 3), sty;
          if (k === 0) sty = 'background:linear-gradient(90deg,' + c[1][0] + ',' + c[1][1] + ' 60%,' + c[1][0] + ');filter:blur(1.5px)';
          else if (k === 1) sty = 'background:rgba(255,255,255,.06);-webkit-backdrop-filter:blur(9px) brightness(1.35) saturate(1.4);backdrop-filter:blur(9px) brightness(1.35) saturate(1.4)';
          else sty = 'background:' + c[1][2] + ';opacity:.92';
          h += '<div class="dz-bar" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + hh + 'px;' + sty + '"></div>';
        }
        h += '</div>';
      });
    });
    scene('glitch', 'glitch', 'Slice-glitch cuts', 0, DUR, 16, h, function () {});
  })();

  // ===== pixel mosaic: the black & white shot breaks into blocks, the sheet's column builds back up out of blocks
  (function () {
    scene('pix', 'glitch', 'Slice-glitch cuts', 22.6, 23.08, 15, '<canvas class="dz-pix" width="1080" height="1920"></canvas>', function (Q, tl, host, off) {
      var cv = Q('.dz-pix'), cx = cv.getContext('2d'), sm = document.createElement('canvas'), sx = sm.getContext('2d');
      var vid = host.closest('.ve-stage') && host.closest('.ve-stage').querySelector('#ve-aroll');
      var last = null;
      if (vid && !vid.__dzPix) { vid.__dzPix = 1; vid.addEventListener('seeked', function () { if (vid.__dzLast && getComputedStyle(vid.__dzHost).visibility !== 'hidden') vid.__dzLast(); }); }
      if (vid) vid.__dzHost = host;
      function draw(cols, src, dst, filt) {
        if (!vid) return;
        vid.__dzLast = function () { draw(cols, src, dst, filt); };
        var rows = Math.max(2, Math.round(cols * dst[3] / dst[2]));
        sm.width = cols; sm.height = rows;
        try { sx.filter = filt; sx.drawImage(vid, src[0], src[1], src[2], src[3], 0, 0, cols, rows); } catch (e) { return; }
        cx.clearRect(0, 0, 1080, 1920); cx.imageSmoothingEnabled = false; cx.drawImage(sm, 0, 0, cols, rows, dst[0], dst[1], dst[2], dst[3]);
      }
      var s = 1.16, E = DZ_FACE, A = [E[0] - E[0] / s, E[1] - E[1] / s, 1080 / s, 1920 / s];
      var st = { p: 0 };
      tl.fromTo(st, { p: 0 }, { p: 1, duration: 0.18, ease: 'none', onUpdate: function () { draw(Math.round(54 - st.p * 40), A, [0, 0, 1080, 1920], 'grayscale(1) contrast(1.38) brightness(0.9)'); } }, 0);
      var st2 = { p: 0 }, Fm = DZ_FRAMES.FORM;
      tl.fromTo(st2, { p: 0 }, { p: 1, duration: 0.3, ease: 'power1.in', onUpdate: function () { draw(Math.round(7 + st2.p * 42), Fm.crop, [Fm.P[0], Fm.P[1], Fm.P[2], Fm.crop[3]], 'saturate(0.85) contrast(1.06)'); } }, 22.78 - off);
    });
  })();

  // ===== two-font captions on the talking head: small sans words build the line, the key words land in a lavender italic serif
  var DZ_CAPS = [
    [0.0, 0.92, 948, [[['More', 0.0, 'c'], ['than', 0.32, 'c'], ['90%', 0.58, 'c']]]],
    [4.36, 6.45, 952, [[['so', 4.4, 's'], ['which', 4.78, 's']], [['one', 5.36, 'v'], ['is', 5.6, 'v'], ['it?', 5.8, 'v']]]],
    [11.02, 12.56, 990, [[['But', 11.4, 's'], ['the', 11.82, 's'], ['secrets', 12.18, 'v']]]],
    [12.56, 13.44, 990, [[['behind', 12.56, 's'], ['this', 12.96, 's'], ['style', 13.16, 'v']]]],
    [15.14, 17.26, 962, [[['You', 15.24, 's'], ['see,', 15.38, 's'], ['one', 15.78, 's'], ['of', 15.94, 's'], ['its', 16.1, 's']], [['core', 16.24, 'v'], ['pillars', 16.56, 'v']], [['is', 16.96, 's']]]],
    [24.72, 27.05, 952, [[['By', 24.72, 's'], ['utilizing', 25.3, 's']], [['editing', 25.82, 'v'], ['programs,', 26.24, 'v']]]],
    [30.45, 31.95, 960, [[['to', 30.52, 's'], ['create', 30.94, 's']], [['magic.', 31.32, 'v']]]],
    [35.25, DUR, 952, [[['using', 35.25, 's']], [['Premiere', 35.28, 'v'], ['Pro.', 35.62, 'v']]]]
  ];
  (function () {
    var h = DZ_CAPS.map(function (c) {
      return '<div class="dz-cb" data-start="' + c[0] + '" data-duration="' + (c[1] - c[0]).toFixed(2) + '" style="top:' + c[2] + 'px">'
        + c[3].map(function (row, ri) {
          var big = row.some(function (w) { return w[2] !== 's'; });
          return '<div class="dz-row' + (ri ? (big ? ' is--v' : ' is--s2') : '') + '">' + row.map(function (w) { return w[2] === 'v' ? '<span class="dz-w dz-vw" data-t="' + w[1] + '"><span class="dz-vv"><span class="dz-v">' + esc(w[0]) + '</span></span></span>' : '<span class="dz-w dz-' + w[2] + '" data-t="' + w[1] + '">' + esc(w[0]) + '</span>'; }).join('') + '</div>';
        }).join('') + '</div>';
    }).join('');
    DZ_SCENES.push({ id: 'cap', label: 'Captions', cap: true, start: 0, dur: DUR, z: 20, css: '', html: h, fn: function (Q, host) {
      var tl = gsap.timeline();
      host.querySelectorAll('.dz-w').forEach(function (w) {
        var t = parseFloat(w.getAttribute('data-t')), big = !w.classList.contains('dz-s');
        tl.fromTo(w, { autoAlpha: 0, filter: 'blur(' + (big ? 14 : 9) + 'px)', y: big ? 26 : 14, scale: big ? 0.94 : 1 },
          { autoAlpha: 1, filter: 'blur(0px)', y: 0, scale: 1, duration: big ? 0.42 : 0.3, ease: 'power3.out' }, Math.max(0, t - 0.04));
      });
      return tl;
    } });
  })();

  // ===== sound
  var DZ_SFX = [];
  function sfx(src, at, vol, dur, fade) { DZ_SFX.push({ src: src, at: Math.max(0, +at.toFixed(3)), vol: vol, dur: dur || null, fade: fade || 0 }); }
  DZ_CUTS.forEach(function (c, i) { sfx('glitch-' + (i % 3 + 1) + '.mp3', c[0] - 0.07, 0.1, 0.45, 0.2); });
  sfx('whoosh-short.mp3', 0.84, 0.12); sfx('impact-bass-2.mp3', 2.3, 0.16, 1.2, 0.6); sfx('pop.mp3', 2.34, 0.1); sfx('whoosh-short.mp3', 2.74, 0.08);
  sfx('whoosh-short.mp3', 6.38, 0.12); sfx('whoosh.mp3', 6.9, 0.08, 0.6, 0.25); sfx('pop.mp3', 7.3, 0.09); sfx('whoosh.mp3', 8.28, 0.1, 0.6, 0.25);
  [13.44, 13.52, 13.6, 13.7, 13.86, 14.02, 14.38].forEach(function (t) { sfx('pop.mp3', t, 0.05); });
  sfx('whoosh-short.mp3', 17.2, 0.12); sfx('pop.mp3', 17.52, 0.07); sfx('pop.mp3', 18.18, 0.07); sfx('whoosh.mp3', 18.72, 0.11, 0.6, 0.25);
  sfx('impact-bass-1.mp3', 19.0, 0.14, 1.2, 0.6); sfx('pop.mp3', 19.88, 0.08);
  sfx('whoosh-cinematic.mp3', 20.5, 0.12, 1.4, 0.6); sfx('glitch-2.mp3', 22.62, 0.14, 0.5, 0.2); sfx('pop.mp3', 24.14, 0.1);
  sfx('whoosh-short.mp3', 27.72, 0.08); sfx('impact-bass-1.mp3', 28.34, 0.1, 1, 0.5); sfx('whoosh-short.mp3', 29.36, 0.08); sfx('impact-bass-1.mp3', 29.98, 0.1, 1, 0.5);
  [32.06, 32.4, 32.92, 33.3].forEach(function (t) { sfx('pop.mp3', t, 0.07); });
  sfx('whoosh.mp3', 33.96, 0.13, 0.8, 0.3); sfx('impact-bass-2.mp3', 34.7, 0.1, 1, 0.5);
  DZ_SFX.sort(function (a, b) { return a.at - b.at; });

  var SCENES = DZ_SCENES;
  var SFX = DZ_SFX;
  var CUTS = [];
  ACCENT = '#a99cf2';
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
    var P = S.push / 100, wrap = slot.querySelector('#ve-aroll-wrap');
    var GR = 'brightness(1.03) contrast(1.05) saturate(0.97)', NOCLIP = 'inset(0px 0px 0px 0px round 0px)';
    function sc(s) { return 1 + (s - 1) * P; }
    // camera: origin 0 0; the point E stays put while the scale changes
    function cam(s, E) { return { x: E[0] - s * E[0], y: E[1] - s * E[1], scale: s }; }
    master.set(wrap, { transformOrigin: '0% 0%', mixBlendMode: 'normal' }, 0);
    // a graphic switched off in Customise hands its time back to the plain talking head
    var cams = DZ_CAMS.map(function (c) { return c.g && S.off[c.g] ? { t: c.t, m: 'full', s0: 1, s1: 1.02, E: DZ_FACE } : c; });
    cams.forEach(function (c, i) {
      var end = cams[i + 1] ? cams[i + 1].t : DUR, d = end - c.t;
      if (c.m === 'full') {
        master.set(wrap, { mixBlendMode: 'normal' }, c.t);
        master.set(aroll, { filter: GR + ' ' + (c.f || '') + ' blur(0px)', clipPath: NOCLIP, webkitMaskImage: 'none', maskImage: 'none' }, c.t);
        master.fromTo(wrap, cam(sc(c.s0), c.E), Object.assign(cam(sc(c.s1), c.E), { duration: d, ease: 'none', immediateRender: false }), c.t);
        return;
      }
      // framed: the footage sits inside a graphic (polaroid, app window, sheet) and rides the graphic's own camera keys
      var F = DZ_FRAMES[c.fr], k = F.crop, sl = F.P[2] / k[2];
      var clip = 'inset(' + k[1] + 'px ' + (SW - k[0] - k[2]) + 'px ' + (SH - k[1] - k[3]) + 'px ' + k[0] + 'px round ' + (F.R / sl).toFixed(2) + 'px)';
      master.set(wrap, { mixBlendMode: F.blend || 'normal' }, c.t);
      master.set(aroll, { clipPath: clip, webkitMaskImage: F.mask || 'none', maskImage: F.mask || 'none', filter: GR + ' ' + (F.f || '') + ' blur(0px)' }, c.t);
      worldKeys(master, wrap, F.keys, 0, aMap(F), aroll, function (b) { return GR + ' ' + (F.f || '') + ' blur(' + b + 'px)'; });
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
    document.fonts && document.fonts.load('italic 400 120px "DZ Serif"').then(function () { render(); });
    render();
  }

  function init() { document.querySelectorAll('[data-reel="' + ID + '"]:not([data-reel-init])').forEach(build); }
  window.anvReels = window.anvReels || {};
  window.anvReels[ID] = { init: init };
  init();
})();
