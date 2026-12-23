/* Håll kvar på en låt, en skiva eller ett band: då kommer delning och sex emojier fram (Mattias 2026-12-23 kl. 23.38–23.40).
   Reaktionerna räknas för alla besökare. En reaktion per besökare och sak; besökaren är ett slumpat id som bara
   ligger i webbläsaren. Fungerar också med högerklick, med knappen vid varje rad och med tangentbordet.
   Utan skript eller utan nät finns sidan kvar som förut. AI-skapat (B-051).
   Direction, Ideas, text and design by MS, editing and generation by AI */
(function(){
  "use strict";
  var SB = "https://ckthqsrgoebmhgaoosjt.supabase.co/rest/v1/rpc/", NYCKEL = "sb_publishable_gYB-M_epE-BFWmA1JqkdtA_LssREoZL";
  var en = /^en/i.test(document.documentElement.lang || "");
  var EMOJI = [["alskar", "❤️", "Älskar", "Love"], ["diggar", "🕺", "Diggar", "Dig it"], ["tacksam", "🙏", "Tacksam", "Grateful"],
               ["overvaldigad", "🥹", "Överväldigad", "Overwhelmed"], ["upphetsad", "🤩", "Upphetsad", "Excited"], ["njuter", "😌", "Njuter", "Enjoying"]];
  var T = en
    ? {dela: "Share", reagera: "React", kopierad: "The link is copied", stang: "Close", oppna: "Share or react: ", vald: "Your reaction: ", borta: "Your reaction is removed", fel: "The reactions could not be reached. Sharing still works.",
       typ: {lat: "Song", skiva: "Album", band: "Band"}, antal: function(n){ return n === 1 ? "1 reaction" : n + " reactions"; }, hjalp: "Hold a song, an album or a band to share it or react."}
    : {dela: "Dela", reagera: "Reagera", kopierad: "Länken är kopierad", stang: "Stäng", oppna: "Dela eller reagera: ", vald: "Din reaktion: ", borta: "Din reaktion är borttagen", fel: "Reaktionerna gick inte att nå. Delningen fungerar ändå.",
       typ: {lat: "Sång", skiva: "Skiva", band: "Band"}, antal: function(n){ return n === 1 ? "1 reaktion" : n + " reaktioner"; }, hjalp: "Håll kvar på en sång, en skiva eller ett band för att dela eller reagera."};
  var BAS = "https://vretasound.com" + (en ? "/en" : "");
  var antal = {}, mina = {}, hamtat = false;
  try { mina = JSON.parse(localStorage.getItem("vss-reaktioner") || "{}") || {}; } catch (e) { mina = {}; }

  function besokare(){
    var id = null;
    try { id = localStorage.getItem("vss-besokare"); } catch (e) {}
    if(!/^[0-9a-f-]{36}$/.test(id || "")){
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, function(){ return (Math.random() * 16 | 0).toString(16); });
      try { localStorage.setItem("vss-besokare", id); } catch (e) {}
    }
    return id;
  }
  function rpc(namn, data){
    return fetch(SB + namn, {method: "POST", headers: {apikey: NYCKEL, "Content-Type": "application/json"}, body: JSON.stringify(data || {})})
      .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); });
  }
  function slug(n){ return n.normalize("NFKD").replace(/&/g, " ").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

  /* Vad pekar besökaren på? Landningssidorna säger det själva (data-hall), huvudsidan läses ur sin egen data. */
  function sak(el){
    if(!el || !el.closest || el.closest("audio, input, .hall-meny, .hall-knapp")) return null;
    var m = el.closest("[data-hall]");
    var lat = el.closest(".track.song[data-i]");
    if(lat && typeof FILES !== "undefined" && (!m || lat.contains(m) === false && m.contains(lat))){
      var i = +lat.dataset.i, a = ALBUMS.find(function(x){ return x.tracks.indexOf(i) > -1; });
      return {id: "lat:" + FILES[i].replace(/\.mp3$/, ""), titel: SONGS[i][0], el: lat,
              url: BAS + (a && a.singel ? "/lat/" + slug((typeof SV_TITLES !== "undefined" && SV_TITLES[i]) || SONGS[i][0])
                         : a && typeof LANDNING !== "undefined" && LANDNING.skiva[a.k] ? "/skiva/" + LANDNING.skiva[a.k] + "#lat-" + i : "/")};
    }
    if(m && m.matches(".lp-grid, .wrap") && !el.closest(".cover, h1, .eyebrow")) return null;
    if(m) return {id: m.dataset.hall, titel: m.dataset.hallTitel, url: m.dataset.hallUrl, el: m};
    if(typeof ALBUMS === "undefined") return null;
    var kar = el.closest(".kar-skiva[data-skiva]"), rad = el.closest(".skivrad[data-album]");
    var k = kar ? kar.dataset.skiva : (rad && el.closest(".rygg, .cover, .back-head, .ainfo h2, .ainfo h3, .ainfo .eyebrow") ? rad.dataset.album : null);
    if(k){
      var al = ALBUMS.find(function(x){ return x.k === k; });
      if(al) return {id: "skiva:" + k, titel: al.name, el: kar || el.closest(".rygg, .cover, .back-head, .ainfo h2, .ainfo h3, .ainfo .eyebrow"), url: BAS + (LANDNING.skiva[k] ? "/skiva/" + LANDNING.skiva[k] : "/")};
    }
    var b = el.closest(".bandrad[data-band]");
    if(b && typeof BANDS !== "undefined" && BANDS[b.dataset.band] && !el.closest(".people, .person, .skivrad, .panel a")){
      var bk = b.dataset.band;
      return {id: "band:" + bk, titel: BANDS[bk].name, el: b.firstElementChild || b, url: BAS + (LANDNING.band[bk] ? "/band/" + LANDNING.band[bk] : "/")};
    }
    return null;
  }

  /* ---- menyn */
  var meny = null, oppen = null, tillbaka = null, rost = null;
  function sag(t){ if(!rost){ rost = document.createElement("p"); rost.className = "hall-rost"; rost.setAttribute("role", "status"); document.body.appendChild(rost); } rost.textContent = ""; setTimeout(function(){ rost.textContent = t; }, 30); }
  function bygg(){
    meny = document.createElement("div"); meny.className = "hall-meny"; meny.hidden = true; meny.setAttribute("role", "dialog"); meny.setAttribute("aria-modal", "true"); meny.setAttribute("aria-labelledby", "hall-titel");
    meny.innerHTML = '<div class="hall-ruta"><p class="hall-typ"></p><p class="hall-titel" id="hall-titel"></p>'
      + '<div class="hall-emojier" role="group" aria-label="' + T.reagera + '">' + EMOJI.map(function(e){ return '<button type="button" class="hall-e" data-e="' + e[0] + '" aria-pressed="false"><span class="hall-tecken" aria-hidden="true">' + e[1] + '</span><span class="hall-namn">' + e[en ? 3 : 2] + '</span><span class="hall-n"></span></button>'; }).join("") + '</div>'
      + '<p class="hall-besked" aria-live="polite"></p>'
      + '<div class="hall-rad"><button type="button" class="hall-dela">' + T.dela + '</button><button type="button" class="hall-stang">' + T.stang + '</button></div></div>';
    document.body.appendChild(meny);
    meny.addEventListener("click", function(ev){
      if(ev.target === meny || ev.target.closest(".hall-stang")) return stang();
      var e = ev.target.closest(".hall-e"); if(e) return reagera(e.dataset.e);
      if(ev.target.closest(".hall-dela")) dela();
    });
    meny.addEventListener("keydown", function(ev){
      if(ev.key === "Escape"){ ev.preventDefault(); stang(); }
      if(ev.key === "Tab"){ var f = meny.querySelectorAll("button"), f0 = f[0], f1 = f[f.length - 1];
        if(ev.shiftKey && document.activeElement === f0){ ev.preventDefault(); f1.focus(); } else if(!ev.shiftKey && document.activeElement === f1){ ev.preventDefault(); f0.focus(); } }
    });
  }
  function rita(){
    if(!oppen) return;
    var a = antal[oppen.id] || {};
    [].forEach.call(meny.querySelectorAll(".hall-e"), function(b){
      var n = a[b.dataset.e] || 0, min = mina[oppen.id] === b.dataset.e, namn = b.querySelector(".hall-namn").textContent;
      b.setAttribute("aria-pressed", min); b.querySelector(".hall-n").textContent = n ? n : "";
      b.setAttribute("aria-label", namn + (n ? ", " + T.antal(n) : ""));
    });
  }
  function oppna(s, fran){
    if(!meny) bygg();
    oppen = s; tillbaka = fran || document.activeElement; vantaSlapp = nere;
    document.documentElement.classList.add("hall-oppen");
    meny.querySelector(".hall-typ").textContent = T.typ[s.id.split(":")[0]] || "";
    meny.querySelector(".hall-titel").textContent = s.titel;
    meny.querySelector(".hall-besked").textContent = "";
    meny.hidden = false; rita();
    meny.querySelector(".hall-e").focus({preventScroll: true});
    if(navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    hamta();
  }
  function stang(){
    if(!meny || meny.hidden) return; meny.hidden = true; oppen = null; document.documentElement.classList.remove("hall-oppen");
    var t = tillbaka && document.contains(tillbaka) ? tillbaka : null;
    if(t && !t.matches("a[href], button, [tabindex]")) t = (t.closest("li") || t).querySelector(".hall-knapp") || t.querySelector("a[href], button");
    if(t && t.focus) t.focus({preventScroll: true});
  }
  function reagera(e){
    var s = oppen; if(!s) return;
    rpc("vss_reagera", {p_sak: s.id, p_emoji: e, p_besokare: besokare()}).then(function(rader){
      var a = {}, min = null;
      rader.forEach(function(r){ if(r.emoji) a[r.emoji] = r.antal; min = r.min; });
      antal[s.id] = a; if(min) mina[s.id] = min; else delete mina[s.id];
      try { localStorage.setItem("vss-reaktioner", JSON.stringify(mina)); } catch (x) {}
      var namn = EMOJI.filter(function(x){ return x[0] === min; })[0];
      var besked = min ? T.vald + namn[1] + " " + namn[en ? 3 : 2] : T.borta;
      if(oppen === s){ rita(); meny.querySelector(".hall-besked").textContent = besked; } else sag(besked);
      marken();
    }).catch(function(){ if(oppen === s) meny.querySelector(".hall-besked").textContent = T.fel; });
  }
  function dela(){
    var s = oppen; if(!s) return;
    var data = {title: s.titel + " – Vreta Sound System", text: s.titel + " – Vreta Sound System", url: s.url};
    if(navigator.share){ navigator.share(data).catch(function(){}); return; }
    var klar = function(){ if(oppen === s) meny.querySelector(".hall-besked").textContent = T.kopierad + ": " + s.url; };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s.url).then(klar, function(){ window.prompt(T.dela, s.url); });
    else window.prompt(T.dela, s.url);
  }

  /* ---- antalen vid varje sak, och en knapp som öppnar menyn utan att hålla */
  function hamta(){
    return rpc("vss_reaktioner_antal").then(function(rader){
      var ny = {}; rader.forEach(function(r){ (ny[r.sak] = ny[r.sak] || {})[r.emoji] = r.antal; });
      antal = ny; hamtat = true; rita(); marken();
    }).catch(function(){ if(oppen && !hamtat) meny.querySelector(".hall-besked").textContent = T.fel; });
  }
  function marke(el){
    var s = sak(el); if(!s) return;
    /* skivans knapp sitter direkt under omslaget (Mattias 2026-12-24), låtens under raden, bandets vid rubriken */
    var under = el.matches(".cover"), fri = under || !el.closest("li.lp-lat, .tracks li"), li = fri ? el.parentNode : el.closest("li"), k = li.querySelector(":scope > .hall-knapp");
    if(!k){
      k = document.createElement("button"); k.type = "button"; k.className = "hall-knapp";
      k.addEventListener("click", function(ev){ ev.stopPropagation(); var nu = sak(el); if(nu) oppna(nu, k); });
      if(fri) k.classList.add("hall-fri");
      if(under){ k.classList.add("hall-under"); li.classList.add("hall-galler"); el.after(k); } else li.appendChild(k);
    }
    var a = antal[s.id] || {}, bitar = EMOJI.filter(function(e){ return a[e[0]]; }).map(function(e){ return e[1] + " " + a[e[0]]; });
    var summa = Object.keys(a).reduce(function(n, x){ return n + a[x]; }, 0);
    k.textContent = bitar.length ? bitar.join("  ") : "♡";
    k.classList.toggle("hall-har", !!bitar.length); k.classList.toggle("hall-min", !!mina[s.id]);
    k.setAttribute("aria-label", T.oppna + s.titel + (summa ? ", " + T.antal(summa) : ""));
  }
  var vantar = 0;
  function marken(){ clearTimeout(vantar); vantar = setTimeout(function(){ [].forEach.call(document.querySelectorAll(".track.song[data-i], li.lp-lat[data-hall], .lp-grid[data-hall] > .cover, .lp-hero .wrap[data-hall] h1, .skivrad[data-album] .front > .cover"), marke); }, 60); }

  /* ---- håll kvar, högerklick och tangent */
  var tid = 0, x0 = 0, y0 = 0, svalj = 0, nere = false, vantaSlapp = false, slappt = 0, finger = false;
  function slapp(){ clearTimeout(tid); tid = 0; }
  document.addEventListener("pointerdown", function(ev){
    if(ev.button) return;
    nere = true; finger = ev.pointerType !== "mouse";
    var s = sak(ev.target); slapp(); if(!s) return;
    x0 = ev.clientX; y0 = ev.clientY;
    tid = setTimeout(function(){ tid = 0; svalj = Date.now(); oppna(s, s.el); }, 550);
  }, true);
  document.addEventListener("pointermove", function(ev){ if(tid && (Math.abs(ev.clientX - x0) > 10 || Math.abs(ev.clientY - y0) > 10)) slapp(); }, true);
  ["pointerup", "pointercancel", "dragstart"].forEach(function(n){ document.addEventListener(n, slapp, true); });
  /* Menyn öppnas ofta under fingret. Den tar inte emot något tryck förrän fingret har släppts en gång (granskningen av PR 141). */
  ["pointerup", "pointercancel"].forEach(function(n){ document.addEventListener(n, function(){ nere = false; if(vantaSlapp){ vantaSlapp = false; slappt = Date.now(); } }, true); });
  /* bara sidans egen rullning avbryter; karusellen glider av sig själv och ska inte göra det */
  addEventListener("scroll", slapp, {passive: true});
  /* trycket som följer på ett långt håll ska inte också spela låten eller följa länken */
  document.addEventListener("click", function(ev){
    if(vantaSlapp || Date.now() - slappt < 400){ ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    if(Date.now() - svalj < 700 && !ev.target.closest(".hall-meny")){ svalj = 0; ev.preventDefault(); ev.stopImmediatePropagation(); }
  }, true);
  document.addEventListener("contextmenu", function(ev){
    var s = sak(ev.target); if(!s) return;
    if(!finger && ev.target.closest("a[href]")) return;
    ev.preventDefault(); slapp();
    if(!meny || meny.hidden){ svalj = Date.now(); oppna(s, s.el); }
  });

  document.documentElement.classList.add("hall-pa");
  if(window.MutationObserver) new MutationObserver(function(m){ if(m.some(function(x){ return x.addedNodes.length && !(x.target.closest && x.target.closest(".hall-meny")) && !(x.target.classList && x.target.classList.contains("hall-knapp")); })) marken(); }).observe(document.body, {childList: true, subtree: true});
  marken(); hamta();
  window.VSS_HALL = {emoji: EMOJI.map(function(e){ return e[0]; }), sak: sak, oppna: oppna, hjalp: T.hjalp};
})();
