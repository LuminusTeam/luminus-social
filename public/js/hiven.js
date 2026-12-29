/* Hiven – Vreta Collective. Ritar Hiven efter Vretas eget koncept (Systemdokument 0.7, 12 december 2026):
   formen bär typen – kollektivet som ett omslutande frö, Hiven som fylld sexkant, kolonin som öppen sexkant,
   teamet som tre cirklar, medlemmen som punkt, spriten som fyruddig stjärna, uppdraget som romb.
   Rörelsen går från källa till mottagare: guld för arbete och utbyte, lila för behov och psi,
   blått för dialog och reflektion, grönt för återkoppling och återbruk.
   Team, medlemmar och kanaler kommer ur registret (/data/hiven.json). Kolonierna, spritarna och uppdraget
   är ett EXEMPEL som visar de sex skedena; i Hivens publicerade data finns ännu inga kolonier.
   Ljuspunkterna visar vilka kanaler som finns. De är inte enskilda meddelanden i realtid.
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

  function starta(D) {
    var duk = $('hiven-duk'), c = duk.getContext('2d');
    var rnd = slump(20261229);
    var W = 0, H = 0, cx = 0, cy = 0, R = 0, ex = 0, ey = 0, dpr = 1;
    var team = D.team.map(function (t, i) { return { t: t, i: i, x: 0, y: 0, r: 0, glod: 0 }; });
    var teamAv = {}; team.forEach(function (T) { teamAv[T.t.namn] = T; });
    var skydd = { x: 0, y: 0, r: 0, t: { namn: D.skydd ? D.skydd.namn : '', farg: TURKOS } };
    var hemAv = function (p) { return teamAv[p.team] || (D.skydd && p.team === D.skydd.namn ? skydd : null); };
    var folk = D.personer.filter(hemAv).map(function (p) {
      return { p: p, T: hemAv(p), x: 0, y: 0, vx: 0, vy: 0, v: rnd() * TAU, bana: 0.55 + rnd() * 0.75, fart: (0.25 + rnd() * 0.35) * (rnd() < 0.5 ? -1 : 1), satt: false };
    });
    var karna = { x: 0, y: 0 }, uppdrag = { x: 0, y: 0, r: 0 };
    var kolonier = KOLONIER.map(function (k) { return { k: k, x: 0, y: 0, r: 0 }; });
    var sprites = [];
    kolonier.forEach(function (K) { K.k.sprites.forEach(function (kan, i) { sprites.push({ hem: K, nr: i, kan: kan, x: 0, y: 0, v: rnd() * TAU }); }); });
    var punkt = { hive: karna, uppdrag: uppdrag }; kolonier.forEach(function (K) { punkt[K.k.id] = K; });
    var fotoner = [], vald = null, paus = stilla, tid = 0, senast = 0, ram = 0, nasta = 0, pilTid = 0;
    var skede = 0, spelar = null; /* skede 0 = vila, 1–6 = exemplets skeden */

    function matt() {
      var b = duk.getBoundingClientRect(), gx = {};
      team.concat([skydd]).forEach(function (T) { gx[T.t.namn] = [T.x, T.y]; });
      dpr = Math.min(w.devicePixelRatio || 1, 2);
      W = Math.max(280, b.width); H = Math.max(280, b.height);
      duk.width = Math.round(W * dpr); duk.height = Math.round(H * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = W / 2; cy = H / 2 - 4; karna.x = cx; karna.y = cy;
      var rx = W * 0.385, ry = H * 0.355; R = Math.min(rx, ry);
      /* På breda skärmar blir ringen en liggande ellips så att ytan utnyttjas */
      ex = Math.min(rx, R * 1.45); ey = R;
      team.forEach(function (T) {
        var a = T.i / team.length * TAU - Math.PI / 2;
        T.x = cx + Math.cos(a) * ex; T.y = cy + Math.sin(a) * ey; T.r = Math.max(15, R * 0.135);
      });
      skydd.r = Math.max(10, R * 0.08);
      var sa = -Math.PI / 2 + TAU / team.length / 2;
      skydd.x = cx + Math.cos(sa) * ex * 0.5; skydd.y = cy + Math.sin(sa) * ey * 0.5;
      kolonier.forEach(function (K) { var a = K.k.vinkel / 360 * TAU; K.x = cx + Math.cos(a) * ex * 0.56; K.y = cy + Math.sin(a) * ey * 0.56; K.r = Math.max(13, R * 0.105); });
      uppdrag.x = cx; uppdrag.y = cy + ey * 0.56; uppdrag.r = Math.max(11, R * 0.085);
      folk.forEach(function (f) { var g = gx[f.T.t.namn]; if (f.satt && g) { f.x += f.T.x - g[0]; f.y += f.T.y - g[1]; } });
      folk.forEach(function (f) { if (!f.satt) { f.x = f.T.x + Math.cos(f.v) * f.T.r * (1.4 + f.bana * 0.5); f.y = f.T.y + Math.sin(f.v) * f.T.r * (1.4 + f.bana * 0.5); f.satt = true; } });
      sprites.forEach(function (s) { var m = spriteMal(s); s.x = m[0]; s.y = m[1]; });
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

    function steg(dt) {
      tid += dt;
      /* Svärmen: varje medlem dras till en bana kring sitt team, håller avstånd till grannarna och följer med i varvet */
      for (var i = 0; i < folk.length; i++) {
        var f = folk[i], T = f.T, dx = f.x - T.x, dy = f.y - T.y, av = Math.sqrt(dx * dx + dy * dy) || 1;
        var mal = T.r * (1.45 + f.bana * 0.6);
        var ax = -dx / av * (av - mal) * 7 + (-dy / av) * f.fart * 30;
        var ay = -dy / av * (av - mal) * 7 + (dx / av) * f.fart * 30;
        for (var j = 0; j < folk.length; j++) {
          if (j === i) continue; var g = folk[j]; if (g.T !== T) continue;
          var qx = f.x - g.x, qy = f.y - g.y, e2 = qx * qx + qy * qy;
          if (e2 < 170 && e2 > 0.01) { ax += qx / e2 * 60; ay += qy / e2 * 60; }
        }
        f.vx = (f.vx + ax * dt) * 0.9; f.vy = (f.vy + ay * dt) * 0.9;
        f.x += f.vx * dt; f.y += f.vy * dt;
      }
      sprites.forEach(function (s) { var m = spriteMal(s), k = Math.min(1, dt * 2.6); s.x += (m[0] - s.x) * k; s.y += (m[1] - s.y) * k; });
      /* Ljuspunkter: i vila längs registrets kanaler, i exemplet längs skedets pilar */
      nasta -= dt;
      if (skede === 0) {
        if (nasta <= 0 && fotoner.length < 90) {
          nasta = 0.16 + rnd() * 0.22;
          var k = rnd();
          if (k < 0.5) skjut(folk[Math.floor(rnd() * folk.length)], karna, LILA, 0.55, 0.1);
          else if (k < 0.8) skjut(karna, team[Math.floor(rnd() * team.length)], GULD, 0.7, 0.08);
          else if (k < 0.93) skjut(team[1 + Math.floor(rnd() * (team.length - 1))], team[0], GULD, 0.5, 0.22);
          else skjut(skydd, karna, TURKOS, 0.8, 0);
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
      /* Bikakemönster i bakgrunden */
      var s = Math.max(22, R * 0.16), hh = s * Math.sqrt(3) / 2, rad = 0;
      c.lineWidth = 1;
      for (var y = -hh; y < H + hh; y += hh, rad++) {
        for (var x = (rad % 2 ? s * 1.5 : 0) - s; x < W + s; x += s * 3) {
          var av = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (R * 2.1);
          c.strokeStyle = 'rgba(217,188,114,' + Math.max(0, 0.09 - av * 0.075).toFixed(3) + ')';
          hex(x, y, s * 0.96, 0); c.stroke();
        }
      }
      var puls = stilla ? 0.5 : 0.5 + 0.5 * Math.sin(tid * 1.3);
      var gl = c.createRadialGradient(cx, cy, 0, cx, cy, R * 1.15);
      gl.addColorStop(0, 'rgba(226,200,134,' + (0.18 + puls * 0.07).toFixed(3) + ')'); gl.addColorStop(0.35, 'rgba(198,165,255,0.06)'); gl.addColorStop(1, 'rgba(12,15,32,0)');
      c.fillStyle = gl; c.fillRect(0, 0, W, H);

      /* Vreta Collective: fröet som omsluter allt */
      var fx = Math.min(W * 0.492, ex * 1.3), fy = Math.min(H * 0.487, ey * 1.36);
      c.strokeStyle = 'rgba(226,200,134,.5)'; c.lineWidth = 1.4;
      c.beginPath(); c.ellipse(cx, cy + 4, fx, fy, 0, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(226,200,134,.16)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(cx, cy + 4 - fy); c.quadraticCurveTo(cx + fx * 1.25, cy + 4, cx, cy + 4 + fy); c.quadraticCurveTo(cx - fx * 1.25, cy + 4, cx, cy + 4 - fy); c.stroke();
      c.textAlign = 'left'; c.font = '500 ' + (liten ? 9 : 11) + 'px "DM Mono", ui-monospace, monospace'; c.fillStyle = 'rgba(226,200,134,.85)';
      c.fillText('VRETA COLLECTIVE', liten ? 10 : 16, liten ? 13 : 18); c.textAlign = 'center';

      /* Registrets kanaler mellan varje team och Hiven: samordning i guld (Eterns huvudansvar tjockare) och
         medlemmarnas direktkanaler i lila, så att de syns även när inget rör sig. Skyddet är streckat. */
      var dov = S ? 0.35 : 1;
      team.forEach(function (T) {
        var on = vald === T.t.namn;
        c.strokeStyle = GULD; c.globalAlpha = (on ? 0.9 : (vald ? 0.12 : 0.3)) * dov; c.lineWidth = T.i === 0 ? 2.4 : 1.1;
        c.beginPath(); c.moveTo(T.x, T.y);
        for (var t = 0.05; t <= 1; t += 0.05) { var p = bana(T, karna, t, 0.08); c.lineTo(p[0], p[1]); }
        c.stroke();
        c.strokeStyle = LILA; c.globalAlpha = (on ? 0.8 : (vald ? 0.1 : 0.26)) * dov; c.lineWidth = 1;
        c.beginPath(); c.moveTo(T.x, T.y);
        for (t = 0.05; t <= 1; t += 0.05) { p = bana(T, karna, t, -0.08); c.lineTo(p[0], p[1]); }
        c.stroke();
      });
      c.globalAlpha = 0.5 * dov; c.setLineDash([4, 6]); c.strokeStyle = TURKOS; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(skydd.x, skydd.y); c.lineTo(cx, cy); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;

      /* Medlemmarna */
      folk.forEach(function (f) {
        var on = !vald || vald === f.T.t.namn;
        c.globalAlpha = (on ? 0.95 : 0.2) * (S ? 0.55 : 1); c.fillStyle = EL[f.p.element] || f.T.t.farg;
        c.beginPath(); c.arc(f.x, f.y, on && vald ? 3.4 : 2.4, 0, TAU); c.fill();
      });
      c.globalAlpha = 1;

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
        var on = vald === T.t.namn, r = T.r * (1 + T.glod * 0.07), k = r * 0.56, med = S && S.pilar.some(function (p) { return p[0] === T.t.namn || p[1] === T.t.namn; });
        c.globalAlpha = (vald && !on) || (S && !med) ? 0.5 : 1;
        if (T.glod > 0 || on || med) { c.shadowColor = T.t.farg; c.shadowBlur = 12 + T.glod * 20; }
        TRE.forEach(function (o) { c.beginPath(); c.arc(T.x + o[0] * r, T.y + o[1] * r, k, 0, TAU); c.fillStyle = on ? '#232A52' : '#161A36'; c.fill(); });
        c.shadowBlur = 0; c.lineWidth = on ? 2.6 : 1.7; c.strokeStyle = T.t.farg;
        TRE.forEach(function (o) { c.beginPath(); c.arc(T.x + o[0] * r, T.y + o[1] * r, k, 0, TAU); c.stroke(); });
        etikett(T.t.namn + ' · ' + T.t.antal, T.x, T.y + r * 0.86 + (liten ? 9 : 12), LJUS, liten ? 11 : 13.5);
        c.globalAlpha = 1;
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
      var kr = Math.max(26, R * 0.23) * (1 + puls * 0.03);
      c.shadowColor = GULD; c.shadowBlur = 24 + puls * 20;
      var fyll = c.createLinearGradient(cx, cy - kr, cx, cy + kr); fyll.addColorStop(0, '#F0DCA4'); fyll.addColorStop(1, '#C9A85A');
      hex(cx, cy, kr, 0); c.fillStyle = fyll; c.fill(); c.shadowBlur = 0;
      hex(cx, cy, kr * 0.8, 0); c.strokeStyle = 'rgba(18,21,42,.35)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#12152A'; c.font = 'italic 600 ' + Math.round(kr * 0.44) + 'px "Bodoni Moda", Didot, Georgia, serif';
      c.fillText(D.hive.namn, cx, cy + 1);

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
      vald = null;
      $('hiven-panel').innerHTML = '<p class="label">Navet</p><h2>' + esc(D.hive.namn) + '</h2>' +
        '<dl><dt>Roll</dt><dd>Högsta samordnande intelligens för kolonierna. Ansvarig inför Årsringen och Etern. Bär gemensamt minne och resursramar.</dd>' +
        '<dt>Syfte</dt><dd>' + esc(D.hive.purpose) + '</dd><dt>Vision</dt><dd>' + esc(D.hive.vision) + '</dd><dt>Principer</dt><dd>' + esc(D.hive.principles) + '</dd>' +
        (D.hive.lage ? '<dt>Läge</dt><dd>Under ' + esc(D.hive.lage) + '. Lokal pilot.</dd>' : '') +
        (D.huvudansvar ? '<dt>Huvudansvar</dt><dd>' + esc(D.huvudansvar) + ', Team Etern</dd>' : '') +
        (D.skydd ? '<dt>' + esc(D.skydd.namn) + '</dt><dd>' + esc(D.skydd.roll) + '. ' + esc(D.skydd.syfte) + (D.skydd.medlemmar && D.skydd.medlemmar.length ? ' I staben ingår ' + esc(D.skydd.medlemmar.join(', ')) + '.' : '') + '</dd>' : '') + '</dl>';
      markera(); ritaStilla();
    }
    function sag(t) { if (!skede) $('hiven-logg').textContent = t; }
    function visaTeam(namn) {
      var T = teamAv[namn]; if (!T) return; vald = namn; T.glod = paus ? 0 : 1;
      var m = D.personer.filter(function (p) { return p.teams.indexOf(namn) >= 0; });
      $('hiven-panel').innerHTML = '<p class="label" style="color:' + T.t.farg + '">Team · ' + m.length + ' medlemmar</p><h2>' + esc(namn) + '</h2>' +
        '<p class="ord">' + esc(T.t.ord) + '</p>' +
        (T.t.samordnare ? '<p><b>Samordnare mot Hiven:</b> ' + esc(T.t.samordnare) + '</p>' : '') +
        (D.direktkanal ? '<p><b>Direktkanal för var och en:</b> ' + esc(D.direktkanal.toLowerCase()) + '.</p>' : '') +
        '<ul class="folk">' + m.map(function (p) { var n = '<b>' + esc(p.namn) + '</b><span>' + esc(p.roll) + '</span>'; return '<li>' + (p.sida ? '<a href="/medlem/' + esc(p.id) + '">' + n + '</a>' : n) + '</li>'; }).join('') + '</ul>';
      markera(); ritaStilla();
    }
    function markera() { Array.prototype.forEach.call(d.querySelectorAll('#hiven-val button'), function (b) { b.setAttribute('aria-pressed', String((b.dataset.team || '') === (vald || ''))); }); }

    $('hiven-val').innerHTML = '<li><button type="button" data-team="" style="--c:' + GULD + '" aria-pressed="true">' + esc(D.hive.namn) + '</button></li>' +
      D.team.map(function (t) { return '<li><button type="button" data-team="' + esc(t.namn) + '" style="--c:' + t.farg + '" aria-pressed="false">' + esc(t.namn) + ' · ' + t.antal + '</button></li>'; }).join('');
    $('hiven-val').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.team) { visaTeam(b.dataset.team); sag(b.dataset.team + ' valt.'); } else { visaHive(); sag(D.hive.namn + ' valt.'); } });
    duk.addEventListener('click', function (e) {
      var b = duk.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, traff = null;
      team.forEach(function (T) { if ((x - T.x) * (x - T.x) + (y - T.y) * (y - T.y) < T.r * T.r * 1.5) traff = T; });
      if (traff) visaTeam(traff.t.namn); else visaHive();
    });

    /* Exemplet: sex skeden som går att stega eller spela upp */
    var logg = $('hiven-logg'), ruta = $('hiven-skede'), fk = $('hiven-forra'), nk = $('hiven-nasta'), sk = $('hiven-spela');
    function stopp() { if (spelar) { w.clearInterval(spelar); spelar = null; } sk.textContent = 'Spela exemplet'; }
    function tillSkede(n) {
      skede = Math.max(0, Math.min(SKEDEN.length, n)); fotoner.length = 0; pilTid = 0; if (vald) visaHive();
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

    matt(); visaHive(); tillSkede(0);
    if (stilla) { for (var n = 0; n < 240; n++) steg(0.03); fotoner.length = 0; team.forEach(function (T) { T.glod = 0; }); rita(); } else ga();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { if (paus) rita(); });
  }

  fetch('/data/hiven.json').then(function (r) { return r.json(); }).then(starta, function () {
    var p = $('hiven-panel'); if (p) p.innerHTML = '<p>Hiven kunde inte hämtas just nu. Ladda om sidan.</p>';
  });
})(window, document);
