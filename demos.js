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

  /* ---------- tabs ---------- */
  var starters = {};
  var stoppers = {};
  var tabs = $$('.tab'), panels = $$('.panel');
  function select(name, focus) {
    tabs.forEach(function (t) {
      var on = t.dataset.tab === name;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach(function (p) {
      var on = p.id === 'panel-' + name;
      p.hidden = !on;
      var key = p.id.replace('panel-', '');
      if (on) { starters[key] && starters[key](); } else { stoppers[key] && stoppers[key](); }
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t.dataset.tab); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      select(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true);
    });
  });

  function wordsHtml(tokens) {
    return tokens.map(function (t) {
      if (!t.k) return esc(t.t) + ' ';
      return '<button type="button" class="w ' + (t.k === 'known' ? 'known' : 'new') + '" data-w="' + esc(t.id || t.t.toLowerCase()) + '"' + (t.k === 'known' ? ' tabindex="-1"' : '') + '>' + esc(t.t) + '</button>';
    }).join(' ');
  }

  /* ---------- 1. video to card ---------- */
  var V = {
    tokens: [
      { t: 'Oggi', k: 'known' }, { t: 'impariamo', k: 'new', id: 'impariamo' }, { t: 'come', k: 'known' },
      { t: 'funziona', k: 'new', id: 'funziona' }, { t: 'una', k: 'known' }, { t: 'lingua', k: 'new', id: 'lingua' }
    ],
    dict: {
      impariamo: { w: 'imparare', ty: 'verb', en: 'to learn', ex: 'Oggi impariamo come funziona una lingua.', tr: 'Today we learn how a language works.', at: '0:02' },
      funziona: { w: 'funzionare', ty: 'verb', en: 'to work, to function', ex: 'Oggi impariamo come funziona una lingua.', tr: 'Today we learn how a language works.', at: '0:03' },
      lingua: { w: 'lingua', ty: 'noun, feminine', en: 'language; tongue', ex: 'Oggi impariamo come funziona una lingua.', tr: 'Today we learn how a language works.', at: '0:04' }
    }, user: false
  };
  var vSubs = $('#v-subs'), vCard = $('#v-card'), vBar = $('#v-bar'), vPipe = $$('#v-pipe b');
  vSubs.innerHTML = wordsHtml(V.tokens);
  function pipe(n) { vPipe.forEach(function (b, i) { b.classList.toggle('on', i <= n); }); }
  function vShow(id) {
    var d = V.dict[id]; if (!d) return;
    $$('.w', vSubs).forEach(function (b) { b.classList.toggle('sel', b.dataset.w === id); });
    vCard.classList.remove('show');
    void vCard.offsetWidth;
    vCard.innerHTML = '<div class="fw">' + esc(d.w) + '</div><div class="ft">' + esc(d.ty) + '</div>' +
      '<div class="fields row"><small>Meaning</small>' + esc(d.en) + '</div>' +
      '<div class="fields row"><small>Where you met it</small><em>' + esc(d.ex) + '</em></div>' +
      '<div class="fields row"><small>Translation</small>' + esc(d.tr) + '</div>' +
      '<div class="fields"><span class="moment">▶ Replay the moment · ' + esc(d.at) + '</span></div>';
    requestAnimationFrame(function () { vCard.classList.add('show'); });
    pipe(3);
  }
  function vRun() {
    clear('v'); V.user = false;
    vCard.classList.remove('show'); vCard.innerHTML = '';
    $$('.w', vSubs).forEach(function (b) { b.classList.remove('sel'); });
    pipe(0);
    vBar.style.transition = 'none'; vBar.style.width = '0';
    void vBar.offsetWidth;
    vBar.style.transition = 'width 9s linear'; vBar.style.width = '100%';
    later('v', function () { pipe(1); }, 1500);
    later('v', function () { if (!V.user) { pipe(2); vShow('funziona'); } }, 3200);
    later('v', function () { if (!V.user) vRun(); }, 11500);
  }
  vSubs.addEventListener('click', function (e) {
    var b = e.target.closest('.w.new'); if (!b) return;
    V.user = true; clear('v'); vBar.style.transition = 'none'; vShow(b.dataset.w);
  });
  $('#v-replay').addEventListener('click', vRun);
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
  $('#b-replay').addEventListener('click', bRun);
  starters.book = bRun; stoppers.book = function () { clear('b'); };

  /* ---------- 3. writing by ear ---------- */
  var W = { target: 'Domani andiamo al mare con gli amici.', en: 'Tomorrow we are going to the seaside with our friends.' };
  var wInput = $('#w-input'), wRes = $('#w-res'), wScore = $('#w-score'), wWave = $('#w-wave'), wCap = $('#w-cap');
  function norm(s) { return s.toLowerCase().replace(/[.,;:!?¿¡"“”]/g, '').split(/\s+/).filter(Boolean); }
  function wListen() {
    wWave.classList.add('on');
    clear('w');
    later('w', function () { wWave.classList.remove('on'); }, 2800);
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
    clear('w'); wInput.value = ''; wRes.innerHTML = ''; wScore.textContent = ''; wCap.hidden = true; wWave.classList.remove('on');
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
  $('#w-example').addEventListener('click', wExample);
  wInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') wCheck(); });
  starters.write = function () { wReset(); }; stoppers.write = function () { wReset(); };

  /* ---------- 4. speaking candle ---------- */
  var S = { sec: 0, goal: 30, talking: false, t: null, auto: false };
  var cStage = $('#c-stage'), cMeter = $('#c-meter'), cTimer = $('#c-timer'), cLit = $('#c-lit'), cBtn = $('#c-toggle');
  cMeter.innerHTML = new Array(12).join('<i></i>');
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
  starters.speak = function () { if (!S.auto) { S.auto = true; S.sec = 0; later('c', cStart, 400); } else { cPaint(); } };
  stoppers.speak = function () { clear('c'); cStop(); };
  cPaint();

  /* start first demo only when the section is on screen */
  var started = false;
  function go() { if (started) return; started = true; select('video'); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting) { go(); ob.disconnect(); } }, { threshold: .15 }).observe($('#demo'));
  } else { go(); }
  tabs.forEach(function (t) { t.addEventListener('click', function () { started = true; }); });
})();
