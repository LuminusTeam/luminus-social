/* Vreta Sound System – bilden till musiken (Mattias 2026-12-24 kl. 14.10–14.20): en panel i spelaren där Patchwerk
   ritar en bild som följer sången i realtid, med helskärm och visning på Apple TV genom skärmdubblering.
   Automatisera låter regissören (bild-regi.js) styra allt efter sångens stämning, stil, typ, styrka, text och arrangemang.
   Avstängt väljer besökaren modul själv: Elements (Eld, Vatten, Jord, Luft) eller Epic Waters med elva havsscener.
   Bildmotorn hämtas först när panelen öppnas. Patchwerk är gjort av Anders Bjarby (MIT), se patchwerk/KALLA.md.
   Samma skript går på huvudsidan och på skivornas och sångernas egna sidor (Mattias 2026-12-24 kl. 15.31): en källa (K)
   säger vilket ljud som spelar och vilken sång det är. Hela redigeraren ligger på /patchwerk.
   AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI */
(function(){
  "use strict";
  var en = /^en/i.test(document.documentElement.lang || "");
  var $ = function(s, r){ return (r || document).querySelector(s); };

  /* ---- källan: var ljudet finns och vilken sång som spelar ----
     ljud() → det ljudelement som spelar (eller null), nyckel() → sångens filnamn ("" när inget är valt),
     lat() → löfte om sångens uppgifter, faste(knapp) → sätter knappen på sidan. */
  var K = null;
  function uppgifter(T, i, grid){
    var a = T.ALBUMS.find(function(x){ return x.tracks.indexOf(i) > -1; }) || {};
    return {titel: T.SONGS[i][0], fil: T.FILES[i], url: "/audio/" + T.FILES[i], bpm: T.SONGS[i][1], version: T.SONGS[i][3], band: a.band || "Solvarv", album: a,
      lyr: (T.LYR && T.LYR[i]) || [], sprak: en ? "en" : "sv", grid: (grid || [])[i] || null};
  }
  if(typeof audio !== "undefined" && typeof SONGS !== "undefined" && typeof FILES !== "undefined" && $("#now")){
    /* huvudsidan: sidans egen spelare och dess tabeller */
    K = {
      ljud: function(){ return audio; },
      nyckel: function(){ return cur >= 0 && FILES[cur] ? FILES[cur] : ""; },
      lat: function(){ return Promise.resolve(cur >= 0 && SONGS[cur] ? uppgifter({SONGS: SONGS, FILES: FILES, ALBUMS: ALBUMS, LYR: typeof LYR !== "undefined" ? LYR : null}, cur, window.GRID) : null); },
      faste: function(knapp){ var nu = $("#now"); nu.insertBefore(knapp, $("#pl", nu) || $("#nx", nu)); },
      lyssna: function(f){ document.addEventListener("vss-spelare", f); }
    };
  } else if($(".lp-ljud")){
    /* skivornas och sångernas sidor: ljudet är skivsidans spelare (landning.js, window.vssLjud) eller sidans egen <audio>.
       Sångens uppgifter (text, tempo, färger) läses ur huvudsidans tabeller, som hämtas först när bilden öppnas. */
    var senast = null, tabeller = null;
    var tabell = function(html, namn){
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
    };
    var hamtaTabeller = function(){
      if(!tabeller) tabeller = fetch("/vreta-sound-system/" + (en ? "en/" : "")).then(function(r){ if(!r.ok) throw new Error("HTTP " + r.status); return r.text(); }).then(function(h){
        return {SONGS: tabell(h, "SONGS"), FILES: tabell(h, "FILES"), ALBUMS: tabell(h, "ALBUMS"), LYR: tabell(h, "LYR")};
      }).catch(function(e){ tabeller = null; throw e; });
      return tabeller;
    };
    K = {
      ljud: function(){ return window.vssLjud || senast || $("audio.lp-ljud"); },
      nyckel: function(){ var l = K.ljud(), src = l && (l.currentSrc || l.getAttribute("src")) || ""; var m = /\/audio\/([^/?#]+\.mp3)/.exec(src); return m ? decodeURIComponent(m[1]) : ""; },
      lat: function(){ var fil = K.nyckel(); if(!fil) return Promise.resolve(null); return hamtaTabeller().then(function(T){ var i = T.FILES.indexOf(fil); return i < 0 ? null : uppgifter(T, i, window.GRID); }); },
      faste: function(knapp){ knapp.classList.add("fri"); document.body.appendChild(knapp); document.documentElement.classList.add("bild-fri"); },
      lyssna: function(f){
        ["play", "pause", "loadstart", "emptied"].forEach(function(h){
          document.addEventListener(h, function(e){ if(e.target && e.target.matches && e.target.matches("audio.lp-ljud")){ if(h === "play") senast = e.target; f(); } }, true);
          if(window.vssLjud) window.vssLjud.addEventListener(h, f);
        });
      }
    };
  }
  if(!K) return;
  var AI = "Direction, Ideas, text and design by MS, editing and generation by AI";
  var T = en
    ? {knapp: "Show the picture to the music", stang: "Close the picture", panel: "The picture to the music", auto: "Automate", ny: "New take", hel: "Full screen", lamna: "Leave full screen",
       spela: "Play a song and the picture wakes.", laddar: "Listening through the song …", utanljud: "Could not listen through the song, so the picture runs without its details.", webgl: "The picture needs WebGL 2, which this browser does not offer.", fel: "The picture stopped: ",
       stamning: "Mood", stil: "Style", element: "Module", del: "Part", styrka: "Intensity", modul: "Module", scen: "Scene", lugn: "A calm picture, since your device asks for less motion.",
       tv: "Show on Apple TV", tvtext: "Apple TV has no web browser, so the picture is sent there by screen mirroring. Open full screen here, then choose Screen Mirroring in Control Centre (iPhone, iPad) or in the menu bar (Mac) and pick your Apple TV. The sound follows along.",
       red: "Open the whole Patchwerk editor", kalla: "Picture: ", av: " by Anders Bjarby (MIT). Elements and Epic Waters are additions made for Vreta Sound System.",
       delar: {intro: "Intro", vers: "Verse", refrang: "Chorus", bro: "Bridge", dub: "Dub break", solo: "Solo", kor: "Choir", outro: "Outro"}, solvarv: "Solvarv"}
    : {knapp: "Visa bilden till musiken", stang: "Stäng bilden", panel: "Bilden till musiken", auto: "Automatisera", ny: "Ny tolkning", hel: "Helskärm", lamna: "Lämna helskärm",
       spela: "Spela en sång så vaknar bilden.", laddar: "Lyssnar igenom sången …", utanljud: "Sången gick inte att lyssna igenom, så bilden går utan dess detaljer.", webgl: "Bilden behöver WebGL 2, som den här webbläsaren inte har.", fel: "Bilden stannade: ",
       stamning: "Stämning", stil: "Stil", element: "Modul", del: "Del", styrka: "Styrka", modul: "Modul", scen: "Scen", lugn: "Lugn bild, eftersom din enhet ber om mindre rörelse.",
       tv: "Visa på Apple TV", tvtext: "Apple TV har ingen webbläsare, så bilden skickas dit med skärmdubblering. Öppna helskärm här och välj sedan Skärmdubblering i Kontrollcenter (iPhone, iPad) eller i menyraden (Mac) och din Apple TV. Ljudet följer med.",
       red: "Öppna hela Patchwerk-redigeraren", kalla: "Bild: ", av: " av Anders Bjarby (MIT). Elements och Epic Waters är tillägg gjorda för Vreta Sound System.",
       delar: {intro: "Intro", vers: "Vers", refrang: "Refräng", bro: "Brygga", dub: "Dubpaus", solo: "Solo", kor: "Kör", outro: "Outro"}, solvarv: "Solvarv"};
  var IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
  var lugn = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ---- knappen i spelaren och panelen ---- */
  /* motorn läser ljudets klocka genom källan, så att den följer med när sidan byter ljudelement */
  var klocka = {
    get currentTime(){ var l = K.ljud(); return l ? l.currentTime : 0; },
    get paused(){ var l = K.ljud(); return !l || l.paused; },
    get playbackRate(){ var l = K.ljud(); return l ? l.playbackRate : 1; }
  };
  var knapp = document.createElement("button");
  knapp.type = "button"; knapp.className = "bildknapp"; knapp.id = "bildknapp"; knapp.innerHTML = IKON;
  knapp.setAttribute("aria-label", T.knapp); knapp.setAttribute("aria-expanded", "false"); knapp.setAttribute("aria-controls", "bildpanel");
  K.faste(knapp);
  var panel = document.createElement("aside"); panel.className = "bildpanel"; panel.id = "bildpanel"; panel.hidden = true; panel.setAttribute("aria-label", T.panel);
  panel.innerHTML = '<div class="bp-scen"><canvas aria-hidden="true"></canvas><div class="bp-titel" aria-hidden="true"><b></b><span></span></div>'
    + '<p class="bp-besked" role="status"></p><button type="button" class="bp-ut" data-bp="hel" aria-label="' + T.lamna + '">×</button><small class="bp-ai">' + AI + '</small></div>'
    + '<div class="bp-rad"><button type="button" class="bp-auto" data-bp="auto" aria-pressed="true">' + T.auto + '</button>'
    + '<button type="button" data-bp="ny">' + T.ny + '</button><button type="button" data-bp="hel">' + T.hel + '</button>'
    + '<button type="button" class="bp-stang" data-bp="stang" aria-label="' + T.stang + '">×</button></div>'
    + '<p class="bp-las"></p>'
    + '<div class="bp-egen" hidden><div class="bp-val" role="group" aria-label="' + T.modul + '"></div>'
    + '<label class="bp-hav" hidden><span>' + T.scen + '</span><select></select></label><div class="bp-reglage"></div></div>'
    + '<label class="bp-styrka"><span>' + T.styrka + '</span><input type="range" min="0" max="100" value="60"></label>'
    + (lugn ? '<p class="bp-not">' + T.lugn + '</p>' : '')
    + '<details class="bp-tv"><summary>' + T.tv + '</summary><p>' + T.tvtext + '</p></details>'
    + '<p class="bp-kalla">' + T.kalla + '<a href="https://github.com/fltman/patchwerk" rel="noopener" target="_blank">Patchwerk</a>' + T.av + ' <a class="bp-red" href="' + (location.hostname === "vretasound.com" ? "/patchwerk" : "/vreta-sound-system/patchwerk") + '">' + T.red + '</a></p>';
  document.body.appendChild(panel);
  var scen = $(".bp-scen", panel), canvas = $("canvas", panel), besked = $(".bp-besked", panel), las = $(".bp-las", panel);
  var egen = $(".bp-egen", panel), val = $(".bp-val", panel), havVal = $(".bp-hav", panel), reglage = $(".bp-reglage", panel);

  var motor = null, modul = null, laddas = null, visad = null, startfel = "", spelas = "";
  function hamtaMotor(){
    if(laddas) return laddas;
    /* tonarten ligger i mixerns mätningar; saknas de går bilden ändå */
    var grid = window.GRID ? Promise.resolve() : new Promise(function(ok){ var s = document.createElement("script"); s.src = "/vreta-sound-system/mixer/grid.js"; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
    laddas = Promise.all([import("/vreta-sound-system/bild-motor.js"), grid]).then(function(r){
      modul = r[0];
      try { motor = modul.skapa({canvas: canvas, audio: klocka, lugn: lugn, vidAndring: skriv}); }
      catch(e){ startfel = T.webgl; besked.textContent = startfel; besked.hidden = false; motor = null; return null; }   // utan WebGL 2 är det ingen idé att försöka igen
      byggVal(); matt(); return motor;
    }).catch(function(e){ laddas = null; besked.textContent = T.fel + (e && e.message || e); besked.hidden = false; return null; });   // hämtningen får försökas igen nästa gång
    return laddas;
  }
  function folj(){
    if(!motor || panel.hidden) return;
    var nyckel = K.nyckel();
    if(nyckel !== visad){
      visad = nyckel; spelas = nyckel;
      K.lat().then(function(l){
        if(visad !== nyckel) return;   // sången hann bytas medan uppgifterna hämtades
        if(!l) spelas = "";
        motor.laddaLat(l);
        $(".bp-titel b", panel).textContent = l ? l.titel : ""; $(".bp-titel span", panel).textContent = l ? l.band : "";
        var t = $(".bp-titel", panel); t.classList.remove("visa"); if(l){ void t.offsetWidth; t.classList.add("visa"); }
        if(!egen.hidden) ritaReglage();
        skriv();
      }).catch(function(e){
        /* sångens uppgifter gick inte att hämta: säg det, och försök igen nästa gång något händer i spelaren */
        if(visad !== nyckel) return;
        visad = null; spelas = ""; motor.laddaLat(null);
        besked.textContent = T.fel + (e && e.message || e); besked.hidden = false; las.textContent = "";
      });
      return;
    }
    skriv();
  }
  /* raden som säger vad regissören har läst ut ur sången */
  function skriv(){
    if(!motor) return;
    var L = motor.lage(), p = L.profil;
    if(L.fel){ besked.textContent = T.fel + L.fel; besked.hidden = false; return; }
    besked.textContent = !spelas ? T.spela : L.laddar ? T.laddar : L.analysfel ? T.utanljud : ""; besked.hidden = !besked.textContent;
    besked.classList.toggle("bp-kort", !!L.analysfel && !L.laddar && !!spelas);
    if(!p || !spelas){ las.textContent = ""; return; }
    var R = modul.regi, namn = L.element ? R.NAMN[L.element][en ? 1 : 0] + (L.element === "hav" ? ": " + (en ? R.SEA : R.HAV)[L.havScen] : "") : "";
    var delar = [T.stamning + ": " + R.stamning(p, en), T.stil + ": " + (en ? p.style : p.stil) + (p.tonart ? ", " + (en ? p.key : p.tonart) : ""), T.element + ": " + namn];
    if(L.auto && L.handelse && L.analyserad) delar.push(T.del + ": " + (T.delar[L.handelse.del] || L.handelse.del));
    var text = delar.join(" · "); if(las.textContent !== text) las.textContent = text;
  }

  /* ---- manuellt läge: modul, havsscen, elementets egna reglage ---- */
  var valt = "eld";
  function byggVal(){
    var R = modul.regi;
    ["eld", "vatten", "jord", "luft", "hav"].forEach(function(el){
      var b = document.createElement("button"); b.type = "button"; b.dataset.el = el; b.textContent = R.NAMN[el][en ? 1 : 0]; b.setAttribute("aria-pressed", el === valt); val.appendChild(b);
    });
    var sel = $("select", havVal); (en ? R.SEA : R.HAV).forEach(function(n, i){ var o = document.createElement("option"); o.value = i; o.textContent = n; sel.appendChild(o); });
    sel.addEventListener("change", function(){ motor.sattManuell("hav", +sel.value); ritaReglage(); });
  }
  function ritaReglage(){
    var R = modul.regi.REGLAGE[valt]; reglage.textContent = "";
    havVal.hidden = valt !== "hav";
    R.reglage.forEach(function(r){
      var l = document.createElement("label"), s = document.createElement("span"), i = document.createElement("input");
      s.textContent = r[en ? 2 : 1]; i.type = "range"; i.min = 0; i.max = 100; i.value = Math.round(100 * motor.reglage(r[0])); i.dataset.namn = r[0];
      l.appendChild(s); l.appendChild(i); reglage.appendChild(l);
    });
    var b = document.createElement("button"); b.type = "button"; b.className = "bp-sla"; b.dataset.sla = R.sla[0]; b.textContent = R.sla[en ? 2 : 1]; reglage.appendChild(b);
  }
  val.addEventListener("click", function(e){
    var b = e.target.closest("[data-el]"); if(!b || !motor) return;
    valt = b.dataset.el; [].forEach.call(val.children, function(x){ x.setAttribute("aria-pressed", x === b); });
    motor.sattManuell(valt, valt === "hav" ? +$("select", havVal).value : undefined); ritaReglage();
  });
  reglage.addEventListener("input", function(e){ if(e.target.dataset.namn && motor) motor.sattReglage(e.target.dataset.namn, e.target.value / 100); });
  reglage.addEventListener("click", function(e){ var b = e.target.closest("[data-sla]"); if(b && motor) motor.sla(b.dataset.sla); });
  $(".bp-styrka input", panel).addEventListener("input", function(e){ if(motor) motor.sattStyrka(0.3 + 1.2 * e.target.value / 100); });

  /* ---- öppna, stänga, helskärm ---- */
  function oppna(pa){
    panel.hidden = !pa; knapp.setAttribute("aria-expanded", pa); knapp.setAttribute("aria-label", pa ? T.stang : T.knapp);
    document.documentElement.classList.toggle("bild-oppen", pa);
    if(pa){
      besked.textContent = startfel || T.laddar; besked.hidden = false;
      hamtaMotor().then(function(m){ if(!m || panel.hidden) return; visad = null; folj(); m.start(); });
      $(".bp-auto", panel).focus({preventScroll: true});
    } else { if(helt()) lamnaHel(); if(motor) motor.stopp(); knapp.focus({preventScroll: true}); }
  }
  knapp.addEventListener("click", function(e){ e.stopPropagation(); oppna(panel.hidden); });
  var helt = function(){ return document.fullscreenElement === scen || document.webkitFullscreenElement === scen || document.documentElement.classList.contains("bild-fyll"); };
  var vaken = null;
  function hel(){
    if(helt()) return lamnaHel();
    var be = scen.requestFullscreen || scen.webkitRequestFullscreen;
    /* iPhone har ingen helskärm för annat än video: där fyller bilden fönstret i stället */
    var fyll = function(){ document.documentElement.classList.add("bild-fyll"); efterHel(); };
    if(be){ try { var p = be.call(scen); if(p && p.catch) p.catch(fyll); } catch(e){ fyll(); } } else fyll();
  }
  function lamnaHel(){
    document.documentElement.classList.remove("bild-fyll");
    var ut = document.exitFullscreen || document.webkitExitFullscreen;
    if((document.fullscreenElement || document.webkitFullscreenElement) && ut) ut.call(document);
    efterHel();
  }
  function efterHel(){
    var pa = helt(), var_ = scen.classList.contains("hel"); scen.classList.toggle("hel", pa); matt();
    if(pa && !var_){ scen.classList.add("ror"); $(".bp-ut", panel).focus({preventScroll: true}); }
    if(!pa && var_ && !panel.hidden) $('.bp-rad [data-bp="hel"]', panel).focus({preventScroll: true});
    hallVaken();
  }
  /* skärmen får inte somna mitt i en visning. Webbläsaren släpper låset när fliken göms, så det tas om när den visas igen */
  var begard = false;
  function hallVaken(){
    var pa = helt() && !document.hidden;
    if(pa && navigator.wakeLock && !vaken && !begard){
      begard = true;
      navigator.wakeLock.request("screen").then(function(l){
        begard = false;
        if(!helt()){ l.release().catch(function(){}); return; }
        vaken = l; l.addEventListener("release", function(){ if(vaken === l) vaken = null; });
      }).catch(function(){ begard = false; });
    }
    if(!helt() && vaken){ vaken.release().catch(function(){}); vaken = null; }
  }
  document.addEventListener("visibilitychange", hallVaken);
  document.addEventListener("fullscreenchange", efterHel); document.addEventListener("webkitfullscreenchange", efterHel);
  /* i helskärm syns krysset bara när något rör sig */
  var vila = 0;
  function ror(){ scen.classList.add("ror"); clearTimeout(vila); vila = setTimeout(function(){ scen.classList.remove("ror"); }, 4000); }
  scen.addEventListener("pointermove", ror); scen.addEventListener("pointerdown", ror); scen.addEventListener("keydown", ror);
  panel.addEventListener("click", function(e){
    var b = e.target.closest("[data-bp]"); if(!b) return;
    var v = b.dataset.bp;
    if(v === "stang") oppna(false);
    else if(v === "hel") hel();
    else if(!motor) return;
    else if(v === "ny") motor.nyTolkning();
    else if(v === "auto"){
      var pa = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", pa);
      egen.hidden = pa; $('[data-bp="ny"]', panel).disabled = !pa;
      if(!pa) motor.sattManuell(valt, +$("select", havVal).value);
      motor.sattAuto(pa); if(!pa) ritaReglage();
    }
  });
  /* Escape stänger det som ligger överst först. De andra lagren stänger sig själva i samma tryck, så vad som var öppet läses
     innan de hinner göra det (som i spelare.js) */
  var annatOppet = false;
  document.addEventListener("keydown", function(e){ if(e.key === "Escape") annatOppet = !!($(".hall-meny:not([hidden])") || $("#tempo.open") || ($("#spanel") && !$("#spanel").hidden)); }, true);
  document.addEventListener("keydown", function(e){
    if(e.key !== "Escape" || panel.hidden) return;
    if(document.documentElement.classList.contains("bild-fyll")) lamnaHel();
    else if(!helt() && !annatOppet) oppna(false);
  });

  /* bilden ritas i den storlek den visas, högst full HD (1280 på telefon) */
  function matt(){
    if(!motor) return;
    var r = scen.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), tak = matchMedia("(pointer:coarse)").matches ? 1280 : 1920;
    var b = Math.max(320, r.width * dpr), h = Math.max(180, r.height * dpr), k = Math.min(1, tak / Math.max(b, h));
    motor.storlek(Math.round(b * k), Math.round(h * k));
  }
  if(window.ResizeObserver) new ResizeObserver(matt).observe(scen); else window.addEventListener("resize", matt);
  K.lyssna(folj);
  document.documentElement.classList.add("bild-pa");
})();
