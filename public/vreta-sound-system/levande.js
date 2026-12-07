/* Vreta Sound System – rörelselagret "natten lever" (Myceliet och Blomman, 2026-12-02). AI-skapat (B-051).
   Direction, Ideas, text and design by MS, editing and generation by AI.
   Byggstenarna kommer från systemicactions.com (assets/motion) och Looms levande-lager, men uttrycket är
   Vreta Sound Systems eget designsystem: långsamt och andat (600 till 1200 ms), inget studsar och inget blinkar,
   ringen är det enda ornamentet, korten står raka, och det som pulserar följer låtens tempo.
   Inga kakor, ingen lagring, inga externa anrop.
   Följer prefers-reduced-motion: då sätts aldrig klassen .lv, och sidan ser ut och fungerar som förut.
   Skriptet laddas efter sidans eget skript och läser dess globala vikPanel, visaBand, setTheme, audio, bpm och VSS_HERO.
   Saknas någon av dem hoppas den delen över. Varje del går i sin egen del(), så att ett fel inte stoppar resten. */
(function () {
  'use strict';
  var w = window, d = document, rot = d.documentElement;
  if (w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Utan stilmallen ska lagret inte röra sidan alls (levande.css sätter --lv-ease på :root)
  if (!getComputedStyle(rot).getPropertyValue('--lv-ease').trim()) return;

  var fin = !!(w.matchMedia && w.matchMedia('(hover: hover) and (pointer: fine)').matches);
  var kanAnimera = !!Element.prototype.animate;
  var harIO = 'IntersectionObserver' in w;
  var EASE = 'cubic-bezier(.2,.7,.2,1)', MJUK = 'cubic-bezier(.45,0,.25,1)';
  // ett slag i låtens tempo, i millisekunder (sidans eget skript håller bpm)
  function slag() { return 60000 / (typeof bpm === 'number' && bpm > 0 ? bpm : 62); }
  var $ = function (q, el) { return (el || d).querySelector(q); };
  var $$ = function (q, el) { return [].slice.call((el || d).querySelectorAll(q)); };
  function del(fn) { try { fn(); } catch (e) { if (w.console) console.warn('levande.js:', e); } }
  function klamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  var HERO = w.VSS_HERO || null;
  var ljud = typeof audio !== 'undefined' ? audio : null;
  var hero = $('.hero'), entre = $('#entre'), ringarna = $('#rings');
  var pollenPekare = function () {}, pollenSkur = function () {}, pollenBand = function () {}, pollenAvsnitt = function () {};
  var lyssnare = [];   // funktioner som vill veta när sidan skrollar: (y, dy, heroHöjd)

  /* ---------- Sidan vaknar ---------- */
  del(function () {
    // "Vreta" får en egen rad så att rubriken kan komma i två steg
    var h1 = $('.hero h1'), t = h1 && h1.firstChild;
    if (t && t.nodeType === 3 && t.nodeValue.trim()) {
      var s = d.createElement('span'); s.className = 'lv-rad'; s.textContent = t.nodeValue.trim();
      h1.replaceChild(s, t); h1.insertBefore(d.createTextNode(' '), s.nextSibling);
    }
    $$('.hero .cta > *').forEach(function (el, i) { el.style.setProperty('--lv-i', i); });
    $$('#drawer button').forEach(function (el, i) { el.style.setProperty('--lv-i', i); });
  });
  rot.classList.add('lv');
  if (!entre || entre.classList.contains('gone')) rot.classList.add('lv-vaken');
  function vakna() { rot.classList.remove('lv-vaken'); if (hero) void hero.offsetWidth; rot.classList.add('lv-vaken'); }

  /* ---------- Ljudringar: hårlinjer som breder ut sig där något händer ---------- */
  var ringAntal = 0;
  function ringar(x, y, c, n, stor) {
    if (!kanAnimera) return;
    for (var i = 0; i < n; i++) (function (i) {
      if (ringAntal >= 14) return;
      ringAntal++;
      var el = d.createElement('i'); el.className = 'lv-ring'; el.setAttribute('aria-hidden', 'true');
      el.style.setProperty('--lv-c', c); el.style.setProperty('--lv-r', stor + 'px');
      el.style.left = x + 'px'; el.style.top = y + 'px';
      d.body.appendChild(el);
      // ekot: varje ring kommer en fjärdedels slag efter den förra, lite svagare, och breder ut sig långsamt
      var a = el.animate([{ transform: 'scale(.1)', opacity: .9 - i * .14 }, { transform: 'scale(1)', opacity: 0 }], { duration: 900 + i * 75, delay: i * slag() / 4, easing: EASE });
      a.onfinish = a.oncancel = function () { if (el.parentNode) { el.parentNode.removeChild(el); ringAntal--; } };
    })(i);
  }
  function egen(el, namn) { return getComputedStyle(el).getPropertyValue(namn).trim(); }
  function farg(el) { return egen(el, '--ac') || egen(el, '--c') || egen(rot, '--gold') || '#D9B36A'; }
  function guld() { return egen(rot, '--gold') || '#D9B36A'; }

  /* ---------- Ingången: ljudet öppnar sig där man trycker, och toppen vaknar på nytt ---------- */
  del(function () {
    if (!entre) return;
    if (w.CSS && CSS.registerProperty) {
      try { CSS.registerProperty({ name: '--lv-er', syntax: '<length>', inherits: false, initialValue: '-80px' }); rot.classList.add('lv-prop'); } catch (e) {}
    }
    var tryck = null, borta = entre.classList.contains('gone');
    d.addEventListener('pointerdown', function (e) { tryck = [e.clientX, e.clientY]; }, true);
    d.addEventListener('keydown', function () { tryck = null; }, true);
    new MutationObserver(function () {
      var nu = entre.classList.contains('gone');
      if (nu === borta) return;
      borta = nu;
      if (!nu) { rot.classList.remove('lv-vaken'); return; }
      var p = tryck || [w.innerWidth / 2, w.innerHeight * .55];
      entre.style.setProperty('--lv-ex', p[0] + 'px'); entre.style.setProperty('--lv-ey', p[1] + 'px');
      vakna();
      ringar(p[0], p[1], guld(), 5, 560);
      if (HERO) HERO.pulses.push({ t: performance.now() + 250, a: 1.4 });
    }).observe(entre, { attributes: true, attributeFilter: ['class'] });
  });

  /* ---------- Rubriker ord för ord ---------- */
  function dela(el) {
    if (!el || el.classList.contains('lv-ord')) return;
    var text = el.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return;
    var i = 0, gang = d.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), noder = [], n;
    while ((n = gang.nextNode())) noder.push(n);
    noder.forEach(function (tn) {
      var frag = d.createDocumentFragment();
      tn.nodeValue.split(/(\s+)/).forEach(function (bit) {
        if (!bit) return;
        if (/^\s+$/.test(bit)) { frag.appendChild(d.createTextNode(' ')); return; }
        var s = d.createElement('span'); s.className = 'w'; s.style.setProperty('--lv-i', i++); s.textContent = bit; frag.appendChild(s);
      });
      tn.parentNode.replaceChild(frag, tn);
    });
    // skärmläsare får rubriken som en hel mening, inte ord för ord
    var skal = d.createElement('span'); skal.setAttribute('aria-hidden', 'true');
    while (el.firstChild) skal.appendChild(el.firstChild);
    el.appendChild(skal); el.setAttribute('aria-label', text); el.classList.add('lv-ord');
  }
  del(function () { $$('.sec-head h2, #ljudet h2').forEach(dela); });

  /* ---------- In i bild: led i en följd ---------- */
  var ioSt = null;
  function synlig(el) { el.classList.add('lv-syns'); if (ioSt) ioSt.unobserve(el); }
  del(function () {
    if (!harIO) return;
    ioSt = new IntersectionObserver(function (poster) {
      var k = 0;
      poster.forEach(function (p) {
        if (!p.isIntersecting) return;
        var el = p.target, f = Math.min(k++, 9) * 75;
        ioSt.unobserve(el);
        el.style.setProperty('--lv-sd', f + 'ms');
        el.classList.add('lv-syns');
        setTimeout(function () { el.style.removeProperty('--lv-sd'); }, f + 1200);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    // bandkorten och videorutorna kommer en i taget i stället för alla på en gång
    $$('.band.rev, .vids.rev').forEach(function (el) { el.classList.remove('rev'); });
    $$('.band, .person, .vid, .spec > div').forEach(function (el) { el.classList.add('lv-st'); ioSt.observe(el); });
  });

  /* ---------- Det som inte syns vilar ---------- */
  var ioSov = null;
  del(function () {
    if (!harIO) return;
    ioSov = new IntersectionObserver(function (poster) {
      poster.forEach(function (p) { p.target.classList.toggle('lv-sover', !p.isIntersecting); });
    }, { rootMargin: '240px 0px 240px 0px' });
    $$('.hero, .flow, .band, .person, .album, .dial, .vid, .genres, .pano').forEach(function (el) { ioSov.observe(el); });
    // ringarna i toppen ritas bara när toppen är i bild
    if (HERO && hero) new IntersectionObserver(function (p) {
      HERO.on = p[p.length - 1].isIntersecting;
      if (HERO.on && HERO.wake) HERO.wake();
    }).observe(hero);
  });

  /* ---------- Skroll: linjen i menyraden, djup i toppen, vind i flödena ---------- */
  del(function () {
    var topp = $('.top'), linje = null, sy = w.scrollY || 0, vantar = 0, hh = hero ? hero.offsetHeight : 0;
    if (topp) { linje = d.createElement('span'); linje.className = 'lv-linje'; linje.setAttribute('aria-hidden', 'true'); topp.appendChild(linje); }
    function skroll() {
      vantar = 0;
      var y = w.scrollY || 0, dy = y - sy;
      sy = y;
      if (linje) { var max = rot.scrollHeight - w.innerHeight; linje.style.transform = 'scaleX(' + (max > 0 ? klamp(y / max, 0, 1) : 0).toFixed(4) + ')'; }
      // ringarna får djup: de följer med lite långsammare än texten. Texten rörs inte, den ska gå att läsa och trycka på hela vägen.
      if (hh && y <= hh && ringarna) ringarna.style.translate = '0px ' + (y * .18).toFixed(1) + 'px';
      for (var i = 0; i < lyssnare.length; i++) lyssnare[i](y, dy, hh);
    }
    w.addEventListener('scroll', function () { if (!vantar) vantar = requestAnimationFrame(skroll); }, { passive: true });
    w.addEventListener('resize', function () { hh = hero ? hero.offsetHeight : 0; if (!vantar) vantar = requestAnimationFrame(skroll); }, { passive: true });
    w.addEventListener('load', function () { if (!vantar) vantar = requestAnimationFrame(skroll); });
    skroll();
  });

  /* Flödena mellan avsnitten får fart av skrollen, som vind, och lugnar sig igen. Farten ändras utan hopp. */
  del(function () {
    var floden = $$('.flow');
    if (!floden.length || !Element.prototype.getAnimations) return;
    var fart = 1, mal = 1, tid = 0;
    function satt(v) {
      floden.forEach(function (f) {
        if (f._lvFart === v) return;
        f._lvFart = v;
        (f._lvA || (f._lvA = f.getAnimations({ subtree: true }))).forEach(function (a) { try { a.updatePlaybackRate(v); } catch (e) {} });
      });
    }
    function steg() {
      mal += (1 - mal) * .22; fart += (mal - fart) * .35;
      if (Math.abs(fart - 1) < .04 && Math.abs(mal - 1) < .04) { fart = mal = 1; satt(1); clearInterval(tid); tid = 0; return; }
      satt(Math.round(fart * 5) / 5);
    }
    lyssnare.push(function (y, dy) {
      var v = 1 + Math.min(1, Math.abs(dy) / 40);
      if (v > mal) mal = v;
      if (!tid && mal > 1.1) tid = setInterval(steg, 120);
    });
  });

  /* ---------- Var man är: avsnittet i menyn ---------- */
  del(function () {
    if (!harIO) return;
    var knappar = $$('.nav button[data-go], #drawer button[data-go]'), aktuell = null;
    var ioNu = new IntersectionObserver(function (poster) {
      poster.forEach(function (p) { if (p.isIntersecting) aktuell = p.target === hero ? 'topp' : p.target.id; });
      pollenAvsnitt(aktuell);
      knappar.forEach(function (b) {
        var pa = b.getAttribute('data-go') === aktuell;
        b.classList.toggle('lv-nu', pa);
        if (pa) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    $$('main section[id]').forEach(function (s) { ioNu.observe(s); });
    if (hero) ioNu.observe(hero);
  });

  /* ---------- Pekaren: ringar på kortens yta, och flödena i toppen viker undan ---------- */
  del(function () {
    if (!fin) return;
    var sista = null, vantar = 0, kort = null;
    function slapp() { kort = null; }
    function utanfor() { slapp(); if (HERO) { HERO.px = HERO.py = -1e4; HERO.tx = HERO.ty = 0; } pollenPekare(-1e4, -1e4); }
    function flytta() {
      vantar = 0;
      var e = sista, t = e && e.target;
      if (!t || !t.closest) return;
      var m = t.closest('.band, .person, .cover');
      if (m !== kort) slapp();
      if (m) {   // layouten läses en gång per bildruta
        // korten står raka: pekaren flyttar bara ringarna på ytan
        var r = m.getBoundingClientRect();
        kort = m;
        m.style.setProperty('--lv-mx', (e.clientX - r.left).toFixed(0) + 'px'); m.style.setProperty('--lv-my', (e.clientY - r.top).toFixed(0) + 'px');
      }
      if (HERO && ringarna) {
        if (t.closest('.hero')) {
          var c = ringarna.getBoundingClientRect();
          HERO.px = e.clientX - c.left; HERO.py = e.clientY - c.top;
          HERO.tx = (e.clientX / w.innerWidth - .5) * 2; HERO.ty = (e.clientY / w.innerHeight - .5) * 2;
        } else { HERO.px = HERO.py = -1e4; HERO.tx = HERO.ty = 0; }
      }
      pollenPekare(e.clientX, e.clientY);
    }
    d.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      sista = e;
      if (!vantar) vantar = requestAnimationFrame(flytta);
    }, { passive: true });
    rot.addEventListener('pointerleave', function () { if (vantar) { cancelAnimationFrame(vantar); vantar = 0; } utanfor(); }, { passive: true });
  });

  /* ---------- Trycket: en ljudring i rätt färg, en puls genom ringarna i toppen, pollen på bar mark ---------- */
  var beroring = false;
  function tryck(e) {
    del(function () {
      var t = e.target;
      if (e.button || !t || !t.closest || t.closest('input, .entre')) return;
      var k = t.closest('button, a, summary, .person');
      if (k) { ringar(e.clientX, e.clientY, farg(k), 3, k.matches('.band, .person, .cover, .track') ? 190 : 110); return; }
      if (t.closest('.hero')) {
        ringar(e.clientX, e.clientY, guld(), 3, 260);
        if (HERO) HERO.pulses.push({ t: performance.now(), a: 1 });
        return;
      }
      pollenSkur(e.clientX, e.clientY);
    });
  }
  d.addEventListener('pointerdown', function (e) { beroring = e.pointerType === 'touch'; if (!beroring) tryck(e); }, { passive: true });
  d.addEventListener('click', function (e) { if (beroring) { beroring = false; tryck(e); } }, { passive: true });

  /* ---------- Fällningen: band och skivor fälls ut och ihop mjukt, och pollen tar det öppnade bandets färg ---------- */
  del(function () {
    var gammal = w.vikPanel;
    if (typeof gammal !== 'function' || !kanAnimera) return;
    w.vikPanel = function (p, oppna) {
      // avbryts en pågående rörelse fortsätter den nya från höjden just nu
      var mitt = p._lvA ? p.getBoundingClientRect().height : -1;
      if (p._lvA) { p._lvA.cancel(); p._lvA = null; }
      if (oppna) gammal(p, true);
      p.inert = !oppna;   // det som fälls ihop går inte att nå medan det rör sig
      var r = p.getBoundingClientRect(), h = r.height;
      // långt utanför bild: bara läget, ingen rörelse
      if (r.bottom < -400 || r.top > w.innerHeight + 400) { if (!oppna) gammal(p, false); return; }
      var fran = mitt >= 0 ? mitt : (oppna ? 0 : h), tid = klamp(450 + h * .35, 600, 1200);
      p.style.overflow = 'hidden';
      var a = p._lvA = p.animate([{ height: fran + 'px', opacity: oppna ? (fran ? .6 : 0) : 1 }, { height: (oppna ? h : 0) + 'px', opacity: oppna ? 1 : 0 }], { duration: tid, easing: EASE });
      a.onfinish = function () { p.style.overflow = ''; if (p._lvA === a) p._lvA = null; if (!oppna) gammal(p, false); };
      a.oncancel = function () { if (!p._lvA) p.style.overflow = ''; };
    };
    var band = w.visaBand;
    if (typeof band === 'function') w.visaBand = function (k, oppna) { band(k, oppna); bandFarg(); };
  });

  // En bandfärg i taget på ett bands yta: pollen tar bandets färg när precis ett band är utfällt, annars alla färger.
  function bandFarg() { var o = $$('#bands .bandrad.open'); pollenBand(o.length === 1 ? o[0].getAttribute('data-band') : 'alla'); }

  /* ---------- Det som ritas senare: ett band eller en skiva som fälls ut för första gången ---------- */
  function linda(rot) {   // "Läs mer" får ett yttre och ett inre hölje, så att höjden kan fällas
    $$('.person .more', rot).forEach(function (m) {
      if (m.parentNode.parentNode && m.parentNode.parentNode.className === 'lv-mer') return;
      var yttre = d.createElement('div'), inre = d.createElement('div');
      yttre.className = 'lv-mer';
      m.parentNode.insertBefore(yttre, m); inre.appendChild(m); yttre.appendChild(inre);
    });
  }
  d.addEventListener('vss:ritat', function (e) {
    del(function () {
      var rot = e.detail;
      if (!rot || !rot.querySelectorAll) return;
      linda(rot);
      if (ioSt) $$('.person', rot).forEach(function (el) { el.classList.add('lv-st'); ioSt.observe(el); });
      if (ioSov) $$('.person, .album', rot).forEach(function (el) { ioSov.observe(el); });
    });
  });

  /* ---------- Musikerkorten: "Läs mer" fälls ut mjukt, och sigillet får fart utan hopp ---------- */
  del(function () { linda(d); });
  del(function () {
    var lada = $('#bands');
    if (!lada || !Element.prototype.getAnimations) return;
    function fart(k) {
      var v = (k.matches(':hover') || k.classList.contains('open')) ? 3 : 1, sg = k.querySelector('.sigil');
      if (k._lvFart === v || !sg) return;
      k._lvFart = v;
      sg.getAnimations({ subtree: true }).forEach(function (a) {
        var m = a.effect && a.effect.target;
        if (m && m.classList && (m.classList.contains('rot') || m.classList.contains('orb'))) { try { a.updatePlaybackRate(v); } catch (e) {} }
      });
    }
    function sen(k) { requestAnimationFrame(function () { fart(k); }); }
    lada.addEventListener('pointerover', function (e) { var k = e.target.closest('.person'); if (k) fart(k); }, { passive: true });
    lada.addEventListener('pointerout', function (e) { var k = e.target.closest('.person'); if (k && !k.contains(e.relatedTarget)) sen(k); }, { passive: true });
    lada.addEventListener('click', function (e) { var k = e.target.closest('.person'); if (k) sen(k); });
  });

  /* ---------- Skivorna: omslaget lyfter när det vänds, och texterna fälls ut ---------- */
  del(function () {
    var al = $('#albums');
    if (!al || !kanAnimera) return;
    al.addEventListener('click', function (e) {
      var f = e.target.closest('[data-flip]'), a = f && f.closest('.album');
      if (a) a.animate([{ scale: '1' }, { scale: '.965', offset: .4 }, { scale: '1' }], { duration: 1200, easing: EASE });
    });
    function vik(det, oppna) {
      var c = det.querySelector('.tinfo');
      if (!c) { det.open = oppna; return; }
      // avbryts en pågående rörelse fortsätter den nya från höjden just nu
      var mitt = det._lvA ? c.getBoundingClientRect().height : -1;
      if (det._lvA) { det._lvA.cancel(); det._lvA = null; }
      if (oppna) det.open = true;
      var h = c.offsetHeight, fran = mitt >= 0 ? mitt : (oppna ? 0 : h), tid = klamp(450 + h * .35, 600, 1200);
      var ihop = { height: '0px', paddingBottom: '0px', opacity: 0 }, ute = { height: h + 'px', opacity: 1 };
      var start = oppna ? { height: fran + 'px', paddingBottom: fran ? undefined : '0px', opacity: fran ? .6 : 0 } : { height: fran + 'px', opacity: 1 };
      if (start.paddingBottom === undefined) delete start.paddingBottom;
      c.style.overflow = 'hidden';
      var a = det._lvA = c.animate([start, oppna ? ute : ihop], { duration: tid, easing: EASE });
      a.onfinish = function () { c.style.overflow = ''; if (det._lvA === a) det._lvA = null; if (!oppna) det.open = false; };
      a.oncancel = function () { if (!det._lvA) c.style.overflow = ''; };
    }
    al.addEventListener('click', function (e) {
      var s = e.target.closest('.tdetail summary'), det = s && s.parentNode;
      if (!det || det.tagName !== 'DETAILS') return;
      e.preventDefault();
      det._lvVill = det._lvA ? !det._lvVill : !det.open;
      vik(det, det._lvVill);
    });
  });

  /* ---------- Temat: gryningen breder ut sig som en ring från knappen ---------- */
  del(function () {
    var gammalt = w.setTheme, knapp = $('#theme');
    if (typeof gammalt !== 'function' || !knapp || !d.startViewTransition || !kanAnimera) return;
    var pagar = false;
    w.setTheme = function (t) {
      // Ett byte i taget. Kommer nästa tryck medan ringen breder ut sig byts temat direkt, utan ny övergång:
      // två övergångar i varandra kan fälla hela fliken (granskningen 2 dec, Enter två gånger på knappen).
      if (pagar) { gammalt(t); return; }
      var r = knapp.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var R = Math.hypot(Math.max(cx, w.innerWidth - cx), Math.max(cy, w.innerHeight - cy));
      var klar = function () { pagar = false; rot.classList.remove('lv-tema'); };
      pagar = true;
      rot.classList.add('lv-tema');
      try {
        var vt = d.startViewTransition(function () { gammalt(t); });
        vt.ready.then(function () {
          rot.animate({ clipPath: ['circle(0px at ' + cx + 'px ' + cy + 'px)', 'circle(' + R + 'px at ' + cx + 'px ' + cy + 'px)'] },
            { duration: 1000, easing: MJUK, pseudoElement: '::view-transition-new(root)' });
        }).catch(function () {});
        vt.finished.then(klar, klar);
      } catch (e) { klar(); gammalt(t); }
    };
  });

  /* ---------- Musiken: sidan vet när den hörs ---------- */
  del(function () {
    if (!ljud) return;
    function hors() { rot.classList.toggle('lv-spelar', !ljud.paused && !ljud.muted && ljud.volume > 0); }
    ['play', 'playing', 'pause', 'ended', 'volumechange'].forEach(function (h) { ljud.addEventListener(h, hors); });
    // när en låt går i gång skickar spelaren ut ljudringar
    ljud.addEventListener('play', function () {
      if (ljud.muted) return;
      var pp = $('#pp'), r = pp && pp.getBoundingClientRect();
      if (r && r.top < w.innerHeight && r.width) ringar(r.left + r.width / 2, r.top + r.height / 2, guld(), 5, 300);
    });
    hors();
    // titeln i spelaren byts med en mjuk rörelse
    var titel = $('#nt');
    if (titel && kanAnimera && 'MutationObserver' in w) new MutationObserver(function () {
      titel.animate([{ opacity: 0, translate: '0px 8px' }, { opacity: 1, translate: '0px 0px' }], { duration: 600, easing: EASE });
    }).observe(titel, { childList: true, characterData: true, subtree: true });
  });

  /* ---------- Bilderna tonar in när de har laddat ---------- */
  del(function () {
    function klar(e) { var t = e.target; if (t && t.tagName === 'IMG') t.classList.add('lv-klar'); }
    d.addEventListener('load', klar, true);
    d.addEventListener('error', klar, true);
    $$('img').forEach(function (i) { if (i.complete) i.classList.add('lv-klar'); });
  });

  /* ---------- Pollen genom hela sidan ----------
     En ritduk bakom innehållet. Pollen tar vid där toppens flöden slutar, driver med skrollen,
     viker undan för pekaren och slår ut där man trycker på bar mark. En enda ritslinga (raf-skyddet),
     som vilar när fliken är dold och när inget ska synas. */
  del(function () {
    var c = d.createElement('canvas'), x = c.getContext && c.getContext('2d');
    if (!x) return;
    c.className = 'lv-pollen'; c.setAttribute('aria-hidden', 'true');
    // läget sätts också här, så att duken aldrig knuffar ner sidan om stilmallen skulle utebli
    c.style.position = 'fixed'; c.style.pointerEvents = 'none';
    d.body.insertBefore(c, d.body.firstChild);
    var dpr = Math.min(w.devicePixelRatio || 1, 1.5), W = 0, H = 0, P = [], raf = 0, senast = 0;
    var styrka = 0, mal = 0, px = -1e4, py = -1e4, skrollat = 0, ljust = false, prickar = [], R = Math.random;
    function hex(h) {
      h = String(h).trim().replace('#', '');
      if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
      return [0, 2, 4].map(function (i) { var v = parseInt(h.slice(i, i + 2), 16); return isNaN(v) ? 200 : v; });
    }
    function prick(v) {   // en glödande prick, ritad en gång per färg
      var g = d.createElement('canvas'); g.width = g.height = 48;
      var k = g.getContext('2d'), f = hex(v), s = 'rgba(' + f[0] + ',' + f[1] + ',' + f[2] + ',', rg = k.createRadialGradient(24, 24, 0, 24, 24, 24);
      rg.addColorStop(0, s + '1)'); rg.addColorStop(.22, s + '.6)'); rg.addColorStop(.55, s + '.14)'); rg.addColorStop(1, s + '0)');
      k.fillStyle = rg; k.fillRect(0, 0, 48, 48);
      return g;
    }
    function farger() {
      ljust = rot.getAttribute('data-theme') === 'gryning';
      prickar = ['--husbandet', '--karavanen', '--orchid', '--eklin', '--leonid', '--gold'].map(function (n) { return prick(egen(rot, n) || '#D9B36A'); });
    }
    // Designsystemet: pollen i bandfärgerna, honung i guld, och en bandfärg i taget på ett bands yta.
    // 0 husbandet, 1 karavanen, 2 orkidé (labelns egen), 3 ek & lin, 4 leonid, 5 guld.
    var BAND = { husbandet: 0, karavanen: 1, eklin: 3, leonid: 4 }, ALLA = [0, 1, 2, 3, 4, 5], lov = ALLA, valtBand = 'alla', avsnitt = null;
    function valj() { return lov[Math.floor(R() * lov.length)]; }
    function lovligt() {
      // på bandets yta (Musikerna med ett band valt) flyger bara det bandets färg och guld
      lov = avsnitt === 'banden' && BAND[valtBand] != null ? [BAND[valtBand], BAND[valtBand], 5] : ALLA;
    }
    function ny() {
      return { x: R() * W, y: R() * H, r: .6 + R() * 1.6, vx: 3 + R() * 9, vy: -(3 + R() * 10), fas: R() * 6.283, tw: .5 + R() * 1.3, a: .3 + R() * .5, s: valj(), liv: Infinity };
    }
    function matt() {
      var bw = c.clientWidth, bh = c.clientHeight;
      if (!bw || !bh || (bw === W && bh === H)) return;
      W = bw; H = bh; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = klamp(Math.round(W * H / 26000), 14, 46), fasta = 0;
      for (var i = P.length - 1; i >= 0; i--) if (P[i].liv === Infinity) { if (++fasta > n) P.splice(i, 1); }
      while (fasta++ < n) P.push(ny());
    }
    function rita(nu) {
      raf = 0;
      if (d.hidden) return;
      var dt = Math.min(.05, (nu - senast) / 1000 || .016);
      senast = nu;
      styrka += (mal - styrka) * Math.min(1, dt * 3);
      var hors = rot.classList.contains('lv-spelar'), slag = typeof bpm === 'number' ? bpm : 62;
      var kick = hors ? Math.pow(1 - ((nu / 60000 * slag) % 1), 3) : 0, dy = klamp(skrollat, -120, 120), kvar = false, bytt = false;
      skrollat = 0;
      x.clearRect(0, 0, W, H);
      x.globalCompositeOperation = ljust ? 'source-over' : 'lighter';
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i], gnista = p.liv !== Infinity;
        p.fas += p.tw * dt;
        if (gnista) {
          p.liv -= dt; p.vx *= (1 - 1.4 * dt); p.vy = p.vy * (1 - 1.4 * dt) - 6 * dt;
          if (p.liv <= 0) { P.splice(i, 1); continue; }
          kvar = true;
        }
        p.x += (p.vx * (hors ? 1.25 : 1) + Math.sin(p.fas) * 6) * dt;
        p.y += p.vy * dt - dy * (.12 + p.r * .09);
        var ax = p.x - px, ay = p.y - py, d2 = ax * ax + ay * ay;
        if (d2 < 14400 && d2 > 1) { var dd = Math.sqrt(d2), f = (1 - dd / 120) * 80 * dt; p.x += ax / dd * f; p.y += ay / dd * f; }
        if (!gnista) {
          if (p.y < -16) p.y = H + 14; else if (p.y > H + 16) p.y = -14;
          if (p.x > W + 16) p.x = -14; else if (p.x < -16) p.x = W + 14;
          // färgen byts ett korn i taget när besökaren kommer till eller lämnar ett bands yta
          if (!bytt && lov.indexOf(p.s) < 0) { p.s = valj(); bytt = true; }
        }
        var al = p.a * (.55 + .45 * Math.sin(p.fas * 2)) * (gnista ? Math.min(1, p.liv * .9) : styrka) * (ljust ? .6 : 1);
        if (al < .01) continue;
        var sz = p.r * (9 + kick * 4);
        x.globalAlpha = al;
        x.drawImage(prickar[p.s], p.x - sz / 2, p.y - sz / 2, sz, sz);
      }
      x.globalAlpha = 1;
      if (mal > 0 || styrka > .02 || kvar) raf = requestAnimationFrame(rita);
      else x.clearRect(0, 0, W, H);
    }
    function starta() { if (!raf && !d.hidden) { senast = performance.now(); skrollat = 0; raf = requestAnimationFrame(rita); } }
    farger(); matt();
    w.addEventListener('resize', matt, { passive: true });
    d.addEventListener('visibilitychange', starta);
    if ('MutationObserver' in w) new MutationObserver(farger).observe(rot, { attributes: true, attributeFilter: ['data-theme'] });
    lyssnare.push(function (y, dy, hh) {
      if (raf) skrollat += dy;
      mal = hh ? klamp((y - hh * .3) / (hh * .45), 0, 1) : 1;
      if (mal > 0) starta();
    });
    pollenPekare = function (a, b) { px = a; py = b; };
    // en pust pollen där man trycker på bar mark: sju korn som lyfter långsamt och tonar bort
    pollenSkur = function (cx, cy) {
      for (var i = 0; i < 7; i++) {
        var v = R() * 6.283, s = 14 + R() * 46;
        P.push({ x: cx, y: cy, r: .7 + R() * 1.4, vx: Math.cos(v) * s, vy: Math.sin(v) * s - 8, fas: R() * 6.283, tw: .8 + R() * 1.4, a: .6 + R() * .3, s: valj(), liv: 1.2 + R() * 1 });
      }
      starta();
    };
    pollenBand = function (f) { valtBand = f; lovligt(); };
    pollenAvsnitt = function (a) { avsnitt = a; lovligt(); };
    bandFarg();   // Husbandet är utfällt från start
    // första läget: om sidan öppnas en bit ner ska pollen redan synas
    var y0 = w.scrollY || 0, h0 = hero ? hero.offsetHeight : 0;
    mal = h0 ? klamp((y0 - h0 * .3) / (h0 * .45), 0, 1) : 1;
    if (mal > 0) starta();
  });

  w.VSS_LEVANDE = { ringar: ringar, vakna: vakna };
})();
