/* Anvora live reel edit: the raw clip plays in the page and GSAP edits it in real time.
   A master GSAP timeline is driven by the video's own clock: titles, cards, canvas backgrounds,
   punch-ins, the grade, a cutout layer for words behind the head and Web Audio sound hits.
   A Customise panel changes the edit live: colour, grade, captions, motion, timing, sound and shots. */
(function () {
  var BASE = '/videos/reel-edit/';
  var ID = 'gls';
  var BADGE = 'Edited live with GSAP';
  var DUR = 14.0;
  var SW = 1080, SH = 1920;
  var SRC = (window.VE_SRC_OVERRIDE || {})['gls'] || 'raw.mp4', STREAM = false;
  var ACCENT = { red: '#e3121b', ism: '#1d3cc0', doc: '#ff5a36', min: '#f5b82e', kal: '#e3141b', gls: '#8b6cf0', prc: '#8b6cf0' }[ID] || '#e3121b';
  var VEBG;
  function VEC(el) { var c = el.getContext('2d'); c.scale(el.width / SW, el.height / SH); return c; }
    // ===== Glass & clay edit: paper cards floating in the room, a zoom-out into a framed clip on a light canvas,
  // a 3D purple cursor, a push back through the frame, frosted glass panels with purple icons, a neon outline frame
  // with light streaks, a wall of clay tiles, and small sentence captions. Stage is 1080x1920. =====
  var GP = '#8b6cf0', GPD = '#5d34e6', GPL = '#c9b9fa';
  var GSANS = "'VE Inter',Inter,Arial,sans-serif";
  function gCursor(w) {
    return '<svg class="gl-cur" width="' + w + '" height="' + w + '" viewBox="0 0 120 120" style="overflow:visible">'
      + '<defs><linearGradient id="glcg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a88cff"/><stop offset=".55" stop-color="#7448f5"/><stop offset="1" stop-color="#5a2fe0"/></linearGradient></defs>'
      + '<path d="M14 10 112 48Q118 51 112 54L66 66 54 112Q51 118 48 112L10 14Q8 8 14 10Z" transform="translate(5 8)" fill="#3d1aa8" opacity=".9"/>'
      + '<path d="M14 10 112 48Q118 51 112 54L66 66 54 112Q51 118 48 112L10 14Q8 8 14 10Z" fill="url(#glcg)"/>'
      + '<path d="M16 15 104 49" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
  }
  var GICON = {
    person: '<circle cx="50" cy="36" r="15" fill="#fff"/><path d="M24 78c3-16 13-24 26-24s23 8 26 24z" fill="#fff"/>',
    star: '<path d="M50 18l9.5 19.5 21.5 3-15.5 15 3.7 21.4L50 66.8 30.8 76.9l3.7-21.4L19 40.5l21.5-3z" fill="#fff"/>',
    target: '<circle cx="50" cy="50" r="27" fill="none" stroke="#fff" stroke-width="7"/><circle cx="50" cy="50" r="10" fill="#fff"/>'
  };
  function gIcon(n) {
    return '<div class="gl-ic"><svg viewBox="0 0 100 100" width="118" height="118"><rect x="6" y="12" width="88" height="86" rx="22" fill="#5b35d6"/>'
      + '<rect x="6" y="4" width="88" height="86" rx="22" fill="url(#glig)"/>' + GICON[n] + '</svg></div>';
  }
  function gSpiral(n) { var h = ''; for (var i = 0; i < n; i++) h += '<i style="top:' + (26 + i * 26) + 'px"></i>'; return '<div class="gl-spiral">' + h + '</div>'; }

  var GCSS = [
    '.ve-stage.is--raw #ve-aroll{clip-path:none!important}',
    '.ve-stage.is--raw .gl-ring{display:none!important}',
    '.gl-ring{position:absolute;box-sizing:border-box;border:0 solid #fbfbfd;z-index:2;pointer-events:none;visibility:hidden;box-shadow:inset 0 0 0 1px rgba(0,0,0,.04)}',
    '.gl-full{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden}',
    // light canvas with soft diagonal light rays
    '.gl-canvas{background:radial-gradient(120% 80% at 30% 20%,#f1f0f4 0%,#e6e5ea 55%,#dcdbe1 100%)}',
    '.gl-rays{position:absolute;inset:-200px;background:linear-gradient(118deg,rgba(255,255,255,0) 24%,rgba(255,255,255,.65) 31%,rgba(255,255,255,0) 39%,rgba(255,255,255,0) 52%,rgba(255,255,255,.45) 58%,rgba(255,255,255,0) 65%)}',
    '.gl-shadow{position:absolute;border-radius:40px;box-shadow:0 50px 90px -10px rgba(40,30,80,.32),0 16px 30px rgba(40,30,80,.12)}',
    // big title words behind the head
    '.gl-big{position:absolute;font:700 96px/1 ' + GSANS + ';letter-spacing:-0.045em;color:#fff;white-space:nowrap;text-shadow:0 6px 40px rgba(0,0,0,.25)}',
    '.gl-thin{position:absolute;font:400 54px/1 ' + GSANS + ';letter-spacing:-0.02em;color:#fff;white-space:nowrap;text-shadow:0 4px 24px rgba(0,0,0,.3)}',
    // paper cards
    '.gl-paper{position:absolute;background:linear-gradient(158deg,#ffffff 0%,#f6f5f9 60%,#e9e8ee 100%);border-radius:9px 9px 28px 9px/9px 9px 12px 9px;box-shadow:0 26px 40px -16px rgba(20,12,50,.55),0 2px 4px rgba(0,0,0,.08);color:#2a2830;font-family:' + GSANS + '}',
    '.gl-paper small{display:block;font:400 19px/1.25 ' + GSANS + ';color:#9a97a3;letter-spacing:-0.01em}',
    '.gl-paper b{display:block;font:400 33px/1.15 ' + GSANS + ';letter-spacing:-0.03em;color:#2a2830}',
    '.gl-paper p{margin:0;font:400 17px/1.45 ' + GSANS + ';color:#5d5a66}',
    '.gl-tab{position:absolute;left:24px;top:-10px;width:40px;height:22px;border-radius:4px;background:linear-gradient(180deg,#a98ef8,#8463ee)}',
    '.gl-sw{display:inline-block;width:58px;height:58px;border-radius:9px;margin-right:16px;box-shadow:inset 0 -3px 0 rgba(0,0,0,.08)}',
    '.gl-spiral{position:absolute;left:-14px;top:0;bottom:0;width:30px}',
    '.gl-spiral i{position:absolute;left:0;width:30px;height:9px;border-radius:5px;background:linear-gradient(90deg,#7d5be9,#b29cfa)}',
    '.gl-q{display:inline-grid;place-items:center;width:46px;height:46px;border-radius:9px;background:linear-gradient(160deg,#a68cf8,#7b58ee);color:#fff;font:700 22px/1 ' + GSANS + ';vertical-align:middle;margin-right:14px}',
    // canvas words, keys
    '.gl-cw{position:absolute;font:400 62px/1 ' + GSANS + ';letter-spacing:-0.03em;color:#fff;white-space:nowrap;text-shadow:0 4px 30px rgba(0,0,0,.25)}',
    '.gl-huge{font-size:230px;letter-spacing:-0.05em}',
    '.gl-dark{position:absolute;font:400 60px/1 ' + GSANS + ';letter-spacing:-0.03em;color:#1d1c21;white-space:nowrap}',
    '.gl-key{position:absolute;height:40px;border-radius:7px;box-shadow:inset 0 -3px 0 rgba(60,30,160,.12)}',
    '.gl-cur{position:absolute;left:0;top:0;filter:drop-shadow(0 18px 22px rgba(60,20,160,.35))}',
    // frosted glass
    '.gl-glass{position:absolute;background:linear-gradient(135deg,rgba(255,255,255,.34),rgba(255,255,255,.12));-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);border:1.5px solid rgba(255,255,255,.55);border-radius:20px;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 20px 50px -20px rgba(0,0,0,.35);color:#fff;font-family:' + GSANS + '}',
    '.gl-ic{position:relative;width:118px;height:118px;filter:drop-shadow(0 10px 14px rgba(70,30,180,.35))}',
    '.gl-il{font:400 27px/1.2 ' + GSANS + ';letter-spacing:-0.02em;color:#fff;text-align:center;margin-top:12px;white-space:nowrap;text-shadow:0 1px 6px rgba(0,0,0,.25)}',
    '.gl-slot{position:absolute;top:44px;width:200px;display:flex;flex-direction:column;align-items:center}',
    '.gl-ch{display:flex;align-items:center;gap:16px;padding:22px 22px 14px;font:400 32px/1.1 ' + GSANS + ';letter-spacing:-0.03em}',
    '.gl-av{flex:none;width:54px;height:54px;border-radius:50%;background:linear-gradient(160deg,#efe9ff,#c4b2fb);display:grid;place-items:center}',
    '.gl-bub{margin:0 22px 12px;padding:13px 18px;border-radius:12px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.3);font:400 25px/1.2 ' + GSANS + ';letter-spacing:-0.02em;display:inline-block}',
    '.gl-days{display:flex;justify-content:space-between;padding:6px 22px 22px}',
    '.gl-days div{text-align:center;font:400 19px/1.5 ' + GSANS + ';color:rgba(255,255,255,.85)}',
    '.gl-days b{display:block;font:400 26px/1.3 ' + GSANS + ';color:#fff}',
    // neon outline frame + streaks
    '.gl-neon{position:absolute;border:7px solid #a58bff;border-radius:8px;box-shadow:0 0 22px rgba(150,110,255,.75),inset 0 0 18px rgba(150,110,255,.45)}',
    '.gl-neon__bar{position:absolute;left:-7px;right:-7px;top:-7px;height:30px;background:#a58bff;border-radius:6px 6px 0 0;font:700 15px/30px ' + GSANS + ';letter-spacing:.32em;color:#fff;text-align:center}',
    '.gl-streak{position:absolute;height:16px;border-radius:9px;background:linear-gradient(90deg,#cbb9ff,#a993ff);box-shadow:0 0 18px rgba(170,140,255,.9),0 0 4px #fff}',
    '.gl-orb{position:absolute;width:30px;height:30px;border-radius:50%;background:#fff;box-shadow:0 0 22px 6px rgba(255,255,255,.85)}',
    // clay tiles
    '.gl-tile{position:absolute;width:150px;height:150px;border-radius:24px;background:linear-gradient(150deg,#f4f3f7 0%,#dedde3 100%);box-shadow:0 7px 0 #c9c8cf,16px 22px 26px rgba(50,40,80,.28)}',
    '.gl-tile i{position:absolute;inset:0;border-radius:24px;background:linear-gradient(150deg,#ab93fb 0%,#8a6af2 55%,#7656ea 100%);opacity:0}',
    '.gl-tile em{position:absolute;inset:0;border-radius:24px;background:radial-gradient(60% 60% at 40% 35%,rgba(255,255,255,.75),rgba(255,255,255,0));opacity:0}',
    '.gl-tt{position:absolute;left:0;width:1080px;text-align:center;color:#7652e8;white-space:nowrap}',
    // captions: a short sentence, small, centred low
    '.gl-cap{position:absolute;left:0;top:1655px;width:1080px;text-align:center;font:400 48px/1.2 ' + GSANS + ';letter-spacing:-0.02em;color:#fff;-webkit-text-stroke:.6px #fff;white-space:nowrap;text-shadow:0 2px 14px rgba(0,0,0,.45)}'
  ].join('\n');

  // ---- paper cards around the speaker (element coords of the clip; they ride the camera with it)
  var CARDS_HTML = '<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="glig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a4ff"/><stop offset="1" stop-color="#8462f0"/></linearGradient></defs></svg>'
    + '<div class="gl-paper gl-c" data-r="18,-5" style="left:52px;top:300px;width:200px;height:176px;padding:20px 22px"><div class="gl-tab"></div><small>Font · Display</small><div style="font:400 84px/1 ' + GSANS + ';letter-spacing:-0.04em;margin-top:8px">Aa</div></div>'
    + '<div class="gl-paper gl-c" data-r="22,3" style="left:26px;top:600px;width:290px;height:108px;padding:24px 22px"><span class="gl-sw" style="background:#9b7df3"></span><span class="gl-sw" style="background:#cdbdfb"></span><span class="gl-sw" style="background:#f1eff5;margin:0"></span></div>'
    + '<div class="gl-paper gl-c" data-r="16,-7" style="left:40px;top:1000px;width:320px;height:360px;padding:30px 28px 0 40px">' + gSpiral(12) + '<small>Reading list</small><b>Jason Pargin</b><p style="margin-top:8px">Author</p><p style="margin-top:22px;color:#2a2830">On heroes</p><p>Ch. 5 · The price</p><p>Ch. 6 · One thing</p></div>'
    + '<div class="gl-paper gl-c" data-r="-20,6" style="left:800px;top:250px;width:230px;height:190px;padding:28px 22px"><div class="gl-tab" style="width:60px"></div><small>Quote · draft 2</small><p style="margin-top:10px;color:#2a2830">“Accept that all of your heroes are full of it.”</p></div>'
    + '<div class="gl-paper gl-c" data-r="-24,-3" style="left:780px;top:640px;width:285px;height:104px;padding:28px 20px;font:400 25px/1.1 ' + GSANS + ';letter-spacing:-0.02em;white-space:nowrap"><span class="gl-q">Q</span>Heroes ≠ gods</div>'
    + '<div class="gl-paper gl-c" data-r="-14,5" style="left:700px;top:1090px;width:330px;height:360px;padding:32px 28px 0 40px">' + gSpiral(12) + '<small>Note · v5</small><b>Heroes, honestly</b><p style="margin-top:14px">Regular people.</p><p>Good at one thing.</p><p>Paid for it with everything else.</p></div>';

  // ---- canvas words, keys and cursor (stage coords)
  var KEYS = [[150, 0, 150, 2], [312, 0, 96, 1], [420, 0, 70, 0], [502, 0, 150, 2], [664, 0, 120, 1], [796, 0, 134, 2],
    [176, 1, 64, 0], [252, 1, 160, 2], [424, 1, 106, 1], [542, 1, 92, 1], [646, 1, 60, 0], [718, 1, 160, 2], [890, 1, 40, 1],
    [150, 2, 130, 2], [292, 2, 80, 1], [384, 2, 54, 0], [484, 2, 190, 2], [686, 2, 92, 1], [790, 2, 60, 0], [862, 2, 68, 2]];
  var KCOL = ['#ddd4fc', '#c4b3fa', '#9d80f6'];
  var FRAME_HTML = '<div class="gl-cw gl-w1" style="left:150px;top:1310px">full of</div>'
    + '<div class="gl-cw gl-huge gl-w2" style="left:0;width:1080px;text-align:center;top:1385px">SH<span style="color:' + GPL + '">*</span>T</div>'
    + '<div class="gl-sq" style="position:absolute;inset:0">'
    + '<div class="gl-dark gl-w3" style="left:150px;top:360px">Your heroes</div>'
    + '<div class="gl-dark gl-w4" style="right:150px;top:360px">aren’t gods</div>'
    + KEYS.map(function (k) { return '<div class="gl-key" style="left:' + k[0] + 'px;top:' + (1500 + k[1] * 54) + 'px;width:' + k[2] + 'px;background:' + KCOL[k[3]] + '"></div>'; }).join('')
    + '<div class="gl-curw" style="position:absolute;left:0;top:0">' + gCursor(150) + '</div></div>';

  // ---- glass strip with icons (close-up, 5.0-7.68)
  var SLOTS = [['person', 'Regular person'], ['star', 'Particularly good'], ['target', 'One thing']];
  var GLASS_HTML = '<div class="gl-strip" style="position:absolute;left:70px;top:1130px;width:1080px;height:300px">'
    + '<div class="gl-glass" style="position:absolute;inset:0;border-radius:22px 0 0 22px;border-right:0"></div>'
    + SLOTS.map(function (s, i) { return '<div class="gl-slot" style="left:' + (40 + i * 250) + 'px">' + gIcon(s[0]) + '<div class="gl-il">' + s[1] + '</div></div>'; }).join('')
    + '</div><div class="gl-curw" style="position:absolute;left:0;top:0">' + gCursor(120) + '</div>';

  // ---- wide shot glass cards (7.68-9.95)
  var BUBS = [['Friends?', 0.58], ['Sleep?', 0.82], ['Weekends?', 1.06], ['???', 1.68]];
  var WIDE_HTML = '<div class="gl-glass gl-left" style="left:22px;top:300px;width:300px;padding-bottom:10px">'
    + '<div class="gl-ch"><div class="gl-av"><svg viewBox="0 0 100 100" width="34" height="34">' + GICON.person.replace(/#fff/g, '#7b58ee') + '</svg></div>Everything<br>else</div>'
    + BUBS.map(function (b) { return '<div><span class="gl-bub" data-t="' + b[1] + '">' + b[0] + '</span></div>'; }).join('') + '</div>'
    + '<div class="gl-glass gl-right" style="left:772px;top:330px;width:290px">'
    + '<div style="display:flex;justify-content:space-between;padding:22px 22px 0;font:400 19px/1.2 ' + GSANS + ';color:rgba(255,255,255,.85)"><span>Free time</span><span>0 days left</span></div>'
    + '<div style="padding:8px 22px 14px;font:400 32px/1.15 ' + GSANS + ';letter-spacing:-0.03em">This week</div>'
    + '<div class="gl-days">' + [['Mon', 8], ['Tue', 9], ['Wed', 10], ['Thu', 11], ['Fri', 12]].map(function (d) { return '<div>' + d[0] + '<b>' + d[1] + '</b></div>'; }).join('') + '</div></div>';

  // ---- neon frame + streaks (close-up 2, 9.95-12.2)
  var PRICE_HTML = '<div class="gl-neon" style="left:846px;top:520px;width:200px;height:290px"><div class="gl-neon__bar">PRICE</div></div>'
    + [[60, 1280, 260, -14], [520, 1170, 230, -14], [700, 980, 200, -14], [180, 1460, 180, -14]].map(function (s) {
      return '<div class="gl-streak" style="left:' + s[0] + 'px;top:' + s[1] + 'px;width:' + s[2] + 'px;transform:rotate(' + s[3] + 'deg)"></div>';
    }).join('') + '<div class="gl-orb" style="left:600px;top:1100px"></div>';

  // ---- clay tile wall (12.2-14): a ring of tiles round the line
  var TILE_POS = [];
  for (var r = 0; r < 9; r++) for (var c = 0; c < 6; c++) {
    var ring = r === 0 || r === 8 || c === 0 || c === 5 || ((r === 1 || r === 7) && (c === 1 || c === 4)) || ((c === 1 || c === 4) && (r === 2 || r === 6));
    if (ring) TILE_POS.push([55 + c * 164, 229 + r * 164]);
  }
  var KEEP = [5, 20];
  var TILES_HTML = '<div class="gl-full gl-canvas"><div class="gl-rays"></div>'
    + TILE_POS.map(function (p) { return '<div class="gl-tile" style="left:' + p[0] + 'px;top:' + p[1] + 'px"><i></i><em></em></div>'; }).join('')
    + '<div class="gl-tt gl-t1" style="top:880px;font:700 66px/1.15 ' + GSANS + ';letter-spacing:-0.04em">most people</div>'
    + '<div class="gl-tt gl-t2" style="top:962px;font:400 58px/1.15 ' + GSANS + ';letter-spacing:-0.03em;color:#8a6cf0">wouldn’t pay it.</div></div>';

  // ---- captions: short sentence chunks; none while a canvas or a title is on screen
  var GCAPS = [[1.78, 2.84, 'Accept that all of your heroes'], [5.0, 5.94, 'they’re just regular people'], [5.94, 7.16, 'who got particularly good'],
    [7.16, 7.68, 'at one thing'], [7.68, 8.26, 'by sacrificing'], [8.26, 9.95, 'literally everything else.'], [9.95, 10.94, 'That’s the price'], [10.94, 12.2, 'that you pay for success,']];
  var gCapHtml = GCAPS.map(function (c) { return '<div class="gl-cap" data-start="' + c[0] + '" data-duration="' + (c[1] - c[0]).toFixed(2) + '">' + c[2] + '</div>'; }).join('');

  function gBlurIn(tl, el, at, d) { tl.fromTo(el, { autoAlpha: 0, filter: 'blur(14px)', scale: 1.06 }, { autoAlpha: 1, filter: 'blur(0px)', scale: 1, duration: d || 0.3, ease: 'power3.out' }, at); }

  var GLS_SCENES = [
    { id: 'canvas', label: 'Zoom-out to a framed clip on a light canvas', start: 2.84, dur: 2.16, z: 0, css: GCSS,
      html: '<div class="gl-full gl-canvas"><div class="gl-rays"></div>'
        + '<div class="gl-shadow" data-start="0.3" data-duration="0.72" style="left:118px;top:205px;width:844px;height:1500px"></div>'
        + '<div class="gl-shadow" data-start="1.02" data-duration="0.92" style="left:160px;top:480px;width:760px;height:955px;border-radius:28px"></div></div>',
      fn: function (Q) { var tl = gsap.timeline(); tl.fromTo(Q('.gl-rays'), { x: -60 }, { x: 60, duration: 1.94, ease: 'none' }, 0); return tl; } },
    { id: 'title', label: 'Big words behind the head', start: 0, dur: 1.72, z: 3, css: '',
      html: '<div class="gl-big gl-b1" style="left:40px;top:745px">Jason</div><div class="gl-big gl-b2" style="right:34px;top:745px">Pargin</div><div class="gl-thin gl-b3" style="left:44px;top:858px">says</div>',
      fn: function (Q) {
        var tl = gsap.timeline();
        gBlurIn(tl, Q('.gl-b1'), 0.45, 0.32); gBlurIn(tl, Q('.gl-b2'), 0.6, 0.32); gBlurIn(tl, Q('.gl-b3'), 0.84, 0.28);
        tl.to([Q('.gl-b1'), Q('.gl-b2'), Q('.gl-b3')], { autoAlpha: 0, filter: 'blur(12px)', duration: 0.2, ease: 'power2.in' }, 1.5);
        return tl;
      } },
    { id: 'cards', label: 'Paper cards floating in the room', start: 1.6, dur: 2.26, z: 9, css: '', html: CARDS_HTML,
      fn: function (Q) {
        var tl = gsap.timeline(), host = Q('.gl-c').parentNode;
        host.querySelectorAll('.gl-c').forEach(function (el, i) {
          var r = el.getAttribute('data-r').split(',').map(Number), left = parseFloat(el.style.left) < 540;
          gsap.set(el, { transformPerspective: 1100, rotationY: r[0], rotation: r[1] });
          tl.fromTo(el, { autoAlpha: 0, x: left ? -360 : 360, y: 220, rotation: r[1] + (left ? -38 : 38), rotationY: r[0] * 3, rotationX: 40, scale: 0.55 },
            { autoAlpha: 1, x: 0, y: 0, rotation: r[1], rotationY: r[0], rotationX: 0, scale: 1, duration: 0.7, ease: 'expo.out' }, 0.02 + [0, 2, 4, 1, 3, 5][i] * 0.05);
          tl.to(el, { y: (i % 2 ? 7 : -7), rotationX: (i % 2 ? 4 : -4), duration: 0.75, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0.72);
        });
        return tl;
      } },
    { id: 'frame', label: 'Canvas words, keys and 3D cursor', start: 2.84, dur: 2.16, z: 10, css: '', html: FRAME_HTML,
      fn: function (Q) {
        var tl = gsap.timeline(), host = Q('.gl-sq').parentNode;
        gBlurIn(tl, Q('.gl-w1'), 0.16, 0.3);
        gBlurIn(tl, Q('.gl-w2'), 0.44, 0.34);
        tl.set([Q('.gl-w1'), Q('.gl-w2')], { autoAlpha: 0 }, 1.02);
        tl.set(Q('.gl-sq'), { autoAlpha: 0 }, 0); tl.set(Q('.gl-sq'), { autoAlpha: 1 }, 1.02);
        gBlurIn(tl, Q('.gl-w3'), 1.16, 0.28); gBlurIn(tl, Q('.gl-w4'), 1.52, 0.28);
        // keys type in, not in order
        host.querySelectorAll('.gl-key').forEach(function (k, i) {
          tl.fromTo(k, { autoAlpha: 0, y: 10, scale: 0.8 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.18, ease: 'back.out(2)' }, 1.08 + ((i * 7) % 20) * 0.034);
        });
        // the cursor flies in, clicks on "gods", then everything rushes past as the camera pushes through the frame
        var cw = Q('.gl-curw');
        tl.fromTo(cw, { x: -220, y: 260, rotation: -30, scale: 1.4, autoAlpha: 0 }, { x: 830, y: 1330, rotation: 0, scale: 1, autoAlpha: 1, duration: 0.62, ease: 'expo.out' }, 1.06);
        tl.to(cw, { x: 790, y: 1250, duration: 0.3, ease: 'power2.inOut' }, 1.5);
        tl.to(cw, { scale: 0.82, duration: 0.07, ease: 'power2.out', yoyo: true, repeat: 1 }, 1.8);
        tl.to(Q('.gl-sq'), { scale: 1.7, autoAlpha: 0, filter: 'blur(10px)', transformOrigin: '540px 957px', duration: 0.22, ease: 'power3.in' }, 1.94);
        return tl;
      } },
    { id: 'glass', label: 'Glass panel: the cursor drops in icons', start: 5.0, dur: 2.68, z: 9, css: '', html: GLASS_HTML,
      fn: function (Q) {
        var tl = gsap.timeline(), host = Q('.gl-strip').parentNode, slots = host.querySelectorAll('.gl-slot'), cw = Q('.gl-curw');
        gsap.set(Q('.gl-strip'), { transformPerspective: 1400, rotationY: -24, rotationX: 6, transformOrigin: '0% 50%' });
        tl.fromTo(Q('.gl-strip'), { x: 700, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out' }, 0);
        var at = [0.18, 1.5, 2.22];
        slots.forEach(function (s, i) {
          var ic = s.querySelector('.gl-ic'), lb = s.querySelector('.gl-il');
          tl.fromTo(ic, { autoAlpha: 0, y: -90, scale: 0.6 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)' }, at[i]);
          tl.fromTo(lb, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.25 }, at[i] + 0.12);
        });
        // the cursor carries each icon to its slot (strip is tilted, so slots sit at these stage points)
        var P = [[150, 1290], [372, 1300], [578, 1308]];
        tl.fromTo(cw, { x: -200, y: 1500, autoAlpha: 0 }, { x: P[0][0], y: P[0][1], autoAlpha: 1, duration: 0.4, ease: 'expo.out' }, 0);
        tl.to(cw, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, at[0] + 0.12);
        tl.to(cw, { x: P[1][0], y: P[1][1], duration: 0.42, ease: 'power3.inOut' }, at[1] - 0.36);
        tl.to(cw, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, at[1] + 0.12);
        tl.to(cw, { x: P[2][0], y: P[2][1], duration: 0.36, ease: 'power3.inOut' }, at[2] - 0.32);
        tl.to(cw, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, at[2] + 0.12);
        tl.to(cw, { x: 1150, y: 1150, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, 2.38);
        tl.to(Q('.gl-strip'), { x: -14, duration: 2.2, ease: 'none' }, 0.5);
        return tl;
      } },
    { id: 'wide', label: 'Glass chat and calendar cards', start: 7.68, dur: 2.27, z: 9, css: '', html: WIDE_HTML,
      fn: function (Q) {
        var tl = gsap.timeline(), host = Q('.gl-left').parentNode;
        gsap.set([Q('.gl-left'), Q('.gl-right')], { transformPerspective: 1200 });
        tl.fromTo(Q('.gl-left'), { autoAlpha: 0, x: -120, rotationY: 40 }, { autoAlpha: 1, x: 0, rotationY: 14, duration: 0.45, ease: 'expo.out' }, 0.04);
        tl.fromTo(Q('.gl-right'), { autoAlpha: 0, x: 120, rotationY: -40 }, { autoAlpha: 1, x: 0, rotationY: -14, duration: 0.45, ease: 'expo.out' }, 0.32);
        host.querySelectorAll('.gl-bub').forEach(function (b) {
          tl.fromTo(b, { autoAlpha: 0, y: 12, scale: 0.9, transformOrigin: '0% 100%' }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.22, ease: 'back.out(2)' }, parseFloat(b.getAttribute('data-t')));
        });
        // "everything" empties the week
        host.querySelectorAll('.gl-days b').forEach(function (d, i) { tl.to(d, { opacity: 0.25, duration: 0.15 }, 1.26 + i * 0.06); });
        tl.to([Q('.gl-left'), Q('.gl-right')], { y: -10, duration: 1.8, ease: 'none' }, 0.45);
        return tl;
      } },
    { id: 'price', label: 'Neon frame and light streaks', start: 9.95, dur: 2.25, z: 9, css: '', html: PRICE_HTML,
      fn: function (Q) {
        var tl = gsap.timeline(), host = Q('.gl-neon').parentNode, n = Q('.gl-neon');
        gsap.set(n, { transformPerspective: 900, rotationY: -28, rotation: 4 });
        tl.fromTo(n, { autoAlpha: 0, scale: 0.6, filter: 'blur(10px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 0.4, ease: 'expo.out' }, 0.68);
        tl.to(n, { y: -16, rotationY: -20, duration: 1.5, ease: 'sine.inOut' }, 0.7);
        // light streaks rush across on "success"
        host.querySelectorAll('.gl-streak').forEach(function (s, i) {
          tl.fromTo(s, { autoAlpha: 0, x: -500, scaleX: 0.3 }, { autoAlpha: 1, x: 140, scaleX: 1, duration: 0.5, ease: 'expo.out' }, 1.58 + i * 0.07);
        });
        tl.fromTo(Q('.gl-orb'), { autoAlpha: 0, scale: 0.2, x: -300, y: 120 }, { autoAlpha: 1, scale: 1, x: 0, y: 0, duration: 0.5, ease: 'expo.out' }, 1.62);
        return tl;
      } },
    { id: 'tiles', label: 'Wall of clay tiles', start: 12.2, dur: 1.8, z: 12, css: '', html: TILES_HTML,
      fn: function (Q) {
        var tl = gsap.timeline(), host = Q('.gl-canvas').parentNode, tiles = host.querySelectorAll('.gl-tile');
        tl.fromTo(Q('.gl-canvas'), { filter: 'blur(18px)', scale: 1.08 }, { filter: 'blur(0px)', scale: 1, duration: 0.4, ease: 'expo.out' }, 0);
        tiles.forEach(function (t, i) {
          var d = (i * 11) % tiles.length;
          tl.fromTo(t, { autoAlpha: 0, y: 40, scale: 0.85 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'power3.out' }, d * 0.006);
          // a light sweep turns them purple, left to right
          var x = parseFloat(t.style.left);
          tl.to(t.querySelector('i'), { opacity: 1, duration: 0.18 }, 0.14 + x / 1080 * 0.32);
          tl.fromTo(t.querySelector('em'), { opacity: 0 }, { opacity: 1, duration: 0.1, yoyo: true, repeat: 1 }, 0.14 + x / 1080 * 0.32);
          // "wouldn't": nearly all of them fade back to grey and sink
          if (KEEP.indexOf(i) < 0) {
            tl.to(t.querySelector('i'), { opacity: 0, duration: 0.2 }, 0.56 + ((i * 7) % tiles.length) * 0.008);
            tl.to(t, { y: 8, boxShadow: '0 3px 0 #c9c8cf,6px 9px 12px rgba(50,40,80,.18)', duration: 0.2 }, 0.56 + ((i * 7) % tiles.length) * 0.008);
          } else {
            tl.to(t, { y: -10, scale: 1.06, duration: 0.3, ease: 'back.out(2)' }, 0.7);
          }
        });
        gBlurIn(tl, Q('.gl-t1'), 0.14, 0.3);
        gBlurIn(tl, Q('.gl-t2'), 0.56, 0.3);
        return tl;
      } },
    { id: 'cap', label: 'Captions', cap: true, start: 0, dur: 14.0, z: 20, css: '', html: gCapHtml,
      fn: function (Q) { return gsap.timeline(); } }
  ];

  var SCENES = GLS_SCENES;
  var SFX = [{"src": "whoosh-short.mp3", "at": 1.6, "vol": 0.14, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 2.84, "vol": 0.2, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 3.3, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 3.9, "vol": 0.1, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 4.64, "vol": 0.12, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 4.74, "vol": 0.16, "dur": 0.6, "fade": 0.25}, {"src": "pop.mp3", "at": 5.3, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 6.62, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 7.34, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 7.7, "vol": 0.1, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 8.26, "vol": 0.07, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 8.5, "vol": 0.07, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 8.74, "vol": 0.07, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 11.5, "vol": 0.12, "dur": 0.7, "fade": 0.3}, {"src": "whoosh-short.mp3", "at": 12.2, "vol": 0.16, "dur": null, "fade": 0}, {"src": "impact-bass-2.mp3", "at": 12.76, "vol": 0.14, "dur": 1.0, "fade": 0.5}];
  var CUTS = [[0, 1.8]];
  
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
    var P = S.push / 100, A = '#ve-aroll-wrap', C = '#ve-cut-wrap', HC = '#ve-h-cards';
    var GR = 'brightness(1.06) contrast(0.97) saturate(0.94)';
    var wrap = slot.querySelector(A), ring = wrap.querySelector('.gl-ring');
    if (!ring) { ring = document.createElement('div'); ring.className = 'gl-ring'; wrap.appendChild(ring); }
    G.set(ring, { clearProps: 'all' });
    // camera: origin 0 0; element point E stays at stage point F while the scale changes
    function cam(s, E, F) { return { x: F[0] - s * E[0], y: F[1] - s * E[1], scale: s }; }
    function push(t, d, s0, s1, E, F, tg) {
      s1 = s0 + (s1 - s0) * P;
      master.fromTo(tg, cam(s0, E, F), Object.assign(cam(s1, E, F), { duration: d, ease: 'none', immediateRender: false }), t);
    }
    var NOCLIP = 'inset(0px 0px 0px 0px round 0px)';
    master.set([A, C, HC], { transformOrigin: '0% 0%' }, 0);
    master.set(aroll, { filter: GR + ' blur(0px)', clipPath: NOCLIP }, 0);
    master.set(ring, { autoAlpha: 0 }, 0);
    span(C, 0, 1.75);
    var M = [540, 560];
    push(0, 2.84, 1.0, 1.05, M, M, [A, C, HC]);
    var CLOSE = [540, 520], WIDE = [540, 700], CLOSE2 = [560, 480];
    if (!S.off.canvas) {
      // 2.84: the whole shot shrinks into a framed card on the light canvas (the cards ride along with it)
      var s0 = 1 + 0.05 * P, F0 = cam(s0, M, M), CARD = cam(0.8, [540, 960], [540, 960]);
      master.fromTo([A, HC], F0, Object.assign({}, CARD, { duration: 0.34, ease: 'power4.inOut', immediateRender: false }), 2.84);
      master.set(ring, { autoAlpha: 1, left: 0, top: 0, width: 1080, height: 1920, borderWidth: 0, borderRadius: 0 }, 2.84);
      master.to(ring, { borderWidth: 15, borderRadius: 45, duration: 0.34, ease: 'power4.inOut' }, 2.84);
      master.to(aroll, { clipPath: 'inset(0px 0px 0px 0px round 45px)', duration: 0.34, ease: 'power4.inOut' }, 2.84);
      master.to(aroll, { filter: GR + ' blur(7px)', duration: 0.17, ease: 'power2.in' }, 2.84);
      master.to(aroll, { filter: GR + ' blur(0px)', duration: 0.17, ease: 'power2.out' }, 3.01);
      push(3.18, 0.68, 0.8, 0.815, [540, 960], [540, 960], [A, HC]);
      // 3.86: hard swap to a tighter 4:5 framing of the same shot
      var SQ_E = [540, 537.5], SQ_F = [540, 957.5];
      master.set(aroll, { clipPath: 'inset(150px 230px 995px 230px round 22.3px)' }, 3.86);
      master.set(ring, { left: 230, top: 150, width: 620, height: 775, borderWidth: 9.5, borderRadius: 22.3 }, 3.86);
      push(3.86, 0.92, 1.258, 1.28, SQ_E, SQ_F, A);
      // 4.78: push through the frame into the close-up
      var s2 = 1.258 + 0.022 * P;
      master.fromTo(A, cam(s2, SQ_E, SQ_F), Object.assign(cam(1.25, CLOSE, CLOSE), { duration: 0.22, ease: 'power3.in', immediateRender: false }), 4.78);
      master.to(aroll, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 0.22, ease: 'power3.in' }, 4.78);
      master.to(ring, { left: 0, top: 0, width: 1080, height: 1920, borderWidth: 0, borderRadius: 0, duration: 0.22, ease: 'power3.in' }, 4.78);
      master.set(ring, { autoAlpha: 0 }, 5.0);
    } else {
      push(2.84, 2.16, 1.05, 1.1, M, M, A);
    }
    push(5.0, 2.68, 1.25, 1.31, CLOSE, CLOSE, A);
    push(7.68, 2.27, 1.0, 1.035, WIDE, WIDE, A);
    push(9.95, 4.05, 1.35, 1.44, CLOSE2, CLOSE2, A);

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
