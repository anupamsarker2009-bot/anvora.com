/* Anvora shared font picker for the text animations: a list of web fonts (loaded from Google Fonts only
   when picked), common system fonts, and the visitor's own font files (.ttf/.otf/.woff/.woff2), which are
   read in the browser and never uploaded anywhere. */
(function () {
  if (window.anvFonts) return;
  var ALL = [100, 200, 300, 400, 500, 600, 700, 800, 900];
  function W(list) { return list; }
  var FONTS = [
    { id: 'haffer', label: 'Haffer (Anvora)', group: 'Anvora', css: "'Haffer VF'", weights: W([400, 500, 600, 700]), track: -0.035 },
    { id: 'inter', label: 'Inter', group: 'Clean sans', g: 'Inter', weights: W([300, 400, 500, 600, 700, 800, 900]), track: -0.03 },
    { id: 'dmsans', label: 'DM Sans', group: 'Clean sans', g: 'DM Sans', weights: W([300, 400, 500, 600, 700, 800, 900]), track: -0.03 },
    { id: 'montserrat', label: 'Montserrat', group: 'Clean sans', g: 'Montserrat', weights: W([300, 400, 500, 600, 700, 800, 900]), track: -0.02 },
    { id: 'poppins', label: 'Poppins', group: 'Clean sans', g: 'Poppins', weights: W([300, 400, 500, 600, 700, 800, 900]), track: -0.02 },
    { id: 'spacegrotesk', label: 'Space Grotesk', group: 'Clean sans', g: 'Space Grotesk', weights: W([300, 400, 500, 600, 700]), track: -0.03 },
    { id: 'bricolage', label: 'Bricolage Grotesque', group: 'Clean sans', g: 'Bricolage Grotesque', weights: W([300, 400, 500, 600, 700, 800]), track: -0.03 },
    { id: 'syne', label: 'Syne', group: 'Display', g: 'Syne', weights: W([400, 500, 600, 700, 800]), track: -0.02 },
    { id: 'unbounded', label: 'Unbounded', group: 'Display', g: 'Unbounded', weights: W([300, 400, 500, 600, 700, 800, 900]), track: -0.02 },
    { id: 'bebas', label: 'Bebas Neue', group: 'Display', g: 'Bebas Neue', weights: W([400]), track: 0 },
    { id: 'anton', label: 'Anton', group: 'Display', g: 'Anton', weights: W([400]), track: 0 },
    { id: 'archivoblack', label: 'Archivo Black', group: 'Display', g: 'Archivo Black', weights: W([400]), track: -0.02 },
    { id: 'oswald', label: 'Oswald', group: 'Display', g: 'Oswald', weights: W([300, 400, 500, 600, 700]), track: 0 },
    { id: 'playfair', label: 'Playfair Display', group: 'Serif', g: 'Playfair Display', weights: W([400, 500, 600, 700, 800, 900]), track: -0.02 },
    { id: 'instrument', label: 'Instrument Serif', group: 'Serif', g: 'Instrument Serif', weights: W([400]), track: -0.02 },
    { id: 'dmserif', label: 'DM Serif Display', group: 'Serif', g: 'DM Serif Display', weights: W([400]), track: -0.02 },
    { id: 'caveat', label: 'Caveat (handwritten)', group: 'Script & mono', g: 'Caveat', weights: W([400, 500, 600, 700]), track: 0 },
    { id: 'pacifico', label: 'Pacifico', group: 'Script & mono', g: 'Pacifico', weights: W([400]), track: 0 },
    { id: 'jetbrains', label: 'JetBrains Mono', group: 'Script & mono', g: 'JetBrains Mono', weights: W([300, 400, 500, 600, 700, 800]), track: -0.02 },
    { id: 'arial', label: 'Arial', group: 'On every computer', css: 'Arial', weights: W([400, 700]), track: -0.02 },
    { id: 'georgia', label: 'Georgia', group: 'On every computer', css: 'Georgia', weights: W([400, 700]), track: -0.01 },
    { id: 'impact', label: 'Impact', group: 'On every computer', css: 'Impact', weights: W([400]), track: 0 },
    { id: 'courier', label: 'Courier New', group: 'On every computer', css: "'Courier New'", weights: W([400, 700]), track: 0 }
  ];
  var BY = {}; FONTS.forEach(function (f) { f.family = (f.css || "'" + f.g + "'") + ", 'Helvetica Neue', Arial, sans-serif"; BY[f.id] = f; });
  var listeners = [], loaded = {}, userN = 0;

  function css(f) { // Google Fonts stylesheet for one family, added once when the font is first picked
    if (!f.g || loaded[f.id]) return loaded[f.id] || Promise.resolve();
    var fam = f.g.replace(/ /g, '+') + (f.weights.length > 1 ? ':wght@' + f.weights.join(';') : '');
    loaded[f.id] = new Promise(function (ok) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + fam + '&display=swap';
      l.onload = ok; l.onerror = ok; document.head.appendChild(l);
    });
    return loaded[f.id];
  }
  function weight(f, want) { // nearest weight the font really has, so the browser never fakes a bold
    if (f.any) return want;
    var best = f.weights[0]; f.weights.forEach(function (w) { if (Math.abs(w - want) < Math.abs(best - want)) best = w; }); return best;
  }
  // load the font at the weights a tool will use; resolves when it can be drawn on a canvas
  function ready(f, weights) {
    return css(f).then(function () {
      if (!document.fonts) return;
      return Promise.all(weights.map(function (w) { return document.fonts.load(weight(f, w) + ' 80px ' + f.family, 'AaBbÆ123'); }));
    }).catch(function () {});
  }
  function options(selected) {
    var groups = {}, order = [];
    FONTS.forEach(function (f) { if (!groups[f.group]) { groups[f.group] = []; order.push(f.group); } groups[f.group].push(f); });
    return order.map(function (g) {
      return '<optgroup label="' + g + '">' + groups[g].map(function (f) { return '<option value="' + f.id + '"' + (f.id === selected ? ' selected' : '') + '>' + f.label.replace(/</g, '&lt;') + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  }
  function addUserFont(file) {
    return file.arrayBuffer().then(function (buf) {
      var id = 'user' + (++userN), name = 'AnvUserFont' + userN;
      var face = new FontFace(name, buf, { weight: '100 900' });
      return face.load().then(function (ff) {
        document.fonts.add(ff);
        var label = file.name.replace(/\.(ttf|otf|woff2?)$/i, '');
        var f = { id: id, label: label + ' (your font)', group: 'Your fonts', css: "'" + name + "'", weights: ALL, any: true, track: 0 };
        f.family = f.css + ", 'Helvetica Neue', Arial, sans-serif"; FONTS.unshift(f); BY[id] = f;
        listeners.forEach(function (fn) { fn(); }); // every picker on the page gets the new font
        return f;
      });
    });
  }

  // wire one picker: root contains [data-font-family], [data-font-weight], [data-font-file], [data-font-note]
  function bind(root, defaults, onChange) {
    var sel = root.querySelector('[data-font-family]'), wsel = root.querySelector('[data-font-weight]'),
        file = root.querySelector('[data-font-file]'), note = root.querySelector('[data-font-note]');
    var cur = BY[defaults || 'haffer'];
    sel.innerHTML = options(cur.id);
    listeners.push(function () { var v = sel.value; sel.innerHTML = options(v); });
    function state() { return { font: cur, weight: wsel && wsel.value ? +wsel.value : null }; }
    function fire() { onChange(state()); }
    function choose(f) {
      cur = f; sel.value = f.id;
      if (note) note.textContent = f.g ? 'Loading ' + f.label + '…' : '';
      onChange(state()); // draw at once with the fallback, then again once the font has arrived
      ready(f, [400, 500, 600, 700, wsel && wsel.value ? +wsel.value : 400]).then(function () {
        if (cur !== f) return;
        if (note) note.textContent = f.any ? 'Your font is used only in this browser and isn’t uploaded anywhere.' : (f.g ? f.label + ' is free to use (Google Fonts).' : '');
        fire();
      });
    }
    sel.addEventListener('change', function () { choose(BY[sel.value]); });
    if (wsel) wsel.addEventListener('change', function () { ready(cur, [+wsel.value || 400]).then(fire); });
    if (file) file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return;
      if (note) note.textContent = 'Reading ' + f.name + '…';
      addUserFont(f).then(choose, function () { if (note) note.textContent = 'That file couldn’t be read as a font. Please choose a .ttf, .otf, .woff or .woff2 file.'; });
      file.value = '';
    });
    ready(cur, [400, 500, 600, 700]).then(fire);
    return state;
  }
  window.anvFonts = { list: FONTS, get: function (id) { return BY[id]; }, weight: weight, ready: ready, bind: bind, addUserFont: addUserFont };
})();
