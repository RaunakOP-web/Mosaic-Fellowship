/*
 * Routine Planner: an independent student concept project.
 * Not affiliated with Man Matters. No logos, no trademarks, no real prices.
 *
 * Plain JavaScript, no modules, no imports, no network calls.
 * - The DATA object below is the only source of stages, products and prices.
 * - The pure calculation functions are exported for Node (see bottom of file).
 * - The UI code only runs when `document` exists (i.e. in a browser).
 */

/* =========================================================================
 * DATA: edit this object to change stages, products or prices.
 * Everything in the app reads from here.
 *
 * ALL PRICES ARE SAMPLE PRICES. Replace them with real prices before use.
 * courseMonths values are editable assumptions, not medical guidance.
 * ========================================================================= */
var DATA = {
  // Results usually start to appear around these months (used for the timeline marker).
  resultsWindow: { from: 4, to: 5 },

  // Monthly budget slider (₹).
  budget: { min: 300, max: 5000, step: 100, defaultValue: 1000 },

  // Search range used by minimumBudgetFor() (₹).
  budgetSearch: { step: 50, max: 10000 },

  // Hair-loss stages. courseMonths = assumed length of one course of treatment.
  stages: [
    { id: 'stage1', num: 1, label: 'Early shedding, hairline mostly intact', courseMonths: 3 },
    { id: 'stage2', num: 2, label: 'Thinning for over a year, receding hairline', courseMonths: 5 },
    { id: 'stage3', num: 3, label: 'Visible thinning at temples and crown', courseMonths: 6 }
  ],

  // Products. role: "core" | "supporting" | "optional".
  // packPrice is in ₹ (SAMPLE price). packLastsMonths = how long one pack lasts.
  // stages = which stage numbers the product applies to.
  // needsDoctor = true means it is excluded from every calculation.
  products: [
    {
      id: 'minoxidil',
      name: 'Minoxidil 5% solution',
      role: 'core',
      packPrice: 900,
      packLastsMonths: 3, // a 180 ml bottle used at 2 ml per day lasts 90 days
      stages: [1, 2, 3],
      reason: 'The main topical treatment; it only works while you keep using it.',
      needsDoctor: false
    },
    {
      id: 'rx',
      name: 'Prescription treatment (doctor decides)',
      role: 'core',
      packPrice: 0,
      packLastsMonths: 1,
      stages: [1, 2, 3],
      reason: 'Only a doctor can decide whether you need this and what it costs.',
      needsDoctor: true
    },
    {
      id: 'gummies',
      name: 'Biotin and multivitamin gummies',
      role: 'supporting',
      packPrice: 500,
      packLastsMonths: 1,
      stages: [1, 2, 3],
      reason: 'Helps mainly if you are deficient.',
      needsDoctor: false
    },
    {
      id: 'shampoo',
      name: 'Anti-hair-fall shampoo',
      role: 'supporting',
      packPrice: 400,
      packLastsMonths: 1,
      stages: [1, 2, 3],
      reason: 'Supports scalp care; not a treatment on its own.',
      needsDoctor: false
    },
    {
      id: 'serum',
      name: 'Hair serum',
      role: 'optional',
      packPrice: 700,
      packLastsMonths: 1,
      stages: [2, 3],
      reason: 'A nice-to-have for styling and feel; not essential to the course.',
      needsDoctor: false
    }
  ]
};

/* =========================================================================
 * PURE CALCULATION FUNCTIONS (no DOM access; tested by test.js)
 * ========================================================================= */

var ROLE_ORDER = { core: 0, supporting: 1, optional: 2 };

/** Any value -> a finite, non-negative number (otherwise 0). */
function toMoney(n) {
  var x = Number(n);
  return isFinite(x) && x > 0 ? x : 0;
}

/** Any value -> a whole number of months >= 0. */
function toMonths(n) {
  var x = Math.floor(Number(n));
  return isFinite(x) && x > 0 ? x : 0;
}

/** How many months one pack lasts (always at least 1). */
function packMonths(p) {
  var x = Math.floor(Number(p && p.packLastsMonths));
  return isFinite(x) && x >= 1 ? x : 1;
}

/** Accepts 2, "2", "stage2" or a stage object; returns the stage from DATA or null. */
function getStage(stage) {
  var n = (stage && typeof stage === 'object') ? stage.num : parseInt(String(stage).replace(/\D/g, ''), 10);
  for (var i = 0; i < DATA.stages.length; i++) {
    if (DATA.stages[i].num === n) return DATA.stages[i];
  }
  return null;
}

/** owned may be an array of ids, a Set, or an object map {id: true}. */
function ownedHas(owned, id) {
  if (!owned) return false;
  if (Array.isArray(owned)) return owned.indexOf(id) !== -1;
  if (typeof owned.has === 'function') return owned.has(id);
  return !!owned[id];
}

/** Stable sort: core first, then supporting, then optional. */
function sortByRole(list) {
  return (list || [])
    .map(function (p, i) { return { p: p, i: i }; })
    .sort(function (a, b) {
      var ra = ROLE_ORDER[a.p.role] !== undefined ? ROLE_ORDER[a.p.role] : 9;
      var rb = ROLE_ORDER[b.p.role] !== undefined ? ROLE_ORDER[b.p.role] : 9;
      return ra - rb || a.i - b.i;
    })
    .map(function (x) { return x.p; });
}

/**
 * 1. planProducts(stage, mode)
 * Products for the stage that do not need a doctor.
 * mode "minimum" keeps only core products; "full" keeps all.
 */
function planProducts(stage, mode) {
  var s = getStage(stage);
  if (!s) return [];
  var list = DATA.products.filter(function (p) {
    return p.stages.indexOf(s.num) !== -1 && !p.needsDoctor && (mode !== 'minimum' || p.role === 'core');
  });
  return sortByRole(list);
}

/** Cost of one product over M months, net of one owned pack. */
function productCourseCost(p, months, owned) {
  var M = toMonths(months);
  var packs = Math.max(0, Math.ceil(M / packMonths(p)) - (ownedHas(owned, p.id) ? 1 : 0));
  return packs * toMoney(p.packPrice);
}

/**
 * 3. totalCost(plan, M, owned)
 * Sum of max(0, ceil(M / packLastsMonths) - owned) * packPrice.
 */
function totalCost(plan, months, owned) {
  return (plan || []).reduce(function (sum, p) {
    return p.needsDoctor ? sum : sum + productCourseCost(p, months, owned);
  }, 0);
}

/** averageMonthly = totalCost / M (unrounded; round only for display). */
function averageMonthly(total, months) {
  var M = toMonths(months);
  return M > 0 ? toMoney(total) / M : 0;
}

/**
 * 2. simulate(plan, monthlyBudget, owned, M)
 * Month-by-month simulation, i = 1..M. Balance starts at 0. At the start of
 * each month the budget is added, then any product with no supply left is
 * bought if the balance allows (core first). A month is "covered" when every
 * product has supply after buying; otherwise it is a "gap".
 */
function simulate(plan, monthlyBudget, owned, months) {
  var M = toMonths(months);
  var budget = toMoney(monthlyBudget);
  var items = sortByRole((plan || []).filter(function (p) { return !p.needsDoctor; })).map(function (p) {
    return { p: p, supplyLeft: ownedHas(owned, p.id) ? packMonths(p) : 0 };
  });

  var balance = 0, totalSpent = 0, monthsCovered = 0, firstGapMonth = null, cumBudget = 0;
  var monthStatus = [], productStatus = [], spendByMonth = [], cumulativeSpent = [], purchases = [];

  for (var i = 1; i <= M; i++) {
    balance += budget;
    cumBudget += budget;
    var spent = 0;
    var status = {};

    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      if (it.supplyLeft === 0) {
        var price = toMoney(it.p.packPrice);
        if (balance >= price) {
          balance -= price;
          spent += price;
          it.supplyLeft = packMonths(it.p);
          status[it.p.id] = 'bought';
          purchases.push({ month: i, id: it.p.id, amount: price });
        } else {
          status[it.p.id] = 'gap';
        }
      } else {
        status[it.p.id] = 'supplied';
      }
    }

    var covered = items.every(function (x) { return x.supplyLeft > 0; });
    if (covered) monthsCovered++;
    else if (firstGapMonth === null) firstGapMonth = i;

    monthStatus.push(covered ? 'covered' : 'gap');
    productStatus.push(status);
    totalSpent += spent;
    spendByMonth.push(spent);
    cumulativeSpent.push(totalSpent);

    for (var j = 0; j < items.length; j++) {
      if (items[j].supplyLeft > 0) items[j].supplyLeft -= 1;
    }
  }

  return {
    months: M,
    monthStatus: monthStatus,          // ['covered' | 'gap', ...] one per month
    productStatus: productStatus,      // [{id: 'bought' | 'supplied' | 'gap'}, ...]
    spendByMonth: spendByMonth,
    cumulativeSpent: cumulativeSpent,
    purchases: purchases,
    totalSpent: totalSpent,
    totalBudget: cumBudget,
    monthsCovered: monthsCovered,
    gapMonths: M - monthsCovered,
    firstGapMonth: firstGapMonth,
    leftoverBalance: Math.max(0, balance)
  };
}

/**
 * 4. minimumBudgetFor(plan, M, owned)
 * Smallest monthly budget (steps of ₹50, ₹0 to ₹10,000) with zero gap months.
 * Returns null if none.
 */
function minimumBudgetFor(plan, months, owned) {
  var step = DATA.budgetSearch.step, max = DATA.budgetSearch.max;
  for (var b = 0; b <= max; b += step) {
    if (simulate(plan, b, owned, months).gapMonths === 0) return b;
  }
  return null;
}

/** ₹ with Indian digit grouping, rounded to the nearest rupee, never NaN or negative. */
function formatINR(n) {
  return '₹' + Math.round(toMoney(n)).toLocaleString('en-IN');
}

/** Clamp a slider value to the allowed budget range and step. */
function sanitizeBudget(v) {
  var c = DATA.budget;
  var x = Number(v);
  if (!isFinite(x)) return c.defaultValue;
  x = Math.round(x / c.step) * c.step;
  return Math.min(c.max, Math.max(c.min, x));
}

/** Everything the plan screen needs, for one stage/budget/owned/mode. */
function buildPlan(stage, monthlyBudget, owned, mode) {
  var s = getStage(stage);
  if (!s) return null;
  var M = s.courseMonths;
  var plan = planProducts(s.num, mode);
  var minPlan = planProducts(s.num, 'minimum');
  var fullPlan = planProducts(s.num, 'full');
  var total = totalCost(plan, M, owned);
  return {
    stage: s,
    mode: mode === 'minimum' ? 'minimum' : 'full',
    months: M,
    budget: toMoney(monthlyBudget),
    plan: plan,
    total: total,
    average: averageMonthly(total, M),
    sim: simulate(plan, monthlyBudget, owned, M),
    simMinimum: simulate(minPlan, monthlyBudget, owned, M),
    simFull: simulate(fullPlan, monthlyBudget, owned, M),
    minimumBudget: minimumBudgetFor(minPlan, M, owned)
  };
}

/** Plain-text summary used by "Copy summary". */
function buildSummary(stage, monthlyBudget, owned, mode) {
  var r = buildPlan(stage, monthlyBudget, owned, mode);
  if (!r) return '';
  var lines = [];
  lines.push('Routine Planner summary (independent concept, sample prices)');
  lines.push('Stage: ' + r.stage.label + ' (course of ' + r.months + ' months, assumed)');
  lines.push('Monthly budget: ' + formatINR(r.budget));
  lines.push('Routine: ' + (r.mode === 'minimum' ? 'Minimum effective routine' : 'Full routine'));
  var ownedNames = DATA.products.filter(function (p) { return ownedHas(owned, p.id); }).map(function (p) { return p.name; });
  lines.push('Already own: ' + (ownedNames.length ? ownedNames.join(', ') : 'nothing'));
  lines.push('');
  lines.push('Plan:');
  r.plan.forEach(function (p) {
    lines.push('- ' + p.name + ' [' + p.role.toUpperCase() + ']: ' + formatINR(productCourseCost(p, r.months, owned)) + ' over the course');
  });
  DATA.products.filter(function (p) { return p.needsDoctor && p.stages.indexOf(r.stage.num) !== -1; }).forEach(function (p) {
    lines.push('- ' + p.name + ': Doctor decides, cost not included');
  });
  lines.push('');
  lines.push('Total for the course: ' + formatINR(r.total) + ' (about ' + formatINR(r.average) + ' per month)');
  lines.push('Months covered by budget: ' + r.sim.monthsCovered + ' of ' + r.months);
  if (r.sim.gapMonths > 0 && r.minimumBudget !== null) {
    lines.push('To keep the core treatment going the whole course: about ' + formatINR(r.minimumBudget) + ' per month');
  }
  lines.push('');
  lines.push('All prices are sample prices. CORE/SUPPORTING tags are illustrative, to be confirmed by the brand\'s doctors.');
  lines.push('This is a budgeting aid, not medical advice. Your doctor\'s advice always comes first. Stop or change prescription medicines only with a doctor.');
  return lines.join('\n');
}

/* =========================================================================
 * UI (browser only)
 * ========================================================================= */
if (typeof document !== 'undefined') {
  (function () {
    var STORAGE_KEY = 'routinePlanner.v1';
    var state = { step: 1, stage: null, budget: DATA.budget.defaultValue, owned: [], mode: 'full', month: null };
    var playTimeline = false;   // true only when the plan is first shown or the routine changes
    var shownTotal = null;      // last total on screen, so changes can animate from it

    var ICON_OK = '<svg class="msg-icon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M6 10.5l2.6 2.5L14 7.5"/></svg>';
    var ICON_WARN = '<svg class="msg-icon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M10 5.5v5.5M10 14.2v.3"/></svg>';

    function $(id) { return document.getElementById(id); }
    function esc(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function reducedMotion() {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function load() {
      try {
        var raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        var s = JSON.parse(raw);
        if (s && getStage(s.stage)) state.stage = getStage(s.stage).num;
        if (s && s.budget !== undefined) state.budget = sanitizeBudget(s.budget);
        if (s && Array.isArray(s.owned)) {
          state.owned = s.owned.filter(function (id) {
            return DATA.products.some(function (p) { return p.id === id && !p.needsDoctor; });
          });
        }
        if (s && (s.mode === 'minimum' || s.mode === 'full')) state.mode = s.mode;
      } catch (e) { /* storage unavailable (e.g. privacy mode); ignore */ }
    }
    function save() {
      try {
        if (window.localStorage) {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
            stage: state.stage, budget: state.budget, owned: state.owned, mode: state.mode
          }));
        }
      } catch (e) { /* ignore */ }
    }

    /* ---------- Step navigation ---------- */
    function showStep(step) {
      [1, 2, 3].forEach(function (n) { $('step' + n).hidden = n !== step; });
      $('progressFill').style.width = Math.round((step / 3) * 100) + '%';
      $('progress').setAttribute('aria-valuenow', String(step));
      $('progressLabel').textContent = 'Step ' + step + ' of 3';
      Array.prototype.forEach.call(document.querySelectorAll('.steps li'), function (li, i) {
        li.className = i + 1 < step ? 'done' : (i + 1 === step ? 'current' : '');
        if (i + 1 === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      if (step === 2) { renderOwned(); renderPreview(); }
      if (step === 3) { state.month = null; playTimeline = true; shownTotal = null; renderPlan(); }
      window.scrollTo(0, 0);
    }
    function goTo(step) {
      if (step > 1 && !getStage(state.stage)) step = 1;
      var forward = step >= state.step;
      state.step = step;
      document.documentElement.setAttribute('data-dir', forward ? 'forward' : 'back');
      var focusHeading = function () {
        var h = document.querySelector('#step' + step + ' h1');
        if (h) h.focus({ preventScroll: true });
      };
      if (document.startViewTransition && !reducedMotion()) {
        var t = document.startViewTransition(function () { showStep(step); });
        t.finished.then(focusHeading, focusHeading);
      } else {
        showStep(step);
        focusHeading();
      }
    }

    /* ---------- Step 1: stage ---------- */
    function renderStages() {
      var html = DATA.stages.map(function (s) {
        var checked = state.stage === s.num ? ' checked' : '';
        var ticks = '';
        for (var i = 0; i < s.courseMonths; i++) ticks += '<i></i>';
        return '<label class="card">' +
          '<input type="radio" name="stage" value="' + s.num + '"' + checked + '>' +
          '<span class="card-body">' +
          '<span class="card-head"><span class="card-title">Stage ' + s.num + '</span><span class="radio" aria-hidden="true"></span></span>' +
          '<span class="card-text">' + esc(s.label) + '</span>' +
          '<span class="card-course"><span class="ticks" aria-hidden="true">' + ticks + '</span>' +
          '<span class="card-meta">' + s.courseMonths + '-month course (assumed)</span></span>' +
          '</span></label>';
      }).join('');
      $('stageCards').innerHTML = '<legend class="sr-only">Hair-loss stage</legend>' + html;
      updateStep1Button();
    }
    function updateStep1Button() {
      $('toStep2').disabled = !getStage(state.stage);
    }

    /* ---------- Step 2: budget ---------- */
    function renderBudget() {
      var c = DATA.budget;
      var el = $('budget');
      el.min = c.min; el.max = c.max; el.step = c.step;
      el.value = state.budget;
      $('budgetMin').textContent = formatINR(c.min);
      $('budgetMax').textContent = formatINR(c.max);
      updateBudgetOut();
    }
    function updateBudgetOut() {
      var c = DATA.budget;
      $('budgetOut').textContent = formatINR(state.budget);
      $('budget').setAttribute('aria-valuetext', formatINR(state.budget) + ' per month');
      $('budget').style.setProperty('--pct', ((state.budget - c.min) / (c.max - c.min) * 100) + '%');
    }
    function renderOwned() {
      var s = getStage(state.stage);
      if (!s) return;
      var items = DATA.products.filter(function (p) { return !p.needsDoctor && p.stages.indexOf(s.num) !== -1; });
      state.owned = state.owned.filter(function (id) { return items.some(function (p) { return p.id === id; }); });
      $('ownedList').innerHTML = items.map(function (p) {
        var checked = state.owned.indexOf(p.id) !== -1 ? ' checked' : '';
        return '<label class="check"><input type="checkbox" value="' + esc(p.id) + '"' + checked + '>' +
          '<span class="check-name">' + esc(p.name) + '</span>' +
          '<span class="check-price">' + formatINR(p.packPrice) + ' <small>sample</small></span></label>';
      }).join('');
    }
    // Live preview under the slider: how many months each routine covers at this budget.
    function renderPreview() {
      var s = getStage(state.stage);
      if (!s) return;
      var r = buildPlan(s.num, state.budget, state.owned, 'minimum');
      var rows = [['Minimum routine', r.simMinimum], ['Full routine', r.simFull]];
      $('preview').innerHTML = rows.map(function (row) {
        var cells = row[1].monthStatus.map(function (st, i) {
          return '<i class="' + st + '" title="Month ' + (i + 1) + ': ' + st + '"></i>';
        }).join('');
        return '<div class="pv-row"><span class="pv-name">' + row[0] + '</span>' +
          '<span class="pv-cells" aria-hidden="true">' + cells + '</span>' +
          '<span class="pv-count">' + row[1].monthsCovered + ' of ' + s.courseMonths + ' months</span></div>';
      }).join('');
    }

    /* ---------- Step 3: plan ---------- */
    function roleTag(role) {
      return '<span class="tag tag-' + esc(role) + '">' + esc(String(role).toUpperCase()) + '</span>';
    }

    // Animate the headline total from its previous value to the new one.
    function setTotal(value) {
      var el = $('headTotal');
      var from = shownTotal;
      shownTotal = value;
      if (from === null || from === value || reducedMotion() || !window.requestAnimationFrame) {
        el.textContent = formatINR(value);
        return;
      }
      var start = null, dur = 450;
      var token = setTotal.token = {};
      function frame(t) {
        if (setTotal.token !== token) return;
        if (start === null) start = t;
        var k = Math.min(1, (t - start) / dur);
        var e = 1 - Math.pow(2, -10 * k); // exponential ease-out
        el.textContent = formatINR(from + (value - from) * (k === 1 ? 1 : e));
        if (k < 1) window.requestAnimationFrame(frame);
      }
      window.requestAnimationFrame(frame);
    }

    function renderPlan() {
      var r = buildPlan(state.stage, state.budget, state.owned, state.mode);
      if (!r) return;
      var M = r.months;

      $('planContext').textContent = 'Stage ' + r.stage.num + ': ' + r.stage.label + '. ' +
        formatINR(r.budget) + ' a month, ' + M + '-month course (assumed).';

      Array.prototype.forEach.call(document.querySelectorAll('input[name="mode"]'), function (i) {
        i.checked = i.value === r.mode;
      });
      $('modeSwitch').setAttribute('data-mode', r.mode);

      setTotal(r.total);
      $('headAvg').textContent = formatINR(r.average);
      $('headMode').textContent = r.mode === 'minimum' ? 'Minimum effective routine' : 'Full routine';
      $('headMonths').textContent = String(M);
      $('headBudget').textContent = formatINR(r.budget * M);

      renderBudgetMessage(r);

      var owned = state.owned;
      var rows = sortByRole(DATA.products.filter(function (p) { return p.stages.indexOf(r.stage.num) !== -1; }));
      $('productRows').innerHTML = rows.map(function (p) {
        var inPlan = r.plan.indexOf(p) !== -1;
        var costCell;
        if (p.needsDoctor) {
          costCell = '<span class="doctor">Doctor decides, cost not included</span>';
        } else if (!inPlan) {
          costCell = '<span class="muted">Not in this routine</span>';
        } else {
          var own = ownedHas(owned, p.id) ? '<span class="sub">1 pack already owned</span>' : '';
          costCell = '<strong class="num">' + formatINR(productCourseCost(p, M, owned)) + '</strong>' + own;
        }
        var price = p.needsDoctor ? '' :
          '<span class="sub">' + formatINR(p.packPrice) + ' per pack, lasts ' + packMonths(p) + ' mo ' +
          '<em>(sample price, replace with real price)</em></span>';
        return '<tr class="' + (inPlan || p.needsDoctor ? '' : 'excluded') + '">' +
          '<td data-label="Product"><span class="pname">' + esc(p.name) + '</span>' + price + '</td>' +
          '<td data-label="Role">' + roleTag(p.role) + '</td>' +
          '<td data-label="Cost over course">' + costCell + '</td>' +
          '<td data-label="Why">' + esc(p.reason) + '</td>' +
          '</tr>';
      }).join('');

      renderTimeline(r);
      renderStopText(r);
    }

    function renderBudgetMessage(r) {
      var M = r.months, el = $('budgetMsg'), parts = [];
      var minNote = r.minimumBudget !== null
        ? 'To keep the core treatment going the whole course you\'d need about <strong>' + formatINR(r.minimumBudget) + ' per month</strong>.'
        : 'Even at ' + formatINR(DATA.budgetSearch.max) + ' per month this routine would have gaps with these prices.';

      if (r.sim.gapMonths === 0) {
        el.className = 'msg ok';
        parts.push('<p><strong>Your budget covers every month of this routine.</strong> Over ' + M +
          ' months you\'d spend ' + formatINR(r.sim.totalSpent) + ' and have about ' +
          formatINR(r.sim.leftoverBalance) + ' left over.</p>');
        if (r.mode === 'full') {
          parts.push('<p class="small">The minimum effective routine would cost ' +
            formatINR(totalCost(planProducts(r.stage.num, 'minimum'), M, state.owned)) + ' for the course, if you want to save more.</p>');
        }
      } else {
        el.className = 'msg warn';
        parts.push('<p><strong>At ' + formatINR(r.budget) + ' per month, this routine is covered for ' +
          r.sim.monthsCovered + ' of ' + M + ' months.</strong></p>');
        if (r.mode === 'full') {
          var coreCovered = coreMonthsCovered(r);
          if (coreCovered > r.sim.monthsCovered) {
            parts.push('<p class="small">The core treatment on its own is covered in ' + coreCovered + ' of ' + M +
              ' months; the gaps come mostly from the supporting and optional products.</p>');
          }
        }
        if (r.mode === 'full' && r.simMinimum.gapMonths === 0) {
          parts.push('<p>The <strong>minimum effective routine fits your budget</strong> for the whole course. ' +
            '<button type="button" class="linkbtn" id="switchMin">Switch to minimum routine</button></p>');
        } else {
          parts.push('<p>' + minNote + '</p>');
          if (r.sim.firstGapMonth === 1) {
            parts.push('<p class="small">Most of the cost lands in month 1, when the first pack is bought. Saving up a little before you start also works.</p>');
          }
          parts.push('<p>It\'s worth speaking to a doctor about lower-cost options that keep the treatment going.</p>');
        }
      }
      el.innerHTML = (r.sim.gapMonths === 0 ? ICON_OK : ICON_WARN) + '<div class="msg-body">' + parts.join('') + '</div>';
      var sw = $('switchMin');
      if (sw) sw.addEventListener('click', function () { setMode('minimum'); $('modeMin').focus(); });
    }

    function coreMonthsCovered(r) {
      var coreIds = r.plan.filter(function (p) { return p.role === 'core'; }).map(function (p) { return p.id; });
      return r.sim.productStatus.filter(function (st) {
        return coreIds.every(function (id) { return st[id] !== 'gap'; });
      }).length;
    }

    function renderTimeline(r) {
      var M = r.months, W = DATA.resultsWindow;
      var tl = $('timeline');
      tl.style.setProperty('--months', String(M));
      tl.classList.toggle('play', playTimeline && !reducedMotion());
      tl.style.setProperty('--marker-delay', (Math.min(M, 8) * 90 + 300) + 'ms');
      playTimeline = false;
      var html = '';

      if (M >= W.from) {
        var end = Math.min(W.to, M);
        html += '<div class="marker" style="grid-column:' + W.from + ' / ' + (end + 1) + '">' +
          '<span>results usually start to appear</span></div>';
      }
      for (var i = 1; i <= M; i++) {
        var st = r.sim.monthStatus[i - 1];
        var sel = state.month === i;
        var spent = r.sim.spendByMonth[i - 1] || 0;
        var ps = r.sim.productStatus[i - 1] || {};
        // One segment per product, core first (drawn at the bottom).
        var segs = r.plan.map(function (p, j) {
          var ok = ps[p.id] !== 'gap';
          return '<span class="seg ' + (ok ? 'ok' : 'gap') + '" style="--j:' + j + '" title="' + esc(p.name) + ': ' + (ok ? 'covered' : 'gap') + '"></span>';
        }).join('');
        html += '<button type="button" class="month ' + st + '" data-month="' + i + '"' +
          ' style="grid-column:' + i + ';--i:' + (i - 1) + '" aria-pressed="' + (sel ? 'true' : 'false') + '"' +
          ' aria-label="Month ' + i + ': ' + (st === 'covered' ? 'covered' : 'gap') + '. Show what happens if you stop here.">' +
          '<span class="bar" aria-hidden="true">' + segs + '</span>' +
          '<span class="mlabel">M' + i + '</span>' +
          '<span class="mstate">' + (st === 'covered' ? 'covered' : 'gap') + '</span>' +
          '<span class="mspend num">' + (spent > 0 ? formatINR(spent) : '&nbsp;') + '</span>' +
          '</button>';
      }
      tl.innerHTML = html;

      $('timelineNote').textContent = M < W.from
        ? 'Results usually start to appear around months ' + W.from + ' to ' + W.to + ', which is after this ' + M + '-month course. Ask your doctor what to expect.'
        : 'Tap a month to see what stopping there would mean. Amounts are what you\'d spend that month.';
      $('timelineKey').textContent = r.plan.length > 1
        ? 'Each bar stacks the products in this routine, bottom to top: ' + r.plan.map(function (p) { return p.name; }).join(', ') + '.'
        : '';
    }

    function renderStopText(r) {
      var el = $('stopText');
      var i = state.month;
      if (!i || i > r.months) { el.textContent = ''; el.hidden = true; return; }
      el.hidden = false;
      var spent = r.sim.cumulativeSpent[i - 1] || 0;
      var W = DATA.resultsWindow, M = r.months;
      var msg = 'If you stop here (after month ' + i + '): you\'d have spent ' + formatINR(spent) +
        ' on this routine, with ' + countCovered(r.sim, i) + ' of ' + i + ' months fully covered. ';
      if (i < W.from) {
        msg += 'Results usually haven\'t appeared yet at this point, so that spend may not have had time to show. If cost is the reason, talk to a doctor about lower-cost options first.';
      } else if (i < M) {
        msg += 'This is around when results usually start to appear, so stopping now may mean missing most of the benefit. Speak to your doctor before stopping.';
      } else if (countCovered(r.sim, i) === M) {
        msg += 'That completes the planned ' + M + '-month course. Your doctor can advise on what comes next.';
      } else {
        msg += 'That is the end of the planned ' + M + '-month course, but with gaps along the way the routine didn\'t get a full run. Your doctor can advise on what comes next.';
      }
      el.textContent = msg;
    }
    function countCovered(sim, upTo) {
      var n = 0;
      for (var k = 0; k < upTo; k++) if (sim.monthStatus[k] === 'covered') n++;
      return n;
    }

    function setMode(mode) {
      var next = mode === 'minimum' ? 'minimum' : 'full';
      if (next !== state.mode) playTimeline = true;
      state.mode = next;
      save();
      renderPlan();
    }

    /* ---------- Copy / print ---------- */
    function showToast(text) {
      var t = $('toast');
      t.textContent = text;
      t.hidden = false;
      t.classList.remove('show');
      void t.offsetWidth; // restart the entrance
      t.classList.add('show');
      clearTimeout(showToast.timer);
      showToast.timer = setTimeout(function () { t.classList.remove('show'); t.hidden = true; }, 2500);
    }
    function fallbackCopy(text) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
    function copySummary() {
      var text = buildSummary(state.stage, state.budget, state.owned, state.mode);
      var done = function () { showToast('Summary copied'); };
      var fail = function () { showToast(fallbackCopy(text) ? 'Summary copied' : 'Could not copy. Try Print / save as PDF.'); };
      if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fail);
      } else {
        fail();
      }
    }

    /* ---------- Wire up ---------- */
    function init() {
      var warn = $('loadWarning');
      if (warn) warn.hidden = true;
      load();
      renderStages();
      renderBudget();

      $('stageCards').addEventListener('change', function (e) {
        if (e.target && e.target.name === 'stage') {
          var s = getStage(e.target.value);
          state.stage = s ? s.num : null;
          save();
          updateStep1Button();
        }
      });
      $('toStep2').addEventListener('click', function () { goTo(2); });
      $('back1').addEventListener('click', function () { goTo(1); });
      $('toStep3').addEventListener('click', function () { goTo(3); });
      $('back2').addEventListener('click', function () { goTo(2); });
      $('restart').addEventListener('click', function () { goTo(1); });

      $('budget').addEventListener('input', function (e) {
        state.budget = sanitizeBudget(e.target.value);
        updateBudgetOut();
        renderPreview();
        save();
      });
      $('ownedList').addEventListener('change', function (e) {
        var id = e.target && e.target.value;
        if (!id) return;
        state.owned = state.owned.filter(function (x) { return x !== id; });
        if (e.target.checked) state.owned.push(id);
        renderPreview();
        save();
      });

      Array.prototype.forEach.call(document.querySelectorAll('input[name="mode"]'), function (i) {
        i.addEventListener('change', function () { if (i.checked) setMode(i.value); });
      });

      $('timeline').addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button.month') : null;
        if (!b) return;
        var m = parseInt(b.getAttribute('data-month'), 10);
        state.month = state.month === m ? null : m;
        renderPlan();
        var again = document.querySelector('#timeline button[data-month="' + m + '"]');
        if (again) again.focus();
      });

      $('copyBtn').addEventListener('click', copySummary);
      $('printBtn').addEventListener('click', function () { window.print(); });

      showStep(1);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  })();
}

/* =========================================================================
 * Node export (for test.js). Ignored in the browser.
 * ========================================================================= */
if (typeof module !== 'undefined') {
  module.exports = {
    DATA: DATA,
    getStage: getStage,
    planProducts: planProducts,
    simulate: simulate,
    totalCost: totalCost,
    averageMonthly: averageMonthly,
    productCourseCost: productCourseCost,
    minimumBudgetFor: minimumBudgetFor,
    formatINR: formatINR,
    sanitizeBudget: sanitizeBudget,
    buildPlan: buildPlan,
    buildSummary: buildSummary
  };
}
