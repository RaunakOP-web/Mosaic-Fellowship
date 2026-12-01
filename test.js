/* Routine Planner tests. Run: node test.js  (no dependencies) */
'use strict';

var A = require('./app.js');
var passed = 0, failed = 0;

function check(name, cond, detail) {
  if (cond) { passed++; console.log('PASS  ' + name); }
  else { failed++; console.log('FAIL  ' + name + (detail !== undefined ? '  -> ' + detail : '')); }
}
function M(stage) { return A.getStage(stage).courseMonths; }
function plan(stage, mode) { return A.planProducts(stage, mode); }
function cost(stage, mode, owned) { return A.totalCost(plan(stage, mode), M(stage), owned || []); }
function isMoney(n) { return typeof n === 'number' && isFinite(n) && n >= 0; }

// The brief's expected numbers were written for these sample prices, so the
// spec checks run against them first. The real catalogue is checked after.
var REAL = A.DATA.products.slice();
var SAMPLE = [
  { id: 'minoxidil', name: 'Minoxidil 5% solution', size: '180 ml', role: 'core', packPrice: 900, packLastsMonths: 3, stages: [1, 2, 3], reason: 'r', needsDoctor: false },
  { id: 'rx', name: 'Prescription treatment', size: '', role: 'core', packPrice: 0, packLastsMonths: 1, stages: [1, 2, 3], reason: 'r', needsDoctor: true },
  { id: 'gummies', name: 'Biotin and multivitamin gummies', size: '1 month', role: 'supporting', packPrice: 500, packLastsMonths: 1, stages: [1, 2, 3], reason: 'r', needsDoctor: false },
  { id: 'shampoo', name: 'Anti-hair-fall shampoo', size: '1 month', role: 'supporting', packPrice: 400, packLastsMonths: 1, stages: [1, 2, 3], reason: 'r', needsDoctor: false },
  { id: 'serum', name: 'Hair serum', size: '1 month', role: 'optional', packPrice: 700, packLastsMonths: 1, stages: [2, 3], reason: 'r', needsDoctor: false }
];
function useProducts(list) { A.DATA.products.length = 0; Array.prototype.push.apply(A.DATA.products, list); }
useProducts(SAMPLE);
console.log('--- Spec checks (sample prices from the brief) ---');

// --- totalCost / averageMonthly with the sample data, nothing owned ---
var full2 = plan(2, 'full');
check('Stage 2 course is 5 months', M(2) === 5, M(2));
check('Stage 2 full: minoxidil 2 packs = 1800', A.productCourseCost(full2.find(function (p) { return p.id === 'minoxidil'; }), 5, []) === 1800);
check('Stage 2 full: gummies = 2500', A.productCourseCost(full2.find(function (p) { return p.id === 'gummies'; }), 5, []) === 2500);
check('Stage 2 full: shampoo = 2000', A.productCourseCost(full2.find(function (p) { return p.id === 'shampoo'; }), 5, []) === 2000);
check('Stage 2 full: serum = 3500', A.productCourseCost(full2.find(function (p) { return p.id === 'serum'; }), 5, []) === 3500);
check('Stage 2 full: totalCost = 9800', cost(2, 'full') === 9800, cost(2, 'full'));
check('Stage 2 full: averageMonthly = 1960', A.averageMonthly(cost(2, 'full'), 5) === 1960);
check('Stage 2 minimum: totalCost = 1800', cost(2, 'minimum') === 1800, cost(2, 'minimum'));
check('Stage 2 minimum: averageMonthly = 360', A.averageMonthly(cost(2, 'minimum'), 5) === 360);
check('Stage 1 minimum: totalCost = 900', cost(1, 'minimum') === 900, cost(1, 'minimum'));
check('Stage 3 minimum: totalCost = 1800', cost(3, 'minimum') === 1800, cost(3, 'minimum'));
check('Stage 1 full: totalCost = 3600 (no serum)', cost(1, 'full') === 3600, cost(1, 'full'));
check('Stage 1 full excludes serum', !plan(1, 'full').some(function (p) { return p.id === 'serum'; }));
check('Owning minoxidil, stage 2 minimum: totalCost = 900', cost(2, 'minimum', ['minoxidil']) === 900, cost(2, 'minimum', ['minoxidil']));

// --- planProducts rules ---
check('Prescription item never in any plan', [1, 2, 3].every(function (s) {
  return ['full', 'minimum'].every(function (m) { return !plan(s, m).some(function (p) { return p.needsDoctor; }); });
}));
check('Minimum plan is core only', [1, 2, 3].every(function (s) {
  return plan(s, 'minimum').every(function (p) { return p.role === 'core'; });
}));
check('Full plan is ordered core, supporting, optional', (function () {
  var order = { core: 0, supporting: 1, optional: 2 };
  var p = plan(3, 'full');
  for (var i = 1; i < p.length; i++) if (order[p[i - 1].role] > order[p[i].role]) return false;
  return true;
})());

// --- simulate ---
var huge = A.simulate(plan(2, 'full'), 1e6, [], 5);
check('Huge budget: zero gap months', huge.gapMonths === 0 && huge.firstGapMonth === null, JSON.stringify(huge.monthStatus));
check('Huge budget: spend equals totalCost', huge.totalSpent === 9800, huge.totalSpent);

var zero = A.simulate(plan(2, 'minimum'), 0, [], 5);
check('Budget 0, nothing owned: gap from month 1', zero.firstGapMonth === 1 && zero.monthStatus[0] === 'gap', zero.firstGapMonth);
check('Budget 0, nothing owned: all months gap', zero.gapMonths === 5, zero.gapMonths);

var b300 = A.simulate(plan(2, 'minimum'), 300, [], 5);
check('Budget 300 stage 2 minimum: one status per month', b300.monthStatus.length === 5 && b300.productStatus.length === 5);
check('Budget 300 stage 2 minimum: covered + gaps = months', b300.monthsCovered + b300.gapMonths === 5);
check('Budget 300 stage 2 minimum: first months are gaps while balance builds', b300.monthStatus[0] === 'gap' && b300.monthStatus[1] === 'gap', JSON.stringify(b300.monthStatus));
check('Budget 300 stage 2 minimum: buys minoxidil in month 3', b300.productStatus[2].minoxidil === 'bought', JSON.stringify(b300.productStatus));
check('Budget 300 stage 2 minimum: spend never exceeds cumulative budget', b300.cumulativeSpent.every(function (s, i) { return s <= 300 * (i + 1); }), JSON.stringify(b300.cumulativeSpent));
check('Budget 300 stage 2 minimum: leftover = budget - spend', b300.leftoverBalance === 300 * 5 - b300.totalSpent, b300.leftoverBalance);
check('Budget 300 stage 2 minimum: firstGapMonth consistent with status', b300.monthStatus.indexOf('gap') + 1 === b300.firstGapMonth);

var ownedSim = A.simulate(plan(2, 'minimum'), 0, ['minoxidil'], 5);
check('Owning minoxidil, budget 0: months 1-3 covered, gap from month 4', ownedSim.monthsCovered === 3 && ownedSim.firstGapMonth === 4, JSON.stringify(ownedSim.monthStatus));

// --- minimumBudgetFor ---
var p2min = plan(2, 'minimum');
var mb = A.minimumBudgetFor(p2min, 5, []);
check('minimumBudgetFor stage 2 minimum returns a number', typeof mb === 'number', mb);
check('minimumBudgetFor result has zero gaps (' + mb + ')', A.simulate(p2min, mb, [], 5).gapMonths === 0);
check('minimumBudgetFor result minus 50 has a gap', A.simulate(p2min, mb - 50, [], 5).gapMonths >= 1);
check('minimumBudgetFor is a multiple of 50', mb % 50 === 0);
var mbOwned = A.minimumBudgetFor(p2min, 5, ['minoxidil']);
check('minimumBudgetFor with minoxidil owned is lower (' + mbOwned + ')', mbOwned < mb && A.simulate(p2min, mbOwned, ['minoxidil'], 5).gapMonths === 0);
var expensive = [{ id: 'x', role: 'core', packPrice: 50000, packLastsMonths: 1, stages: [1], needsDoctor: false }];
check('minimumBudgetFor returns null when nothing up to 10,000 works', A.minimumBudgetFor(expensive, 3, []) === null);

// --- formatting ---
check('formatINR uses Indian grouping', A.formatINR(123456) === '₹1,23,456', A.formatINR(123456));
check('formatINR never shows NaN or negative', A.formatINR(NaN) === '₹0' && A.formatINR(-5) === '₹0' && A.formatINR(undefined) === '₹0');
check('sanitizeBudget clamps and handles junk', A.sanitizeBudget('abc') === 1000 && A.sanitizeBudget(-50) === 300 && A.sanitizeBudget(99999) === 5000 && A.sanitizeBudget(1234) === 1200);

// --- No NaN / negative money across every combination ---
function noBadMoney(label) {
  var budgets = [0, 300, 1000, 5000];
  var allIds = A.DATA.products.filter(function (p) { return !p.needsDoctor; }).map(function (p) { return p.id; });
  var ownedSets = [];
  for (var mask = 0; mask < (1 << allIds.length); mask++) {
    ownedSets.push(allIds.filter(function (_, i) { return mask & (1 << i); }));
  }
  var bad = [], combos = 0;
  A.DATA.stages.forEach(function (s) {
    ['full', 'minimum'].forEach(function (mode) {
      budgets.forEach(function (b) {
        ownedSets.forEach(function (owned) {
          combos++;
          var p = plan(s.num, mode);
          var t = A.totalCost(p, s.courseMonths, owned);
          var avg = A.averageMonthly(t, s.courseMonths);
          var sim = A.simulate(p, b, owned, s.courseMonths);
          var mbx = A.minimumBudgetFor(p, s.courseMonths, owned);
          var r = A.buildPlan(s.num, b, owned, mode);
          var summary = A.buildSummary(s.num, b, owned, mode);
          var nums = [t, avg, sim.totalSpent, sim.leftoverBalance, sim.monthsCovered, r.total, r.average]
            .concat(sim.spendByMonth, sim.cumulativeSpent);
          if (mbx !== null) nums.push(mbx);
          var cumOk = sim.cumulativeSpent.every(function (c, i) { return c <= b * (i + 1); });
          var textOk = !/NaN|undefined|-₹|₹-/.test(summary);
          if (!nums.every(isMoney) || !cumOk || !textOk || sim.monthStatus.length !== s.courseMonths) {
            bad.push(s.id + '/' + mode + '/' + b + '/[' + owned.join(',') + ']');
          }
        });
      });
    });
  });
  check(label + ': no NaN, negative money or overspend across ' + combos + ' stage x mode x budget x owned combinations', bad.length === 0, bad.slice(0, 5).join('; '));
}
noBadMoney('Sample prices');

// --- Real Man Matters catalogue (prices checked 1 Dec 2026) ---
useProducts(REAL);
console.log('--- Real catalogue checks ---');
check('Real data: every product has a name, size and price', A.DATA.products.every(function (p) { return p.name && (p.needsDoctor || (p.size && p.packPrice > 0)); }));
check('Real data: stage 2 full = 699x5 + 549x5 + 429x3 + 649x5 = 10,772', cost(2, 'full') === 10772, cost(2, 'full'));
check('Real data: stage 2 minimum = 699x5 = 3,495', cost(2, 'minimum') === 3495, cost(2, 'minimum'));
check('Real data: stage 1 full (no serum) = 699x3 + 549x3 + 429x2 = 4,602', cost(1, 'full') === 4602, cost(1, 'full'));
var mbReal = A.minimumBudgetFor(plan(2, 'minimum'), 5, []);
check('Real data: minimum budget for stage 2 core is 700 (' + mbReal + ')', mbReal === 700 && A.simulate(plan(2, 'minimum'), 650, [], 5).gapMonths > 0);
check('Real data: summary names the price source and date', /manmatters\.com on 1 Dec 2026/.test(A.buildSummary(2, 1000, [], 'full')));
noBadMoney('Real prices');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
