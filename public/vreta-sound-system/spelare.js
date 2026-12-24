/* Vreta Sound System – spelsymbol vid varje låt, kontroller under låten som spelas och en utfällbar panel med
   spellista och uppspelning (Mattias 2026-12-24 kl. 07.29). Bygger på huvudsidans egen spelare (audio, play, ko, cur, mark)
   och ändrar inte hur ett tryck på raden fungerar: en gång lägger i kön, två gånger spelar.
   AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI */
(function(){
  "use strict";
  if(typeof audio === "undefined" || typeof play !== "function" || typeof SONGS === "undefined") return;
  var en = /^en/i.test(document.documentElement.lang || "");
  var T = en
    ? {panel: "Playlist and playback", oppna: "Open the playlist", stang: "Close the playlist", nu: "Playing now", paus: "Paused", inget: "Nothing is playing", spela: "Play", pausa: "Pause",
       forra: "Previous song", nasta: "Next song", plats: "Position in the song", tempo: "Tempo", ko: "Queue", tom: "The queue is empty. Tap a song once to add it here.", tomKo: "Clear the queue",
       harnast: "Up next", bort: "Remove from the queue: ", spelaNu: "Play now: ", kontroller: "Playback: ", tomd: "The queue is cleared", solvarv: "Solvarv"}
    : {panel: "Spellista och uppspelning", oppna: "Öppna spellistan", stang: "Stäng spellistan", nu: "Spelas nu", paus: "Pausad", inget: "Inget spelas", spela: "Spela", pausa: "Pausa",
       forra: "Föregående sång", nasta: "Nästa sång", plats: "Plats i sången", tempo: "Tempo", ko: "Kö", tom: "Kön är tom. Tryck en gång på en sång för att lägga den här.", tomKo: "Töm kön",
       harnast: "Härnäst", bort: "Ta bort ur kön: ", spelaNu: "Spela nu: ", kontroller: "Uppspelning: ", tomd: "Kön är tömd", solvarv: "Solvarv"};
  var IKON = {
    spela: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pausa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    forra: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
    nasta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
    lista: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h12v2H4zM4 11h12v2H4zM4 16h8v2H4zM18 11v6.2a2.5 2.5 0 1 0 2 2.4V13h2v-2z"/></svg>'
  };
  var $ = function(s, r){ return (r || document).querySelector(s); };
  var tid = function(s){ return isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00"; };
  var album = function(i){ return ALBUMS.find(function(a){ return a.tracks.indexOf(i) > -1; }); };
  var info = function(i){ var a = album(i); return (a ? a.name + " · " : "") + (a && a.band ? a.band : T.solvarv); };

  /* spela direkt, som två tryck på raden */
  function direkt(i){
    clearTimeout(tryckT); tryckT = 0;
    cancelAnimationFrame(fadeRaf); audio.muted = false; audio.volume = 1;
    play(i);
  }
  var spelaPaus = function(){ cancelAnimationFrame(fadeRaf); audio.muted = false; audio.volume = 1; $("#pp").click(); };
  var gaNasta = function(){ $("#nx").click(); };
  /* föregående: börjar om sången om den har gått mer än tre sekunder, annars den som spelades före */
  var historia = [], senast = -1, bakat = false, hordes = false;   // hordes: sången har faktiskt spelat, inte bara legat redo
  audio.addEventListener("playing", function(){ hordes = true; });
  function gaForra(){
    if(cur < 0) return;
    if(audio.currentTime > 3 || !historia.length){ audio.currentTime = 0; return; }
    bakat = true; direkt(historia.pop());
  }

  /* ---- 4. spelsymbolen vid varje låt: ett tryck på den spelar låten direkt, eller pausar den som spelas */
  document.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest(".track.song[data-i] .art"); if(!a) return;
    e.preventDefault(); e.stopPropagation();
    if(Date.now() < sparr) return;
    var i = +a.closest(".track.song").dataset.i;
    if(i === cur) spelaPaus(); else { sparr = Date.now() + 500; direkt(i); }
  }, true);
  /* två snabba tryck på symbolen ska spela, inte spela och sedan pausa. Kontrollerna flyttar sig dessutom när låten
     byts, så det andra trycket kan hamna på en annan rad eller på kontrollerna: en halv sekund tas inget sådant tryck emot */
  var sparr = 0;
  document.addEventListener("click", function(e){
    if(Date.now() >= sparr || !e.target.closest) return;
    if(e.target.closest(".track.song[data-i] .art")) return;   // sköts ovan
    if(e.target.closest(".track.song[data-i], .radspelare")){ e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ---- 5. kontroller under låten som spelas */
  var rad = document.createElement("div"); rad.className = "radspelare"; rad.setAttribute("role", "group");
  rad.innerHTML = '<button type="button" data-rs="forra" aria-label="' + T.forra + '">' + IKON.forra + '</button>'
    + '<button type="button" class="rs-pp" data-rs="pp"></button>'
    + '<button type="button" data-rs="nasta" aria-label="' + T.nasta + '">' + IKON.nasta + '</button>'
    + '<input type="range" min="0" max="1000" step="1" value="0" aria-label="' + T.plats + '"><span class="rs-tid">0:00 / 0:00</span>';
  var radTid = $("input", rad), radText = $(".rs-tid", rad), radPp = $(".rs-pp", rad);

  /* ---- 2. panelen */
  var nu = $("#now"), knapp = document.createElement("button");
  knapp.type = "button"; knapp.className = "pl"; knapp.id = "pl"; knapp.innerHTML = IKON.lista;
  knapp.setAttribute("aria-label", T.oppna); knapp.setAttribute("aria-expanded", "false"); knapp.setAttribute("aria-controls", "spanel");
  nu.insertBefore(knapp, $("#nx"));
  var panel = document.createElement("aside"); panel.className = "spanel"; panel.id = "spanel"; panel.hidden = true; panel.setAttribute("aria-label", T.panel);
  panel.innerHTML = '<div class="sp-huvud"><div><p class="sp-eb"></p><p class="sp-titel">–</p><p class="sp-info"></p></div>'
    + '<button type="button" class="sp-stang" aria-label="' + T.stang + '">×</button></div>'
    + '<div class="sp-plats"><input type="range" min="0" max="1000" step="1" value="0" aria-label="' + T.plats + '"><span class="sp-tid">0:00 / 0:00</span></div>'
    + '<div class="sp-knappar"><button type="button" data-rs="forra" aria-label="' + T.forra + '">' + IKON.forra + '</button>'
    + '<button type="button" class="sp-pp" data-rs="pp"></button>'
    + '<button type="button" data-rs="nasta" aria-label="' + T.nasta + '">' + IKON.nasta + '</button>'
    + '<button type="button" class="sp-tempo" data-rs="tempo">' + T.tempo + '</button></div>'
    + '<div class="sp-rubrik"><h3>' + T.ko + '</h3><button type="button" class="sp-tomko" data-rs="tom">' + T.tomKo + '</button></div>'
    + '<ol class="sp-lista sp-ko"></ol><p class="sp-tom">' + T.tom + '</p>'
    + '<div class="sp-rubrik"><h3>' + T.harnast + '</h3></div><ol class="sp-lista sp-harnast"></ol>';
  document.body.appendChild(panel);
  var pTid = $(".sp-plats input", panel), pText = $(".sp-tid", panel), pPp = $(".sp-pp", panel);
  function oppna(pa){
    panel.hidden = !pa; knapp.setAttribute("aria-expanded", pa); knapp.setAttribute("aria-label", pa ? T.stang : T.oppna);
    document.documentElement.classList.toggle("spanel-oppen", pa);
    if(pa){ rita(); $(".sp-stang", panel).focus({preventScroll: true}); } else knapp.focus({preventScroll: true});
  }
  knapp.addEventListener("click", function(e){ e.stopPropagation(); oppna(panel.hidden); });
  /* Escape stänger det som ligger överst först: hållmenyn eller tempot, sedan panelen */
  var annatOppet = false;
  document.addEventListener("keydown", function(e){ if(e.key === "Escape") annatOppet = !!($(".hall-meny:not([hidden])") || $("#tempo.open")); }, true);
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !panel.hidden && !annatOppet) oppna(false); });

  function radHTML(i, iKo){
    var t = SONGS[i][0], li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.className = "sp-lat"; b.dataset.spela = i; b.setAttribute("aria-label", T.spelaNu + t);
    var s1 = document.createElement("span"); s1.className = "sp-lt"; s1.textContent = t;
    var s2 = document.createElement("span"); s2.className = "sp-li"; s2.textContent = info(i) + " · " + SONGS[i][2];
    b.appendChild(s1); b.appendChild(s2); li.appendChild(b);
    if(iKo){ var x = document.createElement("button"); x.type = "button"; x.className = "sp-bort"; x.dataset.bort = i; x.textContent = "×"; x.setAttribute("aria-label", T.bort + t); li.appendChild(x); }
    return li;
  }
  function harnast(){
    var ut = [], n = ORDER.indexOf(cur);
    for(var k = 1; k <= ORDER.length && ut.length < 6; k++){ var i = ORDER[(n + k + ORDER.length) % ORDER.length]; if(ko.indexOf(i) < 0 && i !== cur) ut.push(i); }
    return ut;
  }
  var ritadKo = "", ritadNast = "";
  function rita(){
    var spelar = cur >= 0 && !audio.paused, etikett = spelar ? T.pausa : T.spela, ikon = spelar ? IKON.pausa : IKON.spela;
    [radPp, pPp].forEach(function(b){ if(b.dataset.lage !== etikett){ b.dataset.lage = etikett; b.innerHTML = ikon; b.setAttribute("aria-label", etikett); } });
    /* kontrollerna flyttar till raden för låten som spelas; är skivan inte uppslagen visas de inte */
    var el = cur >= 0 ? document.querySelector('.track.song[data-i="' + cur + '"]') : null;
    if(el){ if(el.nextElementSibling !== rad) el.after(rad); rad.setAttribute("aria-label", T.kontroller + SONGS[cur][0]); }
    else if(rad.parentNode) rad.remove();
    if(panel.hidden) return;
    $(".sp-eb", panel).textContent = cur < 0 ? T.inget : spelar ? T.nu : T.paus;
    $(".sp-titel", panel).textContent = cur < 0 ? "–" : SONGS[cur][0];
    $(".sp-info", panel).textContent = cur < 0 ? "" : info(cur);
    var k = ko.join(","), h = harnast().join(",");
    if(k !== ritadKo){ ritadKo = k; var ol = $(".sp-ko", panel); ol.textContent = ""; ko.forEach(function(i){ ol.appendChild(radHTML(i, true)); }); }
    if(h !== ritadNast){ ritadNast = h; var ol2 = $(".sp-harnast", panel); ol2.textContent = ""; harnast().forEach(function(i){ ol2.appendChild(radHTML(i, false)); }); }
    $(".sp-tom", panel).hidden = ko.length > 0; $(".sp-tomko", panel).hidden = !ko.length;
  }
  function knappar(e){
    var b = e.target.closest("[data-rs], [data-spela], [data-bort]"); if(!b) return;
    if(b.dataset.spela){ direkt(+b.dataset.spela); return; }
    if(b.dataset.bort){ var n = ko.indexOf(+b.dataset.bort); if(n >= 0){ ko.splice(n, 1); mark(); } var kvar = $(".sp-ko .sp-bort", panel) || $(".sp-stang", panel); kvar.focus({preventScroll: true}); return; }
    var v = b.dataset.rs;
    if(v === "pp") spelaPaus(); else if(v === "nasta") gaNasta(); else if(v === "forra") gaForra();
    else if(v === "tom"){ ko.length = 0; mark(); if(typeof koSag === "function") koSag(T.tomd); $(".sp-stang", panel).focus({preventScroll: true}); }
    else if(v === "tempo"){
      /* på smal skärm fyller panelen bredden och skulle täcka tempot: panelen stängs först */
      if(matchMedia("(max-width:700px)").matches) oppna(false);
      setTimeout(function(){ $("#tb").click(); }, 0);
    }
  }
  rad.addEventListener("click", function(e){ e.stopPropagation(); knappar(e); });
  panel.addEventListener("click", function(e){ if(e.target.closest(".sp-stang")) return oppna(false); knappar(e); });
  [radTid, pTid].forEach(function(r){ r.addEventListener("input", function(){ if(audio.duration) audio.currentTime = audio.duration * r.value / 1000; }); });
  audio.addEventListener("timeupdate", function(){
    var v = audio.duration ? Math.round(1000 * audio.currentTime / audio.duration) : 0, t = tid(audio.currentTime) + " / " + tid(audio.duration);
    if(document.activeElement !== radTid) radTid.value = v; radText.textContent = t;
    if(!panel.hidden){ if(document.activeElement !== pTid) pTid.value = v; pText.textContent = t; }
  });
  /* huvudsidan säger till när något ändras (mark); historiken för föregående förs här */
  document.addEventListener("vss-spelare", function(){
    if(cur !== senast){ if(senast >= 0 && !bakat && hordes) historia.push(senast); if(historia.length > 50) historia.shift(); bakat = false; senast = cur; hordes = !audio.paused; }
    rita();
  });
  /* skivor som slås upp ritar om sina rader: då ska kontrollerna följa med */
  if(window.MutationObserver) new MutationObserver(function(m){ if(cur >= 0 && !rad.isConnected && m.some(function(x){ return x.addedNodes.length; })) rita(); }).observe($("main") || document.body, {childList: true, subtree: true});
  document.documentElement.classList.add("spelare-pa");
  senast = cur; rita();
})();
