/* Adventskalendern på startsidan (29 nov–26 dec 2026):
   – en ruta ovanpå sidan med marginal runt om; krysset uppe till höger stänger den för resten av dagen,
   – en reklambanner under menyn, och menyvalet "Adventskalender" som öppnar rutan igen.
   AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI. */
(function () {
  var idag = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date());
  var period = idag >= '2026-11-29' && idag <= '2026-12-26';

  var css = document.createElement('style');
  css.textContent =
    '.advent-ruta{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;' +
    'padding:max(16px,4vh) max(12px,4vw);background:rgba(18,20,34,.62);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);' +
    'animation:advent-in .35s ease-out}' +
    '.advent-ruta__panel{position:relative;width:100%;max-width:980px;height:100%;border-radius:14px;overflow:hidden;' +
    'background:#8f2b1f;box-shadow:0 24px 70px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.15)}' +
    '.advent-ruta iframe{display:block;width:100%;height:100%;border:0}' +
    '.advent-ruta__stang{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:2px solid #fbfaf7;' +
    'background:rgba(30,20,15,.55);color:#fbfaf7;font:400 26px/1 system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
    '.advent-ruta__stang:hover{background:rgba(30,20,15,.8)}' +
    '.advent-ruta__stang:focus-visible,.advent-banner a:focus-visible{outline:3px solid #ffbf47;outline-offset:2px}' +
    '.advent-banner{position:relative;overflow:hidden;color:#fbfaf7;background:#2a2340 url(/img/advent/vreta-advent.jpg) center 42%/cover no-repeat}' +
    '.advent-banner::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(23,18,40,.88) 0%,rgba(23,18,40,.62) 48%,rgba(23,18,40,.15) 100%)}' +
    '.advent-banner__in{position:relative;max-width:1180px;margin:0 auto;padding:18px max(16px,4vw);display:flex;align-items:center;gap:16px 24px;flex-wrap:wrap}' +
    '.advent-banner__text{flex:1 1 280px;min-width:0}' +
    '.advent-banner b{display:block;font:600 clamp(20px,3vw,28px)/1.15 "Bodoni Moda",Georgia,serif}' +
    '.advent-banner span{display:block;margin-top:4px;font-size:15px;opacity:.92}' +
    '.advent-banner a{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:999px;background:#e5b24a;color:#2b1a05;' +
    'font:700 15px/1 system-ui,sans-serif;text-decoration:none;white-space:nowrap;box-shadow:0 0 0 0 rgba(229,178,74,.7);animation:advent-puls 2.6s ease-in-out infinite}' +
    '@keyframes advent-puls{50%{box-shadow:0 0 0 6px rgba(229,178,74,0)}}' +
    '@keyframes advent-in{from{opacity:0}to{opacity:1}}' +
    '@media (prefers-reduced-motion:reduce){.advent-ruta,.advent-banner a{animation:none}}';
  document.head.appendChild(css);

  var ruta = null, tidigare = null, spar = '';
  function tangent(e) { if (e.key === 'Escape') stang(); }
  function stang() {
    if (!ruta) return;
    try { localStorage.setItem('advent-ruta-stangd', idag); } catch (e) {}
    ruta.remove(); ruta = null;
    document.documentElement.style.overflow = spar;
    document.removeEventListener('keydown', tangent);
    if (tidigare && tidigare.focus) tidigare.focus();
  }
  function oppna() {
    if (ruta) return;
    ruta = document.createElement('div');
    ruta.className = 'advent-ruta';
    ruta.setAttribute('role', 'dialog');
    ruta.setAttribute('aria-modal', 'true');
    ruta.setAttribute('aria-label', 'Vretas adventskalender');
    ruta.innerHTML = '<div class="advent-ruta__panel">' +
      '<iframe src="/adventskalender?ruta" title="Vretas adventskalender"></iframe>' +
      '<button type="button" class="advent-ruta__stang" aria-label="Stäng adventskalendern">×</button></div>';
    ruta.querySelector('.advent-ruta__stang').addEventListener('click', stang);
    ruta.addEventListener('click', function (e) { if (e.target === ruta) stang(); });
    document.addEventListener('keydown', tangent);
    tidigare = document.activeElement;
    spar = document.documentElement.style.overflow;
    document.body.appendChild(ruta);
    document.documentElement.style.overflow = 'hidden';
    ruta.querySelector('.advent-ruta__stang').focus();
  }
  window.oppnaAdventskalender = oppna;

  function start() {
    // Menyvalet öppnar rutan (länken fungerar som vanlig länk utan skript).
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-advent]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); oppna();
    });
    if (!period) return;
    var header = document.querySelector('header.top');
    if (header && !document.querySelector('.advent-banner')) {
      var lucka = Math.round((new Date(idag + 'T12:00:00') - new Date('2026-11-28T12:00:00')) / 864e5);
      var rad = lucka >= 1 ? 'Lucka ' + lucka + ' är öppen. Ek & Lins unplugged-julmusik, bilder från Vreta och veckans adventsfika.'
                           : 'Lucka 1 öppnas i morgon. 27 luckor med Ek & Lins unplugged-julmusik, bilder från Vreta och adventsfika.';
      var banner = document.createElement('aside');
      banner.className = 'advent-banner';
      banner.setAttribute('aria-label', 'Vretas adventskalender');
      banner.innerHTML = '<div class="advent-banner__in"><div class="advent-banner__text"><b>Vretas adventskalender</b><span></span></div>' +
        '<a href="/adventskalender" data-advent>' + (lucka >= 1 ? 'Öppna dagens lucka' : 'Titta in i kalendern') + '</a></div>';
      banner.querySelector('span').textContent = rad;
      header.insertAdjacentElement('afterend', banner);
    }
    if (/^#(p-|post-)/.test(location.hash)) return; // djuplänkar till inlägg och profiler öppnas utan ruta
    var stangd = false;
    try { stangd = localStorage.getItem('advent-ruta-stangd') === idag; } catch (e) {}
    if (!stangd) oppna();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
