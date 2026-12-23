/* Vreta Sound System – skivornas egna sidor går att vända, som skivorna på huvudsidan (2026-12-23).
   Framsidan har omslaget och sångerna, baksidan medverkande och texterna. Utan skript står sidorna under varandra.
   Adressen #baksida öppnar skivan vänd, och en länk till en text (#text-…) vänder den också.
   AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI */
(function(){
  var al = document.querySelector(".lp-vand"); if(!al) return;
  var fram = al.querySelector(".front"), bak = al.querySelector(".back");
  var lugn = matchMedia("(prefers-reduced-motion: reduce)").matches;
  al.classList.add("kan-vandas");
  function vand(pa, fokus){
    al.classList.toggle("flipped", pa);
    bak.setAttribute("aria-hidden", !pa); fram.setAttribute("aria-hidden", pa);
    // den dolda sidan ska inte gå att nå med tangentbordet, och fokus följer med till den sida som syns
    bak.inert = !pa; fram.inert = pa;
    if(fokus){
      (pa ? bak.querySelector(".turn") : fram.querySelector(".cover")).focus({preventScroll: true});
      var topp = al.getBoundingClientRect().top;
      if(topp < 60 || topp > innerHeight * .5) al.scrollIntoView({behavior: lugn ? "auto" : "smooth", block: "start"});
    }
  }
  vand(false, false);
  al.addEventListener("click", function(e){ if(e.target.closest("[data-flip]")) vand(!al.classList.contains("flipped"), true); });
  function franAdress(){
    var h = location.hash.slice(1), mal = h && document.getElementById(h);
    if(!mal) return;
    var iBak = bak.contains(mal), iFram = fram.contains(mal);
    if(iBak !== al.classList.contains("flipped") && (iBak || iFram)) vand(iBak, false);
    if(iBak || iFram) mal.scrollIntoView({block: "start"});
  }
  addEventListener("hashchange", franAdress); franAdress();
})();

/* En spelare för hela sidan, med kö (Mattias 2026-12-23): ett tryck på en sång lägger den i kön, två tryck spelar den direkt.
   Utan skript har varje sång sin egen spelare. Med skript göms de, så att två sånger aldrig spelas samtidigt. */
(function(){
  var rader = [].slice.call(document.querySelectorAll(".lp-lat")).filter(function(li){ return li.querySelector(".lp-ljud") && li.querySelector(".lp-track"); });
  if(!rader.length) return;
  var en = /^en/i.test(document.documentElement.lang || "");
  var T = en
    ? {hjalp: "Tap a song once to add it to the queue. Tap twice to play it right away. Hold to share or react.", nu: "Playing now", paus: "Paused", ko: "In queue", spela: "Play", pausa: "Pause", nasta: "Next song", spelare: "Player", tid: "Position in the song",
       lagd: " added to the queue", bort: " removed from the queue", spelas: "Playing ", tom: "Nothing in the queue", iko: function(n){ return n === 1 ? "1 song in the queue" : n + " songs in the queue"; }, tang: " Shift and Enter plays it right away."}
    : {hjalp: "Tryck en gång på en sång för att lägga den i kön. Tryck två gånger för att spela den direkt. Håll kvar för att dela eller reagera.", nu: "Spelas nu", paus: "Pausad", ko: "I kö", spela: "Spela", pausa: "Pausa", nasta: "Nästa sång", spelare: "Spelare", tid: "Plats i sången",
       lagd: " ligger i kön", bort: " är borttagen ur kön", spelas: "Spelar ", tom: "Inget i kön", iko: function(n){ return n === 1 ? "1 sång i kön" : n + " sånger i kön"; }, tang: " Skift och Enter spelar den direkt."};
  var ljud = new Audio(); ljud.preload = "none";
  var lat = rader.map(function(li, n){
    var k = li.querySelector(".lp-track"), a = li.querySelector(".lp-ljud"), m = document.createElement("span");
    m.className = "lp-ko"; m.hidden = true; (li.querySelector(".lp-vem") || k.children[1]).after(m);
    k.setAttribute("role", "button"); k.tabIndex = 0; k.setAttribute("aria-describedby", "lp-kohjalp");
    return {li: li, k: k, m: m, src: a.getAttribute("src"), titel: li.querySelector(".tt").textContent};
  });
  var nu = -1, ko = [], vantar = null, vantarPa = -1;
  document.documentElement.classList.add("lp-spelare-pa");
  var hj = document.createElement("p"); hj.className = "lp-kohjalp"; hj.id = "lp-kohjalp"; hj.textContent = T.hjalp;
  rader[0].parentNode.before(hj);
  var rost = document.createElement("p"); rost.className = "lp-rost"; rost.setAttribute("role", "status"); document.body.appendChild(rost);
  var bar = document.createElement("div"); bar.className = "lp-spelare"; bar.hidden = true; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", T.spelare);
  bar.innerHTML = '<button type="button" class="lp-sp-knapp" data-sp="spela"></button><div class="lp-sp-text"><b></b><span></span></div>'
    + '<button type="button" class="lp-sp-knapp lp-sp-nasta" data-sp="nasta" aria-label="' + T.nasta + '">›</button>'
    + '<input class="lp-sp-tid" type="range" min="0" max="1000" value="0" step="1" aria-label="' + T.tid + '">';
  document.body.appendChild(bar);
  var bSpela = bar.querySelector('[data-sp="spela"]'), bTitel = bar.querySelector("b"), bInfo = bar.querySelector("span"), bTid = bar.querySelector(".lp-sp-tid");
  function sag(t){ rost.textContent = ""; setTimeout(function(){ rost.textContent = t; }, 30); }
  function rita(){
    lat.forEach(function(l, n){
      var p = ko.indexOf(n), t = n === nu ? (ljud.paused ? T.paus : T.nu) : p >= 0 ? T.ko + " · " + (p + 1) : "";
      l.m.textContent = t; l.m.hidden = !t;
      l.li.classList.toggle("spelas", n === nu); l.li.classList.toggle("iko", p >= 0);
      if(n === nu) l.k.setAttribute("aria-current", "true"); else l.k.removeAttribute("aria-current");
    });
    bar.hidden = nu < 0; document.body.classList.toggle("lp-har-spelare", nu >= 0);
    if(nu >= 0){
      bTitel.textContent = lat[nu].titel; bInfo.textContent = ko.length ? T.iko(ko.length) : T.tom;
      bSpela.textContent = ljud.paused ? "▶" : "❚❚"; bSpela.setAttribute("aria-label", ljud.paused ? T.spela : T.pausa);
    }
  }
  function spela(n){
    var i = ko.indexOf(n); if(i >= 0) ko.splice(i, 1);
    nu = n; ljud.src = lat[n].src; bTid.value = 0;
    var p = ljud.play(); if(p && p.catch) p.catch(function(){ rita(); });
    sag(T.spelas + lat[n].titel); rita();
  }
  function nasta(){
    if(ko.length) spela(ko.shift());
    else if(nu >= 0 && nu + 1 < lat.length) spela(nu + 1);   // tom kö: skivan fortsätter med nästa spår
    else { ljud.pause(); rita(); }
  }
  // ett tryck: i kön (eller ur den igen). Spelar inget just nu börjar sången direkt. Ett tryck på sången som spelas pausar den.
  function ettTryck(n){
    if(n === nu){ if(ljud.paused) ljud.play(); else ljud.pause(); return; }
    if(nu < 0 || ljud.paused) return spela(n);   // spelar inget just nu börjar sången direkt
    var i = ko.indexOf(n);
    if(i >= 0){ ko.splice(i, 1); sag(lat[n].titel + T.bort); } else { ko.push(n); sag(lat[n].titel + T.lagd); }
    rita();
  }
  lat.forEach(function(l, n){
    l.k.addEventListener("click", function(e){
      if(e.target.closest("a")) return;
      if(vantar && vantarPa === n){ clearTimeout(vantar); vantar = null; spela(n); return; }   // andra trycket: spela direkt
      if(vantar){ clearTimeout(vantar); ettTryck(vantarPa); }
      vantarPa = n; vantar = setTimeout(function(){ vantar = null; ettTryck(n); }, 450);
    });
    l.k.addEventListener("keydown", function(e){
      if(e.target !== l.k || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault(); if(e.shiftKey) spela(n); else ettTryck(n);
    });
  });
  hj.textContent += T.tang;
  bar.addEventListener("click", function(e){
    var b = e.target.closest("[data-sp]"); if(!b) return;
    if(b.dataset.sp === "nasta") nasta(); else if(ljud.paused) ljud.play(); else ljud.pause();
  });
  bTid.addEventListener("input", function(){ if(ljud.duration) ljud.currentTime = ljud.duration * bTid.value / 1000; });
  ljud.addEventListener("timeupdate", function(){ if(ljud.duration && document.activeElement !== bTid) bTid.value = Math.round(1000 * ljud.currentTime / ljud.duration); });
  ["play", "pause"].forEach(function(h){ ljud.addEventListener(h, rita); });
  ljud.addEventListener("ended", nasta);
})();
