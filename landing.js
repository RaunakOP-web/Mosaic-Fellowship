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
  var seed = 11;
  function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function el(name, attrs) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // A close-up of the scalp: follicles across the whole patch. Each month more
  // follicles sprout combed strands, and every strand grows longer and thicker.
  function buildStrands() {
    if (!svg) return;
    var W = 560, H = 320;
    var defs = el('defs', {});
    var clip = el('clipPath', { id: 'scalpClip' });
    clip.appendChild(el('rect', { x: 0, y: 0, width: W, height: H, rx: 12 }));
    defs.appendChild(clip);
    svg.appendChild(defs);
    var g = el('g', { 'clip-path': 'url(#scalpClip)' });
    svg.appendChild(g);
    g.appendChild(el('rect', { class: 'skin', x: 0, y: 0, width: W, height: H }));

    var cols = 17, rows = 10, list = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = (c + 0.5 + (rand() - 0.5) * 0.8) * (W / cols) - 40;
        var y = (r + 0.5 + (rand() - 0.5) * 0.8) * (H / rows) + 30;
        list.push({ x: x, y: y });
      }
    }
    // Follicle dots are always visible, so early months look sparse rather than empty.
    var dots = el('g', { class: 'follicles' });
    list.forEach(function (f) {
      dots.appendChild(el('ellipse', { cx: f.x.toFixed(1), cy: f.y.toFixed(1), rx: 1.6, ry: 1.1 }));
    });
    g.appendChild(dots);

    // Draw from the top of the patch down so lower strands overlap the ones above.
    list.sort(function (a, b) { return a.y - b.y; });
    list.forEach(function (f) {
      var count = rand() < 0.35 ? 2 : 1;
      for (var k = 0; k < count; k++) {
        var len = 58 + rand() * 62;
        var ang = (-58 + (rand() - 0.5) * 22) * Math.PI / 180; // combed up and to the right
        var bend = 0.18 + rand() * 0.2;
        var x0 = f.x + (k ? 1.5 : 0), y0 = f.y;
        var ex = x0 + Math.cos(ang) * len, ey = y0 + Math.sin(ang) * len;
        // Control point pulls the strand into a gentle arc that falls back down at the tip.
        var cx = x0 + Math.cos(ang) * len * 0.55 - Math.sin(ang) * len * bend;
        var cy = y0 + Math.sin(ang) * len * 0.55 + Math.cos(ang) * len * bend * 0.3;
        var origin = x0.toFixed(1) + 'px ' + y0.toFixed(1) + 'px';
        var sway = el('g', { class: 'sway' });
        sway.style.transformOrigin = origin;
        sway.style.animationDelay = (-rand() * 6).toFixed(2) + 's';
        sway.style.animationDuration = (4.5 + rand() * 3).toFixed(2) + 's';
        var p = el('path', {
          class: 'strand',
          d: 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1)
        });
        p.style.transformOrigin = origin;
        p.style.transitionDelay = Math.round(rand() * 260) + 'ms';
        p.style.opacity = '0';
        p.style.transform = 'scale(0.2)';
        // Roughly a third of follicles still have hair in month 1; regrowth peaks around months 4 and 5.
        var q = rand();
        var appear = q < 0.32 ? 1 : q < 0.44 ? 2 : q < 0.58 ? 3 : q < 0.78 ? 4 : q < 0.92 ? 5 : 6;
        var tone = 0.5 + rand() * 0.42;
        if (rand() < 0.35) p.setAttribute('class', 'strand warm');
        sway.appendChild(p);
        g.appendChild(sway);
        strands.push({ el: p, appear: appear, tone: tone });
      }
    });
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
      // Existing hair thickens from 55% to full; new hair starts small and grows each month.
      var grow = s.appear === 1 ? 0.55 + 0.45 * (m - 1) / (COURSE - 1) : Math.min(1, 0.34 + 0.22 * (m - s.appear));
      s.el.style.opacity = visible ? s.tone.toFixed(2) : '0';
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
  var replay = document.getElementById('strandReplay');
  function stop() { if (playing) { clearInterval(playing); playing = null; } }
  function play() {
    stop();
    var m = 1;
    showMonth(1);
    if (replay) replay.hidden = true;
    playing = setInterval(function () {
      m++;
      showMonth(m);
      if (m >= COURSE) { stop(); if (replay) replay.hidden = false; }
    }, 1100);
  }
  all('.months button').forEach(function (b) {
    b.addEventListener('click', function () {
      stop();
      if (replay) replay.hidden = false;
      showMonth(Number(b.getAttribute('data-m')));
    });
  });
  if (replay) replay.addEventListener('click', play);

  var fig = document.querySelector('.strands');
  // One authored moment: play the course once when the visual first comes into view.
  if (reduce || !('IntersectionObserver' in window)) {
    showMonth(COURSE);
    if (replay) replay.hidden = false;
  } else {
    showMonth(1);
    var seen = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      seen.disconnect();
      setTimeout(play, 300);
    }, { threshold: 0.4 });
    seen.observe(fig);
    // The idle sway is a loop, so it only runs while the visual is on screen.
    var onScreen = new IntersectionObserver(function (entries) {
      fig.classList.toggle('live', entries[0].isIntersecting);
    }, { threshold: 0 });
    onScreen.observe(fig);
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
