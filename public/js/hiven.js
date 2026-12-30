/* Hiven – Vreta Collective. Ritar Hiven efter Vretas eget koncept (Systemdokument 0.7, 12 december 2026):
   formen bär typen – kollektivet som ett omslutande frö, Hiven som fylld sexkant, kolonin som öppen sexkant,
   teamet som tre cirklar, medlemmen som punkt, spriten som fyruddig stjärna, uppdraget som romb.
   Rörelsen går från källa till mottagare: guld för arbete och utbyte, lila för behov och psi,
   blått för dialog och reflektion, grönt för återkoppling och återbruk.
   Team, medlemmar och kanaler kommer ur registret (/data/hiven.json). Kolonierna, spritarna och uppdraget
   är ett EXEMPEL som visar de sex skedena; i Hivens publicerade data finns ännu inga kolonier.
   Ljuspunkterna visar vilka kanaler som finns. De är inte enskilda meddelanden i realtid.
   Samtalen i flödet är verkliga: vem som har kommenterat vems inlägg på vretacollective.com, till och med det datum
   som står på sidan (/data/hiven-samtal.json). De ritas i blått, som dialog. Hivens egna anrop har ännu inte lämnat piloten.
   I exemplet ritas varje samband som en pil och i vila som en linje, så att bilden går att läsa utan rörelse.
   Inga externa anrop, inga kakor, ingen lagring. Följer "minska rörelse", pausar i dold flik och går att pausa.
   Direction, Ideas, text and design by MS, editing and generation by AI */
(function (w, d) {
  'use strict';
  var TAU = Math.PI * 2;
  var EL = { Eld: '#F29A70', Luft: '#8CC6EA', Vatten: '#7FCBD2', Jord: '#B4C77A' };
  var GULD = '#E2C886', LILA = '#C6A5FF', BLA = '#86DAF5', GRON = '#92E2AC', TURKOS = '#7FD6C8', LJUS = '#EDE6D8';
  var stilla = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return d.getElementById(id); }
  /* Eget slumptal med frö, så att svärmen ser likadan ut vid varje besök */
  function slump(fro) { var a = fro >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* Exemplet: en öppen odlingsdag. Två kolonier, sex sprites och ett uppdrag, hämtat ur konceptets egna övningsdata.
     pilar: [från, till, färg, streckad]. vid: vilka sprites som står vid uppdraget (koloni:nummer). */
  var KOLONIER = [
    { id: 'plats', namn: 'Plats', vinkel: 170, sprites: ['samordning', 'samordning', 'odling', 'odling'] },
    { id: 'kok', namn: 'Kök', vinkel: 10, sprites: ['samordning', 'mat'] }
  ];
  var SKEDEN = [
    { namn: 'Signal', text: 'I kolonin Plats anmäls ett uppdrag: en öppen odlingsdag. Anmälan anger ursprung, önskad effekt, antagande, behov, kompetens och period, och vilka som berörs: Pollen och kolonin Kök. Hiven följer beroendena vidare och kontrollerar om någon berörd saknas.',
      pilar: [['plats', 'hive', LILA], ['uppdrag', 'Pollen', LJUS, 1], ['uppdrag', 'kok', LJUS, 1]], vid: [] },
    { namn: 'Mobilisering', text: 'Först går en egen ledig sprite in, den som kan odling. Ingen i Plats kan mat, så en sprite lånas från Kök med ett psi-anrop. Den lånade spriten behåller sin hemkoloni, och Kök har kvar sin samordnare. Räcker inte det kan Hiven skjuta till, med högst två tillskott åt gången per koloni. Den streckade guldpilen visar den möjligheten.',
      pilar: [['plats', 'kok', LILA], ['hive', 'uppdrag', GULD, 1]], vid: ['plats:2', 'kok:1'] },
    { namn: 'Dialog', text: 'Parterna resonerar med argument, förslag och underlag, och diskussionen hålls öppen. Den som misstänker fusk, elakhet eller angrepp kan flagga. Då pausas uppdraget för granskning.',
      pilar: [['uppdrag', 'Pollen', BLA], ['Pollen', 'uppdrag', BLA], ['uppdrag', 'kok', BLA], ['kok', 'uppdrag', BLA]], vid: ['plats:2', 'kok:1'] },
    { namn: 'Leverans', text: 'Uppdraget avslutas med utfall, process, mottagare, lärdom och belägg, och med vad som har ändrats i kapacitet och vad som har återbrukats. Arbetet är klart, så spritarna blir lediga och går hem. Lärdomen väntar på bedömning.',
      pilar: [['uppdrag', 'Pollen', GULD]], vid: [] },
    { namn: 'Återkoppling', text: 'Varje berörd part berättar vad det gav, både direkt och senare: nytta, neutral effekt, skada eller oklar effekt. Skada leder till omprövning, och oklarhet ska undersökas. Lärdomen blir prövbar när minst två parter har återkopplat, alla berörda är med och minst en har haft nytta.',
      pilar: [['Pollen', 'plats', GRON], ['kok', 'plats', GRON]], vid: [] },
    { namn: 'Utveckling', text: 'Erfarenheterna får ett ursprung, förslaget prövas och följs upp, och det som håller förs till det gemensamma minnet som Hiven bär. En inriktning som återkommer kan bilda en dotterkoloni.',
      pilar: [['plats', 'hive', GRON], ['hive', 'kok', GRON]], vid: [], utanUppdrag: true }
  ];

  var MAN = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  function dag(d) { return d ? parseInt(d.slice(8, 10), 10) + ' ' + MAN[parseInt(d.slice(5, 7), 10) - 1] : ''; }

  function gen(n) { return n + (/[sxzSXZ]$/.test(n) ? '' : 's'); } /* genitiv: inget s efter s, x eller z */
  function tal(n) { return Number(n).toLocaleString('sv-SE'); }

  function starta(D, SM, NY) {
    var duk = $('hiven-duk'), c = duk.getContext('2d');
    var rnd = slump(20261229);
    var W = 0, H = 0, cx = 0, cy = 0, R = 0, G = 0, dpr = 1;
    /* Klotet: ytan är en glob. Layouten räknas på ett plan och läggs på klotets framsida, så att allt syns hela tiden. */
    var RMAX = 1.34, TMAX = 1.36, vy = 0, vx = 0, stjarnor = [], klust = 'team';
    var team = D.team.map(function (t, i) { return { t: t, i: i, x: 0, y: 0, r: 0, glod: 0 }; });
    var teamAv = {}; team.forEach(function (T) { teamAv[T.t.namn] = T; });
    var skydd = { x: 0, y: 0, r: 0, t: { namn: D.skydd ? D.skydd.namn : '', farg: TURKOS } };
    var hemAv = function (p) { return teamAv[p.team] || (D.skydd && p.team === D.skydd.namn ? skydd : null); };
    var folk = D.personer.filter(hemAv).map(function (p) {
      return { p: p, T: hemAv(p), A: hemAv(p), x: 0, y: 0, lx: 0, ly: 0, s: 1, z: 1, vx: 0, vy: 0, v: rnd() * TAU, bana: 0.55 + rnd() * 0.75, fart: (0.25 + rnd() * 0.35) * (rnd() < 0.5 ? -1 : 1), satt: false };
    });
    var karna = { x: 0, y: 0, lx: 0, ly: 0 }, uppdrag = { x: 0, y: 0, r: 0 };
    /* Kluster efter element: fyra samlingspunkter mellan ringen och navet */
    var grupper = ['Eld', 'Luft', 'Vatten', 'Jord'].map(function (n, i) { return { namn: n, farg: EL[n], vinkel: [330, 50, 130, 210][i], x: 0, y: 0, r: 0, antal: 0, t: { namn: n, farg: EL[n] } }; });
    var gruppAv = {}; grupper.forEach(function (g) { gruppAv[g.namn] = g; });
    var kolonier = KOLONIER.map(function (k) { return { k: k, x: 0, y: 0, r: 0 }; });
    var sprites = [];
    kolonier.forEach(function (K) { K.k.sprites.forEach(function (kan, i) { sprites.push({ hem: K, nr: i, kan: kan, x: 0, y: 0, v: rnd() * TAU }); }); });
    var punkt = { hive: karna, uppdrag: uppdrag }; kolonier.forEach(function (K) { punkt[K.k.id] = K; });
    /* Samtalen i flödet: par av medlemmar, lagens matris och varje medlems samtalspartner */
    var folkAv = {}; folk.forEach(function (f) { folkAv[f.p.id] = f; });
    var par = [], matris = {}, skrivit = {}, fatt = {}, totalt = 0, storst = 1, lagPar = [], lager = { samordning: true, direkt: true, samtal: true };
    D.team.forEach(function (t) { matris[t.namn] = {}; skrivit[t.namn] = 0; fatt[t.namn] = 0; D.team.forEach(function (u) { matris[t.namn][u.namn] = 0; }); });
    if (SM && SM.par) {
      par = SM.par.map(function (q) { return { a: folkAv[SM.personer[q[0]]], b: folkAv[SM.personer[q[1]]], na: q[2], nb: q[3], text: q[4], dir: q[5], dat: q[6] }; }).filter(function (q) { return q.a && q.b; });
      par.forEach(function (q) {
        var ta = q.a.T.t.namn, tb = q.b.T.t.namn; totalt += q.na + q.nb;
        (q.a.par = q.a.par || []).push(q); (q.b.par = q.b.par || []).push(q);
        if (matris[ta] && matris[tb]) { matris[ta][tb] += q.na; matris[tb][ta] += q.nb; skrivit[ta] += q.na; fatt[tb] += q.na; skrivit[tb] += q.nb; fatt[ta] += q.nb; }
      });
      team.forEach(function (A, i) { team.forEach(function (B, j) { if (j > i) { var v = matris[A.t.namn][B.t.namn] + matris[B.t.namn][A.t.namn]; if (v) { lagPar.push({ a: A, b: B, v: v }); storst = Math.max(storst, v); } } }); });
      lagPar.sort(function (x, y) { return y.v - x.v; });
    }
    var vikt = [], summa = 0; par.forEach(function (q) { summa += q.na + q.nb; vikt.push(summa); });
    function slumpPar() { var r = rnd() * summa, lo = 0, hi = vikt.length - 1; while (lo < hi) { var m = (lo + hi) >> 1; if (vikt[m] < r) lo = m + 1; else hi = m; } return par[lo]; }
    function antal(q) { return q.na + q.nb; }
    function andra(q, f) { return q.a === f ? q.b : q.a; }
    var valdP = null, hov = null, blixt = null; /* vald medlem, medlem under pekaren, replik som visas */
    var fotoner = [], vald = null, paus = stilla, tid = 0, senast = 0, ram = 0, nasta = 0, pilTid = 0;
    var skede = 0, spelar = null; /* skede 0 = vila, 1–6 = exemplets skeden */

    /* Planet läggs på klotet: avståndet från mitten blir en vinkel från klotets närmaste punkt. z är djupet, 1 närmast betraktaren. */
    function klot(lx, ly) {
      var dx = (lx - cx) / R, dy = (ly - cy) / R, ro = Math.sqrt(dx * dx + dy * dy), th = Math.min(ro / RMAX, 1.1) * TMAX, fi = Math.atan2(dy, dx);
      var x = Math.sin(th) * Math.cos(fi), y = Math.sin(th) * Math.sin(fi), z = Math.cos(th);
      var x2 = x * Math.cos(vy) + z * Math.sin(vy), z2 = -x * Math.sin(vy) + z * Math.cos(vy);
      var y2 = y * Math.cos(vx) - z2 * Math.sin(vx), z3 = y * Math.sin(vx) + z2 * Math.cos(vx);
      return [cx + x2 * G, cy + y2 * G, z3];
    }
    function lagg(o) { var q = klot(o.lx, o.ly); o.x = q[0]; o.y = q[1]; o.z = q[2]; o.s = 0.62 + 0.38 * Math.max(0, q[2]); if (o.r0) o.r = o.r0 * o.s; }
    function projicera() {
      /* Klotet vaggar sakta, så att djupet syns. Står stilla när rörelsen är pausad eller avstängd. */
      vy = stilla ? 0 : Math.sin(tid * 0.13) * 0.1; vx = stilla ? 0 : Math.sin(tid * 0.09 + 1) * 0.05;
      lagg(karna); team.forEach(lagg); lagg(skydd); kolonier.forEach(lagg); lagg(uppdrag); grupper.forEach(lagg); folk.forEach(lagg);
    }
    function matt() {
      var b = duk.getBoundingClientRect(), r0 = R, x0 = cx, y0 = cy;
      dpr = Math.min(w.devicePixelRatio || 1, 2);
      W = Math.max(280, b.width); H = Math.max(280, b.height);
      duk.width = Math.round(W * dpr); duk.height = Math.round(H * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = W / 2; cy = H / 2 - 4; karna.lx = cx; karna.ly = cy;
      G = Math.min(W * 0.47, H * 0.452); R = G;
      team.forEach(function (T) {
        var a = T.i / team.length * TAU - Math.PI / 2;
        T.lx = cx + Math.cos(a) * R; T.ly = cy + Math.sin(a) * R; T.r0 = Math.max(15, R * 0.125);
      });
      skydd.r0 = Math.max(10, R * 0.078);
      var sa = -Math.PI / 2 + TAU / team.length / 2;
      skydd.lx = cx + Math.cos(sa) * R * 0.5; skydd.ly = cy + Math.sin(sa) * R * 0.5;
      kolonier.forEach(function (K) { var a = K.k.vinkel / 360 * TAU; K.lx = cx + Math.cos(a) * R * 0.56; K.ly = cy + Math.sin(a) * R * 0.56; K.r0 = Math.max(13, R * 0.1); });
      uppdrag.lx = cx; uppdrag.ly = cy + R * 0.56; uppdrag.r0 = Math.max(11, R * 0.082);
      grupper.forEach(function (g) { var a = g.vinkel / 360 * TAU; g.lx = cx + Math.cos(a) * R * 0.64; g.ly = cy + Math.sin(a) * R * 0.64; g.r0 = Math.max(10, R * 0.085); });
      folk.forEach(function (f) {
        if (f.satt && r0) { f.lx = cx + (f.lx - x0) * R / r0; f.ly = cy + (f.ly - y0) * R / r0; }
        else { f.lx = f.A.lx + Math.cos(f.v) * f.A.r0 * (1.4 + f.bana * 0.5); f.ly = f.A.ly + Math.sin(f.v) * f.A.r0 * (1.4 + f.bana * 0.5); f.satt = true; }
      });
      /* Stjärnhimlen: samma stjärnor varje gång, fler på en större yta */
      var sr = slump(4711), n = Math.round(Math.min(420, W * H / 2100)); stjarnor = [];
      for (var i = 0; i < n; i++) stjarnor.push({ x: sr() * W, y: sr() * H, r: 0.35 + Math.pow(sr(), 3) * 1.5, fas: sr() * TAU, fart: 0.4 + sr() * 1.3, ton: sr() });
      /* Vintergatan: ett tätare band av små stjärnor snett över himlen */
      for (i = 0; i < n * 1.3; i++) { var l = sr() * 1.3 - 0.15, u = (sr() + sr() + sr() - 1.5) * 0.13; stjarnor.push({ x: l * W + u * H * 0.5, y: H * (0.95 - l * 0.9) + u * W * 0.5, r: 0.25 + sr() * 0.55, fas: sr() * TAU, fart: 0.3 + sr(), ton: sr() }); }
      projicera();
      sprites.forEach(function (s) { var m = spriteMal(s); s.x = m[0]; s.y = m[1]; });
    }

    /* Klustra på olika sätt: varje medlem får en samlingspunkt och dras dit. Underlaget är det som står i registret och i flödet. */
    var KLUSTER = {
      team: { namn: 'team', mal: function (f) { return f.T; } },
      element: { namn: 'element', mal: function (f) { return gruppAv[f.p.element] || f.T; } },
      samtal: { namn: 'samtal', mal: function (f) {
        if (!f.par || !f.par.length) return f.T;
        var sum = {}, bast = null, v = 0;
        f.par.forEach(function (q) { var o = andra(q, f).T, k = o.t.namn; if (o === f.T) return; sum[k] = (sum[k] || 0) + antal(q); if (sum[k] > v) { v = sum[k]; bast = o; } });
        return bast || f.T;
      } }
    };
    function klustra(slag) {
      if (!KLUSTER[slag]) return;
      klust = slag;
      var flyttat = 0;
      team.concat([skydd], grupper).forEach(function (A) { A.antal = 0; });
      folk.forEach(function (f) { f.A = KLUSTER[slag].mal(f); f.A.antal = (f.A.antal || 0) + 1; if (f.A !== f.T) flyttat++; });
      team.concat([skydd], grupper).forEach(function (A) { A.vid = Math.max(1, Math.min(1.7, Math.sqrt((A.antal || 0) / 16))); });
      Array.prototype.forEach.call(d.querySelectorAll('[data-kluster]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.kluster === slag)); });
      var utan = folk.filter(function (f) { return !gruppAv[f.p.element]; }).length;
      var lista = function (l) { return l.filter(function (A) { return A.antal; }).map(function (A) { return A.t.namn + ' ' + A.antal; }).join(', '); };
      var rad = slag === 'team' ? 'Klustrat efter team. Varje medlem ligger vid sitt första team, och de som bara är med i Säkerhetsstaben ligger vid den.'
        : slag === 'element' ? 'Klustrat efter element. ' + flyttat + ' medlemmar har samlats kring sitt element: ' + lista(grupper) + '.' + (utan ? ' ' + utan + ' saknar angivet element och ligger kvar vid sitt team.' : '')
        : !par.length ? 'Underlaget för samtalen i flödet kunde inte hämtas, så medlemmarna ligger kvar vid sitt team.'
        : 'Klustrat efter samtal. ' + flyttat + ' medlemmar har flyttat till det andra team de har flest kommentarer med i flödet. ' + (folk.length - flyttat) + ' har inga samtal med andra team i underlaget och ligger kvar vid sitt eget. Så många ligger nu vid varje: ' + lista(team.concat([skydd])) + '.';
      var ut = $('hiven-kluster-rad'); if (ut) ut.textContent = rad;
      if (paus) { for (var n = 0; n < 260; n++) svarm(0.03); projicera(); ritaStilla(); }
    }

    /* Var en sprite ska stå: hemma runt sin koloni, eller vid uppdraget när skedet säger det */
    function vidUppdrag(s) { return skede > 0 && SKEDEN[skede - 1].vid.indexOf(s.hem.k.id + ':' + s.nr) >= 0; }
    function spriteMal(s) {
      if (vidUppdrag(s)) { var sid = s.hem.k.id === 'plats' ? -1 : 1; return [uppdrag.x + sid * uppdrag.r * 1.9, uppdrag.y + uppdrag.r * 0.2]; }
      var n = s.hem.k.sprites.length, a = s.nr / n * TAU + Math.PI / 4 + (stilla ? 0 : Math.sin(tid * 0.5 + s.v) * 0.12);
      return [s.hem.x + Math.cos(a) * s.hem.r * 1.75, s.hem.y + Math.sin(a) * s.hem.r * 1.75];
    }

    function hex(x, y, r, vrid) {
      c.beginPath();
      for (var i = 0; i < 6; i++) { var a = i / 6 * TAU + (vrid || 0); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
      c.closePath();
    }
    function stjarna(x, y, r) { /* fyruddig stjärna */
      c.beginPath(); c.moveTo(x, y - r);
      c.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y); c.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r);
      c.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y); c.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r); c.closePath();
    }
    /* Kanalens bana mellan två punkter: en mjuk båge */
    function bana(a, b, t, boj) {
      var mx = (a.x + b.x) / 2 - (b.y - a.y) * boj, my = (a.y + b.y) / 2 + (b.x - a.x) * boj, u = 1 - t;
      return [u * u * a.x + 2 * u * t * mx + t * t * b.x, u * u * a.y + 2 * u * t * my + t * t * b.y];
    }
    function skjut(a, b, farg, fart, boj) { fotoner.push({ a: a, b: b, t: 0, farg: farg, fart: fart || 0.6, boj: boj == null ? 0.12 : boj, spar: [] }); }
    function nod(id) { return punkt[id] || teamAv[id] || karna; } /* saknas en part ritas sambandet mot Hiven i stället för att krascha */

    /* Svärmen: varje medlem dras till en bana kring sin samlingspunkt, håller avstånd till grannarna och följer med i varvet */
    function svarm(dt) {
      for (var i = 0; i < folk.length; i++) {
        var f = folk[i], A = f.A, ox = A.lx, oy = A.ly, mal = A.r0 * (1.45 + f.bana * 0.6 * (A.vid || 1)), fart = f.fart;
        /* Dragningskraften från den som är vald avtar med avståndet i samtalen */
        if (f.G) {
          /* ett steg bort (samtal direkt med den valda): halvvägs dit. Två steg bort: bara en liten bit. Övriga står kvar. */
          var nar = f.nara ? 0.5 : 0.1; ox += (f.G.lx - ox) * nar; oy += (f.G.ly - oy) * nar;
          if (f.nara) mal *= 0.75;
        }
        if (f === valdP) fart *= 0.12;
        var dx = f.lx - ox, dy = f.ly - oy, av = Math.sqrt(dx * dx + dy * dy) || 1, drag = Math.max(-260, Math.min(260, (av - mal) * 7));
        var ax = -dx / av * drag + (-dy / av) * fart * 30;
        var ay = -dy / av * drag + (dx / av) * fart * 30;
        for (var j = 0; j < folk.length; j++) {
          if (j === i) continue; var g = folk[j]; if (g.A !== A && !(g.nara && f.nara)) continue;
          var qx = f.lx - g.lx, qy = f.ly - g.ly, e2 = qx * qx + qy * qy;
          if (e2 < 170 && e2 > 0.01) { ax += qx / e2 * 60; ay += qy / e2 * 60; }
        }
        /* De som dragits nära någon håller sig undan teamens symboler, så att både symbol och punkt går att träffa */
        if (f.nara) for (var t = 0; t < team.length; t++) {
          var tx = f.lx - team[t].lx, ty = f.ly - team[t].ly, td = Math.sqrt(tx * tx + ty * ty) || 1, fri = team[t].r0 * 1.5;
          if (td < fri) { ax += tx / td * (fri - td) * 40; ay += ty / td * (fri - td) * 40; }
        }
        f.vx = (f.vx + ax * dt) * 0.9; f.vy = (f.vy + ay * dt) * 0.9;
        f.lx += f.vx * dt; f.ly += f.vy * dt;
        /* Långt från sin samlingspunkt, som efter ett byte av kluster: glid dit på någon sekund */
        if (av > mal * 1.3) { var gl = Math.min(1, dt * 2.4) * (1 - mal * 1.3 / av); f.lx -= dx * gl; f.ly -= dy * gl; }
      }
    }
    function dra() {
      var T = vald ? teamAv[vald] : null, mitt = valdP || T, ett = [];
      folk.forEach(function (f) { f.G = null; f.nara = false; });
      if (valdP && valdP.par) valdP.par.forEach(function (q) { var o = andra(q, valdP); o.G = valdP; o.nara = true; ett.push(o); });
      if (T) folk.forEach(function (f) { if (f.T !== T && f.A !== T && f.par && f.par.some(function (q) { return andra(q, f).T === T; })) { f.G = T; f.nara = true; ett.push(f); } });
      /* två steg bort: de som har samtal med någon som har samtal med den valda */
      if (mitt) ett.forEach(function (f) { (f.par || []).forEach(function (q) { var o = andra(q, f); if (!o.G && o !== mitt && o.T !== mitt && o.A !== mitt) o.G = mitt; }); });
      if (paus) { for (var n = 0; n < 260; n++) svarm(0.03); projicera(); }
    }
    var fall = null, fallOm = 5; /* stjärnfall: ett i taget, med några sekunders mellanrum */
    function steg(dt) {
      tid += dt;
      svarm(dt); projicera();
      fallOm -= dt;
      if (fall) { fall.t += dt / 0.9; if (fall.t >= 1) fall = null; }
      else if (fallOm <= 0) { fallOm = 6 + rnd() * 9; var fv = 0.5 + rnd() * 0.5; fall = { x: rnd() * W * 0.8, y: rnd() * H * 0.35, dx: Math.cos(fv) * W * 0.34, dy: Math.sin(fv) * W * 0.34, t: 0 }; }
      sprites.forEach(function (s) { var m = spriteMal(s), k = Math.min(1, dt * 2.6); s.x += (m[0] - s.x) * k; s.y += (m[1] - s.y) * k; });
      /* Ljuspunkter: i vila längs registrets kanaler, i exemplet längs skedets pilar */
      nasta -= dt;
      if (skede === 0) {
        if (nasta <= 0 && fotoner.length < 90) {
          nasta = 0.16 + rnd() * 0.22;
          var k = rnd(), q;
          if (k < 0.42) { if (lager.samtal && par.length) { q = slumpPar(); if (rnd() * antal(q) < q.na) skjut(q.a, q.b, BLA, 0.6, 0.16); else skjut(q.b, q.a, BLA, 0.6, 0.16); } }
          else if (k < 0.7) { if (lager.direkt) skjut(folk[Math.floor(rnd() * folk.length)], karna, LILA, 0.55, 0.1); }
          else if (k < 0.86) { if (lager.samordning) skjut(karna, team[Math.floor(rnd() * team.length)], GULD, 0.7, 0.08); }
          else if (k < 0.95) { if (lager.samordning) skjut(team[1 + Math.floor(rnd() * (team.length - 1))], team[0], GULD, 0.5, 0.22); }
          else skjut(skydd, karna, TURKOS, 0.8, 0);
          if (blixt && rnd() < 0.5) skjut(blixt.fran, blixt.till, '#FFFFFF', 0.9, 0.16);
        }
      } else {
        pilTid -= dt;
        if (pilTid <= 0) { pilTid = 0.85; SKEDEN[skede - 1].pilar.forEach(function (p) { if (!p[3]) skjut(nod(p[0]), nod(p[1]), p[2], 0.85, 0.14); }); }
      }
      for (var n = fotoner.length - 1; n >= 0; n--) {
        var q = fotoner[n]; q.t += dt * q.fart;
        var pt = bana(q.a, q.b, Math.min(1, q.t), q.boj); q.spar.push(pt); if (q.spar.length > 9) q.spar.shift();
        if (q.t >= 1) { if (q.b.glod != null) q.b.glod = 1; fotoner.splice(n, 1); }
      }
      team.forEach(function (T) { T.glod = Math.max(0, T.glod - dt * 1.4); });
    }

    function etikett(text, x, y, farg, px) {
      c.font = '600 ' + px + 'px "Instrument Sans", system-ui, sans-serif';
      c.lineWidth = 3.5; c.strokeStyle = 'rgba(12,15,32,.92)'; c.lineJoin = 'round'; c.strokeText(text, x, y);
      c.fillStyle = farg; c.fillText(text, x, y);
    }
    function pil(a, b, farg, streckad) {
      var p0 = bana(a, b, 0.14, 0.14), i, p, q;
      c.strokeStyle = farg; c.lineWidth = streckad ? 1.2 : 2.2; c.globalAlpha = streckad ? 0.6 : 0.9; if (streckad) c.setLineDash([3, 5]);
      c.beginPath(); c.moveTo(p0[0], p0[1]);
      for (i = 0.18; i <= 0.861; i += 0.04) { p = bana(a, b, i, 0.14); c.lineTo(p[0], p[1]); }
      c.stroke(); c.setLineDash([]);
      p = bana(a, b, 0.86, 0.14); q = bana(a, b, 0.8, 0.14);
      var v = Math.atan2(p[1] - q[1], p[0] - q[0]), s = streckad ? 5 : 7;
      c.fillStyle = farg; c.beginPath(); c.moveTo(p[0] + Math.cos(v) * s, p[1] + Math.sin(v) * s);
      c.lineTo(p[0] + Math.cos(v + 2.5) * s, p[1] + Math.sin(v + 2.5) * s); c.lineTo(p[0] + Math.cos(v - 2.5) * s, p[1] + Math.sin(v - 2.5) * s); c.closePath(); c.fill();
      c.globalAlpha = 1;
    }

    function rita() {
      var liten = W < 560, S = skede ? SKEDEN[skede - 1] : null;
      c.clearRect(0, 0, W, H);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      var puls = stilla ? 0.5 : 0.5 + 0.5 * Math.sin(tid * 1.3), i, p;
      /* Rymden: två svaga töcken och en stjärnhimmel som glimmar */
      var nb = c.createRadialGradient(W * 0.16, H * 0.14, 0, W * 0.16, H * 0.14, Math.max(W, H) * 0.6);
      nb.addColorStop(0, 'rgba(120,96,210,.20)'); nb.addColorStop(0.5, 'rgba(70,60,150,.07)'); nb.addColorStop(1, 'rgba(12,15,32,0)');
      c.fillStyle = nb; c.fillRect(0, 0, W, H);
      nb = c.createRadialGradient(W * 0.88, H * 0.9, 0, W * 0.88, H * 0.9, Math.max(W, H) * 0.55);
      nb.addColorStop(0, 'rgba(60,150,170,.16)'); nb.addColorStop(0.5, 'rgba(40,90,140,.05)'); nb.addColorStop(1, 'rgba(12,15,32,0)');
      c.fillStyle = nb; c.fillRect(0, 0, W, H);
      c.save(); c.translate(W / 2, H / 2); c.rotate(-Math.atan2(H * 0.9, W)); c.scale(1, 0.2);
      nb = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(W, H) * 0.8);
      nb.addColorStop(0, 'rgba(170,160,255,.17)'); nb.addColorStop(0.5, 'rgba(120,150,240,.07)'); nb.addColorStop(1, 'rgba(12,15,32,0)');
      c.fillStyle = nb; c.beginPath(); c.arc(0, 0, Math.max(W, H) * 0.8, 0, TAU); c.fill(); c.restore();
      nb = c.createRadialGradient(W * 0.86, H * 0.12, 0, W * 0.86, H * 0.12, Math.max(W, H) * 0.34);
      nb.addColorStop(0, 'rgba(232,120,160,.13)'); nb.addColorStop(0.6, 'rgba(160,90,190,.04)'); nb.addColorStop(1, 'rgba(12,15,32,0)');
      c.fillStyle = nb; c.fillRect(0, 0, W, H);
      for (i = 0; i < stjarnor.length; i++) {
        var st = stjarnor[i], gl2 = stilla ? 0.75 : 0.55 + 0.45 * Math.sin(tid * st.fart + st.fas);
        var sx = st.x - vy * 60 * st.r, sy = st.y + vx * 60 * st.r;
        c.globalAlpha = (0.25 + st.r * 0.38) * gl2; c.fillStyle = st.ton < 0.14 ? '#FFE3B0' : st.ton < 0.3 ? '#BFD9FF' : '#FFFFFF';
        c.beginPath(); c.arc(sx, sy, st.r, 0, TAU); c.fill();
        if (st.r > 1.45) { c.globalAlpha *= 0.5; c.fillRect(sx - st.r * 3.2, sy - 0.3, st.r * 6.4, 0.6); c.fillRect(sx - 0.3, sy - st.r * 3.2, 0.6, st.r * 6.4); }
      }
      c.globalAlpha = 1;
      if (fall && !paus) { /* stjärnfall: ett ljust huvud med en svans som tonar ut */
        var hx = fall.x + fall.dx * fall.t, hy = fall.y + fall.dy * fall.t, sv = c.createLinearGradient(hx - fall.dx * 0.28, hy - fall.dy * 0.28, hx, hy), st2 = Math.sin(fall.t * Math.PI);
        sv.addColorStop(0, 'rgba(255,255,255,0)'); sv.addColorStop(1, 'rgba(255,244,214,' + (0.85 * st2).toFixed(3) + ')');
        c.strokeStyle = sv; c.lineWidth = 1.5; c.beginPath(); c.moveTo(hx - fall.dx * 0.28, hy - fall.dy * 0.28); c.lineTo(hx, hy); c.stroke();
      }
      /* Klotet: atmosfär, kropp med ljus från övre vänster, och ett gradnät som vrider sig sakta */
      var at = c.createRadialGradient(cx, cy, G * 0.9, cx, cy, G * 1.2);
      at.addColorStop(0, 'rgba(134,190,255,0)'); at.addColorStop(0.42, 'rgba(134,190,255,' + (0.20 + puls * 0.05).toFixed(3) + ')'); at.addColorStop(0.62, 'rgba(160,130,255,.09)'); at.addColorStop(1, 'rgba(12,15,32,0)');
      c.fillStyle = at; c.beginPath(); c.arc(cx, cy, G * 1.2, 0, TAU); c.fill();
      var kr0 = c.createRadialGradient(cx - G * 0.38, cy - G * 0.42, G * 0.05, cx, cy, G);
      kr0.addColorStop(0, '#2B3368'); kr0.addColorStop(0.55, '#171B3C'); kr0.addColorStop(1, '#090B1A');
      c.fillStyle = kr0; c.beginPath(); c.arc(cx, cy, G, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(cx, cy, G, 0, TAU); c.clip();
      /* Bikakan ligger kvar som mönster på klotets yta */
      var s = Math.max(22, R * 0.15), hh = s * Math.sqrt(3) / 2, rad = 0;
      c.lineWidth = 1;
      for (var y = cy - G - hh; y < cy + G + hh; y += hh, rad++) {
        for (var x = cx - G - s * 3 + (rad % 2 ? s * 1.5 : 0); x < cx + G + s; x += s * 3) {
          var av = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / G;
          c.strokeStyle = 'rgba(217,188,114,' + Math.max(0, 0.085 - av * 0.07).toFixed(3) + ')';
          hex(x, y, s * 0.96, 0); c.stroke();
        }
      }
      var snurr = stilla ? 0.3 : tid * 0.035, la, lo, forst;
      function ytp(lat, lon) { /* en punkt på klotets yta, med samma vaggning som resten */
        var x = Math.cos(lat) * Math.sin(lon), yy = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon);
        var x2 = x * Math.cos(vy) + z * Math.sin(vy), z2 = -x * Math.sin(vy) + z * Math.cos(vy);
        return [cx + x2 * G, cy + (yy * Math.cos(vx) - z2 * Math.sin(vx)) * G, yy * Math.sin(vx) + z2 * Math.cos(vx)];
      }
      c.lineWidth = 1; c.strokeStyle = 'rgba(134,218,245,.13)';
      for (lo = 0; lo < 12; lo++) {
        c.beginPath(); forst = true;
        for (la = -90; la <= 90; la += 6) { p = ytp(la / 180 * Math.PI, lo / 12 * TAU + snurr); if (p[2] < 0) { forst = true; continue; } c[forst ? 'moveTo' : 'lineTo'](p[0], p[1]); forst = false; }
        c.stroke();
      }
      for (la = -60; la <= 60; la += 30) {
        c.beginPath(); forst = true;
        for (lo = 0; lo <= 360; lo += 6) { p = ytp(la / 180 * Math.PI, lo / 180 * Math.PI); if (p[2] < 0) { forst = true; continue; } c[forst ? 'moveTo' : 'lineTo'](p[0], p[1]); forst = false; }
        c.stroke();
      }
      /* Navets sken och skuggan mot klotets kant */
      var gl = c.createRadialGradient(karna.x, karna.y, 0, karna.x, karna.y, G * 0.95);
      gl.addColorStop(0, 'rgba(226,200,134,' + (0.22 + puls * 0.07).toFixed(3) + ')'); gl.addColorStop(0.4, 'rgba(198,165,255,0.06)'); gl.addColorStop(1, 'rgba(12,15,32,0)');
      c.fillStyle = gl; c.fillRect(cx - G, cy - G, G * 2, G * 2);
      var kant = c.createRadialGradient(cx, cy, G * 0.72, cx, cy, G);
      kant.addColorStop(0, 'rgba(6,8,20,0)'); kant.addColorStop(1, 'rgba(6,8,20,.55)');
      c.fillStyle = kant; c.fillRect(cx - G, cy - G, G * 2, G * 2);
      c.restore();
      c.strokeStyle = 'rgba(150,200,255,.5)'; c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, G, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.6; c.beginPath(); c.arc(cx, cy, G - 1, Math.PI * 1.08, Math.PI * 1.46); c.stroke();

      /* Vreta Collective: fröet som omsluter allt, nu runt klotet */
      var fx = Math.min(W * 0.495, G * 1.09), fy = Math.min(H * 0.492, G * 1.075);
      c.strokeStyle = 'rgba(226,200,134,.45)'; c.lineWidth = 1.2;
      c.beginPath(); c.ellipse(cx, cy, fx, fy, 0, 0, TAU); c.stroke();
      [[0.07, 0.6, 2.6, '#F3E3B8'], [-0.045, 3.4, 1.9, '#BFD9FF'], [0.03, 5.1, 1.5, '#F2B6C9']].forEach(function (m) { /* tre månar i bana runt klotet */
        var a = m[1] + (stilla ? 0 : tid * m[0]), mx = cx + Math.cos(a) * fx, my = cy + Math.sin(a) * fy;
        var mg = c.createRadialGradient(mx, my, 0, mx, my, m[2] * 5); mg.addColorStop(0, 'rgba(255,255,255,.4)'); mg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = mg; c.beginPath(); c.arc(mx, my, m[2] * 5, 0, TAU); c.fill();
        c.fillStyle = m[3]; c.beginPath(); c.arc(mx, my, m[2], 0, TAU); c.fill();
      });
      c.strokeStyle = 'rgba(226,200,134,.14)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(cx, cy - fy); c.quadraticCurveTo(cx + fx * 1.25, cy, cx, cy + fy); c.quadraticCurveTo(cx - fx * 1.25, cy, cx, cy - fy); c.stroke();
      c.textAlign = 'left'; c.font = '500 ' + (liten ? 9 : 11) + 'px "DM Mono", ui-monospace, monospace'; c.fillStyle = 'rgba(226,200,134,.85)';
      c.fillText('VRETA COLLECTIVE', liten ? 10 : 16, liten ? 13 : 18); c.textAlign = 'center';

      /* Registrets kanaler mellan varje team och Hiven: samordning i guld (Eterns huvudansvar tjockare) och
         medlemmarnas direktkanaler i lila, så att de syns även när inget rör sig. Skyddet är streckat. */
      var dov = S ? 0.35 : 1;
      team.forEach(function (T) {
        var on = vald === T.t.namn;
        c.strokeStyle = GULD; c.globalAlpha = lager.samordning ? (on ? 0.9 : (vald || valdP ? 0.12 : 0.3)) * dov : 0; c.lineWidth = T.i === 0 ? 2.4 : 1.1;
        c.beginPath(); c.moveTo(T.x, T.y);
        for (var t = 0.05; t <= 1; t += 0.05) { var p = bana(T, karna, t, 0.08); c.lineTo(p[0], p[1]); }
        c.stroke();
        c.strokeStyle = LILA; c.globalAlpha = lager.direkt ? (on ? 0.8 : (vald || valdP ? 0.1 : 0.26)) * dov : 0; c.lineWidth = 1;
        c.beginPath(); c.moveTo(T.x, T.y);
        for (t = 0.05; t <= 1; t += 0.05) { p = bana(T, karna, t, -0.08); c.lineTo(p[0], p[1]); }
        c.stroke();
      });
      c.globalAlpha = 0.5 * dov; c.setLineDash([4, 6]); c.strokeStyle = TURKOS; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(skydd.x, skydd.y); c.lineTo(karna.x, karna.y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;

      /* Samtalen i flödet mellan teamen: blå bågar, tjockare ju fler kommentarer. Med ett team valt visas bara dess samtal. */
      if (lager.samtal && !S && !valdP) {
        (vald ? lagPar.filter(function (q) { return q.a.t.namn === vald || q.b.t.namn === vald; }) : lagPar.slice(0, 12)).forEach(function (q) {
          var k = q.v / storst;
          c.strokeStyle = BLA; c.globalAlpha = vald ? 0.3 + k * 0.6 : 0.1 + k * 0.4; c.lineWidth = 0.7 + k * 4.2;
          c.beginPath(); c.moveTo(q.a.x, q.a.y);
          for (var t = 0.05; t <= 1.001; t += 0.05) { var p = bana(q.a, q.b, t, 0.2); c.lineTo(p[0], p[1]); }
          c.stroke();
        });
        c.globalAlpha = 1;
      }
      /* En vald medlems samtal: en blå tråd till var och en som den har kommenterat eller fått svar av */
      var nara = {};
      if (valdP && !S && valdP.par && lager.samtal) {
        var mest = Math.max.apply(null, valdP.par.map(antal));
        valdP.par.forEach(function (q) {
          var o = andra(q, valdP), k = antal(q) / mest; nara[o.p.id] = 1;
          c.strokeStyle = BLA; c.globalAlpha = 0.25 + k * 0.6; c.lineWidth = 0.6 + k * 2.6;
          c.beginPath(); c.moveTo(valdP.x, valdP.y); c.lineTo(o.x, o.y); c.stroke();
        });
        c.globalAlpha = 1;
      }

      /* Medlemmarna */
      folk.forEach(function (f) {
        var on = valdP ? (f === valdP || nara[f.p.id]) : (!vald || vald === f.T.t.namn || f.nara);
        c.globalAlpha = (on ? 0.95 : 0.2) * (S ? 0.55 : 1) * (0.5 + 0.5 * Math.max(0, f.z)); c.fillStyle = klust === 'team' ? (EL[f.p.element] || f.T.t.farg) : f.T.t.farg;
        c.beginPath(); c.arc(f.x, f.y, (f === valdP ? 5 : on && (vald || valdP) ? 3.4 : 2.6) * f.s, 0, TAU); c.fill();
        if (on) { var ga = c.globalAlpha; c.globalAlpha = ga * (f === valdP ? 0.3 : 0.11); c.beginPath(); c.arc(f.x, f.y, (f === valdP ? 15 : 6) * f.s, 0, TAU); c.fill(); c.globalAlpha = ga; }
        if (f === valdP || f === hov) { c.globalAlpha = 1; c.strokeStyle = LJUS; c.lineWidth = 1.4; c.beginPath(); c.arc(f.x, f.y, 7.5, 0, TAU); c.stroke(); }
      });
      c.globalAlpha = 1;
      /* Repliken som visas: en pil från den som skrev till den som fick svaret */
      if (blixt && !S && lager.samtal) pil(blixt.fran, blixt.till, '#FFFFFF', false);

      /* Skedets samband som pilar, så att riktningen går att läsa även när inget rör sig */
      if (S) S.pilar.forEach(function (p) { pil(nod(p[0]), nod(p[1]), p[2], !!p[3]); });

      /* Ljuspunkterna med svans */
      fotoner.forEach(function (q) {
        for (var i = 0; i < q.spar.length; i++) {
          var p = q.spar[i], k = (i + 1) / q.spar.length;
          c.globalAlpha = k * 0.85; c.fillStyle = q.farg; c.beginPath(); c.arc(p[0], p[1], 0.8 + k * 2.2, 0, TAU); c.fill();
        }
      });
      c.globalAlpha = 1;

      /* Teamen: tre sammanhängande cirklar */
      var TRE = [[0, -0.42], [-0.44, 0.3], [0.44, 0.3]];
      team.forEach(function (T) {
        var sol = c.createRadialGradient(T.x, T.y, T.r * 0.3, T.x, T.y, T.r * 2.5);
        sol.addColorStop(0, T.t.farg); sol.addColorStop(1, 'rgba(12,15,32,0)');
        c.globalAlpha = (vald === T.t.namn ? 0.34 : 0.15) * (S ? 0.5 : 1); c.fillStyle = sol; c.beginPath(); c.arc(T.x, T.y, T.r * 2.5, 0, TAU); c.fill(); c.globalAlpha = 1;
        var on = vald === T.t.namn, r = T.r * (1 + T.glod * 0.07), k = r * 0.56, med = S && S.pilar.some(function (p) { return p[0] === T.t.namn || p[1] === T.t.namn; });
        c.globalAlpha = (vald && !on) || (S && !med) ? 0.5 : 1;
        if (T.glod > 0 || on || med) { c.shadowColor = T.t.farg; c.shadowBlur = 12 + T.glod * 20; }
        TRE.forEach(function (o) { c.beginPath(); c.arc(T.x + o[0] * r, T.y + o[1] * r, k, 0, TAU); c.fillStyle = on ? '#232A52' : '#161A36'; c.fill(); });
        c.shadowBlur = 0; c.lineWidth = on ? 2.6 : 1.7; c.strokeStyle = T.t.farg;
        TRE.forEach(function (o) { c.beginPath(); c.arc(T.x + o[0] * r, T.y + o[1] * r, k, 0, TAU); c.stroke(); });
        etikett(T.t.namn + (klust === 'team' ? ' · ' + T.t.antal : T.antal ? ' · ' + T.antal : ''), T.x, T.y + r * 0.86 + (liten ? 9 : 12), LJUS, liten ? 11 : 13.5);
        c.globalAlpha = 1;
      });

      /* Samlingspunkterna för element: en ring i elementets färg, bara när man klustrar så */
      if (klust === 'element') grupper.forEach(function (g) {
        c.globalAlpha = S ? 0.5 : 1; c.strokeStyle = g.farg; c.lineWidth = 1.6; c.setLineDash([2, 4]);
        c.beginPath(); c.arc(g.x, g.y, g.r, 0, TAU); c.stroke(); c.setLineDash([]);
        etikett(g.namn + ' · ' + g.antal, g.x, g.y, g.farg, liten ? 11 : 13); c.globalAlpha = 1;
      });

      /* Säkerhetsstaben: en sköld mellan ringen och kärnan */
      if (D.skydd) {
        var q = skydd.r; c.globalAlpha = S ? 0.5 : 1; c.beginPath();
        c.moveTo(skydd.x, skydd.y - q); c.lineTo(skydd.x + q * 0.9, skydd.y - q * 0.55); c.lineTo(skydd.x + q * 0.9, skydd.y + q * 0.1);
        c.quadraticCurveTo(skydd.x + q * 0.9, skydd.y + q * 0.8, skydd.x, skydd.y + q * 1.1);
        c.quadraticCurveTo(skydd.x - q * 0.9, skydd.y + q * 0.8, skydd.x - q * 0.9, skydd.y + q * 0.1); c.lineTo(skydd.x - q * 0.9, skydd.y - q * 0.55); c.closePath();
        c.fillStyle = '#12152A'; c.fill(); c.strokeStyle = TURKOS; c.lineWidth = 1.8; c.stroke();
        c.fillStyle = TURKOS; c.beginPath(); c.arc(skydd.x, skydd.y, q * 0.22, 0, TAU); c.fill(); c.globalAlpha = 1;
      }

      /* Exemplets kolonier: öppna sexkanter, med sina sprites som fyruddiga stjärnor */
      kolonier.forEach(function (K) {
        c.globalAlpha = S ? 1 : 0.62;
        hex(K.x, K.y, K.r, 0); c.fillStyle = 'rgba(12,15,32,.55)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = LJUS; c.stroke();
        etikett('Koloni ' + K.k.namn + (liten ? '' : ' (exempel)'), K.x, K.y - K.r * 1.75 - (liten ? 9 : 11), LJUS, liten ? 10.5 : 12.5);
        if (liten) etikett('exempel', K.x, K.y + K.r * 1.75 + 10, LJUS, 9.5);
        c.globalAlpha = 1;
      });
      sprites.forEach(function (sp) {
        if (vidUppdrag(sp) && sp.hem.k.id !== 'plats') { /* lånad sprite: en lila tråd hem */
          c.strokeStyle = LILA; c.globalAlpha = 0.7; c.lineWidth = 1; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(sp.x, sp.y); c.lineTo(sp.hem.x, sp.hem.y); c.stroke(); c.setLineDash([]);
        }
        c.globalAlpha = S ? 1 : 0.62; stjarna(sp.x, sp.y, liten ? 5.5 : 7); c.fillStyle = sp.kan === 'samordning' ? GULD : sp.kan === 'mat' ? '#F29A70' : '#B4C77A'; c.fill(); c.globalAlpha = 1;
      });

      /* Uppdraget: en romb */
      if (S && !S.utanUppdrag) {
        var u = uppdrag.r;
        c.shadowColor = GULD; c.shadowBlur = 14;
        c.beginPath(); c.moveTo(uppdrag.x, uppdrag.y - u); c.lineTo(uppdrag.x + u, uppdrag.y); c.lineTo(uppdrag.x, uppdrag.y + u); c.lineTo(uppdrag.x - u, uppdrag.y); c.closePath();
        c.fillStyle = GULD; c.fill(); c.shadowBlur = 0;
        etikett('Uppdrag: odlingsdag', uppdrag.x, uppdrag.y + u + (liten ? 10 : 13), LJUS, liten ? 10.5 : 12.5);
      }

      /* Hiven: en fylld sexkant */
      var kr = Math.max(26, R * 0.185) * (1 + puls * 0.03);
      c.shadowColor = GULD; c.shadowBlur = 24 + puls * 20;
      var fyll = c.createLinearGradient(karna.x, karna.y - kr, karna.x, karna.y + kr); fyll.addColorStop(0, '#F0DCA4'); fyll.addColorStop(1, '#C9A85A');
      hex(karna.x, karna.y, kr, 0); c.fillStyle = fyll; c.fill(); c.shadowBlur = 0;
      hex(karna.x, karna.y, kr * 0.8, 0); c.strokeStyle = 'rgba(18,21,42,.35)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#12152A'; c.font = 'italic 600 ' + Math.round(kr * 0.44) + 'px "Bodoni Moda", Didot, Georgia, serif';
      c.fillText(D.hive.namn, karna.x, karna.y + 1);

      /* Namn på vald medlem, medlem under pekaren och parterna i repliken som visas */
      if (!S) {
        var skyltar = []; if (blixt) skyltar.push(blixt.fran, blixt.till); if (valdP) skyltar.push(valdP); if (hov) skyltar.push(hov);
        skyltar.filter(function (f, i) { return skyltar.indexOf(f) === i; }).forEach(function (f) {
          c.textAlign = f.x < 90 ? 'left' : f.x > W - 90 ? 'right' : 'center';
          etikett(f.p.namn, f.x + (c.textAlign === 'left' ? 10 : c.textAlign === 'right' ? -10 : 0), f.y - 14, LJUS, liten ? 11 : 12.5);
        });
        c.textAlign = 'center';
      }

      /* Skedet står också i bilden */
      if (S) { c.textAlign = 'right'; c.font = '500 ' + (liten ? 9 : 11) + 'px "DM Mono", ui-monospace, monospace'; c.fillStyle = 'rgba(226,200,134,.95)'; c.fillText('EXEMPEL · ' + (liten ? skede + '/' + SKEDEN.length : 'SKEDE ' + skede + ' AV ' + SKEDEN.length) + ' · ' + S.namn.toUpperCase(), W - (liten ? 10 : 16), liten ? 13 : 18); c.textAlign = 'center'; }
    }

    function slinga(nu) {
      ram = 0;
      var dt = Math.min(0.05, (nu - senast) / 1000 || 0.016); senast = nu;
      if (!paus) steg(dt);
      rita();
      if (!paus && !d.hidden) ram = w.requestAnimationFrame(slinga);
    }
    function ga() { if (!ram && !paus && !d.hidden) { senast = w.performance.now(); ram = w.requestAnimationFrame(slinga); } }
    /* När inget rör sig: ställ spritarna på plats och rita om */
    function ritaStilla() { if (paus) { sprites.forEach(function (s) { var m = spriteMal(s); s.x = m[0]; s.y = m[1]; }); rita(); } }

    /* Panelen bredvid ytan */
    function visaHive() {
      vald = null; valdP = null; blixt = null; dra();
      $('hiven-panel').innerHTML = '<p class="label">Navet</p><h2>' + esc(D.hive.namn) + '</h2>' +
        '<dl><dt>Roll</dt><dd>Högsta samordnande intelligens för kolonierna. Ansvarig inför Årsringen och Etern. Bär gemensamt minne och resursramar.</dd>' +
        '<dt>Syfte</dt><dd>' + esc(D.hive.purpose) + '</dd><dt>Vision</dt><dd>' + esc(D.hive.vision) + '</dd><dt>Principer</dt><dd>' + esc(D.hive.principles) + '</dd>' +
        (D.hive.lage ? '<dt>Läge</dt><dd>Under ' + esc(D.hive.lage) + '. Lokal pilot.</dd>' : '') +
        (D.huvudansvar ? '<dt>Huvudansvar</dt><dd>' + esc(D.huvudansvar) + ', Team Etern</dd>' : '') +
        (D.skydd ? '<dt>' + esc(D.skydd.namn) + '</dt><dd>' + esc(D.skydd.roll) + '. ' + esc(D.skydd.syfte) + (D.skydd.medlemmar && D.skydd.medlemmar.length ? ' I staben ingår ' + esc(D.skydd.medlemmar.join(', ')) + '.' : '') + '</dd>' : '') + '</dl>';
      markera(); strom(); ritaStilla();
    }
    function sag(t) { if (!skede) $('hiven-logg').textContent = t; }
    function visaTeam(namn) {
      var T = teamAv[namn]; if (!T) return; vald = namn; valdP = null; blixt = null; T.glod = paus ? 0 : 1; dra();
      var m = D.personer.filter(function (p) { return p.teams.indexOf(namn) >= 0; });
      $('hiven-panel').innerHTML = '<p class="label" style="color:' + T.t.farg + '">Team · ' + m.length + ' medlemmar</p><h2>' + esc(namn) + '</h2>' +
        '<p class="ord">' + esc(T.t.ord) + '</p>' +
        (T.t.samordnare ? '<p><b>Samordnare mot Hiven:</b> ' + esc(T.t.samordnare) + '</p>' : '') +
        (D.direktkanal ? '<p><b>Direktkanal för var och en:</b> ' + esc(D.direktkanal.toLowerCase()) + '.</p>' : '') +
        (par.length ? '<h3>Samtal i flödet</h3><p>' + tal(skrivit[namn]) + ' kommentarer skrivna, ' + tal(fatt[namn]) + ' mottagna, varav ' + tal(matris[namn][namn]) + ' inom teamet. Talen räknar varje medlem till sitt första team.</p>' +
          '<ul class="staplar">' + D.team.filter(function (t) { return t.namn !== namn && matris[namn][t.namn] + matris[t.namn][namn] > 0; }).sort(function (x, y) { return matris[namn][y.namn] + matris[y.namn][namn] - matris[namn][x.namn] - matris[x.namn][namn]; }).map(function (t) {
            var ut = matris[namn][t.namn], inn = matris[t.namn][namn], mx = Math.max(skrivit[namn], fatt[namn], 1);
            return '<li><button type="button" data-team="' + esc(t.namn) + '"><span>' + esc(t.namn) + '</span><i style="--b:' + (ut / mx * 100).toFixed(1) + '%;--c:' + t.farg + '"></i><em>' + ut + ' till · ' + inn + ' från</em></button></li>';
          }).join('') + '</ul>' : '') +
        '<h3>Medlemmar</h3><ul class="folk">' + m.map(function (p) { var n = '<b>' + esc(p.namn) + '</b><span>' + esc(p.roll) + '</span>'; return '<li>' + (folkAv[p.id] ? '<button type="button" data-p="' + esc(p.id) + '">' + n + '</button>' : n) + '</li>'; }).join('') + '</ul>';
      markera(); strom(); ritaStilla();
    }
    /* En medlem: vem den samtalar med i flödet och de senaste replikerna */
    function visaPerson(id) {
      var f = folkAv[id]; if (!f) return; valdP = f; vald = null; blixt = null; dra();
      var l = (f.par || []).slice().sort(function (x, y) { return antal(y) - antal(x); }), mx = l.length ? antal(l[0]) : 1, n = 0, ut = 0;
      l.forEach(function (q) { n += antal(q); ut += q.a === f ? q.na : q.nb; });
      $('hiven-panel').innerHTML = '<p class="label" style="color:' + f.T.t.farg + '">Medlem · ' + esc(f.p.teams.join(', ') || f.T.t.namn) + '</p><h2>' + esc(f.p.namn) + '</h2>' +
        '<p class="ord">' + esc(f.p.roll) + '</p>' + (f.p.sida ? '<p><a href="/medlem/' + esc(f.p.id) + '">Till ' + esc(gen(f.p.namn.split(' ')[0])) + ' sida</a></p>' : '') +
        (l.length ? '<h3>Samtal i flödet</h3><p>' + ut + ' kommentarer skrivna och ' + (n - ut) + ' mottagna, i samtal med ' + l.length + ' medlemmar.</p>' +
          '<ul class="staplar">' + l.slice(0, 8).map(function (q) { var o = andra(q, f); return '<li><button type="button" data-p="' + esc(o.p.id) + '"><span>' + esc(o.p.namn) + '</span><i style="--b:' + (antal(q) / mx * 100).toFixed(1) + '%;--c:' + o.T.t.farg + '"></i><em>' + antal(q) + '</em></button></li>'; }).join('') + '</ul>'
          : f.p.id === 'mattias-seger' ? '<p>Mattias är en verklig person. Hans kommentarer tas inte med i underlaget.</p>' : '<p>Inga samtal i flödet finns i underlaget för ' + esc(f.p.namn.split(' ')[0]) + '.</p>');
      markera(); strom(); ritaStilla();
    }
    /* Senaste replikerna, för allt eller för det som är valt. Ett tryck visar repliken i bilden. */
    var visade = [];
    function strom() {
      var ruta = $('hiven-k-strom'); if (!ruta) return;
      visade = par.filter(function (q) { return q.text && (valdP ? (q.a === valdP || q.b === valdP) : vald ? (q.a.T.t.namn === vald || q.b.T.t.namn === vald) : true); })
        .sort(function (x, y) { return x.dat < y.dat ? 1 : x.dat > y.dat ? -1 : 0; }).slice(0, 12);
      $('hiven-k-strom-rub').textContent = 'Repliker ur flödet' + (valdP ? ' · ' + valdP.p.namn : vald ? ' · ' + vald : '');
      ruta.innerHTML = visade.length ? visade.map(function (q, i) {
        var fr = q.dir ? q.b : q.a, ti = q.dir ? q.a : q.b;
        return '<li><button type="button" data-rad="' + i + '"><span class="vem"><i style="background:' + fr.T.t.farg + '"></i>' + esc(fr.p.namn) + ' → ' + esc(ti.p.namn) + '<time datetime="' + esc(q.dat) + '">' + dag(q.dat) + '</time></span>' + esc(q.text) + '</button></li>';
      }).join('') : '<li class="tom">Inga repliker i underlaget för det här urvalet.</li>';
    }
    function visaReplik(q) {
      var fr = q.dir ? q.b : q.a, ti = q.dir ? q.a : q.b;
      if (skede) { stopp(); tillSkede(0); }
      blixt = { fran: fr, till: ti }; if (!paus) for (var i = 0; i < 3; i++) skjut(fr, ti, '#FFFFFF', 0.7 + i * 0.25, 0.16);
      $('hiven-logg').textContent = fr.p.namn + ' kommenterade ' + gen(ti.p.namn) + ' inlägg ' + dag(q.dat) + '.';
      if (w.matchMedia && w.matchMedia('(max-width: 979px)').matches) duk.scrollIntoView({ block: 'center', behavior: stilla ? 'auto' : 'smooth' });
      ritaStilla();
    }
    function markera() { Array.prototype.forEach.call(d.querySelectorAll('#hiven-val button'), function (b) { b.setAttribute('aria-pressed', String((b.dataset.team || '') === (vald || ''))); }); }

    $('hiven-val').innerHTML = '<li><button type="button" data-team="" style="--c:' + GULD + '" aria-pressed="true">' + esc(D.hive.namn) + '</button></li>' +
      D.team.map(function (t) { return '<li><button type="button" data-team="' + esc(t.namn) + '" style="--c:' + t.farg + '" aria-pressed="false">' + esc(t.namn) + ' · ' + t.antal + '</button></li>'; }).join('');
    $('hiven-val').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.team) { visaTeam(b.dataset.team); sag(b.dataset.team + ' valt.'); } else { visaHive(); sag(D.hive.namn + ' valt.'); } });
    function narmast(e, grans) {
      var b = duk.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, bast = null, d2 = grans * grans;
      folk.forEach(function (f) { var q = (x - f.x) * (x - f.x) + (y - f.y) * (y - f.y); if (q < d2) { d2 = q; bast = f; } });
      return { f: bast, x: x, y: y };
    }
    duk.addEventListener('click', function (e) {
      var n = narmast(e, 13), traff = null;
      team.forEach(function (T) { if ((n.x - T.x) * (n.x - T.x) + (n.y - T.y) * (n.y - T.y) < T.r * T.r * 1.5) traff = T; });
      if (skede) { if (!n.f && !traff) return; stopp(); tillSkede(0); } /* ett tryck i tomma ytan avbryter inte exemplet */
      /* Mitt på teamets symbol väljs teamet, även om en medlem råkar ligga där på en smal skärm */
      var mitt = traff && (n.x - traff.x) * (n.x - traff.x) + (n.y - traff.y) * (n.y - traff.y) < traff.r * traff.r * 0.72;
      if (n.f && (!mitt || n.f.nara)) { visaPerson(n.f.p.id); sag(n.f.p.namn + ' vald.'); return; }
      if (traff) { visaTeam(traff.t.namn); sag(traff.t.namn + ' valt.'); } else { visaHive(); sag(D.hive.namn + ' valt.'); }
    });
    duk.addEventListener('mousemove', function (e) { var f = skede ? null : narmast(e, 11).f; if (f !== hov) { hov = f; if (paus) rita(); } });
    duk.addEventListener('mouseleave', function () { if (hov) { hov = null; if (paus) rita(); } });
    /* Knappar i panelen och i kanalrutorna väljer team, medlem eller replik */
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#hiven-panel button, #hiven-kanaler button, .kluster button'); if (!b) return;
      if (b.dataset.rad != null) { if (visade[b.dataset.rad]) visaReplik(visade[b.dataset.rad]); return; }
      if (b.dataset.kluster) { klustra(b.dataset.kluster); return; }
      if (b.dataset.lager) { lager[b.dataset.lager] = !lager[b.dataset.lager]; b.setAttribute('aria-pressed', String(lager[b.dataset.lager])); fotoner.length = 0; if (paus) rita(); return; } /* ett lager avbryter inte exemplet */
      var iPanel = !!b.closest('#hiven-panel');
      if (skede) { stopp(); tillSkede(0); }
      if (b.dataset.p) { visaPerson(b.dataset.p); sag(folkAv[b.dataset.p].p.namn + ' vald.'); }
      else if (b.dataset.team) { visaTeam(b.dataset.team); sag(b.dataset.team + ' valt.'); }
      /* Panelens innehåll byts ut, så fokus flyttas till panelen i stället för att försvinna */
      if (iPanel) $('hiven-panel').focus(); else if (w.matchMedia && w.matchMedia('(max-width: 979px)').matches) $('hiven-panel').scrollIntoView({ block: 'nearest', behavior: stilla ? 'auto' : 'smooth' });
    });

    /* Exemplet: sex skeden som går att stega eller spela upp */
    var logg = $('hiven-logg'), ruta = $('hiven-skede'), fk = $('hiven-forra'), nk = $('hiven-nasta'), sk = $('hiven-spela');
    function stopp() { if (spelar) { w.clearInterval(spelar); spelar = null; } sk.textContent = 'Spela exemplet'; }
    function tillSkede(n) {
      skede = Math.max(0, Math.min(SKEDEN.length, n)); fotoner.length = 0; pilTid = 0; if (skede && (vald || valdP || blixt)) visaHive();
      var S = skede ? SKEDEN[skede - 1] : null;
      ruta.innerHTML = S ? '<b>Exempel · skede ' + skede + ' av ' + SKEDEN.length + ' · ' + esc(S.namn) + '</b>' + esc(S.text)
        : '<b>Exempel: en öppen odlingsdag</b>Följ ett uppdrag genom de sex skedena, från signal till gemensam kunskap. Kolonierna Plats och Kök är exempel. I Hivens publicerade data finns ännu inga kolonier.';
      logg.textContent = '';
      fk.disabled = skede === 0; nk.textContent = skede === SKEDEN.length ? 'Börja om' : skede === 0 ? 'Första skedet' : 'Nästa skede';
      Array.prototype.forEach.call(d.querySelectorAll('#hiven-skeden li'), function (li, i) { if (i === skede - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      ritaStilla();
    }
    nk.addEventListener('click', function () { stopp(); tillSkede(skede === SKEDEN.length ? 0 : skede + 1); });
    fk.addEventListener('click', function () { stopp(); tillSkede(skede - 1); });
    sk.addEventListener('click', function () {
      if (spelar) { stopp(); return; }
      if (paus) { paus = false; pausText(); ga(); } /* uppspelning kräver rörelse; knappen är dold för den som valt minska rörelse */
      tillSkede(1); sk.textContent = 'Stoppa uppspelningen';
      spelar = w.setInterval(function () { if (paus || d.hidden) return; if (skede >= SKEDEN.length) { stopp(); return; } tillSkede(skede + 1); }, 6500);
    });

    var pk = $('hiven-paus');
    function pausText() { pk.textContent = paus ? 'Starta rörelsen' : 'Pausa rörelsen'; }
    pk.addEventListener('click', function () { paus = !paus; pausText(); if (paus) { stopp(); ritaStilla(); } else ga(); });
    pausText(); sk.hidden = stilla;
    d.addEventListener('visibilitychange', function () { if (!d.hidden) ga(); });
    w.addEventListener('resize', function () { matt(); if (paus) rita(); });

    $('hiven-tal').innerHTML = [[D.team.length, 'team'], [D.personer.length, 'medlemmar'], [D.direktkanaler, 'direktkanaler'], [SKEDEN.length, 'skeden'], [D.principer.length, 'holonprinciper']]
      .map(function (x) { return '<li><b>' + x[0] + '</b> ' + x[1] + '</li>'; }).join('');
    $('hiven-lista').innerHTML = D.team.map(function (t) { return '<li><b style="color:' + t.farg + '">' + esc(t.namn) + '</b> – ' + esc(t.ord) + '. ' + t.antal + ' medlemmar' + (t.samordnare ? ', samordnare mot Hiven är ' + esc(t.samordnare) : '') + '.</li>'; }).join('');
    $('hiven-principer').innerHTML = D.principer.map(function (p) { return '<li><b>' + esc(p.id) + ' · ' + esc(p.namn) + '</b><span>' + esc(p.fraga) + '</span></li>'; }).join('');
    $('hiven-skeden').innerHTML = SKEDEN.map(function (S) { return '<li><b>' + esc(S.namn) + '</b><span>' + esc(S.text) + '</span></li>'; }).join('');

    /* Läget i kanalerna: verkliga tal ur flödet, och ärliga nollor för det som inte har lämnat piloten */
    if ($('hiven-kanaler')) {
      var mxT = 1; D.team.forEach(function (t) { mxT = Math.max(mxT, skrivit[t.namn], fatt[t.namn]); });
      var mxM = 1; D.team.forEach(function (t) { D.team.forEach(function (u) { mxM = Math.max(mxM, matris[t.namn][u.namn]); }); });
      $('hiven-k-tal').innerHTML = par.length ? '<b>' + tal(totalt) + '</b> kommentarer mellan <b>' + par.length.toLocaleString('sv-SE') + '</b> par av medlemmar, till och med ' + dag(SM.till) + ' ' + SM.till.slice(0, 4) + '.' : 'Samtalen kunde inte hämtas just nu.';
      $('hiven-k-tryck').innerHTML = D.team.map(function (t) {
        return '<li><button type="button" data-team="' + esc(t.namn) + '"><span>' + esc(t.namn) + '</span><i style="--b:' + (skrivit[t.namn] / mxT * 100).toFixed(1) + '%;--c:' + t.farg + '"></i><i class="in" style="--b:' + (fatt[t.namn] / mxT * 100).toFixed(1) + '%;--c:' + t.farg + '"></i><em>' + tal(skrivit[t.namn]) + ' skrivna · ' + tal(fatt[t.namn]) + ' mottagna</em></button></li>';
      }).join('');
      $('hiven-k-matris').innerHTML = '<caption class="dold">Kommentarer i flödet mellan teamen. Raden är teamet som skriver, kolumnen teamet som får kommentaren.</caption><thead><tr><td></td>' + D.team.map(function (t) { return '<th scope="col" title="' + esc(t.namn) + '"><i style="background:' + t.farg + '"></i><span aria-hidden="true">' + esc(t.namn.slice(0, 3)) + '</span><span class="dold">' + esc(t.namn) + '</span></th>'; }).join('') + '</tr></thead><tbody>' +
        D.team.map(function (t) { return '<tr><th scope="row"><button type="button" data-team="' + esc(t.namn) + '"><i style="background:' + t.farg + '"></i>' + esc(t.namn) + '</button></th>' + D.team.map(function (u) { var v = matris[t.namn][u.namn]; var h = v ? 0.12 + 0.88 * Math.sqrt(v / mxM) : 0; return '<td' + (h > 0.6 ? ' class="ljus"' : '') + ' style="--v:' + h.toFixed(2) + '" title="' + esc(t.namn + ' har skrivit ' + v + ' kommentarer till ' + u.namn) + '">' + v + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
      var tysta = D.team.filter(function (t) { return !skrivit[t.namn] && !fatt[t.namn]; }).map(function (t) { return t.namn; });
      $('hiven-k-tysta').textContent = par.length && tysta.length ? tysta.join(' och ') + ' har inga samtal i underlaget.' : '';
      var ny = NY && NY.poster ? NY.poster.slice(0, 5) : [];
      $('hiven-k-nytt').innerHTML = ny.length ? ny.map(function (x) { var r = '<time datetime="' + esc(x.datum) + '">' + dag(x.datum) + '</time><b>' + esc(x.titel) + '</b><span>' + esc(x.team || '') + '</span>'; return '<li>' + (/^\/[^/]/.test(x.lank || '') ? '<a href="' + esc(x.lank) + '">' + r + '</a>' : r) + '</li>'; }).join('') : '<li class="tom">Nyheterna kunde inte hämtas just nu.</li>';
      $('hiven-k-hive').innerHTML = [[D.team.length, 'samordnare mot Hiven'], [D.direktkanaler, 'direktkanaler'], [0, 'kolonier'], [0, 'uppdrag'], [0, 'psi-lån'], [0, 'anrop till Hiven']].map(function (x) { return '<li' + (x[0] ? '' : ' class="noll"') + '><b>' + x[0] + '</b>' + x[1] + '</li>'; }).join('');
    }

    matt(); visaHive(); tillSkede(0);
    klustra('team');
    if (stilla) { for (var n = 0; n < 240; n++) steg(0.03); fotoner.length = 0; team.forEach(function (T) { T.glod = 0; }); rita(); } else ga();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { if (paus) rita(); });
  }

  function las(u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  Promise.all([fetch('/data/hiven.json').then(function (r) { return r.json(); }), las('/data/hiven-samtal.json'), las('/data/nytt.json')]).then(function (x) { starta(x[0], x[1], x[2]); }, function () {
    var p = $('hiven-panel'); if (p) p.innerHTML = '<p>Hiven kunde inte hämtas just nu. Ladda om sidan.</p>';
  });
})(window, document);
