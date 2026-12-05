/*
 * Auto dialer cost calculator (auto-dialer-cost-calculator.html).
 * Prices and minute rules come only from pricing.html and fair-usage.html. Change them there first, then here.
 * The page runs no inline script (the site's security policy allows only known inline blocks), so the menu
 * button and the open-at-the-top behaviour every page has live in this file too.
 */
(function () {
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  if (location.hash) return;
  var moved = false;
  function top() { if (!moved) window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) {
    addEventListener(t, function () { moved = true; }, { once: true, passive: true });
  });
  top();
  addEventListener('DOMContentLoaded', top);
  addEventListener('load', function () { top(); setTimeout(top, 120); setTimeout(top, 400); });
  addEventListener('pageshow', top);
})();

(function () {
  var n = document.getElementById('nav'), b = document.getElementById('menuBtn');
  if (!n || !b) return;
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && n.classList.contains('open')) { n.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); b.focus(); }
  });
  b.addEventListener('click', function () { var o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
})();

(function () {
  var form = document.getElementById('cc-form');
  if (!form) return;

  /* pricing.html: seat prices, free minutes per user, AI agent minutes per user. */
  var PLANS = [
    { id: 'starter', name: 'Starter', annual: 15, monthly: 19, pool: 100, agent: 0 },
    { id: 'business', name: 'Business', annual: 29, monthly: 39, pool: 500, agent: 30 },
    { id: 'scale', name: 'Scale', annual: 45, monthly: 59, pool: 1000, agent: 60 }
  ];
  var AGENT_CENTS = 10;        /* AI voice agent, about $0.10 a minute past the pool, more with the Most human voices */
  var NUMBER_CENTS = 500;      /* extra local US, UK, Canada or Australia number, $5 a month */
  var VOLUME_SEATS = 50;       /* "50+ seats? Talk to us about volume rates" */
  var LIMITS = {
    'cc-reps': [1, 500], 'cc-days': [1, 31], 'cc-talk': [0, 1440], 'cc-dials': [0, 2000], 'cc-connect': [0, 100],
    'cc-length': [0, 240], 'cc-vm': [0, 100], 'cc-numbers': [0, 1000], 'cc-agent': [0, 1000000], 'cc-fwd': [0, 1000000]
  };
  var WHOLE = { 'cc-reps': true, 'cc-numbers': true };
  var HELPER = { 'cc-dials': true, 'cc-connect': true, 'cc-length': true, 'cc-vm': true };

  function el(id) { return document.getElementById(id); }
  function clean(x) { return Math.round(x * 10000) / 10000; }
  function read(id) {
    var lim = LIMITS[id], v = parseFloat(el(id).value);
    if (!isFinite(v)) v = lim[0];
    v = Math.min(lim[1], Math.max(lim[0], v));
    return WHOLE[id] ? Math.floor(v) : v;
  }
  function picked(name) { var r = form.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; }
  function whole(n) { return Math.round(n).toLocaleString('en-US'); }
  function short(n) { return clean(n).toLocaleString('en-US', { maximumFractionDigits: 1 }); }
  function dollars(cents) {
    var c = Math.round(cents);
    return '$' + (c % 100 === 0 ? (c / 100).toLocaleString('en-US')
      : (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  }
  function cents2(cents) {
    return '$' + (Math.round(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function put(node, text) { if (node && node.textContent !== text) node.textContent = text; }
  function cell(plan, row, part) { return form.ownerDocument.querySelector('[data-plan="' + plan + '"][data-row="' + row + '"] .cc-' + part); }

  /* fair-usage.html: each connected call counts in whole minutes, rounded up, at least 1; a voicemail counts as at least 1. */
  function helper() {
    var dials = read('cc-dials'), connect = read('cc-connect'), len = read('cc-length'), vm = read('cc-vm');
    var talks = dials * connect / 100, mails = dials * vm / 100;
    var perCall = Math.max(1, Math.ceil(clean(len)));
    var total = clean(talks * perCall + mails);
    return { talks: talks, mails: mails, perCall: perCall, len: len, total: total, tooMany: connect + vm > 100 };
  }

  function showHelper(h) {
    var text;
    if (h.tooMany) text = 'The connect rate and the voicemail rate add up to more than 100%. Lower one of them.';
    else {
      text = short(h.talks) + ' conversations × ' + h.perCall + ' min + ' + short(h.mails) + ' voicemails × 1 min = ' + short(h.total) + ' min a day.';
      if (clean(h.len) !== h.perCall) text += ' A ' + short(h.len) + '-minute call counts as ' + h.perCall + '.';
    }
    put(el('cc-helper-result'), text);
  }

  var summaryTimer = 0;
  function compute() {
    var reps = read('cc-reps'), days = read('cc-days'), talk = read('cc-talk');
    var extra = read('cc-numbers'), agent = Math.round(read('cc-agent')), fwd = read('cc-fwd');
    var dials = read('cc-dials'), connect = read('cc-connect');
    var annual = picked('cc-billing') !== 'monthly';
    var chosen = picked('cc-plan') || 'business';

    /* Inbound and outbound share the pool; a forwarded call uses minutes for each leg. */
    var used = Math.round(clean(reps * talk * days + fwd * 2));
    var convs = clean(reps * dials * connect / 100 * days);

    var rows = PLANS.map(function (p) {
      var price = annual ? p.annual : p.monthly;
      var pool = reps * p.pool, agentPool = reps * p.agent;
      var over = Math.max(0, used - pool), agentOver = Math.max(0, agent - agentPool);
      var month = reps * price * 100 + agentOver * AGENT_CENTS + extra * NUMBER_CENTS;
      return { p: p, price: price, pool: pool, agentPool: agentPool, over: over, agentOver: agentOver, month: month };
    });

    var fit = null;
    rows.forEach(function (r) { if (r.over === 0 && (!fit || r.month < fit.month)) fit = r; });

    rows.forEach(function (r) {
      var id = r.p.id, isChosen = id === chosen;
      var head = form.ownerDocument.querySelector('th[data-plan="' + id + '"]');
      put(head.querySelector('.cc-s'), '$' + r.price + ' per user');
      head.querySelector('[data-tag="chosen"]').hidden = !isChosen;
      head.querySelector('[data-tag="fit"]').hidden = fit !== r;
      form.ownerDocument.querySelectorAll('[data-plan="' + id + '"]').forEach(function (c) { c.classList.toggle('is-chosen', isChosen); });

      put(cell(id, 'seats', 'v'), dollars(reps * r.price * 100));
      put(cell(id, 'seats', 's'), reps + ' × $' + r.price);
      put(cell(id, 'pool', 'v'), whole(r.pool));
      put(cell(id, 'pool', 's'), whole(used) + ' used');
      put(cell(id, 'over', 'v'), whole(r.over));
      put(cell(id, 'over', 's'), r.over ? 'from credits' : ' ');
      put(cell(id, 'agentin', 'v'), whole(r.agentPool));
      put(cell(id, 'agentin', 's'), r.p.agent ? r.p.agent + ' per user' : 'pay per minute');
      put(cell(id, 'agentcost', 'v'), dollars(r.agentOver * AGENT_CENTS));
      put(cell(id, 'agentcost', 's'), whole(r.agentOver) + ' min × about $0.10');
      put(cell(id, 'numbers', 'v'), dollars(extra * NUMBER_CENTS));
      put(cell(id, 'numbers', 's'), extra + ' × $5');
      put(cell(id, 'month', 'v'), dollars(r.month));
      put(cell(id, 'month', 's'), r.over ? '+ ' + whole(r.over) + ' min from credits' : 'all minutes included');
      put(cell(id, 'year', 'v'), dollars(r.month * 12));
      put(cell(id, 'year', 's'), r.over ? '+ minutes from credits' : '12 × the month');
      if (convs >= 0.5) {
        put(cell(id, 'conv', 'v'), cents2(r.month / convs));
        put(cell(id, 'conv', 's'), r.over ? '+ minutes' : whole(convs) + ' a month');
      } else {
        put(cell(id, 'conv', 'v'), 'Add dials');
        put(cell(id, 'conv', 's'), 'in the helper');
      }
    });

    el('cc-reps-hint').hidden = reps >= VOLUME_SEATS;
    el('cc-volume-hint').hidden = reps < VOLUME_SEATS;

    var mine = rows.filter(function (r) { return r.p.id === chosen; })[0];
    var save = reps * (mine.p.monthly - mine.p.annual) * 12 * 100;
    put(el('cc-save'), annual
      ? 'Billed annually, these ' + mine.p.name + ' seats cost ' + dollars(save) + ' less a year than billed monthly.'
      : 'Billed annually, these ' + mine.p.name + ' seats would cost ' + dollars(save) + ' less a year.');

    clearTimeout(summaryTimer);
    summaryTimer = setTimeout(function () { put(el('cc-summary'), summary(rows, fit, mine, used)); }, 250);
  }

  function summary(rows, fit, mine, used) {
    var uses = 'Your team uses ' + whole(used) + ' minutes a month';
    var past = 'On ' + mine.p.name + ', ' + whole(mine.over) + ' go past the pool and are billed per minute from credits. ';
    if (!fit) return uses + ', more than any plan’s free minutes. ' + past + 'Scale has the largest pool.';
    var cost = dollars(fit.month) + ' a month (' + dollars(fit.month * 12) + ' a year)';
    if (used === 0) return fit.p.name + ' is the cheapest plan, at ' + cost + '.';
    if (fit === mine) return uses + '. ' + fit.p.name + ' covers them for ' + cost + ', the cheapest plan that fits.';
    if (mine.over === 0) {
      return uses + '. ' + mine.p.name + ' covers them for ' + dollars(mine.month) + ' a month, and ' +
        fit.p.name + ', the cheapest plan that fits, for ' + cost + '.';
    }
    return uses + '. ' + past + fit.p.name + ', the cheapest plan that fits, covers them all for ' + cost + '.';
  }

  function onInput(e) {
    var id = e.target.id;
    if (HELPER[id]) {
      var h = helper();
      showHelper(h);
      if (!h.tooMany) el('cc-talk').value = String(Math.round(h.total * 10) / 10);
    }
    compute();
  }

  function onChange(e) {
    var t = e.target;
    if (t.type === 'number' && LIMITS[t.id]) {
      var v = read(t.id);
      if (String(v) !== t.value) t.value = String(v);
    }
    onInput(e);
  }

  form.addEventListener('input', onInput);
  form.addEventListener('change', onChange);
  form.disabled = false;
  showHelper(helper());
  compute();
})();
