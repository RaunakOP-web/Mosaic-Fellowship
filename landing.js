/*
 * Landing page behaviour for Routine Planner (plain JS, no modules).
 * Reads every price and course length from DATA in app.js so the page
 * stays in sync with the planner.
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  document.documentElement.classList.add('js');

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(sel) { return document.querySelector(sel); }
  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function setAll(sel, text) { all(sel).forEach(function (el) { el.textContent = text; }); }

  /* ---------- Numbers from the planner's data ---------- */
  var COURSE = 6; // months shown in the hero strand visual
  var corePrice = 699;
  if (typeof DATA !== 'undefined' && typeof buildPlan === 'function') {
    var s2 = getStage(2);
    var full = totalCost(planProducts(2, 'full'), s2.courseMonths, []);
    var core = totalCost(planProducts(2, 'minimum'), s2.courseMonths, []);
    var minox = DATA.products.filter(function (p) { return p.id === 'minoxidil'; })[0];
    if (minox) corePrice = minox.packPrice / Math.max(1, minox.packLastsMonths);
    setAll('[data-full-total]', formatINR(full));
    setAll('[data-core-total]', formatINR(core));
    setAll('[data-full-avg]', formatINR(averageMonthly(full, s2.courseMonths)));
    setAll('[data-saving]', formatINR(full - core));
    setAll('[data-m2]', String(s2.courseMonths));
    setAll('[data-price-date]', DATA.priceCheckedOn);
    setAll('[data-bmin]', formatINR(DATA.budget.min));
    setAll('[data-bmax]', formatINR(DATA.budget.max));
    var bar = $('[data-core-bar]');
    if (bar && full > 0) bar.style.width = Math.round(core / full * 100) + '%';
  }

  /* ---------- Hair strands: density grows month by month ---------- */
  var svg = document.getElementById('strandSvg');
  var NS = 'http://www.w3.org/2000/svg';
  var strands = [];
  var seed = 7;
  function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  function buildStrands() {
    if (!svg) return;
    var cx = 280, cy = 330, rx = 250, ry = 220;
    var scalp = document.createElementNS(NS, 'ellipse');
    scalp.setAttribute('class', 'scalp');
    scalp.setAttribute('cx', cx); scalp.setAttribute('cy', cy);
    scalp.setAttribute('rx', rx); scalp.setAttribute('ry', ry);
    svg.appendChild(scalp);

    var count = 120;
    for (var i = 0; i < count; i++) {
      // Roots spread along the top of the scalp, a little denser at the sides.
      var a = Math.PI * (1.08 + 0.84 * ((i + rand() * 0.9) / count));
      var x = cx + rx * Math.cos(a) * 0.97, y = cy + ry * Math.sin(a) * 0.97;
      var nx = Math.cos(a) / rx, ny = Math.sin(a) / ry, nl = Math.sqrt(nx * nx + ny * ny);
      nx /= nl; ny /= nl;
      var len = 46 + rand() * 46;
      var sweep = 0.55 + rand() * 0.35; // strands lean towards the right, like combed hair
      var ex = x + nx * len + sweep * len * 0.55, ey = y + ny * len * 0.85;
      var qx = x + nx * len * 0.55, qy = y + ny * len * 0.55;
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('class', 'strand');
      p.setAttribute('d', 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'Q' + qx.toFixed(1) + ' ' + qy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1));
      p.style.transformOrigin = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
      p.style.opacity = '0';
      // About a third of strands are there from month 1 (thinning hair); the rest arrive over the course.
      var r = rand();
      var appear = r < 0.36 ? 1 : 2 + Math.floor((r - 0.36) / 0.64 * 5);
      strands.push({ el: p, appear: appear, tone: 0.55 + rand() * 0.4 });
      svg.appendChild(p);
    }
  }

  var notes = {
    1: 'Month 1: thinning hair, treatment just started',
    2: 'Month 2: little visible change yet',
    3: 'Month 3: still early, keep going',
    4: 'Month 4: results usually start to appear',
    5: 'Month 5: results usually start to appear',
    6: 'Month 6: a full course of the core treatment'
  };

  function showMonth(m) {
    strands.forEach(function (s) {
      var visible = m >= s.appear;
      var grow = s.appear === 1 ? 0.55 + 0.45 * (m - 1) / (COURSE - 1) : Math.min(1, 0.3 + 0.26 * (m - s.appear));
      s.el.style.opacity = visible ? String(s.tone) : '0';
      s.el.style.transform = 'scale(' + (visible ? grow : 0.2).toFixed(3) + ')';
    });
    all('.months button').forEach(function (b) {
      b.setAttribute('aria-pressed', Number(b.getAttribute('data-m')) === m ? 'true' : 'false');
    });
    var note = document.getElementById('strandNote');
    var spent = document.getElementById('strandSpent');
    if (note) note.textContent = notes[m];
    if (spent && typeof formatINR === 'function') spent.textContent = formatINR(corePrice * m);
  }

  buildStrands();
  var playing = null;
  all('.months button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (playing) { clearInterval(playing); playing = null; }
      showMonth(Number(b.getAttribute('data-m')));
    });
  });

  // One authored moment: play the course once when the visual first comes into view.
  if (reduce || !('IntersectionObserver' in window)) {
    showMonth(COURSE);
  } else {
    showMonth(1);
    var fig = document.querySelector('.strands');
    var seen = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      seen.disconnect();
      var m = 1;
      playing = setInterval(function () {
        m++;
        showMonth(m);
        if (m >= COURSE) { clearInterval(playing); playing = null; }
      }, 900);
    }, { threshold: 0.4 });
    seen.observe(fig);
  }

  /* ---------- Scroll reveals (once each) ---------- */
  var reveals = all('.reveal');
  if ('IntersectionObserver' in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Tagline: words light up one at a time ---------- */
  var tag = document.getElementById('tagline');
  if (tag) {
    var html = tag.innerHTML.split(/(<br>)/).map(function (part) {
      if (part === '<br>') return part;
      return part.split(' ').map(function (w) { return w ? '<span class="w">' + w + '</span>' : ''; }).join(' ');
    }).join('');
    tag.innerHTML = html;
    var words = Array.prototype.slice.call(tag.querySelectorAll('.w'));
    if (reduce) {
      words.forEach(function (w) { w.classList.add('on'); });
    } else {
      // A word is due once it is above a trigger line 55% down the screen. Due words
      // light one at a time in reading order, 70ms apart, so even a fast scroll that
      // jumps past several words still plays them in sequence.
      var lit = 0, due = 0, ticking = false, stepper = null;
      function countDue() {
        var line = window.innerHeight * 0.55, n = 0;
        for (var k = 0; k < words.length; k++) {
          if (words[k].getBoundingClientRect().top < line) n = k + 1; else break;
        }
        return n;
      }
      function step() {
        if (lit < due) { words[lit].classList.add('on'); lit++; }
        if (lit >= due) { clearInterval(stepper); stepper = null; }
      }
      function check() {
        ticking = false;
        due = Math.max(due, countDue());
        if (lit < due && !stepper) { step(); stepper = setInterval(step, 70); }
        if (lit >= words.length) window.removeEventListener('scroll', onScroll);
      }
      function onScroll() {
        if (!ticking) { ticking = true; window.requestAnimationFrame(check); }
      }
      window.addEventListener('scroll', onScroll, { passive: true });
      check();
    }
  }

  /* ---------- Mobile menu ---------- */
  var btn = $('.menu-btn'), panel = document.getElementById('menuPanel');
  function setMenu(open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    panel.hidden = !open;
    panel.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (btn && panel) {
    btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    panel.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { setMenu(false); btn.focus(); } });
  }
})();
