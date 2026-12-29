/* Hiven – Vreta Collective. Ritar Hiven som ett levande nav: kärnan i mitten, de nio teamen i en ring,
   medarbetarna som en svärm kring sitt team och ljuspunkter längs kanalerna.
   Ljuspunkterna visar vilka kanaler som finns. De är inte enskilda meddelanden i realtid.
   Data: /data/hiven.json (tools/hiven/bygg.py). Inga externa anrop, inga kakor, ingen lagring.
   Följer "minska rörelse", pausar i dold flik och går att pausa med knappen.
   Direction, Ideas, text and design by MS, editing and generation by AI */
(function (w, d) {
  'use strict';
  var TAU = Math.PI * 2;
  var EL = { Eld: '#F29A70', Luft: '#8CC6EA', Vatten: '#7FCBD2', Jord: '#B4C77A' };
  var GULD = '#E2C886', LILA = '#C9B6F2', TURKOS = '#7FD6C8', GRUND = '#0C0F20';
  var stilla = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return d.getElementById(id); }
  /* Eget slumptal med frö, så att svärmen ser likadan ut vid varje besök */
  function slump(fro) { var a = fro >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function starta(D) {
    var duk = $('hiven-duk'), c = duk.getContext('2d');
    var rnd = slump(20261229);
    var W = 0, H = 0, cx = 0, cy = 0, R = 0, dpr = 1;
    var team = D.team.map(function (t, i) { return { t: t, i: i, x: 0, y: 0, r: 0, glod: 0 }; });
    var teamAv = {}; team.forEach(function (T) { teamAv[T.t.namn] = T; });
    var skydd = { x: 0, y: 0, r: 0, t: { namn: D.skydd ? D.skydd.namn : '', farg: TURKOS } };
    var hemAv = function (p) { return teamAv[p.team] || (D.skydd && p.team === D.skydd.namn ? skydd : null); };
    var folk = D.personer.filter(hemAv).map(function (p) {
      return { p: p, T: hemAv(p), x: 0, y: 0, vx: 0, vy: 0, v: rnd() * TAU, bana: 0.55 + rnd() * 0.75, fart: (0.25 + rnd() * 0.35) * (rnd() < 0.5 ? -1 : 1), satt: false };
    });
    var karna = { x: 0, y: 0 };
    var fotoner = [], uppdrag = null, vald = null, paus = stilla, tid = 0, senast = 0, ram = 0, nasta = 0;

    function matt() {
      var b = duk.getBoundingClientRect();
      dpr = Math.min(w.devicePixelRatio || 1, 2);
      W = Math.max(280, b.width); H = Math.max(280, b.height);
      duk.width = Math.round(W * dpr); duk.height = Math.round(H * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var gx = {}; team.concat([skydd]).forEach(function (T) { gx[T.t.namn] = [T.x, T.y]; });
      cx = W / 2; cy = H / 2; karna.x = cx; karna.y = cy;
      var rx = W * 0.39, ry = H * 0.37; R = Math.min(rx, ry);
      /* På breda skärmar blir ringen en liggande ellips så att ytan utnyttjas */
      var ex = Math.min(rx, R * 1.45), ey = R;
      team.forEach(function (T) {
        var a = T.i / team.length * TAU - Math.PI / 2;
        T.x = cx + Math.cos(a) * ex; T.y = cy + Math.sin(a) * ey; T.r = Math.max(20, R * 0.19); T.a = a;
      });
      skydd.r = Math.max(11, R * 0.085);
      var sa = -Math.PI / 2 + TAU / team.length / 2;
      skydd.x = cx + Math.cos(sa) * ex * 0.52; skydd.y = cy + Math.sin(sa) * ey * 0.52;
      folk.forEach(function (f) { var g = gx[f.T.t.namn]; if (f.satt && g) { f.x += f.T.x - g[0]; f.y += f.T.y - g[1]; } });
      folk.forEach(function (f) { if (!f.satt) { f.x = f.T.x + Math.cos(f.v) * f.T.r * (1.25 + f.bana * 0.4); f.y = f.T.y + Math.sin(f.v) * f.T.r * (1.25 + f.bana * 0.4); f.satt = true; } });
    }

    function hex(x, y, r, vrid) {
      c.beginPath();
      for (var i = 0; i < 6; i++) { var a = i / 6 * TAU + (vrid || 0); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
      c.closePath();
    }
    /* Kanalens bana mellan två punkter: en mjuk båge */
    function bana(a, b, t, boj) {
      var mx = (a.x + b.x) / 2 - (b.y - a.y) * boj, my = (a.y + b.y) / 2 + (b.x - a.x) * boj, u = 1 - t;
      return [u * u * a.x + 2 * u * t * mx + t * t * b.x, u * u * a.y + 2 * u * t * my + t * t * b.y];
    }
    function skjut(a, b, farg, fart, boj, klar) { fotoner.push({ a: a, b: b, t: 0, farg: farg, fart: fart || 0.6, boj: boj == null ? 0.12 : boj, klar: klar, spar: [] }); }

    function steg(dt) {
      tid += dt;
      /* Svärmen: varje medarbetare dras till en bana kring sitt team, håller avstånd till grannarna och följer med i varvet */
      for (var i = 0; i < folk.length; i++) {
        var f = folk[i], T = f.T, dx = f.x - T.x, dy = f.y - T.y, av = Math.sqrt(dx * dx + dy * dy) || 1;
        var mal = T.r * (1.2 + f.bana * 0.5);
        var ax = -dx / av * (av - mal) * 7 + (-dy / av) * f.fart * 30;
        var ay = -dy / av * (av - mal) * 7 + (dx / av) * f.fart * 30;
        for (var j = 0; j < folk.length; j++) {
          if (j === i) continue; var g = folk[j]; if (g.T !== T) continue;
          var ex = f.x - g.x, ey = f.y - g.y, e2 = ex * ex + ey * ey;
          if (e2 < 170 && e2 > 0.01) { ax += ex / e2 * 60; ay += ey / e2 * 60; }
        }
        f.vx = (f.vx + ax * dt) * 0.9; f.vy = (f.vy + ay * dt) * 0.9;
        f.x += f.vx * dt; f.y += f.vy * dt;
      }
      /* Nya ljuspunkter längs kanalerna */
      nasta -= dt;
      if (nasta <= 0 && fotoner.length < 90) {
        nasta = 0.16 + rnd() * 0.22;
        var k = rnd();
        if (k < 0.5) { var p = folk[Math.floor(rnd() * folk.length)]; skjut(p, karna, LILA, 0.55, 0.1); }
        else if (k < 0.8) { var t1 = team[Math.floor(rnd() * team.length)]; skjut(karna, t1, GULD, 0.7, 0.08); }
        else if (k < 0.93) { var t2 = team[1 + Math.floor(rnd() * (team.length - 1))]; skjut(t2, team[0], t2.t.farg, 0.5, 0.22); }
        else skjut(skydd, karna, TURKOS, 0.8, 0);
      }
      for (var n = fotoner.length - 1; n >= 0; n--) {
        var q = fotoner[n]; q.t += dt * q.fart;
        var pt = bana(q.a, q.b, Math.min(1, q.t), q.boj); q.spar.push(pt); if (q.spar.length > 9) q.spar.shift();
        if (q.t >= 1) { if (q.b.glod != null) q.b.glod = 1; if (q.klar) q.klar(); fotoner.splice(n, 1); }
      }
      team.forEach(function (T) { T.glod = Math.max(0, T.glod - dt * 1.4); });
    }

    function rita() {
      c.clearRect(0, 0, W, H);
      /* Bikakemönster i bakgrunden */
      var s = Math.max(22, R * 0.16), hh = s * Math.sqrt(3) / 2, rad = 0;
      c.lineWidth = 1;
      for (var y = -hh; y < H + hh; y += hh, rad++) {
        for (var x = (rad % 2 ? s * 1.5 : 0) - s; x < W + s; x += s * 3) {
          var av = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (R * 2.1);
          c.strokeStyle = 'rgba(217,188,114,' + Math.max(0, 0.11 - av * 0.09).toFixed(3) + ')';
          hex(x, y, s * 0.96, 0); c.stroke();
        }
      }
      var puls = stilla ? 0.5 : 0.5 + 0.5 * Math.sin(tid * 1.3);
      var gl = c.createRadialGradient(cx, cy, 0, cx, cy, R * 1.15);
      gl.addColorStop(0, 'rgba(226,200,134,' + (0.20 + puls * 0.08).toFixed(3) + ')'); gl.addColorStop(0.35, 'rgba(201,182,242,0.07)'); gl.addColorStop(1, 'rgba(12,15,32,0)');
      c.fillStyle = gl; c.fillRect(0, 0, W, H);

      /* Kanalerna: teamkanal från varje team till Hiven, Eterns huvudansvar tjockare, skyddet streckat */
      team.forEach(function (T) {
        var on = vald === T.t.namn;
        c.strokeStyle = T.t.farg; c.globalAlpha = on ? 0.95 : (vald ? 0.14 : 0.36); c.lineWidth = T.i === 0 ? 2.6 : 1.3;
        c.beginPath(); c.moveTo(T.x, T.y);
        for (var t = 0.05; t <= 1; t += 0.05) { var p = bana(T, karna, t, 0.08); c.lineTo(p[0], p[1]); }
        c.stroke();
      });
      c.globalAlpha = 0.5; c.setLineDash([4, 6]); c.strokeStyle = TURKOS; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(skydd.x, skydd.y); c.lineTo(cx, cy); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;

      /* Medarbetarna */
      folk.forEach(function (f) {
        var on = !vald || vald === f.T.t.namn;
        c.globalAlpha = on ? 0.95 : 0.2; c.fillStyle = EL[f.p.element] || f.T.t.farg;
        c.beginPath(); c.arc(f.x, f.y, on && vald ? 3.4 : 2.5, 0, TAU); c.fill();
      });
      c.globalAlpha = 1;

      /* Ljuspunkterna med svans */
      fotoner.forEach(function (q) {
        for (var i = 0; i < q.spar.length; i++) {
          var p = q.spar[i], k = (i + 1) / q.spar.length;
          c.globalAlpha = k * 0.85; c.fillStyle = q.farg; c.beginPath(); c.arc(p[0], p[1], 0.8 + k * 2.2, 0, TAU); c.fill();
        }
      });
      c.globalAlpha = 1;

      /* Teamens celler */
      c.textAlign = 'center'; c.textBaseline = 'middle';
      var liten = W < 560;
      team.forEach(function (T) {
        var on = vald === T.t.namn, r = T.r * (1 + T.glod * 0.07);
        if (T.glod > 0 || on) { c.shadowColor = T.t.farg; c.shadowBlur = 14 + T.glod * 22; }
        hex(T.x, T.y, r, Math.PI / 6); c.fillStyle = on ? '#232A52' : '#161A36'; c.fill();
        c.lineWidth = on ? 3 : 1.8; c.strokeStyle = T.t.farg; c.globalAlpha = vald && !on ? 0.5 : 1; c.stroke();
        c.shadowBlur = 0;
        c.fillStyle = '#EDE6D8'; c.font = '600 ' + (liten ? 11 : 14) + 'px "Instrument Sans", system-ui, sans-serif';
        c.fillText(T.t.namn, T.x, T.y - (liten ? 5 : 7));
        c.fillStyle = T.t.farg; c.font = '500 ' + (liten ? 10 : 12) + 'px "DM Mono", ui-monospace, monospace';
        c.fillText(String(T.t.antal), T.x, T.y + (liten ? 8 : 10));
        c.globalAlpha = 1;
      });

      /* Säkerhetsstaben: en sköld mellan ringen och kärnan */
      if (D.skydd) {
        var k = skydd.r; c.beginPath();
        c.moveTo(skydd.x, skydd.y - k); c.lineTo(skydd.x + k * 0.9, skydd.y - k * 0.55); c.lineTo(skydd.x + k * 0.9, skydd.y + k * 0.1);
        c.quadraticCurveTo(skydd.x + k * 0.9, skydd.y + k * 0.8, skydd.x, skydd.y + k * 1.1);
        c.quadraticCurveTo(skydd.x - k * 0.9, skydd.y + k * 0.8, skydd.x - k * 0.9, skydd.y + k * 0.1); c.lineTo(skydd.x - k * 0.9, skydd.y - k * 0.55); c.closePath();
        c.fillStyle = '#12152A'; c.fill(); c.strokeStyle = TURKOS; c.lineWidth = 1.8; c.stroke();
        c.fillStyle = TURKOS; c.beginPath(); c.arc(skydd.x, skydd.y, k * 0.22, 0, TAU); c.fill();
      }

      /* Kärnan */
      var kr = Math.max(30, R * 0.27) * (1 + puls * 0.03);
      c.shadowColor = GULD; c.shadowBlur = 26 + puls * 22;
      hex(cx, cy, kr, 0); c.fillStyle = '#1B2040'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = GULD; c.stroke();
      c.shadowBlur = 0;
      hex(cx, cy, kr * 0.74, 0); c.strokeStyle = 'rgba(226,200,134,.45)'; c.lineWidth = 1; c.stroke();
      c.save(); c.translate(cx, cy); c.rotate(stilla ? 0 : tid * 0.12);
      for (var i = 0; i < 6; i++) { var a = i / 6 * TAU; c.beginPath(); c.arc(Math.cos(a) * kr * 0.74, Math.sin(a) * kr * 0.74, 2.2, 0, TAU); c.fillStyle = GULD; c.fill(); }
      c.restore();
      c.fillStyle = '#EDE6D8'; c.font = 'italic 500 ' + Math.round(kr * 0.42) + 'px "Bodoni Moda", Didot, Georgia, serif';
      c.fillText(D.hive.namn, cx, cy + 1);
    }

    function slinga(nu) {
      ram = 0;
      var dt = Math.min(0.05, (nu - senast) / 1000 || 0.016); senast = nu;
      if (!paus) steg(dt);
      rita();
      if (!paus && !d.hidden) ram = w.requestAnimationFrame(slinga);
    }
    function ga() { if (!ram && !paus && !d.hidden) { senast = w.performance.now(); ram = w.requestAnimationFrame(slinga); } }

    /* Panelen bredvid ytan */
    function visaHive() {
      vald = null;
      $('hiven-panel').innerHTML = '<p class="label">Kärnan</p><h2>' + esc(D.hive.namn) + '</h2>' +
        '<dl><dt>Syfte</dt><dd>' + esc(D.hive.purpose) + '</dd><dt>Vision</dt><dd>' + esc(D.hive.vision) + '</dd><dt>Principer</dt><dd>' + esc(D.hive.principles) + '</dd>' +
        (D.hive.lage ? '<dt>Läge</dt><dd>Under ' + esc(D.hive.lage) + '</dd>' : '') +
        (D.huvudansvar ? '<dt>Huvudansvar</dt><dd>' + esc(D.huvudansvar) + ', Team Etern</dd>' : '') +
        (D.skydd ? '<dt>' + esc(D.skydd.namn) + '</dt><dd>' + esc(D.skydd.roll) + '. ' + esc(D.skydd.syfte) + (D.skydd.medlemmar && D.skydd.medlemmar.length ? ' I staben ingår ' + esc(D.skydd.medlemmar.join(', ')) + '.' : '') + '</dd>' : '') + '</dl>';
      markera(); if (paus) rita();
    }
    function sag(t) { if (!uppdrag) logg.textContent = t; }
    function visaTeam(namn) {
      var T = teamAv[namn]; if (!T) return; vald = namn; T.glod = paus ? 0 : 1;
      var m = D.personer.filter(function (p) { return p.teams.indexOf(namn) >= 0; });
      var gor = (D.kedja.filter(function (k) { return k.team === namn; })[0] || {}).gor;
      $('hiven-panel').innerHTML = '<p class="label" style="color:' + T.t.farg + '">Team · ' + m.length + ' medarbetare</p><h2>' + esc(namn) + '</h2>' +
        '<p class="ord">' + esc(T.t.ord) + (gor ? ' · ' + esc(namn) + ' ' + esc(gor) : '') + '</p>' +
        (T.t.samordnare ? '<p><b>Teamkanal till Hiven:</b> ' + esc(T.t.samordnare) + '</p>' : '') +
        (D.direktkanal ? '<p><b>Direktkanal för var och en:</b> ' + esc(D.direktkanal.toLowerCase()) + '.</p>' : '') +
        '<ul class="folk">' + m.map(function (p) { var n = '<b>' + esc(p.namn) + '</b><span>' + esc(p.roll) + '</span>'; return '<li>' + (p.sida ? '<a href="/medlem/' + esc(p.id) + '">' + n + '</a>' : n) + '</li>'; }).join('') + '</ul>';
      markera(); if (paus) rita();
    }
    function markera() { Array.prototype.forEach.call(d.querySelectorAll('#hiven-val button'), function (b) { b.setAttribute('aria-pressed', String((b.dataset.team || '') === (vald || ''))); }); }

    $('hiven-val').innerHTML = '<li><button type="button" data-team="" style="--c:' + GULD + '" aria-pressed="true">' + esc(D.hive.namn) + '</button></li>' +
      D.team.map(function (t) { return '<li><button type="button" data-team="' + esc(t.namn) + '" style="--c:' + t.farg + '" aria-pressed="false">' + esc(t.namn) + ' · ' + t.antal + '</button></li>'; }).join('');
    $('hiven-val').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.team) { visaTeam(b.dataset.team); sag(b.dataset.team + ' valt.'); } else { visaHive(); sag(D.hive.namn + ' valt.'); } });
    duk.addEventListener('click', function (e) {
      var b = duk.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, traff = null;
      team.forEach(function (T) { if ((x - T.x) * (x - T.x) + (y - T.y) * (y - T.y) < T.r * T.r * 1.3) traff = T; });
      if (traff) visaTeam(traff.t.namn); else visaHive();
    });

    /* Uppdraget: en ljuspunkt går in i Hiven och sedan genom kedjan, team för team */
    var logg = $('hiven-logg');
    $('hiven-uppdrag').addEventListener('click', function () {
      if (uppdrag) { if (paus) logg.textContent = 'Uppdraget fortsätter när rörelsen startas.'; return; }
      var led = D.kedja.filter(function (k) { return teamAv[k.team]; }), rader = ['Ett uppdrag kommer in till ' + D.hive.namn + '.'];
      if (stilla || paus) {
        led.forEach(function (k) { rader.push(k.team + ' ' + k.gor + '.'); }); rader.push('Uppdraget är levererat.');
        logg.textContent = rader.join(' '); return;
      }
      uppdrag = true; logg.textContent = rader[0];
      var i = -1, fran = { x: cx, y: -10 };
      (function vidare(a) {
        i++;
        if (i === 0) return skjut(fran, karna, '#FFFFFF', 0.9, 0, function () { vidare(karna); });
        var k = led[i - 1];
        if (!k) { logg.textContent = 'Uppdraget är levererat.'; uppdrag = null; return; }
        var T = teamAv[k.team];
        skjut(a, T, '#FFFFFF', 0.75, a === karna ? 0.08 : 0.2, function () { T.glod = 1; logg.textContent = k.team + ' ' + k.gor + '.'; w.setTimeout(function () { vidare(T); }, 520); });
      })(fran);
    });

    var pk = $('hiven-paus');
    function pausText() { pk.textContent = paus ? 'Starta rörelsen' : 'Pausa rörelsen'; }
    pk.addEventListener('click', function () { paus = !paus; pausText(); if (paus) rita(); else ga(); });
    pausText();
    d.addEventListener('visibilitychange', function () { if (!d.hidden) ga(); });
    w.addEventListener('resize', function () { matt(); if (paus) rita(); });

    /* Principerna växlar i raden under ytan; hela listan står längre ned */
    var pr = $('hiven-princip'), pi = 0;
    function princip() { var p = D.principer[pi % D.principer.length]; if (p) pr.innerHTML = '<b>' + esc(p.id) + ' · ' + esc(p.namn) + '</b> ' + esc(p.fraga); pi++; }
    princip(); if (!stilla) w.setInterval(function () { if (!paus && !d.hidden) princip(); }, 9000);

    $('hiven-tal').innerHTML = [[D.team.length, 'team'], [D.personer.length, 'medarbetare'], [D.team.length, 'teamkanaler'], [D.direktkanaler, 'direktkanaler'], [D.principer.length, 'holonprinciper']]
      .map(function (x) { return '<li><b>' + x[0] + '</b> ' + x[1] + '</li>'; }).join('');
    $('hiven-lista').innerHTML = D.team.map(function (t) { return '<li><b style="color:' + t.farg + '">' + esc(t.namn) + '</b> – ' + esc(t.ord) + '. ' + t.antal + ' medarbetare' + (t.samordnare ? ', teamkanal genom ' + esc(t.samordnare) : '') + '.</li>'; }).join('');
    $('hiven-principer').innerHTML = D.principer.map(function (p) { return '<li><b>' + esc(p.namn) + '</b><span>' + esc(p.fraga) + '</span></li>'; }).join('');

    matt(); visaHive();
    if (stilla) { for (var n = 0; n < 240; n++) steg(0.03); fotoner.length = 0; team.forEach(function (T) { T.glod = 0; }); rita(); } else ga();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { if (paus) rita(); });
  }

  fetch('/data/hiven.json').then(function (r) { return r.json(); }).then(starta, function () {
    var p = $('hiven-panel'); if (p) p.innerHTML = '<p>Hiven kunde inte hämtas just nu. Ladda om sidan.</p>';
  });
})(window, document);
