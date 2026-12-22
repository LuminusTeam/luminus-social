/* Diskografin på varje profil (vretacollective.com/#diskografi-<id>).
   Direction, Ideas, text and design by MS, editing and generation by AI.
   Data byggs med tools/diskografi/bygg.cjs ur skivornas baksidor på Vreta Sound System.
   Diskografi.html(p) ger flikens HTML. Tills datan är hämtad står en platshållare som fylls i. Sparar ingenting. */
(function () {
  'use strict';
  var en = window.SPRAK === 'en', D = null, hamtar = null, ljud = new Audio(), spelar = '', oppna = {};
  ljud.preload = 'none';
  var VSS = '/vreta-sound-system' + (en ? '/en' : '');
  var L = en ? {
    skivor: 'Albums', kor: 'In the choir', till: ' in song', till1: 'Songs written for ', vag: 'Being recorded', skiva: ['album', 'albums'], lat: ['song', 'songs'],
    visa: 'Songs on the album', bak: 'Back cover with all credits', ing: 'What {n} has done on the records of Vreta Sound System, according to the records.', klot: 'See the music in the weave of relations',
    inga: 'No released songs or albums yet.', vagt: 'for the album', tillagnad: 'for', pa: 'on', spela: 'Play ', pausa: 'Pause ', laddar: 'Loading the discography …', fel: 'The discography could not be loaded. Try reloading the page.', ai: 'AI-created music',
    korp: 'The team sings together on its own song.', gang: 'sings in the choir'
  } : {
    skivor: 'Skivor', kor: 'I kören', till1: 'Sånger till ', vag: 'Spelas in', skiva: ['skiva', 'skivor'], lat: ['låt', 'låtar'],
    visa: 'Låtarna på skivan', bak: 'Baksidan med alla medverkande', ing: 'Det {n} har gjort på Vreta Sound Systems skivor, enligt skivorna.', klot: 'Se musiken i relationsklotet',
    inga: 'Inga utgivna låtar eller skivor ännu.', vagt: 'till skivan', tillagnad: 'till', pa: 'på', spela: 'Spela ', pausa: 'Pausa ', laddar: 'Diskografin hämtas …', fel: 'Diskografin kunde inte hämtas. Prova att ladda om sidan.', ai: 'AI-skapad musik',
    korp: 'Teamet sjunger tillsammans på sin egen sång.', gang: 'sjunger i kören'
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function antal(n, o) { return n + ' ' + o[n === 1 ? 0 : 1]; }
  function sk(k) { return D.skivor.filter(function (a) { return a.k === k; })[0]; }
  function namn(id) {
    if (id.indexOf('team-') === 0) { var t = TEAM.teams.filter(function (x) { return 'team-' + x.id === id; })[0]; return ['Team ' + (t ? t.name : ''), '#' + id]; }
    return [P[id] ? P[id].name : id, '#diskografi-' + id];
  }
  function lat(id, visaSkiva) {
    var l = D.latar[id], a = sk(l.s), t = l.till ? namn(l.till) : [l.tilln || '', ''], pa = spelar === id && !ljud.paused;
    return '<li class="dg-lat"><button type="button" class="dg-spela" data-dgspela="' + esc(id) + '" aria-label="' + esc((pa ? L.pausa : L.spela) + l.t) + '">' + (pa ? '❚❚' : '▶') + '</button><div>' +
      '<a class="dg-t" lang="sv" href="' + VSS + '#skiva-' + l.s + '-lat-' + l.nr + '">' + esc(l.t) + '</a>' + (l.te ? ' <span class="hint">' + esc(l.te) + '</span>' : '') +
      '<small>' + esc(l.v) + ' · ' + esc(l.ver) + ' · ' + (visaSkiva ? L.pa + ' <a href="' + VSS + '#skiva-' + l.s + '">' + esc(a.namn) + '</a>' : L.tillagnad + ' ' + (t[1] ? '<a href="' + t[1] + '">' + esc(t[0]) + '</a>' : esc(t[0]))) + '</small></div></li>';
  }
  function inre(id) {
    var me = D.personer[id], f = P[id].name.split(' ')[0], h = ''; if (!me) return '<p>' + L.inga + '</p>';
    var las = {}, n;
    me.sk.forEach(function (x) { if (x[1].some(function (r) { return D.roller[r][1] > 0; })) sk(x[0]).spar.forEach(function (s) { las[s] = 1; }); });
    me.kor.forEach(function (s) { las[s] = 1; }); n = Object.keys(las).length;
    var ks = {}; me.sk.forEach(function (x) { ks[x[0]] = 1; }); me.kor.forEach(function (s) { ks[D.latar[s].s] = 1; });
    var na = Object.keys(ks).length;
    h += na ? '<p class="dg-sum"><b>' + antal(na, L.skiva) + '</b>' + (n ? ' · <b>' + antal(n, L.lat) + '</b>' : '') + '</p><p class="hint">' + esc(L.ing.replace('{n}', f)) + ' <span class="ai">' + L.ai + '</span></p>' : '<p>' + L.inga + '</p>' + (me.vag.length ? '<p class="hint"><span class="ai">' + L.ai + '</span></p>' : '');
    if (me.sk.length) h += '<h3>' + L.skivor + '</h3><ul class="dg-skivor">' + me.sk.map(function (x) {
      var a = sk(x[0]), nyckel = id + a.k, med = x[1].some(function (r) { return D.roller[r][1] > 0; });
      return '<li class="dg-skiva"><a class="dg-oms" href="' + VSS + '#skiva-' + a.k + '" tabindex="-1" aria-hidden="true"><img src="' + esc(a.bild) + '" alt="" width="120" height="120" loading="lazy"></a><div class="dg-info">' +
        '<a class="dg-n" href="' + VSS + '#skiva-' + a.k + '">' + esc(a.namn) + '</a><small>' + esc(a.kat) + ' · ' + esc(a.status) + '</small>' +
        '<p class="dg-roll">' + x[1].map(function (r) { return esc(D.roller[r][0]); }).join(' · ') + '</p>' +
        (med ? '<details data-dgd="' + esc(nyckel) + '"' + (oppna[nyckel] ? ' open' : '') + '><summary>' + L.visa + ' (' + a.spar.length + ')</summary><ul class="dg-latar">' + a.spar.map(function (s) { return lat(s); }).join('') + '</ul></details>' : '') +
        '<a class="dg-bak" href="' + VSS + '#skiva-' + a.k + '-baksida">' + L.bak + '</a></div></li>';
    }).join('') + '</ul>';
    if (me.kor.length) h += '<h3>' + L.kor + '</h3><p class="hint">' + L.korp + '</p><ul class="dg-latar">' + me.kor.map(function (s) { return lat(s, true); }).join('') + '</ul>';
    if (me.till.length) h += '<h3>' + L.till1 + esc(f) + '</h3><ul class="dg-latar">' + me.till.map(function (s) { return lat(s, true); }).join('') + '</ul>';
    if (me.vag.length) h += '<h3>' + L.vag + '</h3><ul class="dg-vag">' + me.vag.map(function (v) { return '<li><b lang="sv">' + esc(v[0]) + '</b>' + (v[4] ? ' <span class="hint">' + esc(v[4]) + '</span>' : '') + ' <small>' + L.vagt + ' <a href="' + VSS + '#skiva-' + esc(v[3]) + '">' + esc(v[1]) + '</a>, ' + esc(v[2]) + '</small></li>'; }).join('') + '</ul>';
    if (na && id !== 'mattias-seger') h += '<p><a href="#relationer-' + esc(id) + '">' + L.klot + '</a></p>';
    return h;
  }
  function fyll() { document.querySelectorAll('[data-dg]').forEach(function (e) { e.innerHTML = D ? inre(e.dataset.dg) : '<p class="hint">' + L.fel + '</p>'; }); }
  function hamta() {
    if (D || hamtar) return;
    hamtar = fetch(en ? '/data/en/diskografi.json' : '/data/diskografi.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { D = j; fyll(); }).catch(function () { hamtar = null; fyll(); });
  }
  function html(p) { hamta(); return '<div class="dg" data-dg="' + esc(p.id) + '" translate="no" data-innehall>' + (D ? inre(p.id) : '<p class="hint">' + L.laddar + '</p>') + '</div>'; }
  function knappar() {
    document.querySelectorAll('[data-dgspela]').forEach(function (b) { var id = b.dataset.dgspela, pa = id === spelar && !ljud.paused; b.textContent = pa ? '❚❚' : '▶'; b.setAttribute('aria-label', (pa ? L.pausa : L.spela) + D.latar[id].t); });
  }
  ['play', 'pause', 'ended'].forEach(function (h) { ljud.addEventListener(h, knappar); });
  /* bara ett ljud i taget: sidans spellista och ljudspelarna pausar det här, och tvärtom */
  document.addEventListener('play', function () { ljud.pause(); }, true);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-dgspela]'); if (!b) return; var id = b.dataset.dgspela;
    if (id === spelar && !ljud.paused) { ljud.pause(); return; }
    document.querySelectorAll('audio').forEach(function (a) { a.pause(); }); if (window.musikPausa) window.musikPausa();
    if (id !== spelar) { spelar = id; ljud.src = D.latar[id].fil; } ljud.play().catch(function () {});
  });
  document.addEventListener('toggle', function (e) { var k = e.target.dataset && e.target.dataset.dgd; if (k) oppna[k] = e.target.open; }, true);
  window.Diskografi = { html: html, pausa: function () { ljud.pause(); } };
})();
