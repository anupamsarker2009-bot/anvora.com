/* Anvora live meetings (/meet/).
   One host broadcasts camera, microphone or screen to any number of viewers, browser to browser over WebRTC.
   PeerJS's free public server only introduces the browsers to each other; the video never passes through it.
   Only the host can start a meeting: the password unlocks the host's signing key in the browser, and every viewer
   checks the host's signature against the public key in the page before it accepts the video. */
(function () {
  if (window.anvMeet) { window.anvMeet.init(); return; }
  var PEERJS = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
  var PREFIX = 'anvora-meet-';
  var ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var MAX_VIEWERS = 30;
  var api = window.anvMeet = {};
  var waiting = [];

  function loadPeer(cb) {
    if (window.Peer) return cb();
    waiting.push(cb);
    if (document.getElementById('anv-peerjs')) return;
    var s = document.createElement('script');
    s.id = 'anv-peerjs'; s.src = PEERJS; s.crossOrigin = 'anonymous';
    s.onload = function () { var w = waiting; waiting = []; w.forEach(function (f) { f(); }); };
    s.onerror = function () { var w = waiting; waiting = []; s.remove(); w.forEach(function (f) { f(new Error('load')); }); };
    document.head.appendChild(s);
  }
  function bytes(b64) { var b = atob(b64), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function b64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }
  function rand(n) { var u = crypto.getRandomValues(new Uint8Array(n)), s = ''; for (var i = 0; i < n; i++) s += ALPH[u[i] % 32]; return s; }
  function norm(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9); }
  function fmt(c) { c = norm(c); return c.replace(/(.{3})(?=.)/g, '$1-'); }
  function clean(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function store(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }
  function stored(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function clock(ms) {
    var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    s %= 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  api.init = function () { document.querySelectorAll('[data-meet]:not([data-meet-init])').forEach(setup); };

  function setup(root) {
    root.setAttribute('data-meet-init', '');
    function $(k) { return root.querySelector('[data-m="' + k + '"]'); }
    var cfg = JSON.parse(root.querySelector('[data-meet-cfg]').textContent);
    var joinF = $('joinForm'), hostF = $('hostForm'), video = $('video'), stage = $('stage');
    var S = null;   // the meeting in progress, if any
    root.__meet = function () { return S; };   // for tests
    var pubKey = null;

    // ---------------------------------------------------------------- lobby
    var q = new URLSearchParams(location.search).get('m');
    if (q) { joinF.code.value = fmt(q); }
    try { joinF.name.value = localStorage.getItem('anvMeetName') || ''; } catch (e) {}
    joinF.code.addEventListener('input', function () {
      var v = fmt(joinF.code.value);
      if (v !== joinF.code.value) joinF.code.value = v;
    });
    function hostResume() {
      var has = !!stored('anvMeetKey'), code = stored('anvMeetCode');
      $('pwRow').hidden = has;
      hostF.password.required = !has;
      $('hostGo').querySelector('span').textContent = has ? (code ? 'Resume meeting ' + fmt(code) : 'Start meeting') : 'Start meeting';
    }
    hostResume();

    function err(el, t) { $(el).textContent = t || ''; }
    function busy(btn, on, label) {
      btn.disabled = on;
      var sp = btn.querySelector('span');
      if (on) { btn.dataset.l = sp.textContent; sp.textContent = label; } else if (btn.dataset.l) sp.textContent = btn.dataset.l;
    }

    joinF.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = norm(joinF.code.value);
      if (code.length !== 9) { err('joinErr', 'A meeting code has 9 letters and numbers, like ABC-DEF-GHJ.'); return; }
      var name = clean(joinF.name.value, 40) || 'Guest';
      try { localStorage.setItem('anvMeetName', name); } catch (e2) {}
      err('joinErr');
      startViewer(code, name);
    });
    hostF.addEventListener('submit', function (e) {
      e.preventDefault();
      err('hostErr');
      var btn = $('hostGo');
      busy(btn, true, 'Checking…');
      var title = clean(hostF.title.value, 60);
      unlock(hostF.password.value).then(function (key) {
        hostF.password.value = '';
        busy(btn, false);
        startHost(key, title);
      }, function () {
        busy(btn, false);
        err('hostErr', 'That password is not right.');
      });
    });

    // the host's private key: from this tab's session, or decrypted with the password
    function unlock(pw) {
      var saved = stored('anvMeetKey');
      var jwk = saved ? Promise.resolve(saved) : crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey'])
        .then(function (k) {
          return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bytes(cfg.s), iterations: cfg.i, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        })
        .then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(cfg.iv) }, k, bytes(cfg.c)); })
        .then(function (p) { var t = new TextDecoder().decode(p); store('anvMeetKey', t); return t; });
      return jwk.then(function (t) {
        return crypto.subtle.importKey('jwk', JSON.parse(t), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
      }).catch(function (e) { store('anvMeetKey', null); throw e; });
    }
    function verify(id, nonce, sig) {
      var k = pubKey ? Promise.resolve(pubKey) : crypto.subtle.importKey('jwk', cfg.pub, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']).then(function (x) { return (pubKey = x); });
      return k.then(function (key) {
        return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes(sig), new TextEncoder().encode('anvmeet|' + id + '|' + nonce));
      }).catch(function () { return false; });
    }

    // ---------------------------------------------------------------- room UI
    function show(role) {
      $('lobby').hidden = !!role;
      $('room').hidden = !role;
      root.setAttribute('data-role', role || '');
      $('msgs').innerHTML = '';
      $('list').innerHTML = '';
      tab('chat');
      if (role) {
        var r = $('room').getBoundingClientRect();
        if (r.top < 0 || r.top > innerHeight * 0.6) {
          var y = r.top + pageYOffset - 90;
          if (window.lenis && lenis.scrollTo) lenis.scrollTo(y); else scrollTo({ top: y, behavior: 'smooth' });
        }
      }
    }
    function status(t, live) { $('status').textContent = t; $('live').classList.toggle('is--on', !!live); }
    function note(t, btns) {
      var n = $('note');
      n.hidden = !t;
      $('noteText').textContent = t || '';
      $('noteBtns').hidden = !btns;
      $('rejoin').hidden = !(btns && btns.rejoin);
    }
    function count(n) { $('count').textContent = n + (n === 1 ? ' viewer' : ' viewers'); }
    function setTitle(t) { $('title').textContent = t || 'Live meeting'; }
    function setCode(code) {
      $('code').textContent = fmt(code);
      $('link').value = location.origin + '/meet/?m=' + fmt(code);
    }
    function msg(name, text, kind) {
      var ol = $('msgs'), li = document.createElement('li');
      li.className = 'mm-msg' + (kind ? ' is--' + kind : '');
      if (name) { var b = document.createElement('b'); b.textContent = name; li.appendChild(b); }
      var p = document.createElement('span'); p.textContent = text; li.appendChild(p);
      var near = ol.scrollHeight - ol.scrollTop - ol.clientHeight < 60;
      ol.appendChild(li);
      while (ol.children.length > 200) ol.removeChild(ol.firstChild);
      if (near || kind === 'me') ol.scrollTop = ol.scrollHeight;
    }
    function chatOpen(on) {
      var host = S && S.role === 'host';   // the host can always write
      $('chatForm').hidden = !on && !host;
      $('chatOff').hidden = on || host;
      $('chatToggle').classList.toggle('is--off', !on);
      $('chatToggle').querySelector('span').textContent = on ? 'Chat on' : 'Chat off';
    }
    function tab(which) {
      $('tabChat').classList.toggle('is--on', which === 'chat');
      $('tabPeople').classList.toggle('is--on', which === 'people');
      $('chat').hidden = which !== 'chat';
      $('people').hidden = which !== 'people';
    }
    $('tabChat').onclick = function () { tab('chat'); };
    $('tabPeople').onclick = function () { tab('people'); };
    $('copy').onclick = function () {
      var t = $('link').value, b = $('copy').querySelector('span');
      function done() { b.textContent = 'Link copied'; setTimeout(function () { b.textContent = 'Copy invite link'; }, 1800); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { $('link').select(); });
      else { $('link').hidden = false; $('link').select(); }
    };
    $('full').onclick = function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stage.requestFullscreen) stage.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    };
    $('sound').onclick = function () { video.muted = false; video.play().catch(function () {}); $('sound').hidden = true; };
    $('chatForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var t = clean($('chatForm').t.value, 300);
      if (!t || !S) return;
      $('chatForm').t.value = '';
      if (S.role === 'host') hostChat(t); else viewerChat(t);
    });
    var timer = setInterval(function () {
      if (!document.contains(root)) { clearInterval(timer); stop(); return; }   // the page was left (Barba swaps pages)
      if (S && S.started) $('clock').textContent = clock(Date.now() - S.started);
    }, 1000);
    window.addEventListener('pagehide', function () { if (S && S.role === 'host') S.broadcast({ t: 'pause' }); });

    function stop() {
      if (!S) return;
      var s = S; S = null;
      clearTimeout(s.retryT); clearTimeout(s.joinT);
      try { if (s.peer) s.peer.destroy(); } catch (e) {}
      if (s.tracks) s.tracks.forEach(function (t) { try { t.stop(); } catch (e) {} });
      if (s.blankT) clearInterval(s.blankT);
      if (s.ac) try { s.ac.close(); } catch (e) {}
      video.srcObject = null;
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    }
    function leave(text) {
      stop();
      show(null);
      hostResume();
      err('joinErr', text || '');
    }
    var peerOpts = function () { return { debug: 0 }; };

    // ---------------------------------------------------------------- host
    function startHost(key, title) {
      stop();
      show('host');
      var code = stored('anvMeetCode') || rand(9);
      var s = S = { role: 'host', key: key, code: code, title: title || stored('anvMeetTitle') || '', viewers: {}, chat: true,
        started: +stored('anvMeetStart') || Date.now(), tracks: [], cam: null, mic: null, screen: null, camOn: true, micOn: true };
      store('anvMeetTitle', s.title);
      setTitle(s.title); setCode(code); count(0); chatOpen(true);
      status('Starting camera…');
      note('Allow the camera and microphone to start.');
      $('clock').textContent = '0:00';
      video.muted = true;
      s.broadcast = function (m) { Object.keys(s.viewers).forEach(function (id) { var v = s.viewers[id]; if (v.ok && v.conn.open) try { v.conn.send(m); } catch (e) {} }); };
      s.state = function () { return { t: 'state', cam: !!(s.cam && s.camOn), mic: !!(s.mic && s.micOn), screen: !!s.screen }; };

      media(s).then(function () {
        if (S !== s) return;
        controls(s);
        local(s);
        status('Connecting…');
        loadPeer(function (e) {
          if (S !== s) return;
          if (e) { status('Offline'); note('The meeting service could not load. Check your internet connection and try again.', { rejoin: false }); return; }
          openHost(s, 0);
        });
      });
    }

    // the outgoing stream always holds one video and one audio track, so tracks can be swapped without renegotiating
    function media(s) {
      var md = navigator.mediaDevices;
      var get = md && md.getUserMedia ? function (c) { return md.getUserMedia(c); } : function () { return Promise.reject(new Error('none')); };
      return get({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
        .catch(function () { return get({ audio: true }); })
        .catch(function () { return get({ video: true }); })
        .catch(function () { return null; })
        .then(function (st) {
          if (S !== s) { if (st) st.getTracks().forEach(function (t) { t.stop(); }); return; }
          s.cam = st && st.getVideoTracks()[0] || null;
          s.mic = st && st.getAudioTracks()[0] || null;
          if (s.cam) s.tracks.push(s.cam);
          if (s.mic) s.tracks.push(s.mic);
          s.blank = blankTrack(s);
          s.silent = silentTrack(s);
          s.out = new MediaStream([s.cam || s.blank, s.mic || s.silent]);
        });
    }
    function blankTrack(s) {
      var c = document.createElement('canvas'); c.width = 640; c.height = 360;
      var g = c.getContext('2d');
      function draw() { g.fillStyle = '#111'; g.fillRect(0, 0, 640, 360); g.fillStyle = '#151515'; g.fillRect((Date.now() / 50) % 640, 0, 1, 1); }
      draw();
      s.blankT = setInterval(draw, 1000);
      var t = c.captureStream(2).getVideoTracks()[0];
      s.tracks.push(t);
      return t;
    }
    function silentTrack(s) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        s.ac = new AC();
        var t = s.ac.createMediaStreamDestination().stream.getAudioTracks()[0];
        s.tracks.push(t);
        return t;
      } catch (e) { return null; }
    }
    function curVideo(s) { return s.screen || s.cam || s.blank; }
    function swapVideo(s) {
      var t = curVideo(s);
      s.out.getVideoTracks().forEach(function (o) { if (o !== t) s.out.removeTrack(o); });
      if (s.out.getVideoTracks().indexOf(t) < 0) s.out.addTrack(t);
      Object.keys(s.viewers).forEach(function (id) {
        var v = s.viewers[id], pc = v.call && v.call.peerConnection;
        if (!pc) return;
        pc.getSenders().forEach(function (snd) { if (snd.track && snd.track.kind === 'video' || v.vs === snd) { v.vs = snd; snd.replaceTrack(t).catch(function () {}); } });
        cap(v, s);
      });
      local(s);
    }
    function cap(v, s) {   // a bitrate cap per viewer keeps the host's upload in check
      var pc = v.call && v.call.peerConnection;
      if (!pc || !pc.getSenders) return;
      pc.getSenders().forEach(function (snd) {
        if (!snd.track || snd.track.kind !== 'video' || !snd.getParameters) return;
        var p = snd.getParameters();
        if (!p.encodings || !p.encodings.length) return;
        p.encodings[0].maxBitrate = s.screen ? 1500000 : 1000000;
        snd.setParameters(p).catch(function () {});
      });
    }
    function local(s) {
      var t = curVideo(s);
      video.muted = true;
      video.srcObject = new MediaStream([t]);
      video.play().catch(function () {});
      stage.classList.toggle('is--mirror', t === s.cam);
      var off = !s.screen && !(s.cam && s.camOn);
      note(off ? (s.cam ? 'Your camera is off. Viewers see this message.' : 'No camera found. Share your screen, or talk with the microphone.') : '');
      ctrlState(s);
      s.broadcast(s.state());
    }
    function ctrlState(s) {
      var mic = $('mic'), cam = $('cam'), scr = $('screen');
      mic.disabled = !s.mic; cam.disabled = !s.cam;
      mic.classList.toggle('is--off', !(s.mic && s.micOn));
      cam.classList.toggle('is--off', !(s.cam && s.camOn));
      scr.classList.toggle('is--on', !!s.screen);
      mic.querySelector('span').textContent = !s.mic ? 'No microphone' : s.micOn ? 'Mute' : 'Unmute';
      cam.querySelector('span').textContent = !s.cam ? 'No camera' : s.camOn ? 'Stop video' : 'Start video';
      scr.querySelector('span').textContent = s.screen ? 'Stop sharing' : 'Share screen';
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) scr.hidden = true;
    }
    function controls(s) {
      $('mic').onclick = function () { if (!s.mic) return; s.micOn = !s.micOn; s.mic.enabled = s.micOn; ctrlState(s); s.broadcast(s.state()); };
      $('cam').onclick = function () { if (!s.cam) return; s.camOn = !s.camOn; s.cam.enabled = s.camOn; local(s); };
      $('screen').onclick = function () {
        if (s.screen) { var t = s.screen; s.screen = null; t.stop(); swapVideo(s); return; }
        navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15, max: 30 } }, audio: false }).then(function (st) {
          if (S !== s) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
          var t = st.getVideoTracks()[0];
          try { t.contentHint = 'detail'; } catch (e) {}
          s.screen = t; s.tracks.push(t);
          t.addEventListener('ended', function () { if (s.screen === t) { s.screen = null; swapVideo(s); } });
          swapVideo(s);
        }, function () {});
      };
      $('chatToggle').onclick = function () {
        s.chat = !s.chat; chatOpen(s.chat);
        s.broadcast({ t: 'chat-on', on: s.chat });
        msg('', s.chat ? 'Chat is on for viewers.' : 'Chat is off for viewers.', 'sys');
      };
      var arm = 0;
      $('end').onclick = function () {
        var b = $('end').querySelector('span');
        if (Date.now() - arm > 3000) { arm = Date.now(); b.textContent = 'Click again to end'; setTimeout(function () { b.textContent = 'End meeting'; }, 3000); return; }
        s.broadcast({ t: 'end' });
        store('anvMeetCode', null); store('anvMeetStart', null); store('anvMeetTitle', null);
        setTimeout(function () { leave(); err('hostErr', 'The meeting has ended.'); }, 300);
      };
    }

    function openHost(s, tries) {
      var peer = s.peer = new window.Peer(PREFIX + s.code, peerOpts());
      peer.on('open', function () {
        if (S !== s) return;
        store('anvMeetCode', s.code); store('anvMeetStart', String(s.started));
        setCode(s.code);
        status('Live', true);
        if (!tries) msg('', 'You are live. Share the meeting code or the invite link; anyone with it can watch.', 'sys');
      });
      peer.on('connection', function (conn) { viewerConn(s, conn); });
      peer.on('call', function (call) { call.close(); });
      peer.on('disconnected', function () {
        if (S !== s || peer.destroyed) return;
        status('Reconnecting…');
        setTimeout(function () { if (S === s && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 2000);
      });
      peer.on('error', function (e) {
        if (S !== s) return;
        if (e.type === 'unavailable-id') {
          // after a refresh the server may still hold the old code for a moment
          peer.destroy();
          if (tries < 4 && stored('anvMeetCode') === s.code) { status('Reconnecting…'); setTimeout(function () { if (S === s) openHost(s, tries + 1); }, 2500); }
          else { s.code = rand(9); setCode(s.code); openHost(s, 0); }
        } else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed') {
          status('Reconnecting…');
        } else if (e.type === 'browser-incompatible' || e.type === 'webrtc') {
          status('Offline'); note('This browser cannot host a meeting. Try the latest Chrome, Edge, Firefox or Safari.');
        }
      });
    }
    function viewerConn(s, conn) {
      var v = { conn: conn, id: conn.peer, name: 'Guest', ok: false, call: null, last: 0 };
      conn.on('data', function (d) {
        if (S !== s || !d || typeof d !== 'object') return;
        if (d.t === 'hello' && !v.hello) {
          v.hello = true;
          var n = clean(d.name, 40);
          v.name = !n || /^host$/i.test(n) ? 'Guest' : n;
          if (Object.keys(s.viewers).length >= MAX_VIEWERS) { conn.send({ t: 'full' }); setTimeout(function () { conn.close(); }, 500); return; }
          var nonce = clean(d.nonce, 64);
          crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, s.key, new TextEncoder().encode('anvmeet|' + PREFIX + s.code + '|' + nonce)).then(function (sig) {
            if (S !== s || !conn.open) return;
            conn.send({ t: 'auth', sig: b64(sig), title: s.title, started: s.started, chat: s.chat, n: Object.keys(s.viewers).length, state: s.state() });
          });
        } else if (d.t === 'ready' && v.hello && !v.ok) {
          v.ok = true;
          s.viewers[v.id] = v;
          v.call = s.peer.call(v.id, s.out);
          v.call.on('error', function () {});
          setTimeout(function () { cap(v, s); }, 1500);
          person(s, v);
          msg('', v.name + ' joined', 'sys');
          counted(s);
        } else if (d.t === 'chat' && v.ok) {
          var now = Date.now(), t = clean(d.x, 300);
          if (!s.chat || !t || now - v.last < 700) return;
          v.last = now;
          s.broadcast({ t: 'chat', n: v.name, x: t });
          msg(v.name, t);
        }
      });
      function gone() {
        if (!s.viewers[v.id]) return;
        delete s.viewers[v.id];
        try { if (v.call) v.call.close(); } catch (e) {}
        if (v.li) v.li.remove();
        if (S === s) { msg('', v.name + ' left', 'sys'); counted(s); }
      }
      conn.on('close', gone);
      conn.on('error', gone);
      v.gone = gone;
    }
    function counted(s) {
      var n = Object.keys(s.viewers).length;
      count(n);
      $('peopleN').textContent = n;
      $('none').hidden = n > 0;
      s.broadcast({ t: 'count', n: n });
    }
    function person(s, v) {
      var li = document.createElement('li'), b = document.createElement('span'), x = document.createElement('button');
      b.textContent = v.name;
      x.type = 'button'; x.textContent = 'Remove';
      x.onclick = function () { try { v.conn.send({ t: 'kick' }); } catch (e) {} setTimeout(function () { try { v.conn.close(); } catch (e) {} v.gone(); }, 300); };
      li.appendChild(b); li.appendChild(x);
      $('list').appendChild(li);
      v.li = li;
    }
    function hostChat(t) { S.broadcast({ t: 'chat', n: 'Host', x: t, h: 1 }); msg('Host', t, 'me'); }

    // ---------------------------------------------------------------- viewer
    function startViewer(code, name) {
      stop();
      show('viewer');
      var s = S = { role: 'viewer', code: code, name: name, ok: false, tries: 0, broadcast: function () {} };
      setTitle(''); setCode(code); count(0); chatOpen(true);
      $('clock').textContent = '';
      status('Joining…');
      note('Looking for meeting ' + fmt(code) + '…');
      video.srcObject = null;
      stage.classList.remove('is--mirror');
      loadPeer(function (e) {
        if (S !== s) return;
        if (e) { status('Offline'); note('The meeting service could not load. Check your internet connection and try again.', { rejoin: true }); return; }
        var peer = s.peer = new window.Peer(peerOpts());
        peer.on('open', function () { connect(s); });
        peer.on('call', function (call) {
          if (S !== s || !s.ok || call.peer !== PREFIX + s.code) { call.close(); return; }
          call.answer();
          call.on('stream', function (st) { play(s, st); });
          call.on('error', function () {});
        });
        peer.on('disconnected', function () { if (S === s && !peer.destroyed) setTimeout(function () { if (S === s && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 2000); });
        peer.on('error', function (er) {
          if (S !== s) return;
          if (er.type === 'peer-unavailable') {
            if (s.ok || s.tries) retry(s);
            else { status('Not found'); note('There is no meeting with the code ' + fmt(s.code) + ' right now. Check the code; the host may not have started yet.', { rejoin: true }); }
          } else if (er.type === 'browser-incompatible' || er.type === 'webrtc') {
            status('Offline'); note('This browser cannot join a meeting. Try the latest Chrome, Edge, Firefox or Safari.');
          }
        });
      });
    }
    function connect(s) {
      clearTimeout(s.joinT);
      var conn = s.conn = s.peer.connect(PREFIX + s.code, { reliable: true });
      var nonce = rand(24);
      conn.on('open', function () { conn.send({ t: 'hello', name: s.name, nonce: nonce }); });
      conn.on('data', function (d) {
        if (S !== s || s.conn !== conn || !d || typeof d !== 'object') return;
        if (d.t === 'auth' && !s.authed) {
          verify(PREFIX + s.code, nonce, String(d.sig || '')).then(function (good) {
            if (S !== s) return;
            if (!good) { s.over = true; status('Not verified'); note('This meeting could not be verified as an Anvora meeting, so it was not opened.', { rejoin: false }); conn.close(); return; }
            s.authed = true; s.ok = true; s.tries = 0;
            clearTimeout(s.joinT);
            s.started = +d.started || Date.now();
            setTitle(clean(d.title, 60)); count(+d.n + 1 || 1); chatOpen(d.chat !== false);
            state(s, d.state);
            status('Live', true);
            if (!s.welcomed) { msg('', 'You joined as a viewer. Your camera and microphone stay off.', 'sys'); s.welcomed = true; }
            conn.send({ t: 'ready' });
          });
        } else if (!s.authed) {
          if (d.t === 'full') { s.over = true; status('Full'); note('This meeting is full. Try again later.', { rejoin: true }); }
        } else if (d.t === 'state') state(s, d);
        else if (d.t === 'count') count(+d.n || 0);
        else if (d.t === 'chat') msg(clean(d.n, 40) || 'Guest', clean(d.x, 300), d.h ? 'host' : '');
        else if (d.t === 'chat-on') { chatOpen(!!d.on); msg('', d.on ? 'The host turned chat on.' : 'The host turned chat off.', 'sys'); }
        else if (d.t === 'pause') { s.paused = true; }
        else if (d.t === 'kick') { s.over = true; ended(s, 'The host removed you from this meeting.', false); }
        else if (d.t === 'end') { s.over = true; ended(s, 'The host ended the meeting. Thanks for watching.', false); }
      });
      conn.on('close', function () {
        if (S !== s || s.conn !== conn || s.over) return;
        s.authed = false;
        retry(s);
      });
      s.joinT = setTimeout(function () {
        if (S !== s || s.authed) return;
        if (s.ok || s.tries) retry(s);
        else { status('Not found'); note('Could not reach the meeting ' + fmt(s.code) + '. Check the code and your connection, then try again.', { rejoin: true }); }
      }, 15000);
    }
    function retry(s) {   // the host refreshed or lost the connection for a moment: keep trying for about a minute
      clearTimeout(s.retryT);
      if (s.tries >= 20) { ended(s, 'The connection to the host was lost.', true); return; }
      s.tries++;
      status('Reconnecting…');
      note('Waiting for the host to come back…');
      s.retryT = setTimeout(function () { if (S === s && !s.over) { try { if (s.conn) s.conn.close(); } catch (e) {} connect(s); } }, 3000);
    }
    function ended(s, text, rejoin) {
      try { if (s.peer) s.peer.destroy(); } catch (e) {}
      clearTimeout(s.retryT); clearTimeout(s.joinT);
      video.srcObject = null;
      status('Ended');
      note(text, { rejoin: rejoin });
      $('chatForm').hidden = true;
    }
    function state(s, st) {
      s.st = st || {};
      var off = !(s.st.cam || s.st.screen);
      if (s.ok) note(off ? 'The host’s camera is off.' : (video.srcObject ? '' : 'Waiting for the host’s video…'));
      $('hostMic').hidden = !!s.st.mic;
    }
    function play(s, st) {
      if (S !== s) return;
      video.srcObject = st;
      video.muted = false;
      var off = s.st && !(s.st.cam || s.st.screen);
      note(off ? 'The host’s camera is off.' : '');
      video.play().then(function () { $('sound').hidden = true; }, function () {
        video.muted = true;
        video.play().catch(function () {});
        $('sound').hidden = false;
      });
    }
    function viewerChat(t) {
      var s = S;
      if (!s.conn || !s.conn.open || !s.authed) return;
      if (Date.now() - (s.last || 0) < 700) { msg('', 'Slow down a little.', 'sys'); return; }
      s.last = Date.now();
      s.conn.send({ t: 'chat', x: t });
    }
    $('leave').onclick = function () { leave(); };
    $('rejoin').onclick = function () {
      var s = S;
      if (s && s.role === 'viewer') startViewer(s.code, s.name); else leave();
    };
    $('back').onclick = function () { leave(); };
  }

  api.init();
})();
