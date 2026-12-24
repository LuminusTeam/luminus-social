/* Vreta Sound System – tillägget som gör Patchwerk (Anders Bjarby, MIT) hemma på vretasound.com/patchwerk.
   Patchwerks egna filer är orörda; det här skriptet läses in före main.js och gör fyra saker:
   1. Stänger av det som kräver Patchwerks egen server (Soundwerk, Syphon/Spout/NDI, Quest), så att sidan inte ringer i onödan.
   2. Lägger till knappen Vreta: sajtens sånger att spela bilden till, och regissörens patch för sången (den som Automatisera
      använder i bilden till musiken), öppen att skruva på.
   3. Visar AI-assistenten och Live DJ bara i en webbläsare där sajtens ägare har sparat sin kod (Mattias 2026-12-24: "Alla,
      utan AI"). Koden skickas med frågorna, och det är servern (api/chat.js, api/decide.js) som avgör: knapparna är en
      bekvämlighet, inget lås. En felaktig kod visar knapparna men ger "for the owner" vid första frågan.
   4. Länkar hem och säger vems Patchwerk är.
   AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI */
(function(){
  "use strict";
  var KOD = "vss.patchwerk.kod";
  var las = function(k){ try { return localStorage.getItem(k) || ""; } catch(e){ return ""; } };

  /* 1. servern finns inte här: dessa tre uttag öppnas aldrig, och ingen försöker igen */
  var WS = window.WebSocket;
  function Tyst(){ this.readyState = 3; this.send = this.close = this.addEventListener = this.removeEventListener = function(){}; }
  window.WebSocket = function(url, protokoll){
    var vag = ""; try { vag = new URL(url, location.href).pathname; } catch(e){}
    if(/^\/api\/(live|out|quest)$/.test(vag)) return new Tyst();
    return protokoll === undefined ? new WS(url) : new WS(url, protokoll);
  };
  window.WebSocket.prototype = WS.prototype;
  ["CONNECTING", "OPEN", "CLOSING", "CLOSED"].forEach(function(n){ window.WebSocket[n] = WS[n]; });

  /* 3. ägarens kod följer med frågorna till assistenten och DJ:n */
  var hamta = window.fetch.bind(window);
  window.fetch = function(u, o){
    if(typeof u === "string" && /^\/api\/(chat|decide)$/.test(u) && las(KOD)){
      o = o || {}; o.headers = Object.assign({}, o.headers, {"x-patchwerk-kod": las(KOD)});
    }
    return hamta(u, o);
  };

  /* knapparna ✦ AI och ◉ DJ är dolda i vss.css tills klassen vss-agare sitter på sidan, alltså redan innan main.js har startat.
     Utan kod öppnar inte heller Patchwerks genväg ⌘K assistenten (webbläsarens egen Ctrl+K får vara ifred). */
  function agare(){ document.documentElement.classList.toggle("vss-agare", !!las(KOD)); }
  agare();
  document.addEventListener("keydown", function(e){ if(!las(KOD) && (e.metaKey || e.ctrlKey) && String(e.key).toLowerCase() === "k") e.stopImmediatePropagation(); }, true);

  var $ = function(s, r){ return (r || document).querySelector(s); };
  function el(tag, attr, text){ var e = document.createElement(tag); for(var k in attr || {}) e.setAttribute(k, attr[k]); if(text) e.textContent = text; return e; }

  /* en JSON-tabell ur huvudsidans skript: const NAMN = [...] */
  function tabell(html, namn){
    var js = html.slice(html.lastIndexOf("<script>")), m = js.indexOf("const " + namn + " = ");
    if(m < 0) throw new Error(namn + " saknas");
    var start = m + namn.length + 9, djup = 0, i = start, slut = js.length;
    for(; i < slut; i++){
      var c = js[i];
      if(c === '"'){ i++; while(i < slut && js[i] !== '"'){ if(js[i] === "\\") i++; i++; } }
      else if(c === "[" || c === "{") djup++;
      else if(c === "]" || c === "}"){ djup--; if(!djup) break; }
    }
    if(i >= slut) throw new Error(namn + " är avbruten");   // sidan kom inte hel: hellre ett fel än en slinga utan slut
    return JSON.parse(js.slice(start, i + 1));
  }
  var katalog = null;
  function hamtaKatalog(){
    if(katalog) return katalog;
    var grid = window.GRID ? Promise.resolve() : new Promise(function(ok){ var s = el("script", {src: "/vreta-sound-system/mixer/grid.js"}); s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
    katalog = Promise.all([hamta("/vreta-sound-system/").then(function(r){ if(!r.ok) throw new Error("HTTP " + r.status); return r.text(); }), grid]).then(function(r){
      return {SONGS: tabell(r[0], "SONGS"), FILES: tabell(r[0], "FILES"), LYR: tabell(r[0], "LYR"), ALBUMS: tabell(r[0], "ALBUMS")};
    }).catch(function(e){ katalog = null; throw e; });
    return katalog;
  }
  function lat(K, i){
    var a = K.ALBUMS.find(function(x){ return x.tracks.indexOf(i) > -1; }) || {};
    return {i: i, titel: K.SONGS[i][0], fil: K.FILES[i], bpm: K.SONGS[i][1], version: K.SONGS[i][3], band: a.band || "Solvarv", album: a, lyr: K.LYR[i] || [], sprak: "sv", grid: (window.GRID || [])[i] || null};
  }

  function start(){
    var topp = $("header.topbar"); if(!topp || !window.patchwerk) return;
    var vald = null;

    /* 4. hem och upphov */
    var hem = el("a", {href: location.hostname === "vretasound.com" ? "/" : "/vreta-sound-system/", class: "vss-hem", title: "Till Vreta Sound System"}, "← Vreta Sound System");
    topp.insertBefore(hem, topp.firstChild);

    /* 2. sajtens sånger */
    var knapp = el("button", {id: "vss-btn", class: "btn", type: "button", "aria-haspopup": "dialog", "aria-expanded": "false", title: "Play the picture to a song from Vreta Sound System"}, "♪ Vreta");
    topp.insertBefore(knapp, $("#add-btn", topp));
    var ruta = el("div", {id: "vss-ruta", class: "vss-ruta", role: "dialog", "aria-label": "Songs from Vreta Sound System", hidden: ""});
    ruta.innerHTML = '<div class="vss-huvud"><b>Vreta Sound System</b><button type="button" class="btn small" data-v="stang" aria-label="Close">✕</button></div>'
      + '<p class="vss-not">Pick a song. Patchwerk analyses it and plays the picture to it.</p><div class="vss-lista" role="list"></div>'
      + '<div class="vss-fot"><button type="button" class="btn" data-v="regi" disabled title="Open the patch the site\'s own director makes for this song, with Elements and Epic Waters, ready to edit">Director\'s patch for this song</button>'
      + '<button type="button" class="btn small" data-v="kod"></button></div>'
      + '<p class="vss-not">Patchwerk is made by <a href="https://github.com/fltman/patchwerk" target="_blank" rel="noopener">Anders Bjarby</a> (MIT). Elements and Epic Waters are additions made for Vreta Sound System. The music is AI-generated. Direction, Ideas, text and design by MS, editing and generation by AI</p>';
    document.body.appendChild(ruta);
    var lista = $(".vss-lista", ruta), regi = $('[data-v="regi"]', ruta), kodknapp = $('[data-v="kod"]', ruta);
    function oppna(pa){
      ruta.hidden = !pa; knapp.setAttribute("aria-expanded", pa);
      if(pa){ fyll(); $('[data-v="stang"]', ruta).focus(); } else knapp.focus();
    }
    knapp.addEventListener("click", function(){ oppna(ruta.hidden); });
    document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !ruta.hidden){ e.stopPropagation(); oppna(false); } }, true);
    var fylld = false;
    function fyll(){
      if(fylld) return; fylld = true;
      lista.textContent = "Loading the songs …";
      hamtaKatalog().then(function(K){
        lista.textContent = "";
        K.ALBUMS.forEach(function(a){
          if(!a.tracks.length) return;
          lista.appendChild(el("h3", {}, a.name + (a.band ? " · " + a.band : " · Solvarv")));
          a.tracks.forEach(function(i){
            var rad = el("div", {role: "listitem"}), b = el("button", {type: "button", class: "vss-lat", "data-i": i});
            b.appendChild(el("span", {}, K.SONGS[i][0])); b.appendChild(el("small", {}, K.SONGS[i][1] + " BPM · " + K.SONGS[i][2]));
            rad.appendChild(b); lista.appendChild(rad);
          });
        });
      }).catch(function(e){ fylld = false; lista.textContent = "The songs could not be loaded (" + (e && e.message || e) + ")."; });
    }
    lista.addEventListener("click", function(e){
      var b = e.target.closest(".vss-lat"); if(!b) return;
      hamtaKatalog().then(function(K){
        vald = lat(K, +b.dataset.i); regi.disabled = false;
        [].forEach.call(lista.querySelectorAll(".vss-lat"), function(x){ x.classList.toggle("vald", x === b); });
        window.patchwerk.loadTrackUrl("/audio/" + vald.fil, vald.titel);
      });
    });
    /* regissörens patch: samma som bilden till musiken bygger, lagd i rader och inläst i redigeraren (⌘Z tar tillbaka den förra) */
    function regipatch(){
      if(!vald) return;
      Promise.all([import("/vreta-sound-system/bild-regi.js"), import("/vreta-sound-system/patchwerk/graph/graph.js"), import("/vreta-sound-system/patchwerk/graph/layout.js")]).then(function(m){
        var R = m[0], g = new m[1].Graph(), bygge = R.byggPatch(R.profil(vald, 0));
        g.load(bygge.patch); m[2].flowRight(g);
        var pw = window.patchwerk;
        pw.graph.load(g.toJSON()); pw.graph.commit();
        requestAnimationFrame(function(){ pw.editor.frameAll(); });
        oppna(false);
      }).catch(function(e){ regi.textContent = "Could not build the patch: " + (e && e.message || e); });
    }

    /* 3. AI-assistenten och Live DJ: bara med ägarens kod */
    function visaAI(){
      var har = !!las(KOD);
      ["ai-btn", "dj-btn"].forEach(function(id){ var b = document.getElementById(id); if(b) b.hidden = !har; });
      agare();
      kodknapp.textContent = har ? "Owner: forget the AI code" : "Owner: unlock AI";
    }
    var dialog = el("dialog", {class: "vss-kod"});
    dialog.innerHTML = '<form method="dialog"><b>Owner code</b><label for="vss-kodfalt">The assistant and the Live DJ spend the site\'s AI credit, so they are for the owner. Enter the code set as PATCHWERK_KOD at Vercel (24 characters or more). It is kept in this browser only; the server checks it on every question.</label>'
      + '<input id="vss-kodfalt" type="password" autocomplete="off" required minlength="24"><div><button value="ok" class="btn accent">Save</button><button value="x" class="btn" formnovalidate>Cancel</button></div></form>';
    document.body.appendChild(dialog);
    dialog.addEventListener("close", function(){
      var falt = $("#vss-kodfalt", dialog);
      if(dialog.returnValue === "ok" && falt.value.trim().length >= 24){ try { localStorage.setItem(KOD, falt.value.trim()); } catch(e){} }
      falt.value = ""; dialog.returnValue = ""; visaAI();
    });
    ruta.addEventListener("click", function(e){
      var b = e.target.closest("[data-v]"); if(!b) return;
      if(b.dataset.v === "stang") oppna(false);
      else if(b.dataset.v === "regi") regipatch();
      else if(b.dataset.v === "kod"){
        if(las(KOD)){ try { localStorage.removeItem(KOD); } catch(e){} visaAI(); }
        else if(dialog.showModal){ dialog.returnValue = ""; dialog.showModal(); }   // Escape ska aldrig spara
      }
    });
    visaAI();
  }
  /* main.js är en modul och har satt window.patchwerk.loadTrackUrl när den är klar */
  var forsok = 0;
  (function vanta(){
    if(window.patchwerk && window.patchwerk.loadTrackUrl) return start();
    if(++forsok < 400) setTimeout(vanta, 50);
  })();
})();
