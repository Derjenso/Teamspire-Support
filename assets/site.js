/* Teamspire Webseite – Verhalten aller Seiten (ohne Fremdbibliotheken). */
(function () {
  var d = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Sprache (DE/EN) ----------
  function setTitle(l) {
    var t = document.querySelector('meta[name="title-' + l + '"]');
    if (t) document.title = t.content;
  }
  document.querySelectorAll('[data-set]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var l = a.getAttribute('data-set');
      d.setAttribute('data-lang', l);
      d.lang = l;
      try { localStorage.setItem('coachly-lang', l); } catch (x) {}
      try { var u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u); } catch (x) {}
      setTitle(l);
      document.dispatchEvent(new Event('langchange'));
    });
  });
  setTitle(d.getAttribute('data-lang'));

  // ---------- Menü auf dem Handy ----------
  var top = document.querySelector('header.top');
  var mb = document.querySelector('.menu-btn');
  if (mb && top) mb.addEventListener('click', function () {
    var open = top.classList.toggle('open');
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // ---------- Einblenden beim Scrollen ----------
  var rev = document.querySelectorAll('.reveal');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    rev.forEach(function (el) { io.observe(el); });
  } else rev.forEach(function (el) { el.classList.add('seen'); });

  // ---------- Start-Countdown ----------
  var LAUNCH = Date.parse(d.getAttribute('data-launch'));
  var cd = document.querySelector('[data-count]');
  function tick() {
    if (!cd) return;
    var ms = Math.max(0, LAUNCH - Date.now());
    var dd = Math.floor(ms / 864e5), hh = Math.floor(ms / 36e5) % 24, mm = Math.floor(ms / 6e4) % 60;
    cd.querySelector('[data-d]').textContent = dd;
    cd.querySelector('[data-h]').textContent = String(hh).padStart(2, '0');
    cd.querySelector('[data-m]').textContent = String(mm).padStart(2, '0');
  }
  if (cd && d.getAttribute('data-phase') === 'pre') { tick(); setInterval(tick, 20000); }

  // ---------- Animierte App-Vorschau ----------
  var reel = document.querySelector('[data-reel]');
  if (reel) initReel(reel);

  function initReel(root) {
    var chips = [].slice.call(root.querySelectorAll('.chips button'));
    var scenes = chips.map(function (b) { return { dur: parseFloat(b.getAttribute('data-dur')) } });
    var vid = root.querySelector('video');
    var cur = -1, t0 = 0, elapsed = 0, paused = reduce, visible = true, raf = 0;
    var all = root.querySelectorAll('[data-s]');
    var timed = [].slice.call(root.querySelectorAll('[data-t]'));
    var ctl = root.querySelector('[data-toggle]');

    function show(i) {
      cur = i; elapsed = 0; t0 = performance.now();
      all.forEach(function (el) {
        var on = el.getAttribute('data-s').split(' ').indexOf(String(i)) >= 0;
        if (!el.hasAttribute('data-t')) el.classList.toggle('on', on);
        else el.classList.remove('on', 'go');
      });
      chips.forEach(function (b, k) {
        b.setAttribute('aria-pressed', k === i ? 'true' : 'false');
        b.querySelector('.bar').style.width = k < i ? '100%' : '0';
      });
      if (vid) {
        if (i === 0 && !reduce) { try { vid.currentTime = 0; if (!paused && visible) vid.play().catch(function () {}); } catch (e) {} }
        else vid.pause();
      }
      if (reduce) { chips.forEach(function (b) { b.querySelector('.bar').style.width = '0'; }); }
    }
    function frame(now) {
      raf = 0;
      if (paused || !visible) return;
      elapsed = (now - t0) / 1000;
      var s = scenes[cur];
      chips[cur].querySelector('.bar').style.width = Math.min(100, elapsed / s.dur * 100) + '%';
      timed.forEach(function (el) {
        if (el.getAttribute('data-s') !== String(cur)) return;
        var a = parseFloat(el.getAttribute('data-t')), e = parseFloat(el.getAttribute('data-e') || '99');
        var on = elapsed >= a && elapsed < e;
        if (el.classList.contains('tap')) { if (on && !el.classList.contains('go')) el.classList.add('go'); }
        else if (el.classList.contains('scr')) el.classList.toggle('on', elapsed >= a);
        else el.classList.toggle('on', on);
      });
      if (elapsed >= s.dur) show((cur + 1) % scenes.length);
      raf = requestAnimationFrame(frame);
    }
    function run() {
      if (!raf && !paused && visible) { t0 = performance.now() - elapsed * 1000; raf = requestAnimationFrame(frame); if (cur === 0 && vid) vid.play().catch(function () {}); }
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; if (vid) vid.pause(); }
    chips.forEach(function (b, k) { b.addEventListener('click', function () { stop(); show(k); run(); }); });
    if (ctl) ctl.addEventListener('click', function () {
      paused = !paused;
      root.classList.toggle('paused', paused);
      ctl.setAttribute('aria-label', ctl.getAttribute(paused ? 'data-l-play' : 'data-l-pause'));
      if (paused) stop(); else run();
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting; if (visible) run(); else stop();
    }).observe(root);
    document.addEventListener('visibilitychange', function () { visible = !document.hidden; if (visible) run(); else stop(); });
    if (reduce) {
      root.classList.add('paused', 'rm');
      timed.forEach(function (el) { if (el.classList.contains('scr')) el.removeAttribute('data-t'); });
    }
    show(0); run();
  }

  // ---------- FAQ: Suche und Themen ----------
  var faq = document.querySelector('[data-faq]');
  if (faq) {
    var items = [].slice.call(faq.querySelectorAll('details'));
    var input = document.querySelector('[data-faq-search]');
    var cats = [].slice.call(document.querySelectorAll('[data-cat-btn]'));
    var empty = document.querySelector('[data-faq-empty]');
    var cat = 'alle';
    var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    function apply() {
      var l = d.getAttribute('data-lang'), q = norm(input ? input.value.trim() : ''), n = 0;
      items.forEach(function (it) {
        var txt = norm([].map.call(it.querySelectorAll('[lang="' + l + '"]'), function (x) { return x.textContent; }).join(' '));
        var ok = (cat === 'alle' || it.getAttribute('data-cat') === cat) && (!q || q.split(/\s+/).every(function (w) { return txt.indexOf(w) >= 0; }));
        it.hidden = !ok; if (ok) n++;
        if (q && ok && n <= 3) it.open = true;
      });
      if (empty) empty.classList.toggle('on', n === 0);
    }
    if (input) input.addEventListener('input', apply);
    cats.forEach(function (b) {
      b.addEventListener('click', function () {
        cat = b.getAttribute('data-cat-btn');
        cats.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        apply();
      });
    });
    document.addEventListener('langchange', apply);
    var h = decodeURIComponent(location.hash.slice(1));
    var target = h && document.getElementById(h);
    if (target && target.tagName === 'DETAILS') target.open = true;
  }
})();
