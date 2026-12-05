/* Anvora live reel edit: the raw clip plays in the page and GSAP edits it in real time.
   A master GSAP timeline is driven by the video's own clock: titles, cards, canvas backgrounds,
   punch-ins, the grade, a cutout layer for words behind the head and Web Audio sound hits.
   A Customise panel changes the edit live: colour, grade, captions, motion, timing, sound and shots. */
(function () {
  var BASE = '/videos/reel-edit/';
  var ID = 'min';
  var BADGE = 'Edited live with GSAP';
  var DUR = 14.0;
  var SW = 1080, SH = 1920;
  var SRC = (window.VE_SRC_OVERRIDE || {})['min'] || 'raw.mp4', STREAM = false;
  var ACCENT = { red: '#e3121b', ism: '#1d3cc0', doc: '#ff5a36', min: '#f5b82e', kal: '#e3141b', gls: '#8b6cf0', prc: '#8b6cf0' }[ID] || '#e3121b';
  var VEBG;
  function VEC(el) { var c = el.getContext('2d'); c.scale(el.width / SW, el.height / SH); return c; }
    // ===== Warm minimal edit: word-built two-size captions with gold hero words, a night photo with notification cards,
  // a picture-in-picture card, light infographics (equation, bars) and a checkerboard of faces =====
  var IMG = BASE + 'min/';
  var GOLDTXT = 'background:linear-gradient(180deg,#fff0a8 0%,#f7c844 48%,#d9951c 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent';
  var MICON = {
    person: '<circle cx="24" cy="15" r="8"/><path d="M8 42c2-10 8-15 16-15s14 5 16 15"/>',
    target: '<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="10"/><circle cx="24" cy="24" r="3" fill="currentColor"/>',
    crown: '<path d="M7 35 9 14l9 9 6-12 6 12 9-9 2 21z"/><path d="M9 41h30"/>',
    people: '<circle cx="17" cy="16" r="6"/><circle cx="32" cy="18" r="5"/><path d="M5 40c1-8 6-12 12-12s11 4 12 12"/><path d="M28 29c6 0 11 3 13 10"/>',
    bolt: '<path d="M27 5 11 27h12l-3 16 17-23H25z"/>'
  };
  function mIcon(n, s) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + MICON[n] + '</svg>'; }
  // words that build one at a time; s = small light word, b = big gold word
  function wordsHtml(id, row) {
    return row.map(function (w, i) {
      var off = [0, 7, -5, 4, -3][i % 5];
      return '<span class="mn-w mn-' + w[1] + '" id="' + id + '-' + i + '" data-t="' + w[2] + '" style="top:' + (w[1] === 's' ? off : 0) + 'px"' + (w[1] === 'b' ? '' : '') + '>' + w[0] + '</span>';
    }).join('');
  }
  function buildWords(tl, host, base) {
    host.querySelectorAll('.mn-w').forEach(function (el) {
      tl.fromTo(el, { autoAlpha: 0, y: 16, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.16, ease: 'power2.out' }, parseFloat(el.getAttribute('data-t')) - base);
    });
  }

  // caption groups over the footage: [start, end, rows]
  var CAPG = [
    [0, 1.7, [[['Jason', 'b', 0.02], ['Pargin', 'b', 0.32]], [['says,', 's', 0.8]]]],
    [3.86, 5.0, [[['your', 's', 4.0], ['heroes', 's', 4.08]], [['aren’t', 'b', 4.38], ['gods,', 'b', 4.64]]]],
    [5.0, 6.3, [[['they’re', 's', 5.04], ['just', 's', 5.12]], [['regular', 'b', 5.22], ['people', 'b', 5.46]]]],
    [7.68, 8.26, [[['by', 's', 7.68]], [['sacrificing', 'b', 7.9]]]],
    [9.95, 10.94, [[['That’s', 's', 10.02], ['the', 's', 10.4]], [['price', 'b', 10.66]]]],
    [10.94, 12.2, [[['that', 's', 10.94], ['you', 's', 11.16], ['pay', 's', 11.26], ['for', 's', 11.44]], [['success,', 'b', 11.58]]]]
  ];
  var capHtml = CAPG.map(function (g, gi) {
    return '<div class="mn-cap" data-start="' + g[0] + '" data-duration="' + (g[1] - g[0]).toFixed(2) + '">'
      + g[2].map(function (row, ri) { return '<div class="mn-row">' + wordsHtml('mc' + gi + '-' + ri, row) + '</div>'; }).join('') + '</div>';
  }).join('');

  var CSS = [
    '.mn-full{position:absolute;inset:0;width:1080px;height:1920px;overflow:hidden}',
    '.mn-light{background:radial-gradient(90% 60% at 50% 45%,#fbfaf7 0%,#f1efea 70%,#e7e4dd 100%)}',
    '.mn-ring{position:absolute;border-radius:50%;border:130px solid rgba(20,20,20,.035)}',
    '.mn-cap{position:absolute;left:0;top:960px;width:1080px;text-align:center}',
    '.mn-row{display:flex;justify-content:center;align-items:baseline;gap:.24em;white-space:nowrap;transform:scaleX(1.1);transform-origin:50% 50%}',
    '.mn-w{position:relative;display:inline-block}',
    '.mn-s{font:500 46px/1.05 "VE Inter",Inter,sans-serif;letter-spacing:-0.05em;color:#fbf6ee;text-shadow:0 2px 14px rgba(0,0,0,.35)}',
    '.mn-b{font:800 108px/0.98 "VE Inter",Inter,sans-serif;letter-spacing:-0.065em;padding:0 .04em .06em;' + GOLDTXT + ';filter:drop-shadow(0 4px 14px rgba(0,0,0,.3))}',
    '.mn-card{position:absolute;display:flex;align-items:center;gap:20px;width:470px;padding:18px 22px;background:#fff;border-radius:20px;box-shadow:0 18px 40px -16px rgba(0,0,0,.6)}',
    '.mn-card__ic{flex:none;width:66px;height:66px;border-radius:16px;background:#5b7cfa;color:#fff;display:grid;place-items:center}',
    '.mn-card__t{display:flex;flex-wrap:wrap;gap:0 .26em;font:500 30px/1.25 "VE Inter",Inter,sans-serif;letter-spacing:-0.035em;color:#2b2d33}',
    '.mn-card__t .mn-w{text-shadow:none;color:#2b2d33;font-size:30px;letter-spacing:-0.035em;top:0!important}',
    '.mn-sq{position:absolute;width:20px;height:20px;background:#fff}',
    '.mn-dash{position:absolute;width:12px;height:56px;background:linear-gradient(180deg,#ffd75a,#f0a91c)}',
    '.mn-dk{font:600 44px/1 "VE Inter",Inter,sans-serif;letter-spacing:-0.045em;color:#22242a;white-space:nowrap}',
    '.mn-tagp{position:absolute;padding:6px 12px;border-radius:5px;background:#f6c33c;color:#3a2a00;font:600 22px/1 "VE Inter",Inter,sans-serif;white-space:nowrap}',
    '.mn-cell{position:absolute;width:180px;height:180px;overflow:hidden}',
    '.mn-cell img{width:100%;height:100%;object-fit:cover;display:block;filter:saturate(.85)}',
    '.mn-num{display:grid;place-items:end start;padding:0 0 18px 20px;font:500 46px/1 "VE Inter",Inter,sans-serif;letter-spacing:-0.04em;color:#8d8a84}'
  ].join('\n');

  var MIN_SCENES = [
    // a soft dark gradient along the bottom of the footage, under everything
    { id: 'shade', label: 'Soft bottom shade', start: 0, dur: 14.0, z: 4, css: CSS,
      html: '<div class="mn-full" style="background:linear-gradient(180deg,rgba(0,0,0,0) 58%,rgba(8,6,4,.55) 100%)"></div>',
      fn: function (Q) { return gsap.timeline(); } },
    // 1 · dark photo: notification cards build the line, a gold arc sweeps behind, squares twinkle
    { id: 'night', label: 'Night photo + notification cards', start: 1.7, dur: 2.16, z: 12, css: '',
      html: '<div class="mn-full" style="background:#05080f"><img id="nt-img" src="' + IMG + 'night.jpg" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:hue-rotate(190deg) saturate(.75) brightness(.8) contrast(1.05)">'
        + '<svg id="nt-arc" width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0"><defs><linearGradient id="nt-g" x1="0" x2="1"><stop offset="0" stop-color="#ffe07a"/><stop offset="1" stop-color="#f3b52a"/></linearGradient></defs>'
        + '<path d="M-80 1060 C 160 600, 720 430, 1160 520" fill="none" stroke="url(#nt-g)" stroke-width="30" stroke-linecap="round"/></svg>'
        + [[140, 300], [880, 210], [960, 760], [120, 1180], [620, 1420], [930, 1330], [300, 1600], [760, 1700], [80, 700], [520, 160]].map(function (p, i) { return '<i class="mn-sq" id="nt-s' + i + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px"></i>'; }).join('')
        + [[700, 1150], [210, 520], [890, 980]].map(function (p, i) { return '<i class="mn-dash" id="nt-d' + i + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px"></i>'; }).join('')
        + '<div class="mn-card" id="nt-c1" style="left:500px;top:640px"><span class="mn-card__ic">' + mIcon('people', 40) + '</span><span class="mn-card__t">'
        + wordsHtml('nt-a', [['accept', 's', 1.78], ['that', 's', 2.02], ['all', 's', 2.22], ['of', 's', 2.38], ['your', 's', 2.48], ['heroes', 's', 2.58]]) + '</span></div>'
        + '<div class="mn-card" id="nt-c2" style="left:120px;top:1010px;width:400px"><span class="mn-card__ic">' + mIcon('bolt', 40) + '</span><span class="mn-card__t">'
        + wordsHtml('nt-b', [['are', 's', 2.86], ['full', 's', 3.0], ['of', 's', 3.16], ['sh*t.', 's', 3.28]]) + '</span></div></div>',
      fn: function (Q) { var tl = gsap.timeline(), host = Q('#nt-img').parentNode, arc = Q('#nt-arc path'), L = arc.getTotalLength ? arc.getTotalLength() : 1500;
        tl.fromTo(Q('#nt-img'), { scale: 1.08 }, { scale: 1, duration: 2.16, ease: 'power1.out' }, 0);
        tl.fromTo(arc, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 0.6, ease: 'power3.out' }, 0.04);
        tl.fromTo(Q('#nt-c1'), { autoAlpha: 0, y: 30, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'power3.out' }, 0.02);
        tl.fromTo(Q('#nt-c2'), { autoAlpha: 0, y: 30, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'power3.out' }, 1.1);
        buildWords(tl, host, 1.7);
        for (var i = 0; i < 10; i++) {
          var a = 0.08 + (i * 0.137) % 1.2;
          tl.fromTo(Q('#nt-s' + i), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, a);
          tl.to(Q('#nt-s' + i), { autoAlpha: 0, duration: 0.01 }, a + 0.34 + (i % 3) * 0.12);
          tl.to(Q('#nt-s' + i), { autoAlpha: 1, duration: 0.01 }, a + 0.62 + (i % 2) * 0.2);
        }
        [0, 1, 2].forEach(function (i) { tl.fromTo(Q('#nt-d' + i), { autoAlpha: 0, scaleY: 0 }, { autoAlpha: 1, scaleY: 1, duration: 0.24, ease: 'power3.out' }, 0.3 + i * 0.35); });
        return tl; } },
    // 2 · footage: a rounded picture-in-picture card of a marble god pops in under "aren't gods"
    { id: 'pip', label: 'Picture-in-picture card', start: 3.86, dur: 1.14, z: 11, css: '',
      html: '<div id="pp-c" style="position:absolute;left:400px;top:1215px;width:280px;height:350px;border-radius:36px;overflow:hidden;border:3px solid rgba(255,250,240,.75);box-shadow:0 24px 50px -20px rgba(0,0,0,.7)">'
        + '<img src="' + IMG + 'statue.jpg" alt="" style="width:100%;height:100%;object-fit:cover;display:block"></div>',
      fn: function (Q) { var tl = gsap.timeline();
        tl.fromTo(Q('#pp-c'), { autoAlpha: 0, y: 60, scale: 0.7 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.32, ease: 'expo.out' }, 0.46);
        tl.fromTo(Q('#pp-c img'), { scale: 1.12 }, { scale: 1, duration: 0.68, ease: 'none', immediateRender: false }, 0.46);
        return tl; } },
    // 3 · light equation: REGULAR + ONE THING = HERO, a gold L-bar rising under each term
    { id: 'eq', label: 'Equation with rising bars', start: 6.3, dur: 1.38, z: 12, css: '',
      html: '<div class="mn-full mn-light"><i class="mn-ring" style="left:-420px;top:-420px;width:1000px;height:1000px"></i>'
        + '<div class="mn-dk" id="eq-top" style="position:absolute;left:0;width:1080px;top:560px;display:flex;justify-content:center;gap:.26em;font-size:40px;color:#6d6b66;transform:scaleX(1.08)">'
        + wordsHtml('eq-w', [['particularly', 's', 6.54], ['good', 's', 6.86], ['at', 's', 7.16]]).replace(/mn-s/g, 'mn-q') + '</div>'
        + [['person', 'Regular', 230, 6.38], ['target', 'One thing', 540, 7.26], ['crown', 'Hero', 850, 7.46]].map(function (t, i) {
            return '<div id="eq-t' + i + '" data-t="' + t[3] + '" style="position:absolute;left:' + (t[2] - 140) + 'px;width:280px;top:700px;text-align:center;color:#22242a">' + mIcon(t[0], 66) + '<div class="mn-dk" style="margin-top:8px">' + t[1] + '</div></div>'; }).join('')
        + [['+', 385, 6.54], ['=', 695, 7.42]].map(function (o, i) { return '<div class="mn-dk" id="eq-o' + i + '" data-t="' + o[2] + '" style="position:absolute;left:' + (o[1] - 20) + 'px;top:770px;width:40px;text-align:center;color:#8b887f">' + o[0] + '</div>'; }).join('')
        + [[230, 300, 6.38], [540, 520, 7.26], [850, 760, 7.46]].map(function (b, i) {
            return '<div id="eq-b' + i + '" data-t="' + b[2] + '" style="position:absolute;left:' + (b[0] - 40) + 'px;top:' + (1660 - b[1]) + 'px;width:110px;height:' + b[1] + 'px;transform-origin:50% 100%">'
              + '<i style="position:absolute;left:0;top:0;width:110px;height:24px;background:linear-gradient(90deg,#f8d25a,#e6a823);clip-path:polygon(0 0,100% 0,100% 100%,22px 100%)"></i>'
              + '<i style="position:absolute;right:0;top:0;width:26px;height:100%;background:linear-gradient(180deg,#f4c03a,#f7dc8a 70%,rgba(247,220,138,0))"></i></div>'; }).join('') + '</div>',
      fn: function (Q) { var tl = gsap.timeline(), base = 6.3;
        Q('#eq-top').querySelectorAll('.mn-w').forEach(function (el) { tl.fromTo(el, { autoAlpha: 0, y: 12, filter: 'blur(6px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.16, ease: 'power2.out' }, parseFloat(el.getAttribute('data-t')) - base); });
        [0, 1, 2].forEach(function (i) {
          var t = Q('#eq-t' + i), b = Q('#eq-b' + i), at = parseFloat(t.getAttribute('data-t')) - base;
          tl.fromTo(t, { autoAlpha: 0, y: 24, filter: 'blur(6px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.22, ease: 'power3.out' }, at);
          tl.fromTo(b, { scaleY: 0 }, { scaleY: 1, duration: 0.42, ease: 'power3.out' }, at + 0.02);
        });
        [0, 1].forEach(function (i) { var o = Q('#eq-o' + i); tl.fromTo(o, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.16, ease: 'power2.out' }, parseFloat(o.getAttribute('data-t')) - base); });
        return tl; } },
    // 4 · light bars: ONE THING climbs, EVERYTHING ELSE collapses as it is said
    { id: 'bars', label: 'Bar chart: one thing vs everything else', start: 8.26, dur: 1.69, z: 12, css: '',
      html: '<div class="mn-full mn-light"><i class="mn-ring" style="left:-380px;top:-460px;width:980px;height:980px"></i><i class="mn-ring" style="left:760px;top:1240px;width:700px;height:700px;border-width:90px"></i>'
        + '<div id="br-top" style="position:absolute;left:0;width:1080px;top:520px;text-align:center;transform:scaleX(1.08)">'
        + '<div style="display:flex;justify-content:center;gap:.26em">' + wordsHtml('br-a', [['literally', 's', 8.3]]).replace(/mn-s/g, 'mn-q') + '</div>'
        + '<div style="display:flex;justify-content:center;gap:.24em;margin-top:6px">' + wordsHtml('br-b', [['everything', 's', 8.94], ['else', 's', 9.36]]).replace(/mn-s/g, 'mn-hd') + '</div></div>'
        + '<i style="position:absolute;left:330px;top:760px;width:190px;height:1160px;background:#ebe9e4;border-radius:6px 6px 0 0"></i><i style="position:absolute;left:560px;top:760px;width:190px;height:1160px;background:#ebe9e4;border-radius:6px 6px 0 0"></i>'
        + '<i id="br-f1" style="position:absolute;left:330px;top:0;width:190px;height:1920px;background:linear-gradient(180deg,#f9cf3b 0%,#fbe08a 55%,rgba(253,240,200,.2) 100%);border-radius:6px 6px 0 0"></i>'
        + '<i id="br-f2" style="position:absolute;left:560px;top:0;width:190px;height:1920px;background:linear-gradient(180deg,#f5a514 0%,#f8c35a 55%,rgba(250,220,160,.2) 100%);border-radius:6px 6px 0 0"></i>'
        + '<span class="mn-tagp" id="br-t1" style="left:174px;top:0">One thing</span><span class="mn-tagp" id="br-t2" style="left:768px;top:0">Everything else</span></div>',
      fn: function (Q) { var tl = gsap.timeline(), base = 8.26;
        Q('#br-top').querySelectorAll('.mn-w').forEach(function (el) { tl.fromTo(el, { autoAlpha: 0, y: 12, filter: 'blur(6px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.16, ease: 'power2.out' }, parseFloat(el.getAttribute('data-t')) - base); });
        tl.fromTo([Q('#br-f1'), Q('#br-t1')], { y: 1920 }, { y: 1000, duration: 0.45, ease: 'power3.out' }, 0.02);
        tl.to([Q('#br-f1'), Q('#br-t1')], { y: 820, duration: 1.1, ease: 'sine.inOut' }, 0.5);
        tl.fromTo([Q('#br-f2'), Q('#br-t2')], { y: 1920 }, { y: 880, duration: 0.45, ease: 'power3.out' }, 0.08);
        tl.to([Q('#br-f2'), Q('#br-t2')], { y: 1690, duration: 0.5, ease: 'power3.inOut' }, 1.08);
        tl.fromTo([Q('#br-t1'), Q('#br-t2')], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.3);
        return tl; } },
    // 5 · checkerboard of faces and numbers; on "wouldn't" most of the faces go dark
    { id: 'grid', label: 'Checkerboard of faces', start: 12.2, dur: 1.8, z: 12, css: '',
      html: (function () {
        var h = '<div class="mn-full" style="background:#f3efe6"><div id="gd-h" style="position:absolute;left:0;width:1080px;top:560px;text-align:center;transform:scaleX(1.08)">'
          + '<div style="display:flex;justify-content:center;align-items:baseline;gap:.24em">' + wordsHtml('gd-a', [['and', 's', 12.24]]).replace(/mn-s/g, 'mn-q') + wordsHtml('gd-b', [['most', 'b', 12.34], ['people', 'b', 12.48]]).replace(/mn-b/g, 'mn-b mn-or') + '</div>'
          + '<div style="display:flex;justify-content:center;gap:.24em;margin-top:2px">' + wordsHtml('gd-c', [['wouldn’t', 's', 12.76], ['pay', 's', 12.98], ['it.', 's', 13.12]]).replace(/mn-s/g, 'mn-q') + '</div></div><div id="gd-g">';
        var k = 0, n = 0, keep = { 9: 1, 20: 1 };
        for (var r = 0; r < 6; r++) for (var c = 0; c < 6; c++) {
          var x = c * 180, y = 820 + r * 180, i = r * 6 + c;
          if ((r + c) % 2 === 0) {
            var black = (i % 5 === 3);
            h += '<div class="mn-cell gd-c" data-d="' + (r + c) + '" style="left:' + x + 'px;top:' + y + 'px;background:#161616">'
              + (black ? '' : '<img src="' + IMG + 'p' + (k % 12 + 1) + '.jpg" alt=""><i class="gd-x' + (keep[i] ? ' is--keep' : '') + '" style="position:absolute;inset:0;background:#161616"></i>') + '</div>';
            if (!black) k++;
          } else {
            n += 2; h += '<div class="mn-cell mn-num gd-c" data-d="' + (r + c) + '" style="left:' + x + 'px;top:' + y + 'px">' + n + '</div>';
          }
        }
        return h + '</div></div>'; })(),
      fn: function (Q) { var tl = gsap.timeline(), base = 12.2, g = Q('#gd-g');
        Q('#gd-h').querySelectorAll('.mn-w').forEach(function (el) { tl.fromTo(el, { autoAlpha: 0, y: 14, filter: 'blur(6px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.16, ease: 'power2.out' }, parseFloat(el.getAttribute('data-t')) - base); });
        g.querySelectorAll('.gd-c').forEach(function (el) { tl.fromTo(el, { autoAlpha: 0, scale: 0.86 }, { autoAlpha: 1, scale: 1, duration: 0.22, ease: 'power3.out' }, 0.02 + parseFloat(el.getAttribute('data-d')) * 0.035); });
        tl.set(g.querySelectorAll('.gd-x'), { autoAlpha: 0 }, 0);
        g.querySelectorAll('.gd-x:not(.is--keep)').forEach(function (el, i) { tl.to(el, { autoAlpha: 1, duration: 0.08 }, 0.56 + (i * 0.029) % 0.3); });
        tl.fromTo(g, { y: 40 }, { y: 0, duration: 1.8, ease: 'none', immediateRender: false }, 0);
        return tl; } },
    // captions over the footage: small light words with big gold hero words, built word by word
    { id: 'cap', label: 'Captions', cap: true, start: 0, dur: 14.0, z: 20, css: '.mn-q{font:500 42px/1.1 "VE Inter",Inter,sans-serif;letter-spacing:-0.045em;color:#6d6b66}.mn-hd{font:800 70px/1.05 "VE Inter",Inter,sans-serif;letter-spacing:-0.06em;color:#1f2026}.mn-or{background:linear-gradient(180deg,#ffb347 0%,#f2771f 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;font-size:96px;filter:none}', html: capHtml,
      fn: function (Q) { var tl = gsap.timeline(), host = Q('.mn-cap').parentNode; buildWords(tl, host, 0); return tl; } }
  ];

  var SCENES = MIN_SCENES;
  var SFX = [{"src": "whoosh-short.mp3", "at": 1.7, "vol": 0.18, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 1.74, "vol": 0.1, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 2.8, "vol": 0.1, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 4.32, "vol": 0.14, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 6.3, "vol": 0.16, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 7.46, "vol": 0.12, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 8.26, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 9.34, "vol": 0.12, "dur": 0.6, "fade": 0.2}, {"src": "whoosh-short.mp3", "at": 12.2, "vol": 0.16, "dur": null, "fade": 0}, {"src": "impact-bass-2.mp3", "at": 12.76, "vol": 0.2, "dur": 1.2, "fade": 0.5}];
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

    var vig = slot.querySelector('.ve-vig'); if (vig) vig.style.display = 'none';
    var WARM = 'contrast(0.97) saturate(1.06) sepia(0.14) brightness(1.04)';
    var P = S.push / 100, A = '#ve-aroll-wrap';
    // calm camera: a focus-pull on the first frame, then one slow drift for the whole clip
    master.fromTo(aroll, { filter: WARM + ' blur(14px)' }, { filter: WARM + ' blur(0px)', duration: 0.5, ease: 'expo.out', immediateRender: false }, 0);
    master.fromTo(A, { scale: 1 + 0.1 * P }, { scale: 1 + 0.01 * P, duration: 0.5, ease: 'expo.out', immediateRender: false }, 0);
    master.fromTo(A, { scale: 1 + 0.01 * P }, { scale: 1 + 0.05 * P, duration: 13.5, ease: 'none', immediateRender: false }, 0.5);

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
