/* Symboler för Vreta Collective: ett sigill per medarbetare, ett emblem per team och en gemensam symbol.
   Sigillen ritas på samma sätt som musikernas sigill på Vreta Sound System (namn + roll + element),
   teamens emblem bygger på skivomslagens motiv och färger, och medarbetarna binds samman av trådar.
   Direction, Ideas, text and design by MS, editing and generation by AI */
(function(){
  "use strict";
  var TAU = Math.PI * 2;
  function f(n){ return (+n).toFixed(1); }
  function hash(s){ var h = 2166136261; for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rnd(seed){ var t = seed >>> 0; return function(){ t += 0x6D2B79F5; var r = Math.imul(t ^ t >>> 15, 1 | t); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
  function rays(n, r1, r2){ var s = ""; for(var i = 0; i < n; i++){ var a = i / n * TAU; s += '<line x1="' + f(Math.cos(a) * r1) + '" y1="' + f(Math.sin(a) * r1) + '" x2="' + f(Math.cos(a) * r2) + '" y2="' + f(Math.sin(a) * r2) + '"/>'; } return s; }
  function petals(n, r, w){ var s = ""; for(var i = 0; i < n; i++) s += '<ellipse rx="' + w + '" ry="' + (r / 2) + '" cy="' + (-r / 2) + '" transform="rotate(' + f(i * 360 / n) + ')"/>'; return s; }
  function wave(r, amp, k){ var d = ""; for(var i = 0; i <= 120; i++){ var a = i / 120 * TAU, rr = r + Math.sin(a * k) * amp; d += (i ? "L" : "M") + f(Math.cos(a) * rr) + " " + f(Math.sin(a) * rr); } return '<path d="' + d + 'Z"/>'; }

  var EL = {Eld: "#F29A70", Luft: "#8CC6EA", Vatten: "#7FCBD2", Jord: "#B4C77A"};
  var TEAMS = {
    "Etern":    {farg: "#C9B6F2", motiv: "etern",    ord: "Det som håller samman"},
    "Källan":   {farg: "#7FD6C8", motiv: "kallan",   ord: "Det som återkommer"},
    "Myceliet": {farg: "#E8A85C", motiv: "myceliet", ord: "Det som bär under ytan"},
    "Blomman":  {farg: "#F29CB4", motiv: "blomman",  ord: "Det som syns"},
    "Lunden":   {farg: "#A6D17F", motiv: "lunden",   ord: "Att öva tillsammans"},
    "Barken":   {farg: "#D49A6A", motiv: "barken",   ord: "Att skydda"},
    "Pollen":   {farg: "#EBC765", motiv: "pollen",   ord: "Att sprida"},
    "Myllan":   {farg: "#9DBF7A", motiv: "tradgard", ord: "Det som växer fram"},
    "Frukten":  {farg: "#E3A86B", motiv: "hantverk", ord: "Det som görs för hand"}
  };
  var ORDNING = ["Etern", "Källan", "Myceliet", "Blomman", "Lunden", "Barken", "Pollen", "Myllan", "Frukten"];

  /* Sigill för en medarbetare: samma uppbyggnad som Vreta Sound Systems musikersigill. */
  function sigil(namn, roll, element, farg){
    // Sigillet är personens eget och ska inte ändras när bandet byter namn (Husbandet heter Solvarv sedan 2026-12-22).
    var h = hash(namn + String(roll || "").replace("Solvarv", "Husbandet")), n = 3 + h % 4, k = 5 + (h >> 3) % 9, step = 62 / n;
    var c = farg || EL[element] || "#E2C886", s = "";
    for(var i = 1; i <= n; i++){
      var r = 8 + i * step, shape;
      if(element === "Vatten") shape = wave(r, 2.2, k);
      else if(element === "Luft") shape = '<circle r="' + f(r) + '" stroke-dasharray="' + (2 + (h >> i) % 7) + ' ' + (3 + (h >> (i + 2)) % 6) + '"/>';
      else if(element === "Jord") shape = '<circle r="' + f(r) + '" stroke-dasharray="' + (i % 2 ? "1 0" : ".6 4") + '"/>';
      else shape = '<circle r="' + f(r) + '"/>';
      s += '<g class="vc-rg" style="--i:' + i + '">' + shape + '</g>';
    }
    var t = "";
    if(element === "Eld") t = rays(k * 2, 8 + step, 72);
    else if(element === "Jord"){ for(var j = 0; j < k; j++){ var a = j / k * TAU, x = Math.cos(a) * 66, y = Math.sin(a) * 66; t += '<rect x="' + f(x - 3) + '" y="' + f(y - 3) + '" width="6" height="6" transform="rotate(' + f(a * 180 / Math.PI) + ' ' + f(x) + ' ' + f(y) + ')"/>'; } }
    else if(element === "Vatten") t = petals(k, 30, 5);
    else t = rays(k, 62, 73);
    var orb = f(8 + n * step + 6);
    return '<svg class="vc-sigil" viewBox="-80 -80 160 160" role="img" aria-label="' + esc(namn) + 's sigill" style="--c:' + c + '">' +
      '<g fill="none" stroke="currentColor" stroke-width="1.5">' + s + '<g class="vc-spin" style="--sp:' + (40 + h % 40) + 's">' + t + '</g></g>' +
      '<g class="vc-orb" style="--sp:' + (6 + (h >> 5) % 10) + 's"><circle cx="' + orb + '" r="2.4" fill="currentColor"/></g>' +
      '<circle r="' + (3 + h % 4) + '" fill="currentColor"/></svg>';
  }

  /* Teamets motiv i mitten, ritat ur skivomslagen på Vreta Sound System, i symbolskala. */
  function motiv(m, c, rr){
    var g = "", i;
    if(m === "etern"){
      for(i = 1; i <= 3; i++) g += '<circle r="' + (14 + i * 9) + '"' + (i % 2 ? '' : ' stroke-dasharray="2 5"') + '/>';
      var d = ""; for(var t = 0; t <= 120; t++){ var u = t / 120 * TAU, s = Math.sin(u), den = 1 + s * s; d += (t ? "L" : "M") + f(44 * Math.cos(u) / den) + " " + f(44 * Math.sin(u) * Math.cos(u) / den); }
      g += '<path d="' + d + '" stroke-width="2.2"/>';
    } else if(m === "kallan"){
      for(i = 1; i <= 4; i++) g += '<ellipse cy="22" rx="' + (i * 11) + '" ry="' + (i * 3.4) + '"/>';
      g += '<path d="M0 -40 C8 -24 14 -14 14 -6 a14 14 0 1 1 -28 0 C-14 -14 -8 -24 0 -40Z" stroke-width="2"/>';
    } else if(m === "myceliet"){
      var r = rnd(7);
      var br = function(x, y, a, len, dep){ if(!dep) return ""; var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, o = '<path d="M' + f(x) + ' ' + f(y) + ' L' + f(x2) + ' ' + f(y2) + '" stroke-width="' + f(dep * .5) + '"/>'; return o + br(x2, y2, a - .45 - r() * .2, len * .66, dep - 1) + br(x2, y2, a + .45 + r() * .2, len * .66, dep - 1); };
      for(i = 0; i < 5; i++) g += br(0, 0, i / 5 * TAU - Math.PI / 2, 20, 3);
      g += '<circle r="5" fill="' + c + '"/>';
    } else if(m === "blomman"){
      g += petals(8, 46, 9) + '<g opacity=".7">' + petals(8, 28, 6).replace(/rotate\(([\d.]+)\)/g, function(_, a){ return "rotate(" + (+a + 22.5) + ")"; }) + '</g><circle r="5" fill="' + c + '"/>';
    } else if(m === "lunden"){
      for(i = -2; i <= 2; i++){ var x = i * 14; g += '<path d="M' + x + ' 34 C' + (x + 3) + ' 10 ' + (x - 3) + ' -10 ' + x + ' ' + (-24 - (2 - Math.abs(i)) * 6) + '"/>'; for(var j = 0; j < 3; j++){ var yy = 18 - j * 14, sd = j % 2 ? 1 : -1; g += '<ellipse cx="' + (x + sd * 5) + '" cy="' + yy + '" rx="4.5" ry="2" transform="rotate(' + (sd * 30) + ' ' + (x + sd * 5) + ' ' + yy + ')" fill="' + c + '"/>'; } }
      g += '<path d="M-38 34 H38"/>';
    } else if(m === "barken"){
      for(i = 1; i <= 5; i++){ var dd = ""; for(var q = 0; q <= 60; q++){ var w = q / 60 * TAU, ra = i * 8.5 * (1 + Math.sin(w * 3 + i) * .04); dd += (q ? "L" : "M") + f(i * .8 + Math.cos(w) * ra) + " " + f(Math.sin(w) * ra); } g += '<path d="' + dd + 'Z"' + (i % 2 ? '' : ' stroke-width="2"') + '/>'; }
    } else if(m === "tradgard"){
      for(i = 1; i <= 3; i++) g += '<rect x="' + (-i * 13) + '" y="' + (-i * 13) + '" width="' + (i * 26) + '" height="' + (i * 26) + '" rx="' + (i * 4) + '"' + (i === 2 ? ' stroke-dasharray="2 5"' : '') + '/>';
      g += '<path d="M-40 30 C-20 14 0 40 40 18" stroke-width="2"/><circle cx="18" cy="-18" r="7" fill="' + c + '"/>';
    } else if(m === "hantverk"){
      for(i = -3; i <= 3; i++) g += '<line x1="' + (i * 11) + '" y1="-36" x2="' + (i * 11) + '" y2="36" opacity=".55"/>';
      for(i = 0; i < 5; i++){ var yy2 = -28 + i * 14; g += '<path d="M-36 ' + yy2 + ' Q0 ' + (yy2 + 8) + ' 36 ' + yy2 + '" stroke-width="1.8"/>'; }
      g += '<circle r="5" fill="' + c + '"/>';
    } else {
      for(i = 0; i < 70; i++){ var an = i * 2.39996, rad = 5.2 * Math.sqrt(i); if(rad > 44) break; g += '<circle cx="' + f(Math.cos(an) * rad) + '" cy="' + f(Math.sin(an) * rad) + '" r="' + f(1 + i / 45) + '" fill="' + c + '" stroke="none"/>'; }
    }
    return '<g transform="scale(' + (rr / 46) + ')">' + g + '</g>';
  }

  /* Teamets emblem: motivet i mitten och en ring av medarbetare, sammanbundna av trådar. */
  function teamEmblem(team, medlemmar, opt){
    opt = opt || {};
    var T = TEAMS[team] || {farg: "#E2C886", motiv: "pollen"}, c = T.farg, n = medlemmar.length || 1;
    var R = 78, steg = Math.max(1, Math.round(n / 3)), tr = "", nod = "", i;
    var pos = medlemmar.map(function(m, i){ var a = i / n * TAU - Math.PI / 2; return [Math.cos(a) * R, Math.sin(a) * R]; });
    for(i = 0; i < n; i++){ var a = pos[i], b = pos[(i + steg) % n], cc = pos[(i + 1) % n]; tr += '<path d="M' + f(a[0]) + ' ' + f(a[1]) + ' Q0 0 ' + f(b[0]) + ' ' + f(b[1]) + '" opacity=".38"/>'; tr += '<path d="M' + f(a[0]) + ' ' + f(a[1]) + ' L' + f(cc[0]) + ' ' + f(cc[1]) + '" opacity=".7"/>'; }
    medlemmar.forEach(function(m, i){ var p = pos[i], e = EL[m.element] || c; nod += '<g class="vc-nod" transform="translate(' + f(p[0]) + ' ' + f(p[1]) + ')"><title>' + esc(m.name) + (m.element ? ' · ' + esc(m.element) : '') + '</title><circle r="' + (n > 20 ? 3.4 : 5.5) + '" fill="' + e + '" stroke="#12152A" stroke-width="1.5"/></g>'; });
    return '<svg class="vc-emblem" viewBox="-104 -104 208 208" role="img" aria-label="' + esc(team) + ': emblem med ' + n + ' medarbetare" style="--c:' + c + '">' +
      '<circle r="98" fill="none" stroke="' + c + '" stroke-width="1" opacity=".5"/><circle r="92" fill="none" stroke="' + c + '" stroke-width=".6" stroke-dasharray="1 4" opacity=".6"/>' +
      '<g fill="none" stroke="' + c + '" stroke-width="1.1">' + tr + '</g>' +
      '<g class="vc-motiv" fill="none" stroke="' + c + '" stroke-width="1.4">' + motiv(T.motiv, c, opt.motivR || 40) + '</g>' + nod + '</svg>';
  }

  /* Helheten: nio team i en krets runt väven, alla sammanbundna av guldtråden. */
  function helhet(lag){
    var n = ORDNING.length, R = 150, g = "", tr = "", i;
    var pos = ORDNING.map(function(t, i){ var a = i / n * TAU - Math.PI / 2; return [Math.cos(a) * R, Math.sin(a) * R]; });
    for(i = 0; i < n; i++){ var a = pos[i]; for(var j = i + 1; j < n; j++){ var b = pos[j]; tr += '<path d="M' + f(a[0]) + ' ' + f(a[1]) + ' Q0 0 ' + f(b[0]) + ' ' + f(b[1]) + '" stroke="' + TEAMS[ORDNING[i]].farg + '" opacity=".22"/>'; } }
    var vav = ""; for(i = -3; i <= 3; i++){ vav += '<line x1="' + (i * 9) + '" y1="-34" x2="' + (i * 9) + '" y2="34" stroke="#3B4268"/><line x1="-34" y1="' + (i * 9) + '" x2="34" y2="' + (i * 9) + '" stroke="#3B4268"/>'; }
    ORDNING.forEach(function(t, i){ var p = pos[i], T = TEAMS[t]; g += '<g class="vc-lag" transform="translate(' + f(p[0]) + ' ' + f(p[1]) + ')"><title>' + esc(t) + ' · ' + ((lag[t] || []).length) + ' medarbetare</title><circle r="40" fill="#12152A" stroke="' + T.farg + '" stroke-width="1.2"/><g fill="none" stroke="' + T.farg + '" stroke-width="1.6">' + motiv(T.motiv, T.farg, 26) + '</g></g>'; });
    return '<svg class="vc-helhet" viewBox="-200 -200 400 400" role="img" aria-label="Vreta Collective: nio team runt väven">' +
      '<circle r="192" fill="none" stroke="#D9BC72" stroke-width=".8" opacity=".5"/><circle r="186" fill="none" stroke="#D9BC72" stroke-width=".6" stroke-dasharray="1 5" opacity=".6"/>' +
      '<g fill="none" stroke-width="1">' + tr + '</g><g class="vc-vav" stroke-width="1">' + vav + '</g>' +
      '<path class="vc-trad" d="M-46 6 C-26 -12 -10 18 8 2 S36 -10 46 4" fill="none" stroke="#D9BC72" stroke-width="2.2"/>' + g + '</svg>';
  }

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(ch){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch]; }); }

  window.VCSymboler = {sigil: sigil, teamEmblem: teamEmblem, helhet: helhet, TEAMS: TEAMS, ORDNING: ORDNING, EL: EL, hash: hash};
})();
