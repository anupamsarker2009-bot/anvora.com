/* Anvora live reel edit: the raw clip plays in the page and GSAP edits it in real time.
   A master GSAP timeline is driven by the video's own clock: titles, cards, canvas backgrounds,
   punch-ins, the grade, a cutout layer for words behind the head and Web Audio sound hits.
   A Customise panel changes the edit live: colour, grade, captions, motion, timing, sound and shots. */
(function () {
  var BASE = '/videos/reel-edit/';
  var ID = 'doc';
  var BADGE = 'Edited live with GSAP';
  var DUR = 14.0;
  var SW = 1080, SH = 1920;
  var SRC = (window.VE_SRC_OVERRIDE || {})['doc'] || 'raw.mp4', STREAM = false;
  var ACCENT = { red: '#e3121b', ism: '#1d3cc0', doc: '#ff5a36', min: '#f5b82e', kal: '#e3141b', gls: '#8b6cf0', prc: '#8b6cf0' }[ID] || '#e3121b';
  var VEBG;
  function VEC(el) { var c = el.getContext('2d'); c.scale(el.width / SW, el.height / SH); return c; }
    // ===== Documentary interview edit: boxed phrase captions, typed question title, black grain cards,
  // silhouettes, a walking figure on stripes, stacked kinetic type, a red alert pulse, a marked-up headline, crowd stripes =====
  var CORAL = '#ff5a36', GOLD = '#ffc531';
  var GRAIN = "url('data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .075 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>') + "')";
  var CROWD = "url('data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="44" height="64" fill="rgba(0,0,0,.42)"><circle cx="22" cy="14" r="7"/><path d="M11 50c0-14 4-24 11-24s11 10 11 24z"/></svg>') + "')";
  var DICON = {
    person: '<circle cx="24" cy="16" r="8"/><path d="M8 42c2-9 8-14 16-14s14 5 16 14"/>',
    target: '<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="10"/><circle cx="24" cy="24" r="3" fill="currentColor"/>',
    friends: '<circle cx="17" cy="16" r="6"/><circle cx="32" cy="18" r="5"/><path d="M5 40c1-8 6-12 12-12s11 4 12 12"/><path d="M28 29c6 0 11 3 13 10"/>',
    moon: '<path d="M33 8a16 16 0 1 0 8 26A13 13 0 0 1 33 8z"/>',
    play: '<rect x="5" y="12" width="38" height="24" rx="8"/><path d="M14 24h8M18 20v8"/><circle cx="31" cy="22" r="1.6" fill="currentColor"/><circle cx="35" cy="27" r="1.6" fill="currentColor"/>',
    home: '<path d="M7 23 24 9l17 14"/><path d="M12 20v20h24V20"/><path d="M21 40V29h6v11"/>',
    chart: '<path d="M8 40V8M8 40h32"/><path d="M14 32l8-9 6 5 10-13"/>',
    bolt: '<path d="M27 5 11 27h12l-3 16 17-23H25z"/>',
    pin: '<path d="M24 43s-13-12-13-22a13 13 0 0 1 26 0c0 10-13 22-13 22z"/><circle cx="24" cy="21" r="4.5"/>'
  };
  function dIcon(n, size, extra) { return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + DICON[n] + '</svg>'; }
  function chars(t) { return t.split('').map(function (c) { return '<span class="dc-ch">' + (c === ' ' ? '&nbsp;' : c) + '</span>'; }).join(''); }
  var STAR = '<svg viewBox="0 0 40 40" width="40" height="40"><path d="M20 0c1.6 11 7.4 17.4 20 20-12.6 2.6-18.4 9-20 20-1.6-11-7.4-17.4-20-20C12.6 17.4 18.4 11 20 0z" fill="#fff"/></svg>';
  var BUST = '<svg viewBox="0 0 400 400" width="430" height="430"><circle cx="200" cy="128" r="86" fill="#f3f3f1"/><path d="M38 400c0-104 70-160 162-160s162 56 162 160z" fill="#f3f3f1"/></svg>';
  var WALKER = '<svg viewBox="0 0 200 420" width="200" height="420" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'
    + '<g class="dc-legB"><path d="M100 236 L96 330 L104 404" stroke-width="30"/></g><g class="dc-armB"><path d="M100 112 L98 176 L106 232" stroke-width="22"/></g>'
    + '<path d="M100 104 L100 236" stroke-width="54"/><circle cx="100" cy="48" r="34" fill="currentColor" stroke="none"/>'
    + '<g class="dc-legA"><path d="M100 236 L96 330 L104 404" stroke-width="30"/></g><g class="dc-armA"><path d="M100 112 L98 176 L106 232" stroke-width="22"/></g></svg>';

  // phrase captions on their spoken starts (null = nothing on screen)
  var CAPS = [[0.0, null], [1.36, 'accept that'], [2.26, 'all of your heroes'], [2.9, 'are full of sh*t.'],
    [3.96, 'your heroes'], [4.44, 'aren’t gods.'], [5.04, 'they’re just'], [5.26, 'regular people'], [6.0, 'who got'], [6.6, 'particularly'],
    [7.0, 'good at'], [7.32, 'one thing'], [7.74, 'by'], [8.0, 'sacrificing'], [8.5, 'literally'], [8.94, 'everything else.'],
    [10.04, 'That’s the'], [10.74, 'price'], [11.0, 'that you pay for'], [11.64, 'success,'], [12.0, 'and most people'], [12.72, 'wouldn’t pay it.'], [13.7, null]];
  var CARDS = [[3.86, 6.0], [6.6, 7.74], [8.5, 9.95], [12.0, 14.0]];  // dark cards: plain captions; the light paper card keeps the box
  function onCard(t) { return CARDS.some(function (r) { return t >= r[0] - 0.001 && t < r[1]; }); }
  var capHtml = '';
  CAPS.forEach(function (c, i) {
    if (!c[1]) return;
    capHtml += '<div class="dc-cap" id="dc-c' + i + '" data-start="' + c[0] + '" data-duration="' + (CAPS[i + 1][0] - c[0]).toFixed(2) + '"><span class="' + (onCard(c[0]) ? 'is--plain' : 'is--box') + '">' + c[1] + '</span></div>';
  });

  var CSS = [
    '.dc-full{position:absolute;inset:0;width:1080px;height:1920px;overflow:hidden}',
    '.dc-black{background:' + GRAIN + ',radial-gradient(110% 70% at 50% 42%,#19191b 0%,#0b0b0c 75%);background-size:260px 260px,100% 100%}',
    '.dc-ch{display:inline-block;white-space:pre}',
    '.dc-tag{position:absolute;display:inline-block;background:#0b0b0b;color:#fff;font:600 30px/1 "VE Inter",Inter,sans-serif;padding:9px 14px 10px;border:1.5px solid rgba(255,255,255,.28);border-radius:4px;white-space:nowrap}',
    '.dc-cap{position:absolute;left:0;width:1080px;top:1404px;text-align:center}',
    '.dc-cap span{display:inline-block;color:#fff;font:700 40px/1.15 "VE Inter",Inter,sans-serif;letter-spacing:-0.01em;white-space:nowrap}',
    '.dc-cap .is--box{background:#0b0b0b;padding:7px 14px 9px;border-radius:3px}',
    '.dc-cap .is--plain{text-shadow:0 2px 12px rgba(0,0,0,.6)}',
    '.dc-q{position:absolute;left:76px;top:1150px;font:700 60px/1.12 "VE Inter",Inter,sans-serif;letter-spacing:-0.02em;text-shadow:0 3px 22px rgba(0,0,0,.55)}',
    '.dc-q div{white-space:nowrap}',
    '.dc-star{position:absolute;width:40px;height:40px}',
    '.dc-huge{font:800 300px/0.82 "VE Inter",Inter,sans-serif;letter-spacing:-0.06em;color:#fff;white-space:nowrap}',
    '.dc-word{font:700 76px/1 "VE Inter",Inter,sans-serif;letter-spacing:-0.025em;color:#fff;white-space:nowrap}',
    '.dc-stripe{position:absolute;left:-660px;top:820px;width:2400px;height:300px;background-size:44px 64px,100% 100%}',
    '.dc-paper{position:absolute;left:100px;top:560px;width:880px;padding:46px 52px 60px;background:#fbfaf6;box-shadow:0 40px 80px -30px rgba(0,0,0,.6),0 0 0 1px rgba(0,0,0,.05);color:#151515}',
    '.dc-paper h3{margin:0;font:700 86px/1.08 Georgia,"Times New Roman",serif;letter-spacing:-0.015em}',
    '.dc-hl{position:relative;display:inline-block}',
    '.dc-hl b{position:relative;font-weight:700}',
    '.dc-mk{position:absolute;left:-8px;right:-8px;top:22%;bottom:4%;transform-origin:0 50%}',
    '.dc-line{height:16px;background:#d8d6d0;border-radius:3px;margin-top:20px}'
  ].join('\n');

  var DOC_SCENES = [
    // 1 · hook: the footage goes dark magenta and the speaker's source is named, like a title card
    { id: 'n1', label: 'Moody name title', start: 0, dur: 1.36, z: 10, css: CSS,
      html: '<div class="dc-full" id="n1-tint" style="background:linear-gradient(180deg,rgba(120,10,70,.42) 0%,rgba(70,0,40,.25) 45%,rgba(12,0,8,.72) 100%)"></div>'
        + '<div style="position:absolute;left:0;width:1080px;top:1010px;text-align:center"><div class="dc-word" id="n1-t" style="font-size:118px;letter-spacing:-0.035em">' + chars('JASON PARGIN') + '</div>'
        + '<div id="n1-s" style="margin-top:22px;font:700 40px/1 \'VE Inter\',Inter,sans-serif;letter-spacing:.32em;color:' + CORAL + '">SAYS</div></div>',
      fn: function (Q) { var tl = gsap.timeline();
        tl.fromTo(Q('#n1-tint'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.18, ease: 'power1.out' }, 0);
        tl.fromTo(Q('#n1-t').querySelectorAll('.dc-ch'), { autoAlpha: 0, y: 46, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.3, ease: 'power3.out', stagger: 0.03 }, 0.06);
        tl.fromTo(Q('#n1-s'), { autoAlpha: 0, letterSpacing: '0.8em' }, { autoAlpha: 1, letterSpacing: '0.32em', duration: 0.4, ease: 'power3.out' }, 0.86);
        tl.fromTo(Q('#n1-t'), { scale: 1 }, { scale: 1.05, duration: 1.36, ease: 'none' }, 0);
        return tl; } },
    // 2 · the question title: typed on, white then coral, with sparkles, then blurs away
    { id: 't1', label: 'Typed question title', start: 1.4, dur: 2.46, z: 12, css: '',
      html: '<div class="dc-q" id="t1-q"><div id="t1-a" style="color:#fff">' + chars('The hard truth') + '</div><div id="t1-b" style="color:' + CORAL + '">' + chars('about your heroes?') + '</div></div>'
        + '<div class="dc-star" id="t1-s1" style="left:40px;top:1122px">' + STAR + '</div><div class="dc-star" id="t1-s2" style="left:640px;top:1262px;transform:scale(.7)">' + STAR + '</div>',
      fn: function (Q) { var tl = gsap.timeline();
        tl.fromTo(Q('#t1-a').querySelectorAll('.dc-ch'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, stagger: 0.028 }, 0);
        tl.fromTo(Q('#t1-b').querySelectorAll('.dc-ch'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, stagger: 0.026 }, 0.42);
        [['#t1-s1', 0.02], ['#t1-s2', 0.9]].forEach(function (s) {
          tl.fromTo(Q(s[0]), { autoAlpha: 0, scale: 0, rotation: -90 }, { autoAlpha: 1, scale: s[0] === '#t1-s2' ? 0.7 : 1, rotation: 0, duration: 0.36, ease: 'back.out(2)' }, s[1]);
          tl.to(Q(s[0]), { scale: '-=0.25', duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 1 }, s[1] + 0.4);
        });
        tl.to([Q('#t1-q'), Q('#t1-s1'), Q('#t1-s2')], { autoAlpha: 0, y: 26, filter: 'blur(12px)', duration: 0.3, ease: 'power2.in' }, 2.12);
        return tl; } },
    // 3 · black card: a hero silhouette wearing a crown; on "aren't gods" the crown falls and the tag changes
    { id: 'g1', label: 'Hero silhouette loses the crown', start: 3.86, dur: 1.18, z: 14, css: '',
      html: '<div class="dc-full dc-black">'
        + '<div id="g1-b" style="position:absolute;left:325px;top:600px;width:430px;height:430px">' + BUST + '</div>'
        + '<div id="g1-c" style="position:absolute;left:452px;top:452px;width:176px;height:176px;color:' + GOLD + '"><svg viewBox="0 0 48 48" width="176" height="176"><path d="M6 36 9 14l9 9 6-13 6 13 9-9 3 22z" fill="currentColor"/><path d="M8 41h32" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg></div>'
        + '<div class="dc-tag" id="g1-t1" style="left:470px;top:990px">Hero</div><div class="dc-tag" id="g1-t2" style="left:440px;top:990px">Human</div>'
        + '<div id="g1-y" style="position:absolute;left:660px;top:560px;font:700 34px/1 \'VE Inter\',Inter,sans-serif;color:' + CORAL + '">GOD?</div></div>',
      fn: function (Q) { var tl = gsap.timeline();
        tl.fromTo(Q('#g1-b'), { autoAlpha: 0, scale: 0.86, y: 30 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.32, ease: 'expo.out' }, 0);
        tl.fromTo(Q('#g1-c'), { autoAlpha: 0, y: -140 }, { autoAlpha: 1, y: 0, duration: 0.34, ease: 'back.out(1.6)' }, 0.06);
        tl.fromTo(Q('#g1-t1'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.2, ease: 'power2.out' }, 0.16);
        tl.fromTo(Q('#g1-y'), { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.2, ease: 'power2.out' }, 0.24);
        tl.to(Q('#g1-c'), { y: 620, x: 120, rotation: 64, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0.6);
        tl.to(Q('#g1-y'), { autoAlpha: 0, duration: 0.12 }, 0.6);
        tl.to(Q('#g1-t1'), { autoAlpha: 0, y: -12, duration: 0.14, ease: 'power2.in' }, 0.62);
        tl.fromTo(Q('#g1-t2'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.2, ease: 'power2.out' }, 0.72);
        tl.fromTo(Q('#g1-b'), { scale: 1 }, { scale: 1.04, duration: 1.18, ease: 'none', immediateRender: false }, 0.32);
        return tl; } },
    // 4 · black card: a figure walks across red-orange stripes, the label under it changes word by word
    { id: 'g2', label: 'Walking figure on stripes', start: 5.04, dur: 0.96, z: 14, css: '',
      html: '<div class="dc-full dc-black">'
        + '<div id="g2-st" style="position:absolute;left:250px;top:1000px;width:580px;height:118px;display:flex;gap:22px;transform:skewX(-28deg)">'
        + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<i class="g2-bar" style="flex:1;background:linear-gradient(180deg,#ff6a2a,#e8240f);border-radius:4px"></i>'; }).join('') + '</div>'
        + '<div id="g2-w" style="position:absolute;left:440px;top:650px;width:200px;height:420px;color:#f4f4f2">' + WALKER + '</div>'
        + '<div class="dc-word" id="g2-a" style="position:absolute;left:0;width:1080px;text-align:center;top:1160px;font-size:64px">REGULAR</div>'
        + '<div class="dc-word" id="g2-b" style="position:absolute;left:0;width:1080px;text-align:center;top:1160px;font-size:64px">PEOPLE</div></div>',
      fn: function (Q) { var tl = gsap.timeline(), w = Q('#g2-w');
        tl.fromTo(Q('#g2-st').querySelectorAll('.g2-bar'), { scaleY: 0 }, { scaleY: 1, duration: 0.24, ease: 'expo.out', stagger: 0.025 }, 0);
        tl.fromTo(w, { autoAlpha: 0, x: -90 }, { autoAlpha: 1, x: -60, duration: 0.14 }, 0.04);
        tl.to(w, { x: 70, duration: 0.82, ease: 'none' }, 0.14);
        tl.fromTo(w.querySelector('.dc-legA'), { rotation: 24 }, { rotation: -24, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: 3, svgOrigin: '100 236' }, 0);
        tl.fromTo(w.querySelector('.dc-legB'), { rotation: -24 }, { rotation: 24, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: 3, svgOrigin: '100 236' }, 0);
        tl.fromTo(w.querySelector('.dc-armA'), { rotation: -26 }, { rotation: 26, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: 3, svgOrigin: '100 112' }, 0);
        tl.fromTo(w.querySelector('.dc-armB'), { rotation: 26 }, { rotation: -26, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: 3, svgOrigin: '100 112' }, 0);
        tl.fromTo(w, { y: 0 }, { y: -8, duration: 0.15, ease: 'sine.inOut', yoyo: true, repeat: 6 }, 0);
        tl.fromTo(Q('#g2-a'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.1);
        tl.set(Q('#g2-a'), { autoAlpha: 0 }, 0.46);
        tl.fromTo(Q('#g2-b'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.46);
        return tl; } },
    // 5 · stacked kinetic type over a dark green tech backdrop: GOOD AT / ONE / THING
    { id: 'g3', label: 'Stacked kinetic type', start: 6.6, dur: 1.14, z: 14, css: '',
      html: '<div class="dc-full" id="g3-bg" style="background:' + GRAIN + ',radial-gradient(90% 60% at 50% 55%,#173323 0%,#0c1711 55%,#070b09 100%);background-size:260px 260px,100% 100%">'
        + (function () { var h = '', ic = ['chart', 'person', 'bolt', 'target', 'pin', 'home', 'friends', 'chart', 'bolt', 'person', 'moon', 'play'];
            for (var i = 0; i < 12; i++) h += '<div class="g3-i" style="position:absolute;left:' + (70 + (i * 263) % 900) + 'px;top:' + (180 + Math.floor(i / 3) * 400 + (i % 2) * 120) + 'px;width:120px;height:120px;border:2px solid rgba(160,220,190,.22);border-radius:14px;display:grid;place-items:center;color:rgba(170,230,200,.35)">' + dIcon(ic[i], 62) + '</div>';
            return h; })()
        + '<div id="g3-k" style="position:absolute;left:200px;top:700px;display:flex;align-items:center;gap:18px"><span style="color:' + CORAL + '">' + dIcon('pin', 60) + '</span><span class="dc-word" style="font-size:70px">GOOD AT</span></div>'
        + '<div class="dc-huge" id="g3-o" style="position:absolute;left:180px;top:800px;font-size:330px">ONE</div>'
        + '<div class="dc-word" id="g3-t" style="position:absolute;left:600px;top:1086px;font-size:74px">THING</div></div>',
      fn: function (Q) { var tl = gsap.timeline();
        tl.fromTo(Q('#g3-bg'), { scale: 1.12 }, { scale: 1, duration: 1.14, ease: 'power2.out' }, 0);
        tl.fromTo(Q('#g3-bg').querySelectorAll('.g3-i'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, stagger: 0.02 }, 0);
        tl.fromTo(Q('#g3-k'), { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 0.22, ease: 'expo.out' }, 0.38);
        tl.fromTo(Q('#g3-o'), { autoAlpha: 0, scale: 1.9, filter: 'blur(14px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 0.24, ease: 'expo.out', transformOrigin: '30% 60%' }, 0.7);
        tl.fromTo(Q('#g3-t'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.2, ease: 'expo.out' }, 0.8);
        return tl; } },
    // 6 · black card: the things given up gather into a red alert pulse, EVERYTHING ELSE
    { id: 'g4', label: 'Icons into a red alert', start: 8.5, dur: 1.45, z: 14, css: '',
      html: '<div class="dc-full dc-black">'
        + [['friends', 'Friends', 250, 560], ['moon', 'Sleep', 650, 560], ['play', 'Hobbies', 250, 960], ['home', 'Family', 650, 960]].map(function (d, i) {
            return '<div class="g4-i" id="g4-i' + i + '" style="position:absolute;left:' + d[2] + 'px;top:' + d[3] + 'px;width:180px;text-align:center;color:#fff">'
              + '<div style="width:150px;height:150px;margin:0 auto;border-radius:34px;background:#1d1d20;border:2px solid rgba(255,255,255,.18);display:grid;place-items:center">' + dIcon(d[0], 76) + '</div>'
              + '<div style="margin-top:16px;font:600 32px/1 \'VE Inter\',Inter,sans-serif">' + d[1] + '</div></div>'; }).join('')
        + '<div id="g4-ring" style="position:absolute;left:390px;top:640px;width:300px;height:300px;border-radius:50%;background:#e3121b"></div>'
        + '<div id="g4-dot" style="position:absolute;left:465px;top:715px;width:150px;height:150px;border-radius:50%;background:linear-gradient(180deg,#ff5a4a,#e3121b);display:grid;place-items:center;box-shadow:0 0 60px rgba(227,18,27,.55)">'
        + '<svg viewBox="0 0 48 48" width="84" height="84"><rect x="20.5" y="9" width="7" height="21" rx="3.5" fill="#fff"/><circle cx="24" cy="37" r="4" fill="#fff"/></svg></div>'
        + '<div class="dc-word" id="g4-l" style="position:absolute;left:0;width:1080px;text-align:center;top:930px;font-size:66px">Everything else</div></div>',
      fn: function (Q) { var tl = gsap.timeline();
        [0, 1, 2, 3].forEach(function (i) { tl.fromTo(Q('#g4-i' + i), { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.22, ease: 'back.out(1.8)' }, 0.02 + i * 0.09); });
        [0, 1, 2, 3].forEach(function (i) {
          var el = Q('#g4-i' + i), dx = 540 - (parseFloat(el.style.left) + 90), dy = 790 - (parseFloat(el.style.top) + 100);
          tl.to(el, { x: dx, y: dy, scale: 0.2, autoAlpha: 0, duration: 0.3, ease: 'power3.in' }, 0.36 + i * 0.015);
        });
        tl.fromTo(Q('#g4-ring'), { autoAlpha: 0.9, scale: 0.3 }, { autoAlpha: 0, scale: 2.6, duration: 0.6, ease: 'power2.out' }, 0.44);
        tl.fromTo(Q('#g4-dot'), { autoAlpha: 0, scale: 0.2 }, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'back.out(2.2)' }, 0.44);
        tl.to(Q('#g4-dot'), { y: -90, duration: 0.3, ease: 'power3.out' }, 0.8);
        tl.fromTo(Q('#g4-l'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.26, ease: 'expo.out' }, 0.82);
        return tl; } },
    // 7 · headline card on paper; marker sweeps over PRICE (red) and SUCCESS (yellow) as they are spoken
    { id: 'g5', label: 'Headline with marker highlights', start: 10.6, dur: 1.4, z: 14, css: '',
      html: '<div class="dc-full" id="g5-bg" style="background:' + GRAIN + ',linear-gradient(180deg,#d8d6d1,#bdbbb5);background-size:260px 260px,100% 100%">'
        + '<div style="position:absolute;left:-60px;top:150px;width:1300px;font:700 150px/1.05 Georgia,serif;color:rgba(0,0,0,.08);filter:blur(3px);white-space:nowrap">the price of success</div>'
        + '<div style="position:absolute;left:-200px;top:1500px;width:1500px;font:700 150px/1.05 Georgia,serif;color:rgba(0,0,0,.07);filter:blur(4px);white-space:nowrap">what it really costs</div>'
        + '<div class="dc-paper" id="g5-p"><div class="dc-tag" style="position:relative;font-size:24px;padding:7px 12px">Opinion</div>'
        + '<h3 style="margin-top:30px">The <span class="dc-hl"><i class="dc-mk" id="g5-m1" style="background:rgba(255,92,92,.72)"></i><b>price</b></span> you pay<br>for <span class="dc-hl"><i class="dc-mk" id="g5-m2" style="background:' + GOLD + '"></i><b>success</b></span></h3>'
        + '<div class="dc-line" style="width:92%;margin-top:40px"></div><div class="dc-line" style="width:84%"></div><div class="dc-line" style="width:88%"></div><div class="dc-line" style="width:52%"></div></div></div>',
      fn: function (Q) { var tl = gsap.timeline();
        tl.fromTo(Q('#g5-p'), { autoAlpha: 0, y: 160, rotation: 4 }, { autoAlpha: 1, y: 0, rotation: -1.5, duration: 0.34, ease: 'expo.out' }, 0);
        tl.fromTo(Q('#g5-bg'), { scale: 1 }, { scale: 1.06, duration: 1.4, ease: 'none' }, 0);
        tl.fromTo(Q('#g5-m1'), { scaleX: 0 }, { scaleX: 1, duration: 0.26, ease: 'power2.out' }, 0.16);
        tl.fromTo(Q('#g5-m2'), { scaleX: 0 }, { scaleX: 1, duration: 0.26, ease: 'power2.out' }, 1.04);
        return tl; } },
    // 8 · two crowd stripes cross on black; a huge word sits on top and changes: MOST PEOPLE -> WOULDN'T PAY IT
    { id: 'g6', label: 'Crowd stripes + big word', start: 12.0, dur: 2.0, z: 14, css: '',
      html: '<div class="dc-full dc-black">'
        + '<div class="dc-stripe" id="g6-s1" style="background-image:' + CROWD + ',linear-gradient(90deg,#b56a16,#d5871f)"></div>'
        + '<div class="dc-stripe" id="g6-s2" style="background-image:' + CROWD + ',linear-gradient(90deg,#8a1f50,#b8306c)"></div>'
        + '<div id="g6-a" style="position:absolute;left:0;width:1080px;top:800px;text-align:center"><div class="dc-huge" style="font-size:280px">MOST</div><div class="dc-word" style="margin-top:6px">PEOPLE</div></div>'
        + '<div id="g6-b" style="position:absolute;left:0;width:1080px;top:830px;text-align:center"><div class="dc-huge" style="font-size:176px;letter-spacing:-0.05em">WOULDN’T</div><div class="dc-word" style="margin-top:14px;color:' + CORAL + '">PAY IT</div></div></div>',
      fn: function (Q) { var tl = gsap.timeline();
        tl.set(Q('#g6-s1'), { rotation: -34 }, 0); tl.set(Q('#g6-s2'), { rotation: 34 }, 0);
        tl.fromTo(Q('#g6-s1'), { scaleX: 0 }, { scaleX: 1, duration: 0.36, ease: 'expo.out' }, 0);
        tl.fromTo(Q('#g6-s2'), { scaleX: 0 }, { scaleX: 1, duration: 0.36, ease: 'expo.out' }, 0.08);
        tl.fromTo([Q('#g6-s1'), Q('#g6-s2')], { backgroundPosition: '0px 0px, 0 0' }, { backgroundPosition: '220px 0px, 0 0', duration: 2.0, ease: 'none' }, 0);
        tl.fromTo(Q('#g6-a'), { autoAlpha: 0, scale: 1.25, filter: 'blur(10px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 0.26, ease: 'expo.out' }, 0.12);
        tl.to(Q('#g6-a'), { autoAlpha: 0, y: -60, duration: 0.14, ease: 'power2.in' }, 0.62);
        tl.fromTo(Q('#g6-b'), { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 0.24, ease: 'expo.out' }, 0.72);
        tl.fromTo(Q('#g6-b'), { scale: 1 }, { scale: 1.05, duration: 1.2, ease: 'none', immediateRender: false }, 0.96);
        return tl; } },
    // captions: small phrases, in a black box over footage and plain on the cards
    { id: 'cap', label: 'Captions', cap: true, start: 0, dur: 14.0, z: 20, css: '', html: capHtml,
      fn: function (Q) { return gsap.timeline(); } }
  ];

  var SCENES = DOC_SCENES;
  var SFX = [{"src": "whoosh-cinematic.mp3", "at": 0.0, "vol": 0.18, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 1.42, "vol": 0.12, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 2.3, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 3.86, "vol": 0.22, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 3.94, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 4.46, "vol": 0.16, "dur": 0.6, "fade": 0.2}, {"src": "whoosh-short.mp3", "at": 5.04, "vol": 0.2, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 5.5, "vol": 0.14, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 6.6, "vol": 0.2, "dur": null, "fade": 0}, {"src": "impact-bass-2.mp3", "at": 7.3, "vol": 0.26, "dur": 0.9, "fade": 0.4}, {"src": "whoosh-short.mp3", "at": 8.5, "vol": 0.2, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 8.52, "vol": 0.12, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 8.7, "vol": 0.12, "dur": null, "fade": 0}, {"src": "impact-bass-1.mp3", "at": 8.94, "vol": 0.3, "dur": 1.0, "fade": 0.4}, {"src": "whoosh-short.mp3", "at": 10.6, "vol": 0.2, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 10.76, "vol": 0.14, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 11.64, "vol": 0.16, "dur": null, "fade": 0}, {"src": "impact-bass-2.mp3", "at": 12.0, "vol": 0.28, "dur": 1.2, "fade": 0.5}, {"src": "whoosh-short.mp3", "at": 12.7, "vol": 0.18, "dur": null, "fade": 0}];
  var CUTS = [];
  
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

    var vig = slot.querySelector('.ve-vig');
    var NAT = 'contrast(1.05) saturate(1.06) brightness(1.01)';
    var MOODY = 'brightness(0.62) contrast(1.22) saturate(1.3) sepia(0.32) hue-rotate(-36deg)';
    var P = S.push / 100, A = '#ve-aroll-wrap';
    master.set(aroll, { filter: S.off.n1 ? NAT : MOODY }, 0);
    master.set(aroll, { filter: NAT }, 1.36);
    if (vig) { master.set(vig, { autoAlpha: S.off.n1 ? 0 : 1 }, 0); master.set(vig, { autoAlpha: 0 }, 1.36); }
    // hard punch-in cuts on the talking shots, a slow push on the moody opener
    master.fromTo(A, { scale: 1 + 0.1 * P }, { scale: 1 + 0.18 * P, duration: 1.36, ease: 'none', immediateRender: false }, 0);
    [[1.36, 1], [2.9, 1.12], [3.86, 1], [6.0, 1.1], [6.6, 1], [7.74, 1], [8.5, 1], [9.95, 1.14], [10.6, 1]].forEach(function (c) {
      master.set(A, { scale: 1 + (c[1] - 1) * P }, c[0]);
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
