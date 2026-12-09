/* Podcast captions mock: made-up sentences, no audio, no network. */
(function () {
  var root = document.getElementById('pmock');
  if (!root) return;
  // k = known, l = learning, n = new
  var S = [
    [['Oggi', 'k'], ['parliamo', 'k'], ['di', 'k'], ['un', 'k'], ['piccolo', 'k'], ['paese', 'l'], ['sul', 'k'], ['mare.', 'k']],
    [['Ogni', 'k'], ['mattina', 'k'], ['i', 'k'], ['pescatori', 'n'], ['tornano', 'l'], ['al', 'k'], ['porto.', 'l']],
    [['Il', 'k'], ['mercato', 'k'], ['apre', 'l'], ['presto,', 'k'], ['prima', 'k'], ['dell’alba.', 'n']],
    [['Chi', 'k'], ['ascolta', 'l'], ['con', 'k'], ['pazienza', 'n'], ['impara', 'l'], ['di', 'k'], ['più.', 'k']],
    [['E', 'k'], ['domani', 'k'], ['torniamo', 'l'], ['con', 'k'], ['una', 'k'], ['nuova', 'k'], ['storia.', 'k']]
  ];
  var prev = root.querySelector('.prev'), cur = root.querySelector('.cur'), next = root.querySelector('.next');
  var played = root.querySelector('.played'), ahead = root.querySelector('.ahead');
  var tNow = root.querySelector('.t-now'), btn = root.querySelector('.pp');
  var WORD = 420, GAP = 700, TOTAL = 0, starts = [];
  S.forEach(function (s) { starts.push(TOTAL); TOTAL += s.length * WORD + GAP; });
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var t = 0, playing = !reduce, last = 0, visible = false, shown = -1;

  function html(s) {
    return s.map(function (w) { return '<span class="w ' + w[1] + '">' + w[0] + '</span>'; }).join(' ');
  }
  function plain(i) { return i >= 0 && i < S.length ? S[i].map(function (w) { return w[0]; }).join(' ') : ' '; }
  function idx(time) { for (var i = S.length - 1; i >= 0; i--) if (time >= starts[i]) return i; return 0; }
  function fmt(ms) { var s = Math.floor(ms / 1000) + 12; return '0:' + (s < 10 ? '0' : '') + s; }

  function render() {
    var i = idx(t);
    if (i !== shown) {
      shown = i;
      prev.textContent = plain(i - 1);
      cur.innerHTML = html(S[i]);
      next.textContent = plain(i + 1);
    }
    var w = Math.floor((t - starts[i]) / WORD);
    var spans = cur.querySelectorAll('.w');
    for (var j = 0; j < spans.length; j++) spans[j].classList.toggle('now', j === w);
    var p = t / TOTAL;
    played.style.width = (p * 100) + '%';
    // transcription runs ahead in windows: always one or two sentences in front
    ahead.style.width = Math.min(100, (Math.min(S.length, i + 2) / S.length) * 100) + '%';
    tNow.textContent = fmt(t);
  }
  function loop(now) {
    if (!last) last = now;
    var dt = now - last; last = now;
    if (playing && visible) { t += dt; if (t >= TOTAL) t = 0; render(); }
    requestAnimationFrame(loop);
  }
  btn.addEventListener('click', function () {
    playing = !playing;
    btn.textContent = playing ? '❚❚' : '▶';
    btn.setAttribute('aria-label', playing ? 'Pause the demo' : 'Play the demo');
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: 0.2 }).observe(root);
  } else visible = true;
  btn.textContent = playing ? '❚❚' : '▶';
  render();
  requestAnimationFrame(loop);
})();
