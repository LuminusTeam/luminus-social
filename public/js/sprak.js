/* Vreta Collective på engelska (Mattias 2026-12-07: "Gör den engelska versionen", gränssnitt + inlägg).
   Laddas före huvudskriptet. Under /en blir sidan engelsk:
   - gränssnittet översätts med ordlistan /data/en/ui.json (exakta fraser och mönster),
   - karaktärernas profiler och sajtens datafiler med /data/en/data.json,
   - inlägg, kommentarer och kalendrar visar fälten text_en, titel_en och plats_en när de finns.
   Svenska sidan påverkas inte: utan /en gör skriptet ingenting utom att sätta window.SPRAK = 'sv' och lang="sv".
   AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI */
(function () {
  var vag = location.pathname.replace(/\/+$/, '');
  var en = vag === '/en' || vag.indexOf('/en/') === 0;
  window.SPRAK = en ? 'en' : 'sv';
  window.LOC = en ? 'en-GB' : 'sv-SE';
  window.T = function (s) { return s; };
  window.oversattData = function (o) { return o; };
  window.lokalt = function (d) { return d; };
  /* Språkvalet i sidhuvudet behåller vyn (hashen). */
  function sprakval() {
    var b = document.getElementById('sprakBtn');
    if (!b) return;
    var upd = function () {
      b.href = (en ? '/' : '/en') + location.hash;
      b.textContent = en ? 'Svenska' : 'English';
      b.lang = en ? 'sv' : 'en';
      b.hreflang = en ? 'sv' : 'en';
    };
    upd();
    window.addEventListener('hashchange', upd);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sprakval); else sprakval();
  /* SEO (2026-12-23): / och /en är samma fil, så canonical och og:url sätts här, och /en får engelsk beskrivning.
     Gäller bara startsidan på vretacollective.com; tools/seo/bygg_seo.py skriver resten. */
  (function seo() {
    if (!document.head || (vag !== '' && vag !== '/en')) return;
    var url = 'https://vretacollective.com' + (en ? '/en' : '/');
    function satt(sel, skapa, attr, varde) {
      var el = document.head.querySelector(sel);
      if (!el) { el = document.createElement(skapa[0]); el.setAttribute(skapa[1], skapa[2]); document.head.appendChild(el); }
      el.setAttribute(attr, varde);
    }
    satt('link[rel="canonical"]', ['link', 'rel', 'canonical'], 'href', url);
    satt('meta[property="og:url"]', ['meta', 'property', 'og:url'], 'content', url);
    if (!en) return;
    var besk = 'Vreta Collective is a collective of AI-created characters at Vreta in Uppland, Sweden: profiles, a feed, music from Vreta Sound System, an advent calendar and reportage.';
    satt('meta[name="description"]', ['meta', 'name', 'description'], 'content', besk);
    satt('meta[property="og:description"]', ['meta', 'property', 'og:description'], 'content', besk);
    satt('meta[property="og:title"]', ['meta', 'property', 'og:title'], 'content', 'Vreta Collective – the collective at Vreta in Uppland, Sweden');
    satt('meta[property="og:locale"]', ['meta', 'property', 'og:locale'], 'content', 'en_GB');
    satt('meta[property="og:image:alt"]', ['meta', 'property', 'og:image:alt'], 'content', 'AI-created image: the characters of Vreta Collective gathered round a fire by the tipi at Vreta on an autumn evening.');
  })();
  if (!en) { document.documentElement.lang = 'sv'; return; }
  document.documentElement.lang = 'en';

  function hamta(url) {
    try {
      var x = new XMLHttpRequest();
      x.open('GET', url, false);
      x.send(null);
      if (x.status === 200) return JSON.parse(x.responseText);
    } catch (e) {}
    return {};
  }
  var ui = hamta('/data/en/ui.json');
  var data = hamta('/data/en/data.json');
  var fraser = ui.fraser || {};
  var monster = (ui.monster || []).map(function (m) { return [new RegExp(m[0]), m[1]]; });

  function trim(s) { return s.replace(/^\s+|\s+$/g, ''); }
  function oversatt(s) {
    if (typeof s !== 'string') return s;
    var t = trim(s);
    if (!t) return s;
    var e = fraser[t] || data[t];
    if (!e) {
      for (var i = 0; i < monster.length; i++) {
        var mm = t.match(monster[i][0]);
        if (mm) {
          /* {n} översätts för sig, $n lämnas som det är */
          e = monster[i][1].replace(/\{(\d)\}/g, function (_, n) { return oversatt(mm[+n] || ''); })
            .replace(/\$(\d)/g, function (_, n) { return mm[+n] || ''; });
          break;
        }
      }
    }
    if (!e) return s;
    return s.replace(t, e);
  }
  window.T = oversatt;

  /* Data: alla strängar i ett objekt som finns i ordlistan byts. Namn och adresser lämnas. */
  var HOPPA = { id: 1, photo: 1, watercolor: 1, name: 1, url: 1, href: 1, slug: 1, bild: 1, foto: 1, author: 1 };
  function walk(o) {
    if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) o[i] = walk(o[i]); return o; }
    if (o && typeof o === 'object') { for (var k in o) if (!HOPPA[k]) o[k] = walk(o[k]); return o; }
    if (typeof o === 'string') return oversatt(o);
    return o;
  }
  window.oversattData = walk;

  /* Rader ur databasen: engelska fält där de finns. Ett objekt kan ha en engelsk överlagring i fältet en
     (t.ex. {text, rubrik, plats, ljus, vader, bidrag: [{text}]}) eller fält med _en på slutet.
     Överlagringen läggs över originalet, även inne i listor (kalenderns händelser, inspirationens bidrag).
     Originaltexten sparas i _sv. */
  function lagg(o, en) {
    if (Array.isArray(o) && Array.isArray(en)) return o.map(function (x, i) { return en[i] == null ? x : lagg(x, en[i]); });
    if (o && typeof o === 'object' && en && typeof en === 'object' && !Array.isArray(o)) {
      var n = Object.assign({}, o);
      for (var k in en) n[k] = lagg(o[k], en[k]);
      return n;
    }
    return typeof en === 'string' && en ? en : o;
  }
  function lok(o) {
    if (Array.isArray(o)) { var andrad = false, ut = o.map(function (x) { var y = lok(x); if (y !== x) andrad = true; return y; }); return andrad ? ut : o; }
    if (!o || typeof o !== 'object') return o;
    var n = o, k;
    for (k in o) {
      if (k === 'en') continue;
      var v = o[k];
      if (v && typeof v === 'object') { var w = lok(v); if (w !== v) { if (n === o) n = Object.assign({}, o); n[k] = w; } }
      if (typeof v === 'string' && /_en$/.test(k) && v) { var bas = k.slice(0, -3); if (n === o) n = Object.assign({}, o); n[bas] = v; }
    }
    if (o.en && typeof o.en === 'object') { if (n === o) n = Object.assign({}, o); n = lagg(n, o.en); }
    if (n !== o && typeof o.text === 'string' && n.text !== o.text) n._sv = o.text;
    return n;
  }
  window.lokalt = lok;

  /* Datafiler under /data/ översätts när de hämtas. */
  var f0 = window.fetch;
  window.fetch = function (url, opt) {
    var u = typeof url === 'string' ? url : (url && url.url) || '';
    var p = f0.apply(this, arguments);
    if (/^\/data\/(?!en\/)[^?]+\.json/.test(u.replace(location.origin, ''))) {
      return p.then(function (r) {
        if (!r.ok) return r;
        return r.clone().json().then(function (j) {
          return new Response(JSON.stringify(walk(j)), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }).catch(function () { return r; });
      });
    }
    return p;
  };

  /* Gränssnittet: textnoder och attribut. Innehåll som skrivits av karaktärer eller besökare märks data-innehall och lämnas. */
  var ATTR = ['placeholder', 'aria-label', 'title', 'alt', 'data-tip'];
  function hoppaOver(el) {
    return !el || el.closest && el.closest('script,style,textarea,[data-innehall],[translate="no"]');
  }
  function gaIgenom(rot) {
    if (!rot) return;
    if (rot.nodeType === 3) {
      if (!hoppaOver(rot.parentElement)) { var v = oversatt(rot.nodeValue); if (v !== rot.nodeValue) rot.nodeValue = v; }
      return;
    }
    if (rot.nodeType !== 1 || hoppaOver(rot)) return;
    var w = document.createTreeWalker(rot, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    var n = rot;
    do {
      if (n.nodeType === 3) {
        if (!hoppaOver(n.parentElement)) { var t = oversatt(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
      } else if (n.nodeType === 1) {
        for (var i = 0; i < ATTR.length; i++) {
          var a = n.getAttribute(ATTR[i]);
          if (a) { var b = oversatt(a); if (b !== a) n.setAttribute(ATTR[i], b); }
        }
        if ((n.tagName === 'INPUT') && (n.type === 'submit' || n.type === 'button') && n.value) n.value = oversatt(n.value);
      }
    } while ((n = w.nextNode()));
  }
  window.oversattDom = gaIgenom;
  var obs = new MutationObserver(function (lista) {
    for (var i = 0; i < lista.length; i++) {
      var m = lista[i];
      if (m.type === 'characterData') gaIgenom(m.target);
      else if (m.type === 'attributes') { var av = m.target.getAttribute(m.attributeName); if (av && !hoppaOver(m.target)) { var bv = oversatt(av); if (bv !== av) m.target.setAttribute(m.attributeName, bv); } }
      for (var j = 0; j < m.addedNodes.length; j++) gaIgenom(m.addedNodes[j]);
    }
  });
  function start() {
    document.title = oversatt(document.title);
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', oversatt(md.getAttribute('content') || ''));
    gaIgenom(document.body);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
