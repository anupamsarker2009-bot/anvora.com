/* Anvora Marketing Tools: calculators for new businesses and marketers. Every tool recalculates as you type.
   Rules of thumb are labelled as such; results are estimates to plan with, not guarantees or financial advice. */
(function () {
  if (window.anvMT) return;
  var CUR = 'USD';
  try { CUR = localStorage.getItem('anvMTcur') || 'USD'; } catch (e) {}
  function n(v) { var x = parseFloat(String(v).replace(/,/g, '')); return isFinite(x) ? x : 0; }
  function money(v, dp) {
    if (!isFinite(v)) return '—';
    var d = dp == null ? (Math.abs(v) < 100 ? 2 : 0) : dp;
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: CUR, currencyDisplay: 'narrowSymbol', minimumFractionDigits: d, maximumFractionDigits: d }).format(v); }
    catch (e0) { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: CUR, minimumFractionDigits: d, maximumFractionDigits: d }).format(v); } catch (e1) { return CUR + ' ' + v.toFixed(d); } }
  }
  function pct(v, dp) { return isFinite(v) ? (v * 100).toFixed(dp == null ? 1 : dp).replace(/\.0$/, '') + '%' : '—'; }
  function num(v, dp) { return isFinite(v) ? new Intl.NumberFormat(undefined, { maximumFractionDigits: dp == null ? 0 : dp }).format(v) : '—'; }
  function ratio(v) { return isFinite(v) ? v.toFixed(2) + '×' : '—'; }
  function up(v) { return Math.ceil(v - 1e-9); }

  var TOOLS = {};

  // 1. Ad budget planner ------------------------------------------------------------
  TOOLS.budget = function (I) {
    var price = n(I.price), cost = n(I.cost), cr = n(I.cr) / 100, cpc = n(I.cpc), fixed = n(I.fixed), goal = n(I.goal), repeat = Math.max(1, n(I.repeat)), tm = n(I.margin) / 100;
    var contrib = price - cost, gm = price > 0 ? contrib / price : NaN;
    var beCPA = contrib, beCPAltv = contrib * repeat, beROAS = contrib > 0 ? price / contrib : NaN;
    var cpa = cr > 0 ? cpc / cr : NaN, roas = cpa > 0 ? price / cpa : NaN, perOrder = contrib - cpa;
    var maxCPA = contrib - price * tm;   // the most you can pay per sale and still keep your target margin
    var orders;
    if (I.goalType === 'revenue') orders = price > 0 ? goal / price : NaN;
    else if (I.goalType === 'orders') orders = goal;
    else orders = perOrder > 0 ? (goal + fixed) / perOrder : NaN;
    orders = up(orders);
    var budget = orders * cpa, clicks = cpc > 0 ? budget / cpc : NaN, revenue = orders * price, net = orders * perOrder - fixed;
    var learn = 50 * cpa;   // Meta's learning phase needs about 50 results per ad set per week
    var v;
    if (!(contrib > 0)) v = ['bad', 'Each sale costs more to make and deliver than you charge. Fix price or costs before spending on ads.'];
    else if (!(perOrder > 0)) v = ['bad', 'At ' + money(cpc) + ' a click and ' + pct(cr) + ' conversion, each sale costs ' + money(cpa) + ' in ads but only leaves ' + money(contrib) + '. You need a conversion rate of at least ' + pct(cpc / contrib, 2) + ', a cost per click under ' + money(contrib * cr) + ', or a higher price.' + (repeat > 1 && cpa < beCPAltv ? ' It can still pay off over time if customers really buy ' + repeat + ' times.' : '')];
    else if (cpa > maxCPA) v = ['warn', 'Profitable, but each sale leaves ' + money(perOrder) + ' after ads, below your ' + pct(tm, 0) + ' target margin. Aim for a CPA under ' + money(maxCPA) + '.'];
    else v = ['good', 'Healthy: each sale leaves ' + money(perOrder) + ' after ad costs. Spend about ' + money(budget, 0) + ' a month (' + money(budget / 30.4, 0) + ' a day) to reach your goal.'];
    return {
      out: { contrib: money(contrib), gm: pct(gm), beCPA: money(beCPA), beCPAltv: money(beCPAltv), beROAS: ratio(beROAS), maxCPA: money(maxCPA), cpa: money(cpa), roas: ratio(roas),
        perOrder: money(perOrder), orders: isFinite(orders) && orders > 0 ? num(orders) : '—', budget: perOrder > 0 || I.goalType !== 'profit' ? money(budget, 0) : '—', daily: perOrder > 0 || I.goalType !== 'profit' ? money(budget / 30.4, 0) : '—',
        clicks: isFinite(clicks) && clicks > 0 ? num(clicks) : '—', revenue: isFinite(revenue) && revenue > 0 ? money(revenue, 0) : '—', net: isFinite(net) ? money(net, 0) : '—', learn: money(learn, 0) },
      verdict: v
    };
  };

  // 2. Break-even -------------------------------------------------------------------
  TOOLS.breakeven = function (I) {
    var price = n(I.price), vc = n(I.vc), fixed = n(I.fixed), exp = n(I.expected);
    var cu = price - vc, units = cu > 0 ? up(fixed / cu) : NaN, rev = units * price, mos = exp > 0 && isFinite(units) ? (exp - units) / exp : NaN, profit = exp * cu - fixed;
    var v = !(cu > 0) ? ['bad', 'Each sale loses money before fixed costs. Raise the price or lower the cost per unit.']
      : exp >= units ? ['good', 'At ' + num(exp) + ' sales a month you are ' + num(exp - units) + ' sales above break-even, about ' + money(profit, 0) + ' profit a month.']
      : ['warn', 'You need ' + num(units - exp) + ' more sales a month to break even.'];
    return { out: { cu: money(cu), cm: price > 0 ? pct(cu / price) : '—', units: isFinite(units) ? num(units) : '—', rev: isFinite(rev) ? money(rev, 0) : '—', daily: isFinite(units) ? num(units / 30.4, 1) : '—', mos: pct(mos), profit: money(profit, 0) }, verdict: v };
  };

  // 3. ROAS & ROI --------------------------------------------------------------------
  TOOLS.roas = function (I) {
    var spend = n(I.spend), rev = n(I.revenue), gm = n(I.gm) / 100, orders = n(I.orders);
    var roas = spend > 0 ? rev / spend : NaN, gp = rev * gm, profit = gp - spend, roi = spend > 0 ? profit / spend : NaN, be = gm > 0 ? 1 / gm : NaN, cpa = orders > 0 ? spend / orders : NaN, aov = orders > 0 ? rev / orders : NaN;
    var v = !(spend > 0) ? ['warn', 'Enter your ad spend.'] : profit >= 0 ? ['good', 'Profitable: ' + ratio(roas) + ' ROAS beats your break-even ' + ratio(be) + '. Ads made ' + money(profit, 0) + ' after product costs.'] : ['bad', 'Losing ' + money(-profit, 0) + '. With a ' + pct(gm, 0) + ' margin you need at least ' + ratio(be) + ' ROAS just to break even.'];
    return { out: { roas: ratio(roas), roi: pct(roi), profit: money(profit, 0), gp: money(gp, 0), be: ratio(be), cpa: money(cpa), aov: money(aov) }, verdict: v };
  };

  // 4. LTV vs CAC --------------------------------------------------------------------
  TOOLS.ltv = function (I) {
    var aov = n(I.aov), freq = n(I.freq), gm = n(I.gm) / 100, spend = n(I.spend), newc = n(I.newc), life, monthlyGP;
    if (I.model === 'subscription') { var churn = n(I.churn) / 100; life = churn > 0 ? 1 / churn : NaN; monthlyGP = aov * gm; var ltv = monthlyGP * life; }
    else { life = n(I.years) * 12; monthlyGP = aov * freq * gm / 12; ltv = aov * freq * n(I.years) * gm; }
    var cac = newc > 0 ? spend / newc : NaN, r = cac > 0 ? ltv / cac : NaN, pay = monthlyGP > 0 ? cac / monthlyGP : NaN;
    var v = !isFinite(r) ? ['warn', 'Enter your marketing spend and new customers.'] : r >= 3 ? ['good', 'Strong: each customer is worth ' + r.toFixed(1) + '× what they cost to win. A common goal is 3× or more, so there is room to spend more on growth.']
      : r >= 1 ? ['warn', 'Customers are worth ' + r.toFixed(1) + '× what they cost. Profitable, but under the usual 3× goal. Lower acquisition cost or raise customer value.'] : ['bad', 'Each customer costs more to win (' + money(cac) + ') than they bring in (' + money(ltv) + ').'];
    return { out: { ltv: money(ltv, 0), cac: money(cac), r: isFinite(r) ? r.toFixed(1) + ' : 1' : '—', pay: isFinite(pay) ? num(pay, 1) + ' months' : '—', life: isFinite(life) ? num(life, 1) + ' months' : '—', mgp: money(monthlyGP) }, verdict: v };
  };

  // 5. Funnel ------------------------------------------------------------------------
  TOOLS.funnel = function (I) {
    var sales = n(I.sales), v2l = n(I.v2l) / 100, l2c = n(I.l2c) / 100, cpc = n(I.cpc), aov = n(I.aov);
    var leads = l2c > 0 ? up(sales / l2c) : NaN, visitors = v2l > 0 ? up(leads / v2l) : NaN, cost = visitors * cpc, cpl = leads > 0 ? cost / leads : NaN, cps = sales > 0 ? cost / sales : NaN, overall = v2l * l2c;
    var v = !(isFinite(visitors)) ? ['warn', 'Enter your conversion rates.'] : ['good', 'For ' + num(sales) + ' sales you need about ' + num(visitors) + ' visitors and ' + num(leads) + ' leads a month. Doubling either conversion rate halves the traffic you need.'];
    return { out: { leads: num(leads), visitors: num(visitors), daily: num(visitors / 30.4), cost: money(cost, 0), cpl: money(cpl), cps: money(cps), overall: pct(overall, 2), rev: money(sales * aov, 0) }, verdict: v };
  };

  // 6. Pricing & margin --------------------------------------------------------------
  TOOLS.pricing = function (I) {
    var cost = n(I.cost), m = n(I.margin) / 100, disc = n(I.discount) / 100;
    var price = m < 1 ? cost / (1 - m) : NaN, markup = cost > 0 ? (price - cost) / cost : NaN, gp = price - cost;
    var need = m > disc ? m / (m - disc) - 1 : NaN, dprice = price * (1 - disc), dmargin = dprice > 0 ? (dprice - cost) / dprice : NaN;
    var v = !(m < 1) ? ['bad', 'A margin must be under 100%.'] : disc > 0 && !isFinite(need) ? ['bad', 'A ' + pct(disc, 0) + ' discount wipes out your whole margin: every discounted sale loses money.']
      : disc > 0 ? ['warn', 'A ' + pct(disc, 0) + ' discount means you must sell ' + pct(need, 0) + ' more just to earn the same profit.'] : ['good', 'Price at ' + money(price) + ' to keep a ' + pct(m, 0) + ' margin (a ' + pct(markup, 0) + ' markup on cost).'];
    return { out: { price: money(price), markup: pct(markup), gp: money(gp), dprice: disc > 0 ? money(dprice) : '—', dmargin: disc > 0 ? pct(dmargin) : '—', need: disc > 0 && isFinite(need) ? '+' + pct(need, 0) : '—' }, verdict: v };
  };

  // 7. Ad metrics converter ----------------------------------------------------------
  TOOLS.admetrics = function (I) {
    var b = n(I.budget), cpm = n(I.cpm), ctr = n(I.ctr) / 100, cr = n(I.cr) / 100, aov = n(I.aov);
    var imp = cpm > 0 ? b / cpm * 1000 : NaN, clicks = imp * ctr, cpc = clicks > 0 ? b / clicks : NaN, conv = clicks * cr, cpa = conv > 0 ? b / conv : NaN, rev = conv * aov, roas = b > 0 ? rev / b : NaN;
    return { out: { imp: num(imp), clicks: num(clicks), cpc: money(cpc), conv: num(conv, 1), cpa: money(cpa), rev: money(rev, 0), roas: ratio(roas) },
      verdict: ['good', money(b, 0) + ' at ' + money(cpm) + ' CPM buys about ' + num(imp) + ' impressions → ' + num(clicks) + ' clicks → ' + num(conv, 1) + ' sales.'] };
  };

  // 8. Lead value --------------------------------------------------------------------
  TOOLS.leadvalue = function (I) {
    var deal = n(I.deal), close = n(I.close) / 100, gm = n(I.gm) / 100, roi = n(I.roi) / 100, leads = n(I.leads);
    var val = deal * close * gm, target = val / (1 + roi), budget = target * leads;
    return { out: { val: money(val), max: money(val), target: money(target), budget: money(budget, 0), deals: num(leads * close, 1) },
      verdict: ['good', 'Each lead is worth about ' + money(val) + ' in profit. Pay up to ' + money(target) + ' per lead to keep a ' + pct(roi, 0) + ' return.'] };
  };

  // 9. Marketing budget planner ------------------------------------------------------
  var STAGES = { launch: [0.12, 0.2, 'New or launching'], growth: [0.08, 0.12, 'Growing'], established: [0.05, 0.08, 'Established'] };
  TOOLS.mbudget = function (I) {
    var rev = n(I.revenue), s = STAGES[I.stage] || STAGES.launch, lo = rev * s[0], hi = rev * s[1], mid = (lo + hi) / 2;
    return { out: { range: money(lo / 12, 0) + ' – ' + money(hi / 12, 0), yearly: money(lo, 0) + ' – ' + money(hi, 0), pctr: pct(s[0], 0) + ' – ' + pct(s[1], 0),
        p70: money(mid / 12 * 0.7, 0), p20: money(mid / 12 * 0.2, 0), p10: money(mid / 12 * 0.1, 0) },
      verdict: ['good', s[2] + ' businesses commonly put ' + pct(s[0], 0) + '–' + pct(s[1], 0) + ' of revenue into marketing: about ' + money(mid / 12, 0) + ' a month for you. Rule of thumb only; your goals and margins come first.'] };
  };

  // 10. Engagement rate --------------------------------------------------------------
  TOOLS.engagement = function (I) {
    var e = n(I.likes) + n(I.comments) + n(I.shares) + n(I.saves), f = n(I.followers), r = n(I.reach);
    var byF = f > 0 ? e / f : NaN, byR = r > 0 ? e / r : NaN;
    var v = !isFinite(byF) ? ['warn', 'Enter your follower count.'] : byF >= 0.03 ? ['good', 'Strong engagement for a typical account (around 1–3% is common).'] : byF >= 0.01 ? ['warn', 'Typical engagement. Saves, shares and replies to comments usually lift it.'] : ['bad', 'Low engagement. Try stronger hooks, questions and posts people want to save.'];
    return { out: { total: num(e), byF: pct(byF, 2), byR: pct(byR, 2) }, verdict: v };
  };

  // 11. UTM builder ------------------------------------------------------------------
  TOOLS.utm = function (I) {
    var url = String(I.url || '').trim(), p = [];
    [['utm_source', I.source], ['utm_medium', I.medium], ['utm_campaign', I.campaign], ['utm_term', I.term], ['utm_content', I.content]].forEach(function (kv) { var val = String(kv[1] || '').trim(); if (val) p.push(kv[0] + '=' + encodeURIComponent(val.toLowerCase().replace(/\s+/g, '_'))); });
    var full = url ? url + (url.indexOf('?') >= 0 ? '&' : '?') + p.join('&') : '';
    var ok = /^https?:\/\//i.test(url) && I.source && I.medium && I.campaign;
    return { out: { link: full || '—' }, verdict: ok ? ['good', 'Ready to copy. Use the same lowercase names every time so your reports group correctly.'] : ['warn', 'Add a full web address (starting with https://), plus a source, medium and campaign.'] };
  };

  // 12. Ad copy length checker -------------------------------------------------------
  var LIMITS = { h: 30, d: 90, mp: 125, mh: 40 };
  TOOLS.adcopy = function (I) {
    var out = {}, over = 0;
    Object.keys(LIMITS).forEach(function (k) { var len = String(I[k] || '').length; out[k] = len + ' / ' + LIMITS[k]; if (len > LIMITS[k]) over++; });
    return { out: out, verdict: over ? ['warn', over + ' field' + (over > 1 ? 's are' : ' is') + ' over the limit. Google cuts text off, and Meta hides it behind “See more”.'] : ['good', 'Everything fits.'] };
  };

  // ---------------------------------------------------------------- wiring
  function run(root) {
    var id = root.getAttribute('data-mt'), I = {};
    Array.prototype.forEach.call(root.querySelectorAll('[data-mt-in]'), function (el) { I[el.getAttribute('data-mt-in')] = el.type === 'checkbox' ? el.checked : el.value; });
    Array.prototype.forEach.call(root.querySelectorAll('[data-mt-only]'), function (el) { var p = el.getAttribute('data-mt-only').split('='); el.hidden = String(I[p[0]]) !== p[1]; });
    var r; try { r = TOOLS[id](I); } catch (e) { r = { out: {}, verdict: ['bad', 'Please check the numbers you entered.'] }; }
    Object.keys(r.out).forEach(function (k) { var el = root.querySelector('[data-mt-out="' + k + '"]'); if (el) el.textContent = r.out[k]; });
    if (id === 'adcopy') Object.keys(LIMITS).forEach(function (k) { var el = root.querySelector('[data-mt-out="' + k + '"]'); if (el) el.classList.toggle('is--over', String(I[k] || '').length > LIMITS[k]); });
    var v = root.querySelector('[data-mt-verdict]');
    if (v && r.verdict) { v.className = 'anv-mt__verdict is--' + r.verdict[0]; v.textContent = r.verdict[1]; }
    Array.prototype.forEach.call(root.querySelectorAll('[data-mt-cur]'), function (el) { try { el.textContent = (0).toLocaleString(undefined, { style: 'currency', currency: CUR, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).replace(/[\d\s., ]/g, '') || CUR; } catch (e) { el.textContent = CUR; } });
  }
  function runAll() { Array.prototype.forEach.call(document.querySelectorAll('[data-mt]'), run); }
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-mt]:not([data-mt-init])'), function (root) {
      root.setAttribute('data-mt-init', '1');
      root.addEventListener('input', function () { run(root); });
      root.addEventListener('change', function () { run(root); });
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-mt-copy]'); if (!b) return;
        var t = root.querySelector('[data-mt-out="link"]').textContent;
        if (navigator.clipboard && t && t !== '—') navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = 'Copy link'; }, 1500); });
      });
      run(root);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-mt-currency]:not([data-mt-init])'), function (sel) {
      sel.setAttribute('data-mt-init', '1'); sel.value = CUR;
      sel.addEventListener('change', function () { CUR = sel.value; try { localStorage.setItem('anvMTcur', CUR); } catch (e) {} Array.prototype.forEach.call(document.querySelectorAll('[data-mt-currency]'), function (o) { o.value = CUR; }); runAll(); });
    });
  }
  window.anvMT = { init: init, TOOLS: TOOLS, setCurrency: function (c) { CUR = c; } };
  init();
})();
