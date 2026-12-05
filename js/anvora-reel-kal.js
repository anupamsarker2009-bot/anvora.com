/* Anvora live reel edit: the raw clip plays in the page and GSAP edits it in real time.
   A master GSAP timeline is driven by the video's own clock: titles, cards, canvas backgrounds,
   punch-ins, the grade, a cutout layer for words behind the head and Web Audio sound hits.
   A Customise panel changes the edit live: colour, grade, captions, motion, timing, sound and shots. */
(function () {
  var BASE = '/videos/reel-edit/';
  var ID = 'kal';
  var BADGE = 'Edited live with GSAP';
  var DUR = 14.0;
  var SW = 1080, SH = 1920;
  var SRC = (window.VE_SRC_OVERRIDE || {})['kal'] || 'raw.mp4', STREAM = false;
  var ACCENT = { red: '#e3121b', ism: '#1d3cc0', doc: '#ff5a36', min: '#f5b82e', kal: '#e3141b', gls: '#8b6cf0', prc: '#8b6cf0' }[ID] || '#e3121b';
  var VEBG;
  function VEC(el) { var c = el.getContext('2d'); c.scale(el.width / SW, el.height / SH); return c; }
    // ===== Framework edit: a black dot-grid stage with the speaker in a rounded panel at the bottom (his head pops out of it),
  // word-typed titles with one serif italic word, a glass quote card, a numbered framework list with a shine on each step,
  // a list-to-chip morph, a cost card, and single-word captions that hard-switch. All sizes measured on a 1080x1920 stage. =====
  var KRED = '#e3141b';
  var SANS = '"VE Inter",Inter,Arial,sans-serif', SERIF = '"Times New Roman",Times,Georgia,serif';
  // a centred title: lines of [word, 's' (sans) | 'f' (serif italic)]
  function kTitle(cls, top, lines) {
    return '<div class="kl-title ' + cls + '" style="top:' + top + 'px">' + lines.map(function (ln) {
      return '<div class="kl-tl">' + ln.map(function (w) { return '<span class="kl-tw' + (w[1] === 'f' ? ' kl-sf' : '') + '">' + w[0] + '</span>'; }).join(' ') + '</div>';
    }).join('') + '</div>';
  }
  function kType(tl, root, at, gap) {
    root.querySelectorAll('.kl-tw').forEach(function (el, i) {
      tl.fromTo(el, { autoAlpha: 0, filter: 'blur(8px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.14, ease: 'power2.out' }, at + i * gap);
    });
  }
  var KPERSON = '<svg viewBox="0 0 48 48" width="58" height="58" fill="currentColor"><circle cx="24" cy="16" r="8.5"/><path d="M7.5 42c1.6-9.6 8-14.6 16.5-14.6S38.9 32.4 40.5 42z"/></svg>';

  var KCSS = [
    '.ve-stage.is--raw .ve-wrap{clip-path:none!important}',
    '.kl-full{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden}',
    '.kl-bg{background:#09090a}',
    '.kl-dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.13) 1.4px,transparent 1.9px);background-size:30px 30px;background-position:15px 15px}',
    '.kl-vig{position:absolute;inset:0;background:radial-gradient(75% 55% at 50% 40%,rgba(0,0,0,0) 35%,rgba(0,0,0,.75) 100%)}',
    // titles: 46px opener size, 65px framework size, both very tight heavy sans + light serif italic
    '.kl-title{position:absolute;left:0;width:1080px;text-align:center;color:#fff;white-space:nowrap}',
    '.kl-tw{display:inline-block}',
    '.kl-tw.kl-sf{margin-left:.1em}',
    '.kl-t46{font:800 46px/52px ' + SANS + ';letter-spacing:-0.045em}',
    '.kl-t46 .kl-sf{font:italic 400 54px/52px ' + SERIF + ';letter-spacing:-0.01em}',
    '.kl-t65{font:800 65px/69px ' + SANS + ';letter-spacing:-0.045em}',
    '.kl-t65 .kl-sf{font:italic 400 82px/69px ' + SERIF + ';letter-spacing:-0.015em}',
    // glass card
    '.kl-glass{position:absolute;background:linear-gradient(180deg,#19191c 0%,#111113 100%);border:1.5px solid rgba(255,255,255,.26);border-radius:18px;box-shadow:0 0 0 1px rgba(255,255,255,.03),0 0 46px rgba(255,255,255,.07),inset 0 1px 0 rgba(255,255,255,.08)}',
    '.kl-qhead{display:flex;align-items:center;gap:24px;padding:34px 40px 28px;border-bottom:1px solid rgba(255,255,255,.08)}',
    '.kl-av{flex:none;width:92px;height:92px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff4b4f,' + KRED + ' 55%,#8d0a0f);display:grid;place-items:center;font:800 36px/1 ' + SANS + ';letter-spacing:-0.04em;color:#fff;box-shadow:0 0 0 3px #111113,0 0 0 5px rgba(227,20,27,.55)}',
    '.kl-qn{font:800 40px/1.1 ' + SANS + ';letter-spacing:-0.04em;color:#fff}',
    '.kl-qs{font:500 26px/1.3 ' + SANS + ';letter-spacing:-0.02em;color:#8d8d93;margin-top:4px}',
    '.kl-qx{margin-left:auto;align-self:flex-start;font:400 30px/1 ' + SANS + ';color:#6d6d72}',
    '.kl-qbody{padding:36px 42px 46px;font:800 62px/1.18 ' + SANS + ';letter-spacing:-0.045em;color:#45454b}',
    '.kl-qbody .kl-qw{display:inline-block}',
    '.kl-hl{position:relative;display:inline-block;padding:0 14px;margin-left:-14px}',
    '.kl-hl i{position:absolute;left:0;right:0;top:4px;bottom:0;background:' + KRED + ';border-radius:6px;transform-origin:0 50%;z-index:-1}',
    '.kl-hl{z-index:0}',
    // framework rows
    '.kl-row{position:absolute;left:183px;width:713px;height:136px;border-radius:5px;overflow:hidden;background:linear-gradient(90deg,#29292c 0%,#1f1f22 100%)}',
    '.kl-row__bar{position:absolute;left:0;top:0;width:15px;height:100%;background:linear-gradient(180deg,#ff2a30,#b80c12);transform-origin:50% 0}',
    '.kl-row__lit{position:absolute;inset:0;background:linear-gradient(90deg,#424246 0%,#2f2f33 100%);opacity:0}',
    '.kl-row__num{position:absolute;left:52px;top:0;height:136px;display:flex;align-items:center;font:600 43px/1 ' + SANS + ';letter-spacing:-0.03em;color:#d9d9dc}',
    '.kl-row__lab{position:absolute;left:117px;top:0;height:136px;display:flex;align-items:center;font:800 34px/1.1 ' + SANS + ';letter-spacing:-0.035em;color:#d4d4d7;white-space:nowrap}',
    '.kl-row__shine{position:absolute;top:0;left:0;width:170px;height:100%;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.34) 50%,rgba(255,255,255,0));transform:skewX(-18deg);opacity:0}',
    '.kl-row__edge{position:absolute;left:0;right:0;top:0;height:2px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55),rgba(255,255,255,0));opacity:0}',
    // cost card
    '.kl-chd{display:flex;align-items:center;padding:30px 36px 18px;font:600 30px/1.2 ' + SANS + ';letter-spacing:-0.02em;color:#c9c9ce}',
    '.kl-chd b{margin-left:auto;font-weight:400;color:#6d6d72}',
    '.kl-ci{position:relative;display:flex;align-items:center;gap:24px;height:80px;margin:0 22px;padding:0 14px;border-top:1px solid rgba(255,255,255,.07)}',
    '.kl-ci__n{flex:none;width:46px;height:46px;border-radius:9px;background:#26262a;display:grid;place-items:center;font:600 24px/1 ' + SANS + ';color:#8f8f95}',
    '.kl-ci__t{position:relative;font:600 34px/1 ' + SANS + ';letter-spacing:-0.03em;color:#e8e8ea}',
    '.kl-ci__x{position:absolute;left:-6px;right:-6px;top:50%;height:4px;margin-top:-2px;background:' + KRED + ';border-radius:2px;transform-origin:0 50%}',
    '.kl-keep{display:flex;align-items:center;gap:20px;margin:16px 22px 24px;padding:20px 26px;border-radius:12px;background:' + KRED + ';font:800 36px/1 ' + SANS + ';letter-spacing:-0.035em;color:#fff;box-shadow:0 0 34px rgba(227,20,27,.45)}',
    '.kl-keep svg{flex:none}',
    // end grid
    '.kl-box{position:absolute;left:213px;width:654px;height:102px;display:flex;align-items:center;justify-content:center;font:800 77px/1 ' + SANS + ';letter-spacing:-0.045em;color:#fff;white-space:nowrap}',
    '.kl-box i{position:absolute;inset:0;background:' + KRED + ';border-radius:6px;transform-origin:0 50%}',
    '.kl-box span{position:relative;display:inline-block;margin:0 .12em}',
    '.kl-sq{position:absolute;width:118px;height:118px;border-radius:16px;background:linear-gradient(160deg,#ff3036,#c00d13);color:rgba(255,255,255,.88);display:grid;place-items:center}',
    // captions: one word, hard switch. 55px, baseline 1301 in the split layout and 1227 full screen
    '.kl-cap{position:absolute;left:0;width:1080px;text-align:center;font:800 55px/55px ' + SANS + ';letter-spacing:-0.04em;color:#fff;white-space:nowrap;text-shadow:0 2px 14px rgba(0,0,0,.5)}'
  ].join('\n');

  // ---- the quote card (0-3.86)
  var QW = [['Accept', 1.78], ['that', 2.02], ['all', 2.22], ['of', 2.38], ['your', 2.48], ['heroes', 2.58], ['are', 2.86], ['full', 3.0], ['of', 3.16], ['sh*t.', 3.28]];
  function qw(i) { return '<span class="kl-qw" data-t="' + QW[i][1] + '">' + (i === 0 ? '“' : '') + QW[i][0] + (i === 9 ? '”' : '') + '</span>'; }
  var HOOK_HTML = kTitle('kl-t46', 122, [[['What', 's'], ['Jason', 'f'], ['Pargin', 'f']], [['Says', 's'], ['About', 's'], ['Your', 's'], ['Heroes', 's']]])
    + '<div class="kl-glass kl-quote" style="left:140px;top:500px;width:800px">'
    + '<div class="kl-qhead"><div class="kl-av">JP</div><div><div class="kl-qn">Jason Pargin</div><div class="kl-qs">Author</div></div><div class="kl-qx">✕</div></div>'
    + '<div class="kl-qbody">' + [0, 1, 2, 3].map(qw).join(' ') + '<br>' + [4, 5, 6].map(qw).join(' ') + '<br>'
    + '<span class="kl-hl"><i></i>' + [7, 8, 9].map(qw).join(' ') + '</span></div></div>';

  // ---- the framework list (5.0-9.95), local times
  var ROWS = [['01', 'Regular People'], ['02', 'Good At One Thing'], ['03', 'Sacrifice Everything Else']];
  var ACT = [0.22, 1.86, 2.92];
  var COST = ['Friends', 'Sleep', 'Weekends', 'Hobbies', 'Family dinners'];
  var LIST_HTML = '<div class="kl-list" style="position:absolute;inset:0">'
    + kTitle('kl-t65', 255, [[['The', 's'], ['Truth', 's'], ['About', 's']], [['Your', 's'], ['Heroes', 'f']]])
    + ROWS.map(function (r, i) {
      return '<div class="kl-row" style="top:' + (450 + i * 180) + 'px"><div class="kl-row__lit"></div><div class="kl-row__bar"></div>'
        + '<div class="kl-row__num">' + r[0] + '</div><div class="kl-row__lab">' + r[1] + '</div><div class="kl-row__edge"></div><div class="kl-row__shine"></div></div>';
    }).join('') + '</div>'
    + '<div class="kl-glass kl-cost" style="left:135px;top:470px;width:810px">'
    + '<div class="kl-chd">What it really costs<b>✕</b></div>'
    + COST.map(function (c, i) { return '<div class="kl-ci"><div class="kl-ci__n">' + (i + 1) + '</div><div class="kl-ci__t">' + c + '<i class="kl-ci__x"></i></div></div>'; }).join('')
    + '<div class="kl-keep"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5L19.5 7"/></svg>One thing, done very well</div></div>';

  // ---- the end (12.2-14)
  var END_HTML = kTitle('kl-t65 kl-endt', 200, [[['Most', 's'], ['People', 'f']]])
    + '<div class="kl-box" style="top:283px"><i></i><span data-t="0.56">Wouldn’t</span><span data-t="0.78">Pay</span><span data-t="0.92">It</span></div>'
    + (function () { var h = ''; for (var i = 0; i < 20; i++) h += '<div class="kl-sq" style="left:' + (201 + (i % 5) * 140) + 'px;top:' + (470 + Math.floor(i / 5) * 140) + 'px">' + KPERSON + '</div>'; return h; })();

  // ---- captions: one word at a time, split at the layout cuts so each word sits at the right height
  var KW = [['Jason', 0], ['Pargin', 0.32], ['says,', 0.8], ['accept', 1.78], ['that', 2.02], ['all', 2.22], ['of', 2.38], ['your', 2.48], ['heroes', 2.58], ['are', 2.86], ['full', 3.0], ['of', 3.16], ['sh*t.', 3.28],
    ['Your', 4.02], ['heroes', 4.08], ['aren’t', 4.38], ['gods,', 4.64], ['they’re', 5.06], ['just', 5.12], ['regular', 5.22], ['people', 5.46], ['who', 5.94], ['got', 6.38],
    ['particularly', 6.54], ['good', 6.86], ['at', 7.16], ['one', 7.26], ['thing', 7.42], ['by', 7.68], ['sacrificing', 7.92], ['literally', 8.26], ['everything', 8.94], ['else.', 9.36],
    ['That’s', 10.02], ['the', 10.4], ['price', 10.68], ['that', 10.94], ['you', 11.18], ['pay', 11.26], ['for', 11.44], ['success,', 11.6], ['and', 12.24], ['most', 12.34],
    ['people', 12.48], ['wouldn’t', 12.76], ['pay', 12.98], ['it.', 13.12]];
  var FULLW = [[3.86, 5.0], [9.95, 12.2]], EDGES = [3.86, 5.0, 9.95, 12.2];
  function isFull(t) { return FULLW.some(function (w) { return t >= w[0] - 0.001 && t < w[1] - 0.001; }); }
  var capHtml = '';
  KW.forEach(function (w, i) {
    var a = w[1], b = i + 1 < KW.length ? KW[i + 1][1] : 14;
    var cuts = [a].concat(EDGES.filter(function (e) { return e > a + 0.001 && e < b - 0.001; })).concat([b]);
    for (var k = 0; k < cuts.length - 1; k++) {
      var s = cuts[k], e = cuts[k + 1];
      capHtml += '<div class="kl-cap" style="top:' + (isFull(s) ? 1180 : 1253.5) + 'px" data-start="' + s.toFixed(3) + '" data-duration="' + (e - s).toFixed(3) + '">' + w[0] + '</div>';
    }
  });

  var KAL_SCENES = [
    { id: 'bg', label: 'Split screen: speaker panel on a dot grid', start: 0, dur: 14.0, z: 0, css: KCSS,
      html: '<div class="kl-full kl-bg"><div class="kl-dots"></div><div class="kl-vig"></div></div>',
      fn: function (Q) { return gsap.timeline(); } },
    { id: 'hook', label: 'Title + quote card', start: 0, dur: 3.86, z: 12, css: '', html: HOOK_HTML,
      fn: function (Q) {
        var tl = gsap.timeline(), host = Q('.kl-title').parentNode;
        kType(tl, Q('.kl-title'), 0.02, 0.06);
        tl.fromTo(Q('.kl-quote'), { autoAlpha: 0, y: 46, scale: 0.92, filter: 'blur(12px)' }, { autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.5, ease: 'expo.out' }, 0.82);
        tl.fromTo(host.querySelectorAll('.kl-qhead > *'), { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 0.3, ease: 'power3.out', stagger: 0.06 }, 0.95);
        tl.fromTo(Q('.kl-qbody'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, 1.1);
        host.querySelectorAll('.kl-qw').forEach(function (el) {
          tl.to(el, { color: '#ffffff', duration: 0.1, ease: 'none' }, parseFloat(el.getAttribute('data-t')) - 0.03);
        });
        tl.fromTo(Q('.kl-hl i'), { scaleX: 0 }, { scaleX: 1, duration: 0.28, ease: 'expo.out' }, 2.98);
        tl.to(Q('.kl-quote'), { y: -14, duration: 2.6, ease: 'none' }, 1.3);
        return tl;
      } },
    { id: 'list', label: 'Framework list → chip → cost card', start: 5.0, dur: 4.95, z: 12, css: '', html: LIST_HTML,
      fn: function (Q) {
        var tl = gsap.timeline(), host = Q('.kl-list').parentNode;
        var rows = host.querySelectorAll('.kl-row'), title = Q('.kl-title');
        kType(tl, title, 0, 0.055);
        // the list drifts up while the rows come in, one after another
        tl.fromTo(Q('.kl-list'), { y: 52 }, { y: 0, duration: 1.0, ease: 'expo.out' }, 0);
        tl.to(Q('.kl-list'), { y: -16, duration: 2.2, ease: 'none' }, 1.0);
        rows.forEach(function (r, i) {
          var t = 0.1 + i * 0.08;
          tl.fromTo(r.querySelector('.kl-row__bar'), { scaleY: 0 }, { scaleY: 1, duration: 0.2, ease: 'power3.out' }, t);
          tl.fromTo(r, { autoAlpha: 0, x: -34 }, { autoAlpha: 1, x: 0, duration: 0.34, ease: 'power3.out' }, t);
          tl.set(r.querySelector('.kl-row__lab'), { filter: 'blur(7px)', opacity: 0.62 }, 0);
        });
        // each step lights up as it is said: lighter box, sharp white label, a shine across; the step before goes grey
        ACT.forEach(function (a, i) {
          var r = rows[i];
          tl.to(r.querySelector('.kl-row__lit'), { opacity: 1, duration: 0.16, ease: 'power2.out' }, a);
          tl.to(r.querySelector('.kl-row__lab'), { filter: 'blur(0px)', opacity: 1, color: '#ffffff', duration: 0.18, ease: 'power2.out' }, a);
          tl.to(r.querySelector('.kl-row__num'), { color: '#ffffff', duration: 0.18 }, a);
          tl.fromTo(r.querySelector('.kl-row__shine'), { x: -200, opacity: 1 }, { x: 760, opacity: 1, duration: 0.36, ease: 'power2.inOut' }, a);
          tl.set(r.querySelector('.kl-row__shine'), { opacity: 0 }, a + 0.37);
          tl.fromTo(r.querySelector('.kl-row__edge'), { opacity: 0 }, { opacity: 1, duration: 0.12, yoyo: true, repeat: 1 }, a);
          tl.fromTo(r, { scale: 1 }, { scale: 1.025, duration: 0.12, ease: 'power2.out', yoyo: true, repeat: 1 }, a);
          if (i) {
            var p = rows[i - 1];
            tl.to(p.querySelector('.kl-row__lit'), { opacity: 0, duration: 0.2 }, a);
            tl.to([p.querySelector('.kl-row__lab'), p.querySelector('.kl-row__num')], { color: '#86868c', duration: 0.2 }, a);
          }
        });
        // morph: the title and the other steps lift away, step 03 shrinks into the header chip, the cost card rises in
        var M = 3.26;
        tl.to([title, rows[0], rows[1]], { y: '-=72', autoAlpha: 0, filter: 'blur(10px)', duration: 0.36, ease: 'power2.in', stagger: 0.03 }, M);
        tl.to(rows[2], { y: 210 - (810 - 16), scale: 0.85, transformOrigin: '50% 0%', duration: 0.46, ease: 'expo.inOut' }, M);
        tl.fromTo(Q('.kl-cost'), { autoAlpha: 0, y: 90, scale: 0.94, filter: 'blur(14px)' }, { autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.5, ease: 'expo.out' }, M + 0.2);
        var items = host.querySelectorAll('.kl-ci');
        tl.fromTo(items, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.26, ease: 'power3.out', stagger: 0.05 }, M + 0.3);
        tl.set(Q('.kl-keep'), { autoAlpha: 0 }, 0);
        // "everything" strikes every item out, "else" hands over to the one thing that stays
        items.forEach(function (it, i) {
          tl.fromTo(it.querySelector('.kl-ci__x'), { scaleX: 0 }, { scaleX: 1, duration: 0.18, ease: 'power2.out' }, 3.94 + i * 0.07);
          tl.to(it.querySelector('.kl-ci__t'), { color: '#5c5c62', duration: 0.18 }, 3.94 + i * 0.07);
        });
        tl.fromTo(Q('.kl-keep'), { autoAlpha: 0, scale: 0.9, y: 10 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.32, ease: 'back.out(1.6)' }, 4.36);
        return tl;
      } },
    { id: 'end', label: 'Most people wouldn’t pay it', start: 12.2, dur: 1.8, z: 12, css: '', html: END_HTML,
      fn: function (Q) {
        var tl = gsap.timeline(), host = Q('.kl-title').parentNode;
        var tw = host.querySelectorAll('.kl-tw');
        tl.fromTo(tw[0], { autoAlpha: 0, filter: 'blur(8px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.14 }, 0.12);
        tl.fromTo(tw[1], { autoAlpha: 0, filter: 'blur(8px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.14 }, 0.26);
        tl.fromTo(Q('.kl-box i'), { scaleX: 0 }, { scaleX: 1, duration: 0.26, ease: 'expo.out' }, 0.54);
        host.querySelectorAll('.kl-box span').forEach(function (s) {
          tl.fromTo(s, { autoAlpha: 0, filter: 'blur(8px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.14 }, parseFloat(s.getAttribute('data-t')));
        });
        var sq = host.querySelectorAll('.kl-sq');
        tl.fromTo(sq, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'expo.out', stagger: 0.016 }, 0.04);
        // on "wouldn't" every square but one goes dark, in a scattered order
        var order = [3, 17, 8, 0, 14, 6, 19, 11, 2, 16, 9, 5, 18, 1, 13, 7, 15, 4, 10];
        order.forEach(function (n, k) {
          tl.to(sq[n], { background: '#27272b', color: 'rgba(255,255,255,.22)', duration: 0.14, ease: 'none' }, 0.58 + k * 0.022);
        });
        tl.to(sq[12], { scale: 1.1, boxShadow: '0 0 0 4px #09090a, 0 0 0 7px ' + KRED + ', 0 0 44px rgba(227,20,27,.6)', duration: 0.3, ease: 'back.out(2)' }, 0.95);
        return tl;
      } },
    { id: 'cap', label: 'Captions', cap: true, start: 0, dur: 14.0, z: 20, css: '', html: capHtml,
      fn: function (Q) { return gsap.timeline(); } }
  ];

  var SCENES = KAL_SCENES;
  var SFX = [{"src": "whoosh-short.mp3", "at": 0.82, "vol": 0.16, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 2.98, "vol": 0.12, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 5.0, "vol": 0.14, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 5.22, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 6.86, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 7.92, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 8.26, "vol": 0.16, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 9.36, "vol": 0.11, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 12.2, "vol": 0.14, "dur": null, "fade": 0}, {"src": "impact-bass-2.mp3", "at": 12.76, "vol": 0.2, "dur": 1.2, "fade": 0.5}];
  var CUTS = [[0, 14]];
  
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
    var P = S.push / 100, A = '#ve-aroll-wrap', C = '#ve-cut-wrap', W = [A, C];
    master.set(aroll, { filter: 'contrast(1.06) saturate(0.94) brightness(0.97)' }, 0);
    // split layout: the clip at 88% in a panel with rounded top corners (x 66-1014, top 1404, video top 1124);
    // the cutout above the panel line lets the head pop out of the panel
    var SPLIT = { transformOrigin: '0% 0%', x: 65, y: 1124, scale: 0.88 };
    function split(t) {
      master.set(W, SPLIT, t);
      master.set(A, { clipPath: 'inset(318.2px 1.2px 0px 1.2px round 45px 45px 0px 0px)' }, t);
      master.set(C, { clipPath: 'inset(0px 0px 1601.8px 0px)', autoAlpha: 1 }, t);
    }
    // full screen: hard cut, then a slow push-in
    function full(t, d) {
      master.set(W, { transformOrigin: '50% 36%', x: 0, y: 0, scale: 1 }, t);
      master.set(A, { clipPath: 'inset(0px 0px 0px 0px round 0px 0px 0px 0px)' }, t);
      master.set(C, { autoAlpha: 0 }, t);
      master.fromTo(A, { scale: 1 }, { scale: 1 + 0.055 * d * P, duration: d, ease: 'none', immediateRender: false }, t);
    }
    if (S.off.bg) { full(0, 14); }
    else { split(0); full(3.86, 1.14); split(5.0); full(9.95, 2.25); split(12.2); }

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
