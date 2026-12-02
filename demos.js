/* Orano site demos: small, self-contained, no network, no real video. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timers = {};
  function later(group, fn, ms) { (timers[group] = timers[group] || []).push(setTimeout(fn, ms)); }
  function clear(group) { (timers[group] || []).forEach(clearTimeout); timers[group] = []; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- tabs: rotate by themselves until the visitor takes over ---------- */
  var order = ['video', 'book', 'write', 'speak'];
  var label = { video: 'Watch → cards', book: 'Read → card', write: 'Write by ear', speak: 'Speak: the candle' };
  var dwell = { video: 21000, book: 11000, write: 12000, speak: 12000 };
  var starters = {}, stoppers = {};
  var tabs = $$('.tab'), panels = $$('.panel');
  var seen = {}, userControl = false, current = null;
  var seenEl = $('#seen-count');

  function paintSeen() {
    var n = Object.keys(seen).length;
    if (seenEl) seenEl.textContent = n >= 4 ? 'You have seen all four. Take any of them for a spin.' : n + ' of 4 seen · ' + (userControl ? 'choose any tab' : 'they rotate on their own, or pick one');
    tabs.forEach(function (t) { t.classList.toggle('seen', !!seen[t.dataset.tab]); });
  }
  function select(name, focus) {
    clear('rot');
    started = true;
    current = name; seen[name] = true;
    tabs.forEach(function (t) {
      var on = t.dataset.tab === name;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      t.classList.toggle('rotating', on && !userControl && !reduced);
      t.style.setProperty('--dwell', dwell[name] + 'ms');
      if (on && focus) t.focus();
    });
    panels.forEach(function (p) {
      var on = p.id === 'panel-' + name;
      p.hidden = !on;
      var key = p.id.replace('panel-', '');
      if (on) { starters[key] && starters[key](); } else { stoppers[key] && stoppers[key](); }
    });
    paintSeen();
    if (!userControl && !reduced) {
      later('rot', function () { if (!userControl) select(order[(order.indexOf(name) + 1) % 4]); }, dwell[name]);
    }
  }
  function takeOver() { if (userControl) return; userControl = true; clear('rot'); tabs.forEach(function (t) { t.classList.remove('rotating'); }); paintSeen(); }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { userControl = true; select(t.dataset.tab); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); userControl = true;
      select(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true);
    });
  });
  /* any touch of the stage means the visitor is exploring: stop rotating */
  $('.stage').addEventListener('pointerdown', takeOver);
  $('.stage').addEventListener('keydown', takeOver);
  $$('.next-btn').forEach(function (b) {
    b.addEventListener('click', function () { userControl = true; select(b.dataset.next); $('#demo').scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }); });
  });

  function wordsHtml(tokens) {
    return tokens.map(function (t) {
      if (!t.k) return esc(t.t) + ' ';
      return '<button type="button" class="w ' + (t.k === 'known' ? 'known' : 'new') + '" data-w="' + esc(t.id || t.t.toLowerCase()) + '" tabindex="-1">' + esc(t.t) + '</button>';
    }).join(' ');
  }

  /* ---------- 1. watch hands-free: candidate pool, then cards ---------- */
  var VS = [
    { it: [['Oggi', 0], ['impariamo', 'imparare'], ['come', 0], ['funziona', 'funzionare'], ['una', 0], ['lingua', 'lingua']], en: 'Today we learn how a language works.' },
    { it: [['Ascolta', 'ascoltare'], ['le', 0], ['parole', 'parola'], ['e', 0], ['segui', 'seguire'], ['il', 0], ['ritmo', 'ritmo']], en: 'Listen to the words and follow the rhythm.' },
    { it: [['Il', 0], ['mare', 0], ['è', 0], ['calmo', 'calmo'], ['e', 0], ['il', 0], ['cielo', 'cielo'], ['è', 0], ['chiaro', 'chiaro']], en: 'The sea is calm and the sky is clear.' },
    { it: [['Domani', 0], ['torniamo', 'tornare'], ['a', 0], ['casa', 0], ['con', 0], ['gli', 0], ['amici', 'amico']], en: 'Tomorrow we are going home with our friends.' }
  ];
  var VCARDS = [
    { w: 'tornare', en: 'to return, to come back', s: 'Domani torniamo a casa con gli amici.', at: '0:11' },
    { w: 'cielo', en: 'sky', s: 'Il mare è calmo e il cielo è chiaro.', at: '0:08' },
    { w: 'ritmo', en: 'rhythm', s: 'Ascolta le parole e segui il ritmo.', at: '0:05' }
  ];
  var vSubs = $('#v-subs'), vEn = $('#v-en'), vBar = $('#v-bar'), vPool = $('#v-pool'), vCount = $('#v-count'), vCards = $('#v-cards'), vPipe = $$('#v-pipe b'), vNote = $('#v-note');
  var VTOTAL = 12;
  function pipe(n) { vPipe.forEach(function (b, i) { b.classList.toggle('on', i <= n); }); }
  function vCaption(i) {
    var s = VS[i];
    vSubs.innerHTML = s.it.map(function (p) { return '<span class="w ' + (p[1] ? 'new' : 'known') + '">' + esc(p[0]) + '</span>'; }).join(' ');
    vEn.textContent = s.en;
  }
  function vAddChips(i) {
    VS[i].it.filter(function (p) { return p[1]; }).forEach(function (p, k) {
      later('v', function () {
        var c = document.createElement('span'); c.className = 'chip-w'; c.textContent = p[1]; vPool.appendChild(c);
        vCount.textContent = vPool.children.length + ' / ' + VTOTAL;
      }, 500 + k * 420);
    });
  }
  function vRun() {
    clear('v');
    vPool.innerHTML = ''; vCards.innerHTML = ''; vCount.textContent = '0 / ' + VTOTAL; vNote.textContent = 'Nothing to tap: the pool fills while you watch.';
    vSubs.innerHTML = ''; vEn.textContent = ''; pipe(0);
    vBar.style.transition = 'none'; vBar.style.width = '0'; void vBar.offsetWidth;
    vBar.style.transition = 'width 12.5s linear'; vBar.style.width = '100%';
    var step = 3100;
    VS.forEach(function (_, i) {
      later('v', function () { vCaption(i); pipe(i === 0 ? 0 : 1); vAddChips(i); }, 600 + i * step);
    });
    later('v', function () { pipe(2); vNote.textContent = 'Pool is big enough: a batch is sent to make cards.'; $$('.chip-w', vPool).forEach(function (c) { c.classList.add('sent'); }); }, 600 + 4 * step);
    later('v', function () {
      pipe(3); vNote.textContent = 'Cards ready. Each one can replay the moment it was heard.';
      vCards.innerHTML = VCARDS.map(function (c) {
        return '<div class="mini"><b>' + esc(c.w) + '</b> <span>' + esc(c.en) + '</span><em>' + esc(c.s) + '</em><i>▶ replay · ' + esc(c.at) + '</i></div>';
      }).join('');
      $$('.mini', vCards).forEach(function (m, k) { setTimeout(function () { m.classList.add('show'); }, 120 + k * 260); });
    }, 600 + 4 * step + 1500);
    later('v', function () { vRun(); }, 600 + 4 * step + 9000);
  }
  $('#v-replay').addEventListener('click', function () { takeOver(); vRun(); });
  starters.video = vRun; stoppers.video = function () { clear('v'); };

  /* ---------- 2. book to card ---------- */
  var B = {
    dict: {
      pescatore: { w: 'pescatore', ty: 'noun, masculine', en: 'fisherman', s: 'Il vecchio pescatore guardava il mare…' },
      guardava: { w: 'guardare', ty: 'verb', en: 'to look at, to watch', s: 'Il vecchio pescatore guardava il mare…' },
      aspettando: { w: 'aspettare', ty: 'verb', en: 'to wait (for)', s: '…ogni mattina, aspettando il vento.' },
      vento: { w: 'vento', ty: 'noun, masculine', en: 'wind', s: '…ogni mattina, aspettando il vento.' },
      arrivava: { w: 'arrivare', ty: 'verb', en: 'to arrive', s: 'Il vento non arrivava mai prima di mezzogiorno.' },
      mezzogiorno: { w: 'mezzogiorno', ty: 'noun, masculine', en: 'noon, midday', s: 'Il vento non arrivava mai prima di mezzogiorno.' }
    }, kept: 0, user: false
  };
  var bText = $('#b-text'), bSheet = $('#b-sheet'), bGoal = $('#b-goal'), bGoalLbl = $('#b-goal-lbl');
  var bTok1 = [{ t: 'Il', k: 'known' }, { t: 'vecchio', k: 'known' }, { t: 'pescatore', k: 'new', id: 'pescatore' }, { t: 'guardava', k: 'new', id: 'guardava' }, { t: 'il', k: 'known' }, { t: 'mare', k: 'known' }, { t: 'ogni', k: 'known' }, { t: 'mattina,', k: 'known' }, { t: 'aspettando', k: 'new', id: 'aspettando' }, { t: 'il', k: 'known' }, { t: 'vento.', k: 'new', id: 'vento' }];
  var bTok2 = [{ t: 'Il', k: 'known' }, { t: 'vento', k: 'known' }, { t: 'non', k: 'known' }, { t: 'arrivava', k: 'new', id: 'arrivava' }, { t: 'mai', k: 'known' }, { t: 'prima', k: 'known' }, { t: 'di', k: 'known' }, { t: 'mezzogiorno.', k: 'new', id: 'mezzogiorno' }];
  bText.innerHTML = '<p>' + wordsHtml(bTok1) + '</p><p>' + wordsHtml(bTok2) + '</p>';
  $$('.w.new', bText).forEach(function (b) { b.tabIndex = 0; });
  function bShow(id) {
    var d = B.dict[id]; if (!d) return;
    $$('.w', bText).forEach(function (b) { b.classList.toggle('sel', b.dataset.w === id); });
    bSheet.classList.remove('show'); void bSheet.offsetWidth;
    bSheet.innerHTML = '<b>' + esc(d.w) + '</b> <span>· ' + esc(d.ty) + '</span><div>' + esc(d.en) + '</div><div class="s">“' + esc(d.s) + '”</div><div class="hint" style="margin-top:8px">Card saved with its sentence and book position</div>';
    bSheet.classList.add('show');
    B.kept += 1;
    bGoal.style.width = Math.min(100, 20 + B.kept * 14) + '%';
    bGoalLbl.textContent = 'Reading goal today: ' + Math.min(5, 1 + B.kept) + ' of 5 pages';
  }
  function bRun() {
    clear('b'); B.user = false; B.kept = 0;
    bSheet.classList.remove('show'); bSheet.innerHTML = '<div class="hint" style="margin:0">Tap a dotted word to keep it.</div>'; bSheet.classList.add('show');
    $$('.w', bText).forEach(function (b) { b.classList.remove('sel'); });
    bGoal.style.width = '20%'; bGoalLbl.textContent = 'Reading goal today: 1 of 5 pages';
    later('b', function () { if (!B.user) bShow('aspettando'); }, 1500);
    later('b', function () { if (!B.user) bShow('mezzogiorno'); }, 5200);
    later('b', function () { if (!B.user) bRun(); }, 9500);
  }
  bText.addEventListener('click', function (e) {
    var b = e.target.closest('.w.new'); if (!b) return;
    B.user = true; clear('b'); bShow(b.dataset.w);
  });
  $('#b-replay').addEventListener('click', function () { takeOver(); bRun(); });
  starters.book = bRun; stoppers.book = function () { clear('b'); };

  /* ---------- 3. writing by ear ---------- */
  var W = { target: 'Domani andiamo al mare con gli amici.', en: 'Tomorrow we are going to the seaside with our friends.' };
  var wInput = $('#w-input'), wRes = $('#w-res'), wScore = $('#w-score'), wWave = $('#w-wave'), wCap = $('#w-cap');
  function norm(s) { return s.toLowerCase().replace(/[.,;:!?¿¡"“”]/g, '').split(/\s+/).filter(Boolean); }
  function wListen() {
    wWave.classList.add('on');
    clear('wl');
    later('wl', function () { wWave.classList.remove('on'); }, 2800);
    try {
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(W.target); u.lang = 'it-IT'; u.rate = .85;
        u.onend = function () { wWave.classList.remove('on'); };
        speechSynthesis.speak(u);
      }
    } catch (e) { /* the animation alone is fine */ }
  }
  function wCheck() {
    var got = norm(wInput.value), want = norm(W.target), out = [], ok = 0;
    if (!got.length) { wScore.textContent = 'Type what you heard first.'; wRes.innerHTML = ''; return; }
    for (var i = 0; i < Math.max(got.length, want.length); i++) {
      var g = got[i], w = want[i];
      if (g && w && g === w) { ok++; out.push('<span class="res ok">' + esc(w) + '</span>'); }
      else if (g && w) { out.push('<span class="res bad">' + esc(g) + '</span><span class="res fix">' + esc(w) + '</span>'); }
      else if (w) { out.push('<span class="res fix">+ ' + esc(w) + '</span>'); }
      else { out.push('<span class="res bad">' + esc(g) + '</span>'); }
    }
    wRes.innerHTML = out.join('');
    wScore.textContent = ok + ' of ' + want.length + ' words right. ' + (ok === want.length ? 'Perfect.' : 'Fix the marked words and try again.');
    wCap.innerHTML = 'Captions revealed: <em>' + esc(W.target) + '</em> · ' + esc(W.en);
    wCap.hidden = false;
  }
  function wReset() {
    clear('w'); clear('wl'); wInput.value = ''; wRes.innerHTML = ''; wScore.textContent = ''; wCap.hidden = true; wWave.classList.remove('on');
    try { speechSynthesis && speechSynthesis.cancel(); } catch (e) { }
  }
  function wExample() {
    wReset(); wListen();
    var s = 'Domani andiamo al mare con i amici', i = 0;
    (function type() {
      wInput.value = s.slice(0, ++i);
      if (i < s.length) later('w', type, reduced ? 1 : 45); else later('w', wCheck, 500);
    })();
  }
  $('#w-listen').addEventListener('click', wListen);
  $('#w-check').addEventListener('click', wCheck);
  $('#w-example').addEventListener('click', function () { takeOver(); wExample(); });
  wInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') wCheck(); });
  /* when the tabs rotate by themselves, the example plays itself */
  starters.write = function () { wReset(); if (!userControl) later('w', wExample, 700); };
  stoppers.write = function () { wReset(); };

  /* ---------- 4. speaking candle ---------- */
  var S = { sec: 0, goal: 30, talking: false, t: null, auto: false };
  var cStage = $('#c-stage'), cMeter = $('#c-meter'), cTimer = $('#c-timer'), cLit = $('#c-lit'), cBtn = $('#c-toggle');
  cMeter.innerHTML = new Array(13).join('<i></i>');
  $$('i', cMeter).forEach(function (el, i) { el.style.animationDelay = (i * 0.07) + 's'; });
  function fmt(n) { return Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2); }
  function cPaint() {
    var p = Math.min(1, S.sec / S.goal);
    cStage.style.setProperty('--g', (0.3 + 0.7 * p).toFixed(2));
    cStage.style.setProperty('--s', (0.62 + 0.6 * p).toFixed(2));
    cStage.classList.toggle('talking', S.talking);
    cMeter.classList.toggle('on', S.talking && !reduced);
    cTimer.innerHTML = fmt(S.sec) + '<small>of ' + fmt(S.goal) + ' demo goal</small>';
    cBtn.textContent = S.talking ? 'Pause' : (S.sec >= S.goal ? 'Start again' : (S.sec ? 'Keep speaking' : 'Start speaking'));
    cLit.textContent = S.sec >= S.goal ? 'The candle is fully lit. Speaking goal done for today.' : '';
  }
  function cStop() { S.talking = false; clearInterval(S.t); cPaint(); }
  function cStart() {
    if (S.sec >= S.goal) S.sec = 0;
    S.talking = true; clearInterval(S.t);
    S.t = setInterval(function () { S.sec += 1; if (S.sec >= S.goal) cStop(); else cPaint(); }, 330);
    cPaint();
  }
  cBtn.addEventListener('click', function () { S.auto = true; S.talking ? cStop() : cStart(); });
  $('#c-reset').addEventListener('click', function () { cStop(); S.sec = 0; cPaint(); });
  starters.speak = function () { cStop(); S.sec = 0; later('c', cStart, 400); };
  stoppers.speak = function () { clear('c'); cStop(); };
  cPaint();

  /* ---------- the learning loop: highlights each step in turn, forever ---------- */
  (function () {
    var nodes = $$('.lnode'), items = $$('.litem'), box = $('#loop'), i = 0, t = null, paused = false;
    if (!nodes.length) return;
    function show(n) { i = n; nodes.forEach(function (e, k) { e.classList.toggle('on', k === n); }); items.forEach(function (e, k) { e.classList.toggle('on', k === n); }); }
    function tick() { if (!paused) show((i + 1) % nodes.length); }
    function start() { if (reduced || t) return; t = setInterval(tick, 3000); }
    show(0);
    nodes.concat(items).forEach(function (e) {
      e.addEventListener('click', function () { show(+e.dataset.i); });
      e.addEventListener('pointerenter', function () { paused = true; });
      e.addEventListener('pointerleave', function () { paused = false; });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { en[0].isIntersecting ? start() : (clearInterval(t), t = null); }, { threshold: .25 }).observe(box);
    } else { start(); }
  })();

  /* start the first demo only when the section is on screen */
  var started = false;
  function go() { if (started) return; started = true; select('video'); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting) { go(); ob.disconnect(); } }, { threshold: .15 }).observe($('#demo'));
  } else { go(); }
  paintSeen();
})();
