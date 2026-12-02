/* Orano site: scroll-aware effects. Small, dependency-free, safe without them. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(x, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)); }
  function ease(x) { return 1 - Math.pow(1 - x, 3); }
  var vh = window.innerHeight;

  /* ---------- hero phone ---------- */
  var showcase = $('.showcase'), ring = $('#h-ring'), pct = $('#h-pct'), skill = $('#h-skill');
  var hDue = $('#h-due'), hNew = $('#h-new'), hStreak = $('#h-streak'), hResume = $('#h-resume');
  var tiles = $$('.practice-tile');
  function hero() {
    if (!showcase) return;
    var p = reduced ? 0.7 : clamp((window.pageYOffset || 0) / (vh * 0.85));
    showcase.style.setProperty('--p', p.toFixed(3));
    var v = Math.round(20 + 75 * p);
    ring.style.setProperty('--pct', v); pct.textContent = v + '%';
    var lit = Math.min(4, Math.floor(p * 4.2));
    var c = [0, 1, 2, 3].map(function (i) { return i < lit ? '#9bdcae' : '#2a4636'; });
    skill.style.background = 'conic-gradient(' + c[0] + ' 0 25%,' + c[1] + ' 25% 50%,' + c[2] + ' 50% 75%,' + c[3] + ' 75% 100%)';
    hDue.textContent = Math.round(48 * (1 - p));
    hNew.textContent = Math.round(35 * p);
    hStreak.textContent = Math.round(3 + 11 * p);
    hResume.style.width = Math.round(15 + 70 * p) + '%';
    tiles.forEach(function (el, i) { el.classList.toggle('lit', p > 0.12 + i * 0.2); });
  }

  /* ---------- slot reels ---------- */
  var slots = $$('.slot').map(function (el) {
    var value = el.dataset.value, suffix = el.dataset.suffix || '', reels = [];
    el.setAttribute('aria-label', value + suffix);
    el.innerHTML = '';
    value.split('').forEach(function (d) {
      var r = document.createElement('span'); r.className = 'reel'; r.setAttribute('aria-hidden', 'true');
      var s = document.createElement('span'); s.className = 'strip';
      var html = ''; for (var k = 0; k < 30; k++) html += '<i>' + (k % 10) + '</i>';
      s.innerHTML = html; r.appendChild(s); el.appendChild(r);
      reels.push({ strip: s, target: +d });
    });
    if (suffix) { var x = document.createElement('span'); x.textContent = suffix; x.setAttribute('aria-hidden', 'true'); el.appendChild(x); }
    return { el: el, reels: reels };
  });
  var statsRow = $('.stats');
  function slotRows() {
    if (!statsRow || !slots.length) return;
    var top = statsRow.getBoundingClientRect().top;
    var p = reduced ? 1 : clamp((vh * 0.95 - top) / (vh * 0.5));
    var k = 0;
    slots.forEach(function (s) {
      s.reels.forEach(function (r) {
        var pi = clamp(p * 1.45 - k * 0.1);
        var idx = r.target + 20 * (1 - ease(pi));
        r.strip.style.transform = 'translateY(' + (-idx * 1.15).toFixed(3) + 'em)';
        k++;
      });
    });
  }

  /* ---------- reveal on scroll ---------- */
  var rv = $$('.section-head, .band, .oran, .more, .about, .yt, .cnav').concat($$('#oran .oran-photo'));
  rv.forEach(function (e) { e.classList.add('rv'); });
  function reveals() {
    rv.forEach(function (e) { if (!e.classList.contains('in') && e.getBoundingClientRect().top < vh * 0.9) e.classList.add('in'); });
  }

  /* ---------- engineering: rules light up as you reach them ---------- */
  var lists = $$('.band .list'), chips = $$('.band .chip');
  chips.forEach(function (c, i) { c.style.transitionDelay = (i * 45) + 'ms'; });
  function engineering() {
    lists.forEach(function (ul) {
      var best = null, bestD = 1e9;
      $$('li', ul).forEach(function (li) {
        var r = li.getBoundingClientRect();
        li.classList.toggle('in', r.top < vh * 0.88 && r.bottom > 0);
        var mid = (r.top + r.bottom) / 2, d = Math.abs(mid - vh * 0.5);
        if (r.bottom > 0 && r.top < vh && d < bestD) { bestD = d; best = li; }
      });
      $$('li', ul).forEach(function (li) { li.classList.toggle('hot', li === best); });
    });
    chips.forEach(function (c) { c.classList.toggle('in', c.getBoundingClientRect().top < vh * 0.92); });
  }

  /* ---------- roadmap: line fills, cards arrive in order ---------- */
  var rline = $('#rline'), fill = rline && $('.fill', rline), nodes = rline ? $$('.n', rline) : [], road = $('#road');
  var cards = road ? $$('.card', road) : [];
  function roadmap() {
    if (!road) return;
    var r = road.getBoundingClientRect();
    var p = reduced ? 1 : clamp((vh * 0.85 - r.top) / (vh * 0.45));
    var lineShown = rline && rline.offsetParent !== null;
    if (lineShown) {
      fill.style.width = (p * 66.66) + '%';
      var th = [0.02, 0.5, 0.98];
      nodes.forEach(function (n, i) { n.classList.toggle('on', p >= th[i]); });
      cards.forEach(function (c, i) { c.classList.toggle('in', p >= th[i]); });
    } else {
      cards.forEach(function (c) { c.classList.toggle('in', c.getBoundingClientRect().top < vh * 0.88); });
    }
  }

  /* ---------- features carousel ---------- */
  (function () {
    var car = $('#fcar'); if (!car) return;
    var track = $('.ctrack', car), items = $$('.card', track);
    var prev = $('#cprev'), next = $('#cnext'), dotsEl = $('#cdots'), count = $('#ccount');
    function step() { return items.length > 1 ? items[1].getBoundingClientRect().left - items[0].getBoundingClientRect().left : track.clientWidth; }
    function per() { return Math.max(1, Math.round(track.clientWidth / step())); }
    function pages() { return Math.ceil(items.length / per()); }
    function goPage(pg) { track.scrollTo({ left: pg * per() * step(), behavior: reduced ? 'auto' : 'smooth' }); }
    function dots() {
      dotsEl.innerHTML = '';
      for (var i = 0; i < pages(); i++) {
        (function (i) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'cdot'; b.setAttribute('aria-label', 'Go to page ' + (i + 1));
          b.addEventListener('click', function () { goPage(i); }); dotsEl.appendChild(b);
        })(i);
      }
    }
    var tick = false;
    function sync() {
      tick = false;
      var s = step(), pr = per(), idx = Math.round(track.scrollLeft / s);
      var page = Math.min(pages() - 1, Math.round(idx / pr));
      $$('.cdot', dotsEl).forEach(function (d, i) { d.classList.toggle('on', i === page); });
      count.textContent = (idx + 1) + '–' + Math.min(items.length, idx + pr) + ' of ' + items.length;
      var tr = track.getBoundingClientRect();
      items.forEach(function (c) { var r = c.getBoundingClientRect(); c.classList.toggle('edge', r.left < tr.left - 6 || r.right > tr.right + 6); });
      var max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft <= 2; next.disabled = track.scrollLeft >= max - 2;
    }
    function queue() { if (!tick) { tick = true; requestAnimationFrame(sync); } }
    prev.addEventListener('click', function () { track.scrollBy({ left: -step() * per(), behavior: reduced ? 'auto' : 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step() * per(), behavior: reduced ? 'auto' : 'smooth' }); });
    track.addEventListener('scroll', queue, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
    });
    window.addEventListener('resize', function () { dots(); queue(); });
    dots(); sync();
  })();

  /* ---------- one throttled scroll loop ---------- */
  var ticking = false;
  function update() { ticking = false; hero(); slotRows(); reveals(); engineering(); roadmap(); }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { vh = window.innerHeight; onScroll(); });
  update();
})();
