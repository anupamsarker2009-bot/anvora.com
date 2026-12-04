/* Anvora marketing glossary: instant search, category filter and A–Z jump. */
(function () {
  if (window.anvGL) return;
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-gl]:not([data-gl-init])'), function (root) {
      root.setAttribute('data-gl-init', '1');
      var input = root.querySelector('[data-gl-search]'), count = root.querySelector('[data-gl-count]'), empty = root.querySelector('[data-gl-empty]');
      var cards = Array.prototype.slice.call(root.querySelectorAll('[data-gl-term]')), groups = Array.prototype.slice.call(root.querySelectorAll('[data-gl-group]'));
      var cat = 'all';
      function norm(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9%]+/g, ' ').trim(); }
      cards.forEach(function (c) { c._text = norm(c.textContent); c._name = norm(c.getAttribute('data-gl-term')); });
      function apply() {
        var q = norm(input.value), shown = 0;
        cards.forEach(function (c) {
          var ok = (cat === 'all' || c.getAttribute('data-gl-cat') === cat) && (!q || q.split(' ').every(function (w) { return c._text.indexOf(w) >= 0; }));
          c.hidden = !ok; if (ok) shown++;
        });
        groups.forEach(function (g) { g.hidden = !g.querySelector('[data-gl-term]:not([hidden])'); });
        Array.prototype.forEach.call(root.querySelectorAll('[data-gl-letter]'), function (a) { var g = root.querySelector('[data-gl-group="' + a.getAttribute('data-gl-letter') + '"]'); a.classList.toggle('is--off', !g || g.hidden); });
        count.textContent = shown + (shown === 1 ? ' term' : ' terms');
        empty.hidden = shown > 0;
      }
      input.addEventListener('input', apply);
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-gl-cat-btn]');
        if (b) { cat = b.getAttribute('data-gl-cat-btn'); Array.prototype.forEach.call(root.querySelectorAll('[data-gl-cat-btn]'), function (o) { o.classList.toggle('is--on', o === b); }); apply(); return; }
        var a = e.target.closest('[data-gl-letter]');
        if (a && a.classList.contains('is--off')) e.preventDefault();   // the site's own scroll handler (data-myth-goto) does the jump
      });
      // open with a search already filled in, e.g. /marketing-glossary?q=cpa
      try { var q = new URLSearchParams(location.search).get('q'); if (q) input.value = q; } catch (e) {}
      apply();
    });
  }
  window.anvGL = { init: init };
  init();
})();
