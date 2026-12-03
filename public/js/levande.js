/* Levande sajt – rörelselager (Myceliet, 2026-12-02). AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
   Inga kakor, ingen lagring, inga externa anrop. Respekterar prefers-reduced-motion. */
(function (w, d) {
  'use strict';
  var stilla = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cfg = w.LEVANDE || {};
  d.documentElement.classList.add('lv-js');

  function markera(sel, klass) {
    if (!sel) return [];
    var el = d.querySelectorAll(sel);
    for (var i = 0; i < el.length; i++) el[i].classList.add(klass);
    return el;
  }
  function start() {
    // Sajten pekar ut sina element; lv-* går också att sätta direkt i HTML.
    markera(cfg.inglid, 'lv-in');
    markera(cfg.kort, 'lv-lyft');
    markera(cfg.knappar, 'lv-knapp');
    markera(cfg.lankar, 'lv-lank');
    markera(cfg.bilder, 'lv-bild');
    vy = location.pathname + location.hash;
    inglidning();
    if (stilla) return;
    lutning();
    ringar();
    if (cfg.partiklar) partiklar(cfg.partiklar);
  }
  var io = null, vy = null, bevakade = new Set();
  // Omritning i samma vy (direkt) visar allt som väntar, även under vecket, så att inget glider in på nytt.
  function inglidning(direkt) {
    // Element som tappat klasserna (t.ex. React) men har data-lv tas med igen.
    var tappade = d.querySelectorAll('[data-lv]:not(.lv-synlig)');
    for (var t = 0; t < tappade.length; t++) if (!tappade[t].classList.contains('lv-in') || direkt) tappade[t].classList.add('lv-synlig');
    var el = d.querySelectorAll('.lv-in:not([data-lv])');
    if (!('IntersectionObserver' in w) || stilla || direkt) { for (var i = 0; i < el.length; i++) { el[i].setAttribute('data-lv', '1'); el[i].classList.add('lv-synlig'); } return; }
    if (!io) io = new IntersectionObserver(function (poster) {
      poster.forEach(function (p) { if (p.isIntersecting) { p.target.classList.add('lv-synlig'); io.unobserve(p.target); bevakade.delete(p.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    // Syskon kommer in i tur och ordning.
    bevakade.forEach(function (e) { if (!e.isConnected) { io.unobserve(e); bevakade.delete(e); } });
    for (var j = 0; j < el.length; j++) {
      var n = 0, s = el[j].previousElementSibling;
      while (s && n < 6) { if (s.classList.contains('lv-in')) n++; s = s.previousElementSibling; }
      el[j].style.setProperty('--lv-delay', (n * 70) + 'ms');
      el[j].setAttribute('data-lv', '1');
      io.observe(el[j]); bevakade.add(el[j]);
    }
  }
  function lutning() {
    if (!w.matchMedia('(hover: hover)').matches) return;
    var max = cfg.lutning == null ? 5 : cfg.lutning;
    var senast = null, vantar = 0;
    d.addEventListener('pointermove', function (e) {
      senast = e; if (vantar) return;
      vantar = requestAnimationFrame(function () {
        vantar = 0; var ev = senast;
        var k = ev.target.closest && ev.target.closest('.lv-lyft');
        if (!k) return;
        var r = k.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
        k.style.transform = 'perspective(800px) rotateX(' + (-y * max) + 'deg) rotateY(' + (x * max) + 'deg) translateY(-4px)';
      });
    }, { passive: true });
    d.addEventListener('pointerout', function (e) {
      var k = e.target.closest && e.target.closest('.lv-lyft');
      if (k && !k.contains(e.relatedTarget)) { if (vantar) { cancelAnimationFrame(vantar); vantar = 0; } k.style.transform = ''; }
    }, { passive: true });
  }
  function ringar() {
    d.addEventListener('pointerdown', function (e) {
      var k = e.target.closest && e.target.closest('.lv-knapp');
      if (!k) return;
      var r = k.getBoundingClientRect(), s = Math.max(r.width, r.height);
      var ring = d.createElement('span');
      ring.className = 'lv-ring';
      ring.style.width = ring.style.height = s + 'px';
      ring.style.left = (e.clientX - r.left - s / 2) + 'px';
      ring.style.top = (e.clientY - r.top - s / 2) + 'px';
      k.appendChild(ring);
      setTimeout(function () { ring.remove(); }, 650);
    }, { passive: true });
  }
  // Partiklar: 'sno' (snö), 'gnistor' (gnistor som stiger), 'ljus' (svävande ljuspunkter), 'frön' (frön som driver).
  var dukar = null;
  function partiklar(typ) {
    var c = d.createElement('canvas');
    c.className = 'lv-partiklar';
    c.setAttribute('aria-hidden', 'true');
    var x = c.getContext('2d'), W = 0, H = 0, dpr = Math.min(w.devicePixelRatio || 1, 2), p = [];
    var farg = cfg.partikelfarg || 'rgba(255,255,255,.8)';
    var antal = cfg.partikelantal || (w.innerWidth < 700 ? 28 : 60);
    var yta = null, iBild = true, raf = 0, ioYta = null;
    // Med partikelyta ritas bara i den ytan, aldrig över hela sidan.
    function hittaYta() {
      if (!cfg.partikelyta) { if (c.parentNode !== d.body) d.body.insertBefore(c, d.body.firstChild); yta = null; return true; }
      var ny = d.querySelector(cfg.partikelyta);
      if (!ny) { if (c.parentNode) c.parentNode.removeChild(c); yta = null; return false; }
      if (ny !== yta || c.parentNode !== ny) {
        yta = ny; iBild = true; c.classList.add('lv-partiklar-yta');
        if (getComputedStyle(yta).position === 'static') yta.style.position = 'relative';
        yta.insertBefore(c, yta.firstChild);
        if (ioYta) { ioYta.disconnect(); ioYta.observe(yta); }
        storlek();
      }
      return true;
    }
    function storlek() { var bw = yta ? yta.clientWidth : innerWidth, bh = yta ? yta.clientHeight : innerHeight; W = c.width = bw * dpr; H = c.height = bh * dpr; c.style.width = bw + 'px'; c.style.height = bh + 'px'; }
    function ny(slump) {
      var upp = typ === 'gnistor';
      return { x: Math.random() * W, y: slump ? Math.random() * H : (upp ? H + 10 : -10),
        r: (typ === 'ljus' ? 1.5 + Math.random() * 2.5 : 0.8 + Math.random() * 2.2) * dpr,
        vx: (Math.random() - .5) * .3 * dpr, vy: (upp ? -1 : 1) * (.2 + Math.random() * .6) * dpr,
        fas: Math.random() * 6.28, liv: 1 };
    }
    function starta() { if (!hittaYta()) return; if (!raf && !d.hidden && iBild) raf = requestAnimationFrame(rita); }
    function rita() {
      raf = 0;
      if (d.hidden || !iBild || !hittaYta()) return;
      if (yta && !yta.isConnected) return;
      x.clearRect(0, 0, W, H);
      for (var i = 0; i < p.length; i++) {
        var q = p[i];
        q.fas += .01;
        q.x += q.vx + Math.sin(q.fas) * .25 * dpr;
        q.y += q.vy * (typ === 'ljus' ? .4 : 1);
        if (typ === 'gnistor') q.liv -= .002;
        if (q.y > H + 12 || q.y < -12 || q.liv <= 0) p[i] = ny(false);
        x.globalAlpha = typ === 'ljus' ? .35 + .35 * Math.sin(q.fas * 2) : (typ === 'gnistor' ? q.liv : .8);
        x.fillStyle = farg;
        x.beginPath();
        if (typ === 'frön') x.ellipse(q.x, q.y, q.r * 1.8, q.r * .8, q.fas, 0, 6.28); else x.arc(q.x, q.y, q.r, 0, 6.28);
        x.fill();
      }
      raf = requestAnimationFrame(rita);
    }
    hittaYta(); storlek(); for (var i = 0; i < antal; i++) p.push(ny(true));
    if (cfg.partikelyta && 'IntersectionObserver' in w) {
      ioYta = new IntersectionObserver(function (es) { iBild = es[es.length - 1].isIntersecting; starta(); });
      if (yta) ioYta.observe(yta);
    }
    w.addEventListener('resize', storlek);
    d.addEventListener('visibilitychange', starta);
    dukar = starta;
    starta();
  }
  // Sajter som ritar innehåll efteråt (kalendrar, listor) anropar LEVANDE.uppdatera().
  cfg.uppdatera = function (direkt) {
    var nu = location.pathname + location.hash;
    if (direkt == null) direkt = vy !== null && vy === nu && !!cfg.bevaka;
    vy = nu;
    markera(cfg.inglid, 'lv-in'); markera(cfg.kort, 'lv-lyft'); markera(cfg.knappar, 'lv-knapp'); markera(cfg.lankar, 'lv-lank'); markera(cfg.bilder, 'lv-bild');
    inglidning(direkt);
    if (dukar) dukar();
  };
  w.LEVANDE = cfg;
  // Ensidessajter som byter vy i JS: bevaka en behållare och märk nya element.
  if (cfg.bevaka && 'MutationObserver' in w) {
    var tid = 0;
    var bevaka = function () { var b = d.querySelector(cfg.bevaka); if (!b) return;
      new MutationObserver(function () { clearTimeout(tid); tid = setTimeout(function () { cfg.uppdatera(); }, 60); }).observe(b, { childList: true, subtree: true }); };
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', bevaka); else bevaka();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
  w.addEventListener('load', function () { cfg.uppdatera(false); });
})(window, document);
