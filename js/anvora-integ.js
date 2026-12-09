/* Anvora integration stack: tool cards cascade in with their logo chips popping one by one, the view drifts
   to keep the stack centred, then ports light up on each card, elbow lines draw out to a hub tile that grows
   in, and the camera pushes in. Measured frame by frame from a reference clip; our own icons, glyphs and words.
   A paused GSAP timeline drives every value; Canvas 2D draws each frame, so the preview and the MP4 match. */
(function () {
  if (window.anvIS) return;
  var FORMATS = { '16x9': [1920, 1080], '9x16': [1080, 1920], '1x1': [1080, 1080], '4x5': [1080, 1350] };
  var REF_W = 1916, REF_H = 1014, FRAME_DX = 950.95 - REF_W / 2, FRAME_DY = 542.5 - REF_H / 2;   // the reference frame; every distance below is in its pixels
  var LOOKS = {
    olive: { bg: '#ECEBE2', ink: '#212E03', card: '#ECEBE2', chip: '#EFEDE5' },
    espresso: { bg: '#F5EDE3', ink: '#261B15', card: '#F5EDE3', chip: '#FBF5EC' },
    night: { bg: '#14160F', ink: '#E7E4D6', card: '#1B1E14', chip: '#262A1D' },
    paper: { bg: '#FFFFFF', ink: '#111111', card: '#FFFFFF', chip: '#F4F4F2' }
  };
  // timings fitted to the reference (30 fps): see the comments in DEF
  var MOTIONS = {
    reference: { panDist: 200, panDur: 1.85, panEase: 'expo.out', firstAt: 0.73, cardGap: 0.63, slideDist: 140, slideDur: 2.4, slideEase: 'expo.out', chipLag: 40,
      chipGap: 0.12, chipDur: 0.25, chipEase: 'back.out(1.7)', chipFrom: 40, connectAfter: 1.6, portLead: 0.19, lineDur: 0.7, lineEase: 'none', lineStagger: 0,
      hubDelay: 0.01, hubDur: 0.6, hubEase: 'power3.out', hubSpin: 0, pushAfter: 0.34, pushDur: 0.62, pushAmt: 6.7, pushEase: 'power2.in' },
    snappy: { panDist: 160, panDur: 1.1, panEase: 'expo.out', firstAt: 0.45, cardGap: 0.4, slideDist: 120, slideDur: 1.2, slideEase: 'expo.out', chipLag: 30,
      chipGap: 0.08, chipDur: 0.2, chipEase: 'back.out(2.2)', chipFrom: 30, connectAfter: 0.9, portLead: 0.12, lineDur: 0.45, lineEase: 'power2.inOut', lineStagger: 0.05,
      hubDelay: 0, hubDur: 0.45, hubEase: 'back.out(1.6)', hubSpin: -12, pushAfter: 0.3, pushDur: 0.8, pushAmt: 5, pushEase: 'power2.inOut' },
    calm: { panDist: 120, panDur: 2.6, panEase: 'power3.out', firstAt: 1, cardGap: 0.9, slideDist: 90, slideDur: 2.2, slideEase: 'power4.out', chipLag: 24,
      chipGap: 0.18, chipDur: 0.4, chipEase: 'power3.out', chipFrom: 70, connectAfter: 1.8, portLead: 0.2, lineDur: 1.1, lineEase: 'sine.inOut', lineStagger: 0.12,
      hubDelay: 0.1, hubDur: 0.9, hubEase: 'power3.out', hubSpin: 0, pushAfter: 0.6, pushDur: 1.6, pushAmt: 4, pushEase: 'sine.inOut' }
  };
  var CARDS = [
    { label: 'CRM', icon: 'database', chips: 'S., :nodes, :cloud' },
    { label: 'Call Recordings', icon: 'wave', chips: 'Z, :burst' },
    { label: 'Enrichment Tools', icon: 'grid', chips: ':quarter, 6, :spark' }
  ];
  var ICONS = [['database', 'Database'], ['wave', 'Sound wave'], ['grid', 'Grid'], ['chart', 'Chart'], ['users', 'People'], ['mail', 'Mail'], ['bolt', 'Lightning'],
    ['globe', 'Globe'], ['chat', 'Chat'], ['calendar', 'Calendar'], ['cart', 'Cart'], ['doc', 'Document'], ['star', 'Star']];
  var SHAPES = ['nodes', 'cloud', 'burst', 'quarter', 'spark', 'ring', 'bolt', 'wave', 'tri', 'plus', 'heart', 'dot'];
  var MAX_CARDS = 5, MAX_CHIPS = 6;
  var ANV_MARK = 'M712 2H1070C1112 2 1140 38 1128 75C1060 290 1000 480 920 670H1320A102 102 0 0 1 1422 772V1318H1135A305 305 0 0 1 830 1013V850C720 1060 600 1200 500 1298C488 1308 472 1312 455 1312H62C14 1312 -12 1248 18 1205C380 800 560 430 655 45C662 18 684 2 712 2Z';
  var FONTS = { serif: '"Times New Roman",Times,Georgia,serif', georgia: 'Georgia,"Times New Roman",serif', haffer: '"Haffer VF",Arial,sans-serif', sans: 'Inter,Arial,Helvetica,sans-serif' };

  // ---------- geometry (reference pixels, at rest)
  function layout(st) {
    var n = st.cards.length, sx = st.stepX, sy = st.stepY, cw = st.cardW, ch = st.cardH, g = st.ring;
    var shift = (3 - n) / 2;   // keep the stack where three cards sit in the example
    var cards = st.cards.map(function (c, i) {
      var X = 318 + (i + shift) * sx, Y = 351 + (i + shift) * sy;
      return { X: X, Y: Y, ix: X + g, iy: Y + g, iw: cw - 2 * g, ih: ch - 2 * g, px: X + cw - g, py: Y + g + (ch - 2 * g) * 0.5 };
    });
    var last = cards[n - 1], hs = st.hubSize, hcx = last.px + 217 + st.hubX, hcy = cards[0].Y + 24 + st.hubY;
    var hub = { cx: hcx, cy: hcy, x: hcx - hs / 2, y: hcy - hs / 2, s: hs };
    var m = n - 1, lines = [];
    cards.forEach(function (c, i) {
      var p = [[c.px, c.py]];
      if (i < m || n === 1 && c.py <= hub.y + hub.s) {
        var ey = m > 1 ? hub.y + hs * (0.35 + 0.3 * i / (m - 1)) : hub.y + hs * 0.5;
        if (n === 1) ey = c.py;
        var ex = Math.max(c.px + 30, hub.x - 82 - (m - 1 - i) * 101);
        if (Math.abs(ey - c.py) < 0.5) p.push([hub.x, ey]);
        else p.push([ex, c.py], [ex, ey], [hub.x, ey]);
      } else {
        var bx = hub.cx + 5 * hs / 232;
        p.push([bx, c.py], [bx, hub.y + hs]);
      }
      var len = 0; for (var k = 1; k < p.length; k++) len += Math.abs(p[k][0] - p[k - 1][0]) + Math.abs(p[k][1] - p[k - 1][1]);
      lines.push({ pts: p, len: len });
    });
    var x0 = Math.min(cards[0].X, hub.x), x1 = Math.max(last.X + cw, hub.x + hs), y0 = Math.min(cards[0].Y, hub.y), y1 = Math.max(last.Y + ch, hub.y + hs);
    return { cards: cards, hub: hub, lines: lines, box: { x0: x0, y0: y0, x1: x1, y1: y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 } };
  }
  function parseChips(s) {
    return String(s || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean).slice(0, MAX_CHIPS);
  }

  // ---------- the motion: one paused GSAP timeline animating a plain state object
  function times(st) {
    var n = st.cards.length, T = [];
    for (var i = 0; i < n; i++) T.push(i === 0 ? (st.firstOnScreen ? 0 : 0.04) : st.firstAt + (i - 1) * st.cardGap);
    var lastT = T[n - 1], connect = lastT + st.connectAfter, push = connect + st.pushAfter;
    var ends = [push + st.pushDur, connect + st.lineDur + st.lineStagger * (n - 1), connect + st.hubDelay + st.hubDur];
    return { card: T, connect: connect, push: push, end: Math.max.apply(null, ends) };
  }
  function total(st) { return Math.max(0.5, times(st).end + st.hold); }
  function build(st) {
    var g = window.gsap, n = st.cards.length, tm = times(st);
    var A = { pan: 0, push: 0, hub: 0, hubRot: 0, ports: 0, cards: [], lines: [] };
    var tl = g.timeline({ paused: true });
    tl.fromTo(A, { pan: st.panDist }, { pan: 0, duration: Math.max(0.01, st.panDur), ease: st.panEase }, 0);
    st.cards.forEach(function (c, i) {
      var chips = parseChips(c.chips), C = { on: 0, x: 0, cx: 0, lift: 0, chips: chips.map(function () { return { p: 0 }; }) }, t0 = tm.card[i];
      A.cards.push(C);
      var already = i === 0 && st.firstOnScreen;
      if (already) { C.on = 1; tl.fromTo(C, { lift: 1 }, { lift: 0, duration: 0.2, ease: 'power2.out' }, 0); }
      else {
        tl.set(C, { on: 1 }, t0);
        tl.fromTo(C, { x: st.slideDist }, { x: 0, duration: Math.max(0.01, st.slideDur), ease: st.slideEase, immediateRender: false }, t0);
        tl.fromTo(C, { lift: 1 }, { lift: 0, duration: 0.2, ease: 'power2.out', immediateRender: false }, t0);
      }
      tl.fromTo(C, { cx: st.chipLag }, { cx: 0, duration: Math.max(0.01, st.slideDur), ease: st.slideEase, immediateRender: already }, already ? 0 : t0);
      chips.forEach(function (ch, j) {
        if (already && j === 0) { C.chips[0].p = 1; return; }
        tl.fromTo(C.chips[j], { p: 0 }, { p: 1, duration: Math.max(0.01, st.chipDur), ease: st.chipEase, immediateRender: false }, t0 + (already ? j * st.chipGap + 0.04 : j * st.chipGap));
      });
    });
    tl.fromTo(A, { ports: 0 }, { ports: 1, duration: 0.12, ease: 'back.out(2)', immediateRender: false }, Math.max(0, tm.connect - st.portLead));
    for (var i = 0; i < n; i++) {
      var L = { p: 0 }; A.lines.push(L);
      tl.fromTo(L, { p: 0 }, { p: 1, duration: Math.max(0.01, st.lineDur), ease: st.lineEase, immediateRender: false }, tm.connect + i * st.lineStagger);
    }
    tl.fromTo(A, { hub: 0, hubRot: st.hubSpin }, { hub: 1, hubRot: 0, duration: Math.max(0.01, st.hubDur), ease: st.hubEase, immediateRender: false }, tm.connect + st.hubDelay);
    tl.fromTo(A, { push: 0 }, { push: st.pushAmt / 100, duration: Math.max(0.01, st.pushDur), ease: st.pushEase, immediateRender: false }, tm.push);
    tl.to({}, { duration: 0.001 }, total(st));
    return { tl: tl, A: A, tm: tm };
  }

  // ---------- drawing helpers
  function rr(x, X, Y, W, H, R) {
    R = Math.max(0, Math.min(R, W / 2, H / 2));
    x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath();
  }
  function rgba(hex, a) {
    var h = String(hex).replace('#', ''); if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
    var v = parseInt(h, 16); return 'rgba(' + (v >> 16 & 255) + ',' + (v >> 8 & 255) + ',' + (v & 255) + ',' + a + ')';
  }
  var markPath = null;
  function icon(x, kind, cx, cy, s, fg, bg) {   // s = half size; drawn in fg on a bg block
    x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = fg; x.strokeStyle = fg; x.lineCap = 'round'; x.lineJoin = 'round';
    var i;
    if (kind === 'database') {
      var w = 0.56, top = -0.6, band = 0.36, ry = 0.17;
      for (i = 2; i >= 0; i--) {   // three discs, the top one with its lid
        var y = top + i * (band + 0.05);
        x.beginPath(); x.ellipse(0, y + band, w, ry, 0, 0, Math.PI); x.lineTo(-w, y); x.ellipse(0, y, w, ry, 0, Math.PI, 0, true); x.closePath(); x.fill();
        x.fillStyle = bg; x.beginPath(); x.arc(-w * 0.62, y + band * 0.62, 0.045, 0, 7); x.fill(); x.beginPath(); x.arc(-w * 0.4, y + band * 0.75, 0.045, 0, 7); x.fill(); x.fillStyle = fg;
      }
      x.fillStyle = fg; x.beginPath(); x.ellipse(0, top, w, ry, 0, 0, 7); x.fill();
      x.strokeStyle = bg; x.lineWidth = 0.05; x.beginPath(); x.ellipse(0, top, w, ry, 0, 0, Math.PI); x.stroke();
    } else if (kind === 'wave') {
      var hs = [0.22, 0.55, 0.95, 0.7, 0.42];
      x.lineWidth = 0.14;
      hs.forEach(function (h, k) { var xx = -0.5 + k * 0.25; x.beginPath(); x.moveTo(xx, -h * 0.62); x.lineTo(xx, h * 0.62); x.stroke(); });
    } else if (kind === 'grid') {
      for (i = 0; i < 4; i++) { rr(x, (i % 2 ? 0.07 : -0.6), (i > 1 ? 0.07 : -0.6), 0.53, 0.53, 0.1); x.fill(); }
    } else if (kind === 'chart') {
      [[-0.55, 0.3], [-0.2, 0.75], [0.15, 0.5], [0.5, 1]].forEach(function (b) { rr(x, b[0], 0.6 - b[1] * 1.15, 0.24, b[1] * 1.15, 0.06); x.fill(); });
    } else if (kind === 'users') {
      x.beginPath(); x.arc(-0.22, -0.25, 0.22, 0, 7); x.fill(); x.beginPath(); x.ellipse(-0.22, 0.45, 0.4, 0.3, 0, Math.PI, 0); x.fill();
      x.beginPath(); x.arc(0.3, -0.18, 0.17, 0, 7); x.fill(); x.beginPath(); x.ellipse(0.32, 0.45, 0.3, 0.24, 0, Math.PI, 0); x.fill();
    } else if (kind === 'mail') {
      rr(x, -0.62, -0.42, 1.24, 0.84, 0.12); x.fill(); x.strokeStyle = bg; x.lineWidth = 0.09; x.beginPath(); x.moveTo(-0.5, -0.3); x.lineTo(0, 0.08); x.lineTo(0.5, -0.3); x.stroke();
    } else if (kind === 'bolt') {
      x.beginPath(); x.moveTo(0.12, -0.7); x.lineTo(-0.42, 0.08); x.lineTo(-0.02, 0.08); x.lineTo(-0.14, 0.7); x.lineTo(0.42, -0.1); x.lineTo(0.02, -0.1); x.closePath(); x.fill();
    } else if (kind === 'globe') {
      x.lineWidth = 0.09; x.beginPath(); x.arc(0, 0, 0.6, 0, 7); x.stroke(); x.beginPath(); x.ellipse(0, 0, 0.26, 0.6, 0, 0, 7); x.stroke();
      x.beginPath(); x.moveTo(-0.6, 0); x.lineTo(0.6, 0); x.moveTo(-0.5, -0.32); x.lineTo(0.5, -0.32); x.moveTo(-0.5, 0.32); x.lineTo(0.5, 0.32); x.stroke();
    } else if (kind === 'chat') {
      rr(x, -0.62, -0.5, 1.24, 0.86, 0.22); x.fill(); x.beginPath(); x.moveTo(-0.3, 0.3); x.lineTo(-0.38, 0.66); x.lineTo(0.05, 0.32); x.fill();
      x.fillStyle = bg; for (i = -1; i <= 1; i++) { x.beginPath(); x.arc(i * 0.25, -0.07, 0.075, 0, 7); x.fill(); }
    } else if (kind === 'calendar') {
      rr(x, -0.58, -0.48, 1.16, 1.08, 0.12); x.fill(); x.fillStyle = bg; x.fillRect(-0.48, -0.18, 0.96, 0.66); x.fillStyle = fg;
      for (i = 0; i < 6; i++) x.fillRect(-0.4 + (i % 3) * 0.3, -0.08 + Math.floor(i / 3) * 0.28, 0.18, 0.16);
      x.lineWidth = 0.1; x.beginPath(); x.moveTo(-0.3, -0.62); x.lineTo(-0.3, -0.4); x.moveTo(0.3, -0.62); x.lineTo(0.3, -0.4); x.stroke();
    } else if (kind === 'cart') {
      x.lineWidth = 0.1; x.beginPath(); x.moveTo(-0.66, -0.5); x.lineTo(-0.45, -0.5); x.lineTo(-0.3, 0.25); x.lineTo(0.5, 0.25); x.lineTo(0.62, -0.3); x.lineTo(-0.38, -0.3); x.stroke();
      x.beginPath(); x.arc(-0.22, 0.48, 0.1, 0, 7); x.arc(0.42, 0.48, 0.1, 0, 7); x.fill();
    } else if (kind === 'doc') {
      x.beginPath(); x.moveTo(-0.45, -0.65); x.lineTo(0.2, -0.65); x.lineTo(0.48, -0.37); x.lineTo(0.48, 0.65); x.lineTo(-0.45, 0.65); x.closePath(); x.fill();
      x.fillStyle = bg; for (i = 0; i < 3; i++) x.fillRect(-0.3, -0.15 + i * 0.22, 0.62 - (i === 2 ? 0.25 : 0), 0.09);
    } else if (kind === 'star') {
      x.beginPath(); for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.28 : 0.68; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill();
    }
    x.restore();
  }
  function chipGlyph(x, tok, cx, cy, r, ink, font, paper) {   // a letter or one of our shapes inside a chip
    x.save(); x.translate(cx, cy); x.fillStyle = ink; x.strokeStyle = ink; x.lineCap = 'round'; x.lineJoin = 'round';
    if (tok.charAt(0) === ':') {
      var k = tok.slice(1).toLowerCase(), s = r * 0.75, i; x.scale(s, s);
      if (k === 'nodes') {
        x.lineWidth = 0.16; x.beginPath(); x.moveTo(-0.7, -0.6); x.lineTo(0.05, 0.1); x.lineTo(0.15, -0.75); x.moveTo(0.05, 0.1); x.lineTo(0.15, 0.55); x.stroke();
        [[-0.7, -0.6, 0.17], [0.15, -0.75, 0.15], [0.05, 0.1, 0.3], [0.15, 0.55, 0.2]].forEach(function (d) { x.beginPath(); x.arc(d[0], d[1], d[2], 0, 7); x.fill(); });
        x.fillStyle = paper; x.beginPath(); x.arc(0.05, 0.1, 0.15, 0, 7); x.fill(); x.fillStyle = ink;
      } else if (k === 'cloud') {
        x.beginPath(); x.arc(-0.45, 0.12, 0.38, 0, 7); x.arc(-0.05, -0.18, 0.48, 0, 7); x.arc(0.45, 0.02, 0.42, 0, 7); x.fill(); x.fillRect(-0.45, 0.05, 0.9, 0.45);
      } else if (k === 'burst') {
        x.beginPath(); for (i = 0; i < 18; i++) { var a = i * Math.PI / 9, rr2 = i % 2 ? 0.55 : 0.85; x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } x.closePath(); x.fill();
        x.fillStyle = paper; x.beginPath(); x.arc(0, 0, 0.36, 0, 7); x.fill(); x.fillStyle = ink;
      } else if (k === 'quarter') {
        x.save(); rr(x, -0.62, -0.62, 1.24, 1.24, 0.26); x.clip();
        x.beginPath(); x.moveTo(-0.7, -0.7); x.lineTo(0.7, -0.7); x.lineTo(0.7, 0.02); x.lineTo(0.02, 0.02); x.lineTo(0.02, 0.7); x.lineTo(-0.7, 0.7); x.closePath(); x.fill();
        x.globalAlpha = 0.45; x.beginPath(); x.moveTo(0.1, 0.1); x.arc(0.1, 0.1, 0.52, 0, Math.PI / 2); x.closePath(); x.fill(); x.restore();
      } else if (k === 'spark') {
        x.beginPath(); for (i = 0; i < 8; i++) { var b = -Math.PI / 2 + i * Math.PI / 4, q = i % 2 ? 0.2 : 0.82; x.lineTo(Math.cos(b) * q, Math.sin(b) * q); } x.closePath(); x.fill();
      } else if (k === 'ring') { x.lineWidth = 0.24; x.beginPath(); x.arc(0, 0, 0.55, 0, 7); x.stroke(); }
      else if (k === 'bolt') { x.beginPath(); x.moveTo(0.12, -0.8); x.lineTo(-0.45, 0.08); x.lineTo(-0.02, 0.08); x.lineTo(-0.14, 0.8); x.lineTo(0.45, -0.1); x.lineTo(0.02, -0.1); x.closePath(); x.fill(); }
      else if (k === 'wave') { x.lineWidth = 0.2; x.beginPath(); for (i = 0; i <= 24; i++) { var u = -0.8 + i / 24 * 1.6; x.lineTo(u, Math.sin(u * 5) * 0.32); } x.stroke(); }
      else if (k === 'tri') { x.beginPath(); x.moveTo(0, -0.7); x.lineTo(0.7, 0.55); x.lineTo(-0.7, 0.55); x.closePath(); x.fill(); }
      else if (k === 'plus') { x.lineWidth = 0.32; x.beginPath(); x.moveTo(-0.6, 0); x.lineTo(0.6, 0); x.moveTo(0, -0.6); x.lineTo(0, 0.6); x.stroke(); }
      else if (k === 'heart') { x.beginPath(); x.moveTo(0, 0.7); x.bezierCurveTo(-1, 0, -0.6, -0.85, 0, -0.3); x.bezierCurveTo(0.6, -0.85, 1, 0, 0, 0.7); x.fill(); }
      else { x.beginPath(); x.arc(0, 0, 0.42, 0, 7); x.fill(); }
    } else {
      var t = tok.slice(0, 3), core = t.replace(/[.,·]/g, '').length, fs = r * (core > 2 ? 0.95 : core > 1 ? 1.25 : 1.7);
      x.font = '700 ' + fs + 'px ' + font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, fs * 0.05);
    }
    x.restore();
  }
  function hubGlyph(x, kind, txt, s, fg, font) {
    x.save(); x.fillStyle = fg;
    if (kind === 'anvora') {
      if (!markPath && window.Path2D) markPath = new Path2D(ANV_MARK);
      var k = s * 0.56 / 1466; x.translate(-s * 0.28 + 20 * k, -s * 0.28 + 73 * k); x.scale(k, k); if (markPath) x.fill(markPath);
    } else if (kind === 'letter') {
      x.font = '700 ' + s * (String(txt).length > 1 ? 0.36 : 0.5) + 'px ' + font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(txt || 'A').slice(0, 2), 0, s * 0.02);
    } else icon(x, kind === 'spark' ? 'star' : kind, 0, 0, s * 0.3, fg, fg);
    x.restore();
  }

  // ---------- one frame
  function frame(x, W, H, st, B, t) {
    B.tl.seek(t, false);
    var A = B.A, L = layout(st), ink = st.ink, glyph = st.card, font = FONTS[st.font] || FONTS.serif;
    var S0 = Math.min(W / REF_W, H / REF_H) * st.size / 100;
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = st.bg; x.fillRect(0, 0, W, H);
    // reference frame centred, then the camera push-in about the middle of the diagram
    // the diagram's middle goes where it sits in the example frame (a touch right of and above centre)
    var cx = L.box.cx, cy = L.box.cy, z = 1 + A.push;
    var ox = W / 2 - (cx - FRAME_DX) * S0 + st.posX / 100 * W, oy = H / 2 - (cy - FRAME_DY) * S0 + st.posY / 100 * H;
    x.setTransform(S0 * z, 0, 0, S0 * z, ox + (cx - cx * z) * S0 + A.pan * S0 * z, oy + (cy - cy * z) * S0);
    var sc = S0 * z, sh = st.shadow / 100;
    // cards, back to front
    L.cards.forEach(function (c, i) {
      var C = A.cards[i]; if (!C || !C.on) return;
      var dx = C.x, X = c.X + dx, Y = c.Y, cw = st.cardW, ch = st.cardH, g = st.ring;
      // the outer ring area hides the card behind; it casts a soft shadow up onto it
      x.save();
      x.shadowColor = rgba(ink, (0.26 + 0.2 * C.lift) * sh); x.shadowBlur = (26 + 30 * C.lift) * sc; x.shadowOffsetY = (-5 - 4 * C.lift) * sc;
      rr(x, X, Y, cw, ch, st.radius); x.fillStyle = st.bg; x.fill(); x.restore();
      x.lineWidth = 1.3; x.strokeStyle = rgba(ink, 0.8); rr(x, X, Y, cw, ch, st.radius); x.stroke();
      var ix = X + g, iy = Y + g, iw = cw - 2 * g, ih = ch - 2 * g, ir = Math.max(2, st.radius - g * 0.55);
      rr(x, ix, iy, iw, ih, ir); x.fillStyle = st.card; x.fill();
      // icon block, flush with the card's left corners
      x.save(); rr(x, ix, iy, iw, ih, ir); x.clip(); x.fillStyle = ink; x.fillRect(ix, iy, st.blockW, ih); x.restore();
      icon(x, st.cards[i].icon, ix + st.blockW / 2, iy + ih / 2, Math.min(st.blockW, ih) * 0.5 * st.iconSize / 100, glyph, ink);
      x.lineWidth = 2; x.strokeStyle = rgba(ink, 0.5); rr(x, ix, iy, iw, ih, ir); x.stroke();
      // label
      var lx = ix + st.blockW + 33;
      x.fillStyle = ink; x.font = st.labelSize + 'px ' + font; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
      x.save(); x.beginPath(); x.rect(lx, iy, iw - st.blockW - 40, ih); x.clip();
      x.fillText(st.cards[i].label, lx, iy + 23 + st.labelSize * 0.66);
      // chips, later ones on top, the row sliding a little behind the card
      var r = st.chipD / 2, ccy = iy + ih * 0.62, chips = parseChips(st.cards[i].chips);
      chips.forEach(function (tok, j) {
        var p = C.chips[j] ? C.chips[j].p : 0; if (p <= 0.001) return;
        var ccx = lx + 3 + r + j * st.chipStep + C.cx, k = st.chipFrom / 100 + (1 - st.chipFrom / 100) * p;
        x.save(); x.globalAlpha = Math.min(1, p * 1.6); x.translate(ccx, ccy); x.scale(k, k);
        x.shadowColor = rgba(ink, 0.16 * sh); x.shadowBlur = 16 * sc * k; x.shadowOffsetY = 3 * sc * k;
        x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = st.chip; x.fill(); x.shadowColor = 'transparent';
        x.lineWidth = 1; x.strokeStyle = rgba(ink, 0.08); x.stroke();
        chipGlyph(x, tok, 0, 0, r, ink, font, st.chip);
        x.restore();
      });
      x.restore();
    });
    // lines, then the ports on top of them
    x.lineWidth = st.lineW; x.strokeStyle = st.line || ink; x.lineCap = 'butt'; x.lineJoin = 'miter';
    L.lines.forEach(function (ln, i) {
      var p = A.lines[i] ? A.lines[i].p : 0; if (p <= 0) return;
      var C = A.cards[i], dx = C ? C.x : 0, want = p * ln.len, pts = ln.pts;
      x.beginPath(); x.moveTo(pts[0][0] + dx + st.portR, pts[0][1]);
      for (var k = 1; k < pts.length && want > 0; k++) {
        var a = pts[k - 1], b = pts[k], ax = a[0] + (k === 1 ? dx + st.portR : 0), seg = Math.abs(b[0] - ax) + Math.abs(b[1] - a[1]), f = Math.min(1, want / (seg || 1));
        x.lineTo(ax + (b[0] - ax) * f, a[1] + (b[1] - a[1]) * f); want -= seg;
      }
      x.stroke();
    });
    if (A.ports > 0) L.cards.forEach(function (c, i) {
      var C = A.cards[i]; if (!C || !C.on) return;
      var k = Math.max(0, A.ports), R = st.portR * (0.35 + 0.65 * k);
      x.beginPath(); x.arc(c.px + C.x, c.py, R, 0, 7); x.fillStyle = st.card; x.fill();
      x.lineWidth = Math.max(1, st.portW * (0.4 + 0.6 * k)); x.strokeStyle = st.line || ink; x.stroke();
    });
    // hub
    if (A.hub > 0.001) {
      var hb = L.hub, hk = A.hub;
      x.save(); x.translate(hb.cx, hb.cy); x.rotate(A.hubRot * Math.PI / 180); x.scale(hk, hk);
      rr(x, -hb.s / 2, -hb.s / 2, hb.s, hb.s, hb.s * st.hubRound / 100); x.fillStyle = ink; x.fill();
      hubGlyph(x, st.hubGlyph, st.hubText, hb.s, glyph, font);
      x.restore();
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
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
  async function exportMp4(st, onProgress) {
    if (!window.VideoEncoder || !window.VideoFrame) throw new Error('unsupported');
    var f = FORMATS[st.format], w = f[0], h = f[1], fps = st.fps, bitrate = fps > 30 ? 16000000 : 10000000, n = Math.round(total(st) * fps);
    var codec = await pickCodec(w, h, fps, bitrate); if (!codec) throw new Error('codec');
    await loadScript(MUXER_URL, 'Mp4Muxer');
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'), failed = null, B = build(st);
    var muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory' });
    var enc = new VideoEncoder({ output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); }, error: function (e) { failed = e; } });
    enc.configure({ codec: codec, width: w, height: h, bitrate: bitrate, framerate: fps, avc: { format: 'avc' } });
    for (var i = 0; i < n; i++) {
      if (failed) throw failed;
      frame(x, w, h, st, B, i / fps);
      var fr = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      enc.encode(fr, { keyFrame: i % fps === 0 }); fr.close();
      while (enc.encodeQueueSize > 6) await yieldNow();
      if (i % 4 === 0) { onProgress(i / n); await yieldNow(); }
    }
    await enc.flush(); enc.close(); muxer.finalize(); B.tl.kill();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }

  // ---------- the timeline view under the preview: one row per moving part, bars where it moves
  function drawBars(g, W, H, st, B, t) {
    var T = total(st), tm = B.tm, n = st.cards.length, rows = [['View drifts', [[0, st.panDur]]]], dpr = W / (g.canvas.clientWidth || W);
    st.cards.forEach(function (c, i) {
      var t0 = tm.card[i], chips = parseChips(c.chips), dots = chips.map(function (q, j) { return i === 0 && st.firstOnScreen ? (j ? t0 + j * st.chipGap + 0.04 : 0) : t0 + j * st.chipGap; });
      rows.push([(c.label || 'Card ' + (i + 1)).slice(0, 18), i === 0 && st.firstOnScreen ? [] : [[t0, t0 + st.slideDur]], dots]);
    });
    rows.push(['Ports & lines', [[tm.connect - st.portLead, tm.connect - st.portLead + 0.12], [tm.connect, tm.connect + st.lineDur + st.lineStagger * (n - 1)]]]);
    rows.push(['Hub', [[tm.connect + st.hubDelay, tm.connect + st.hubDelay + st.hubDur]]]);
    rows.push(['Push in', [[tm.push, tm.push + st.pushDur]]]);
    var lab = 118 * dpr, rh = (H - 18 * dpr) / rows.length, X = function (s) { return lab + Math.max(0, Math.min(1, s / T)) * (W - lab - 8 * dpr); };
    g.clearRect(0, 0, W, H); g.font = 11 * dpr + 'px Haffer Mono,Arial,sans-serif'; g.textBaseline = 'middle';
    for (var s = 0; s <= T + 1e-6; s += 0.5) { var xx = X(s); g.fillStyle = 'rgba(128,128,128,.25)'; g.fillRect(xx, 0, 1, H - 14 * dpr); g.fillStyle = 'rgba(128,128,128,.8)'; g.fillText(s.toFixed(1) + 's', xx + 2 * dpr, H - 7 * dpr); }
    rows.forEach(function (r, i) {
      var y = i * rh + rh / 2; g.fillStyle = 'rgba(128,128,128,.95)'; g.fillText(r[0], 4 * dpr, y);
      r[1].forEach(function (b) { g.fillStyle = 'rgba(160,82,45,.85)'; rr(g, X(b[0]), y - rh * 0.22, Math.max(2 * dpr, X(b[1]) - X(b[0])), rh * 0.44, 3 * dpr); g.fill(); });
      (r[2] || []).forEach(function (d) { g.fillStyle = '#E0A458'; g.beginPath(); g.arc(X(d), y, 4 * dpr, 0, 7); g.fill(); });
    });
    g.fillStyle = 'rgba(220,60,60,.95)'; g.fillRect(X(t) - dpr, 0, 2 * dpr, H - 14 * dpr);
  }

  // ---------- widget
  var NUM_KEYS = ['iconSize', 'size', 'posX', 'posY', 'cardW', 'cardH', 'ring', 'radius', 'stepX', 'stepY', 'blockW', 'labelSize', 'chipD', 'chipStep', 'lineW', 'portR', 'portW', 'shadow',
    'hubSize', 'hubX', 'hubY', 'hubRound', 'hold', 'fps'];
  function Widget(root) {
    var cv = root.querySelector('[data-is-canvas]'), stage = root.querySelector('.anv-is__stage'), x = cv.getContext('2d');
    var bars = root.querySelector('[data-is-bars]'), bx = bars.getContext('2d'), list = root.querySelector('[data-is-cards]');
    var status = root.querySelector('[data-is-status]'), bar = root.querySelector('[data-is-progress]'), scrub = root.querySelector('[data-is-scrub]');
    var st = { format: '16x9', cards: CARDS.map(function (c) { return Object.assign({}, c); }) }, B = null;
    function all(k) { return root.querySelectorAll('[data-is-opt="' + k + '"]'); }
    function read(el) {
      var k = el.getAttribute('data-is-opt');
      if (el.type === 'checkbox') st[k] = el.checked;
      else if (el.type === 'range' || el.type === 'number' || el.hasAttribute('data-num')) { var v = parseFloat(el.value); if (isFinite(v)) st[k] = v; }
      else st[k] = el.value;
    }
    Array.prototype.forEach.call(root.querySelectorAll('[data-is-opt]'), read);
    function setOpt(k, v) { st[k] = v; Array.prototype.forEach.call(all(k), function (o) { if (o.type === 'checkbox') o.checked = !!v; else o.value = v; }); }
    function rebuild() { if (B) B.tl.kill(); B = build(st); info(); }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function renderCards() {
      list.innerHTML = st.cards.map(function (c, i) {
        return '<div class="anv-is__card"><b>Card ' + (i + 1) + '</b>'
          + '<label><span class="eyebrow anv-muted">Name</span><input type="text" maxlength="28" value="' + esc(c.label) + '" data-is-card="' + i + '" data-k="label"></label>'
          + '<label><span class="eyebrow anv-muted">Icon</span><select data-is-card="' + i + '" data-k="icon">' + ICONS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === c.icon ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'
          + '<label class="anv-is__chips"><span class="eyebrow anv-muted">Chips, in order (commas between)</span><input type="text" value="' + esc(c.chips) + '" data-is-card="' + i + '" data-k="chips"></label>'
          + (st.cards.length > 1 ? '<button type="button" class="anv-pill" data-is-del="' + i + '" aria-label="Remove card ' + (i + 1) + '">Remove</button>' : '') + '</div>';
      }).join('');
      root.querySelector('[data-is-add]').disabled = st.cards.length >= MAX_CARDS;
    }
    var playing = true, t = 0, last = 0;
    function size() {
      var f = FORMATS[st.format], dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 700;
      stage.style.aspectRatio = f[0] + ' / ' + f[1];
      cv.width = Math.round(Math.min(cw * dpr, f[0])); cv.height = Math.round(cv.width * f[1] / f[0]);
      var bw = bars.clientWidth || 600; bars.width = Math.round(bw * dpr); bars.height = Math.round((40 + 22 * (st.cards.length + 4)) * dpr);
    }
    function info() { root.querySelector('[data-is-len]').textContent = (Math.round(total(st) * 100) / 100) + ' s'; }
    function drawAt(tt) {
      frame(x, cv.width, cv.height, st, B, tt);
      drawBars(bx, bars.width, bars.height, st, B, tt);
      root.querySelector('[data-is-time]').textContent = tt.toFixed(2) + ' s · frame ' + Math.floor(tt * (st.fps || 30) + 1e-6);
    }
    function tick() {
      if (!cv.isConnected) return;
      var now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      var T = total(st);
      if (playing) { t += dt; if (t > T + (st.loopGap || 0)) t = 0; scrub.value = Math.round(Math.min(t, T) / T * 1000); }
      drawAt(Math.min(t, T));
      requestAnimationFrame(tick);
    }
    root._anvDraw = function (tt) { pause(); setT(tt); drawAt(t); };   // lets tests draw an exact moment
    root._anvState = st;
    renderCards(); rebuild(); size(); requestAnimationFrame(tick);
    window.addEventListener('resize', size);
    // 16:9 keeps the example's framing; other sizes fit the whole diagram across 90% of the width
    function fit() {
      if (st.format === '16x9') { setOpt('size', 100); return; }
      var f = FORMATS[st.format], L = layout(st), bw = (L.box.x1 - L.box.x0) * (1 + st.pushAmt / 100), base = Math.min(f[0] / REF_W, f[1] / REF_H);
      setOpt('size', Math.round(Math.min(250, 0.9 * f[0] / bw / base * 100)));
    }
    function pause() { playing = false; root.querySelector('[data-is-play]').textContent = 'Play'; }
    function setT(v) { t = Math.max(0, Math.min(total(st), v)); scrub.value = Math.round(t / total(st) * 1000); }
    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el === scrub) { pause(); t = el.value / 1000 * total(st); return; }
      if (el.hasAttribute('data-is-card')) { st.cards[+el.getAttribute('data-is-card')][el.getAttribute('data-k')] = el.value; rebuild(); if (el.getAttribute('data-k') === 'chips') size(); return; }
      var k = el.getAttribute('data-is-opt'); if (!k) return;
      read(el);
      Array.prototype.forEach.call(all(k), function (o) { if (o !== el && o.type !== 'checkbox') o.value = el.value; });
      if (k === 'look' && LOOKS[st.look]) { var Lk = LOOKS[st.look]; Object.keys(Lk).forEach(function (q) { setOpt(q, Lk[q]); }); setOpt('line', Lk.ink); }
      else if (/^(bg|ink|card|chip|line)$/.test(k)) root.querySelector('[data-is-opt="look"]').value = 'custom';
      if (k === 'motion' && MOTIONS[st.motion]) { var M = MOTIONS[st.motion]; Object.keys(M).forEach(function (q) { setOpt(q, M[q]); }); }
      else if (k in MOTIONS.reference) root.querySelector('[data-is-opt="motion"]').value = 'custom';
      if (k === 'hubGlyph') root.querySelector('[data-is-hubtext]').hidden = st.hubGlyph !== 'letter';
      rebuild();
    });
    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.hasAttribute('data-is-format')) {
        st.format = el.value; fit(); size();
      }
    });
    bars.addEventListener('pointerdown', function (e) {
      function go(ev) { var r = bars.getBoundingClientRect(), lab = 118; pause(); setT((ev.clientX - r.left - lab) / Math.max(1, r.width - lab - 8) * total(st)); }
      go(e); bars.setPointerCapture(e.pointerId);
      bars.onpointermove = function (ev) { if (ev.buttons) go(ev); };
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-is-play')) { playing = !playing; b.textContent = playing ? 'Pause' : 'Play'; last = 0; }
      if (b.hasAttribute('data-is-replay')) { t = 0; playing = true; root.querySelector('[data-is-play]').textContent = 'Pause'; }
      if (b.hasAttribute('data-is-step')) { pause(); var fps = st.fps || 30; setT((Math.round(t * fps) + (+b.getAttribute('data-is-step'))) / fps); }
      if (b.hasAttribute('data-is-jump')) { pause(); var tm = B.tm, j = b.getAttribute('data-is-jump'); setT(j === 'connect' ? tm.connect - 0.2 : j === 'end' ? total(st) : tm.card[Math.min(1, st.cards.length - 1)] - 0.05); }
      if (b.hasAttribute('data-is-add') && st.cards.length < MAX_CARDS) { var ex = [['Analytics', 'chart', 'A, :wave'], ['Inbox', 'mail', ':ring, M'], ['Team', 'users', ':heart, :plus']][st.cards.length - 3] || ['Data', 'doc', ':dot']; st.cards.push({ label: ex[0], icon: ex[1], chips: ex[2] }); renderCards(); rebuild(); fit(); size(); }
      if (b.hasAttribute('data-is-del')) { st.cards.splice(+b.getAttribute('data-is-del'), 1); renderCards(); rebuild(); fit(); size(); }
      if (b.hasAttribute('data-is-reset')) { st.cards = CARDS.map(function (c) { return Object.assign({}, c); }); renderCards(); rebuild(); size(); }
      if (b.hasAttribute('data-is-png')) {
        var f = FORMATS[st.format], c = document.createElement('canvas'); c.width = f[0]; c.height = f[1]; frame(c.getContext('2d'), f[0], f[1], st, B, Math.min(t, total(st)));
        c.toBlob(function (bl) { saveBlob(bl, 'anvora-integration-stack-' + Math.round(t * 100) / 100 + 's.png'); status.textContent = 'Saved this frame as a PNG (' + f[0] + '×' + f[1] + ').'; }, 'image/png');
      }
      if (b.hasAttribute('data-is-export')) doExport(b);
    });
    function doExport(b) {
      if (b.disabled) return;
      var label = b.textContent, f = FORMATS[st.format], t0 = performance.now(), snap = JSON.parse(JSON.stringify(st)), secs = Math.round(total(snap) * 100) / 100;
      b.disabled = true; playing = false;
      b.textContent = 'Making video… 0%'; status.textContent = 'Drawing every frame at ' + f[0] + '×' + f[1] + ', ' + snap.fps + ' fps…';
      exportMp4(snap, function (p) { b.textContent = 'Making video… ' + Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p + ')'; })
        .then(function (blob) {
          saveBlob(blob, 'anvora-integration-stack-' + snap.format + '.mp4');
          status.textContent = 'Saved: ' + secs + ' s, ' + f[0] + '×' + f[1] + ', ' + snap.fps + ' fps, ' + Math.round(blob.size / 1048576 * 10) / 10 + ' MB. Made in ' + Math.round((performance.now() - t0) / 1000) + ' s.';
        }, function () { status.textContent = 'This browser can’t make MP4 videos here. Please use the latest Chrome or Edge on a computer.'; })
        .then(function () { b.disabled = false; b.textContent = label; bar.style.transform = 'scaleX(0)'; playing = true; root.querySelector('[data-is-play]').textContent = 'Pause'; });
    }
  }
  function start() { Array.prototype.forEach.call(document.querySelectorAll('[data-is]:not([data-is-init])'), function (el) { el.setAttribute('data-is-init', '1'); Widget(el); }); }
  function init() {
    if (window.gsap) return start();
    if (!document.getElementById('anv-gsap-js')) { var s = document.createElement('script'); s.id = 'anv-gsap-js'; s.src = '/js/gsap.min.js'; s.onload = start; document.head.appendChild(s); }
  }
  window.anvIS = { init: init, _layout: layout, _times: times, _frame: frame, _build: build, _total: total };
  init();
})();
